import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Guard: solo deja entrar a las rutas del cliente (carrito, mis pedidos, mi cuenta).
// Sin sesión manda a /login (y recuerda a dónde quería ir); el administrador se va a su panel.
export const clienteGuardGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.getToken() && authService.esCliente) return true;

  if (authService.getToken() && authService.esAdmin) return router.createUrlTree(['/admin']);

  authService.rutaPendiente = state.url;
  return router.createUrlTree(['/login']);

};
