import { ChangeDetectionStrategy, Component, ElementRef, Input, computed, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import * as XLSX from 'xlsx';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { OpenGapsLinks } from '../../../widgets/links/open-gaps.links';
import { D_CSS, DGlyphComponent, DTreeComponent, DomainNode, OPEN_GAPS_PAYLOAD, QUAD, QUAD_ORDER, QuadKey, clip, fitSpace, moneyFull } from './d-shared';

interface VendorRemediation { vendor: string; recommends: string; gui?: string; cli?: string; summary?: string }
interface OpenGapControl {
  id: string; domain: string; tech: string; techLabel: string; opVoice: string; workSubCategory: string;
  manDays: number; opex: number; capex: number; quadrant: QuadKey; severity: string;
  actionGuidance?: string; vendors?: VendorRemediation[]; riskCut?: number; shareOpen?: number; scoreLost?: number | null;
}

const PAGE_SIZE = 25;

/** Legacy cleanOpVoice. */
function cleanOpVoice(text: string): string {
  if (!text) return '';
  return text.replace(/^\s*Not\s+in\s+place\s*[—–−\-\—\–\:\.]+\s*/i, '').trim();
}
function roundDays(days: number): number { return Math.round((Number(days) || 0) * 10) / 10; }

/** "Open gaps" (legacy open-gaps-widget, Executive v60). Same data, filters, detail and exports. */
@Component({
  selector: 'cq-d-open-gaps',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, CyqIconComponent, CountUpDirective, DGlyphComponent, DTreeComponent],
  template: `
    <div class="og">
      <!-- ORGANISATION: 5 boxes -->
      @if (part === 'all') {
      <section class="org" aria-label="Organisation summary">
        <div class="org-title"><span class="live"><i></i></span><span class="eyebrow">Organisation</span></div>
        <div class="kpis">
          <div class="kpi well rise cq-anim-host" style="--i:0">
            <div class="k-head"><span class="eyebrow">Total open gaps</span><cq-icon name="alert" [size]="16" class="k-ico" /></div>
            <div class="cq-metric" [cqCountUp]="org.total"></div>
          </div>
          <div class="kpi well prio rise" style="--i:1">
            <div class="k-head"><span class="eyebrow">Priority</span></div>
            <div class="prio-grid">
              @for (q of quadOrder; track q) {
                <div class="p-cell cq-anim-host" [title]="QUAD[q].name + ': ' + QUAD[q].sub">
                  <span class="p-lbl"><cq-icon [name]="QUAD[q].icon" [size]="12" [style.color]="QUAD[q].color" />{{ QUAD[q].name }}</span>
                  <span class="p-val num" [style.color]="QUAD[q].color" [cqCountUp]="org.quad[q]"></span>
                </div>
              }
            </div>
          </div>
          <div class="kpi well rise cq-anim-host k-effort" style="--i:2">
            <div class="k-head"><span class="eyebrow">Total effort</span><cq-icon name="clock" [size]="16" class="k-ico" /></div>
            <div class="k-val"><span class="cq-metric" [cqCountUp]="org.manDays" [decimals]="org.manDays % 1 ? 1 : 0"></span><span class="unit">man-days</span></div>
          </div>
          <div class="kpi well rise cq-anim-host" style="--i:3">
            <div class="k-head"><span class="eyebrow">Total opex</span><cq-icon name="coins" [size]="16" class="k-ico" /></div>
            <div class="cq-metric money">{{ money(org.opex) }}</div>
          </div>
          <div class="kpi well rise cq-anim-host" style="--i:4">
            <div class="k-head"><span class="eyebrow">Total capex</span><cq-icon name="database" [size]="16" class="k-ico" /></div>
            <div class="cq-metric money">{{ money(org.capex) }}</div>
          </div>
        </div>
      </section>
      }

      <!-- WORKSPACE -->
      <div class="ws" [class.solo]="part !== 'all'">
        @if (part === 'all' || part === 'dt') {
        <aside class="tree well" [class.solo]="part === 'dt'">
          <cq-d-tree [showTitle]="part === 'all'" [compact]="part === 'dt'" [nodes]="nodes" [expanded]="expanded()" [selDomain]="selDomain()" [selTech]="selTech()"
                     [domainCounts]="domainCounts" [techCounts]="techCounts"
                     (domain)="selectDomain($event)" (tech)="selectTech($event.d, $event.t)" (toggle)="toggleExpanded($event)" />
        </aside>
        }

        @if (part === 'all' || part === 'inv') {
        <main class="main">
          <div class="scope-row">
            <div class="scope">
              <span class="cq-muted">Scope:</span> <strong>{{ scopeLabel() }}</strong>
              @if (quad(); as q) {
                <button type="button" class="q-tag" [style.color]="QUAD[q].color" [style.background]="QUAD[q].soft" (click)="setQuad(null)" title="Click to clear quadrant filter">
                  {{ QUAD[q].name }} <cq-icon name="close" [size]="11" />
                </button>
              }
            </div>
            <span class="cq-chip num">{{ rows().length }} Gaps</span>
          </div>

          <div class="quads" [class.compact]="part !== 'all'" role="group" aria-label="Filter by priority quadrant">
            @for (q of quadOrder; track q; let i = $index) {
              <button type="button" class="quad cq-anim-host rise" [style.--i]="i" [style.--qc]="QUAD[q].color" [style.--qs]="QUAD[q].soft"
                      [class.on]="quad() === q" [attr.aria-pressed]="quad() === q" (click)="toggleQuad(q)"
                      [title]="(quad() === q ? 'Click to unselect ' : 'Click to filter by ') + QUAD[q].name + ' (' + QUAD[q].sub + ')'">
                <span class="qt"><span class="q-dot" [style.background]="QUAD[q].color"></span>{{ QUAD[q].name }}<cq-icon [name]="QUAD[q].icon" [size]="14" class="qi" /></span>
                <span class="qv"><b class="num">{{ scopeQuad()[q].count }}</b> gaps@if (part !== 'all') { · <span class="num">{{ scopeQuad()[q].effort }}</span> md }</span>
                <span class="qs">{{ QUAD[q].sub }} · <span class="num">{{ scopeQuad()[q].effort }}</span> md</span>
              </button>
            }
          </div>

          <!-- INVENTORY -->
          <section class="inv well">
            <div class="toolbar">
              @if (part === 'all') { <span class="eyebrow">Open gaps inventory</span> }
              <div class="tools">
                <label class="search">
                  <cq-icon name="search" [size]="14" />
                  <input type="text" placeholder="Search" aria-label="Search gaps" [value]="search()" (input)="setSearch($any($event.target).value)" />
                  @if (search()) { <button type="button" class="x" (click)="setSearch('')" aria-label="Clear search"><cq-icon name="close" [size]="12" /></button> }
                </label>
                <button type="button" class="cq-btn ico-btn cq-anim-host" [class.ok]="tableCopied()" (click)="copyTable()" [title]="tableCopied() ? 'Copied table to clipboard!' : 'Copy table data'" aria-label="Copy table data">
                  @if (tableCopied()) { <cq-icon name="check" [size]="15" /> } @else { <cq-d-glyph name="copy" /> }
                </button>
                <button type="button" class="cq-btn ico-btn cq-anim-host" (click)="downloadExcel()" title="Download table data (Excel)" aria-label="Download table data as Excel">
                  <cq-d-glyph name="download" />
                </button>
              </div>
            </div>

            @if (part === 'all') {
            <div class="thead" aria-hidden="true">
              <span>S.No</span><span>Gaps</span><span>Work sub category</span><span class="r">Effort</span><span>Risk cut / score loss</span><span class="r">Opex</span><span class="r">Capex</span><span></span>
            </div>

            <div class="tbody" role="list">
              @for (row of pageRows(); track row.id; let i = $index) {
                @let open = activeId() === row.id;
                <div class="tr" role="listitem" [class.open]="open">
                  <button type="button" class="tr-main" (click)="toggleDetail(row)" [attr.aria-expanded]="open" title="View remediation guidance">
                    <span class="c-sno num">{{ pageStart() + i + 1 }}</span>
                    <span class="c-gap" [title]="row.opVoice">{{ row.opVoice }}</span>
                    <span class="c-sub"><span class="sub-chip">{{ row.workSubCategory }}</span></span>
                    <span class="c-days r"><b class="num" [style.color]="daysColor(row.manDays)">{{ round(row.manDays) }}</b><small>man-days</small></span>
                    <span class="c-score">
                      <span class="rc num" title="Risk cut / averted">% Risk: {{ row.riskCut !== undefined ? row.riskCut : (row.shareOpen || 0) }}%</span>
                      <span class="sl num" title="Audit score lost without this control">Lost: {{ row.scoreLost !== undefined && row.scoreLost !== null ? row.scoreLost : '-' }}</span>
                    </span>
                    <span class="c-opex r num" [class.zero]="row.opex === 0"><small class="m-lbl">Opex</small>{{ money(row.opex) }}</span>
                    <span class="c-capex r num" [class.zero]="row.capex === 0"><small class="m-lbl">Capex</small>{{ money(row.capex) }}</span>
                    <span class="c-arrow"><cq-icon name="chevron-down" [size]="16" /></span>
                  </button>

                  @if (open) {
                    <ng-container *ngTemplateOutlet="detailTpl; context: { $implicit: row }" />
                  }
                </div>
              } @empty {
                <div class="empty">
                  <cq-icon name="search" [size]="28" />
                  <span>No open gaps match the current filters.</span>
                  @if (quad()) { <button type="button" class="cq-btn" (click)="setQuad(null)">Clear quadrant filter</button> }
                </div>
              }
            </div>
            } @else {
            <!-- Compact rows sized to the card; the full row and the remediation guidance open in a dialog. -->
            <div class="chead" aria-hidden="true"><span>#</span><span>Gap</span><span class="r">Effort</span><span class="r m">Opex</span><span class="r m">Capex</span><span></span></div>
            <div class="clist" role="list">
              @for (row of pageRows(); track row.id; let i = $index) {
                <button type="button" class="crow" role="listitem" (click)="openDetail(row)" [title]="row.opVoice">
                  <span class="cn num">{{ pageStart() + i + 1 }}</span>
                  <span class="cg">{{ row.opVoice }}</span>
                  <span class="r num"><b [style.color]="daysColor(row.manDays)">{{ round(row.manDays) }}</b> md</span>
                  <span class="r m num" [class.zero]="row.opex === 0">{{ money(row.opex) }}</span>
                  <span class="r m num" [class.zero]="row.capex === 0">{{ money(row.capex) }}</span>
                  <cq-icon name="chevron-right" [size]="14" class="ca" />
                </button>
              } @empty {
                <div class="empty sm">
                  <span>No open gaps match the current filters.</span>
                  @if (quad()) { <button type="button" class="cq-btn" (click)="setQuad(null)">Clear quadrant filter</button> }
                </div>
              }
            </div>
            }

            @if (rows().length > 0) {
              <div class="pager">
                <span class="cq-muted">Showing <b class="num">{{ pageStart() + 1 }}</b>–<b class="num">{{ pageEnd() }}</b> of <b class="num">{{ rows().length }}</b></span>
                @if (totalPages() > 1) {
                  <div class="pg">
                    <button type="button" class="cq-btn ico-btn" [disabled]="page() === 1" (click)="goTo(page() - 1)" aria-label="Previous page"><cq-icon name="chevron-right" [size]="13" class="flip" /></button>
                    @for (p of pageNums(); track p) {
                      <button type="button" class="pnum num" [class.on]="p === page()" (click)="goTo(p)" [attr.aria-current]="p === page() ? 'page' : null">{{ p }}</button>
                    }
                    <button type="button" class="cq-btn ico-btn" [disabled]="page() === totalPages()" (click)="goTo(page() + 1)" aria-label="Next page"><cq-icon name="chevron-right" [size]="13" /></button>
                  </div>
                }
              </div>
            }
          </section>
        </main>
        }
      </div>
    </div>

    @if (part !== 'all') {
      <dialog #dlg class="dlg" aria-label="Open gap detail" (close)="activeId.set(null)" (click)="$event.target === dlg && dlg.close()">
        @if (activeRow(); as row) {
          <dl class="facts">
            <div><dt>Effort</dt><dd class="num" [style.color]="daysColor(row.manDays)">{{ round(row.manDays) }} man-days</dd></div>
            <div><dt>Risk cut</dt><dd class="num g">{{ row.riskCut !== undefined ? row.riskCut : (row.shareOpen || 0) }}%</dd></div>
            <div><dt>Score lost</dt><dd class="num r">{{ row.scoreLost !== undefined && row.scoreLost !== null ? row.scoreLost : '-' }}</dd></div>
            <div><dt>Opex</dt><dd class="num">{{ money(row.opex) }}</dd></div>
            <div><dt>Capex</dt><dd class="num">{{ money(row.capex) }}</dd></div>
          </dl>
          <ng-container *ngTemplateOutlet="detailTpl; context: { $implicit: row }" />
        }
      </dialog>
    }

    <ng-template #detailTpl let-row>
    <div class="detail fade-in">
      <div class="dt-head">
        <span class="crumb">{{ row.domain }} <cq-icon name="chevron-right" [size]="11" /> {{ row.techLabel }}</span>
        <span class="cq-spacer"></span>
        <button type="button" class="cq-btn ico-btn cq-anim-host" [class.ok]="copied()" (click)="copyDetail(row)" [title]="copied() ? 'Copied remediation details!' : 'Copy remediation details'" aria-label="Copy remediation details">
          @if (copied()) { <cq-icon name="check" [size]="15" /> } @else { <cq-d-glyph name="copy" /> }
        </button>
        <button type="button" class="cq-btn ico-btn" (click)="closeDetail()" aria-label="Close detail"><cq-icon name="close" [size]="13" /></button>
      </div>

      <div class="dt-sec">
        <div class="dt-lbl"><span class="eyebrow">Gap</span>@if (row.workSubCategory) { <span class="sub-chip">{{ row.workSubCategory }}</span> }</div>
        <p class="gap-box">{{ row.opVoice }}</p>
      </div>

      @if (row.vendors && row.vendors.length > 0) {
        <div class="dt-sec">
          <div class="dt-lbl"><span class="eyebrow">Vendor remediation &amp; configuration</span><span class="cq-chip">{{ row.vendors.length }} Vendor{{ row.vendors.length > 1 ? 's' : '' }} Available</span></div>
          <div class="vtabs seg-scroll" role="tablist">
            @for (v of row.vendors; track $index; let vi = $index) {
              <button type="button" role="tab" class="vtab" [class.on]="vendorIdx() === vi" [attr.aria-selected]="vendorIdx() === vi" (click)="vendorIdx.set(vi)">
                {{ v.vendor }} @if (v.recommends === 'Yes') { <span class="rec">Recommended</span> }
              </button>
            }
          </div>
          @if (row.vendors[vendorIdx()]; as curV) {
            <div class="vcard">
              @if (curV.summary && curV.summary !== 'NA') {
                <div><span class="eyebrow">Vendor recommendation</span><p class="vsum">{{ curV.summary }}</p></div>
              }
              @if (curV.gui && curV.gui !== 'NA') {
                <div class="code-block">
                  <div class="cb-head"><span class="cb-title"><cq-icon name="monitor" [size]="13" /> GUI navigation path</span>
                    <button type="button" class="cb-copy" (click)="copyText(curV.gui, 'gui')" [title]="copiedKey() === 'gui' ? 'Copied GUI path!' : 'Copy GUI path'" aria-label="Copy GUI path">
                      @if (copiedKey() === 'gui') { <cq-icon name="check" [size]="13" /> } @else { <cq-d-glyph name="copy" [size]="13" /> }
                    </button>
                  </div>
                  <div class="gui">{{ curV.gui }}</div>
                </div>
              }
              @if (curV.cli && curV.cli !== 'NA') {
                <div class="code-block">
                  <div class="cb-head"><span class="cb-title"><cq-d-glyph name="terminal" [size]="13" /> CLI configuration command</span>
                    <button type="button" class="cb-copy" (click)="copyText(curV.cli, 'cli')" [title]="copiedKey() === 'cli' ? 'Copied CLI command!' : 'Copy CLI command'" aria-label="Copy CLI command">
                      @if (copiedKey() === 'cli') { <cq-icon name="check" [size]="13" /> } @else { <cq-d-glyph name="copy" [size]="13" /> }
                    </button>
                  </div>
                  <pre class="cli"><code>{{ curV.cli }}</code></pre>
                </div>
              }
            </div>
          }
        </div>
      }

      @if (row.actionGuidance && (!row.vendors || row.vendors.length === 0)) {
        <div class="dt-sec"><span class="eyebrow">Engineer remediation action</span><p class="gap-box">{{ row.actionGuidance }}</p></div>
      }
    </div>
    </ng-template>
  `,
  styles: [D_CSS + `
    .og { display: flex; flex-direction: column; gap: var(--cq-s5); }
    .org-title { display: flex; align-items: center; gap: 8px; margin-bottom: var(--cq-s3); }
    .live { position: relative; width: 8px; height: 8px; }
    .live::before, .live i { content: ""; position: absolute; inset: 0; border-radius: 50%; background: var(--cq-accent-2); }
    .live i { animation: cq-ping 2.4s var(--cq-ease) infinite; }
    .kpis { display: grid; grid-template-columns: 1fr 1fr; gap: var(--cq-s3); }
    .kpi { padding: var(--cq-s4); display: flex; flex-direction: column; justify-content: space-between; gap: var(--cq-s3); min-height: 96px; min-width: 0;
      transition: border-color var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease); }
    .kpi:hover { border-color: var(--cq-border-strong); transform: translateY(-2px); }
    .kpi.prio { grid-column: 1 / -1; order: 3; }
    .kpi.k-effort { order: 2; }
    .kpi:nth-child(4), .kpi:nth-child(5) { order: 4; }
    .k-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .k-ico { color: var(--cq-text-3); }
    .k-val { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
    .unit { font: var(--cq-text-small); color: var(--cq-text-3); }
    .money { font-size: clamp(22px, 2.2vw, 30px); }
    .prio-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .p-cell { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 8px; border-radius: var(--cq-r-chip); background: var(--cq-surface-2); min-width: 0; }
    .p-lbl { display: inline-flex; align-items: center; gap: 5px; font: var(--cq-text-small); min-width: 0; color: var(--cq-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .p-val { font: var(--cq-text-metric-sm); font-size: 18px; flex: none; }
    @container w2 (min-width: 620px) { .kpis { grid-template-columns: repeat(3, 1fr); } .kpi.prio { grid-column: span 2; } .kpi.prio, .kpi.k-effort, .kpi:nth-child(4), .kpi:nth-child(5) { order: 0; } }
    @container w2 (min-width: 1000px) { .kpis { grid-template-columns: 1fr 2.1fr 1fr 1fr 1fr; } .kpi.prio { grid-column: auto; } }

    .ws { display: grid; grid-template-columns: 1fr; gap: var(--cq-s4); align-items: start; }
    .tree { padding: var(--cq-s3); max-height: 300px; display: flex; flex-direction: column; }
    @container w2 (min-width: 860px) {
      .ws { grid-template-columns: 250px minmax(0, 1fr); }
      .tree { max-height: 760px; position: sticky; top: 0; }
    }
    .main { display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; }
    /* single sheet row (part mode): one column, the tree takes the card's height */
    .ws.solo { grid-template-columns: minmax(0, 1fr); }
    .tree.solo { max-height: none; position: static; padding: 0; background: none; border: 0; }
    .scope-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .scope { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font: var(--cq-text-body); }
    .scope strong { color: var(--cq-accent); font-weight: 700; }
    .q-tag { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 9px; border-radius: var(--cq-r-pill); border: 0; font: var(--cq-text-small); font-weight: 700; cursor: pointer; }

    .quads { display: grid; grid-template-columns: 1fr 1fr; gap: var(--cq-s2); }
    @container w2 (min-width: 700px) { .quads { grid-template-columns: repeat(4, 1fr); } }
    .quad {
      position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 12px 14px; text-align: left; cursor: pointer;
      border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text); overflow: hidden;
      transition: border-color var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease-spring);
    }
    .quad::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--qc); opacity: .6; transition: opacity var(--cq-d-base) var(--cq-ease); }
    .quad:hover { border-color: var(--cq-border-strong); transform: translateY(-1px); }
    .quad.on { background: var(--qs); border-color: color-mix(in srgb, var(--qc) 55%, transparent); box-shadow: 0 0 0 1px color-mix(in srgb, var(--qc) 35%, transparent) inset; }
    .quad.on::before { opacity: 1; }
    .qt { display: flex; align-items: center; gap: 6px; width: 100%; font: var(--cq-text-title); font-size: 13px; }
    .qi { margin-left: auto; color: var(--qc); }
    .qv { font: var(--cq-text-small); color: var(--cq-text-3); }
    .qv b { font: var(--cq-text-metric-sm); color: var(--qc); margin-right: 3px; }
    .qs { font: var(--cq-text-data); color: var(--cq-text-3); }

    .inv { padding: var(--cq-s2); display: flex; flex-direction: column; min-width: 0; }
    .toolbar { display: flex; align-items: center; justify-content: space-between; gap: var(--cq-s2); flex-wrap: wrap; padding: 2px 2px var(--cq-s3); }
    .tools { display: flex; align-items: center; gap: 6px; flex: 1; justify-content: flex-end; min-width: 220px; }
    .tools .search { flex: 1; max-width: 280px; }

    /* rows: stacked cards by default, table from 820px */
    .thead { display: none; }
    .tbody { display: flex; flex-direction: column; gap: 6px; }
    .tr { border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface); transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .tr:hover { border-color: var(--cq-border-strong); }
    .tr.open { border-color: color-mix(in srgb, var(--cq-accent) 45%, transparent); background: var(--cq-surface-solid); }
    .tr-main {
      width: 100%; border: 0; background: transparent; color: inherit; text-align: left; cursor: pointer; padding: 10px 12px; border-radius: var(--cq-r-inner);
      display: grid; grid-template-columns: 30px minmax(0, 1fr) minmax(0, 1fr) 22px; grid-template-areas: "sno gap gap arrow" "sno sub sub sub" "sno days days days" "sno score score score" "sno opex capex capex";
      gap: 6px 10px; align-items: center;
    }
    .c-sno { grid-area: sno; align-self: start; font: var(--cq-text-data); color: var(--cq-text-3); padding-top: 2px; }
    .c-gap { grid-area: gap; font: var(--cq-text-body); color: var(--cq-text); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .c-sub { grid-area: sub; min-width: 0; }
    .c-days { grid-area: days; display: inline-flex; align-items: baseline; gap: 4px; }
    .c-days b { font: var(--cq-text-title); font-size: 15px; }
    .c-days small, .m-lbl { font: var(--cq-text-data); color: var(--cq-text-3); }
    .m-lbl { margin-right: 6px; }
    .c-score { grid-area: score; display: flex; flex-wrap: wrap; gap: 4px; }
    .c-opex { grid-area: opex; } .c-capex { grid-area: capex; }
    .c-opex, .c-capex { font: var(--cq-text-data); font-size: 12px; color: var(--cq-text); }
    .zero { color: var(--cq-text-3); }
    .c-arrow { grid-area: arrow; color: var(--cq-text-3); display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; transition: transform var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease); }
    .tr-main:hover .c-arrow { background: var(--cq-surface-3); color: var(--cq-text); }
    .tr.open .c-arrow { transform: rotate(180deg); color: var(--cq-accent); background: var(--cq-accent-soft); }
    .sub-chip { display: inline-block; max-width: 100%; padding: 2px 8px; border-radius: var(--cq-r-chip); background: var(--cq-accent-soft); color: var(--cq-accent); font: var(--cq-text-data); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .rc, .sl { display: inline-block; padding: 2px 7px; border-radius: var(--cq-r-pill); font: var(--cq-text-data); font-weight: 600; white-space: nowrap; }
    .rc { background: var(--cq-good-soft); color: var(--cq-good); }
    .sl { background: var(--cq-critical-soft); color: var(--cq-critical); }
    @container w2 (min-width: 820px) {
      .thead, .tr-main { grid-template-columns: 40px minmax(0, 2.4fr) minmax(0, 1.3fr) 70px minmax(0, 1fr) 88px 88px 30px; grid-template-areas: none; }
      .thead { display: grid; gap: 10px; padding: 0 12px 8px; border-bottom: 1px solid var(--cq-border); margin-bottom: 6px; font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
      .tr-main > * { grid-area: auto; }
      .tbody { gap: 2px; }
      .tr { border-color: transparent; background: transparent; }
      .tr:hover { background: var(--cq-surface-2); border-color: transparent; }
      .tr.open { border-color: color-mix(in srgb, var(--cq-accent) 45%, transparent); }
      .c-sno { align-self: center; padding: 0; }
      .c-days { flex-direction: column; align-items: flex-end; gap: 0; }
      .c-score { flex-direction: column; align-items: flex-start; }
      .m-lbl { display: none; }
      .r { text-align: right; justify-self: end; }
      .inv { padding: var(--cq-s3); }
      .detail { margin: 0 12px 12px; padding: var(--cq-s4); }
    }

    .detail { margin: 0 6px 8px; padding: var(--cq-s3); border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); display: flex; flex-direction: column; gap: var(--cq-s4); }
    .dt-head { display: flex; align-items: center; gap: 6px; }
    .dt-head .cq-spacer { flex: 1; }
    .crumb { display: inline-flex; align-items: center; gap: 4px; font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-accent-2); flex-wrap: wrap; }
    .dt-sec { display: flex; flex-direction: column; gap: 8px; }
    .dt-lbl { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .gap-box { margin: 0; padding: 12px 14px; border-radius: var(--cq-r-inner); background: var(--cq-surface); border: 1px solid var(--cq-border); color: var(--cq-text); line-height: 1.6; }
    .vtabs { display: flex; gap: 6px; padding-bottom: 2px; }
    .vtab { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface); color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 600; cursor: pointer; transition: all var(--cq-d-fast) var(--cq-ease); }
    .vtab:hover { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .vtab.on { background: var(--cq-accent-soft); color: var(--cq-accent); border-color: color-mix(in srgb, var(--cq-accent) 40%, transparent); }
    .rec { padding: 1px 6px; border-radius: var(--cq-r-pill); background: var(--cq-good-soft); color: var(--cq-good); font: var(--cq-text-data); font-weight: 700; }
    .vcard { display: flex; flex-direction: column; gap: var(--cq-s3); padding: var(--cq-s3); border-radius: var(--cq-r-inner); background: var(--cq-surface); border: 1px solid var(--cq-border); }
    .vsum { margin: 4px 0 0; color: var(--cq-text-2); line-height: 1.6; }
    .code-block { border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); overflow: hidden; }
    .cb-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 8px 6px 12px; background: var(--cq-surface-2); border-bottom: 1px solid var(--cq-border); }
    .cb-title { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-2); }
    .cb-copy { width: 26px; height: 26px; border-radius: var(--cq-r-chip); border: 0; background: transparent; color: var(--cq-text-3); cursor: pointer; display: grid; place-items: center; }
    .cb-copy:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .gui { padding: 10px 12px; font: var(--cq-text-small); color: var(--cq-text); line-height: 1.55; }
    .cli { margin: 0; padding: 10px 12px; font: var(--cq-text-data); font-size: 12px; line-height: 1.6; color: var(--cq-text); background: var(--cq-surface-2); white-space: pre-wrap; word-break: break-word; }

    .empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: var(--cq-s8) var(--cq-s4); color: var(--cq-text-3); text-align: center; }
    .pager { display: flex; align-items: center; justify-content: space-between; gap: var(--cq-s2); flex-wrap: wrap; padding: var(--cq-s3) 2px 0; margin-top: var(--cq-s2); border-top: 1px solid var(--cq-border); font: var(--cq-text-small); }
    .pager b { color: var(--cq-text); }
    .pg { display: flex; align-items: center; gap: 4px; }
    .pg .cq-btn[disabled] { opacity: .4; cursor: default; }
    .flip { transform: rotate(180deg); }
    .pnum { min-width: 32px; height: 32px; padding: 0 6px; border-radius: var(--cq-r-inner); border: 1px solid transparent; background: transparent; color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 600; cursor: pointer; }
    .pnum:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .pnum.on { background: var(--cq-accent); color: var(--cq-text-inverse); }

    /* ---- part mode (single sheet row on the builder): compact quads, compact rows, dialog ---- */
    .quads.compact { gap: 6px; }
    .quads.compact .quad { padding: 6px 10px; gap: 2px; }
    .quads.compact .qs { display: none; }
    .quads.compact .qv b { font: var(--cq-text-title); font-size: 16px; }
    @container w2 (min-width: 520px) { .quads.compact { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
    .chead, .crow { display: grid; grid-template-columns: 26px minmax(0, 1fr) 64px 18px; gap: 8px; align-items: center; }
    .chead .m, .crow .m { display: none; }
    @container w2 (min-width: 560px) { .chead, .crow { grid-template-columns: 30px minmax(0, 1fr) 70px 84px 84px 18px; } .chead .m, .crow .m { display: block; } }
    .chead { padding: 0 10px 6px; border-bottom: 1px solid var(--cq-border); margin-bottom: 4px; font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .clist { display: flex; flex-direction: column; gap: 2px; }
    .crow {
      height: 34px; padding: 0 10px; border: 1px solid transparent; border-radius: var(--cq-r-chip); background: transparent;
      color: var(--cq-text); text-align: left; cursor: pointer; font: var(--cq-text-small);
      transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease);
    }
    .crow:hover { background: var(--cq-surface-2); border-color: var(--cq-border); }
    .crow .cg { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .crow .r { text-align: right; white-space: nowrap; font: var(--cq-text-data); color: var(--cq-text-2); }
    .crow .r b { font-weight: 700; }
    .crow .zero { color: var(--cq-text-3); }
    .crow .ca { color: var(--cq-text-3); }
    .crow .cn { font: var(--cq-text-data); color: var(--cq-text-3); }
    .chead .r { text-align: right; }
    .empty.sm { padding: var(--cq-s4); }
    .inv.solo-pad { padding: var(--cq-s2); }
    .dlg {
      width: min(760px, calc(100vw - 24px)); max-height: 86vh; padding: var(--cq-s4); overflow: auto;
      border: 1px solid var(--cq-border-strong); border-radius: var(--cq-r-card); background: var(--cq-surface-solid); color: var(--cq-text);
      box-shadow: var(--cq-shadow);
    }
    .dlg::backdrop { background: color-mix(in srgb, var(--cq-bg) 70%, transparent); backdrop-filter: blur(4px); }
    .dlg .detail { margin: 0; padding: 0; border: 0; background: none; }
    .facts { margin: 0 0 var(--cq-s3); display: flex; flex-wrap: wrap; gap: 6px 18px; padding: 10px 12px; border: 1px solid var(--cq-border); border-radius: var(--cq-r-chip); background: var(--cq-surface-2); }
    .facts div { display: flex; flex-direction: column; gap: 2px; }
    .facts dt { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .facts dd { margin: 0; font: var(--cq-text-small); font-weight: 700; }
    .facts .g { color: var(--cq-good); } .facts .r { color: var(--cq-critical); }
  `],
})
export class DOpenGapsComponent {
  /** 'all' = the whole widget; 'dt' = domains & technology tree; 'inv' = scope, priority filter and inventory. */
  @Input() part: 'all' | 'dt' | 'inv' = 'all';
  private readonly links = inject(OpenGapsLinks);
  protected readonly QUAD = QUAD;
  protected readonly quadOrder: QuadKey[] = ['qw', 'bb', 'lh', 'bg']; // legacy box order
  protected readonly money = moneyFull;
  protected readonly round = roundDays;

