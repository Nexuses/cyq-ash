import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, EventEmitter, Input, OnInit, Output, Signal, afterNextRender, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { endpoint } from '../../dash2.model';

/* ------------------------------------------------------------------ */
/* Group D shared bits: payloads, quadrant/skill/severity tokens,      */
/* domain & tech tree, split bar, two inline glyphs (copy, download).  */
/* ------------------------------------------------------------------ */

export type QuadKey = 'qw' | 'lh' | 'bb' | 'bg';

export interface DomainNode { name: string; expanded: boolean; technologies: { code: string; label: string }[] }

/** Raw legacy payloads, read once, unchanged. */
export const OPEN_GAPS_PAYLOAD = endpoint<any>('open-gaps');
export const PRIORITY_PAYLOAD = endpoint<any>('priority-focus');
export const HIERARCHY_PAYLOAD = endpoint<any>('domain-hierarchy');

/** Legacy quadrant colours (green / amber / red / slate) mapped to tokens; emoji mapped to cq-icon. */
export const QUAD: Record<QuadKey, { name: string; icon: string; color: string; soft: string; sub: string }> = {
  qw: { name: 'Quick Wins', icon: 'bolt', color: 'var(--cq-good)', soft: 'var(--cq-good-soft)', sub: 'Low Effort · High Risk' },
  lh: { name: 'Low-Hanging', icon: 'sparkle', color: 'var(--cq-medium)', soft: 'color-mix(in srgb, var(--cq-medium) 14%, transparent)', sub: 'Low Effort · Low Risk' },
  bb: { name: 'Big Bets', icon: 'target', color: 'var(--cq-critical)', soft: 'var(--cq-critical-soft)', sub: 'High Effort · High Risk' },
  bg: { name: 'Backlog', icon: 'calendar', color: 'var(--cq-text-3)', soft: 'var(--cq-surface-3)', sub: 'High Effort · Low Risk' },
};
export const QUAD_ORDER: QuadKey[] = ['qw', 'lh', 'bb', 'bg'];

/** Legacy skill colours (#10b981 / #38bdf8 / #a855f7) mapped to tokens. */
export const SKILL: Record<string, { name: string; icon: string; color: string }> = {
  l1: { name: 'L1 Ops', icon: 'users', color: 'var(--cq-good)' },
  l2: { name: 'L2 Eng', icon: 'settings', color: 'var(--cq-accent-2)' },
  l3: { name: 'L3 Arch', icon: 'shield', color: 'var(--cq-accent)' },
};

/** Legacy effort colours (green / amber / red) and emoji (⚡ 🛠 🏗) mapped. */
export const EFFORT: Record<string, { color: string; icon: string }> = {
  light: { color: 'var(--cq-good)', icon: 'bolt' },
  moderate: { color: 'var(--cq-medium)', icon: 'wrench' },
  project: { color: 'var(--cq-critical)', icon: 'layers' },
};

/** Legacy getSevColor (critical red, high orange, medium amber, low green, else slate) → tokens. */
export function sevColor(sev: string | undefined): string {
  switch ((sev || '').toLowerCase()) {
    case 'critical': return 'var(--cq-critical)';
    case 'high': return 'var(--cq-high)';
    case 'medium': return 'var(--cq-medium)';
    case 'low': return 'var(--cq-good)';
    default: return 'var(--cq-text-3)';
  }
}

export interface SplitItem { id: string; name: string; icon: string; color: string; gaps: number; pct: number }

/** Port of legacy getCategorySplits / getSkillSplits / getConfigPrioritySplits. */
export function quadSplits(splits: Record<string, number> | undefined, total: number): SplitItem[] {
  if (!splits) return [];
  const t = total || 1;
  return QUAD_ORDER
    .map(id => { const g = splits[id] || 0; return { id, name: QUAD[id].name, icon: QUAD[id].icon, color: QUAD[id].color, gaps: g, pct: Math.round((g / t) * 100) }; })
    .filter(s => s.gaps > 0);
}

