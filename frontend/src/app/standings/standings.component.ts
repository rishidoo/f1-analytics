import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { StandingsService } from '../services/standings.service';
import { SessionInfoService } from '../services/session-info.service';
import { Standing } from '../models/standing.model';
import { SessionInfo } from '../models/session-info.model';
import { AppStateService } from '../core/app-state.service';

@Component({
  selector: 'app-standings',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './standings.component.html',
  styleUrl: './standings.component.css',
})
export class StandingsComponent implements OnInit {
  standings: Standing[] = [];
  sessionInfo: SessionInfo | null = null;
  sessionKey: number | null = null;
  loading = true;
  error: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private standingsService: StandingsService,
    private sessionInfoService: SessionInfoService,
    private appState: AppStateService,
  ) {}

  ngOnInit(): void {
    // paramMap is an Observable rather than a one-time snapshot so that
    // navigating from /standings/9161 to /standings/9162 (changing only
    // the route param) re-runs this subscription and reloads data, instead
    // of requiring the component to be destroyed and recreated.
    this.route.paramMap.subscribe((params) => {
      const raw = params.get('sessionKey');

      if (!raw) {
        // Reached with no :sessionKey at all (e.g. someone typed /standings
        // directly) — resume whatever session was last actually viewed
        // rather than guessing a hardcoded one. If nothing's been viewed
        // yet, there's nothing sensible to resume, so send them to the
        // picker instead.
        const lastSessionKey = this.appState.lastSessionKey();
        if (lastSessionKey !== null) {
          this.router.navigate(['/standings', lastSessionKey]);
        } else {
          this.router.navigateByUrl('/browse');
        }
        return;
      }

      this.sessionKey = Number(raw);
      // Recorded on navigation (not gated on the data actually loading
      // successfully) — viewing a session is what "last session" means
      // here, and a transient API hiccup on this load shouldn't erase
      // that the user was just looking at it.
      this.appState.setLastSessionKey(this.sessionKey);
      this.loadStandings();
      this.loadSessionInfo();
    });
  }

  private loadStandings(): void {
    this.loading = true;
    this.error = null;
    this.standingsService.getStandings(this.sessionKey!).subscribe({
      next: (standings) => {
        this.standings = standings;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load race pace. Is the backend running?';
        this.loading = false;
        console.error(err);
      },
    });
  }

  // Kept independent of loadStandings(): a session-metadata hiccup (e.g.
  // OpenF1 briefly unreachable) shouldn't block the lap-time table, which
  // is the page's actual content — the header just falls back to showing
  // the bare session key when this fails.
  private loadSessionInfo(): void {
    this.sessionInfo = null;
    this.sessionInfoService.getSessionInfo(this.sessionKey!).subscribe({
      next: (info) => (this.sessionInfo = info),
      error: (err) => console.error('Failed to load session info', err),
    });
  }
}