  /* ---------- data (synchronous, same payload as legacy HTTP call) ---------- */
  private readonly allGaps: OpenGapControl[] = (OPEN_GAPS_PAYLOAD?.gaps ?? []).map((g: any) => ({
    ...g, opVoice: cleanOpVoice(g.opVoice || ''), manDays: Math.round((Number(g.manDays) || 0) * 10) / 10,
  }));
  protected readonly nodes: DomainNode[] = OPEN_GAPS_PAYLOAD?.domain_nodes ?? [];
  private readonly summary = OPEN_GAPS_PAYLOAD?.org_summary ?? null;

  /** Legacy org getters: backend org_summary when present, else derived from gaps. */
  protected readonly org = (() => {
    const s = this.summary, g = this.allGaps;
    const cnt = (q: QuadKey) => g.filter(x => x.quadrant === q).length;
    const md = s ? s.total_mandays : g.reduce((a, x) => a + x.manDays, 0);
    return {
      total: s ? s.total_gaps : g.length,
      quad: { qw: s ? s.qw_count : cnt('qw'), bb: s ? s.bb_count : cnt('bb'), lh: s ? s.lh_count : cnt('lh'), bg: s ? s.bg_count : cnt('bg') } as Record<QuadKey, number>,
      manDays: Math.round(md * 10) / 10,
      opex: s ? s.total_opex : g.reduce((a, x) => a + x.opex, 0),
      capex: s ? s.total_capex : g.reduce((a, x) => a + x.capex, 0),
    };
  })();

