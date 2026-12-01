import { ChangeDetectionStrategy, Component, ElementRef, Input, OnInit, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import MATRIX from './coverage-matrix-data.json';
import { fitBox } from '../d/d-shared';

/**
 * CyQ Coverage & Score Matrix — legacy: cyq-coverage-matrix-widget.component.ts, which iframed
 * src/assets/dashboards/CyQ_Coverage_Matrix.html. Rebuilt natively from that page's embedded
 * dataset (copied verbatim into coverage-matrix-data.json) and its render/kpi/modal logic,
 * so it follows the theme. All 7 tabs, KPI tiles, column expand/collapse, Expand All,
 * Reload Matrix, Full Window and the technique detail dialog are kept.
 */

const P: any = MATRIX;
const D: any = P.data, S: any = P.stats, TA: Record<string, string> = P.TA_NAME;
const TA_ORDER: string[] = P.TA_ORDER, D3_ORDER: string[] = P.D3_ORDER, TA_TOTAL: Record<string, number> = P.TA_TOTAL;
const LEGACY_URL = '/assets/dashboards/CyQ_Coverage_Matrix.html';

type Tab = 'ATT&CK' | 'D3FEND' | 'Mitigations' | 'Data Components' | 'Artifacts (DAO)' | 'SIEM vs EDR' | 'Detection Chain';
const TABS: Tab[] = ['ATT&CK', 'D3FEND', 'Mitigations', 'Data Components', 'Artifacts (DAO)', 'SIEM vs EDR', 'Detection Chain'];
const MAX_TILES = 6;

type Band = 'good' | 'warn' | 'ser' | 'crit' | 'grey' | 'both' | 'siem' | 'edr';
interface TileVm { id: string; name: string; score: number | null; band: Band; openTab: Tab }
interface ColVm { h: string; sub: string; items: TileVm[] }
interface TechRow { t: string; n: number; yes: number; rr: number; pa: number; un: number; rrCnt: number; paCnt: number; unCnt: number; badge: Band }
interface Modal {
  id: string; tab: Tab; gap: boolean; name?: string; score?: number; n?: number; band?: Band;
  pipe?: { cls: 'both' | 'siem' | 'edr' | 'none'; text: string }; rows?: TechRow[];
}

/** Legacy band(): ≥85 strong, ≥70 moderate, ≥50 weak, else critical; uncovered = grey. */
function band(sc: number, cov: boolean): Band {
  if (!cov) return 'grey';
  if (sc >= 85) return 'good';
  if (sc >= 70) return 'warn';
  if (sc >= 50) return 'ser';
  return 'crit';
}

function findTab(param: string | undefined): Tab {
  if (!param) return 'ATT&CK';
  const p = param.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (p.includes('attack')) return 'ATT&CK';
  if (p.includes('d3fend')) return 'D3FEND';
  if (p.includes('mitigat')) return 'Mitigations';
  if (p.includes('data') || p.includes('source') || p.includes('component')) return 'Data Components';
  if (p.includes('artifact') || p.includes('dao')) return 'Artifacts (DAO)';
  if (p.includes('siem') || p.includes('edr')) return 'SIEM vs EDR';
  if (p.includes('chain')) return 'Detection Chain';
  return TABS.find(t => t.toLowerCase() === param.toLowerCase()) || 'ATT&CK';
}

function kpis(): Array<{ label: string; score: number }> {
  const getCatStats = (key: string) => {
    const items: any[] = Object.values(D[key] || {});
    const totalControls = items.reduce((acc, it) => acc + (it.n || 0), 0);
    const totalYes = items.reduce((acc, it) => acc + (it.yes || 0), 0);
    const score = items.length
      ? Math.round(items.reduce((acc, it) => acc + (it.score || 0), 0) / items.length)
      : (S?.[key]?.score || 0);
    return { totalControls, totalYes, score };
  };
  const att = getCatStats('attack'), d3f = getCatStats('d3fend'), mit = getCatStats('mitigation');
  const dc = getCatStats('datacomponent'), art = getCatStats('artifact');
  const all = [att, d3f, mit, dc, art];
  const overall = Math.round(all.reduce((acc, s) => acc + s.score, 0) / all.length) || S.overall || 48;
  return [
    { label: 'Overall Score', score: overall },
    { label: 'ATT&CK Techniques', score: att.score },
    { label: 'D3FEND Techniques', score: d3f.score },
    { label: 'Mitigations', score: mit.score },
    { label: 'Data Components', score: dc.score },
    { label: 'Artifacts (DAO)', score: art.score },
  ];
}

function tile(id: string, rec: any, cov: boolean, openTab: Tab): TileVm {
  return { id, name: (rec && rec.name) || '', score: cov ? rec.score : null, band: band(rec ? rec.score : 0, cov), openTab };
}

/** Legacy gridView() comparator, kept as written (resolves to A→Z by name). */
function gridTiles(d: Record<string, any>, tab: Tab): TileVm[] {
  return Object.entries(d)
    .sort((a, b) => (b[1].name || '').localeCompare(a[1].name || '') ? (a[1].name || '').localeCompare(b[1].name || '') : 0)
    .map(([id, r]) => tile(id, r, true, tab));
}

@Component({
  selector: 'cq-w2-coverage-matrix',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyqIconComponent, CountUpDirective],
  template: `
    @for (rg of [gen()]; track rg) {
    <div class="cm">
      @if (part === 'all' || part === 'adm') {
      <div class="kpis">
        @for (k of kpiList; track k.label; let i = $index) {
          <div class="kpi" [class.hero]="i === 0" [attr.data-band]="bandOf(k.score)" [style.--i]="i">
            <span class="cq-label">{{ k.label }}</span>
            <span class="kv"><span [cqCountUp]="k.score"></span><small>%</small></span>
            <span class="kbar"><i [style.width.%]="k.score"></i></span>
          </div>
        }
      </div>
      }

      @if (part === 'all' || part === 'ind') {
      <div class="bar">
        <div class="tabs" role="tablist" aria-label="Matrix view">
          @for (t of tabs; track t) {
            <button type="button" role="tab" [class.is-active]="t === cur()" [attr.aria-selected]="t === cur()" (click)="sel(t)">{{ t }}</button>
          }
        </div>
        <span class="spacer"></span>
        <div class="actions">
          <button type="button" class="cq-btn cq-anim-host" (click)="reload()" title="Reload Matrix"><cq-icon name="refresh" [size]="14" />Reload Matrix</button>
          @if (part === 'all') {
          <a class="cq-btn is-primary cq-anim-host" [href]="rawUrl()" target="_blank" rel="noopener" title="Open full screen in new tab"><cq-icon name="arrow-up-right" [size]="14" />Full Window</a>
          }
        </div>
      </div>

      @if (cur() !== 'Detection Chain') {
        <div class="legend-bar">
          <div class="legend">
            @if (cur() === 'SIEM vs EDR') {
              <span class="lg"><i data-band="both"></i>Both pipelines</span>
              <span class="lg"><i data-band="siem"></i>SIEM only</span>
              <span class="lg"><i data-band="edr"></i>EDR/XDR only</span>
              <span class="lg"><i data-band="crit"></i>Neither (gap)</span>
            } @else {
              <span class="lg"><i data-band="good"></i>Strong 85–100</span>
              <span class="lg"><i data-band="warn"></i>Moderate 70–84</span>
              <span class="lg"><i data-band="ser"></i>Weak 50–69</span>
              <span class="lg"><i data-band="crit"></i>Critical 0–49</span>
              <span class="lg"><i data-band="grey"></i>Not covered yet</span>
            }
          </div>
          @if (showGlobalToggle() && part === 'all') {
            <button type="button" class="cq-btn" (click)="toggleAllCols()">
              <span class="pm">{{ anyCollapsed() ? '+' : '−' }}</span>{{ anyCollapsed() ? 'Expand All' : 'Collapse All' }}
            </button>
          }
        </div>
      }

      @if (note(); as n) { <p class="note" [innerHTML]="n"></p> }

      <div class="view" [class.paged]="part !== 'all'">
      @switch (viewKind()) {
        @case ('cols') {
          <div class="cols">
            @for (g of cols(); track g.h; let ci = $index) {
              <section class="col" [style.--i]="ci">
                <header class="colh"><span>{{ g.h }}</span><small>{{ g.sub }}</small></header>
                @for (t of visible(g, ci); track t.id + $index) {
                  <ng-container *ngTemplateOutlet="tileTpl; context: { $implicit: t }" />
                }
                @if (part !== 'all') {
                  @if (colPages(g) > 1) {
                    <div class="cpg">
                      <button type="button" (click)="colGo(ci, -1, g)" [disabled]="colPageOf(ci, g) === 0" [attr.aria-label]="'Previous ' + g.h"><cq-icon name="chevron-right" [size]="12" class="flip" /></button>
                      <span class="num">{{ colPageOf(ci, g) + 1 }} / {{ colPages(g) }}</span>
                      <button type="button" (click)="colGo(ci, 1, g)" [disabled]="colPageOf(ci, g) >= colPages(g) - 1" [attr.aria-label]="'Next ' + g.h"><cq-icon name="chevron-right" [size]="12" /></button>
                    </div>
                  }
                } @else if (g.items.length > maxTiles) {
                  <button type="button" class="more" [class.expanded]="!!colExpanded()[ci]" (click)="toggleCol(ci)" [attr.aria-expanded]="!!colExpanded()[ci]">
                    @if (colExpanded()[ci]) { <span class="pm">−</span> Show less } @else { <span class="pm">+</span> {{ g.items.length - maxTiles }} more }
                  </button>
                }
              </section>
            }
          </div>
        }
        @case ('grid') {
          <div class="grid">
            @for (t of gridShown(); track t.id) {
              <ng-container *ngTemplateOutlet="tileTpl; context: { $implicit: t }" />
            }
          </div>
          @if (part !== 'all' && gridPages() > 1) {
            <ng-container *ngTemplateOutlet="pagerTpl; context: { $implicit: gridPage, pages: gridPages() }" />
          }
        }
        @case ('chain') {
          <div class="tbl-wrap">
            <table class="ctbl">
              <thead><tr><th>ATT&amp;CK Technique</th><th>Detection Strategy</th><th>Analytic</th><th>Data Component</th><th>Log Source / Channel</th></tr></thead>
              <tbody>
                @for (c of chainShown(); track $index) {
                  <tr>
                    <td><b>{{ c.tn }}</b><div class="code">{{ c.t }}</div></td>
                    <td><div class="code">{{ c.det }}</div></td>
                    <td><div class="code">{{ c.an }}</div></td>
                    <td>{{ c.dcn }}<div class="code">{{ c.dc }}</div></td>
                    <td>{{ c.ls }}<div class="code">{{ c.ch }}</div></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (part !== 'all' && chainPages() > 1) {
            <ng-container *ngTemplateOutlet="pagerTpl; context: { $implicit: chainPage, pages: chainPages() }" />
          }
        }
      }
      </div>
      }
    </div>
    }

    <ng-template #pagerTpl let-pg let-pages="pages">
      <div class="vpg">
        <button type="button" class="cq-btn" (click)="pg.set(pg() - 1)" [disabled]="pg() === 0" aria-label="Previous page"><cq-icon name="chevron-right" [size]="13" class="flip" /></button>
        <span class="num">Page {{ pg() + 1 }} of {{ pages }}</span>
        <button type="button" class="cq-btn" (click)="pg.set(pg() + 1)" [disabled]="pg() >= pages - 1" aria-label="Next page"><cq-icon name="chevron-right" [size]="13" /></button>
      </div>
    </ng-template>

    <ng-template #tileTpl let-t>
      <button type="button" class="tile" [class.compact]="part !== 'all'" [attr.data-band]="t.band" (click)="openM(t.openTab, t.id)" [title]="(t.name || t.id) + ' · ' + t.id"
              [attr.aria-label]="(t.name || t.id) + (t.score !== null ? ', score ' + t.score : ', not covered')">
        <span class="tnm">{{ t.name || t.id }}</span>
        <span class="tfoot"><span class="tid">{{ t.id }}</span>@if (t.score !== null) { <span class="sc">{{ t.score }}</span> }</span>
      </button>
    </ng-template>

    @if (modal(); as m) {
      <div class="m-scrim" (click)="closeM()"></div>
      <div class="m-dialog" role="dialog" aria-modal="true" [attr.aria-label]="m.name || m.id" (keydown.escape)="$event.stopPropagation(); closeM()">
        <header class="m-head">
          <div class="m-head-left">
            @if (m.gap) {
              <h2>{{ m.id }}</h2>
              <span>{{ m.tab }} · Coverage Gap</span>
            } @else {
              <h2>{{ m.name || m.id }}</h2>
              <span>{{ m.id }} · Aggregated Score: <b [attr.data-ink]="m.band">{{ m.score }}%</b> · {{ m.n }} controls</span>
            }
          </div>
          <button type="button" class="cq-btn is-icon cq-anim-host m-close" (click)="closeM()" aria-label="Close"><cq-icon name="close" [size]="14" /></button>
        </header>

        @if (m.gap) {
          <div class="m-meta">
            <div class="m-item"><span class="cq-label">Status</span><span class="m-val" data-ink="crit">0 controls mapped</span></div>
          </div>
          <p class="m-note">Not covered by any CyQ control yet — close it by enabling this data ingestion or control module.</p>
        } @else {
          <div class="m-meta">
            <div class="m-item"><span class="cq-label">Score</span><span class="m-val" [attr.data-ink]="m.band">{{ m.score }}%</span></div>
            <div class="m-item"><span class="cq-label">Controls</span><span class="m-val">{{ m.n }} mapped</span></div>
            @if (m.pipe; as pp) { <div class="m-item"><span class="pipe" [attr.data-pipe]="pp.cls">{{ pp.text }}</span></div> }
          </div>

          <div class="m-th">
            <span class="cq-label">Technology</span>
            <span class="m-th-right">
              <span class="cq-label">Score &amp; control coverage</span>
              <span class="m-mini"><i data-band="good"></i>Risk Removed <i data-band="ser"></i>Partial <i data-band="crit"></i>Unmitigated</span>
            </span>
          </div>
          <div class="m-rows">
            @for (r of m.rows; track r.t; let i = $index) {
              <div class="m-row" [style.--i]="i">
                <span class="m-tech" [title]="r.t">{{ r.t }}</span>
                <span class="m-track">
                  @if (r.rr > 0) { <i class="seg" data-band="good" [style.width.%]="r.rr" [title]="'Risk Removed: ' + r.rr + '% (' + r.rrCnt + ' controls)'">@if (r.rr >= 14) { <em>{{ r.rr }}%</em> }</i> }
                  @if (r.pa > 0) { <i class="seg" data-band="ser" [style.width.%]="r.pa" [title]="'Partially Mitigated: ' + r.pa + '% (' + r.paCnt + ' controls)'">@if (r.pa >= 14) { <em>{{ r.pa }}%</em> }</i> }
                  @if (r.un > 0) { <i class="seg" data-band="crit" [style.width.%]="r.un" [title]="'Unmitigated: ' + r.un + '% (' + r.unCnt + ' controls)'">@if (r.un >= 14) { <em>{{ r.un }}%</em> }</i> }
                </span>
                <span class="m-meta-col"><span class="m-ctrl"><b>{{ r.yes }}</b> / {{ r.n }} controls</span><span class="m-badge" [attr.data-ink]="r.badge">{{ r.rr }}%</span></span>
              </div>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .cm { display: flex; flex-direction: column; gap: var(--cq-s3); }

    /* Band colours: score bands → risk tokens; SIEM/EDR pipelines → series tokens */
    [data-band="good"] { --b: var(--cq-good); }
    [data-band="warn"] { --b: var(--cq-medium); }
    [data-band="ser"] { --b: var(--cq-high); }
    [data-band="crit"] { --b: var(--cq-critical); }
    [data-band="grey"] { --b: var(--cq-text-3); }
    [data-band="both"] { --b: var(--cq-low); }
    [data-band="siem"] { --b: var(--cq-accent); }
    [data-band="edr"] { --b: var(--cq-accent-2); }
    [data-ink="good"] { color: var(--cq-good); } [data-ink="warn"] { color: var(--cq-medium); }
    [data-ink="ser"] { color: var(--cq-high); } [data-ink="crit"] { color: var(--cq-critical); }

    .kpis { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    @container w2 (min-width: 560px) { .kpis { grid-template-columns: repeat(3, 1fr); } }
    @container w2 (min-width: 980px) { .kpis { grid-template-columns: repeat(6, 1fr); } }
    .kpi {
      display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: var(--cq-r-inner);
      background: var(--cq-surface-2); border: 1px solid var(--cq-border);
      animation: cq-rise 500ms var(--cq-ease) both; animation-delay: calc(var(--i) * 50ms);
      transition: border-color var(--cq-d-fast) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease);
    }
    .kpi:hover { border-color: var(--cq-border-strong); transform: translateY(-1px); }
    .kpi.hero { background: var(--cq-accent-soft); border-color: color-mix(in srgb, var(--cq-accent) 35%, transparent); }
    .kv { font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; letter-spacing: -.01em; color: var(--cq-text); }
    .kpi.hero .kv { font: var(--cq-text-metric); }
    .kv small { font-size: 13px; margin-left: 2px; color: var(--cq-text-3); }
    .kbar { height: 4px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); overflow: hidden; display: block; }
    .kbar i { display: block; height: 100%; background: var(--b); border-radius: inherit; transform-origin: left; animation: grow var(--cq-d-draw) var(--cq-ease) both; animation-delay: calc(var(--i) * 50ms + 150ms); }
    @keyframes grow { from { transform: scaleX(0); } }

    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--cq-s2) var(--cq-s3); }
    .spacer { flex: 1; }
    .tabs {
      display: flex; gap: 2px; padding: 3px; max-width: 100%; overflow-x: auto; scrollbar-width: none;
      border-radius: var(--cq-r-pill); background: var(--cq-surface-2); border: 1px solid var(--cq-border);
    }
    .tabs::-webkit-scrollbar { display: none; }
    .tabs button {
      flex: none; height: 28px; padding: 0 12px; border: 0; border-radius: var(--cq-r-pill); background: transparent;
      color: var(--cq-text-3); font: var(--cq-text-small); font-weight: 600; cursor: pointer; white-space: nowrap;
      transition: background-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease);
    }
    .tabs button:hover { color: var(--cq-text); }
    .tabs button.is-active { background: var(--cq-surface-solid); color: var(--cq-text); box-shadow: 0 1px 2px rgba(0,0,0,.2), inset 0 -2px 0 var(--cq-accent); }
    .tabs button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: -2px; }
    .actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .actions a { text-decoration: none; }

    .legend-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
    .legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .lg { display: inline-flex; align-items: center; gap: 6px; }
    .lg i { width: 10px; height: 10px; border-radius: 3px; background: color-mix(in srgb, var(--b) 70%, transparent); border: 1px solid var(--b); }
    .lg i[data-band="grey"] { background: var(--cq-surface-3); border-color: var(--cq-border-strong); }
    .pm { font-weight: 800; font-size: 13px; line-height: 1; }

    .note { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); }
    .note :is(b, strong) { color: var(--cq-text); }

    .cols { display: flex; gap: 10px; overflow-x: auto; padding-bottom: 10px; align-items: flex-start; overscroll-behavior-x: contain; }
    .col {
      flex: 1 1 176px; min-width: 176px; display: flex; flex-direction: column; gap: 6px; padding: 8px;
      border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border);
      animation: cq-rise 450ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 14) * 30ms);
    }
    .colh {
      display: flex; flex-direction: column; justify-content: space-between; gap: 3px; min-height: 40px;
      padding: 2px 2px 7px; margin-bottom: 2px; border-bottom: 1px solid var(--cq-border);
      font: 700 11px/1.25 var(--cq-font-sans); letter-spacing: .04em; text-transform: uppercase; color: var(--cq-text);
    }
    .colh small { font: var(--cq-text-data); color: var(--cq-accent); font-variant-numeric: tabular-nums; text-transform: none; }

    .tile {
      position: relative; display: flex; flex-direction: column; gap: 4px; width: 100%; text-align: left;
      padding: 8px 10px 7px 12px; border-radius: var(--cq-r-inner); cursor: pointer;
      background: color-mix(in srgb, var(--b) 15%, var(--cq-surface-solid));
      border: 1px solid color-mix(in srgb, var(--b) 32%, transparent);
      color: var(--cq-text);
      transition: transform var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease), box-shadow var(--cq-d-fast) var(--cq-ease);
    }
    .tile::before { content: ""; position: absolute; left: 0; top: 6px; bottom: 6px; width: 3px; border-radius: 0 3px 3px 0; background: var(--b); }
    .tile[data-band="grey"] { background: var(--cq-surface-2); border-color: var(--cq-border); color: var(--cq-text-3); }
    .tile[data-band="grey"]::before { background: var(--cq-border-strong); }
    .tile:hover, .tile:focus-visible { transform: translateY(-2px); border-color: var(--b); box-shadow: 0 10px 22px -14px var(--b); z-index: 1; }
    .tile:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .tnm { font: 600 11.5px/1.3 var(--cq-font-sans); word-break: break-word; }
    .tfoot { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .tid { font: 600 9.5px/1 var(--cq-font-mono); letter-spacing: .03em; color: var(--cq-text-3); }
    .sc { font: 700 10.5px/1 var(--cq-font-mono); font-variant-numeric: tabular-nums; padding: 3px 6px; border-radius: var(--cq-r-chip); background: var(--b); color: var(--cq-text-inverse); }

    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: 8px; }

    .tbl-wrap { max-height: 620px; overflow: auto; border: 1px solid var(--cq-border); border-radius: var(--cq-r-inner); }
    .ctbl { width: 100%; min-width: 720px; border-collapse: collapse; font: var(--cq-text-small); color: var(--cq-text-2); }
    .ctbl th {
      position: sticky; top: 0; z-index: 1; text-align: left; padding: 10px 12px;
      background: var(--cq-surface-solid); border-bottom: 1px solid var(--cq-border-strong);
      font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3);
    }
    .ctbl td { padding: 8px 12px; border-bottom: 1px solid var(--cq-border); vertical-align: top; }
    .ctbl td b { color: var(--cq-text); font-weight: 600; }
    .ctbl tbody tr:hover td { background: var(--cq-surface-2); }
    .code { font: var(--cq-text-data); color: var(--cq-accent); margin-top: 2px; }

    .more {
      width: 100%; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 7px 8px; margin-top: 2px;
      border-radius: var(--cq-r-inner); border: 1px dashed color-mix(in srgb, var(--cq-accent) 45%, transparent);
      background: var(--cq-accent-soft); color: var(--cq-accent); font: var(--cq-text-small); font-weight: 700; cursor: pointer;
      transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease);
    }
    .more:hover { border-color: var(--cq-accent); }
    .more.expanded { border-style: solid; border-color: var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2); }
    .more:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }

    /* Detail dialog (legacy fixed centred modal) */
    .m-scrim { position: fixed; inset: 0; z-index: 90; background: rgba(6, 5, 14, .55); backdrop-filter: blur(6px); animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .m-dialog {
      position: fixed; z-index: 91; left: 50%; top: 50%; transform: translate(-50%, -50%);
      width: min(680px, calc(100vw - 24px)); max-height: 85vh; overflow: auto;
      display: flex; flex-direction: column; gap: var(--cq-s3); padding: var(--cq-s5);
      border-radius: var(--cq-r-card); background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong);
      box-shadow: 0 40px 120px -30px rgba(0,0,0,.7); color: var(--cq-text);
      animation: m-in 300ms var(--cq-ease) both;
    }
    @keyframes m-in { from { opacity: 0; transform: translate(-50%, calc(-50% + 12px)) scale(.98); } }
    .m-head { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--cq-s3); padding-bottom: var(--cq-s3); border-bottom: 1px solid var(--cq-border); }
    .m-head-left h2 { margin: 0; font: var(--cq-text-h1); font-size: 18px; color: var(--cq-text); word-break: break-word; }
    .m-head-left span { display: block; margin-top: 4px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .m-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; padding: 10px 14px; border-radius: var(--cq-r-chip); background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    .m-item { display: flex; align-items: center; gap: 8px; }
    .m-val { font: 700 13px var(--cq-font-sans); font-variant-numeric: tabular-nums; }
    .m-note { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); }
    .pipe { font: var(--cq-text-label); letter-spacing: .04em; text-transform: uppercase; padding: 4px 8px; border-radius: var(--cq-r-chip); color: var(--p); background: color-mix(in srgb, var(--p) 14%, transparent); border: 1px solid color-mix(in srgb, var(--p) 40%, transparent); }
    .pipe[data-pipe="both"] { --p: var(--cq-low); } .pipe[data-pipe="siem"] { --p: var(--cq-accent); }
    .pipe[data-pipe="edr"] { --p: var(--cq-accent-2); } .pipe[data-pipe="none"] { --p: var(--cq-critical); }
    .m-th, .m-row { display: grid; grid-template-columns: 1fr; gap: 6px 14px; align-items: center; }
    @media (min-width: 560px) { .m-th, .m-row { grid-template-columns: 110px 1fr 140px; } .m-th-right { grid-column: span 2; } }
    .m-th { padding-bottom: 6px; border-bottom: 1px solid var(--cq-border); }
    .m-th-right { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; }
    .m-mini { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .m-mini i { width: 7px; height: 7px; border-radius: 50%; background: var(--b); display: inline-block; }
    .m-rows { display: flex; flex-direction: column; gap: 6px; max-height: 48vh; overflow-y: auto; padding-right: 4px; }
    .m-row {
      padding: 6px 10px; border-radius: var(--cq-r-chip); background: var(--cq-surface-2); border: 1px solid var(--cq-border);
      animation: cq-rise 350ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 12) * 25ms);
      transition: border-color var(--cq-d-fast) var(--cq-ease);
    }
    .m-row:hover { border-color: var(--cq-border-strong); }
    .m-tech { font: 700 12.5px var(--cq-font-sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .m-track { display: flex; height: 20px; border-radius: var(--cq-r-chip); overflow: hidden; background: var(--cq-surface-3); }
    .seg { display: flex; align-items: center; justify-content: center; height: 100%; background: var(--b); cursor: default; border-right: 1px solid var(--cq-surface-solid); transition: filter var(--cq-d-fast) var(--cq-ease); }
    .seg:last-child { border-right: 0; }
    .seg:hover { filter: brightness(1.15); }
    .seg em { font: 700 10px var(--cq-font-mono); font-style: normal; color: var(--cq-text-inverse); padding: 0 3px; white-space: nowrap; }
    .m-meta-col { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
    .m-ctrl { font: var(--cq-text-data); color: var(--cq-text-2); white-space: nowrap; }
    .m-ctrl b { color: var(--cq-text); }
    .m-badge { font: 700 12px var(--cq-font-mono); min-width: 38px; text-align: right; font-variant-numeric: tabular-nums; }

    /* ---- part mode (single sheet row on the builder): compact tiles, paged columns / grid / chain, no inner vertical scroll ---- */
    .flip { transform: rotate(180deg); }
    .paged .cols { padding-bottom: 8px; }
    .tile.compact { flex-direction: row; align-items: center; gap: 6px; height: 30px; padding: 0 6px 0 10px; }
    .tile.compact .tnm { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; word-break: normal; }
    .tile.compact .tid { display: none; }
    .tile.compact:hover, .tile.compact:focus-visible { transform: none; }
    .cpg { display: flex; align-items: center; justify-content: space-between; gap: 4px; height: 24px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .cpg button { width: 24px; height: 24px; display: grid; place-items: center; border: 1px solid var(--cq-border); border-radius: var(--cq-r-chip); background: var(--cq-surface); color: var(--cq-text-2); cursor: pointer; }
    .cpg button:hover:not([disabled]) { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .cpg button[disabled], .vpg button[disabled] { opacity: .4; cursor: default; }
    .vpg { display: flex; align-items: center; justify-content: flex-end; gap: 8px; margin-top: 8px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .vpg .cq-btn { width: 30px; height: 30px; padding: 0; justify-content: center; }
    .paged .tbl-wrap { max-height: none; overflow-x: auto; overflow-y: hidden; }
    .paged .ctbl td { white-space: nowrap; height: 48px; }

    @media (prefers-reduced-motion: reduce) { .kpi, .kbar i, .col, .m-row, .m-dialog, .m-scrim { animation: none; } }
  `],
})
export class W2CoverageMatrixComponent implements OnInit {
  @Input() defaultTab = 'ATT&CK';
  /** 'all' = whole widget; 'adm' = score tiles (CyQ-CSM-1-ADM); 'ind' = tabbed matrix (CyQ-CSM-2-IND). */
  @Input() part: 'all' | 'adm' | 'ind' = 'all';

