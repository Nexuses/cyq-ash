import { Injectable, signal } from '@angular/core';

/**
 * Open Gaps family links. "Domains and technology" (CyQ-OG-2-DT) writes the scope;
 * "Quick wins, big bets, low-hanging" (CyQ-OG-3-QBL) and "Open gaps inventory" (CyQ-OG-4-OGI) follow it.
 */
@Injectable({ providedIn: 'root' })
export class OpenGapsLinks {
  /** Selected domain ('' = enterprise). The open-gaps view opens on Network Security. */
  readonly domain = signal('Network Security');
  /** Selected technology code ('' = all technologies in the domain). */
  readonly tech = signal('');
  readonly techLabel = signal('');
  /** True once someone has picked a scope in the tree (the quadrants stay enterprise-wide until then). */
  readonly picked = signal(false);
}
