import { Injectable, signal } from '@angular/core';

/**
 * Threat Exposure links.
 *  - `kc` / `tac`: kill-chain phase / ATT&CK tactic picked on the "Exposure map" (CyQ-ThreatX-1-EM).
 *    "Technology contribution" and "Adversary" (attack-path tracing) follow them.
 *  - `tech`: technology picked in "Technology contribution" (CyQ-ThreatX-2-TC); "Individual tech score" follows it.
 *    Key = technology id of the threat-exposure payload (e.g. 'NGFW', 'RoutersSwitches').
 */
@Injectable({ providedIn: 'root' })
export class ThreatExposureLinks {
  readonly kc = signal<string | null>(null);
  readonly tac = signal<string | null>(null);
  readonly tech = signal<string | null>(null);
}