/** Port of legacy getConfigSkillSplits. */
export function skillSplits(splits: Record<string, number> | undefined, total: number): SplitItem[] {
  if (!splits) return [];
  const t = total || 1;
  return ['l1', 'l2', 'l3']
    .map(id => { const g = splits[id] || 0; return { id, name: SKILL[id].name, icon: SKILL[id].icon, color: SKILL[id].color, gaps: g, pct: Math.round((g / t) * 100) }; })
    .filter(s => s.gaps > 0);
}

/** Executive / operational formatCurrency ($1.2M / $45k / $n). */
export function moneyShort(val: number, localeSmall = false): string {
  if (!val || val === 0) return '$0';
  if (val >= 1_000_000) return '$' + (val / 1_000_000).toFixed(1) + 'M';
  if (val >= 1_000) return '$' + Math.round(val / 1_000) + 'k';
  return localeSmall ? '$' + Math.round(val).toLocaleString('en-US') : `$${val}`;
}

/** Open-gaps formatCurrency ($1,234,567). */
export function moneyFull(val: number): string {
  if (!val || val === 0) return '$0';
  return '$' + Math.round(val).toLocaleString('en-US');
}

/**
 * Box (px) left for a list element inside a fixed-height builder card (the card body does not grow):
 * height = body height minus everything else in the widget; width = the list's own width.
 * null when the card grows with its content (dashboard page, phone). Used to page lists so they fill the card
 * exactly, with no inner scroll. Call in an injection context; `host` is the widget's element.
 */
export function fitBox(host: ElementRef<HTMLElement>, listSel: string): Signal<{ h: number; w: number } | null> {
  const box = signal<{ h: number; w: number } | null>(null);
  const destroyRef = inject(DestroyRef);
  afterNextRender(() => {
    const el = host.nativeElement;
    const body = el.closest('.panel.fill .body') as HTMLElement | null;
    if (!body) return;
    let raf = 0;
    const calc = () => {
      raf = 0;
      const list = el.querySelector(listSel) as HTMLElement | null;
      if (!list) return;
      const cs = getComputedStyle(body);
      const avail = body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const h = Math.max(0, Math.floor(avail - (el.offsetHeight - list.offsetHeight)));
      const w = list.clientWidth;
      const cur = box();
      if (!cur || cur.h !== h || cur.w !== w) box.set({ h, w });
    };
    const ro = new ResizeObserver(() => { if (!raf) raf = requestAnimationFrame(calc); });
    ro.observe(body); ro.observe(el);
    destroyRef.onDestroy(() => { ro.disconnect(); cancelAnimationFrame(raf); });
  });
  return box;
}

/** Height-only form of fitBox. */
export function fitSpace(host: ElementRef<HTMLElement>, listSel: string): Signal<number | null> {
  const box = fitBox(host, listSel);
  return computed(() => box()?.h ?? null);
}

/** Clipboard write that never throws (insecure contexts, denied permission). */
export function clip(text: string): Promise<void> {
  try { return navigator.clipboard?.writeText(text) ?? Promise.resolve(); } catch { return Promise.resolve(); }
}

