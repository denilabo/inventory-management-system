import { HttpErrorResponse } from '@angular/common/http';

export const API_URL = 'http://localhost:8080';

export function apiError(err: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Cannot reach the server. Check that the backend is running on ' + API_URL + '.';
    const message = err.error?.message;
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}
