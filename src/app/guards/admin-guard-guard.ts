import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Guard: solo deja entrar al panel de administración si hay sesión (token) con rol administrador; si no, manda a /login
export const adminGuardGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.getToken() && authService.esAdmin ? true : router.createUrlTree(['/login']);

};
