import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { catchError, throwError } from 'rxjs';

// Interceptor: se ejecuta en TODAS las peticiones HTTP de la app.
// Si hay token, lo agrega en el encabezado  Authorization: Bearer <token>
export const authInterceptorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError(
      err => {
        // 401 = no hay token o ya expiró: se cierra la sesión
        // (en el login un 401 solo significa datos incorrectos, eso lo muestra la página)
        if (err.status == 401 && !req.url.endsWith('/auth/login')) {
          authService.logout();
        }
        return throwError(() => err);
      }
    )
  );
};
