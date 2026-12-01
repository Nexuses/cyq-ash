import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { OperationalGapLinks } from '../../../widgets/links/operational-gap-analysis.links';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import {
  D_CSS, DSplitComponent, DTreeComponent, DomainNode, EFFORT, OPEN_GAPS_PAYLOAD, PRIORITY_PAYLOAD, QUAD, SKILL, quadSplits, skillSplits,
} from './d-shared';
import { BarZoneItem, CostCategoriesMap, DCostTiersComponent, DStrategyComponent } from './gap-analysis-parts';

interface RoleItem { id: 'light' | 'moderate' | 'project'; label: string; gaps: number; riskCutPct: number; manDays: number }
interface SkillLevelItem { id: string; label: string; sub: string; gaps: number; manDays: number; riskCutPct: number; color: string; availableEngineers?: number | string | null; splits?: Record<string, number> }
interface ConfigCategoryItem { name: string; gaps: number; manDays: number; riskCutPct: number; color: string; skillSplit?: Record<string, number>; splits?: Record<string, number> }
type Tab = 'cost' | 'strategy' | 'effort' | 'skill' | 'config';

const BASE_COST: CostCategoriesMap = {
  autonomous: { id: 'autonomous', title: 'Autonomous Remediation', sub: 'Opex: No · Capex: No', tag: 'Zero Additional Cost', gaps: 260, manDays: 390, riskCutPct: 22, opex: 0, capex: 0, color: '#10b981', skill: 'L1 / L2 Internal Engineers', desc: '', splits: { qw: 184, lh: 76, bb: 0, bg: 0 } },
  cost_approval: { id: 'cost_approval', title: 'Remediation That Needs Cost Approval', sub: 'Opex: Yes · Capex: No', tag: 'Operational Budget Required', gaps: 715, manDays: 4290, riskCutPct: 61, opex: 4504500, capex: 0, color: '#f59e0b', skill: 'L2 / L3 Specialist Support', desc: '', splits: { qw: 0, lh: 0, bb: 624, bg: 91 } },
  capex_opex: { id: 'capex_opex', title: 'Capex Opex Both Required', sub: 'Opex: Yes · Capex: Yes', tag: 'Strategic Capital Investment', gaps: 196, manDays: 2940, riskCutPct: 17, opex: 3283000, capex: 6860000, color: '#ef4444', skill: 'L3 Architecture & Procurement', desc: '', splits: { qw: 0, lh: 0, bb: 150, bg: 46 } },
};
const BASE_ZONES: BarZoneItem[] = [
  { id: 'qw', name: 'Quick Wins', icon: '⚡', sub: 'Low Effort · High Risk', gaps: 184, pct: 16, riskCutPct: 28, manDays: 276, totalCost: 0, color: '#10b981', textColor: '#34d399' },
  { id: 'lh', name: 'Low-Hanging', icon: '🫗', sub: 'Low Effort · Low Risk', gaps: 76, pct: 7, riskCutPct: 8, manDays: 114, totalCost: 0, color: '#f59e0b', textColor: '#fbbf24' },
  { id: 'bb', name: 'Big Bets', icon: '◎', sub: 'High Effort · High Risk', gaps: 774, pct: 66, riskCutPct: 56, manDays: 6120, totalCost: 14031450, color: '#ef4444', textColor: '#f87171' },
  { id: 'bg', name: 'Backlog', icon: '🗓', sub: 'High Effort · Low Risk', gaps: 137, pct: 11, riskCutPct: 8, manDays: 1110, totalCost: 1872000, color: '#64748b', textColor: '#94a3b8' },
];
const CONFIG_PREVIEW = 12;

