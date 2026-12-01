import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, TechGlyphComponent, VizMeterComponent, VizRingComponent, VizSegment, VizTankComponent } from '../../../ui/viz/viz';
import { endpoint } from '../../../dashboard-2/dash2.model';
import type { UKCCycle, UKCOverall, UKCPhase } from '../../../dashboard-2/widgets/f/unified-kill-chain.component';
import { G1Tip, G1_TIP_CSS, covTone, g1Tip } from './g1-shared';

type CycleKey = 'initial_foothold' | 'network_propagation' | 'action_on_objectives';
/** Cycle identity (same token mapping as Dashboard 2). Coverage bands use the semantic risk scale. */
const CYCLE_TOKEN: Record<string, string> = { initial_foothold: 'var(--cq-good)', network_propagation: 'var(--cq-medium)', action_on_objectives: 'var(--cq-critical)' };
const CYCLE_META: Record<string, { code: string; range: string }> = {
  initial_foothold: { code: 'In', range: 'Phases 1–8' }, network_propagation: { code: 'Through', range: 'Phases 9–14' }, action_on_objectives: { code: 'Out', range: 'Phases 15–18' },
};
/** Short phase labels used on the client diagram. */
const SHORT: Record<string, string> = {
  reconnaissance: 'Recon', weaponization: 'Weaponize', exploitation: 'Exploit', persistence: 'Persist', exfiltration: 'Exfil', collection: 'Collect',
  social_engineering: 'Social Eng.', defense_evasion: 'Def. Evasion', c2: 'C2', privilege_escalation: 'Priv. Esc.', credential_access: 'Cred. Access', lateral_movement: 'Lateral Move',
};

