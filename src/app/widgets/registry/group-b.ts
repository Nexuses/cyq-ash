import { WidgetDef } from '../widget.model';
import { CdnTrajectoryComponent } from '../group-b/cdn-trajectory.component';
import { PriorityZonesComponent } from '../group-b/priority-zones.component';
import { HitListCvesComponent } from '../group-b/hit-list-cves.component';
import { CostOfDoingNothingComponent } from '../../dashboard-2/widgets/b/cost-of-doing-nothing.component';
import { PriorityFocusComponent } from '../../dashboard-2/widgets/b/priority-focus.component';
import { ThreatRadarComponent } from '../../dashboard-2/widgets/b/threat-radar.component';
import { ThreatHitlistComponent } from '../../dashboard-2/widgets/b/threat-hitlist.component';
import { ThreatFunnelComponent } from '../../dashboard/widgets/threat-widgets';
import { G2LiveThreatsComponent } from '../../dashboard-3/widgets/g2/g2-live-threats.component';

/** Group B: Cost of Doing Nothing, Priority — Where to Focus, Live Threats (Threat Board + Hit List). */
export const GROUP_B: WidgetDef[] = [
  // Cost of Doing Nothing
  {
    // Combination: D3 headline + graph, with the original design's options (model switch incl. all bands).
    id: 'cyq-cdn-1-traj', code: 'CyQ-CDN-1-Traj', name: 'Trajectory', family: 'Cost of Doing Nothing',
    summary: 'Risk in 12 months if critical gaps stay open, against your plan or across all likelihood bands', icon: 'trend-up',
    size: { w: 6, h: 12 }, minSize: { w: 4, h: 8 },
    component: CdnTrajectoryComponent, source: 'old+D3',
  },
  {
    id: 'cyq-cdn-2-why', name: 'Why cost of doing nothing compounds', family: 'Cost of Doing Nothing',
    summary: 'Open critical gaps, matching actively-exploited CVEs and the ATT&CK tactics behind the compounding', icon: 'network',
    size: { w: 6, h: 14 }, minSize: { w: 4, h: 7 },
    component: CostOfDoingNothingComponent, inputs: { part: 'why' }, source: 'old',
    linkedTo: 'Follows Trajectory',
  },

  // Priority — Where to Focus
  {
    id: 'cyq-priority-1-sort', code: 'CyQ-Priority-1-sort', name: 'Overall, By engine, By work', family: 'Priority — Where to Focus',
    summary: 'Switch the priority view between the overall map, engines and work types', icon: 'layers',
    size: { w: 12, h: 3 }, minSize: { w: 4, h: 3 },
    component: PriorityFocusComponent, inputs: { part: 'sort' }, source: 'old',
  },
  {
    id: 'cyq-priority-2-rxe', code: 'CyQ-Priority-2-RxE', name: 'Risk × effort', family: 'Priority — Where to Focus',
    summary: 'Open gaps on a risk by effort map; enable zone change to move the policy thresholds', icon: 'route',
    size: { w: 6, h: 10 }, minSize: { w: 4, h: 7 },
    component: PriorityFocusComponent, inputs: { part: 'map' }, source: 'none',
  },
  {
    id: 'cyq-priority-3-zones', code: 'CyQ-Priority-3-Zones', name: 'Priority zones', family: 'Priority — Where to Focus',
    summary: 'Quick Wins, Big Bets, Low-Hanging and Backlog, overall or by engine and work type', icon: 'target',
    size: { w: 6, h: 9 }, minSize: { w: 4, h: 6 },
    component: PriorityZonesComponent, source: 'D1',
    linkedTo: 'Follows Overall, By engine, By work',
  },

  // Live Threats — Threat Board
  {
    id: 'cyq-livet-1-ltr', code: 'CyQ-LiveT-1-LTR', name: 'Active targets, defence domains, critical audit gaps', family: 'Live Threats — Threat Board',
    summary: 'Live threats tracked, defence domains covered and critical audit gaps, with the scope picker', icon: 'radar',
    size: { w: 6, h: 4 }, minSize: { w: 4, h: 3 },
    component: ThreatRadarComponent, inputs: { part: 'header' }, source: 'D2',
  },
  {
    id: 'cyq-livet-2-ff', code: 'CyQ-LiveT-2-FF', name: 'Filtration funnel', family: 'Live Threats — Threat Board',
    summary: 'How the global vulnerability pool narrows to what is exposed in our estate', icon: 'funnel',
    size: { w: 6, h: 8 }, minSize: { w: 4, h: 5 },
    component: ThreatFunnelComponent, inputs: { bare: true }, source: 'D1',
  },
  {
    id: 'cyq-livet-3-mxe', code: 'CyQ-LiveT-3-MxE', name: 'Categorisation · Match × Exposure', family: 'Live Threats — Threat Board',
    summary: 'Threats by how surely they match our estate and how exposed we are, as verdicts', icon: 'grid',
    size: { w: 6, h: 7 }, minSize: { w: 4, h: 5 },
    component: ThreatRadarComponent, inputs: { part: 'matrix' }, source: 'D2',
    linkedTo: 'Follows the scope picked on Active targets, defence domains, critical audit gaps',
  },
  {
    id: 'cyq-livet-4-radar', code: 'CyQ-LiveT-4-Radar', name: 'Sweep: active 360° defence scope', family: 'Live Threats — Threat Board',
    summary: 'Top 10 live threats on a radar; the centre is the most immediate', icon: 'radar',
    size: { w: 4, h: 11 }, minSize: { w: 4, h: 7 },
    component: G2LiveThreatsComponent, inputs: { part: 'radar' }, source: 'D3',
  },
  {
    id: 'cyq-livet-5-top10', code: 'CyQ-LiveT-5-top10', name: 'Top 10 highest vulnerabilities', family: 'Live Threats — Threat Board',
    summary: 'Priority queue of the ten most urgent vulnerabilities, with the full dossier on click', icon: 'alert',
    size: { w: 6, h: 17 }, minSize: { w: 4, h: 7 },
    component: ThreatRadarComponent, inputs: { part: 'top10' }, source: 'old',
  },

  // Live Threats — Hit List
  {
    id: 'cyq-livet-action', code: 'CyQ-LiveT-Action', name: 'Act now, Attend, Monitor, Watch, Track', family: 'Live Threats — Hit List',
    summary: 'Live threats in five action buckets; pick one to filter the hit list', icon: 'target',
    size: { w: 6, h: 4 }, minSize: { w: 4, h: 4 },
    component: ThreatHitlistComponent, inputs: { part: 'buckets' }, source: 'D2',
  },
  {
    id: 'cyq-livet-hit', code: 'CyQ-LiveT-HIT', name: 'Hit list', family: 'Live Threats — Hit List',
    summary: 'The threats in the picked action bucket, with CVSS, EPSS and the remediation ladder', icon: 'bug',
    size: { w: 6, h: 8 }, minSize: { w: 4, h: 6 },
    // D3 "Highest-priority CVEs" list style, fed by the hit-list items the buckets count.
    component: HitListCvesComponent, source: 'D3',
    linkedTo: 'Follows Act now, Attend, Monitor, Watch, Track',
  },
];