  /** Legacy countGapsForDomain / countGapsForTech (case-insensitive). */
  protected readonly domainCounts: Record<string, number> = {};
  protected readonly techCounts: Record<string, number> = {};

  /* ---------- state ---------- */
  /* Scope lives in OpenGapsLinks so the tree (CyQ-OG-2-DT) drives the inventory and quadrants. */
  protected readonly selDomain = this.links.domain;
  protected readonly selTech = this.links.tech;
  private readonly selTechLabel = this.links.techLabel;
  protected readonly quad = signal<QuadKey | null>(null);
  protected readonly search = signal('');
  protected readonly activeId = signal<string | null>(null);
  protected readonly vendorIdx = signal(0);
  protected readonly copied = signal(false);
  protected readonly copiedKey = signal('');
  protected readonly tableCopied = signal(false);
  protected readonly page = signal(1);
  protected readonly expanded = signal<ReadonlySet<string>>(new Set(this.nodes.filter(n => n.expanded).map(n => n.name)));

  constructor() {
    for (const d of this.nodes) {
      const dn = d.name.toLowerCase();
      this.domainCounts[d.name] = this.allGaps.filter(g => g.domain.toLowerCase() === dn).length;
      for (const t of d.technologies) {
        const tc = t.code.toLowerCase();
        this.techCounts[d.name + '|' + t.code] = this.allGaps.filter(g => g.domain.toLowerCase() === dn && g.tech.toLowerCase() === tc).length;
      }
    }
  }

