import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SessionsService } from '../services/sessions.service';
import { SessionSummary } from '../models/session-summary.model';
import { AppStateService } from '../core/app-state.service';

// OpenF1 only has session data from the 2023 season onward — offering
// earlier years here would just produce a confusing "No sessions found"
// every time, so the dropdown is hardcoded to years that can actually
// return something (matches the backend's YearValidationPipe range).
const AVAILABLE_YEARS = [2023, 2024, 2025, 2026];

@Component({
  selector: 'app-session-picker',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './session-picker.component.html',
  styleUrl: './session-picker.component.css',
})
export class SessionPickerComponent implements OnInit {
  readonly years = AVAILABLE_YEARS;
  sessions: SessionSummary[] = [];
  loading = false;
  error: string | null = null;

  constructor(
    private sessionsService: SessionsService,
    private router: Router,
    private appState: AppStateService,
  ) {}

  // Backed by AppStateService rather than a local field — a get/set pair
  // keeps the existing [(ngModel)]="selectedYear" template binding working
  // unchanged while the actual value (and its persistence to localStorage)
  // lives in the shared service, so the dropdown reflects whatever year
  // was last picked instead of resetting to a hardcoded default.
  get selectedYear(): number {
    return this.appState.selectedYear();
  }

  set selectedYear(year: number) {
    this.appState.setSelectedYear(year);
  }

  ngOnInit(): void {
    this.loadSessions();
  }

  onYearChange(): void {
    this.loadSessions();
  }

  selectSession(session: SessionSummary): void {
    this.router.navigate(['/standings', session.session_key]);
  }

  private loadSessions(): void {
    this.loading = true;
    this.error = null;
    this.sessions = [];
    this.sessionsService.getSessionsByYear(this.selectedYear).subscribe({
      next: (sessions) => {
        this.sessions = sessions;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load sessions. Is the backend running?';
        this.loading = false;
        console.error(err);
      },
    });
  }
}