/** Shared CSS for group D widgets (interpolated into each component's styles). */
export const D_CSS = `
  :host { display: block; min-width: 0; color: var(--cq-text); font: var(--cq-text-body); }
  .num { font-variant-numeric: tabular-nums; }
  .well { background: var(--cq-surface-2); border: 1px solid var(--cq-border); border-radius: var(--cq-r-inner); }
  .eyebrow { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
  .q-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex: none; }
  .ico-btn { width: 32px; height: 32px; padding: 0; justify-content: center; }
  .ico-btn.ok { color: var(--cq-good); border-color: color-mix(in srgb, var(--cq-good) 40%, transparent); }
  .search { position: relative; display: flex; align-items: center; min-width: 0; }
  .search cq-icon { position: absolute; left: 10px; color: var(--cq-text-3); pointer-events: none; }
  .search input {
    width: 100%; height: 32px; padding: 0 30px 0 32px; border-radius: var(--cq-r-pill);
    border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text); font: var(--cq-text-small);
    transition: border-color var(--cq-d-fast) var(--cq-ease);
  }
  .search input::placeholder { color: var(--cq-text-3); }
  .search input:focus { outline: none; border-color: var(--cq-accent); box-shadow: 0 0 0 3px var(--cq-accent-soft); }
  .search .x { position: absolute; right: 4px; width: 24px; height: 24px; border: 0; border-radius: 50%; background: transparent; color: var(--cq-text-3); cursor: pointer; display: grid; place-items: center; }
  .search .x:hover { color: var(--cq-text); background: var(--cq-surface-3); }
  button:focus-visible, [tabindex]:focus-visible, a:focus-visible, select:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
  .seg-scroll { overflow-x: auto; max-width: 100%; scrollbar-width: none; }
  .seg-scroll::-webkit-scrollbar { display: none; }
  .cq-seg button { white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; }
  .verdict {
    display: flex; gap: var(--cq-s3); align-items: flex-start; padding: var(--cq-s4);
    border-radius: var(--cq-r-inner); border: 1px solid color-mix(in srgb, var(--cq-good) 28%, var(--cq-border));
    background: linear-gradient(120deg, var(--cq-good-soft), transparent 70%);
  }
  .verdict .v-ico { width: 34px; height: 34px; border-radius: var(--cq-r-inner); display: grid; place-items: center; flex: none; color: var(--cq-good); background: var(--cq-good-soft); }
  .verdict p { color: var(--cq-text-2); line-height: 1.6; margin: 2px 0 0; }
  .verdict strong { color: var(--cq-text); font-weight: 700; }
  .verdict .g { color: var(--cq-good); } .verdict .r { color: var(--cq-critical); } .verdict .c { color: var(--cq-accent-2); }
  .pill-q { display: inline-flex; align-items: center; gap: 4px; padding: 0 7px; border-radius: var(--cq-r-pill); font-weight: 700; font-size: 12px; vertical-align: 1px; }
  .fade-in { animation: cq-fade var(--cq-d-slow) var(--cq-ease) both; }
  .rise { animation: cq-rise 500ms var(--cq-ease) both; animation-delay: calc(var(--i, 0) * 50ms); }
`;

