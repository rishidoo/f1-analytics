import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DriversService } from '../services/drivers.service';
import { Driver } from '../models/driver.model';

@Component({
  selector: 'app-driver-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './driver-list.component.html',
  styleUrl: './driver-list.component.css',
})
export class DriverListComponent implements OnInit {
  drivers: Driver[] = [];
  loading = true;
  error: string | null = null;

  constructor(private driversService: DriversService) {}

  ngOnInit(): void {
    this.driversService.getDrivers().subscribe({
      next: (drivers) => {
        this.drivers = drivers;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load drivers. Is the backend running?';
        this.loading = false;
        console.error(err);
      },
    });
  }
}