@Component({
  selector: 'cq-g1-unified-kill-chain',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, VizTankComponent, VizRingComponent, VizMeterComponent, TechGlyphComponent, InsightComponent],
  template: `
    <div class="w" (pointerleave)="tip.set(null)">
      <section class="top">
        <div class="hero">
          <div class="h-num"><span class="big" [cqCountUp]="overall.coverage_pct" [decimals]="1" suffix="%"></span>
            <span class="h-cap"><span class="cq-label">Kill-chain coverage</span><strong>{{ fmt(overall.yes) }} of {{ fmt(overall.total) }} controls pass</strong></span></div>
          <cq-viz-meter [segments]="overallSplit()" [legend]="false" [height]="8" />
        </div>
        <label class="scope cq-anim-host">
          <cq-icon name="filter" [size]="13" />
          <select [value]="domain()" (change)="onDomain($any($event.target).value)" aria-label="Domain scope">
            <option value="All Domains">All domains (enterprise)</option>
            @for (d of domains; track d) { <option [value]="d">{{ d }}</option> }
          </select>
          <cq-icon name="chevron-down" [size]="13" />
        </label>
      </section>

      <!-- 3 cycles × 18 phases as coverage tanks -->
      <section class="lanes">
        @for (c of cycles; track c.id) {
          <div class="lane" [class.off]="!!selCycle() && selCycle() !== c.id" [style.--c]="cycleTone(c.id)" [style.--n]="c.phase_ids.length">
            <button type="button" class="c-head cq-anim-host" [class.on]="selCycle() === c.id" [attr.aria-pressed]="selCycle() === c.id"
                    [attr.aria-label]="c.name + ': ' + c.coverage_pct + '% coverage, ' + c.no + ' open gaps. Focus this cycle'"
                    (click)="selectCycle(c.id)" (pointermove)="cycleTip($event, c)" (focus)="cycleTip($event, c)" (blur)="tip.set(null)" (pointerleave)="tip.set(null)">
              <cq-viz-ring [value]="c.coverage_pct" [size]="46" [stroke]="5" [sweep]="1" [tone]="cycleTone(c.id)" [label]="c.name">
                <span class="r-v">{{ round(c.coverage_pct) }}</span>
              </cq-viz-ring>
              <span class="c-t">
                <span class="c-code">{{ c.cycle_code || meta(c.id).code }} · {{ meta(c.id).range }}</span>
                <strong>{{ c.name }}</strong>
                <span class="c-sub">{{ fmt(c.no) }} open gaps · {{ c.subtitle }}</span>
              </span>
            </button>
            <div class="phases">
              @for (p of phasesOf(c); track p.id) {
                <button type="button" class="ph" [class.sel]="selPhase() === p.id" [class.dim]="!!selPhase() && selPhase() !== p.id" [class.weak]="isWeak(p)"
                        [attr.aria-pressed]="selPhase() === p.id"
                        [attr.aria-label]="p.order + '. ' + p.name + ': ' + (p.total ? p.coverage_pct + '% coverage, ' + p.no + ' open gaps' : 'no applicable controls') + (isWeak(p) ? ', weakest phase' : '')"
                        (click)="selectPhase(p.id)" (pointermove)="phaseTip($event, p)" (focus)="phaseTip($event, p)" (blur)="tip.set(null)" (pointerleave)="tip.set(null)">
                  @if (p.total) {
                    <cq-viz-tank [value]="p.coverage_pct" [tone]="tone(p.coverage_pct)" [height]="62" />
                  } @else {
                    <span class="na" title="No applicable controls">–</span>
                  }
                  <span class="ph-o">{{ p.order }}</span>
                  <span class="ph-l">{{ short(p) }}</span>
                </button>
              }
            </div>
          </div>
        }
      </section>
      <div class="legend">
        <span><i [style.background]="tone(70)"></i>≥ 70%</span><span><i [style.background]="tone(60)"></i>50–69%</span><span><i [style.background]="tone(40)"></i>&lt; 50%</span>
        <span><i class="weak-k"></i>Weakest phases</span><span><i class="na-k"></i>No controls</span>
      </div>

      <!-- phase detail, in place -->
      @if (phase(); as p) {
        <section class="detail" [style.--c]="cycleTone(p.cycle_id)" aria-live="polite">
          <header class="d-head">
            <div class="d-t">
              <span class="cq-label">{{ p.cycle_name }} · Phase {{ p.order }}</span>
              <h4>{{ p.name }}</h4>
              <p>{{ p.description }}</p>
            </div>
            <button type="button" class="cq-btn is-icon cq-anim-host" (click)="selPhase.set(null)" aria-label="Close phase detail"><cq-icon name="close" [size]="13" /></button>
          </header>
          <div class="d-stats">
            <span class="d-score" [style.color]="tone(p.coverage_pct)">{{ p.coverage_pct }}%</span>
            <cq-viz-meter class="d-meter" [segments]="phaseSplit(p)" [height]="10" />
          </div>
          @if (p.controls?.length) {
            <div class="g-head"><span class="cq-label">Open gaps to act on</span><span class="hint">{{ p.controls!.length }} listed · {{ manDays(p) }} man-days</span></div>
            <ul class="gaps">
              @for (g of visibleGaps(p); track $index) {
                <li class="gap" (pointermove)="showTip($event, g.domain + ' · ' + g.tech, g.skill + ' resource · ' + g.mandays + ' man-days')" (pointerleave)="tip.set(null)">
                  <span class="g-mark"><cq-tech-glyph [tech]="g.tech" [size]="16" /></span>
                  <span class="g-voice">{{ g.operational_voice }}</span>
                  <span class="g-skill">{{ g.skill }}</span>
                  <span class="g-md"><span class="md-t"><i [style.width.%]="mdPct(p, g.mandays)"></i></span><b>{{ g.mandays }}</b></span>
                </li>
              }
            </ul>
            @if (p.controls!.length > 5) {
              <button type="button" class="more" (click)="allGaps.set(!allGaps())" [attr.aria-expanded]="allGaps()">
                <cq-icon [name]="allGaps() ? 'chevron-down' : 'chevron-right'" [size]="13" />{{ allGaps() ? 'Show top 5 gaps' : 'Show all ' + p.controls!.length + ' gaps' }}
              </button>
            }
          } @else {
            <p class="empty"><cq-icon name="check" [size]="14" />{{ p.total ? 'All controls passed for this phase in the selected scope.' : 'No controls map to this phase in the selected scope.' }}</p>
          }
        </section>
      }

      @if (weakest(); as w) {
        <cq-insight eyebrow="Weakest phase" tone="var(--cq-high)">
          <b>{{ w.p.name }}</b> is the weakest phase at <b>{{ w.p.coverage_pct }}%</b> and holds {{ fmt(w.p.no) }} of the {{ fmt(w.c?.no ?? 0) }} open gaps in {{ w.p.cycle_name }} ({{ w.share }}%).
        </cq-insight>
      }

      @if (tip(); as t) { <div class="g1-tip" [style.left.px]="t.x" [style.top.px]="t.y"><strong>{{ t.title }}</strong>{{ t.text }}</div> }
    </div>
  `,
  styles: [G1_TIP_CSS, `
    :host { display: block; position: relative; min-width: 0; }
    .w { display: flex; flex-direction: column; gap: var(--cq-s4); min-width: 0; }
    .top { display: flex; align-items: flex-start; gap: var(--cq-s4); flex-wrap: wrap; }
    .hero { flex: 1 1 260px; max-width: 420px; display: flex; flex-direction: column; gap: 8px; }
    .h-num { display: flex; align-items: flex-end; gap: 12px; }
    .big { font: 700 38px/1 var(--cq-font-sans); letter-spacing: -.03em; font-variant-numeric: tabular-nums; color: var(--cq-text); }
    .h-cap { display: flex; flex-direction: column; padding-bottom: 3px; }
    .h-cap strong { font: 600 13px/1.3 var(--cq-font-sans); color: var(--cq-text-2); }
    .scope { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 8px 0 10px; border-radius: var(--cq-r-pill);
             background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text-3); cursor: pointer; max-width: 100%; }
    .scope:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .scope select { appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: var(--cq-text); font: var(--cq-text-small); font-weight: 600; outline: none; cursor: pointer; min-width: 0; max-width: 190px; text-overflow: ellipsis; }
    .scope select option { background: var(--cq-surface-solid); color: var(--cq-text); }

    .lanes { display: grid; grid-template-columns: 1fr; gap: 10px; }
    @container w2 (min-width: 900px) { .lanes { grid-template-columns: 8fr 6fr 4.6fr; } }
    .lane { --c: var(--cq-accent); display: flex; flex-direction: column; gap: 10px; padding: 10px; border-radius: var(--cq-r-inner); background: var(--cq-surface-2); min-width: 0;
            transition: opacity var(--cq-d-base) var(--cq-ease); }
    .lane.off { opacity: .4; }
    .lane.off:hover { opacity: .8; }
    .c-head { display: flex; align-items: center; gap: 10px; padding: 4px; margin: -4px; border: 1px solid transparent; border-radius: var(--cq-r-chip); background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; min-width: 0; }
    .c-head:hover { background: var(--cq-surface-3); }
    .c-head.on { border-color: color-mix(in srgb, var(--c) 50%, transparent); }
    .c-head:focus-visible { outline: 2px solid var(--cq-accent); }
    .r-v { font: 700 12px/1 var(--cq-font-mono); color: var(--cq-text); }
    .c-t { display: flex; flex-direction: column; min-width: 0; }
    .c-code { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--c); }
    .c-t strong { font: 600 13px/1.25 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .c-sub { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .phases { display: grid; grid-template-columns: repeat(auto-fill, minmax(50px, 1fr)); gap: 4px; }
    @container w2 (min-width: 600px) and (max-width: 899px) {
      .lane { display: grid; grid-template-columns: 176px minmax(0, 1fr); align-items: center; gap: 10px; }
      .phases { grid-template-columns: repeat(8, minmax(0, 1fr)); }
    }
    @container w2 (min-width: 900px) { .phases { grid-template-columns: repeat(var(--n), minmax(0, 1fr)); } }
    .ph { position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 2px 4px; border: 1px solid transparent; border-radius: var(--cq-r-chip);
          background: transparent; color: inherit; font: inherit; cursor: pointer; min-width: 0; transition: opacity var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .ph:hover { background: var(--cq-surface-3); }
    .ph.sel { background: color-mix(in srgb, var(--c) 12%, transparent); border-color: color-mix(in srgb, var(--c) 55%, transparent); }
    .ph.dim { opacity: .45; }
    .ph:focus-visible { outline: 2px solid var(--cq-accent); }
    .ph.weak::after { content: ""; position: absolute; top: 3px; right: 6px; width: 7px; height: 7px; border-radius: 50%; background: var(--cq-high); box-shadow: 0 0 0 2px var(--cq-surface-2); }
    .na { width: 34px; height: 62px; display: grid; place-items: center; border-radius: var(--cq-r-chip); color: var(--cq-text-3); font: 600 12px/1 var(--cq-font-mono);
          background: repeating-linear-gradient(-55deg, var(--cq-surface-3) 0 2px, transparent 2px 6px); box-shadow: inset 0 0 0 1px var(--cq-border); }
    .ph-o { font: var(--cq-text-data); color: var(--cq-text-3); line-height: 1; }
    .ph-l { font: 600 10.5px/1.2 var(--cq-font-sans); color: var(--cq-text-2); text-align: center; max-width: 100%; overflow-wrap: normal; }
    .legend { display: flex; gap: 6px 14px; flex-wrap: wrap; margin-top: -4px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .legend i { width: 9px; height: 9px; border-radius: 3px; }
    .legend i.weak-k { border-radius: 50%; background: var(--cq-high); }
    .legend i.na-k { background: repeating-linear-gradient(-55deg, var(--cq-text-3) 0 1.5px, transparent 1.5px 4px); box-shadow: inset 0 0 0 1px var(--cq-border-strong); }

    .detail { --c: var(--cq-accent); display: flex; flex-direction: column; gap: 12px; padding: var(--cq-s4); border-radius: var(--cq-r-inner); background: var(--cq-surface-2);
              animation: cq-rise 380ms var(--cq-ease) both; }
    .d-head { display: flex; align-items: flex-start; gap: 10px; }
    .d-t { flex: 1; min-width: 0; }
    .d-t .cq-label { color: var(--c); }
    .d-t h4 { margin: 2px 0 0; font: 600 17px/1.25 var(--cq-font-sans); color: var(--cq-text); }
    .d-t p { margin: 4px 0 0; font: var(--cq-text-small); color: var(--cq-text-3); }
    .d-stats { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
    .d-score { font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; }
    .d-meter { flex: 1 1 240px; }
    .g-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .hint { font: var(--cq-text-data); color: var(--cq-text-3); }
    .gaps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; max-height: 360px; overflow-y: auto; }
    .gap { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto 92px; align-items: center; gap: 10px; padding: 6px; border-radius: var(--cq-r-chip); }
    .gap:hover { background: var(--cq-surface-3); }
    .g-mark { display: grid; place-items: center; width: 28px; height: 28px; border-radius: var(--cq-r-chip); color: var(--cq-accent); background: var(--cq-accent-soft); }
    .g-voice { font: var(--cq-text-small); color: var(--cq-text); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .g-skill { font: 600 11px/1 var(--cq-font-mono); color: var(--cq-text-2); padding: 3px 6px; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); }
    .g-md { display: grid; grid-template-columns: 1fr 28px; align-items: center; gap: 6px; }
    .md-t { height: 5px; border-radius: var(--cq-r-chip); background: var(--cq-surface-3); overflow: hidden; }
    .md-t i { display: block; height: 100%; border-radius: var(--cq-r-chip); background: var(--cq-accent); }
    .g-md b { font: 600 11px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; }
    @container w2 (max-width: 519px) { .gap { grid-template-columns: 28px minmax(0, 1fr) 52px; } .g-skill { display: none; } .g-md { grid-template-columns: 1fr; } .md-t { display: none; } }
    .more { align-self: flex-start; display: inline-flex; align-items: center; gap: 4px; padding: 5px 8px; margin-left: -8px; border: 0; border-radius: var(--cq-r-chip);
            background: transparent; color: var(--cq-accent); font: 600 12px/1 var(--cq-font-sans); cursor: pointer; }
    .more:hover { background: var(--cq-accent-soft); }
    .more:focus-visible { outline: 2px solid var(--cq-accent); }
    .empty { display: flex; align-items: center; gap: 8px; margin: 0; font: var(--cq-text-small); color: var(--cq-good); }
    @media (prefers-reduced-motion: reduce) { .detail { animation: none; } }
  `],
})
export class G1UnifiedKillChainComponent {
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  protected overall: UKCOverall = { total: 2794, yes: 1625, no: 1169, coverage_pct: 58.2, risk_pct: 41.8 };
  protected cycles: UKCCycle[] = [];
  protected phases: UKCPhase[] = [];
  protected domains: string[] = [];