/* ------------------------------------------------------------------ */
/* Inline glyphs missing from cq-icon (DESIGN.md §7: 24 grid, 1.75).    */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-d-glyph',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      @switch (name) {
        @case ('copy') { <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path class="a" d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/> }
        @case ('download') { <path d="M4 15.5v2.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5"/><g class="a"><path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/></g> }
        @case ('terminal') { <rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path class="a" d="m7.5 10 2.5 2.5-2.5 2.5M12.5 15.5h4"/> }
        @case ('ticket') { <path d="M4 8.5a2 2 0 0 0 0 4v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3a2 2 0 0 1 0-4v-1a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2Z"/><path class="a" d="M14 6v11" stroke-dasharray="2 2"/> }
      }
    </svg>
  `,
  styles: [`
    :host { display: inline-grid; place-items: center; line-height: 0; }
    svg .a { transition: transform var(--cq-d-base) var(--cq-ease); }
    :host-context(.cq-anim-host:hover) svg .a { transform: translateY(1px); }
    @media (prefers-reduced-motion: reduce) { svg .a { transition: none; } }
  `],
})
export class DGlyphComponent {
  @Input({ required: true }) name!: 'copy' | 'download' | 'terminal' | 'ticket';
  @Input() size = 15;
}

/* ------------------------------------------------------------------ */
/* Stacked split bar + chips (replaces the legacy "Priority Split" chips) */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-d-split',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    @if (items.length) {
      <div class="sp-head"><span class="eyebrow">{{ label }}</span></div>
      <div class="bar" role="img" [attr.aria-label]="ariaText()">
        @for (s of items; track s.id; let i = $index) {
          <span class="seg" [style.flex-grow]="s.gaps" [style.background]="s.color" [style.--i]="i"
                [class.dim]="hot !== null && hot !== s.id" [title]="s.name + ': ' + s.gaps + ' gaps (' + s.pct + '%)'"
                (pointerenter)="hot = s.id" (pointerleave)="hot = null"></span>
        }
      </div>
      <div class="chips">
        @for (s of items; track s.id) {
          <span class="chip" [class.hot]="hot === s.id" (pointerenter)="hot = s.id" (pointerleave)="hot = null">
            <cq-icon [name]="s.icon" [size]="12" [style.color]="s.color" />
            <span class="nm">{{ s.name }}</span>
            <span class="v num"><b>{{ s.gaps }}</b> ({{ s.pct }}%)</span>
          </span>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .sp-head { margin-bottom: 6px; }
    .eyebrow { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
    .bar { display: flex; gap: 2px; height: 6px; border-radius: var(--cq-r-pill); overflow: hidden; background: var(--cq-surface-3); }
    .seg { min-width: 3px; flex-basis: 0; transform-origin: left; animation: grow 900ms var(--cq-ease) both; animation-delay: calc(var(--i) * 80ms); transition: opacity var(--cq-d-fast) var(--cq-ease); }
    .seg.dim { opacity: .3; }
    @keyframes grow { from { transform: scaleX(0); } }
    .chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
    .chip {
      display: inline-flex; align-items: center; gap: 5px; padding: 2px 7px; border-radius: var(--cq-r-chip); white-space: nowrap;
      background: var(--cq-surface-2); border: 1px solid var(--cq-border); font: var(--cq-text-data); color: var(--cq-text-2);
      transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease);
    }
    .chip.hot { border-color: var(--cq-border-strong); background: var(--cq-surface-3); }
    .chip .nm { color: var(--cq-text-2); }
    .chip b { color: var(--cq-text); font-weight: 700; }
    .num { font-variant-numeric: tabular-nums; }
  `],
})
export class DSplitComponent {
  @Input() items: SplitItem[] = [];
  @Input() label = 'Priority split';
  protected hot: string | null = null;
  protected ariaText(): string { return this.label + ': ' + this.items.map(s => `${s.name} ${s.gaps} (${s.pct}%)`).join(', '); }
}

