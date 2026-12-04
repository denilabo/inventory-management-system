import { Component, OnInit, inject, signal } from '@angular/core';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators, AbstractControl } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, of, switchMap } from 'rxjs';
import { Product, ProductRequest } from '../../models/product';
import { ProductService } from '../../services/product.service';
import { NotificationService } from '../../services/notification.service';
import { apiError } from '../../api';


@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-head">
      <h1>{{ id ? 'Edit product' : 'Add product' }}</h1>
    </div>

    @if (loading()) {
      <div class="loading-bar" role="progressbar" aria-label="Loading product"></div>
    }  @else {
      @if (loadError(); as msg) {
      <div class="notice notice-error"><span>{{ msg }}</span><a routerLink="/" class="btn">Back to products</a></div>
          }
      @else {
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="form">
        <div class="field">
          <label for="name">Name</label>
          <input id="name" type="text" formControlName="name" maxlength="150" [attr.aria-invalid]="invalid('name')">
          @if (message('name'); as m) { <p class="field-error">{{ m }}</p> }
        </div>

        <div class="field">
          <label for="category">Category <span class="muted">(optional)</span></label>
          <input id="category" type="text" formControlName="category" maxlength="100" list="category-options">
          <datalist id="category-options">
            @for (c of categories(); track c) { <option [value]="c"></option> }
          </datalist>
          @if (message('category'); as m) { <p class="field-error">{{ m }}</p> }
        </div>

        <div class="field-row">
          <div class="field">
            <label for="price">Price</label>
            <input id="price" type="number" formControlName="price" min="0" step="0.01" inputmode="decimal" [attr.aria-invalid]="invalid('price')">
            @if (message('price'); as m) { <p class="field-error">{{ m }}</p> }
          </div>
          <div class="field">
            <label for="qty">Quantity in stock</label>
            <input id="qty" type="number" formControlName="quantityInStock" min="0" step="1" inputmode="numeric" [attr.aria-invalid]="invalid('quantityInStock')">
            @if (message('quantityInStock'); as m) { <p class="field-error">{{ m }}</p> }
          </div>
        </div>

        <div class="field">
          <label for="description">Description <span class="muted">(optional)</span></label>
          <textarea id="description" rows="4" formControlName="description" maxlength="2000"></textarea>
          @if (message('description'); as m) { <p class="field-error">{{ m }}</p> }
        </div>

        <div class="form-actions">
          <a [routerLink]="id ? ['/', id] : ['/']" class="btn">Cancel</a>
          <button type="submit" class="btn primary" [disabled]="saving()">
            {{ saving() ? 'Saving…' : (id ? 'Save changes' : 'Add product') }}
          </button>
        </div>
      </form>
    }}
  `,
})
export class ProductFormComponent implements OnInit {
  private fb = inject(NonNullableFormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ProductService);
  private toast = inject(NotificationService);

  id: number | null = null;
  loading = signal(false);
  loadError = signal<string | null>(null);
  saving = signal(false);
  categories = signal<string[]>([]);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', [Validators.maxLength(2000)]],
    price: [null as number | null, [Validators.required, Validators.min(0), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    quantityInStock: [null as number | null, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
    category: ['', [Validators.maxLength(100)]],
  });

  ngOnInit() {
    this.api.categories().subscribe({ next: (c) => this.categories.set(c), error: () => {} });
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.id = Number(idParam);
      this.loading.set(true);
      this.api
        .get(this.id)
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({
          next: (p) => {
            this.form.patchValue({
              name: p.name,
              description: p.description ?? '',
              price: p.price,
              quantityInStock: p.quantityInStock,
              category: p.category ?? '',
            });
          },
          error: (err) => this.loadError.set(apiError(err, 'The product could not be loaded.')),
        });
    }
  }

  invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  message(name: string): string | null {
    const c: AbstractControl | null = this.form.get(name);
    if (!c || !c.errors || !(c.touched || c.dirty)) return null;
    const e = c.errors;
    if (e['server']) return e['server'];
    if (e['required']) return name === 'name' ? 'Enter a name.' : name === 'price' ? 'Enter a price.' : 'Enter the quantity in stock.';
    if (e['min']) return name === 'price' ? 'Price must be 0 or more.' : 'Quantity must be 0 or more.';
    if (e['pattern']) return name === 'price' ? 'Use a number with up to 2 decimal places.' : 'Use a whole number.';
    if (e['maxlength']) return `Use at most ${e['maxlength'].requiredLength} characters.`;
    return 'This value is not valid.';
  }


  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: ProductRequest = {
      name: v.name.trim(),
      description: v.description.trim() || null,
      price: v.price as number,
      quantityInStock: v.quantityInStock as number,
      category: v.category.trim() || null,
    };

    this.saving.set(true);
    const save$ = this.id ? this.api.update(this.id, body) : this.api.create(body);
    save$
      .pipe(
        switchMap((p: Product) => {
          return of(p);
        }),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: (p) => {
          this.toast.success(this.id ? `Saved changes to “${p.name}”.` : `Added “${p.name}”.`);
          this.router.navigate(['/', p.id]);
        },
        error: (err) => this.onSaveError(err),
      });
  }

  private onSaveError(err: unknown) {
    if (err instanceof HttpErrorResponse && err.status === 400 && err.error?.fieldErrors) {
      const fields = err.error.fieldErrors as Record<string, string>;
      for (const [name, msg] of Object.entries(fields)) {
        const c = this.form.get(name);
        if (c) {
          c.setErrors({ server: msg });
          c.markAsTouched();
        }
      }
      this.toast.error('Fix the highlighted fields and save again.');
      return;
    }
    this.toast.error(apiError(err, 'The product could not be saved.'));
  }
}
