import {
  AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, ViewChild, computed, effect, signal,
} from '@angular/core';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { WidgetCardComponent } from '../widgets/widget-card.component';
import { WIDGET_BY_ID, WIDGET_FAMILIES } from '../widgets/registry';
import { WidgetDef } from '../widgets/widget.model';
import { COLS, LayoutItem, clampItem, firstFit, settle, uid } from './builder-layout';

const STORE_KEY = 'cq-builder-layout-v1';
const ROW_H = 40;
const GAP = 12;
const DEFAULT_MIN = { w: 3, h: 4 };

/** Starting layout: the executive story, top to bottom. Unknown ids are skipped. */
const PRESET: Array<{ id: string; w?: number; h?: number }> = [
  { id: 'cyq-3r-1-os' }, { id: 'cyq-3r-2-bl' }, { id: 'cyq-3r-3-rrr' }, { id: 'cyq-3r-4-tc' }, { id: 'cyq-3r-5-tcs' },
  { id: 'cyq-og-1-org' }, { id: 'cyq-riskrvr-1-rvr' }, { id: 'cyq-priority-3-zones' }, { id: 'cyq-livet-4-radar' },
];

type Drag =
  | { kind: 'move'; uid: string; dx: number; dy: number; pointerId: number }
  | { kind: 'resize'; uid: string; x0: number; y0: number; w0: number; h0: number; pointerId: number };

/**
 * Dashboard builder: a graph-sheet canvas (12 columns × 40px rows). Drag widgets in from the library
 * (or press Add), move them by their header, resize from the corner. The layout is kept in this browser.
 */
