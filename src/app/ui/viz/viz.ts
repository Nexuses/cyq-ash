import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewEncapsulation, AfterViewInit, computed, inject, input, signal } from '@angular/core';
import { buildLineTicks, buildSinglePctTicks, buildZones, CQ_LINE_GAP, CQ_LINE_W, LineTick, LineTickSegment, ticksForWidth, usesZoneBar } from './line-ticks';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { CyqIconComponent } from '../cyq-icon.component';
import { getTechIcon } from '../../../tech-icons';

/**
 * CyQ visual primitives (DESIGN.md §11, skill cyq-visual-craft).
 * Every primitive plots real values passed in by the widget; none invents data.
 * Tooltips are positioned absolutely inside the primitive (no fixed positioning).
 */

export interface VizSegment { key?: string; label: string; value: number; tone: string; hatch?: boolean; tickKind?: import('./line-ticks').LineTickKind }

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ */
/* Technology glyph: client's own tech icons, else a domain icon       */
/* ------------------------------------------------------------------ */
const FALLBACK: Record<string, string> = {
  activedirectory: 'fingerprint', 'active directory': 'fingerprint', iam: 'key', 'identity & access': 'key',
  appsec: 'app', 'application security': 'app', waf: 'shield', 'web app firewall': 'shield',
  datasec: 'database', 'data security': 'database', emailsec: 'mail', 'email gateway': 'mail', 'email security': 'mail',
  endpointsecurity: 'monitor', 'endpoint protection': 'monitor', 'endpoint security': 'monitor',
  secmon: 'eye', 'siem / soc': 'eye', 'security operations': 'eye', vm: 'scan', 'vulnerability management': 'scan',
  routersswitches: 'network', 'routers & switches': 'network', antimalware: 'bug', 'anti-malware': 'bug',
  'network security': 'network', 'identity': 'fingerprint',
};

@Component({
  selector: 'cq-tech-glyph',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [CyqIconComponent],
  host: { class: 'cq-tech-glyph', '[style.--tg-size.px]': 'size', '[attr.title]': 'tech' },
  template: `
    @if (svg(); as markup) { <span class="tg-svg" [innerHTML]="markup"></span> }
    @else { <cq-icon [name]="fallback()" [size]="size" /> }
  `,
  styles: [`
    .cq-tech-glyph { display: inline-grid; place-items: center; width: var(--tg-size, 18px); height: var(--tg-size, 18px); flex: none; color: inherit; }
    .cq-tech-glyph .tg-svg, .cq-tech-glyph .tg-svg svg { display: block; width: 100%; height: 100%; }
  `],
})
export class TechGlyphComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private static cache = new Map<string, SafeHtml | null>();
  @Input({ required: true }) tech = '';
  @Input() size = 18;

  svg(): SafeHtml | null {
    const key = this.tech;
    if (TechGlyphComponent.cache.has(key)) return TechGlyphComponent.cache.get(key)!;
    const raw = getTechIcon(key);
    // Trusted static markup from src/tech-icons.ts; recolour to currentColor so it follows the theme.
    const out = raw ? this.sanitizer.bypassSecurityTrustHtml(raw.replace(/fill="white"/g, 'fill="currentColor"').replace(/ width="45" height="45"/, '')) : null;
    TechGlyphComponent.cache.set(key, out);
    return out;
  }
  fallback(): string { return FALLBACK[this.tech.trim().toLowerCase()] ?? 'layers'; }
}