  private readonly host = inject(ElementRef<HTMLElement>);
  protected readonly tabs = TABS;
  protected readonly maxTiles = MAX_TILES;
  protected readonly kpiList = kpis();
  protected readonly chain: any[] = D.chain;

  protected readonly cur = signal<Tab>('ATT&CK');

  /* ---- part mode: size the view to the card (no inner vertical scroll), page what does not fit ---- */
  private readonly box = fitBox(this.host, '.view');
  /** Tiles per column: what fits under the column header and its pager. */
  protected readonly perCol = computed(() => {
    const b = this.box();
    return b === null ? MAX_TILES : Math.max(1, Math.floor((b.h - 8 - 16 - 44 - 30 + 6) / 36));
  });
  private readonly colPage = signal<Record<number, number>>({});
  protected readonly gridPage = signal(0);
  protected readonly chainPage = signal(0);
  private readonly gridPageSize = computed(() => {
    const b = this.box();
    if (b === null) return 24;
    const cols = Math.max(1, Math.floor((b.w + 8) / 176));
    const rows = Math.max(1, Math.floor((b.h - 38 + 8) / 38));
    return cols * rows;
  });
  protected readonly gridPages = computed(() => Math.max(1, Math.ceil(this.gridItems().length / this.gridPageSize())));
  protected readonly gridShown = computed(() => {
    if (this.part === 'all') return this.gridItems();
    const n = this.gridPageSize(), p = Math.min(this.gridPage(), this.gridPages() - 1);
    return this.gridItems().slice(p * n, p * n + n);
  });
  private readonly chainPageSize = computed(() => {
    const b = this.box();
    return b === null ? 10 : Math.max(1, Math.floor((b.h - 40 - 38 - 14) / 49));
  });
  protected readonly chainPages = computed(() => Math.max(1, Math.ceil(this.chain.length / this.chainPageSize())));
  protected readonly chainShown = computed(() => {
    if (this.part === 'all') return this.chain;
    const n = this.chainPageSize(), p = Math.min(this.chainPage(), this.chainPages() - 1);
    return this.chain.slice(p * n, p * n + n);
  });
  protected colPages(g: ColVm): number { return Math.max(1, Math.ceil(g.items.length / this.perCol())); }
  protected colPageOf(ci: number, g: ColVm): number { return Math.min(this.colPage()[ci] ?? 0, this.colPages(g) - 1); }
  protected colGo(ci: number, d: number, g: ColVm): void { this.colPage.update(m => ({ ...m, [ci]: Math.max(0, Math.min(this.colPages(g) - 1, this.colPageOf(ci, g) + d)) })); }
  protected readonly colExpanded = signal<Record<number, boolean>>({});
  protected readonly modal = signal<Modal | null>(null);
  /** Bumped by Reload Matrix to replay entrance motion (iframe reload equivalent). */
  protected readonly gen = signal(0);
  protected readonly rawUrl = computed(() => `${LEGACY_URL}?tab=${encodeURIComponent((this.defaultTab || 'ATT&CK').trim())}`);