  protected readonly domain = signal('All Domains');
  protected readonly selCycle = signal<string | null>(null);
  protected readonly selPhase = signal<string | null>(null);
  protected readonly allGaps = signal(false);
  protected readonly tip = signal<G1Tip | null>(null);

  constructor() { this.load(); }

  /** Legacy re-requested ?domain=…; the bundled mock returns the same payload (as in Dashboard 2). */
  private load(): void {
    const res = endpoint<any>('unified-kill-chain');
    if (res?.overall) {
      this.overall = res.overall;
      this.cycles = res.cycles || [];
      this.phases = res.phases || [];
      this.domains = res.filters?.available_domains ?? [];
    }
  }

  protected readonly phase = computed(() => this.phases.find(p => p.id === this.selPhase()) ?? null);
  protected readonly overallSplit = computed<VizSegment[]>(() => [
    { label: 'Controls passed', value: this.overall.yes, tone: 'var(--cq-good)' },
    { label: 'Open gaps', value: this.overall.no, tone: 'var(--cq-critical)', hatch: true },
  ]);
  /** Weakest = coverage at or below the third-lowest among phases with controls. */
  private readonly weakCut = computed(() => {
    const vals = this.phases.filter(p => p.total > 0).map(p => p.coverage_pct).sort((a, b) => a - b);
    return vals.length ? vals[Math.min(2, vals.length - 1)] : -1;
  });
  protected readonly weakest = computed(() => {
    const live = this.phases.filter(p => p.total > 0);
    if (!live.length) return null;
    const p = live.reduce((a, b) => (b.coverage_pct < a.coverage_pct ? b : a));
    const c = this.cycles.find(x => x.id === p.cycle_id);
    return { p, c, share: c?.no ? Math.round((p.no / c.no) * 100) : 0 };
  });

