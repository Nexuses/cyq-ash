import { Injectable, signal } from '@angular/core';

export type HitBucket = 'ACT' | 'ATTEND' | 'MONITOR' | 'WATCH' | 'TRACK';

/**
 * Live Threats links.
 *  - Threat Board: `domain` / `tech` scope picked on "Active targets, defence domains, critical audit gaps"
 *    (CyQ-LiveT-1-LTR); the Match × Exposure counts and the vulnerability catalogue follow it. '' = all.
 *  - Hit List: `bucket` clicked in "Act now, Attend, Monitor, Watch, Track" (CyQ-LiveT-Action);
 *    "Hit list" (CyQ-LiveT-HIT) filters its CVEs to that verdict. 'ALL' = no bucket picked.
 */
@Injectable({ providedIn: 'root' })
export class LiveThreatLinks {
  readonly domain = signal('');
  readonly tech = signal('');
  readonly bucket = signal<'ALL' | HitBucket>('ALL');
}