/** Port of legacy loadPriorityData() (operational variant). Same payload for every scope in the bundled mock. */
function loadPriority(res: any) {
  const roles: RoleItem[] = [
    { id: 'light', label: 'Light', gaps: 260, riskCutPct: 22, manDays: 390 },
    { id: 'moderate', label: 'Moderate', gaps: 715, riskCutPct: 61, manDays: 4290 },
    { id: 'project', label: 'Project', gaps: 196, riskCutPct: 17, manDays: 2940 },
  ];
  for (const r of roles) {
    const src = res?.roles?.[r.id];
    if (src) { r.gaps = src.gaps ?? r.gaps; r.riskCutPct = src.risk_cut_pct ?? r.riskCutPct; r.manDays = src.man_days ?? r.manDays; }
  }
  let cost = BASE_COST;
  const cc = res?.cost_categories;
  if (cc) {
    const m = (k: keyof CostCategoriesMap) => ({ ...BASE_COST[k], ...cc[k], riskCutPct: cc[k].risk_cut_pct ?? BASE_COST[k].riskCutPct, manDays: cc[k].man_days ?? BASE_COST[k].manDays, splits: cc[k].splits ?? cc[k].quadrant_split ?? BASE_COST[k].splits });
    cost = { autonomous: m('autonomous'), cost_approval: m('cost_approval'), capex_opex: m('capex_opex') };
  }
  const zones: BarZoneItem[] = res?.quadrants?.length ? res.quadrants : BASE_ZONES;
  let skills: SkillLevelItem[] = [
    { id: 'l1', label: 'L1', sub: '', gaps: 193, manDays: 712, riskCutPct: 16, color: '#10b981', availableEngineers: 'NA', splits: { qw: 84, lh: 12, bb: 71, bg: 36 } },
    { id: 'l2', label: 'L2', sub: '', gaps: 725, manDays: 3954, riskCutPct: 62, color: '#38bdf8', availableEngineers: 'NA', splits: { qw: 70, lh: 61, bb: 509, bg: 57 } },
    { id: 'l3', label: 'L3', sub: '', gaps: 253, manDays: 2954, riskCutPct: 22, color: '#a855f7', availableEngineers: 'NA', splits: { qw: 6, lh: 6, bb: 226, bg: 31 } },
  ];
  if (res?.skill_levels?.length) {
    skills = res.skill_levels.map((sk: any) => ({
      id: sk.id, label: sk.label, sub: sk.sub, gaps: sk.gaps, manDays: sk.man_days, riskCutPct: sk.risk_cut_pct, color: sk.color,
      availableEngineers: (sk.available_engineers !== undefined && sk.available_engineers !== null && sk.available_engineers !== '') ? sk.available_engineers : 'NA',
      splits: sk.splits ?? sk.quadrant_split,
    }));
  }
  const configs: ConfigCategoryItem[] = (res?.config_categories ?? []).map((c: any) => ({
    name: c.name, gaps: c.gaps, manDays: c.man_days, riskCutPct: c.risk_cut_pct, color: c.color, skillSplit: c.skill_split, splits: c.splits ?? c.quadrant_split,
  }));
  return { openGaps: res?.open_gaps || 0, roles, cost, zones, skills, configs };
}

