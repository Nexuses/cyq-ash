import { Injectable, signal } from '@angular/core';

export type OgaTab = 'cost' | 'strategy' | 'effort' | 'skill' | 'config';

/**
 * Operational Gap Analysis links. "Domains and technology" (CyQ-OGA-1-DT) writes the scope; the verdict
 * (CyQ-OGA-2-OV) and the tabbed panel (CyQ-OGA-3-OP) follow it. The verdict also follows the panel's tab.
 */
@Injectable({ providedIn: 'root' })
export class OperationalGapLinks {
  readonly domain = signal('');
  readonly tech = signal('');
  readonly techLabel = signal('');
  readonly tab = signal<OgaTab>('cost');
}