  /** Rows per page: 25 in the full widget; in a builder card, as many compact rows as fit (no inner scroll). */
  private readonly space = fitSpace(inject(ElementRef), '.clist');
  protected readonly pageSize = computed(() => {
    if (this.part === 'all') return PAGE_SIZE;
    const sp = this.space();
    return sp === null ? 10 : Math.max(1, Math.floor((sp + 2) / 36));
  });
  private readonly dlg = viewChild<ElementRef<HTMLDialogElement>>('dlg');
  protected readonly activeRow = computed(() => this.allGaps.find(g => g.id === this.activeId()) ?? null);

  /* ---------- derived ---------- */
  protected readonly scopeLabel = computed(() => {
    if (!this.selDomain()) return 'Enterprise';
    if (!this.selTech()) return this.selDomain();
    return `${this.selDomain()} → ${this.selTechLabel() || this.selTech()}`;
  });

  private readonly scoped = computed(() => {
    const d = this.selDomain().toLowerCase(), t = this.selTech().toLowerCase();
    return this.allGaps.filter(g => (!d || g.domain.toLowerCase() === d) && (!t || g.tech.toLowerCase() === t));
  });

  protected readonly scopeQuad = computed(() => {
    const out = {} as Record<QuadKey, { count: number; effort: number }>;
    for (const q of QUAD_ORDER) {
      const list = this.scoped().filter(g => g.quadrant === q);
      out[q] = { count: list.length, effort: Math.round(list.reduce((a, g) => a + g.manDays, 0) * 10) / 10 };
    }
    return out;
  });

