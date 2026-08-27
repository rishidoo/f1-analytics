import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

// Functional interceptor (Angular 14+/withInterceptors API) — no class, no
// NgModule registration, just a function wired up in app.config.ts. inject()
// works here because the interceptor runs inside Angular's injection
// context even though it isn't a class with constructor DI.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  // Only attach the header when we actually have a token — sending
  // "Authorization: Bearer null" on every request (including the public
  // /auth/login and /auth/register calls) would be pointless noise, and
  // this way logged-out users' requests go out unmodified.
  if (!token) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
