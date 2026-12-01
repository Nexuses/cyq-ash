import { Injectable, signal } from '@angular/core';

/**
 * Executive Gap Analysis links. The verdict (CyQ-EGA-1-EV) reads `view`; it is set by the toggle in the
 * verdict, or by whichever of "Cost of remediation" (CyQ-EGA-2-CR) / "Prioritisation strategy" (CyQ-EGA-3-PS)
 * was used last.
 */
@Injectable({ providedIn: 'root' })
export class ExecGapLinks {
  readonly view = signal<'cost' | 'strategy'>('cost');
}