/* ------------------------------------------------------------------ */
/* Ring: radial gauge (score vs target)                                */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-viz-ring',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.viewBox]="'0 0 ' + size + ' ' + size" [style.width.px]="size" [style.height.px]="size" role="img" [attr.aria-label]="label + ' ' + value + ' of ' + max">
      <circle class="track" [attr.cx]="c" [attr.cy]="c" [attr.r]="r" [attr.stroke-width]="stroke" [attr.stroke-dasharray]="arc + ' 9999'" />
      @if (target !== null) {
        <circle class="target" [attr.cx]="c" [attr.cy]="c" [attr.r]="r" [attr.stroke-width]="stroke" [attr.stroke-dasharray]="(arc * target / max) + ' 9999'" />
      }
      <circle class="value" [attr.cx]="c" [attr.cy]="c" [attr.r]="r" [attr.stroke-width]="stroke" [style.stroke]="tone"
              [attr.stroke-dasharray]="(arc * clamp(value) / max) + ' 9999'" />
    </svg>
    <div class="center"><ng-content /></div>
  `,
  styles: [`
    :host { position: relative; display: inline-grid; place-items: center; flex: none; }
    svg { transform: rotate(var(--rot, 135deg)); overflow: visible; }
    circle { fill: none; stroke-linecap: round; }
    .track { stroke: var(--cq-surface-3); }
    .target { stroke: color-mix(in srgb, var(--cq-accent) 22%, transparent); }
    .value { animation: draw var(--cq-d-draw) var(--cq-ease) both; filter: drop-shadow(0 0 8px color-mix(in srgb, currentColor 28%, transparent)); }
    @keyframes draw { from { stroke-dasharray: 0 9999; } }
    .center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
  `],
})
export class VizRingComponent {
  @Input() value = 0;
  @Input() max = 100;
  @Input() target: number | null = null;
  @Input() size = 120;
  @Input() stroke = 7;
  @Input() tone = 'var(--cq-accent)';
  @Input() label = '';
  /** 0.75 = 270° gauge, 1 = full ring */
  @Input() sweep = 0.75;
  get c(): number { return this.size / 2; }
  get r(): number { return this.size / 2 - this.stroke / 2 - 2; }
  get arc(): number { return 2 * Math.PI * this.r * this.sweep; }
  clamp(v: number): number { return Math.max(0, Math.min(this.max, v)); }
}

/* ------------------------------------------------------------------ */
/* Line bar: 2px ticks, 8px gap, single row — solid / slant / grey       */
/* ------------------------------------------------------------------ */
export const LINE_BAR_STYLES = `
  :host { display: block; width: 100%; min-width: 0; }
  .cq-line-bar {
    display: flex; flex-wrap: nowrap; align-items: stretch; width: 100%; min-width: 0;
    overflow: hidden; gap: var(--cq-line-gap, 8px); box-sizing: border-box;
  }
  .cq-line-tick {
    flex: 0 0 var(--cq-line-w, 2px); width: var(--cq-line-w, 2px); min-width: var(--cq-line-w, 2px);
    height: 100%; border-radius: 1px; animation: cq-line-in 420ms var(--cq-ease) both;
    animation-delay: calc(min(var(--d), 72) * 3ms);
  }
    .cq-line-tick.solid { background: var(--tone, var(--cq-accent)); opacity: 1; }
  .cq-line-tick.slant {
    background: repeating-linear-gradient(-52deg, var(--tone, var(--cq-accent)) 0 1.5px, transparent 1.5px 4px);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone, var(--cq-accent)) 48%, transparent);
  }
  .cq-line-tick.lines {
    background: repeating-linear-gradient(90deg, var(--tone, var(--cq-accent)) 0 var(--cq-line-w, 2px), transparent var(--cq-line-w, 2px) calc(var(--cq-line-w, 2px) + var(--cq-line-gap, 8px)));
  }
  .cq-line-tick.grey {
    background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--cq-text-3) 44%, transparent) 0 var(--cq-line-w, 2px), transparent var(--cq-line-w, 2px) calc(var(--cq-line-w, 2px) + var(--cq-line-gap, 8px)));
    opacity: .88;
  }
  .cq-line-tick.slant { background: repeating-linear-gradient(90deg, var(--tone, var(--cq-accent)) 0 var(--cq-line-w, 2px), transparent var(--cq-line-w, 2px) calc(var(--cq-line-w, 2px) + var(--cq-line-gap, 8px))); }
  @keyframes cq-line-in { from { transform: scaleY(0); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .cq-line-tick { animation: none; } }
  .cq-zone-bar {
    display: flex; flex-wrap: nowrap; align-items: stretch; width: 100%; min-width: 0; overflow: hidden;
    border-radius: var(--cq-r-chip); box-sizing: border-box;
  }
  .cq-zone-bar .zone { min-width: 0; height: 100%; animation: cq-zone-in var(--cq-d-draw) var(--cq-ease) both; transform-origin: left center; }
  .cq-zone-bar .zone.block { background: var(--tone, var(--cq-accent)); }
  .cq-zone-bar .zone.lines {
    background: repeating-linear-gradient(90deg, var(--tone, var(--cq-accent)) 0 var(--cq-line-w, 2px), transparent var(--cq-line-w, 2px) calc(var(--cq-line-w, 2px) + var(--cq-line-gap, 8px)));
  }
  .cq-zone-bar .zone.grey {
    background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--cq-text-3) 44%, transparent) 0 var(--cq-line-w, 2px), transparent var(--cq-line-w, 2px) calc(var(--cq-line-w, 2px) + var(--cq-line-gap, 8px)));
  }
  @keyframes cq-zone-in { from { transform: scaleX(0); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .cq-zone-bar .zone { animation: none; } }
`;

@Component({
  selector: 'cq-viz-line-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (zoneMode()) {
      <div class="cq-zone-bar" [style.height.px]="height" [style.--cq-line-gap.px]="lineGap" [style.--cq-line-w.px]="lineWidth"
           role="img" [attr.aria-label]="ariaLabel || null">
        @for (z of zones(); track $index; let i = $index) {
          <span class="zone" [class]="z.kind" [style.flex]="z.weight + ' 1 0'" [style.--tone]="z.tone" [style.--d]="i"></span>
        }
      </div>
    } @else {
      <div class="cq-line-bar" [style.height.px]="height" [style.--cq-line-gap.px]="lineGap" [style.--cq-line-w.px]="lineWidth"
           role="img" [attr.aria-label]="ariaLabel || null">
        @for (t of ticks(); track $index; let i = $index) {
          <span class="cq-line-tick" [class]="t.kind" [style.--tone]="t.tone ?? null" [style.--d]="i"></span>
        }
      </div>
    }
  `,
  styles: [LINE_BAR_STYLES],
})
export class VizLineBarComponent implements AfterViewInit, OnDestroy {
  private readonly host = inject(ElementRef<HTMLElement>);
  private ro?: ResizeObserver;
  private readonly tickCount = signal(20);

