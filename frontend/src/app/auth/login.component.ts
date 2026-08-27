import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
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

    this.authService.login(this.email, this.password).subscribe({
      next: () => {
        this.submitting = false;
        this.router.navigateByUrl('/drivers');
      },
      error: (err: HttpErrorResponse) => {
        this.submitting = false;
        // Same generic message for any failure reason — the backend
        // already collapses "no such user" and "wrong password" into one
        // 401 so a client can't use this form to enumerate registered
        // emails, and we don't want to undo that here.
        this.error =
          err.status === 401
            ? 'Invalid email or password.'
            : 'Login failed. Please try again.';
      },
    });
  }
}