  protected readonly viewKind = computed<'cols' | 'grid' | 'chain'>(() => {
    const c = this.cur();
    if (c === 'Detection Chain') return 'chain';
    if (c === 'ATT&CK' || c === 'D3FEND' || c === 'SIEM vs EDR') return 'cols';
    return 'grid';
  });

  protected readonly cols = computed<ColVm[]>(() => {
    const c = this.cur();
    if (c === 'ATT&CK') {
      return TA_ORDER.map(ta => {
        const items = Object.entries<any>(D.attack).filter(([, r]) => (r.tactics && r.tactics.includes(ta)) || r.tactic == ta);
        const tot = TA_TOTAL[ta] || items.length;
        return { h: TA[ta] || ta, sub: items.length + ' / ' + tot, items: items.sort((a, b) => b[1].n - a[1].n).map(([id, r]) => tile(id, r, true, 'ATT&CK')) };
      }).filter(col => col.items.length);
    }
    if (c === 'D3FEND') {
      const byT: Record<string, any[]> = {};
      D3_ORDER.forEach(t => byT[t] = []);
      (D.d3fend_catalog as any[]).forEach(x => { (byT[x.tactic] = byT[x.tactic] || []).push(x); });
      return D3_ORDER.map(t => {
        const items = (byT[t] || []).map(x => { const r = D.d3fend[x.id]; return tile(x.id, r || { name: x.name }, !!r, 'D3FEND'); });
        return { h: t, sub: (byT[t] || []).filter(x => D.d3fend[x.id]).length + ' / ' + (byT[t] || []).length, items };
      });
    }
    if (c === 'SIEM vs EDR') {
      const groups: Array<[string, Band, (e: any) => boolean]> = [
        ['Both pipelines', 'both', e => e.siem && e.edr],
        ['SIEM only', 'siem', e => e.siem && !e.edr],
        ['EDR / XDR only', 'edr', e => e.edr && !e.siem],
        ['Neither (gap)', 'crit', e => !e.siem && !e.edr],
      ];
      return groups.map(([h, b, pred]) => {
        const items = Object.entries<any>(D.datacomponent).filter(([, e]) => pred(e))
          .map(([d, e]) => ({ id: d, name: e.name || d, score: null, band: b, openTab: 'Data Components' as Tab }));
        return { h, sub: items.length + ' components', items };
      });
    }
    return [];
  });

