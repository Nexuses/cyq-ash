import { Injectable, signal } from '@angular/core';

export type CdnBand = 'High' | 'Medium' | 'Low';
export type CdnMode = 'scenario' | 'allBands';

/**
 * Cost of Doing Nothing links.
 * "Trajectory" (cyq-cdn-1-traj) owns the model controls; "Why cost of doing nothing compounds"
 * (cyq-cdn-2-why) follows them: `mode` switches it between the what-if detail and the all-bands
 * summary, and band / new KEVs drive its compounding rate. The D2 composite reads the same signals.
 */
@Injectable({ providedIn: 'root' })
export class CdnLinks {
  readonly mode = signal<CdnMode>('scenario');
  readonly band = signal<CdnBand>('High');
  /** Fix-by month (9999 = never). */
  readonly fixMonth = signal(9999);
  readonly newVulns = signal(0);
  readonly domain = signal('');
  readonly tech = signal('');
}