  protected phasesOf(c: UKCCycle): UKCPhase[] {
    return c.phase_ids.map(id => this.phases.find(p => p.id === id)).filter((p): p is UKCPhase => !!p);
  }
  protected isWeak(p: UKCPhase): boolean { return p.total > 0 && p.coverage_pct <= this.weakCut(); }
  protected short(p: UKCPhase): string { return SHORT[p.id] ?? p.name; }
  protected meta(id: string): { code: string; range: string } { return CYCLE_META[id] ?? { code: '', range: '' }; }
  protected cycleTone(id: string): string { return CYCLE_TOKEN[id as CycleKey] ?? 'var(--cq-accent)'; }
  protected tone(c: number): string { return covTone(c); }
  protected round(v: number): number { return Math.round(v); }
  protected fmt(n: number): string { return (n ?? 0).toLocaleString('en-US'); }
  protected phaseSplit(p: UKCPhase): VizSegment[] {
    return [{ label: 'Passed', value: p.yes, tone: 'var(--cq-good)' }, { label: 'Open gaps', value: p.no, tone: 'var(--cq-critical)', hatch: true }];
  }
  protected visibleGaps(p: UKCPhase) { return this.allGaps() ? p.controls ?? [] : (p.controls ?? []).slice(0, 5); }
  protected manDays(p: UKCPhase): number { return Math.round((p.controls ?? []).reduce((s, g) => s + (g.mandays || 0), 0) * 10) / 10; }
  protected mdPct(p: UKCPhase, md: number): number { const max = Math.max(...(p.controls ?? []).map(g => g.mandays || 0), 0.01); return (md / max) * 100; }