  protected readonly gridItems = computed<TileVm[]>(() => {
    const c = this.cur();
    if (c === 'Mitigations') return gridTiles(D.mitigation, c);
    if (c === 'Data Components') return gridTiles(D.datacomponent, c);
    if (c === 'Artifacts (DAO)') return gridTiles(D.artifact, c);
    return [];
  });

  protected readonly note = computed(() => {
    switch (this.cur()) {
      case 'ATT&CK': return 'ATT&CK Matrix — techniques by tactic. Each header shows covered / total enterprise techniques in that tactic (MITRE ATT&CK v19.2). <b>' + Object.keys(D.attack).length + ' of 222</b> enterprise techniques covered overall; a technique appears under every tactic it belongs to.';
      case 'D3FEND': return 'Full D3FEND catalogue of <b>' + D.d3fend_catalog.length + '</b> techniques across 7 tactics. Coloured = covered; grey = not covered.';
      case 'Mitigations': return '<b>' + Object.keys(D.mitigation).length + ' of 44</b> MITRE ATT&CK mitigations covered.';
      case 'Data Components': return '<b>' + Object.keys(D.datacomponent).length + ' of 120</b> MITRE Data Components covered (v18 detection telemetry unit — replaces deprecated Data Sources).';
      case 'Artifacts (DAO)': return '<b>' + Object.keys(D.artifact).length + '</b> D3FEND Digital Artifact Ontology (DAO) objects touched by covered defences (~922 total).';
      case 'Detection Chain': return 'The <b>full v18 detection chain</b>: ATT&CK Technique → Detection Strategy → Analytic → Data Component → concrete Log Source / channel. <b>' + D.chain.length + '</b> verified chains from the MITRE official navigation.';
      default: return '';
    }
  });

