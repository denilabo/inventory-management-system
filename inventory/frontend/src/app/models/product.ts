export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  quantityInStock: number;
  category: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRequest {
  name: string;
  description: string | null;
  price: number;
  quantityInStock: number;
  category: string | null;
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface ProductQuery {
  search: string;
  category: string;
  page: number;
  size: number;
  sortBy: string;
  direction: 'asc' | 'desc';
}
