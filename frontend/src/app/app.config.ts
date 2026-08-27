import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { authInterceptor } from './auth/auth.interceptor';

export const appConfig: ApplicationConfig = {
  // provideHttpClient registers HttpClient with the root injector — the
  // standalone-app equivalent of importing HttpClientModule into
  // AppModule. Every service that injects HttpClient (DriversService,
  // StandingsService, AuthService) resolves against this single provider.
  // withInterceptors([...]) is the functional-interceptor equivalent of
  // registering an HTTP_INTERCEPTORS provider with a class — authInterceptor
  // runs on every outgoing request from here down.
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