@Component({
  selector: 'cq-builder-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, WidgetCardComponent],
  template: `
    <section class="bar">
      <div>
        <h1>My dashboard</h1>
        <p class="lede">{{ items().length }} {{ items().length === 1 ? 'widget' : 'widgets' }} · drag from the library, move by the header, resize from the corner</p>
      </div>
      <span class="spacer"></span>
      <div class="seg" role="group" aria-label="Mode">
        <button [class.is-on]="editing()" (click)="editing.set(true)" [attr.aria-pressed]="editing()"><cq-icon name="grid" [size]="13" /> Edit</button>
        <button [class.is-on]="!editing()" (click)="editing.set(false)" [attr.aria-pressed]="!editing()"><cq-icon name="eye" [size]="13" /> View</button>
      </div>
      <button class="btn" (click)="libOpen.set(!libOpen())" [attr.aria-expanded]="libOpen()"><cq-icon name="layers" [size]="13" /> Widget library</button>
      <button class="btn" (click)="reset()" title="Start again from the default layout"><cq-icon name="refresh" [size]="13" /> Reset</button>
      <button class="btn" (click)="clear()"><cq-icon name="close" [size]="13" /> Clear</button>
    </section>

    <div class="work" [class.lib-open]="libOpen()">
      <div #canvas class="canvas" [class.editing]="editing()" [class.over]="dropHint() !== null"
        [style.height.px]="canvasHeight()" [style.--col]="colW() + 'px'"
        (dragover)="onDragOver($event)" (dragleave)="onDragLeave($event)" (drop)="onDrop($event)">
        @if (dropHint(); as d) {
          <div class="ghost" [style.left.px]="px(d.x)" [style.top.px]="py(d.y)" [style.width.px]="pw(d.w)" [style.height.px]="ph(d.h)"></div>
        }
        @for (it of items(); track it.uid) {
          @if (def(it); as w) {
            <div class="cell" [class.active]="drag()?.uid === it.uid"
              [style.left.px]="px(it.x)" [style.top.px]="py(it.y)" [style.width.px]="pw(it.w)" [style.height.px]="ph(it.h)"
              (pointerdown)="startMove($event, it)">
              <cq-widget-card [def]="w" [fill]="true" [compact]="true" [draggable]="editing()">
                @if (editing()) {
                  <button card-actions class="x" (click)="remove(it.uid)" [attr.aria-label]="'Remove ' + w.name" title="Remove"><cq-icon name="close" [size]="13" /></button>
                }
              </cq-widget-card>
              @if (editing()) {
                <span class="resize" (pointerdown)="startResize($event, it)" role="separator" aria-label="Resize" title="Drag to resize"></span>
              }
            </div>
          }
        }
        @if (!items().length) {
          <div class="empty">
            <p class="cq-label">Empty dashboard</p>
            <p>Drag widgets here from the library, or press <b>Add</b> on any widget.</p>
            <button class="btn" (click)="reset()">Use the default layout</button>
          </div>
        }
      </div>

      @if (libOpen()) {
        <aside class="lib" aria-label="Widget library">
          <header class="lib-head">
            <p class="cq-label">Widget library</p>
            <button class="x" (click)="libOpen.set(false)" aria-label="Close library"><cq-icon name="close" [size]="13" /></button>
          </header>
          <label class="search">
            <cq-icon name="search" [size]="13" />
            <input type="search" placeholder="Search widgets" [value]="libQuery()" (input)="libQuery.set($any($event.target).value)" aria-label="Search widgets" />
          </label>
          <div class="lib-list">
            @for (g of libGroups(); track g.family.name) {
              <p class="lib-fam">{{ g.family.name }}</p>
              @for (w of g.widgets; track w.id) {
                <div class="lib-item" draggable="true" (dragstart)="onLibDragStart($event, w)" (dragend)="dropHint.set(null)">
                  <cq-icon [name]="w.icon" [size]="14" />
                  <div class="lib-text">
                    <strong>{{ w.name }}</strong>
                    @if (w.code) { <small>{{ w.code }}</small> }
                  </div>
                  <button class="add" (click)="add(w)" [attr.aria-label]="'Add ' + w.name">Add</button>
                </div>
              }
            } @empty {
              <p class="lib-empty">No widgets match.</p>
            }
          </div>
        </aside>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
    h1 { margin: 0; font: var(--cq-text-display); color: var(--cq-text); }
    .lede { margin: 4px 0 0; color: var(--cq-text-2); }
    .spacer { flex: 1; }
    .btn, .seg button {
      display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; cursor: pointer;
      border: 1px solid var(--cq-border); border-radius: var(--cq-r-chip); background: var(--cq-surface-solid);
      color: var(--cq-text-2); font: var(--cq-text-data); letter-spacing: .08em; text-transform: uppercase;
    }
    .btn:hover, .seg button:hover { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .seg { display: inline-flex; }
    .seg button + button { margin-left: -1px; }
    .seg button.is-on { color: var(--cq-accent-2); border-color: var(--cq-accent-2); position: relative; }
    button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }

    .work { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; }
    .work.lib-open { grid-template-columns: minmax(0, 1fr) 300px; }

    .canvas {
      position: relative; min-height: 520px; border: 1px dashed var(--cq-border);
      border-radius: var(--cq-r-card);
    }
    .canvas.editing {
      background-color: rgba(2, 6, 11, .55);
      background-image:
        linear-gradient(var(--cq-grid-line-major) 1px, transparent 1px),
        linear-gradient(90deg, var(--cq-grid-line-major) 1px, transparent 1px);
      background-size: calc(var(--col) + 12px) 52px; /* column + GAP, ROW_H + GAP */
      background-position: -1px -1px;
    }
    .canvas.over { border-color: var(--cq-accent); }
    .cell { position: absolute; min-width: 0; touch-action: none; transition: left var(--cq-d-base) var(--cq-ease), top var(--cq-d-base) var(--cq-ease), width var(--cq-d-base) var(--cq-ease), height var(--cq-d-base) var(--cq-ease); }
    .cell > cq-widget-card { height: 100%; }
    .cell.active { transition: none; z-index: 5; opacity: .92; }
    .cell.active ::ng-deep .panel { border-color: var(--cq-accent); }
    .ghost {
      position: absolute; pointer-events: none; border: 1px dashed var(--cq-accent-2);
      background: rgba(94, 234, 212, .07); border-radius: var(--cq-r-card);
    }
    .resize {
      position: absolute; right: 2px; bottom: 2px; width: 16px; height: 16px; cursor: nwse-resize; touch-action: none;
      background: linear-gradient(135deg, transparent 50%, var(--cq-accent-3) 50%, var(--cq-accent-3) 58%, transparent 58%, transparent 70%, var(--cq-accent-3) 70%, var(--cq-accent-3) 78%, transparent 78%);
    }
    .x {
      width: 26px; height: 26px; display: inline-grid; place-items: center; cursor: pointer;
      border: 1px solid var(--cq-border); border-radius: var(--cq-r-chip); background: transparent; color: var(--cq-text-2);
    }
    .x:hover { color: var(--cq-critical); border-color: var(--cq-critical); }
    .empty {
      position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 8px; text-align: center;
      color: var(--cq-text-2); padding: 24px;
    }
    .empty p { margin: 0; }

    .lib {
      position: sticky; top: 16px; max-height: calc(100dvh - 120px); display: flex; flex-direction: column; gap: 10px;
      padding: 14px; border: 1px solid var(--cq-border); border-radius: var(--cq-r-card); background: var(--cq-surface-solid);
    }
    .lib-head { display: flex; align-items: center; justify-content: space-between; }
    .search {
      display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 10px;
      border: 1px solid var(--cq-border); border-radius: var(--cq-r-chip); background: var(--cq-surface-2); color: var(--cq-text-3);
    }
    .search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--cq-text); font: var(--cq-text-body); }
    .lib-list { overflow-y: auto; margin: 0 -6px; padding: 0 6px; }
    .lib-fam { margin: 12px 0 6px; font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); }
    .lib-item {
      display: flex; align-items: center; gap: 8px; padding: 8px; margin-bottom: 4px; cursor: grab;
      border: 1px solid var(--cq-border); border-radius: var(--cq-r-chip); color: var(--cq-accent-3); background: var(--cq-surface-2);
    }
    .lib-item:hover { border-color: var(--cq-border-strong); }
    .lib-text { flex: 1; min-width: 0; display: grid; }
    .lib-text strong { font: var(--cq-text-small); font-weight: 600; color: var(--cq-text); }
    .lib-text small { font: var(--cq-text-data); color: var(--cq-text-3); }
    .add {
      flex: none; height: 24px; padding: 0 8px; cursor: pointer; border-radius: var(--cq-r-chip);
      border: 1px solid var(--cq-border-strong); background: transparent; color: var(--cq-accent-2);
      font: var(--cq-text-data); letter-spacing: .06em; text-transform: uppercase;
    }
    .add:hover { background: var(--cq-surface-3); }
    .lib-empty { color: var(--cq-text-3); }

    @media (max-width: 1099px) {
      .work.lib-open { grid-template-columns: minmax(0, 1fr); }
      .lib { position: static; max-height: 60dvh; order: -1; }
    }
    @media (max-width: 760px) {
      /* Phones: a single column in reading order; arrange on a wider screen. */
      .canvas { height: auto !important; display: flex; flex-direction: column; gap: 12px; background: none !important; border: 0; min-height: 0; }
      .cell { position: static; width: auto !important; height: 420px !important; }
      .resize, .ghost { display: none; }
      .empty { position: static; }
    }
    @media (prefers-reduced-motion: reduce) { .cell { transition: none; } }
  `],
})
export class BuilderPageComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) private canvas!: ElementRef<HTMLElement>;

  protected readonly items = signal<LayoutItem[]>(this.load());
  protected readonly editing = signal(true);
  /** Library starts open on wide screens; on phones the dashboard comes first. */
  protected readonly libOpen = signal(typeof window === 'undefined' || window.innerWidth >= 1100);
  protected readonly libQuery = signal('');
  protected readonly colW = signal(80);
  protected readonly drag = signal<Drag | null>(null);
  protected readonly dropHint = signal<{ x: number; y: number; w: number; h: number } | null>(null);

  protected readonly canvasHeight = computed(() => {
    const rows = this.items().reduce((m, i) => Math.max(m, i.y + i.h), 0) + 4;
    const hint = this.dropHint();
    const all = Math.max(rows, hint ? hint.y + hint.h + 1 : 0, 12);
    return all * (ROW_H + GAP);
  });

  protected readonly libGroups = computed(() => {
    const q = this.libQuery().trim().toLowerCase();
    return WIDGET_FAMILIES
      .map(g => ({ family: g.family, widgets: g.widgets.filter(w => !q || `${g.family.name} ${w.name} ${w.code ?? ''}`.toLowerCase().includes(q)) }))
      .filter(g => g.widgets.length);
  });

  private ro?: ResizeObserver;
  private libDragId: string | null = null;
  private readonly onMove = (e: PointerEvent) => this.pointerMove(e);
  private readonly onUp = (e: PointerEvent) => this.pointerUp(e);

  constructor() {
    effect(() => {
      const items = this.items();
      try { localStorage.setItem(STORE_KEY, JSON.stringify(items)); } catch { /* storage unavailable */ }
    });
    effect(() => { document.title = 'My dashboard · CyQ'; });
  }

  ngAfterViewInit(): void {
    this.ro = new ResizeObserver(() => this.measure());
    this.ro.observe(this.canvas.nativeElement);
    this.measure();
  }

  ngOnDestroy(): void {
    this.ro?.disconnect();
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
  }

  // ---- geometry ------------------------------------------------------------
  protected px(x: number): number { return x * (this.colW() + GAP); }
  protected py(y: number): number { return y * (ROW_H + GAP); }
  protected pw(w: number): number { return w * this.colW() + (w - 1) * GAP; }
  protected ph(h: number): number { return h * ROW_H + (h - 1) * GAP; }

  private measure(): void {
    const width = this.canvas.nativeElement.clientWidth;
    if (width) this.colW.set(Math.max(20, (width - GAP * (COLS - 1)) / COLS));
  }

  private cellAt(clientX: number, clientY: number): { x: number; y: number } {
    const r = this.canvas.nativeElement.getBoundingClientRect();
    return {
      x: Math.floor((clientX - r.left) / (this.colW() + GAP)),
      y: Math.floor((clientY - r.top) / (ROW_H + GAP)),
    };
  }

  protected def(it: LayoutItem): WidgetDef | undefined { return WIDGET_BY_ID.get(it.widgetId); }
  private min(widgetId: string) { return WIDGET_BY_ID.get(widgetId)?.minSize ?? DEFAULT_MIN; }

  // ---- add / remove ----------------------------------------------------------
  protected add(w: WidgetDef, at?: { x: number; y: number }): void {
    const size = clampItem({ uid: '', widgetId: w.id, x: 0, y: 0, w: w.size.w, h: w.size.h }, w.minSize ?? DEFAULT_MIN);
    const spot = at ?? firstFit(this.items(), size.w, size.h);
    const item = clampItem({ ...size, uid: uid(), x: spot.x, y: spot.y }, w.minSize ?? DEFAULT_MIN);
    this.items.set(settle([...this.items(), item], item.uid));
    if (!at) setTimeout(() => this.scrollIntoView(item.uid), 60);
  }

  protected remove(id: string): void { this.items.set(settle(this.items().filter(i => i.uid !== id))); }

  protected reset(): void { this.items.set(this.preset()); }
  protected clear(): void { this.items.set([]); }

  private scrollIntoView(id: string): void {
    const it = this.items().find(i => i.uid === id);
    if (!it) return;
    const top = this.canvas.nativeElement.getBoundingClientRect().top + window.scrollY + this.py(it.y) - 80;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  // ---- library drag & drop (HTML5) ----------------------------------------------
  protected onLibDragStart(e: DragEvent, w: WidgetDef): void {
    this.libDragId = w.id;
    e.dataTransfer?.setData('text/plain', w.id);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'copy';
  }

  protected onDragOver(e: DragEvent): void {
    const w = this.libDragId ? WIDGET_BY_ID.get(this.libDragId) : undefined;
    if (!w) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    const c = this.cellAt(e.clientX, e.clientY);
    const it = clampItem({ uid: '', widgetId: w.id, x: c.x, y: c.y, w: w.size.w, h: w.size.h }, w.minSize ?? DEFAULT_MIN);
    this.dropHint.set({ x: it.x, y: it.y, w: it.w, h: it.h });
  }

  protected onDragLeave(e: DragEvent): void {
    if (!this.canvas.nativeElement.contains(e.relatedTarget as Node | null)) this.dropHint.set(null);
  }

  protected onDrop(e: DragEvent): void {
    e.preventDefault();
    const id = this.libDragId ?? e.dataTransfer?.getData('text/plain');
    const w = id ? WIDGET_BY_ID.get(id) : undefined;
    const hint = this.dropHint();
    this.dropHint.set(null);
    this.libDragId = null;
    if (w) this.add(w, hint ? { x: hint.x, y: hint.y } : this.cellAt(e.clientX, e.clientY));
  }

  // ---- move / resize (pointer) --------------------------------------------------
  protected startMove(e: PointerEvent, it: LayoutItem): void {
    if (!this.editing() || e.button !== 0) return;
    const t = e.target as HTMLElement;
    if (!t.closest('.drag-handle') || t.closest('button, a, input, select')) return;
    e.preventDefault();
    const r = this.canvas.nativeElement.getBoundingClientRect();
    this.drag.set({ kind: 'move', uid: it.uid, dx: e.clientX - r.left - this.px(it.x), dy: e.clientY - r.top - this.py(it.y), pointerId: e.pointerId });
    this.listen();
  }

  protected startResize(e: PointerEvent, it: LayoutItem): void {
    if (!this.editing() || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    this.drag.set({ kind: 'resize', uid: it.uid, x0: e.clientX, y0: e.clientY, w0: it.w, h0: it.h, pointerId: e.pointerId });
    this.listen();
  }

  private listen(): void {
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
  }

  private pointerMove(e: PointerEvent): void {
    const d = this.drag();
    if (!d || e.pointerId !== d.pointerId) return;
    const cur = this.items().find(i => i.uid === d.uid);
    if (!cur) return;
    let next: LayoutItem;
    if (d.kind === 'move') {
      const r = this.canvas.nativeElement.getBoundingClientRect();
      next = { ...cur, x: (e.clientX - r.left - d.dx) / (this.colW() + GAP), y: (e.clientY - r.top - d.dy) / (ROW_H + GAP) };
    } else {
      next = { ...cur, w: d.w0 + (e.clientX - d.x0) / (this.colW() + GAP), h: d.h0 + (e.clientY - d.y0) / (ROW_H + GAP) };
    }
    next = clampItem(next, this.min(cur.widgetId));
    if (next.x === cur.x && next.y === cur.y && next.w === cur.w && next.h === cur.h) return;
    this.items.set(settle(this.items().map(i => (i.uid === cur.uid ? next : i)), cur.uid));
  }

  private pointerUp(e: PointerEvent): void {
    const d = this.drag();
    if (!d || e.pointerId !== d.pointerId) return;
    this.drag.set(null);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    this.items.set(settle(this.items()));
  }

  // ---- persistence ----------------------------------------------------------
  private load(): LayoutItem[] {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LayoutItem[];
        if (Array.isArray(parsed)) return settle(parsed.filter(i => WIDGET_BY_ID.has(i.widgetId)));
      }
    } catch { /* storage unavailable or corrupt */ }
    return this.preset();
  }

  private preset(): LayoutItem[] {
    let out: LayoutItem[] = [];
    const picks = PRESET.filter(p => WIDGET_BY_ID.has(p.id));
    const list: Array<{ id: string; w?: number; h?: number }> = picks.length ? picks : [...WIDGET_BY_ID.keys()].slice(0, 6).map(id => ({ id }));
    for (const p of list) {
      const w = WIDGET_BY_ID.get(p.id)!;
      const size = clampItem({ uid: '', widgetId: w.id, x: 0, y: 0, w: p.w ?? w.size.w, h: p.h ?? w.size.h }, w.minSize ?? DEFAULT_MIN);
      const spot = firstFit(out, size.w, size.h);
      out = [...out, { ...size, uid: uid(), x: spot.x, y: spot.y }];
    }
    return out;
  }
}
