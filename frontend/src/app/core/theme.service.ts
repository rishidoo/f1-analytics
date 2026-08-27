import { Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  // Seeded from the <html> element rather than recomputed from scratch —
  // index.html's inline script already resolved localStorage vs
  // prefers-color-scheme and set data-theme synchronously before Angular
  // even bootstraps (to avoid a flash of the wrong theme on load). This
  // just mirrors that already-made decision into a reactive signal so the
  // nav toggle icon reflects it.
  readonly theme = signal<Theme>(this.readCurrentTheme());

  toggle(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  private setTheme(theme: Theme): void {
    this.theme.set(theme);
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }

  private readCurrentTheme(): Theme {
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }
}
