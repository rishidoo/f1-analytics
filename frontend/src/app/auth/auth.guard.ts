import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// Returning a UrlTree (via router.parseUrl) redirects without the guard
// having to call router.navigate() itself and separately return false —
// the router treats "here's where to go instead" and "not allowed" as the
// same signal.
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  return router.parseUrl('/login');
};