  @Input() segments: VizSegment[] = [];
  /** Single-tone bar: filled % solid, rest grey (omit when using segments). */
  @Input() pct: number | null = null;
  @Input() tone = 'var(--cq-accent)';
  @Input() height = 12;
  @Input() lineWidth = CQ_LINE_W;
  @Input() lineGap = CQ_LINE_GAP;
  @Input() ariaLabel = '';

  private readonly segsNorm = computed((): LineTickSegment[] =>
    this.segments.map(s => ({
      value: s.value, tone: s.tone, key: s.key, label: s.label, hatch: s.hatch, tickKind: s.tickKind,
    })));

  readonly zoneMode = computed(() => this.pct === null && this.segments.length > 0 && usesZoneBar(this.segsNorm()));

  readonly zones = computed(() => buildZones(this.segsNorm()));

  readonly ticks = computed((): LineTick[] => {
    const n = this.tickCount();
    if (this.pct !== null && !this.segments.length) return buildSinglePctTicks(this.pct, this.tone, n);
    return buildLineTicks(this.segsNorm(), n);
  });

  ngAfterViewInit(): void {
    const measure = (): void => {
      const w = this.host.nativeElement.getBoundingClientRect().width;
      this.tickCount.set(ticksForWidth(w, this.lineWidth, this.lineGap));
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => measure());
      this.ro.observe(this.host.nativeElement);
    }
  }
  ngOnDestroy(): void { this.ro?.disconnect(); }
}

