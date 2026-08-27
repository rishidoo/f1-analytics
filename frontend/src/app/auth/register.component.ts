import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  email = '';
  password = '';
  error: string | null = null;
  submitting = false;

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  onSubmit(): void {
    this.error = null;
    this.submitting = true;

    this.authService.register(this.email, this.password).subscribe({
      next: () => {
        this.submitting = false;
        // Registering doesn't log you in (the backend only returns
        // { email }, not a token) — send the user to /login to complete
        // the flow with their new credentials.
        this.router.navigateByUrl('/login');
      },
      error: (err: HttpErrorResponse) => {
        this.submitting = false;
        this.error =
          err.status === 409
            ? 'That email is already registered.'
            : 'Registration failed. Please try again.';
      },
    });
  }
}
