import {
  ChangeDetectionStrategy, Component, EventEmitter, HostListener, Input, OnChanges, Output, computed, signal,
} from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { VizLineBarComponent, VizSegment } from '../../../ui/viz/viz';
import { endpoint } from '../../dash2.model';
import { ExcelControlVoice, getEffortBand, getSkillPersona } from '../../../../services/excel-exec-voice-database';

/* ------------------------------------------------------------------ */
/* Helpers shared by the group A widgets (ported 1:1 from legacy code)  */
/* ------------------------------------------------------------------ */

export const prefersReducedMotion = (): boolean =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Cubic ease-out tween driven by rAF (legacy pie / sunburst re-layout). Returns a cancel fn. */
export function tween(durationMs: number, frame: (eased: number) => void, done: () => void): () => void {
  if (prefersReducedMotion() || typeof requestAnimationFrame === 'undefined') { done(); return () => undefined; }
  let start = 0;
  let id = 0;
  const step = (ts: number) => {
    if (!start) start = ts;
    const raw = Math.min(1, (ts - start) / durationMs);
    frame(1 - Math.pow(1 - raw, 3));
    if (raw < 1) id = requestAnimationFrame(step); else done();
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}

export function polar(cx: number, cy: number, r: number, angle: number): { x: number; y: number } {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

/** Slice label rotation: legacy tangential rotation for wide slices; narrow slices (< 30°) read radially so neighbours don't collide. */
export function sliceLabelRotation(midAngle: number, span: number): number {
  if (span >= 30) return midAngle > 90 && midAngle < 270 ? midAngle - 180 : midAngle;
  const n = ((midAngle % 360) + 360) % 360;
  return n > 180 ? n - 270 : n - 90;
}

export function pieSlicePath(cx: number, cy: number, r: number, a0: number, a1: number, ri = 0): string {
  const large = a1 - a0 > 180 ? 1 : 0;
  if (ri <= 0 || ri >= r) {
    const s = polar(cx, cy, r, a0);
    const e = polar(cx, cy, r, a1);
    return `M ${cx} ${cy} L ${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${e.x.toFixed(1)} ${e.y.toFixed(1)} Z`;
  }
  const o0 = polar(cx, cy, r, a0);
  const o1 = polar(cx, cy, r, a1);
  const i1 = polar(cx, cy, ri, a1);
  const i0 = polar(cx, cy, ri, a0);
  return `M ${o0.x.toFixed(1)} ${o0.y.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${o1.x.toFixed(1)} ${o1.y.toFixed(1)} L ${i1.x.toFixed(1)} ${i1.y.toFixed(1)} A ${ri} ${ri} 0 ${large} 0 ${i0.x.toFixed(1)} ${i0.y.toFixed(1)} Z`;
}

/**
 * Legacy technology palette (green → orange, then cool accents) re-expressed with tokens so it
 * reads in both themes. Index i maps to the same slot as the legacy hex palette.
 */
export const TECH_PALETTE: string[] = [
  ...Array.from({ length: 10 }, (_, i) => `color-mix(in oklch, var(--cq-high) ${Math.round((i / 9) * 100)}%, var(--cq-good))`),
  'var(--cq-accent-2)',
  'color-mix(in oklab, var(--cq-accent-2) 45%, var(--cq-accent))',
  'var(--cq-accent)',
  'var(--cq-accent-3)',
  'color-mix(in oklab, var(--cq-accent-3) 55%, var(--cq-critical))',
];

export function effortClass(ctrl: ExcelControlVoice): 'Light' | 'Moderate' | 'Project' {
  const e = getEffortBand(ctrl).toLowerCase();
  if (e.includes('light') || e.includes('low')) return 'Light';
  if (e.includes('project') || e.includes('high')) return 'Project';
  return 'Moderate';
}

export function pageNumbers(total: number, current: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
  if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  return [1, '...', current - 1, current, current + 1, '...', total];
}

export interface ScopeChange { domain: string; tech: string; label: string }
interface HierarchyTech { tech: string; label: string; total_controls: number }
interface HierarchyDomain { domain: string; total_controls: number; technologies: HierarchyTech[] }

/* ------------------------------------------------------------------ */
/* Scope selector (replaces legacy <app-cyq-scope-dropdown>)            */
/* Same data (domain-hierarchy), same emitted {domain, tech, label}.    */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-a-scope',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <label class="scope cq-anim-host" [title]="'Current scope: ' + label()">
      <cq-icon name="filter" [size]="14" />
      <span class="cq-label pre">Scope</span>
      <select [value]="value()" (change)="pick($any($event.target).value)" aria-label="Scope: domain or technology">
        <option value="|">All domains</option>
        @for (d of hierarchy; track d.domain) {
          <optgroup [label]="d.domain">
            <option [value]="d.domain + '|'">All {{ d.domain }}</option>
            @for (t of d.technologies; track t.tech) {
              <option [value]="d.domain + '|' + t.tech">{{ t.label }}</option>
            }
          </optgroup>
        }
      </select>
      <span class="count">{{ count() }}</span>
      <cq-icon name="chevron-down" [size]="14" class="chev" />
    </label>
  `,
  styles: [`
    :host { display: inline-flex; min-width: 0; max-width: 100%; }
    .scope {
      position: relative; display: inline-flex; align-items: center; gap: 8px; min-width: 0; max-width: 100%;
      height: 32px; padding: 0 10px 0 12px; border-radius: var(--cq-r-pill);
      background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text-2);
      transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease);
      cursor: pointer;
    }
    .scope:hover { border-color: var(--cq-border-strong); background: var(--cq-surface-3); }
    .scope:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .pre { color: var(--cq-text-3); }
    select {
      appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: var(--cq-text);
      font: var(--cq-text-small); font-weight: 600; min-width: 0; max-width: 220px; padding-right: 2px; cursor: pointer;
      text-overflow: ellipsis; outline: none;
    }
    select option, select optgroup { background: var(--cq-surface-solid); color: var(--cq-text); }
    .count { font: var(--cq-text-data); font-weight: 600; font-variant-numeric: tabular-nums; color: var(--cq-accent); background: var(--cq-accent-soft); padding: 2px 7px; border-radius: var(--cq-r-pill); }
    .chev { color: var(--cq-text-3); pointer-events: none; }
    @container w2 (max-width: 420px) { select { max-width: 130px; } .pre { display: none; } }
  `],
})
export class AScopeSelectComponent {
  @Output() scopeChanged = new EventEmitter<ScopeChange>();
  protected readonly hierarchy: HierarchyDomain[] = endpoint<{ hierarchy: HierarchyDomain[] }>('domain-hierarchy')?.hierarchy ?? [];
  protected readonly total = this.hierarchy.reduce((s, d) => s + (d.total_controls || 0), 0);
  protected readonly domain = signal('');
  protected readonly tech = signal('');
  protected readonly value = computed(() => `${this.domain()}|${this.tech()}`);
  protected readonly label = computed(() => {
    const d = this.domain(); const t = this.tech();
    if (!d && !t) return 'All Domains';
    if (d && !t) return d;
    return this.hierarchy.find(x => x.domain === d)?.technologies.find(x => x.tech === t)?.label || t;
  });
  protected readonly count = computed(() => {
    const d = this.domain(); const t = this.tech();
    if (!d && !t) return this.total;
    const dom = this.hierarchy.find(x => x.domain === d);
    if (!dom) return 0;
    return t ? dom.technologies.find(x => x.tech === t)?.total_controls || 0 : dom.total_controls;
  });

  protected pick(v: string): void {
    const [dom, tech] = v.split('|');
    this.domain.set(dom); this.tech.set(tech);
    let label = 'All Domains (All Technologies)';
    if (dom && !tech) label = `All ${dom}`;
    else if (dom && tech) label = this.label();
    this.scopeChanged.emit({ domain: dom, tech, label });
  }
}

/* ------------------------------------------------------------------ */
/* Battery: risk removed (solid) · partially mitigated (hatch) ·        */
/* unmitigated (empty). Same three numbers as the legacy battery.       */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-a-battery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VizLineBarComponent],
  template: `
    <div class="bat" [style.--c]="color">
      <div class="shell">
        <cq-viz-line-bar [segments]="segments" [height]="28" [ariaLabel]="'Risk removed ' + removed + '%, partially mitigated ' + partial + '%, unmitigated ' + unmitigated + '%'" />
        <span class="cap" aria-hidden="true"></span>
      </div>
      <div class="legend">
        <span class="l"><i class="sw rem"></i><span class="t">Risk removed</span><b>{{ removed }}%</b></span>
        <span class="l"><i class="sw part"></i><span class="t">Partially mitigated</span><b>{{ partial }}%</b></span>
        <span class="l"><i class="sw un"></i><span class="t">Unmitigated</span><b>{{ unmitigated }}%</b></span>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .bat { --c: var(--cq-accent); }
    .shell {
      position: relative; display: block; width: 100%; margin-right: 8px; padding: 3px 10px 3px 4px; min-width: 0;
      border: 1px solid color-mix(in srgb, var(--c) 55%, var(--cq-border)); border-radius: var(--cq-r-chip); background: var(--cq-surface-3);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 12%, transparent);
    }
    .cap { position: absolute; right: -7px; top: 50%; width: 5px; height: 14px; transform: translateY(-50%); border-radius: 0 3px 3px 0; background: var(--c); }
    .legend { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-top: 10px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .l { display: inline-flex; align-items: center; gap: 6px; }
    .l b { font: var(--cq-text-data); font-weight: 700; color: var(--cq-text); font-variant-numeric: tabular-nums; }
    .sw { width: 12px; height: 12px; border-radius: 4px; display: inline-block; }
    .sw.rem { background: var(--c); }
    .sw.part { background: repeating-linear-gradient(-45deg, var(--c) 0 2px, transparent 2px 4.5px); border: 1px solid var(--c); }
    .sw.un { background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--cq-text-3) 44%, transparent) 0 1px, transparent 1px 5px); border: 1px solid var(--cq-border-strong); }
  `],
})
export class ABatteryComponent {
  @Input() color = 'var(--cq-accent)';
  @Input() removed = 0;
  @Input() partial = 0;
  @Input() unmitigated = 0;
  get segments(): VizSegment[] {
    return [
      { key: 'rem', label: 'Risk removed', value: this.removed, tone: this.color, tickKind: 'block' },
      { key: 'partial', label: 'Partially mitigated', value: this.partial, tone: this.color, tickKind: 'lines' },
      { key: 'unmitigated', label: 'Unmitigated', value: this.unmitigated, tone: this.color, tickKind: 'grey' },
    ];
  }
}

/* ------------------------------------------------------------------ */
/* Voice panel: legacy "Executive Voice" / "CISO Voice" modal, opened   */
/* in place as a side panel inside the widget.                          */
/* ------------------------------------------------------------------ */
export type VoiceMode = 'exec' | 'ciso';

@Component({
  selector: 'cq-a-voice-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <div class="scrim" (click)="closed.emit()"></div>
    <aside class="panel" role="dialog" [attr.aria-label]="category + ' controls'">
      <header class="ph">
        <div class="tt">
          <span class="cq-label badge" [class.ciso]="mode === 'ciso'">{{ mode === 'ciso' ? 'CISO voice master database' : 'Executive voice database' }}</span>
          <h4>{{ category }} controls</h4>
          <span class="cnt">{{ list().length }} open gaps</span>
        </div>
        <button type="button" class="cq-btn is-icon cq-anim-host" (click)="closed.emit()" aria-label="Close panel"><cq-icon name="close" [size]="14" /></button>
      </header>
      <div class="tools">
        <label class="search">
          <cq-icon name="search" [size]="14" />
          <input type="text" [placeholder]="mode === 'ciso' ? 'Search control ID or threat…' : 'Search control ID or keyword…'"
                 [value]="query()" (input)="onQuery($any($event.target).value)" aria-label="Search controls" />
        </label>
        <button type="button" class="cq-btn cq-anim-host" [class.ok]="copiedAll()" (click)="copyAll()" title="Copy all gaps text to clipboard">
          <cq-icon [name]="copiedAll() ? 'check' : 'layers'" [size]="14" />{{ copiedAll() ? 'Copied all' : 'Copy gaps' }}
        </button>
      </div>
      <div class="list">
        @for (c of pageItems(); track c.controlId + $index; let i = $index) {
          <article class="card" [style.--i]="i">
            <div class="meta">
              <span class="code">{{ c.controlId }}</span>
              <span class="cq-chip">{{ c.tech }}</span>
              @if (showCategory && c.category) { <span class="cq-chip">{{ c.category }}</span> }
              <span class="cq-chip cut">cuts 1.3% risk</span>
              @if (showAge) { <span class="cq-chip age">Fresh</span> }
              <span class="cq-chip" title="Skill / persona requirement"><cq-icon name="users" [size]="12" />{{ skill(c) }}</span>
              <span class="cq-chip eff" [attr.data-e]="effClass(c)" title="Effort band"><cq-icon name="bolt" [size]="12" />{{ effort(c) }}</span>
              <span class="sp"></span>
              <button type="button" class="cq-btn is-icon cq-anim-host mini" [class.ok]="copiedRow() === c.controlId" (click)="copyRow(c)" title="Copy this control text" [attr.aria-label]="'Copy ' + c.controlId">
                <cq-icon [name]="copiedRow() === c.controlId ? 'check' : 'layers'" [size]="12" />
              </button>
            </div>
            <p class="txt">{{ text(c) }}</p>
          </article>
        } @empty {
          <div class="empty">No matching {{ mode === 'ciso' ? 'CISO voice ' : '' }}controls found in the control library.</div>
        }
      </div>
      @if (list().length) {
        <footer class="pf">
          <span class="cq-data">Showing {{ startItem() }}–{{ endItem() }} of {{ list().length }} open gaps</span>
          <nav class="pg" aria-label="Pages">
            <button type="button" class="pb" [disabled]="page() <= 1" (click)="go(page() - 1)" aria-label="Previous page">‹</button>
            @for (p of pages(); track $index) {
              @if (p === '...') { <span class="dots">…</span> }
              @else { <button type="button" class="pb" [class.on]="page() === p" (click)="go(+p)">{{ p }}</button> }
            }
            <button type="button" class="pb" [disabled]="page() >= totalPages()" (click)="go(page() + 1)" aria-label="Next page">›</button>
          </nav>
        </footer>
      }
    </aside>
  `,
  styles: [`
    :host { position: absolute; inset: 0; z-index: 20; display: flex; justify-content: flex-end; }
    .scrim { position: absolute; inset: 0; background: color-mix(in srgb, var(--cq-bg) 55%, transparent); backdrop-filter: blur(3px); border-radius: var(--cq-r-inner); animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .panel {
      position: relative; width: min(520px, 100%); height: 100%; max-height: 100%; display: flex; flex-direction: column;
      background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong); border-radius: var(--cq-r-inner);
      box-shadow: 0 24px 60px -24px rgba(0,0,0,.55); overflow: hidden; animation: slide var(--cq-d-slow) var(--cq-ease) both;
    }
    @keyframes slide { from { transform: translateX(24px); opacity: 0; } }
    .ph { display: flex; gap: 10px; align-items: flex-start; padding: 16px 16px 10px; border-bottom: 1px solid var(--cq-border); }
    .tt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
    .badge { color: var(--cq-accent); }
    .badge.ciso { color: var(--cq-high); }
    h4 { margin: 0; font: var(--cq-text-title); font-size: 16px; color: var(--cq-text); }
    .cnt { font: var(--cq-text-small); color: var(--cq-text-3); }
    .tools { display: flex; gap: 8px; padding: 10px 16px; flex-wrap: wrap; }
    .search { flex: 1 1 180px; display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; border-radius: var(--cq-r-pill); background: var(--cq-surface-2); border: 1px solid var(--cq-border); color: var(--cq-text-3); }
    .search:focus-within { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .search input { flex: 1; min-width: 0; border: 0; background: transparent; color: var(--cq-text); font: var(--cq-text-small); outline: none; }
    .cq-btn { height: 32px; --bs-button-radius-soft: var(--cq-r-pill); }
    .mini { --bs-button-radius-soft: var(--cq-r-pill); }
    .ph .cq-btn { height: 28px; }
    .cq-btn.ok { color: var(--cq-good); border-color: color-mix(in srgb, var(--cq-good) 40%, transparent); }
    .list { flex: 1; min-height: 0; overflow: auto; padding: 4px 16px 12px; display: flex; flex-direction: column; gap: 8px; }
    .card { padding: 12px; border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); animation: cq-rise 400ms var(--cq-ease) both; animation-delay: calc(var(--i) * 30ms); transition: border-color var(--cq-d-fast) var(--cq-ease); }
    .card:hover { border-color: var(--cq-border-strong); }
    .meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .code { font: var(--cq-text-label); color: var(--cq-accent); letter-spacing: .02em; }
    .cut { color: var(--cq-good); }
    .age { color: var(--cq-low); }
    .eff[data-e="Light"] { color: var(--cq-good); }
    .eff[data-e="Moderate"] { color: var(--cq-medium); }
    .eff[data-e="Project"] { color: var(--cq-high); }
    .sp { flex: 1; }
    .mini { width: 26px; height: 26px; }
    .txt { margin: 8px 0 0; font: var(--cq-text-body); color: var(--cq-text-2); }
    .empty { padding: 28px 8px; text-align: center; color: var(--cq-text-3); font: var(--cq-text-small); }
    .pf { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 10px 16px; border-top: 1px solid var(--cq-border); }
    .pg { display: flex; gap: 4px; align-items: center; }
    .pb { --bs-button-radius-soft: 8px; min-width: 28px; height: 28px; padding: 0 6px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2); font: var(--cq-text-data); cursor: pointer; }
    .pb:hover:not(:disabled) { background: var(--cq-surface-3); color: var(--cq-text); }
    .pb.on { background: var(--cq-accent); color: var(--cq-text-inverse); border-color: transparent; }
    .pb:disabled { opacity: .4; cursor: default; }
    .pb:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .dots { color: var(--cq-text-3); padding: 0 2px; }
  `],
})
export class AVoicePanelComponent implements OnChanges {
  @Input({ required: true }) category = '';
  @Input() mode: VoiceMode = 'exec';
  @Input() showAge = false;
  @Input() showCategory = false;
  /** Legacy getModalControls() logic, given the current search query. */
  @Input({ required: true }) resolve!: (query: string) => ExcelControlVoice[];
  @Output() closed = new EventEmitter<void>();