  private readonly overflowIdx = computed(() => this.cols().map((g, i) => g.items.length > MAX_TILES ? i : -1).filter(i => i >= 0));
  protected readonly anyCollapsed = computed(() => this.overflowIdx().some(i => !this.colExpanded()[i]));
  protected readonly showGlobalToggle = computed(() => this.viewKind() === 'cols' && this.overflowIdx().length > 0);

  ngOnInit(): void { this.cur.set(findTab(this.defaultTab)); }

  protected bandOf(score: number): Band { return band(score, true); }
  protected visible(g: ColVm, idx: number): TileVm[] {
    if (this.part !== 'all') { const n = this.perCol(), p = this.colPageOf(idx, g); return g.items.slice(p * n, p * n + n); }
    return g.items.length > MAX_TILES && !this.colExpanded()[idx] ? g.items.slice(0, MAX_TILES) : g.items;
  }

  protected sel(t: Tab): void { this.cur.set(t); this.colExpanded.set({}); this.colPage.set({}); this.gridPage.set(0); this.chainPage.set(0); }
  protected toggleCol(idx: number): void { this.colExpanded.update(m => ({ ...m, [idx]: !m[idx] })); }
  protected toggleAllCols(): void {
    const expand = this.anyCollapsed();
    const next: Record<number, boolean> = {};
    for (const i of this.overflowIdx()) next[i] = expand;
    this.colExpanded.set(next);
  }