  protected readonly rows = computed(() => {
    const q = this.search().trim().toLowerCase();
    const quad = this.quad();
    return this.scoped().filter(g => {
      if (quad && g.quadrant !== quad) return false;
      if (q) {
        return g.id.toLowerCase().includes(q) || g.opVoice.toLowerCase().includes(q) ||
          g.workSubCategory.toLowerCase().includes(q) || g.techLabel.toLowerCase().includes(q);
      }
      return true;
    });
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.rows().length / this.pageSize())));
  protected readonly pageStart = computed(() => (Math.min(this.page(), this.totalPages()) - 1) * this.pageSize());
  protected readonly pageEnd = computed(() => Math.min(this.pageStart() + this.pageSize(), this.rows().length));
  protected readonly pageRows = computed(() => this.rows().slice(this.pageStart(), this.pageEnd()));
  protected readonly pageNums = computed(() => {
    const total = this.totalPages(), cur = Math.min(this.page(), total), max = 5;
    let start = Math.max(1, cur - 2);
    const end = Math.min(total, start + max - 1);
    if (end - start + 1 < max) start = Math.max(1, end - max + 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  /* ---------- interactions (legacy semantics) ---------- */
  protected selectDomain(d: DomainNode): void {
    if (this.selDomain() === d.name && !this.selTech()) {
      this.toggleExpanded(d.name);
    } else {
      this.selDomain.set(d.name); this.selTech.set(''); this.selTechLabel.set('');
      this.setExpanded(d.name, true);
    }
    this.links.picked.set(true);
    this.resetView();
  }
  protected selectTech(d: DomainNode, t: { code: string; label: string }): void {
    this.selDomain.set(d.name); this.selTech.set(t.code); this.selTechLabel.set(t.label);
    this.links.picked.set(true);
    this.resetView();
  }
  protected toggleExpanded(name: string): void { this.setExpanded(name, !this.expanded().has(name)); }
  private setExpanded(name: string, on: boolean): void {
    const s = new Set(this.expanded()); on ? s.add(name) : s.delete(name); this.expanded.set(s);
  }
  protected toggleQuad(q: QuadKey): void { this.setQuad(this.quad() === q ? null : q); }
  protected setQuad(q: QuadKey | null): void { this.quad.set(q); this.resetView(); }
  protected setSearch(v: string): void { this.search.set(v); this.resetView(); }
  protected goTo(p: number): void { if (p >= 1 && p <= this.totalPages()) { this.page.set(p); this.activeId.set(null); } }
  private resetView(): void { this.page.set(1); }

  protected toggleDetail(row: OpenGapControl): void {
    if (this.activeId() === row.id) { this.activeId.set(null); return; }
    this.activeId.set(row.id); this.copied.set(false); this.vendorIdx.set(0); this.copiedKey.set('');
  }

  /** Part mode: show the gap's full row and remediation guidance in a dialog. */
  protected openDetail(row: OpenGapControl): void {
    this.activeId.set(row.id); this.copied.set(false); this.vendorIdx.set(0); this.copiedKey.set('');
    this.dlg()?.nativeElement.showModal();
  }
  protected closeDetail(): void {
    const d = this.dlg()?.nativeElement;
    if (d?.open) d.close(); else this.activeId.set(null);
  }

  protected daysColor(md: number): string {
    const d = roundDays(md);
    return d <= 2 ? 'var(--cq-good)' : d <= 8 ? 'var(--cq-medium)' : 'var(--cq-critical)';
  }

  protected copyText(text: string | undefined, key: string): void {
    if (!text) return;
    clip(text);
    this.copiedKey.set(key);
    setTimeout(() => { if (this.copiedKey() === key) this.copiedKey.set(''); }, 2500);
  }

  private quadTitle(q: string): string { return q === 'qw' ? 'Quick Wins' : q === 'bb' ? 'Big Bets' : q === 'lh' ? 'Low-Hanging' : 'Backlog'; }

  protected copyTable(): void {
    const rows = this.rows();
    if (!rows.length) return;
    const header = ['S.NO', 'DOMAIN', 'TECHNOLOGY', 'PRIORITY FOCUS', 'GAPS', 'WORK SUB CATEGORY', 'EFFORT (MAN-DAYS)', 'OPEX', 'CAPEX'].join('\t');
    const lines = rows.map((r, i) => [i + 1, r.domain, r.techLabel || r.tech, this.quadTitle(r.quadrant), r.opVoice.replace(/[\r\n\t]+/g, ' ').trim(), r.workSubCategory, roundDays(r.manDays), r.opex, r.capex].join('\t'));
    clip([header, ...lines].join('\n'));
    this.tableCopied.set(true);
    setTimeout(() => this.tableCopied.set(false), 2500);
  }

  protected downloadExcel(): void {
    const rows = this.rows();
    if (!rows.length) return;
    const data = rows.map((r, i) => ({
      'S.NO': i + 1, 'DOMAIN': r.domain, 'TECHNOLOGY': r.techLabel || r.tech, 'PRIORITY FOCUS': this.quadTitle(r.quadrant),
      'GAPS': r.opVoice, 'WORK SUB CATEGORY': r.workSubCategory, 'EFFORT (MAN-DAYS)': roundDays(r.manDays), 'OPEX': r.opex, 'CAPEX': r.capex,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = [{ wch: 6 }, { wch: 22 }, { wch: 28 }, { wch: 16 }, { wch: 65 }, { wch: 26 }, { wch: 20 }, { wch: 14 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Open Gaps');
    const scopeName = (this.selDomain() || 'all').toLowerCase().replace(/[\s\W]+/g, '_');
    XLSX.writeFile(wb, `open_gaps_${scopeName}.xlsx`);
  }

  protected copyDetail(row: OpenGapControl): void {
    let txt = `${row.domain} > ${row.techLabel}\n` +
      `Gap: ${row.opVoice}\n` +
      `Work Sub-Category: ${row.workSubCategory}\n` +
      `Effort: ${roundDays(row.manDays)} Man-Days | Opex: ${moneyFull(row.opex)} | Capex: ${moneyFull(row.capex)}\n`;
    if (row.vendors && row.vendors.length > 0) {
      const v = row.vendors[this.vendorIdx()];
      if (v) {
        txt += `Vendor: ${v.vendor}${v.recommends === 'Yes' ? ' (Recommended)' : ''}\n`;
        if (v.summary) txt += `Recommendation: ${v.summary}\n`;
        if (v.gui) txt += `GUI Path: ${v.gui}\n`;
        if (v.cli) txt += `CLI Command: ${v.cli}\n`;
      }
    } else if (row.actionGuidance) {
      txt += `Action Guidance: ${row.actionGuidance}\n`;
    }
    clip(txt);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 3000);
  }
}
