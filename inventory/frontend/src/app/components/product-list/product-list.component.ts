import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { Product } from '../../models/product';
import { ProductService } from '../../services/product.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { apiError } from '../../api';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [RouterLink, FormsModule, DecimalPipe, ConfirmDialogComponent],
  template: `
    <div class="page-head">
      <h1>Products</h1>
      <a routerLink="/new" class="btn primary">Add product</a>
    </div>

    <div class="toolbar">
      <input type="search" placeholder="Search by name" aria-label="Search by name"
             [(ngModel)]="search" (ngModelChange)="search$.next($event)">
      <select aria-label="Filter by category" [(ngModel)]="category" (ngModelChange)="applyFilter()">
        <option value="">All categories</option>
        @for (c of categories(); track c) {
          <option [value]="c">{{ c }}</option>
        }
      </select>
    </div>

    @if (error(); as msg) {
      <div class="notice notice-error">
        <span>{{ msg }}</span>
        <button type="button" class="btn" (click)="load()">Try again</button>
      </div>
    }

    <div class="table-wrap" [class.is-loading]="loading()">
      <table>
        <thead>
          <tr>
            <th [attr.aria-sort]="ariaSort('name')"><button class="sort" type="button" (click)="sort('name')">Name {{ arrow('name') }}</button></th>
            <th [attr.aria-sort]="ariaSort('category')"><button class="sort" type="button" (click)="sort('category')">Category {{ arrow('category') }}</button></th>
            <th class="num" [attr.aria-sort]="ariaSort('price')"><button class="sort" type="button" (click)="sort('price')">Price {{ arrow('price') }}</button></th>
            <th class="num" [attr.aria-sort]="ariaSort('quantityInStock')"><button class="sort" type="button" (click)="sort('quantityInStock')">In stock {{ arrow('quantityInStock') }}</button></th>
            <th class="col-actions"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          @for (p of products(); track p.id) {
            <tr>
              <td><a [routerLink]="['/', p.id]" class="link-strong">{{ p.name }}</a></td>
              <td>{{ p.category || '—' }}</td>
              <td class="num">{{ p.price | number: '1.2-2' }}</td>
              <td class="num">
                {{ p.quantityInStock }}
                @if (p.quantityInStock === 0) {
                  <span class="badge badge-out">Out of stock</span>
                } @else if (p.quantityInStock <= 5) {
                  <span class="badge badge-low">Low</span>
                }
              </td>
              <td class="col-actions">
                <a [routerLink]="['/', p.id, 'edit']" class="btn small">Edit</a>
                <button type="button" class="btn small danger-outline" (click)="pendingDelete.set(p)">Delete</button>
              </td>
            </tr>
          } @empty {
            @if (!loading()) {
              <tr>
                <td colspan="6" class="empty">
                  @if (search || category) {
                    No products match these filters.
                    <button type="button" class="linklike" (click)="clearFilters()">Clear filters</button>
                  } @else {
                    No products yet. <a routerLink="/new">Add your first product</a>.
                  }
                </td>
              </tr>
            }
          }
        </tbody>
      </table>
      @if (loading()) {
        <div class="loading-bar" role="progressbar" aria-label="Loading products"></div>
      }
    </div>

    <div class="pager">
      <span class="muted">{{ rangeText() }}</span>
      <div class="pager-controls">
        <label class="muted">Rows
          <select [ngModel]="size()" (ngModelChange)="changeSize($event)" aria-label="Rows per page">
            @for (s of [5, 10, 25, 50]; track s) { <option [ngValue]="s">{{ s }}</option> }
          </select>
        </label>
        <button type="button" class="btn small" (click)="goTo(page() - 1)" [disabled]="page() === 0">Previous</button>
        @for (n of pageNumbers(); track n) {
          <button type="button" class="btn small" [class.active]="n === page()"
                  [attr.aria-current]="n === page() ? 'page' : null" (click)="goTo(n)">{{ n + 1 }}</button>
        }
        <button type="button" class="btn small" (click)="goTo(page() + 1)" [disabled]="page() + 1 >= totalPages()">Next</button>
      </div>
    </div>

    @if (pendingDelete(); as p) {
      <app-confirm-dialog title="Delete product?" [message]="'“' + p.name + '” will be removed from the inventory. This can’t be undone.'"
                          [busy]="deleting()" (confirmed)="confirmDelete(p)" (cancelled)="pendingDelete.set(null)" />
    }
  `,
})
export class ProductListComponent implements OnInit {
  api = inject(ProductService);
  private toast = inject(NotificationService);

  products = signal<Product[]>([]);
  categories = signal<string[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  page = signal(0);
  size = signal(10);
  totalPages = signal(0);
  totalElements = signal(0);
  sortBy = signal('id');
  direction = signal<'asc' | 'desc'>('desc');

  search = '';
  category = '';
  search$ = new Subject<string>();

  pendingDelete = signal<Product | null>(null);
  deleting = signal(false);

  pageNumbers = computed(() => {
    const total = this.totalPages();
    const start = Math.max(0, Math.min(this.page() - 2, total - 5));
    const end = Math.min(total, start + 5);
    return Array.from({ length: Math.max(end - start, 0) }, (_, i) => start + i);
  });

  rangeText = computed(() => {
    const total = this.totalElements();
    if (total === 0) return '0 products';
    const from = this.page() * this.size() + 1;
    const to = Math.min((this.page() + 1) * this.size(), total);
    return `${from}–${to} of ${total}`;
  });

  constructor() {
    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(() => {
        this.page.set(0);
        this.load();
      });
  }

  ngOnInit() {
    this.loadCategories();
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .list({
        search: this.search,
        category: this.category,
        page: this.page(),
        size: this.size(),
        sortBy: this.sortBy(),
        direction: this.direction(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (res) => {
          this.products.set(res.content);
          this.totalPages.set(res.totalPages);
          this.totalElements.set(res.totalElements);
          if (res.content.length === 0 && res.page > 0) this.goTo(res.totalPages - 1);
        },
        error: (err) => this.error.set(apiError(err, 'Products could not be loaded.')),
      });
  }

  loadCategories() {
    this.api.categories().subscribe({ next: (c) => this.categories.set(c), error: () => {} });
  }

  applyFilter() {
    this.page.set(0);
    this.load();
  }

  clearFilters() {
    this.search = '';
    this.category = '';
    this.applyFilter();
  }

  changeSize(size: number) {
    this.size.set(size);
    this.page.set(0);
    this.load();
  }

  goTo(n: number) {
    if (n < 0 || n >= Math.max(this.totalPages(), 1)) return;
    this.page.set(n);
    this.load();
  }

  sort(field: string) {
    if (this.sortBy() === field) {
      this.direction.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortBy.set(field);
      this.direction.set('asc');
    }
    this.page.set(0);
    this.load();
  }

  arrow(field: string) {
    return this.sortBy() === field ? (this.direction() === 'asc' ? '↑' : '↓') : '';
  }

  ariaSort(field: string) {
    return this.sortBy() === field ? (this.direction() === 'asc' ? 'ascending' : 'descending') : null;
  }

  confirmDelete(p: Product) {
    this.deleting.set(true);
    this.api
      .delete(p.id)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: () => {
          this.pendingDelete.set(null);
          this.toast.success(`Deleted “${p.name}”.`);
          this.loadCategories();
          this.load();
        },
        error: (err) => {
          this.pendingDelete.set(null);
          this.toast.error(apiError(err, 'The product could not be deleted.'));
        },
      });
  }
}
