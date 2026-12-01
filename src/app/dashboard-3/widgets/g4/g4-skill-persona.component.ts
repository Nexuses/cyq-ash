import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, VizBarRowComponent } from '../../../ui/viz/viz';
import { G4_BASE_STYLES, G4_TIP_STYLES, G4TipCtl } from './g4-shared';

type Tier = 'L1' | 'L2' | 'L3';
interface TierRow { skill: Tier; caption: string; count: number; pct: number; tone: string; cells: number }
interface Gap { skill?: string; domain?: string }

/** Legacy L1/L2/L3 colours mapped to tokens (same as Dashboard 2). */
const TONES: Record<Tier, string> = { L1: 'var(--cq-good)', L2: 'var(--cq-accent-2)', L3: 'var(--cq-accent)' };
const CAPTION: Record<Tier, string> = { L1: 'Entry level', L2: 'Practitioner', L3: 'Expert' };
const CELLS = 100;

/** Exactly the legacy loadData() bucketing: contains 'L1' → L1, contains 'L3' → L3, anything else → L2. */
function tierOf(g: Gap): Tier {
  const sk = String(g.skill || '').trim().toUpperCase();
  return sk.includes('L1') ? 'L1' : sk.includes('L3') ? 'L3' : 'L2';
}

/**
 * Dashboard 3 · Skill / persona distribution (client: cyq-skill-persona-tag-distribution).
 * Open gaps (endpoint open-gaps) split by skill tier as a 100-cell waffle (1 cell = 1% of gaps),
 * tier rows with share + count, click a tier to drill into its gaps by domain in place.
 */
