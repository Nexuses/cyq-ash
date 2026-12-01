import { Injectable, signal } from '@angular/core';

export type PriorityView = 'overall' | 'engine' | 'work';

/**
 * Priority — Where to Focus links.
 *  - `view`: picked in "Overall, By engine, By work" (CyQ-Priority-1-sort); "Priority zones" follows it.
 *  - `fenceE` / `fenceR`: the policy thresholds moved in "Risk × effort" (CyQ-Priority-2-RxE) with zone
 *    change enabled; the per-engine / per-work zone tables re-bucket with them.
 */
@Injectable({ providedIn: 'root' })
export class PriorityLinks {
  readonly view = signal<PriorityView>('overall');
  readonly fenceE = signal(1);
  readonly fenceR = signal(2);
}