/** "Operational Gap Analysis" (legacy operational-gap-analysis-widget, Remediation v35). */
@Component({
  selector: 'cq-d-operational-gap-analysis',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, DTreeComponent, DSplitComponent, DCostTiersComponent, DStrategyComponent],
  template: `
    <div class="oga" [class.solo]="part !== 'all'">
      @if (part === 'all' || part === 'dt') {
      <aside class="tree well" [class.solo]="part === 'dt'">
        <cq-d-tree [showTitle]="part === 'all'" [compact]="part === 'dt'" [nodes]="nodes" [expanded]="expanded()" [selDomain]="selDomain()" [selTech]="selTech()"
                   [domainCounts]="domainCounts" [techCounts]="techCounts" [techMatch]="techMatch"
                   allLabel="All" [allActive]="!selDomain()"
                   (domain)="selectDomain($event)" (tech)="selectTech($event.d, $event.t)" (toggle)="toggleExpanded($event)" (all)="clearScope()" />
      </aside>
      }

      @if (part !== 'dt') {
      <main class="main">
        <div class="top">
          @if (part === 'all') { <span class="eyebrow">Operational gap analysis</span> }
          <span class="scope"><span class="cq-muted">Scope:</span> <strong>{{ scopeLabel() }}</strong> <span class="cq-muted num">({{ data.openGaps }} Gaps)</span></span>
        </div>

        @if (part === 'all' || part === 'verdict') {
        <div class="verdict" aria-live="polite">
          <span class="v-ico"><cq-icon name="check" [size]="18" /></span>
          <div>
            @if (part === 'all') { <span class="eyebrow">Operational verdict</span> }
            @if (tab() === 'strategy') {
              <p class="fade-in">Prioritizing <span class="pill-q" [style.color]="QUAD.qw.color" [style.background]="QUAD.qw.soft"><cq-icon name="bolt" [size]="11" /> Quick Wins</span>
                delivers an immediate <strong class="g num">{{ qw?.riskCutPct ?? 28 }}%</strong> risk reduction in just <strong class="c num">{{ qw?.manDays ?? 276 }}</strong> man-days at $0 cost.
                The remaining <strong class="r num">{{ bb?.riskCutPct ?? 56 }}%</strong> of risk sits in <span class="pill-q" [style.color]="QUAD.bb.color" [style.background]="QUAD.bb.soft"><cq-icon name="target" [size]="11" /> Big Bets</span>
                (<span class="num">{{ bb?.gaps ?? 774 }}</span> gaps) requiring project resource allocation.</p>
            } @else {
              <p class="fade-in">Your internal team can retire <strong class="g num">{{ data.cost.autonomous.riskCutPct }}%</strong> of open risk autonomously.
                The remaining <strong class="r num">{{ data.cost.capex_opex.riskCutPct }}%</strong> requires architecture governance and executive capital sign-off.</p>
            }
          </div>
        </div>
        }

        @if (part === 'all' || part === 'op') {
        <div class="seg-scroll tabs">
          <div class="cq-seg" role="tablist" aria-label="View">
            @for (t of tabs; track t.key) {
              <button role="tab" type="button" class="cq-anim-host" [class.is-active]="tab() === t.key" [attr.aria-selected]="tab() === t.key" (click)="tab.set(t.key)">
                <cq-icon [name]="t.icon" [size]="13" /> {{ t.label }}
              </button>
            }
          </div>
        </div>

        @switch (tab()) {
          @case ('cost') { <cq-d-cost-tiers [cats]="data.cost" variant="op" /> }
          @case ('strategy') { <cq-d-strategy [zones]="data.zones" variant="op" [alwaysCost]="false" /> }
          @case ('effort') {
            <div class="owners">
              @for (r of data.roles; track r.id; let i = $index) {
                <article class="owner rise cq-anim-host" [style.--i]="i" [style.--oc]="effort[r.id].color">
                  <div class="o-top">
                    <span class="o-ico"><cq-icon [name]="effort[r.id].icon" [size]="18" /></span>
                    <div class="o-val"><span class="num" [cqCountUp]="r.manDays"></span><small>man-days</small></div>
                  </div>
                  <div class="o-name">{{ r.label }}</div>
                  <div class="o-meta"><span class="num">{{ r.gaps }}</span> gaps · <span class="rc num">{{ r.riskCutPct }}% risk cut</span></div>
                  <div class="o-meter"><span [style.width.%]="r.riskCutPct"></span></div>
                </article>
              }
            </div>
          }
          @case ('skill') {
            <div class="owners">
              @for (sk of data.skills; track sk.id; let i = $index) {
                <article class="owner rise cq-anim-host" [style.--i]="i" [style.--oc]="skillColor(sk.id)">
                  <div class="o-top">
                    <span class="o-ico"><cq-icon name="users" [size]="18" /></span>
                    <div class="o-val"><span class="num" [cqCountUp]="sk.manDays"></span><small>man-days</small></div>
                  </div>
                  <div class="o-name">{{ sk.label }}</div>
                  <div class="o-meta"><span class="num">{{ sk.gaps }}</span> gaps · <span class="rc num">{{ sk.riskCutPct }}% risk cut</span></div>
                  <div class="eng"><span class="cq-muted">Team availability:</span>
                    <b [class.cq-muted]="sk.availableEngineers === 'NA'">{{ (sk.availableEngineers !== null && sk.availableEngineers !== undefined && sk.availableEngineers !== '') ? sk.availableEngineers : 'NA' }}</b>
                  </div>
                  <cq-d-split [items]="qSplit(sk.splits, sk.gaps)" label="Priority split" />
                </article>
              }
            </div>
          }
          @case ('config') {
            <div class="cfgs">
              @for (c of visibleConfigs(); track c.name; let i = $index) {
                <article class="cfg rise" [style.--i]="i < 12 ? i : 0">
                  <div class="cf-top">
                    <span class="cf-name"><span class="q-dot" [style.background]="c.color"></span>{{ c.name }}</span>
                    <div class="cf-val"><span class="num">{{ categoryManDays(c) }}</span><small>{{ totalEngineers > 0 ? ('days / ' + totalEngineers + ' eng') : 'man-days' }}</small></div>
                  </div>
                  <div class="o-meta"><span class="num">{{ c.gaps }}</span> gaps · <span class="rc num">{{ c.riskCutPct }}% risk cut</span>
                    @if (totalEngineers > 0) { <span class="cq-muted"> · ({{ c.manDays }} total md)</span> }
                  </div>
                  <cq-d-split [items]="sSplit(c.skillSplit, c.gaps)" label="Skill split" />
                  <cq-d-split [items]="qSplit(c.splits, c.gaps)" label="Priority split" />
                </article>
              }
            </div>
            @if (data.configs.length > previewCount) {
              <button type="button" class="cq-btn more" (click)="showAllConfigs.set(!showAllConfigs())" [attr.aria-expanded]="showAllConfigs()">
                {{ showAllConfigs() ? 'Show fewer' : 'Show all ' + data.configs.length + ' config categories' }}
                <cq-icon name="chevron-down" [size]="13" [class.flip]="showAllConfigs()" />
              </button>
            }
          }
        }
        }
      </main>
      }
    </div>
  `,
  styles: [D_CSS + `
    .oga { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: start; }
    .tree { padding: var(--cq-s3); max-height: 280px; display: flex; flex-direction: column; }
    @container w2 (min-width: 860px) { .oga { grid-template-columns: 250px minmax(0, 1fr); } .tree { max-height: 640px; position: sticky; top: 0; } }
    .main { display: flex; flex-direction: column; gap: var(--cq-s4); min-width: 0; }
    /* single sheet row (part mode) */
    .oga.solo { grid-template-columns: minmax(0, 1fr); }
    .tree.solo { max-height: none; position: static; padding: 0; background: none; border: 0; }
    .top { display: flex; align-items: center; justify-content: space-between; gap: var(--cq-s2); flex-wrap: wrap; }
    .scope { font: var(--cq-text-body); }
    .scope strong { color: var(--cq-accent); font-weight: 700; }
    .tabs .cq-seg button { height: 30px; padding: 0 12px; }

    .owners { display: grid; grid-template-columns: 1fr; gap: var(--cq-s3); }
    @container w2 (min-width: 640px) { .owners { grid-template-columns: repeat(3, 1fr); } }
    .owner, .cfg {
      position: relative; display: flex; flex-direction: column; gap: 10px; padding: var(--cq-s4); border-radius: var(--cq-r-inner);
      border: 1px solid var(--cq-border); background: var(--cq-surface-2); min-width: 0; overflow: hidden;
      transition: border-color var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease);
    }
    .owner::before { content: ""; position: absolute; inset: 0 0 auto 0; height: 3px; background: var(--oc); }
    .owner:hover, .cfg:hover { border-color: var(--cq-border-strong); transform: translateY(-2px); }
    .o-top, .cf-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
    .o-ico { width: 36px; height: 36px; border-radius: var(--cq-r-inner); display: grid; place-items: center; color: var(--oc); background: color-mix(in srgb, var(--oc) 14%, transparent); }
    .o-val, .cf-val { text-align: right; }
    .o-val span { display: block; font: var(--cq-text-metric); color: var(--oc); }
    .cf-val span { display: block; font: var(--cq-text-metric-sm); color: var(--cq-accent-2); }
    .o-val small, .cf-val small { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .o-name { font: var(--cq-text-title); font-size: 16px; }
    .o-meta { font: var(--cq-text-small); color: var(--cq-text-2); }
    .rc { color: var(--cq-critical); font-weight: 700; }
    .o-meter { height: 5px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); overflow: hidden; }
    .o-meter span { display: block; height: 100%; background: var(--oc); border-radius: inherit; transform-origin: left; animation: grow var(--cq-d-draw) var(--cq-ease) both; }
    @keyframes grow { from { transform: scaleX(0); } }
    .eng { display: flex; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: var(--cq-r-inner); background: var(--cq-surface); border: 1px solid var(--cq-border); font: var(--cq-text-small); }
    .eng b { font-weight: 700; }

    .cfgs { display: grid; grid-template-columns: 1fr; gap: var(--cq-s3); }
    @container w2 (min-width: 560px) { .cfgs { grid-template-columns: 1fr 1fr; } }
    @container w2 (min-width: 1240px) { .cfgs { grid-template-columns: repeat(3, 1fr); } }
    .cf-name { display: inline-flex; align-items: center; gap: 8px; font: var(--cq-text-title); min-width: 0; }
    .more { align-self: center; height: 34px; padding: 0 16px; }
    .flip { transform: rotate(180deg); }
  `],
})
export class DOperationalGapAnalysisComponent {
  protected readonly QUAD = QUAD;
  protected readonly effort = EFFORT;
  protected readonly previewCount = CONFIG_PREVIEW;
  protected readonly tabs: Array<{ key: Tab; label: string; icon: string }> = [
    { key: 'cost', label: 'Cost of Remediation', icon: 'coins' },
    { key: 'strategy', label: 'Prioritization Strategy', icon: 'activity' },
    { key: 'effort', label: 'Effort', icon: 'clock' },
    { key: 'skill', label: 'Skill Levels', icon: 'users' },
    { key: 'config', label: 'Config Category', icon: 'settings' },
  ];