/* ------------------------------------------------------------------ */
/* Meter: segmented horizontal bar with hover readout                  */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-viz-meter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VizLineBarComponent],
  template: `
    @if (variant === 'lines') {
      <cq-viz-line-bar [segments]="segments" [height]="height" [lineGap]="lineGap" />
    } @else {
    <div class="bar" [style.height.px]="height" (pointerleave)="tip.set(null)">
      @for (s of segments; track s.label; let i = $index) {
        <button type="button" class="seg" [class.hatch]="s.hatch" [class.dim]="active !== null && active !== (s.key ?? s.label)"
          [style.flex-grow]="s.value" [style.--tone]="s.tone" [style.--d]="i"
          [attr.aria-label]="s.label + ': ' + fmt(s.value) + unit + ' (' + pct(s.value) + '%)'"
          (pointermove)="hover($event, s)" (click)="pick.emit(s.key ?? s.label)"></button>
      }
      @if (tip(); as t) { <span class="tip" [style.left.px]="t.x"><strong>{{ t.title }}</strong>{{ t.text }}</span> }
    </div>
    }
    @if (legend) {
      <div class="legend">
        @for (s of segments; track s.label) {
          <span><i [class.hatch]="s.hatch" [style.--tone]="s.tone"></i>{{ s.label }} <b>{{ fmt(s.value) }}{{ unit }}</b> <em>{{ pct(s.value) }}%</em></span>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .bar { position: relative; display: flex; gap: 0; }
    .seg { flex: 1 1 0; min-width: 4px; border: 0; padding: 0; border-radius: 0; background: var(--tone); cursor: pointer;
           transform-origin: left; animation: grow var(--cq-d-draw) var(--cq-ease) both; animation-delay: calc(var(--d) * 90ms);
           transition: opacity var(--cq-d-base) var(--cq-ease), filter var(--cq-d-fast) var(--cq-ease); }
    .seg:hover { filter: brightness(1.12) saturate(1.1); }
    .seg:focus-visible { outline: 2px solid var(--cq-text); outline-offset: 2px; }
    .seg.hatch, i.hatch { background: repeating-linear-gradient(-55deg, var(--tone) 0 2px, color-mix(in srgb, var(--tone) 25%, transparent) 2px 6px); }
    .seg.dim { opacity: .3; }
    @keyframes grow { from { transform: scaleX(0); } }
    .tip { position: absolute; bottom: calc(100% + 8px); transform: translateX(-50%); z-index: 5; pointer-events: none; white-space: nowrap;
           padding: 6px 9px; border-radius: var(--cq-r-chip); background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong); box-shadow: 0 10px 24px -12px rgba(0,0,0,.5);
           font: var(--cq-text-data); color: var(--cq-text-2); }
    .tip strong { display: block; font: 600 12px/1.3 var(--cq-font-sans); color: var(--cq-text); }
    .legend { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 8px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .legend i { width: 9px; height: 9px; border-radius: 3px; background: var(--tone); display: inline-block; }
    .legend b { color: var(--cq-text); font: 600 12px/1 var(--cq-font-mono); }
    .legend em { font: var(--cq-text-data); color: var(--cq-text-3); font-style: normal; }
  `],
})
export class VizMeterComponent {
  @Input() segments: VizSegment[] = [];
  /** `bar` = proportional segments; `lines` = thin ticks (solid / slant / grey), one row. */
  @Input() variant: 'bar' | 'lines' = 'lines';
  @Input() height = 12;
  @Input() lineGap = CQ_LINE_GAP;
  @Input() legend = true;
  @Input() unit = '';
  @Input() active: string | null = null;
  @Output() pick = new EventEmitter<string>();
  readonly tip = signal<{ x: number; title: string; text: string } | null>(null);
  get total(): number { return this.segments.reduce((a, s) => a + (s.value || 0), 0) || 1; }
  pct(v: number): number { return Math.round((v / this.total) * 100); }
  fmt(v: number): string { return (Math.round(v * 10) / 10).toLocaleString('en-US'); }
  hover(e: PointerEvent, s: VizSegment): void {
    const bar = (e.currentTarget as HTMLElement).parentElement!.getBoundingClientRect();
    this.tip.set({ x: e.clientX - bar.left, title: s.label, text: `${this.fmt(s.value)}${this.unit} · ${this.pct(s.value)}%` });
  }
}