  protected readonly pageSize = 10;
  protected readonly query = signal('');
  protected readonly page = signal(1);
  private readonly rev = signal(0);
  protected readonly copiedAll = signal(false);
  protected readonly copiedRow = signal<string | null>(null);

  protected readonly list = computed(() => { this.rev(); return this.resolve ? this.resolve(this.query()) : []; });
  protected readonly totalPages = computed(() => Math.ceil(this.list().length / this.pageSize) || 1);
  protected readonly pageItems = computed(() => this.list().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize));
  protected readonly pages = computed(() => pageNumbers(this.totalPages(), this.page()));
  protected readonly startItem = computed(() => (this.list().length ? (this.page() - 1) * this.pageSize + 1 : 0));
  protected readonly endItem = computed(() => Math.min(this.page() * this.pageSize, this.list().length));

  ngOnChanges(): void { this.query.set(''); this.page.set(1); this.rev.update(v => v + 1); }

  @HostListener('document:keydown.escape')
  protected onEsc(): void { this.closed.emit(); }

  protected onQuery(v: string): void { this.query.set(v); this.page.set(1); }
  protected go(p: number): void { if (p >= 1 && p <= this.totalPages()) this.page.set(p); }
  protected skill(c: ExcelControlVoice): string { return getSkillPersona(c); }
  protected effort(c: ExcelControlVoice): string { return getEffortBand(c); }
  protected effClass(c: ExcelControlVoice): string { return effortClass(c); }
  protected text(c: ExcelControlVoice): string { return this.mode === 'ciso' ? (c.cisoVoice || c.sentence) : c.sentence; }

  protected copyRow(c: ExcelControlVoice): void {
    navigator.clipboard?.writeText(`${c.controlId} (${c.tech}): ${this.text(c)}`).then(() => {
      this.copiedRow.set(c.controlId);
      setTimeout(() => { if (this.copiedRow() === c.controlId) this.copiedRow.set(null); }, 2000);
    });
  }

  protected copyAll(): void {
    const controls = this.list();
    if (!controls.length) return;
    const ciso = this.mode === 'ciso';
    const body = controls.map((c, i) =>
      `[${i + 1}] ${c.controlId} (${c.tech})\nCategory: ${c.category || 'General'}\n${ciso ? 'CISO Voice (Threat Impact)' : 'Executive Voice'}: ${this.text(c)}\n`,
    ).join('\n' + '='.repeat(40) + '\n\n');
    const head = `=== ${ciso ? 'CYQ CISO VOICE MASTER DATABASE' : 'CYQ EXECUTIVE VOICE DATABASE'} (${this.category || 'Selected'} Category) ===\nTotal Controls: ${controls.length}\n\n`;
    navigator.clipboard?.writeText(head + body).then(() => {
      this.copiedAll.set(true);
      setTimeout(() => this.copiedAll.set(false), 2000);
    });
  }
}