  /** 'all' = whole widget; 'dt' = scope tree; 'verdict' = scope + verdict; 'op' = scope + tabbed panel (CyQ-OGA-1/2/3). */
  @Input() part: 'all' | 'dt' | 'verdict' | 'op' = 'all';
  /* Scope and tab live in OperationalGapLinks so the tree drives the verdict and the panel, and the verdict follows the tab. */
  private readonly links = inject(OperationalGapLinks);
  protected readonly tab = this.links.tab;
  protected readonly selDomain = this.links.domain;
  protected readonly selTech = this.links.tech;
  private readonly selTechLabel = this.links.techLabel;
  protected readonly showAllConfigs = signal(false);

  /* Tree + counts from /open-gaps (legacy loadOpenGapsCounts). */
  protected readonly nodes: DomainNode[] = OPEN_GAPS_PAYLOAD?.domain_nodes ?? [];
  protected readonly expanded = signal<ReadonlySet<string>>(new Set(this.nodes.filter(n => n.expanded).map(n => n.name)));
  protected readonly domainCounts: Record<string, number> = {};
  protected readonly techCounts: Record<string, number> = {};

  /*
   * Legacy reloads /priority-focus with ?domain=&tech= on every scope change. The bundled mock returns the
   * same payload regardless of params and the legacy code does no client-side filtering, so values are identical.
   */
  protected readonly data = loadPriority(PRIORITY_PAYLOAD);
  protected readonly qw = this.data.zones.find(z => z.id === 'qw');
  protected readonly bb = this.data.zones.find(z => z.id === 'bb');