/* ------------------------------------------------------------------ */
/* Dots: waffle / dot-matrix (n of total as units)                     */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-viz-dots',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid" [style.--cols]="cols" [style.--gap.px]="gap" role="img" [attr.aria-label]="aria()">
      @for (d of cells(); track $index) {
        <span [class.hatch]="d.hatch" [class.empty]="!d.tone" [style.--tone]="d.tone" [style.--d]="$index"></span>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .grid { display: grid; grid-template-columns: repeat(var(--cols), 1fr); gap: var(--gap); }
    span { aspect-ratio: 1; border-radius: 2px; background: var(--tone); animation: pop 450ms var(--cq-ease) both; animation-delay: calc(min(var(--d), 120) * 6ms); }
    span.empty { background: var(--cq-surface-3); }
    span.hatch { background: repeating-linear-gradient(-55deg, var(--tone) 0 1.5px, transparent 1.5px 4px); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 60%, transparent); }
    @keyframes pop { from { opacity: 0; transform: scale(.3); } }
  `],
})
export class VizDotsComponent {
  /** Segments in units of `unit` each (e.g. pct values for a 100-cell waffle). */
  readonly segments = input<VizSegment[]>([]);
  readonly cells_ = input(100, { alias: 'cells' });
  @Input() cols = 10;
  @Input() gap = 3;
  readonly cells = computed(() => {
    const segs = this.segments();
    const n = this.cells_();
    const total = segs.reduce((a, s) => a + s.value, 0);
    const scale = total > n ? n / total : 1;
    const out: Array<{ tone: string | null; hatch: boolean }> = [];
    for (const s of segs) for (let i = 0; i < Math.round(s.value * scale) && out.length < n; i++) out.push({ tone: s.tone, hatch: !!s.hatch });
    while (out.length < n) out.push({ tone: null, hatch: false });
    return out;
  });
  aria(): string { return this.segments().map(s => `${s.label} ${s.value}`).join(', '); }
}

/* ------------------------------------------------------------------ */
/* Spark: area line with points and hover readout                      */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-viz-spark',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap" (pointerleave)="hot.set(-1)">
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" preserveAspectRatio="none" [style.height.px]="height" role="img" [attr.aria-label]="label">
        <defs>
          <linearGradient [attr.id]="gid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" [style.stop-color]="tone" stop-opacity=".35" /><stop offset="1" [style.stop-color]="tone" stop-opacity="0" />
          </linearGradient>
        </defs>
        @for (s of series(); track $index) {
          @if ($index === 0) { <path class="area" [attr.d]="s.area" [attr.fill]="'url(#' + gid + ')'" /> }
          <path class="line" [attr.d]="s.line" [style.stroke]="s.tone" [class.dashed]="s.dashed" />
        }
        @if (hot() >= 0) { <line class="cursor" [attr.x1]="x(hot())" [attr.x2]="x(hot())" y1="0" [attr.y2]="H" /> }
      </svg>
      <div class="hits">
        @for (p of firstSeries(); track $index) { <span (pointerenter)="hot.set($index)"></span> }
      </div>
      @if (hot() >= 0) {
        <div class="tip" [style.left.%]="hot() / Math.max(1, (values[0]?.length ?? 1) - 1) * 100">
          <strong>{{ at(labels, hot()) }}</strong>
          @for (sv of values; track $index) { <span [style.color]="at(tones, $index) || tone">{{ at(names, $index) ? at(names, $index) + ': ' : '' }}{{ fmt(sv[hot()]) }}{{ unit }}</span> }
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .wrap { position: relative; }
    svg { display: block; width: 100%; overflow: visible; }
    .line { fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; stroke-dasharray: 2000; animation: draw 1400ms var(--cq-ease) both; }
    .line.dashed { stroke-dasharray: 5 5; animation: none; }
    .area { animation: cq-fade 900ms var(--cq-ease) both; }
    @keyframes draw { from { stroke-dashoffset: 2000; } to { stroke-dashoffset: 0; } }
    .cursor { stroke: var(--cq-border-strong); stroke-width: 1; vector-effect: non-scaling-stroke; }
    .hits { position: absolute; inset: 0; display: flex; }
    .hits span { flex: 1; }
    .tip { position: absolute; top: -6px; transform: translate(-50%, -100%); z-index: 5; pointer-events: none; display: flex; flex-direction: column; gap: 2px; white-space: nowrap;
           padding: 6px 9px; border-radius: var(--cq-r-chip); background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong); font: var(--cq-text-data); box-shadow: 0 10px 24px -12px rgba(0,0,0,.5); }
    .tip strong { font: 600 12px/1.2 var(--cq-font-sans); color: var(--cq-text); }
  `],
})
export class VizSparkComponent {
  private static uid = 0;
  protected readonly Math = Math;
  /** One or more series of equal length. */
  @Input() values: number[][] = [];
  @Input() labels: string[] = [];
  @Input() names: string[] = [];
  @Input() tones: string[] = [];
  @Input() dashed: boolean[] = [];
  @Input() tone = 'var(--cq-accent)';
  @Input() height = 64;
  @Input() unit = '';
  @Input() label = 'Trend';
  @Input() min: number | null = null;
  readonly W = 300; readonly H = 100;
  readonly gid = `cqsp${VizSparkComponent.uid++}`;
  readonly hot = signal(-1);

