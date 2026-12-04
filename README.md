# Product inventory

Simple inventory system: **Spring Boot 3 (Java 21) + SQL Server + Angular 19**.

## Features
- CRUD for products (`id`, `name`, `description`, `price`, `quantityInStock`, `category`, timestamps)
- Bean-validation on the API and reactive-form validation in the UI (required fields, price >= 0, stock >= 0)
- Table view, detail view, add/edit form, delete with confirmation
- Success/error toasts and loading indicators
- Bonus: search by name, filter by category, sorting, pagination

## REST API
| Method | Path | Notes |
|---|---|---|
| GET | `/products` | query: `search`, `category`, `page`, `size`, `sortBy`, `direction` |
| POST | `/products` | 201 + created product |
| GET | `/products/{id}` | 404 if missing |
| PUT | `/products/{id}` | |
| DELETE | `/products/{id}` | 204 |
| GET | `/products/categories` | distinct categories for the filter |

Validation errors return 400 with `{ message, fieldErrors: { field: message } }`.

## Run

### 1. SQL Server
The database is `inventory`, username/password `inventory`, port `1433`.

The `products` table is created automatically on first start (`ddl-auto: update`).

### 2. Backend (http://localhost:8080)
```bash
cd backend
mvn spring-boot:run
```
Requires JDK 21 and Maven.

### 3. Frontend (http://localhost:4200)
```bash
cd frontend
npm install
npm start
```
The API URL is set in `frontend/src/app/api.ts`.
