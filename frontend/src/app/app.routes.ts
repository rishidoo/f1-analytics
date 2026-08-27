import { Routes } from '@angular/router';
import { DriverListComponent } from './drivers/driver-list.component';
import { StandingsComponent } from './standings/standings.component';
import { SessionPickerComponent } from './session-picker/session-picker.component';
import { ChampionshipComponent } from './championship/championship.component';
import { LoginComponent } from './auth/login.component';
import { RegisterComponent } from './auth/register.component';
import { authGuard } from './auth/auth.guard';

export const routes: Routes = [
  // Landing page is the session picker now, not the driver list — browsing
  // races is the natural first thing to do in this app.
  { path: '', redirectTo: 'browse', pathMatch: 'full' },
  // /login and /register are deliberately NOT guarded — they're how a
  // logged-out user gets a token in the first place.
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'browse', component: SessionPickerComponent, canActivate: [authGuard] },
  { path: 'drivers', component: DriverListComponent, canActivate: [authGuard] },
  {
    path: 'championship',
    component: ChampionshipComponent,
    canActivate: [authGuard],
  },
  // No static redirect to a hardcoded session anymore — /standings (no
  // key) maps straight to StandingsComponent, which decides for itself
  // whether to resume the last-viewed session (via AppStateService) or
  // send the user to the picker. A static redirectTo here would run
  // before the component ever saw "no param" and make that logic dead
  // code.
  {
    path: 'standings',
    component: StandingsComponent,
    canActivate: [authGuard],
  },
  {
    path: 'standings/:sessionKey',
    component: StandingsComponent,
    canActivate: [authGuard],
  },
];