  firstSeries(): number[] { return this.values.length ? this.values[0] : []; }
  at(list: string[], i: number): string { return i >= 0 && i < list.length ? list[i] : ''; }
  x(i: number): number { const n = this.values[0]?.length ?? 1; return n <= 1 ? 0 : (i / (n - 1)) * this.W; }
  series(): Array<{ line: string; area: string; tone: string; dashed: boolean }> {
    const all = this.values.flat();
    const lo = this.min ?? Math.min(...all), hi = Math.max(...all);
    const span = hi - lo || 1;
    return this.values.map((vals, si) => {
      const pts = vals.map((v, i) => [this.x(i), this.H - 6 - ((v - lo) / span) * (this.H - 12)]);
      const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      return { line, area: `${line} L${this.W} ${this.H} L0 ${this.H} Z`, tone: this.tones[si] ?? this.tone, dashed: !!this.dashed[si] };
    });
  }
  fmt(v: number): string { return (Math.round(v * 10) / 10).toLocaleString('en-US'); }
}

/* ------------------------------------------------------------------ */
/* Tank: vertical fill gauge for coverage per stage                    */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-viz-tank',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="tank" [style.--tone]="tone" [style.--h.%]="value" [style.height.px]="height" [attr.aria-label]="label + ' ' + value + '%'">
      <span class="fill"></span><b>{{ value }}</b>
    </span>
    @if (label) { <span class="lbl">{{ label }}</span> }
  `,
  styles: [`
    :host { display: inline-flex; flex-direction: column; align-items: center; gap: 6px; }
    .tank { position: relative; width: 34px; border-radius: var(--cq-r-inner); overflow: hidden; background: var(--cq-surface-3); display: grid; place-items: center;
            box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tone) 45%, transparent); }
    .fill { position: absolute; left: 0; right: 0; bottom: 0; height: var(--h); background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 80%, white 20%), var(--tone)); opacity: .9; animation: fill 1100ms var(--cq-ease) both; }
    @keyframes fill { from { height: 0; } }
    b { position: relative; font: 700 11px/1 var(--cq-font-mono); color: var(--cq-text); text-shadow: 0 1px 2px color-mix(in srgb, var(--cq-bg) 70%, transparent); }
    .lbl { font: var(--cq-text-data); color: var(--cq-text-2); text-align: center; max-width: 76px; line-height: 1.25; }
  `],
})
export class VizTankComponent {
  @Input() value = 0;
  @Input() tone = 'var(--cq-accent)';
  @Input() label = '';
  @Input() height = 64;
}

/* ------------------------------------------------------------------ */
/* Line-fill meter: solid % + grey hatch remainder, label on solid side  */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-viz-line-fill',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap" [style.height.px]="height" role="img" [attr.aria-label]="ariaLabel">
      <span class="solid" [style.width.%]="clamp(pct)" [style.--tone]="tone">
        @if (clamp(pct) >= minLabelPct) { <span class="lbl">{{ label }}</span> }
      </span>
      <span class="rest" aria-hidden="true"></span>
    </div>
    @if (clamp(pct) < minLabelPct) { <span class="out-lbl">{{ label }}</span> }
  `,
  styles: [`
    :host { display: block; position: relative; width: 100%; }
    .wrap { display: flex; width: 100%; border-radius: var(--cq-r-chip); overflow: hidden; background: var(--cq-surface-3); box-shadow: inset 0 0 0 1px var(--cq-border); }
    .solid { display: flex; align-items: center; justify-content: flex-end; min-width: 0; background: var(--tone); padding: 0 8px; animation: lf-in var(--cq-d-draw) var(--cq-ease) both; transform-origin: left center; }
    .rest { flex: 1 1 auto; min-width: 0;
      background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--cq-text-3) 42%, transparent) 0 1px, transparent 1px 6px);
      opacity: .5; }
    .lbl { font: 700 11px/1 var(--cq-font-mono); color: var(--cq-text-inverse); text-shadow: 0 1px 2px color-mix(in srgb, var(--cq-bg) 55%, transparent); white-space: nowrap; }
    .out-lbl { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); font: 700 11px/1 var(--cq-font-mono); color: var(--cq-text-2); pointer-events: none; }
    @keyframes lf-in { from { transform: scaleX(0); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .solid { animation: none; } }
  `],
})
export class VizLineFillComponent {
  @Input() pct = 0;
  @Input() label = '';
  @Input() tone = 'var(--cq-accent)';
  @Input() height = 22;
  @Input() minLabelPct = 14;
  get ariaLabel(): string { return this.label || `${this.clamp(this.pct)}%`; }
  clamp(v: number): number { return Math.max(0, Math.min(100, Math.round(v))); }
}

