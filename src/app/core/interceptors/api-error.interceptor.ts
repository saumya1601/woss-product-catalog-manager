import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export function formatHttpErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Network error: unable to reach the catalog API.';
    }
    const serverMessage =
      typeof error.error === 'object' && error.error !== null && 'message' in error.error
        ? String((error.error as { message: unknown }).message)
        : null;
    if (serverMessage) {
      return `Request failed (${error.status}): ${serverMessage}`;
    }
    return `Request failed with HTTP status ${error.status}.`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred while communicating with the server.';
}

/**
 * Normalizes HTTP errors across all HttpClient requests without swallowing them,
 * so downstream services can execute rollbacks and surface consistent messages.
 */
export const apiErrorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: unknown) => {
      const normalized = new Error(formatHttpErrorMessage(error));
      return throwError(() => normalized);
    }),
  );
