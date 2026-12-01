import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { endpoint } from '../../../dashboard-2/dash2.model';
import { EScope, EScopePickerComponent } from '../../../dashboard-2/widgets/e/e-shared';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent } from '../../../ui/viz/viz';
import { G4_BASE_STYLES } from './g4-shared';

type Ring = 'type' | 'role';
interface Slice { id: string; label: string; value: number; tone: string; icon: string; sub: string }

/** Control-type slice tones/icons by payload id (legacy colours mapped to tokens, same as Dashboard 2). */
const TYPE_STYLE: Record<string, { tone: string; icon: string }> = {
  technology: { tone: 'var(--cq-accent)', icon: 'server' },
  process: { tone: 'var(--cq-accent-2)', icon: 'route' },
  policy: { tone: 'var(--cq-text-3)', icon: 'book' },
};

/**
 * Defense role mix: the client widget (cyq-defense-role-tag-mix) ships these slices as constants, no endpoint.
 * Values unchanged (same as Dashboard 2's EDefenseRoleTagMixComponent).
 */
const ROLE_SLICES: Slice[] = [
  { id: 'preventive', label: 'Preventive', value: 1840, tone: 'var(--cq-accent)', icon: 'shield', sub: 'Stops attacks before impact' },
  { id: 'detective', label: 'Detective', value: 764, tone: 'var(--cq-good)', icon: 'eye', sub: 'Spots activity in progress' },
  { id: 'telemetry', label: 'Telemetry & Logging', value: 320, tone: 'var(--cq-accent-2)', icon: 'activity', sub: 'Records evidence' },
  { id: 'recovery', label: 'Recovery & Restore', value: 142, tone: 'var(--cq-medium)', icon: 'refresh', sub: 'Brings services back' },
  { id: 'responsive', label: 'Responsive', value: 59, tone: 'var(--cq-critical)', icon: 'bolt', sub: 'Contains incidents' },
];

const C = 100;
const R_OUT = 84, R_IN = 62, SW_OUT = 15, SW_IN = 13;

/**
 * Dashboard 3 · Control nature. Combines the client's Control-type mix (endpoint control-type-mix)
 * and Defense role tag mix into one concentric ring: outer = Technology / Process / Policy,
 * inner = Preventive / Detective / Telemetry / Recovery / Responsive. The toggle picks which ring leads.
 */
