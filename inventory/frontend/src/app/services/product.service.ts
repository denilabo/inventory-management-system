import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api';
import { Page, Product, ProductQuery, ProductRequest } from '../models/product';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private base = API_URL + '/products';

  list(q: ProductQuery): Observable<Page<Product>> {
    let params = new HttpParams()
      .set('page', q.page)
      .set('size', q.size)
      .set('sortBy', q.sortBy)
      .set('direction', q.direction);
    if (q.search.trim()) params = params.set('search', q.search.trim());
    if (q.category) params = params.set('category', q.category);
    return this.http.get<Page<Product>>(this.base, { params });
  }

  categories(): Observable<string[]> {
    return this.http.get<string[]>(this.base + '/categories');
  }

  get(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.base}/${id}`);
  }

  create(body: ProductRequest): Observable<Product> {
    return this.http.post<Product>(this.base, body);
  }

  update(id: number, body: ProductRequest): Observable<Product> {
    return this.http.put<Product>(`${this.base}/${id}`, body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

}