  /** Reload Matrix: the legacy iframe reload returned the page to its default tab, collapsed, no dialog. */
  protected reload(): void {
    this.modal.set(null);
    this.colExpanded.set({});
    this.cur.set(findTab(this.defaultTab));
    this.gen.update(g => g + 1);
  }

  protected openM(tab: Tab, id: string): void {
    const map: Partial<Record<Tab, any>> = { 'ATT&CK': D.attack, 'D3FEND': D.d3fend, 'Mitigations': D.mitigation, 'Data Components': D.datacomponent, 'Artifacts (DAO)': D.artifact };
    const r = (map[tab] || {})[id];
    if (!r) {
      this.modal.set({ id, tab, gap: true });
    } else {
      const rows: TechRow[] = Object.entries<any>(r.by_tech || {}).sort((a, b) => b[1].n - a[1].n).map(([t, c]) => {
        const rrCnt = c.risk_removed ?? c.green ?? c.yes ?? 0;
        const paCnt = c.partial ?? c.orange ?? 0;
        const unCnt = c.unmitigated ?? c.red ?? Math.max(0, c.n - rrCnt - paCnt);
        const rr = c.n ? Math.round((rrCnt / c.n) * 100) : 0;
        const pa = c.n ? Math.round((paCnt / c.n) * 100) : 0;
        const un = c.n ? Math.max(0, 100 - rr - pa) : 0;
        const badge: Band = rr >= 85 ? 'good' : (rr >= 50 ? 'ser' : 'crit');
        return { t, n: c.n, yes: c.yes, rr, pa, un, rrCnt, paCnt, unCnt, badge };
      });
      let pipe: Modal['pipe'];
      if (tab == 'Data Components' || this.cur() == 'SIEM vs EDR') {
        if (r.siem && r.edr) pipe = { cls: 'both', text: 'Pipeline: SIEM + EDR/XDR' };
        else if (r.siem) pipe = { cls: 'siem', text: 'Pipeline: SIEM Ingestion Only' };
        else if (r.edr) pipe = { cls: 'edr', text: 'Pipeline: EDR Ingestion Only' };
        else pipe = { cls: 'none', text: 'Pipeline: Ingestion Gap' };
      }
      this.modal.set({ id, tab, gap: false, name: r.name, score: r.score, n: r.n, band: band(r.score, true), pipe, rows });
    }
    setTimeout(() => (this.host.nativeElement.querySelector('.m-close') as HTMLElement | null)?.focus());
  }

  protected closeM(): void { this.modal.set(null); }
}
