import { Injectable, computed, signal } from '@angular/core';
import { MOCK_EXECUTIVE_DATA } from '../../services/mock-data';

/**
 * Single source of truth for the redesigned dashboard (CLAUDE.md rule 2).
 * Reads the existing CyQ dataset unchanged and derives every metric from it, so the
 * same number is identical in every widget. Gap-level metrics react to the domain scope.
 */

const P = '/executive-dashboard/';
const RAW = MOCK_EXECUTIVE_DATA as Record<string, any>;

export type Quadrant = 'qw' | 'bb' | 'lh' | 'bg';
export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';
export type Verdict = 'ACT' | 'ATTEND' | 'WATCH' | 'MONITOR';

export interface Gap {
  id: string; domain: string; tech: string; techLabel: string; configCategory: string;
  opVoice: string; actionGuidance: string; manDays: number; skill: 'L1' | 'L2' | 'L3';
  opex: number; capex: number; quadrant: Quadrant; severity: Severity | 'NA'; scoreGain: number;
}

export interface Threat {
  id: string; domain: string; tech_label: string; cve_id: string; sev: string; verdict: Verdict;
  title: string; category: string; cvss: string; epss: string; in_kev: boolean; match: string;
}

export const ALL = 'All domains';

export const DOMAIN_META: Record<string, { icon: string; short: string }> = {
  'Network Security': { icon: 'network', short: 'Network' },
  'Identity & Access': { icon: 'fingerprint', short: 'Identity' },
  'Application Security': { icon: 'app', short: 'AppSec' },
  'Endpoint Security': { icon: 'monitor', short: 'Endpoint' },
  'Security Operations': { icon: 'eye', short: 'SecOps' },
  'Data Security': { icon: 'database', short: 'Data' },
  'Email Security': { icon: 'mail', short: 'Email' },
};

export const QUADRANTS: Record<Quadrant, { label: string; hint: string; icon: string; tone: string; order: number }> = {
  qw: { label: 'Quick Wins', hint: 'High risk · light effort · do this week', icon: 'bolt', tone: 'var(--cq-good)', order: 0 },
  bb: { label: 'Big Bets', hint: 'High risk · project effort · plan it', icon: 'target', tone: 'var(--cq-critical)', order: 1 },
  lh: { label: 'Low-Hanging', hint: 'Lower risk · light effort · mop up', icon: 'sparkle', tone: 'var(--cq-low)', order: 2 },
  bg: { label: 'Backlog', hint: 'Lower risk · heavy effort · defer', icon: 'calendar', tone: 'var(--cq-text-3)', order: 3 },
};

export const SEVERITY_TONE: Record<string, string> = {
  Critical: 'var(--cq-critical)', High: 'var(--cq-high)', Medium: 'var(--cq-medium)', Low: 'var(--cq-low)',
};

export const VERDICT_META: Record<Verdict, { tone: string; hint: string }> = {
  ACT: { tone: 'var(--cq-critical)', hint: 'Confirmed match, exposed — fix now' },
  ATTEND: { tone: 'var(--cq-high)', hint: 'Likely match or partial exposure' },
  WATCH: { tone: 'var(--cq-medium)', hint: 'Possible match, contained' },
  MONITOR: { tone: 'var(--cq-low)', hint: 'Low match confidence' },
};

