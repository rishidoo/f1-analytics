import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ChampionshipService } from '../services/championship.service';
import { DriverStanding, ConstructorStanding } from '../models/championship.model';

// Matches the year range enforced everywhere else in this app (see the
// backend's YearValidationPipe) — kept consistent even though Jolpica
// itself has championship data going back to 1950.
const AVAILABLE_YEARS = [2023, 2024, 2025, 2026];

type Tab = 'drivers' | 'constructors';

@Component({
  selector: 'app-championship',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './championship.component.html',
  styleUrl: './championship.component.css',
})
export class ChampionshipComponent implements OnInit {
  readonly years = AVAILABLE_YEARS;
  selectedYear = AVAILABLE_YEARS[0];
  activeTab: Tab = 'drivers';

  driverStandings: DriverStanding[] = [];
  constructorStandings: ConstructorStanding[] = [];
  loading = false;
  error: string | null = null;

  constructor(private championshipService: ChampionshipService) {}

  ngOnInit(): void {
    this.loadStandings();
  }

  onYearChange(): void {
    this.loadStandings();
  }

  setTab(tab: Tab): void {
    this.activeTab = tab;
  }

  private loadStandings(): void {
    this.loading = true;
    this.error = null;
    this.driverStandings = [];
    this.constructorStandings = [];

    // Fire both requests together rather than chaining them — the driver
    // and constructor tables are independent, so there's no reason one
    // should wait on the other's round trip before rendering.
    forkJoin({
      drivers: this.championshipService.getDriverStandings(this.selectedYear),
      constructors: this.championshipService.getConstructorStandings(
        this.selectedYear,
      ),
    }).subscribe({
      next: ({ drivers, constructors }) => {
        this.driverStandings = drivers;
        this.constructorStandings = constructors;
        this.loading = false;
      },
      error: (err) => {
        this.error =
          'Failed to load championship standings. Is the backend running?';
        this.loading = false;
        console.error(err);
      },
    });
  }
}
