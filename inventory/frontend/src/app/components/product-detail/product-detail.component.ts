import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Product } from '../../models/product';
import { ProductService } from '../../services/product.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { apiError } from '../../api';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [RouterLink, DecimalPipe, DatePipe, ConfirmDialogComponent],
  template: `
    <p><a routerLink="/" class="back">← All products</a></p>

    @if (loading()) {
      <div class="loading-bar" role="progressbar" aria-label="Loading product"></div>
    } @else {
      @if (error(); as msg) {
        <div class="notice notice-error"><span>{{ msg }}</span><a routerLink="/" class="btn">Back to products</a></div>
      } @else {
        @if (product(); as p) {
        <div class="page-head">
          <h1>{{ p.name }}</h1>
        <div class="head-actions">
          <a [routerLink]="['/', p.id, 'edit']" class="btn">Edit</a>
          <button type="button" class="btn danger-outline" (click)="confirming.set(true)">Delete</button>
        </div>
      </div>
          
            <dl class="detail-list">
              <dt>Category</dt><dd>{{ p.category || '—' }}</dd>
          <dt>Price</dt><dd class="num">{{ p.price | number: '1.2-2' }}</dd>
          <dt>In stock</dt>
          <dd class="num">
            {{ p.quantityInStock }}
            @if (p.quantityInStock === 0) {
        <span class="badge badge-out">Out of stock</span>
        } @else if (p.quantityInStock <= 5) {
        <span class="badge badge-low">Low</span>
        }
            </dd>
            <dt>Description</dt><dd class="prose">{{ p.description || '—' }}</dd>
          <dt>Added</dt><dd>{{ p.createdAt | date: 'medium' }}</dd>
          <dt>Last updated</dt><dd>{{ p.updatedAt | date: 'medium' }}</dd>
        </dl>

      @if (confirming()) {
        <app-confirm-dialog title="Delete product?" [message]="'“' + p.name + '” will be removed from the inventory. This can’t be undone.'"
                            [busy]="deleting()" (confirmed)="remove(p)" (cancelled)="confirming.set(false)" />
        }
            }
      }
    } 
  `,
})
export class ProductDetailComponent implements OnInit {
  api = inject(ProductService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(NotificationService);

  product = signal<Product | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  confirming = signal(false);
  deleting = signal(false);

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.api
      .get(id)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (p) => this.product.set(p),
        error: (err) => this.error.set(apiError(err, 'The product could not be loaded.')),
      });
  }

  remove(p: Product) {
    this.deleting.set(true);
    this.api
      .delete(p.id)
      .pipe(finalize(() => this.deleting.set(false)))
      .subscribe({
        next: () => {
          this.toast.success(`Deleted “${p.name}”.`);
          this.router.navigate(['/']);
        },
        error: (err) => {
          this.confirming.set(false);
          this.toast.error(apiError(err, 'The product could not be deleted.'));
        },
      });
  }
}