/* ------------------------------------------------------------------ */
/* Bar row: glyph · label · meter · value (replaces bullet lists)      */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-viz-bar-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, TechGlyphComponent, VizLineBarComponent],
  template: `
    <button type="button" class="row cq-anim-host" [class.is-active]="active" [class.static]="!interactive" (click)="interactive && pick.emit()">
      <span class="mark" [style.color]="tone">
        @if (tech) { <cq-tech-glyph [tech]="tech" [size]="18" /> } @else if (icon) { <cq-icon [name]="icon" [size]="16" /> }
      </span>
      <span class="text"><strong>{{ label }}</strong>@if (sub) { <small>{{ sub }}</small> }</span>
      <span class="track">
        <cq-viz-line-bar [pct]="pct" [tone]="tone" [height]="10" />
      </span>
      <span class="val">{{ value }}</span>
    </button>
  `,
  styles: [`
    :host { display: block; }
    .row { width: 100%; display: grid; grid-template-columns: 30px minmax(0, 1.3fr) minmax(52px, 1fr) auto; align-items: center; gap: 10px;
           padding: 8px 10px; margin: 0 -8px; width: calc(100% + 16px); border: 1px solid transparent; border-radius: var(--cq-r-inner); background: transparent; text-align: left; cursor: pointer;
           transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); }
    .row.static { cursor: default; }
    .row:hover { background: var(--cq-surface-2); }
    .row.is-active { background: var(--cq-accent-soft); border-color: color-mix(in srgb, var(--cq-accent) 35%, transparent); }
    .row:focus-visible { outline: 2px solid var(--cq-accent); }
    .mark { display: grid; place-items: center; width: 30px; height: 30px; border-radius: var(--cq-r-chip); background: color-mix(in srgb, currentColor 12%, transparent); }
    .text { display: flex; flex-direction: column; min-width: 0; }
    .text strong { font: 600 13px/1.25 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .text small { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .track { display: block; min-width: 0; border-radius: var(--cq-r-chip); overflow: hidden; box-shadow: inset 0 0 0 1px var(--cq-border); background: var(--cq-surface-3); }
    .val { font: 600 13px/1 var(--cq-font-mono); color: var(--cq-text); text-align: right; min-width: 36px; }
  `],
})
export class VizBarRowComponent {
  @Input() label = '';
  @Input() sub = '';
  @Input() value: string | number = '';
  @Input() pct = 0;
  @Input() tone = 'var(--cq-accent)';
  @Input() tech = '';
  @Input() icon = '';
  @Input() active = false;
  @Input() interactive = true;
  @Output() pick = new EventEmitter<void>();
}

