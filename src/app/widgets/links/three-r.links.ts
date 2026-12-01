import { Injectable, signal } from '@angular/core';

export type ThreeRDim = 'resistance' | 'resilience' | 'readiness';

/**
 * 3 R Combined Dashboard links.
 *  - `r`: the R picked in "Resistance, Resilience, Readiness" (CyQ-3R-3-RRR); "Technology contribution" follows it.
 *  - `tech`: the technology picked in "Technology contribution" (CyQ-3R-4-TC); "Individual tech score" follows it.
 *    Key = the `technology` name of the 3r-threat-posture rows (same key in the D2 pie and the D3 battery).
 *    '' = none selected → aggregate across all technologies.
 */
@Injectable({ providedIn: 'root' })
export class ThreeRLinks {
  readonly r = signal<ThreeRDim>('resistance');
  readonly tech = signal('');
}