@Component({
  selector: 'g4-control-nature',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EScopePickerComponent, CyqIconComponent, CountUpDirective, InsightComponent],
  template: `
    <div class="root" (pointerleave)="hover.set(null)">
      <div class="toolbar">
        <div class="cq-seg" role="group" aria-label="Choose ring">
          <button type="button" [class.is-active]="ring() === 'type'" [attr.aria-pressed]="ring() === 'type'" (click)="setRing('type')">Type</button>
          <button type="button" [class.is-active]="ring() === 'role'" [attr.aria-pressed]="ring() === 'role'" (click)="setRing('role')">Defense role</button>
        </div>
        <span class="sp"></span>
        @if (ring() === 'type') { <e-scope-picker [domain]="scopeDomain()" [tech]="scopeTech()" (scopeChanged)="onScope($event)" /> }
      </div>

      <div class="content">
        <div class="chart">
          <svg viewBox="0 0 200 200" class="donut" role="img"
               [attr.aria-label]="'Outer ring control type of ' + typeTotal() + ' controls; inner ring defense role of ' + roleTotal() + ' controls'">
            <circle [attr.cx]="C" [attr.cy]="C" [attr.r]="rOut" class="track" [attr.stroke-width]="swOut" />
            <circle [attr.cx]="C" [attr.cy]="C" [attr.r]="rIn" class="track" [attr.stroke-width]="swIn" />
            @for (a of outerArcs(); track a.s.id; let i = $index) {
              <circle [attr.cx]="C" [attr.cy]="C" [attr.r]="rOut" class="arc" [style.--i]="i" [attr.stroke-width]="swOut"
                      [class.lead]="ring() === 'type'" [class.on]="focus()?.id === a.s.id" [class.dim]="isDim('type', a.s.id)"
                      [attr.stroke]="a.s.tone" [attr.stroke-dasharray]="a.dash" [attr.stroke-dashoffset]="a.offset"
                      (pointerenter)="hover.set({ ring: 'type', id: a.s.id })" (click)="pick('type', a.s.id)" />
            }
            @for (a of innerArcs(); track a.s.id; let i = $index) {
              <circle [attr.cx]="C" [attr.cy]="C" [attr.r]="rIn" class="arc" [style.--i]="i + 3" [attr.stroke-width]="swIn"
                      [class.lead]="ring() === 'role'" [class.on]="focus()?.id === a.s.id" [class.dim]="isDim('role', a.s.id)"
                      [attr.stroke]="a.s.tone" [attr.stroke-dasharray]="a.dash" [attr.stroke-dashoffset]="a.offset"
                      (pointerenter)="hover.set({ ring: 'role', id: a.s.id })" (click)="pick('role', a.s.id)" />
            }
          </svg>
          <div class="core" aria-live="polite">
            @if (focus(); as f) {
              <span class="cq-metric-sm num">{{ f.value.toLocaleString('en-US') }}</span>
              <span class="cl">{{ f.label }}</span>
              <span class="pct num">{{ pct(f.value, focusTotal()) }}% of {{ focusTotal().toLocaleString('en-US') }}</span>
            } @else {
              <span class="cq-metric-sm num" [cqCountUp]="leadTotal()"></span>
              <span class="cl">controls</span>
              <span class="pct">{{ ring() === 'type' ? 'outer ring' : 'inner ring' }}</span>
            }
          </div>
        </div>

        <div class="legend">
          @for (s of leadSlices(); track s.id) {
            <button type="button" class="lg cq-anim-host" [style.--tone]="s.tone" [class.on]="focus()?.id === s.id" [attr.aria-pressed]="pinned()?.id === s.id"
                    (pointerenter)="hover.set({ ring: ring(), id: s.id })" (focus)="hover.set({ ring: ring(), id: s.id })" (blur)="hover.set(null)"
                    (click)="pick(ring(), s.id)">
              <span class="mk"><cq-icon [name]="s.icon" [size]="14" /></span>
              <span class="lbl"><strong>{{ s.label }}</strong><small>{{ s.sub }}</small></span>
              <span class="v num"><b>{{ s.value.toLocaleString('en-US') }}</b> {{ pct(s.value, leadTotal()) }}%</span>
              <span class="bar"><span [style.width.%]="pct(s.value, leadTotal())"></span></span>
            </button>
          }
        </div>
      </div>

      @if (ring() === 'type') {
        @if (typeInsight()) {
          <cq-insight eyebrow="Insight"><span [innerHTML]="typeInsight()"></span></cq-insight>
        }
      } @else {
        <cq-insight eyebrow="Balance" tone="var(--cq-medium)">
          <b>{{ pct(prevent(), roleTotal()) }}%</b> of controls are preventive; only <b>{{ recover().toLocaleString('en-US') }} ({{ pct(recover(), roleTotal()) }}%)</b> cover recovery and response.
        </cq-insight>
      }
    </div>
  `,
  styles: [G4_BASE_STYLES + `
    .toolbar { display: flex; align-items: center; gap: var(--cq-s2); flex-wrap: wrap; }
    .content { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: center; }
    .root > cq-insight { margin-top: auto; }
    .chart { position: relative; width: min(210px, 100%); aspect-ratio: 1; margin: 0 auto; }
    .donut { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
    .track { fill: none; stroke: var(--cq-surface-3); }
    .arc { fill: none; cursor: pointer; opacity: .42; transition: opacity var(--cq-d-base) var(--cq-ease), stroke-width var(--cq-d-base) var(--cq-ease);
           animation: arc-in var(--cq-d-draw) var(--cq-ease) both; animation-delay: calc(var(--i) * 80ms); }
    .arc.lead { opacity: 1; }
    .arc.on { opacity: 1; stroke-width: 20; }
    .arc.dim { opacity: .18; }
    @keyframes arc-in { from { stroke-dasharray: 0 999; } }
    .core { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; pointer-events: none; text-align: center; padding: 0 56px; }
    .core .cq-metric-sm { color: var(--cq-text); }
    .cl { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-2); line-height: 1.25; }
    .pct { font: var(--cq-text-data); color: var(--cq-text-3); }

    .legend { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .lg { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; grid-template-areas: "mk lbl v" "mk bar bar"; column-gap: 10px; row-gap: 5px; align-items: center;
          width: 100%; padding: 6px 8px; border: 1px solid transparent; border-radius: var(--cq-r-chip); background: transparent; text-align: left; cursor: pointer;
          transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); }
    .lg:hover, .lg.on { background: var(--cq-surface-2); }
    .lg[aria-pressed="true"] { border-color: color-mix(in srgb, var(--tone) 45%, transparent); }
    .lg:focus-visible { outline-offset: -2px; }
    .mk { grid-area: mk; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 8px; color: var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); }
    .lbl { grid-area: lbl; display: flex; flex-direction: column; min-width: 0; }
    .lbl strong { font: 600 12px/1.3 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lbl small { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .v { grid-area: v; font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; }
    .v b { color: var(--cq-text); font-weight: 700; }
    .bar { grid-area: bar; height: 4px; border-radius: 999px; background: var(--cq-surface-3); overflow: hidden; }
    .bar span { display: block; height: 100%; border-radius: inherit; background: var(--tone); transition: width var(--cq-d-slow) var(--cq-ease); }

    @container w2 (min-width: 560px) { .content { grid-template-columns: minmax(180px, 220px) 1fr; } }
    @container w2 (min-width: 900px) { .content { grid-template-columns: 300px 1fr; gap: var(--cq-s8); } .chart { width: 300px; } }
  `],
})
export class G4ControlNatureComponent {
  protected readonly C = C;
  protected readonly rOut = R_OUT; protected readonly rIn = R_IN;
  protected readonly swOut = SW_OUT; protected readonly swIn = SW_IN;