/* ------------------------------------------------------------------ */
/* Insight callout: one computed finding + its proving number          */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-insight',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <aside class="insight cq-anim-host" [style.--tone]="tone">
      <span class="spark"><cq-icon name="sparkle" [size]="16" [loop]="true" /></span>
      <p><span class="eyebrow">{{ eyebrow }}</span> <ng-content /></p>
      @if (action) { <button type="button" class="cq-btn act" (click)="act.emit()">{{ action }} <cq-icon name="arrow-up-right" [size]="13" /></button> }
    </aside>
  `,
  styles: [`
    :host { display: block; }
    .insight {
      position: relative; isolation: isolate; overflow: hidden;
      display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 14px; border-radius: var(--cq-r-inner);
      background: linear-gradient(120deg, color-mix(in srgb, var(--tone) 14%, transparent), color-mix(in srgb, var(--tone) 4%, transparent) 60%), var(--cq-surface-2);
      border: 1px solid color-mix(in srgb, var(--tone) 30%, transparent);
    }
    .insight::after { /* one slow light pass: signals "computed insight", not decoration loop */
      content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none;
      background: linear-gradient(105deg, transparent 40%, color-mix(in srgb, var(--tone) 18%, transparent) 50%, transparent 60%);
      background-size: 250% 100%; animation: pass 2.4s var(--cq-ease) 600ms 1 both;
    }
    @keyframes pass { from { background-position: 150% 0; } to { background-position: -60% 0; } }
    .spark { display: grid; place-items: center; width: 30px; height: 30px; border-radius: var(--cq-r-chip); color: var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); flex: none; }
    p { flex: 1 1 220px; margin: 0; font: var(--cq-text-body); color: var(--cq-text-2); }
    p ::ng-deep b { color: var(--cq-text); font-weight: 700; }
    .eyebrow { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--tone); margin-right: 4px; }
    .act { flex: none; }
  `],
})
export class InsightComponent {
  @Input() eyebrow = 'Insight';
  @Input() tone = 'var(--cq-accent)';
  @Input() action = '';
  @Output() act = new EventEmitter<void>();
}

export const CQ_VIZ = [TechGlyphComponent, VizRingComponent, VizLineBarComponent, VizMeterComponent, VizDotsComponent, VizSparkComponent, VizTankComponent, VizLineFillComponent, VizBarRowComponent, InsightComponent] as const;

export { reduced as prefersReducedMotion };