const sum = (xs: number[]) => xs.reduce((a, b) => a + (Number(b) || 0), 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

@Injectable({ providedIn: 'root' })
export class DashboardDataService {
  // ---- Raw, unchanged sources ----
  private readonly hierarchy: Array<{ domain: string; total_controls: number; technologies: Array<{ tech: string; label: string; total_controls: number }> }>
    = RAW[P + 'domain-hierarchy']?.hierarchy ?? [];
  readonly gaps: Gap[] = RAW[P + 'open-gaps']?.gaps ?? [];
  private readonly threePosture = RAW[P + '3r-threat-posture'] ?? {};
  private readonly residual = RAW[P + 'risk-removed-residual'] ?? {};
  private readonly exposure = RAW[P + 'threat-exposure'] ?? {};
  private readonly radar = RAW[P + 'threat-radar'] ?? {};

  // ---- Scope ----
  readonly scope = signal<string>(ALL);
  readonly domains = this.hierarchy.map(h => h.domain);
  readonly totalControls = sum(this.hierarchy.map(h => h.total_controls));

  setScope(domain: string): void { this.scope.set(this.domains.includes(domain) ? domain : ALL); }
  isScoped = computed(() => this.scope() !== ALL);

  readonly scopedGaps = computed(() => {
    const s = this.scope();
    return s === ALL ? this.gaps : this.gaps.filter(g => g.domain === s);
  });

  readonly scopedControls = computed(() => {
    const s = this.scope();
    return s === ALL ? this.totalControls : (this.hierarchy.find(h => h.domain === s)?.total_controls ?? 0);
  });

  readonly technologies = computed(() => {
    const s = this.scope();
    const doms = s === ALL ? this.hierarchy : this.hierarchy.filter(h => h.domain === s);
    return doms.flatMap(d => d.technologies.map(t => ({ ...t, domain: d.domain })));
  });

  // ---- Headline KPIs (scope-aware) ----
  readonly kpis = computed(() => {
    const g = this.scopedGaps();
    const controls = this.scopedControls();
    const bySev = (s: string) => g.filter(x => x.severity === s).length;
    return {
      controls,
      openGaps: g.length,
      closed: controls - g.length,
      closedPct: controls ? Math.round(((controls - g.length) / controls) * 100) : 0,
      critical: bySev('Critical'),
      high: bySev('High'),
      medium: bySev('Medium'),
      low: bySev('Low'),
      manDays: round1(sum(g.map(x => x.manDays))),
      opex: sum(g.map(x => x.opex)),
      capex: sum(g.map(x => x.capex)),
      technologies: this.technologies().length,
    };
  });

  readonly severitySplit = computed(() => {
    const k = this.kpis();
    return (['Critical', 'High', 'Medium', 'Low'] as Severity[]).map(s => ({
      key: s, value: k[s.toLowerCase() as 'critical' | 'high' | 'medium' | 'low'], tone: SEVERITY_TONE[s],
    }));
  });

  readonly skillSplit = computed(() => {
    const g = this.scopedGaps();
    return (['L1', 'L2', 'L3'] as const).map(level => {
      const items = g.filter(x => x.skill === level);
      return {
        level,
        label: level === 'L1' ? 'Foundational' : level === 'L2' ? 'Intermediate' : 'Expert',
        gaps: items.length,
        manDays: round1(sum(items.map(x => x.manDays))),
        pct: g.length ? Math.round((items.length / g.length) * 100) : 0,
      };
    });
  });

  readonly quadrants = computed(() => {
    const g = this.scopedGaps();
    return (Object.keys(QUADRANTS) as Quadrant[]).map(q => {
      const items = g.filter(x => x.quadrant === q);
      return {
        key: q, ...QUADRANTS[q],
        gaps: items.length,
        critical: items.filter(x => x.severity === 'Critical').length,
        manDays: round1(sum(items.map(x => x.manDays))),
        cost: sum(items.map(x => x.opex + x.capex)),
        pct: g.length ? Math.round((items.length / g.length) * 100) : 0,
      };
    });
  });

  /** Capex-free gaps can be closed with the existing team; the rest need budget sign-off. */
  readonly budgetSplit = computed(() => {
    const g = this.scopedGaps();
    const free = g.filter(x => !x.capex);
    const paid = g.filter(x => x.capex > 0);
    return {
      free: { gaps: free.length, manDays: round1(sum(free.map(x => x.manDays))), opex: sum(free.map(x => x.opex)) },
      paid: { gaps: paid.length, manDays: round1(sum(paid.map(x => x.manDays))), opex: sum(paid.map(x => x.opex)), capex: sum(paid.map(x => x.capex)) },
      freePct: g.length ? Math.round((free.length / g.length) * 100) : 0,
    };
  });

  /** Domain leaderboard (always enterprise-wide; the scoped domain is highlighted by the widget). */
  readonly domainRows = computed(() => this.hierarchy.map(h => {
    const g = this.gaps.filter(x => x.domain === h.domain);
    return {
      domain: h.domain,
      ...DOMAIN_META[h.domain],
      controls: h.total_controls,
      openGaps: g.length,
      critical: g.filter(x => x.severity === 'Critical').length,
      closedPct: h.total_controls ? Math.round(((h.total_controls - g.length) / h.total_controls) * 100) : 0,
      manDays: round1(sum(g.map(x => x.manDays))),
      techs: h.technologies.length,
    };
  }).sort((a, b) => b.openGaps - a.openGaps));

  /** Heatmap: domains × most common configuration categories, value = open gaps. */
  readonly heatmap = (() => {
    const counts = new Map<string, number>();
    for (const g of this.gaps) counts.set(g.configCategory, (counts.get(g.configCategory) ?? 0) + 1);
    const columns = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k]) => k);
    const rows = this.hierarchy.map(h => ({
      domain: h.domain,
      short: DOMAIN_META[h.domain]?.short ?? h.domain,
      cells: columns.map(col => {
        const items = this.gaps.filter(g => g.domain === h.domain && g.configCategory === col);
        return { category: col, gaps: items.length, critical: items.filter(i => i.severity === 'Critical').length };
      }),
    }));
    const max = Math.max(1, ...rows.flatMap(r => r.cells.map(c => c.gaps)));
    return { columns, rows, max };
  })();

  // ---- Enterprise-only sources ----
  readonly cyq = {
    score: Number(this.threePosture.cyqScore ?? this.threePosture.cyq_score ?? 0),
    target: Number(this.threePosture.targetScore ?? this.threePosture.target_score ?? 0),
    status: String(this.threePosture.cyqStatus ?? this.threePosture.cyq_status ?? ''),
    pillars: (this.threePosture.summaryCards ?? []).map((c: any) => ({
      key: c.key as string, label: c.label as string, value: Number(c.value), coveredOf: Number(c.coveredOf),
    })) as Array<{ key: string; label: string; value: number; coveredOf: number }>,
  };

  readonly posture = {
    total: Number(this.residual.total_controls ?? 0),
    segments: [
      { key: 'removed', label: 'Risk removed', count: Number(this.residual.green?.count ?? 0), manDays: Number(this.residual.green?.man_days ?? 0), tone: 'var(--cq-good)', hint: 'Controls fully in place (score 1)' },
      { key: 'partial', label: 'Partially mitigated', count: Number(this.residual.orange?.count ?? 0), manDays: Number(this.residual.orange?.man_days ?? 0), tone: 'var(--cq-medium)', hint: 'Partly in place (score 0.25–0.75)' },
      { key: 'open', label: 'Unmitigated', count: Number(this.residual.red?.count ?? 0), manDays: Number(this.residual.red?.man_days ?? 0), tone: 'var(--cq-critical)', hint: 'Missing controls (score 0)' },
    ],
  };

  readonly coverage = {
    overall: Number(this.exposure.overall?.coverage ?? 0),
    residualRisk: Number(this.exposure.overall?.residual_risk ?? 0),
    band: String(this.exposure.overall?.posture_band ?? ''),
    killChain: (this.exposure.kill_chain_segments ?? []).filter((k: any) => k.applicable).map((k: any) => ({
      id: k.id as string, label: k.label as string, coverage: Number(k.coverage), total: Number(k.total), open: Number(k.no),
    })) as Array<{ id: string; label: string; coverage: number; total: number; open: number }>,
    tactics: (this.exposure.tactic_segments ?? []).filter((t: any) => t.applicable).map((t: any) => ({
      id: t.id as string, label: t.label as string, phase: t.parentId as string, coverage: Number(t.coverage), total: Number(t.total), open: Number(t.no),
    })) as Array<{ id: string; label: string; phase: string; coverage: number; total: number; open: number }>,
    zones: (this.exposure.zones ?? []).map((z: any) => ({
      id: z.id as string, label: z.label as string, coverage: Number(z.coverage?.all ?? 0), prevent: Number(z.coverage?.prevent ?? 0), detect: Number(z.coverage?.detect ?? 0), risk: Number(z.risk), total: Number(z.total),
    })) as Array<{ id: string; label: string; coverage: number; prevent: number; detect: number; risk: number; total: number }>,
  };

  private readonly funnelRaw = this.radar.metadata?.funnel_summary ?? {};
  readonly funnel = [
    { key: 'pool', label: 'Known vulnerabilities', hint: 'Global CVE pool', value: Number(this.funnelRaw.global_cve_pool ?? 0) },
    { key: 'scan', label: 'Found in our estate', hint: 'VA scan & version match', value: Number(this.funnelRaw.va_scan_hits_count ?? 0) },
    { key: 'exploit', label: 'Exploitable', hint: 'CISA KEV / EPSS', value: Number(this.funnelRaw.exploitable_pool ?? 0) },
    { key: 'exposed', label: 'Exposed — verdict list', hint: 'Matched to our gaps', value: Number(this.funnelRaw.exposed_verdict_count ?? 0) },
  ];

  readonly threats: Threat[] = this.radar.threats ?? [];

  /** Timestamp of the threat-intel dataset, e.g. "9 Sep 2026". */
  readonly intelDate = (() => {
    const raw = this.radar.metadata?.created_utc;
    const d = raw ? new Date(raw) : null;
    return d && !isNaN(+d) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  })();

  readonly scopedThreats = computed(() => {
    const s = this.scope();
    return s === ALL ? this.threats : this.threats.filter(t => t.domain === s);
  });

  readonly verdicts = computed(() => {
    const t = this.scopedThreats();
    return (['ACT', 'ATTEND', 'WATCH', 'MONITOR'] as Verdict[]).map(v => ({ key: v, count: t.filter(x => x.verdict === v).length, ...VERDICT_META[v] }));
  });

  topThreats(verdict: Verdict, limit = 4): Threat[] {
    return this.scopedThreats()
      .filter(t => t.verdict === verdict)
      .sort((a, b) => (Number(b.cvss) - Number(a.cvss)) || (Number(b.epss) - Number(a.epss)))
      .slice(0, limit);
  }

  /** Gaps for the detail drawer, highest severity first. */
  gapsWhere(pred: (g: Gap) => boolean, limit = 40): Gap[] {
    const rank: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3, NA: 4 };
    return this.scopedGaps().filter(pred).sort((a, b) => (rank[a.severity] - rank[b.severity]) || (b.scoreGain - a.scoreGain)).slice(0, limit);
  }
}

export function formatMoney(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${Math.round(n)}`;
}