  protected selectPhase(id: string): void {
    this.tip.set(null); this.allGaps.set(false);
    if (this.selPhase() === id) { this.selPhase.set(null); return; }
    this.selPhase.set(id);
    const p = this.phases.find(x => x.id === id);
    if (p) this.selCycle.set(p.cycle_id);
  }
  protected selectCycle(id: string): void {
    if (this.selCycle() === id && !this.selPhase()) { this.selCycle.set(null); return; }
    this.selCycle.set(id); this.selPhase.set(null);
  }
  protected onDomain(v: string): void { this.domain.set(v); this.selCycle.set(null); this.selPhase.set(null); this.load(); }

  protected phaseTip(ev: Event, p: UKCPhase): void {
    this.tip.set(g1Tip(this.host, ev, `${p.order}. ${p.name}`, p.total ? `${p.coverage_pct}% · ${p.yes}/${p.total} passed · ${p.no} gaps` : 'No applicable controls'));
  }
  protected cycleTip(ev: Event, c: UKCCycle): void {
    this.tip.set(g1Tip(this.host, ev, c.name, `${c.coverage_pct}% · ${this.fmt(c.yes)}/${this.fmt(c.total)} passed · ${this.fmt(c.no)} gaps`));
  }
  protected showTip(ev: Event, title: string, text: string): void { this.tip.set(g1Tip(this.host, ev, title, text)); }
}