/* ------------------------------------------------------------------ */
/* Domains & technologies tree (dumb; parents own selection semantics) */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'cq-d-tree',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    @if (showTitle || allLabel) {
      <div class="t-head">
        @if (showTitle) { <span class="t-title"><cq-icon name="grid" [size]="14" /> Domains &amp; tech</span> } @else { <span></span> }
        @if (allLabel) {
          <button type="button" class="t-all" [class.on]="allActive" (click)="all.emit()">{{ allLabel }}</button>
        }
      </div>
    }
    @if (compact) {
      <!-- Compact picker: one domain open at a time, its technologies as wrapping chips (no inner scroll). -->
      <ul class="c-list" role="tree" aria-label="Domains and technologies">
        @for (d of nodes; track d.name) {
          @let open = openName() === d.name;
          <li role="treeitem" [attr.aria-expanded]="open">
            <div class="d-row c" [class.on]="selDomain === d.name && (!selTech || selTech === 'All')">
              <button type="button" class="chev" (click)="openName.set(open ? null : d.name)" [attr.aria-label]="(open ? 'Hide technologies in ' : 'Show technologies in ') + d.name">
                <cq-icon name="chevron-right" [size]="12" [class.open]="open" />
              </button>
              <button type="button" class="d-btn" (click)="pickDomain(d)">
                <span class="d-name">{{ d.name }}</span>
                <span class="cnt num">{{ domainCounts[d.name] || 0 }}</span>
              </button>
            </div>
            @if (open) {
              <div class="chips" role="group" [attr.aria-label]="'Technologies in ' + d.name">
                @for (t of d.technologies; track t.code) {
                  <button type="button" class="t-chip" [class.on]="techActive(d, t)" (click)="tech.emit({ d, t })" [title]="t.label">
                    <span class="t-name">{{ t.label }}</span><span class="cnt num">{{ techCounts[d.name + '|' + t.code] || 0 }}</span>
                  </button>
                }
              </div>
            }
          </li>
        }
      </ul>
    } @else {
    <ul class="t-list" role="tree" aria-label="Domains and technologies">
      @for (d of nodes; track d.name) {
        @let open = expanded.has(d.name);
        <li role="treeitem" [attr.aria-expanded]="open">
          <div class="d-row" [class.on]="selDomain === d.name && (!selTech || selTech === 'All')">
            <button type="button" class="chev" (click)="toggle.emit(d.name)" [attr.aria-label]="(open ? 'Collapse ' : 'Expand ') + d.name">
              <cq-icon name="chevron-right" [size]="12" [class.open]="open" />
            </button>
            <button type="button" class="d-btn" (click)="domain.emit(d)">
              <span class="d-name">{{ d.name }}</span>
              <span class="cnt num">{{ domainCounts[d.name] || 0 }}</span>
            </button>
          </div>
          @if (open) {
            <ul class="techs" role="group">
              @for (t of d.technologies; track t.code) {
                <li>
                  <button type="button" class="t-btn" [class.on]="techActive(d, t)" (click)="tech.emit({ d, t })">
                    <span class="t-dot"></span>
                    <span class="t-name">{{ t.label }}</span>
                    <span class="cnt num">{{ techCounts[d.name + '|' + t.code] || 0 }}</span>
                  </button>
                </li>
              }
            </ul>
          }
        </li>
      }
    </ul>
    }
  `,
  styles: [`
    :host { display: flex; flex-direction: column; min-height: 0; min-width: 0; }
    .c-list { display: flex; flex-direction: column; gap: 2px; }
    .d-row.c .chev, .d-row.c .d-btn { height: 30px; }
    .d-row.c .d-btn { font: var(--cq-text-small); font-weight: 600; }
    .chips { display: flex; flex-wrap: wrap; gap: 4px; margin: 4px 0 6px 28px; animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .t-chip {
      display: inline-flex; align-items: center; gap: 6px; max-width: 100%; height: 24px; padding: 0 3px 0 8px;
      border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2);
      color: var(--cq-text-2); font: var(--cq-text-data); cursor: pointer;
      transition: background-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease);
    }
    .t-chip:hover { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .t-chip.on { background: var(--cq-accent-soft); color: var(--cq-accent); border-color: color-mix(in srgb, var(--cq-accent) 40%, transparent); }
    .t-chip .t-name { flex: 0 1 auto; }
    .t-chip .cnt { min-width: 22px; height: 16px; padding: 0 4px; }
    .t-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; padding: 0 2px; }
    .t-title { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-2); }
    .t-all { height: 24px; padding: 0 10px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2); font: var(--cq-text-small); cursor: pointer; }
    .t-all:hover { color: var(--cq-text); background: var(--cq-surface-3); }
    .t-all.on { background: var(--cq-accent-soft); color: var(--cq-accent); border-color: color-mix(in srgb, var(--cq-accent) 35%, transparent); }
    ul { list-style: none; margin: 0; padding: 0; }
    .t-list { overflow: auto; min-height: 0; display: flex; flex-direction: column; gap: 2px; padding-right: 2px; }
    .d-row { display: flex; align-items: center; border-radius: var(--cq-r-inner); transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .d-row:hover { background: var(--cq-surface-2); }
    .d-row.on { background: var(--cq-accent-soft); }
    .d-row.on .d-name { color: var(--cq-accent); }
    .chev { width: 28px; height: 34px; flex: none; border: 0; background: transparent; color: var(--cq-text-3); cursor: pointer; display: grid; place-items: center; border-radius: var(--cq-r-chip); }
    .chev:hover { color: var(--cq-text); }
    .chev cq-icon { transition: transform var(--cq-d-base) var(--cq-ease); }
    .chev cq-icon.open { transform: rotate(90deg); }
    .d-btn, .t-btn { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; border: 0; background: transparent; cursor: pointer; text-align: left; color: var(--cq-text); }
    .d-btn { height: 34px; padding: 0 8px 0 0; font: var(--cq-text-body); font-weight: 600; }
    .d-name, .t-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: color var(--cq-d-fast) var(--cq-ease); }
    .techs { margin: 2px 0 6px 13px; padding-left: 10px; border-left: 1px solid var(--cq-border); display: flex; flex-direction: column; gap: 1px; animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .t-btn { height: 30px; padding: 0 8px; border-radius: var(--cq-r-chip); font: var(--cq-text-small); color: var(--cq-text-2); transition: background-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease); }
    .t-btn:hover { background: var(--cq-surface-2); color: var(--cq-text); }
    .t-btn.on { background: var(--cq-accent-soft); color: var(--cq-accent); }
    .t-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--cq-border-strong); flex: none; }
    .t-btn.on .t-dot { background: var(--cq-accent); box-shadow: 0 0 0 3px var(--cq-accent-soft); }
    .cnt { flex: none; min-width: 28px; height: 20px; padding: 0 6px; border-radius: var(--cq-r-pill); display: inline-grid; place-items: center; font: var(--cq-text-data); font-weight: 600; background: var(--cq-surface-3); color: var(--cq-text-2); }
    .on .cnt { background: var(--cq-accent); color: var(--cq-text-inverse); }
    .num { font-variant-numeric: tabular-nums; }
    button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
  `],
})
export class DTreeComponent implements OnInit {
  @Input() nodes: DomainNode[] = [];
  @Input() expanded: ReadonlySet<string> = new Set();
  @Input() selDomain = '';
  @Input() selTech = '';
  @Input() domainCounts: Record<string, number> = {};
  /** keyed `${domain}|${techCode}` */
  @Input() techCounts: Record<string, number> = {};
  /** Optional "All"/"Reset" button label (hidden when empty). */
  @Input() allLabel = '';
  @Input() allActive = false;
  /** Hide the "Domains & tech" heading when the card around it already says so. */
  @Input() showTitle = true;
  /** Compact two-level picker (builder widgets): one domain open at a time, technologies as chips. */
  @Input() compact = false;
  /** Compact mode: the domain whose technologies are shown. */
  protected readonly openName = signal<string | null>(null);
  /** Custom tech-active matcher (roadmap also matches by label). */
  @Input() techMatch?: (d: DomainNode, t: { code: string; label: string }) => boolean;
  @Output() domain = new EventEmitter<DomainNode>();
  @Output() tech = new EventEmitter<{ d: DomainNode; t: { code: string; label: string } }>();
  @Output() toggle = new EventEmitter<string>();
  @Output() all = new EventEmitter<void>();

  ngOnInit(): void { this.openName.set(this.selDomain || null); }

  /** Compact mode: picking a domain opens it; picking the selected domain again toggles it. */
  protected pickDomain(d: DomainNode): void {
    const wasSel = this.selDomain === d.name;
    this.openName.set(wasSel && this.openName() === d.name ? null : d.name);
    this.domain.emit(d);
  }

  protected techActive(d: DomainNode, t: { code: string; label: string }): boolean {
    return this.techMatch ? this.techMatch(d, t) : this.selTech === t.code;
  }
}
