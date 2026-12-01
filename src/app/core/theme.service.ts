import { Injectable, signal } from '@angular/core';

export type CqTheme = 'light' | 'dark';

/** Light/dark theme. Persists to localStorage; first paint is handled by the inline script in index.html. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<CqTheme>(this.read());

  toggle(): void {
    this.set(this.theme() === 'dark' ? 'light' : 'dark');
  }

  set(theme: CqTheme): void {
    this.theme.set(theme);
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('cq-theme', theme); } catch { /* storage unavailable */ }
  }

  private read(): CqTheme {
    const attr = document.documentElement.getAttribute('data-theme');
    return attr === 'light' ? 'light' : 'dark';
  }
}