@Component({
  selector: 'g4-skill-persona',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, VizBarRowComponent, InsightComponent],
  template: `
    <div class="root" (pointerleave)="hover.set(null); tips.hide()">
      <div class="hero">
        <span class="cq-metric num" [cqCountUp]="total()"></span>
        <span class="cap">open gaps by the skill tier needed to close them</span>
      </div>

      <div class="waffle" role="img" [attr.aria-label]="aria()">
        @for (c of cells(); track $index) {
          <span class="cell" [style.--tone]="c.tone" [style.--d]="$index" [class.dim]="isDim(c.skill)"
                (pointerenter)="hover.set(c.skill)" (pointermove)="tip($event, c.skill)"></span>
        }
      </div>
      <span class="scale cq-data">1 cell = 1% of {{ total().toLocaleString('en-US') }} gaps</span>

      <div class="tiers">
        @for (r of rows(); track r.skill) {
          <button type="button" class="tier cq-anim-host" [style.--tone]="r.tone" [class.on]="focus() === r.skill" [attr.aria-expanded]="selected() === r.skill"
                  [attr.aria-label]="r.skill + ' ' + r.caption + ': ' + r.count + ' gaps, ' + r.pct + '%. Show gaps by domain'"
                  (pointerenter)="hover.set(r.skill)" (focus)="hover.set(r.skill)" (blur)="hover.set(null)" (click)="toggle(r.skill)">
            <span class="sw"></span>
            <span class="lbl"><strong>{{ r.skill }}</strong><small>{{ r.caption }}</small></span>
            <span class="bar"><span [style.width.%]="r.pct"></span></span>
            <span class="pc num">{{ r.pct }}%</span>
            <span class="ct num">{{ r.count.toLocaleString('en-US') }}</span>
            <span class="chev"><cq-icon name="chevron-down" [size]="13" /></span>
          </button>
          @if (selected() === r.skill) {
            <div class="drill">
              <span class="cq-label">{{ r.skill }} gaps by domain</span>
              @for (d of drill(); track d.domain) {
                <cq-viz-bar-row [tech]="d.domain" [label]="d.domain" [sub]="d.share + '% of ' + r.skill" [value]="d.count"
                                [pct]="d.bar" [tone]="r.tone" [interactive]="false" />
              }
            </div>
          }
        }
      </div>

      @if (l3(); as e) {
        <cq-insight eyebrow="Expert load">
          <b>{{ e.pct }}%</b> of open gaps ({{ e.count.toLocaleString('en-US') }}) need expert L3 skills@if (l1(); as b) {@if (e.count > b.count) {, more than the {{ b.count.toLocaleString('en-US') }} that entry-level L1 staff can close} @else {, against {{ b.count.toLocaleString('en-US') }} that entry-level L1 staff can close}}.
        </cq-insight>
      }

      @if (tips.tip(); as tp) {
        <div class="g4-tip" [class.below]="tp.below" role="tooltip" [style.left.px]="tp.x" [style.top.px]="tp.y">
          <strong>{{ tp.title }}</strong>
          @for (l of tp.lines; track $index) { <span>{{ l }}</span> }
        </div>
      }
    </div>
  `,
  styles: [G4_BASE_STYLES + G4_TIP_STYLES + `
    .hero { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
    .cap { font: var(--cq-text-small); color: var(--cq-text-2); }
    .waffle { display: grid; grid-template-columns: repeat(20, 1fr); gap: 3px; }
    .cell { aspect-ratio: 1; border-radius: var(--cq-r-chip); background: var(--tone); cursor: default;
            animation: pop 450ms var(--cq-ease) both; animation-delay: calc(var(--d) * 7ms);
            transition: opacity var(--cq-d-base) var(--cq-ease); }
    .cell.dim { opacity: .2; }
    @keyframes pop { from { opacity: 0; transform: scale(.3); } }
    .scale { color: var(--cq-text-3); margin-top: -4px; }

    .tiers { display: flex; flex-direction: column; gap: 2px; }
    .tier { display: grid; grid-template-columns: 10px 84px minmax(30px, 1fr) 44px 36px 14px; align-items: center; gap: 8px; width: 100%;
            padding: 7px 8px; border: 1px solid transparent; border-radius: var(--cq-r-chip); background: transparent; text-align: left; cursor: pointer;
            transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); }
    .tier:hover, .tier.on { background: var(--cq-surface-2); }
    .tier[aria-expanded="true"] { border-color: color-mix(in srgb, var(--tone) 40%, transparent); background: var(--cq-surface-2); }
    .tier:focus-visible { outline-offset: -2px; }
    .sw { width: 10px; height: 10px; border-radius: 3px; background: var(--tone); }
    .lbl { display: flex; flex-direction: column; min-width: 0; }
    .lbl strong { font: 600 12px/1.2 var(--cq-font-mono); letter-spacing: .04em; color: var(--cq-text); }
    .lbl small { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; }
    .bar { height: 6px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); overflow: hidden; }
    .bar span { display: block; height: 100%; border-radius: inherit; background: var(--tone); }
    .pc { font: 700 13px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; }
    .ct { font: var(--cq-text-data); color: var(--cq-text-3); text-align: right; }
    .chev { display: grid; place-items: center; color: var(--cq-text-3); transition: transform var(--cq-d-base) var(--cq-ease); }
    .tier[aria-expanded="true"] .chev { transform: rotate(180deg); color: var(--tone); }
    .drill { display: flex; flex-direction: column; gap: 2px; padding: 6px 16px 10px 28px; animation: cq-fade var(--cq-d-slow) var(--cq-ease) both; }
    .drill .cq-label { margin-bottom: 2px; }

    @container w2 (max-width: 300px) {
      .tier { grid-template-columns: 10px minmax(0, 1fr) 44px 40px 14px; }
      .bar { display: none; }
      .drill { padding-left: 12px; }
    }
    @container w2 (min-width: 900px) { .waffle { grid-template-columns: repeat(25, 1fr); max-width: 760px; } }
  `],
})
export class G4SkillPersonaComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  protected readonly tips = new G4TipCtl();

  private readonly gaps = signal<Gap[]>([]);
  protected readonly hover = signal<Tier | null>(null);
  protected readonly selected = signal<Tier | null>(null);
  protected readonly focus = computed(() => this.hover() ?? this.selected());

  protected readonly total = computed(() => this.gaps().length);
  protected readonly rows = computed<TierRow[]>(() => {
    const counts: Record<Tier, number> = { L1: 0, L2: 0, L3: 0 };
    for (const g of this.gaps()) counts[tierOf(g)]++;
    const tot = this.total() || 1;
    const tiers: Tier[] = ['L1', 'L2', 'L3'];
    // Largest-remainder rounding so the waffle always has exactly 100 cells.
    const raw = tiers.map(k => (counts[k] / tot) * CELLS);
    const cells = raw.map(Math.floor);
    let left = CELLS - cells.reduce((a, b) => a + b, 0);
    raw.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((a, b) => b.r - a.r).forEach(({ i }) => { if (left > 0 && this.total()) { cells[i]++; left--; } });
    return tiers.map((k, i) => ({
      skill: k, caption: CAPTION[k], count: counts[k], tone: TONES[k], cells: cells[i],
      pct: Math.round((counts[k] / tot) * 1000) / 10, // legacy: one decimal
    }));
  });
  protected readonly cells = computed(() => this.rows().flatMap(r => Array.from({ length: r.cells }, () => ({ skill: r.skill, tone: r.tone }))));
  protected readonly l3 = computed(() => (this.total() ? this.rows().find(r => r.skill === 'L3') ?? null : null));
  protected readonly l1 = computed(() => this.rows().find(r => r.skill === 'L1') ?? null);

  /** Drill: the selected tier's gaps counted by domain (derived from the same open-gaps payload). */
  protected readonly drill = computed(() => {
    const t = this.selected();
    if (!t) return [];
    const by = new Map<string, number>();
    for (const g of this.gaps()) if (tierOf(g) === t) by.set(g.domain || 'Unassigned', (by.get(g.domain || 'Unassigned') || 0) + 1);
    const tierTotal = [...by.values()].reduce((a, b) => a + b, 0) || 1;
    const list = [...by.entries()].sort((a, b) => b[1] - a[1]);
    const max = list[0]?.[1] || 1;
    return list.map(([domain, count]) => ({ domain, count, share: Math.round((count / tierTotal) * 100), bar: (count / max) * 100 }));
  });

  constructor() {
    const res = endpoint<any>('open-gaps');
    this.gaps.set(res && Array.isArray(res.gaps) ? res.gaps : []);
  }

  protected toggle(t: Tier): void { this.selected.update(v => (v === t ? null : t)); }
  protected isDim(t: Tier): boolean { const f = this.focus(); return !!f && f !== t; }
  protected aria(): string { return this.rows().map(r => `${r.skill} ${r.count} gaps (${r.pct}%)`).join(', '); }
  protected tip(e: PointerEvent, t: Tier): void {
    const r = this.rows().find(x => x.skill === t);
    if (!r) return;
    this.tips.show(e, (this.el.nativeElement as HTMLElement).querySelector('.root'), `${r.skill} · ${r.caption}`,
      [`${r.count.toLocaleString('en-US')} gaps · ${r.pct}% of ${this.total().toLocaleString('en-US')}`]);
  }
}
