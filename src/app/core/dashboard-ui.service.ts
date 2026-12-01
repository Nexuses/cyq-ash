import { Injectable, signal } from '@angular/core';
import { Gap } from './dashboard-data.service';

export interface DrawerState {
  eyebrow: string;
  title: string;
  subtitle: string;
  gaps: Gap[];
}

/** Ephemeral UI state shared across widgets: the in-place detail drawer and mobile nav. */
@Injectable({ providedIn: 'root' })
export class DashboardUiService {
  readonly drawer = signal<DrawerState | null>(null);
  readonly navOpen = signal(false);

  open(state: DrawerState): void { this.drawer.set(state); }
  close(): void { this.drawer.set(null); }
}
