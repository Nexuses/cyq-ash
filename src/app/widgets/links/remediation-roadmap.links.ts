import { Injectable, signal } from '@angular/core';

/**
 * Remediation Roadmap links. "Domains and technology" (CyQ-RR-1-DT) writes the scope;
 * "Gaps and remediation" (CyQ-RR-2-GR) follows it.
 */
@Injectable({ providedIn: 'root' })
export class RoadmapLinks {
  readonly domain = signal('');
  /** Technology code or label ('' = all). */
  readonly tech = signal('');
}