  /** Legacy totalAvailableEngineers. */
  protected readonly totalEngineers = (() => {
    let count = 0, has = false;
    for (const sk of this.data.skills) if (typeof sk.availableEngineers === 'number' && sk.availableEngineers > 0) { count += sk.availableEngineers; has = true; }
    return has ? count : 0;
  })();

  constructor() {
    const dCount: Record<string, number> = {}, tCount: Record<string, number> = {};
    for (const g of OPEN_GAPS_PAYLOAD?.gaps ?? []) {
      const dKey = (g.domain || '').toLowerCase();
      const tKey = `${dKey}_${(g.tech || '').toLowerCase()}`;
      dCount[dKey] = (dCount[dKey] || 0) + 1;
      tCount[tKey] = (tCount[tKey] || 0) + 1;
    }
    for (const d of this.nodes) {
      this.domainCounts[d.name] = dCount[d.name.toLowerCase()] || 0;
      for (const t of d.technologies) this.techCounts[d.name + '|' + t.code] = tCount[`${d.name.toLowerCase()}_${t.code.toLowerCase()}`] || 0;
    }
  }

  protected readonly scopeLabel = computed(() => {
    if (!this.selDomain()) return 'All Domains (Enterprise)';
    if (!this.selTech() || this.selTech() === 'All') return this.selDomain();
    return `${this.selDomain()} → ${this.selTechLabel() || this.selTech()}`;
  });

  protected readonly visibleConfigs = computed(() => this.showAllConfigs() ? this.data.configs : this.data.configs.slice(0, CONFIG_PREVIEW));

  protected techMatch = (d: DomainNode, t: { code: string }) => this.selDomain() === d.name && this.selTech() === t.code;

  protected selectDomain(d: DomainNode): void {
    if (this.selDomain() === d.name && !this.selTech()) {
      this.toggleExpanded(d.name);
    } else {
      this.selDomain.set(d.name); this.selTech.set(''); this.selTechLabel.set('');
      this.setExpanded(d.name, true);
    }
  }
  protected selectTech(d: DomainNode, t: { code: string; label: string }): void {
    this.selDomain.set(d.name); this.selTech.set(t.code); this.selTechLabel.set(t.label);
  }
  protected clearScope(): void { this.selDomain.set(''); this.selTech.set(''); this.selTechLabel.set(''); }
  protected toggleExpanded(name: string): void { this.setExpanded(name, !this.expanded().has(name)); }
  private setExpanded(name: string, on: boolean): void { const s = new Set(this.expanded()); on ? s.add(name) : s.delete(name); this.expanded.set(s); }

  protected skillColor(id: string): string { return SKILL[id]?.color ?? 'var(--cq-accent)'; }
  protected qSplit = (s: Record<string, number> | undefined, total: number) => quadSplits(s, total);
  protected sSplit = (s: Record<string, number> | undefined, total: number) => skillSplits(s, total);
  protected categoryManDays(c: ConfigCategoryItem): number {
    return this.totalEngineers > 0 ? Math.round((c.manDays / this.totalEngineers) * 10) / 10 : c.manDays;
  }
}
