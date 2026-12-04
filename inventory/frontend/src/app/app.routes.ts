import { Routes } from '@angular/router';
import { ProductListComponent } from './components/product-list/product-list.component';
import { ProductFormComponent } from './components/product-form/product-form.component';
import { ProductDetailComponent } from './components/product-detail/product-detail.component';

export const routes: Routes = [
  { path: '', component: ProductListComponent, title: 'Products' },
  { path: 'new', component: ProductFormComponent, title: 'Add product' },
  { path: ':id/edit', component: ProductFormComponent, title: 'Edit product' },
  { path: ':id', component: ProductDetailComponent, title: 'Product details' },
  { path: '**', redirectTo: '' },
];