  protected readonly ring = signal<Ring>('type');
  protected readonly scopeDomain = signal('');
  protected readonly scopeTech = signal('');
  protected readonly hover = signal<{ ring: Ring; id: string } | null>(null);
  protected readonly pinnedKey = signal<{ ring: Ring; id: string } | null>(null);

  protected readonly typeSlices = signal<Slice[]>([]);
  protected readonly typeTotal = signal(0);
  protected readonly typeInsight = signal('');
  protected readonly roleSlices = ROLE_SLICES;
  protected readonly roleTotal = computed(() => ROLE_SLICES.reduce((a, s) => a + s.value, 0));

  protected readonly leadSlices = computed(() => (this.ring() === 'type' ? this.typeSlices() : this.roleSlices));
  protected readonly leadTotal = computed(() => (this.ring() === 'type' ? this.typeTotal() : this.roleTotal()));
  private readonly find = (k: { ring: Ring; id: string } | null): Slice | null =>
    k ? (k.ring === 'type' ? this.typeSlices() : this.roleSlices).find(s => s.id === k.id) ?? null : null;
  protected readonly pinned = computed(() => this.find(this.pinnedKey()));
  private readonly focusKey = computed(() => this.hover() ?? this.pinnedKey());
  protected readonly focus = computed(() => this.find(this.focusKey()));
  protected readonly focusTotal = computed(() => (this.focusKey()?.ring === 'role' ? this.roleTotal() : this.typeTotal()));
  protected readonly outerArcs = computed(() => this.arcs(this.typeSlices(), this.typeTotal(), R_OUT));
  protected readonly innerArcs = computed(() => this.arcs(this.roleSlices, this.roleTotal(), R_IN));
  protected readonly prevent = computed(() => ROLE_SLICES.find(s => s.id === 'preventive')!.value);
  protected readonly recover = computed(() => ROLE_SLICES.filter(s => s.id === 'recovery' || s.id === 'responsive').reduce((a, s) => a + s.value, 0));

  constructor() { this.load(); }

  /** Legacy fetchData(): request was ?domain=&tech=; the bundled payload is a single response. */
  private load(): void {
    const res = endpoint<any>('control-type-mix');
    if (!res || !Array.isArray(res.slices)) return;
    const slices: Slice[] = res.slices.map((s: any) => ({
      id: s.id, label: s.label, value: s.value, sub: s.subtext || '',
      tone: TYPE_STYLE[s.id]?.tone ?? 'var(--cq-accent)', icon: TYPE_STYLE[s.id]?.icon ?? 'layers',
    }));
    this.typeSlices.set(slices);
    this.typeTotal.set(res.total || slices.reduce((a, s) => a + s.value, 0));
    this.typeInsight.set(res.insight || '');
  }

  protected onScope(s: EScope): void { this.scopeDomain.set(s.domain); this.scopeTech.set(s.tech); this.load(); }
  protected setRing(r: Ring): void { this.ring.set(r); this.pinnedKey.set(null); this.hover.set(null); }
  protected pick(r: Ring, id: string): void {
    if (r !== this.ring()) this.ring.set(r);
    const cur = this.pinnedKey();
    this.pinnedKey.set(cur && cur.ring === r && cur.id === id ? null : { ring: r, id });
  }
  protected isDim(r: Ring, id: string): boolean {
    const k = this.focusKey();
    return !!k && k.ring === r && k.id !== id;
  }
  protected pct(v: number, total: number): number { return total ? Math.round((v / total) * 100) : 0; }

  /** Arc dash/offset with a small visual gap between slices (gap never exceeds a third of a slice). */
  private arcs(slices: Slice[], total: number, r: number): Array<{ s: Slice; dash: string; offset: number }> {
    const circ = 2 * Math.PI * r;
    let acc = 0;
    return slices.map(s => {
      const len = total ? (s.value / total) * circ : 0;
      const gap = Math.min(2.5, len / 3);
      const out = { s, dash: `${Math.max(0, len - gap)} ${circ}`, offset: -acc };
      acc += len;
      return out;
    });
  }
}
