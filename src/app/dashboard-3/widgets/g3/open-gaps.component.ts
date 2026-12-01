import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import * as XLSX from 'xlsx';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { CountUpDirective } from '../../../ui/interaction.directives';
import { InsightComponent, TechGlyphComponent, VizBarRowComponent, VizMeterComponent, VizSegment } from '../../../ui/viz/viz';
import { DomainNode, OPEN_GAPS_PAYLOAD, clip, moneyFull, moneyShort, sevColor } from '../../../dashboard-2/widgets/d/d-shared';
import { G3_CSS, G3_QUAD, G3_TIP, G3Quad, G3Tippable, fmt1, fmtInt } from './g3-shared';

interface VendorRemediation { vendor: string; recommends: string; gui?: string; cli?: string; summary?: string }
interface OpenGapControl {
  id: string; domain: string; tech: string; techLabel: string; opVoice: string; workSubCategory: string;
  manDays: number; opex: number; capex: number; quadrant: G3Quad; severity: string;
  actionGuidance?: string; vendors?: VendorRemediation[]; riskCut?: number; shareOpen?: number; scoreLost?: number | null;
}
type SortKey = 'list' | 'risk' | 'effort';

const FIRST = 6;
const STEP = 25;
const QUAD_ORDER: G3Quad[] = ['qw', 'bb', 'lh', 'bg']; // legacy box order

/** Legacy cleanOpVoice (Dashboard 2 DOpenGapsComponent). */
function cleanOpVoice(text: string): string {
  if (!text) return '';
  return text.replace(/^\s*Not\s+in\s+place\s*[—–−\-\—\–\:\.]+\s*/i, '').trim();
}
function roundDays(days: number): number { return Math.round((Number(days) || 0) * 10) / 10; }
function quadTitle(q: string): string { return q === 'qw' ? 'Quick Wins' : q === 'bb' ? 'Big Bets' : q === 'lh' ? 'Low-Hanging' : 'Backlog'; }

/**
 * D3 · Open gaps. Data + logic: Dashboard 2 DOpenGapsComponent (endpoint 'open-gaps').
 * Org tiles as meters, domain → technology glyph rows (click to filter), gap rows with severity bar, tech glyph and effort pill;
 * rows expand in place with vendor GUI / CLI fixes; "Show more" pages in place; copy + Excel export kept.
 */
@Component({
  selector: 'cq-g3-open-gaps',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent, CountUpDirective, TechGlyphComponent, VizBarRowComponent, VizMeterComponent, InsightComponent],
  template: `
    <div class="og">
      <!-- Organisation -->
      <section class="org" aria-label="Organisation summary">
        <div class="tile hero-t well">
          <div class="t-top">
            <span class="cq-metric num" [cqCountUp]="org.total"></span>
            <span class="t-cap">open gaps<br />across the organisation</span>
          </div>
          <cq-viz-meter [segments]="orgQuadSegs" unit=" gaps" [height]="10" [legend]="false" [active]="quad()" (pick)="toggleQuad($any($event))" />
          <div class="q-legend">
            @for (q of quadOrder; track q) {
              <button type="button" class="ql" [class.on]="quad() === q" [style.--tone]="Q[q].tone" (click)="toggleQuad(q)" [attr.aria-pressed]="quad() === q">
                <i></i>{{ Q[q].name }} <b class="num">{{ fmtInt(org.quad[q]) }}</b>
              </button>
            }
          </div>
        </div>
        <div class="tile well">
          <span class="eyebrow">Total effort</span>
          <span class="t-val num"><b>{{ fmt1(org.manDays) }}</b> man-days</span>
          <cq-viz-meter [segments]="orgEffortSegs" unit=" md" [height]="6" [legend]="false" />
          <small class="t-note">split by quadrant</small>
        </div>
        <div class="tile well">
          <span class="eyebrow">Opex vs capex</span>
          <span class="t-val num"><b>{{ short(org.opex + org.capex) }}</b> total</span>
          <cq-viz-meter [segments]="orgCostSegs" [height]="6" [legend]="false" />
          <small class="t-note num"><i class="sw" style="--tone: var(--cq-medium)"></i>Opex {{ short(org.opex) }} · <i class="sw" style="--tone: var(--cq-critical)"></i>Capex {{ short(org.capex) }}</small>
        </div>
      </section>

      <!-- Domain → technology -->
      <section class="scope" aria-label="Filter by domain and technology">
        <div class="domains" role="tablist" aria-label="Domains">
          <button type="button" role="tab" class="dchip" [class.on]="!selDomain()" [attr.aria-selected]="!selDomain()" (click)="pickDomain('')">
            All <b class="num">{{ fmtInt(allGaps.length) }}</b>
          </button>
          @for (d of nodes; track d.name) {
            <button type="button" role="tab" class="dchip cq-anim-host" [class.on]="selDomain() === d.name" [attr.aria-selected]="selDomain() === d.name" (click)="pickDomain(d.name)">
              <cq-tech-glyph [tech]="d.name" [size]="13" /> {{ d.name }} <b class="num">{{ domainCounts[d.name] || 0 }}</b>
            </button>
          }
        </div>
        <div class="techs">
          @for (r of visibleTechRows(); track r.key) {
            <cq-viz-bar-row [label]="r.label" [sub]="r.sub" [value]="r.count" [pct]="r.count / maxTechCount() * 100" [tech]="r.glyph"
              [active]="r.active" tone="var(--cq-accent)" (pick)="pickTechRow(r)" />
          }
        </div>
        @if (techRows().length > 4) {
          <button type="button" class="more" [class.open]="showAllTech()" (click)="showAllTech.set(!showAllTech())">
            {{ showAllTech() ? 'Show top 4' : 'Show all ' + techRows().length + (selDomain() ? ' technologies' : ' domains') }} <cq-icon name="chevron-down" [size]="12" />
          </button>
        }
      </section>

      <!-- Scope quadrants -->
      <div class="quads" role="group" aria-label="Filter by priority quadrant">
        @for (q of quadOrder; track q) {
          <button type="button" class="quad cq-anim-host" [style.--tone]="Q[q].tone" [class.on]="quad() === q" [attr.aria-pressed]="quad() === q" (click)="toggleQuad(q)"
            (pointermove)="show($event, Q[q].name, scopeQuad()[q].count + ' gaps · ' + scopeQuad()[q].effort + ' man-days · ' + Q[q].sub)" (pointerleave)="hide()">
            <span class="qn"><cq-icon [name]="Q[q].icon" [size]="13" /> {{ Q[q].name }}</span>
            <span class="qv num"><b>{{ scopeQuad()[q].count }}</b> · {{ scopeQuad()[q].effort }} md</span>
            <span class="qbar"><i [style.width.%]="scopeQuad()[q].count / (scoped().length || 1) * 100"></i></span>
          </button>
        }
      </div>

      <!-- Inventory -->
      <section class="inv" aria-label="Open gaps inventory">
        <div class="toolbar">
          <span class="scope-lbl">{{ scopeLabel() }}@if (quad(); as q) { <button type="button" class="qtag" [style.--tone]="Q[q].tone" (click)="toggleQuad(q)" [attr.aria-label]="'Clear ' + Q[q].name + ' filter'">{{ Q[q].name }} <cq-icon name="close" [size]="10" /></button> }
            <b class="num">{{ fmtInt(filtered().length) }} gaps</b></span>
          <div class="tools">
            <label class="search">
              <cq-icon name="search" [size]="13" />
              <input type="text" placeholder="Search gaps" aria-label="Search gaps" [value]="search()" (input)="setSearch($any($event.target).value)" />
              @if (search()) { <button type="button" class="x" (click)="setSearch('')" aria-label="Clear search"><cq-icon name="close" [size]="11" /></button> }
            </label>
            <div class="cq-seg sort" role="group" aria-label="Sort gaps">
              <button type="button" [class.is-active]="sort() === 'list'" (click)="setSort('list')">List</button>
              <button type="button" [class.is-active]="sort() === 'risk'" (click)="setSort('risk')">Risk cut</button>
              <button type="button" [class.is-active]="sort() === 'effort'" (click)="setSort('effort')">Effort</button>
            </div>
            <button type="button" class="cq-btn is-icon cq-anim-host" [class.ok]="tableCopied()" (click)="copyTable()" [attr.aria-label]="tableCopied() ? 'Copied gap table' : 'Copy gap table'" [title]="tableCopied() ? 'Copied gap table' : 'Copy gap table'">
              <cq-icon [name]="tableCopied() ? 'check' : 'copy'" [size]="14" />
            </button>
            <button type="button" class="cq-btn cq-anim-host" (click)="downloadExcel()" title="Export gap list to Excel"><cq-icon name="download" [size]="14" /> Export Excel</button>
          </div>
        </div>

        <div class="rows" role="list">
          @for (row of pageRows(); track row.id; let i = $index) {
            @let open = activeId() === row.id;
            <div class="gap cq-anim-host" role="listitem" [class.open]="open" [style.--sev]="sev(row.severity)">
              <button type="button" class="g-main" (click)="toggleDetail(row)" [attr.aria-expanded]="open">
                <span class="sevbar" [attr.title]="row.severity + ' severity'"></span>
                <span class="glyph"><cq-tech-glyph [tech]="row.tech" [size]="16" /></span>
                <span class="txt"><b>{{ row.opVoice }}</b><small>{{ row.techLabel }} · {{ row.workSubCategory }} · <em>{{ row.severity }}</em></small></span>
                <span class="pill effort num" [style.--tone]="daysColor(row.manDays)">{{ round(row.manDays) }} md</span>
                <span class="risk num" [attr.title]="'Risk cut ' + riskOf(row) + '% · score lost ' + (row.scoreLost ?? '-')">
                  <span class="mm"><i [style.width.%]="riskOf(row) / maxRisk() * 100"></i></span>{{ riskOf(row) }}%
                </span>
                <span class="chev"><cq-icon name="chevron-down" [size]="14" /></span>
              </button>

              @if (open) {
                <div class="detail">
                  <div class="d-head">
                    <span class="crumb">{{ row.domain }} <cq-icon name="chevron-right" [size]="10" /> {{ row.techLabel }} · <span class="num">{{ row.id }}</span></span>
                    <button type="button" class="cq-btn cq-anim-host" [class.ok]="copied()" (click)="copyDetail(row)">
                      <cq-icon [name]="copied() ? 'check' : 'copy'" [size]="13" /> {{ copied() ? 'Copied' : 'Copy fix' }}
                    </button>
                  </div>
                  <p class="gap-text">{{ row.opVoice }}</p>
                  <div class="facts">
                    <span class="pill" [style.--tone]="Q[row.quadrant].tone"><cq-icon [name]="Q[row.quadrant].icon" [size]="11" /> {{ Q[row.quadrant].name }}</span>
                    <span class="pill num" [style.--tone]="daysColor(row.manDays)">{{ round(row.manDays) }} man-days</span>
                    <span class="pill num" [style.--tone]="'var(--cq-good)'">Risk cut {{ riskOf(row) }}%</span>
                    <span class="pill num" [style.--tone]="'var(--cq-critical)'">Score lost {{ row.scoreLost ?? '-' }}</span>
                    <span class="pill num">Opex {{ money(row.opex) }}</span>
                    <span class="pill num">Capex {{ money(row.capex) }}</span>
                  </div>

                  @if (row.vendors && row.vendors.length > 0) {
                    <div class="vtabs" role="tablist" aria-label="Vendor">
                      @for (v of row.vendors; track $index; let vi = $index) {
                        <button type="button" role="tab" class="vtab" [class.on]="vendorIdx() === vi" [attr.aria-selected]="vendorIdx() === vi" (click)="vendorIdx.set(vi)">
                          {{ v.vendor }} @if (v.recommends === 'Yes') { <span class="rec">Recommended</span> }
                        </button>
                      }
                    </div>
                    @if (row.vendors[vendorIdx()]; as v) {
                      @if (v.summary && v.summary !== 'NA') { <p class="vsum">{{ v.summary }}</p> }
                      @if (v.gui && v.gui !== 'NA') {
                        <div class="code">
                          <div class="c-head"><span><cq-icon name="monitor" [size]="12" /> GUI path</span>
                            <button type="button" class="c-copy" (click)="copyText(v.gui, 'gui')" [attr.aria-label]="copiedKey() === 'gui' ? 'Copied GUI path' : 'Copy GUI path'"><cq-icon [name]="copiedKey() === 'gui' ? 'check' : 'copy'" [size]="12" /></button>
                          </div>
                          <div class="gui">{{ v.gui }}</div>
                        </div>
                      }
                      @if (v.cli && v.cli !== 'NA') {
                        <div class="code">
                          <div class="c-head"><span><cq-icon name="terminal" [size]="12" /> CLI command</span>
                            <button type="button" class="c-copy" (click)="copyText(v.cli, 'cli')" [attr.aria-label]="copiedKey() === 'cli' ? 'Copied CLI command' : 'Copy CLI command'"><cq-icon [name]="copiedKey() === 'cli' ? 'check' : 'copy'" [size]="12" /></button>
                          </div>
                          <pre class="cli"><code>{{ v.cli }}</code></pre>
                        </div>
                      }
                    }
                  }
                  @if (row.actionGuidance && (!row.vendors || row.vendors.length === 0)) {
                    <div><span class="eyebrow">Engineer remediation action</span><p class="vsum">{{ row.actionGuidance }}</p></div>
                  }
                </div>
              }
            </div>
          } @empty {
            <div class="empty">
              <cq-icon name="search" [size]="26" />
              <span>No open gaps match {{ search() ? '"' + search() + '"' : 'these filters' }} in {{ scopeLabel() }}.</span>
              @if (quad() || search()) { <button type="button" class="cq-btn" (click)="clearFilters()">Clear quadrant and search</button> }
            </div>
          }
        </div>

        @if (filtered().length > 0) {
          <div class="pager">
            <span class="cq-muted">Showing <b class="num">{{ pageRows().length }}</b> of <b class="num">{{ fmtInt(filtered().length) }}</b></span>
            <span class="p-acts">
              @if (limit() > FIRST) { <button type="button" class="more open" (click)="limit.set(FIRST)">Show fewer <cq-icon name="chevron-down" [size]="12" /></button> }
              @if (pageRows().length < filtered().length) {
                <button type="button" class="more" (click)="limit.set(limit() + STEP)">Show {{ nextCount() }} more gaps <cq-icon name="chevron-down" [size]="12" /></button>
              }
            </span>
          </div>
        }
      </section>

      @if (insight(); as ins) {
        <cq-insight eyebrow="Fix first">
          @if (ins.n > 0) {
            In {{ ins.scope }}, the <b>{{ ins.n }} Quick Wins</b> take {{ ins.md }} man-days, {{ ins.share }}% of the {{ ins.total }} man-days needed to close every open gap here.
          } @else {
            {{ ins.scope }} has <b>no Quick Wins</b> open; its {{ ins.count }} gaps need {{ ins.total }} man-days.
          }
        </cq-insight>
      }
    </div>
    ${G3_TIP}
  `,
  styles: [G3_CSS + `
    .og { display: flex; flex-direction: column; gap: var(--cq-s4); }

    .org { display: grid; grid-template-columns: 1fr 1fr; gap: var(--cq-s2); }
    .tile { padding: var(--cq-s3); display: flex; flex-direction: column; gap: 8px; min-width: 0; }
    .hero-t { grid-column: 1 / -1; }
    .t-top { display: flex; align-items: center; gap: 12px; }
    .t-cap { font: var(--cq-text-small); color: var(--cq-text-3); line-height: 1.3; }
    .t-val { font: var(--cq-text-small); color: var(--cq-text-3); }
    .t-val b { font: var(--cq-text-metric-sm); color: var(--cq-text); margin-right: 3px; }
    .t-note { font: var(--cq-text-data); color: var(--cq-text-3); display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
    .sw { width: 7px; height: 7px; border-radius: 2px; background: var(--tone); display: inline-block; }
    .q-legend { display: flex; flex-wrap: wrap; gap: 4px 6px; }
    .ql { display: inline-flex; align-items: center; gap: 5px; height: 24px; padding: 0 8px; border-radius: var(--cq-r-pill); border: 1px solid transparent; background: transparent; cursor: pointer; font: var(--cq-text-small); color: var(--cq-text-2); }
    .ql i { width: 7px; height: 7px; border-radius: 50%; background: var(--tone); }
    .ql b { font: 600 12px/1 var(--cq-font-mono); color: var(--cq-text); }
    .ql:hover { background: var(--cq-surface-3); }
    .ql.on { border-color: color-mix(in srgb, var(--tone) 50%, transparent); background: color-mix(in srgb, var(--tone) 12%, transparent); }
    @container w2 (min-width: 640px) { .org { grid-template-columns: 1.6fr 1fr 1fr; } .hero-t { grid-column: auto; } }

    .scope { display: flex; flex-direction: column; gap: var(--cq-s2); }
    .domains { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding: 2px; margin: -2px; }
    .domains::-webkit-scrollbar { display: none; }
    .dchip { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; border-radius: var(--cq-r-pill); cursor: pointer; white-space: nowrap;
      border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 600;
      transition: border-color var(--cq-d-fast) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .dchip b { font: var(--cq-text-data); font-weight: 600; color: var(--cq-text-3); }
    .dchip:hover { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .dchip.on { color: var(--cq-accent); background: var(--cq-accent-soft); border-color: color-mix(in srgb, var(--cq-accent) 40%, transparent); }
    .dchip.on b { color: var(--cq-accent); }
    .techs { display: grid; grid-template-columns: 1fr; column-gap: var(--cq-s5); }
    @container w2 (min-width: 620px) { .techs { grid-template-columns: 1fr 1fr; } }

    .quads { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
    .quad { display: flex; flex-direction: column; gap: 5px; padding: 8px 10px; min-width: 0; border-radius: 10px; border: 1px solid var(--cq-border); background: transparent; cursor: pointer; text-align: left;
      transition: border-color var(--cq-d-fast) var(--cq-ease), background-color var(--cq-d-fast) var(--cq-ease); }
    .quad:hover { border-color: var(--cq-border-strong); background: var(--cq-surface-2); }
    .quad.on { border-color: color-mix(in srgb, var(--tone) 55%, transparent); background: color-mix(in srgb, var(--tone) 10%, transparent); }
    .qn { display: flex; align-items: center; gap: 5px; font: var(--cq-text-small); font-weight: 700; color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .qn cq-icon { color: var(--tone); flex: none; }
    .qv { font: var(--cq-text-data); color: var(--cq-text-3); }
    .qv b { color: var(--tone); font-size: 13px; }
    .qbar { height: 4px; border-radius: 4px; background: var(--cq-surface-3); overflow: hidden; }
    .qbar i { display: block; height: 100%; background: var(--tone); border-radius: 4px; transition: width var(--cq-d-slow) var(--cq-ease); }
    @container w2 (max-width: 520px) { .quads { grid-template-columns: 1fr 1fr; } }

    .inv { display: flex; flex-direction: column; gap: var(--cq-s2); }
    .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .scope-lbl { display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; font: var(--cq-text-small); font-weight: 600; color: var(--cq-accent); }
    .scope-lbl > b { font: var(--cq-text-data); color: var(--cq-text-3); }
    .qtag { display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 8px; border: 0; border-radius: var(--cq-r-pill); cursor: pointer;
      font: var(--cq-text-data); font-weight: 700; color: var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); }
    .tools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .search { position: relative; display: flex; align-items: center; }
    .search cq-icon { position: absolute; left: 9px; color: var(--cq-text-3); pointer-events: none; }
    .search input { width: 150px; height: 28px; padding: 0 26px 0 28px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text); font: var(--cq-text-small); }
    .search input::placeholder { color: var(--cq-text-3); }
    .search input:focus { outline: none; border-color: var(--cq-accent); box-shadow: 0 0 0 3px var(--cq-accent-soft); }
    .search .x { position: absolute; right: 3px; width: 22px; height: 22px; border: 0; border-radius: 50%; background: transparent; color: var(--cq-text-3); cursor: pointer; display: grid; place-items: center; }
    .sort button { height: 22px; padding: 0 8px; }
    .cq-btn.ok { color: var(--cq-good); border-color: color-mix(in srgb, var(--cq-good) 40%, transparent); }

    .rows { display: flex; flex-direction: column; gap: 2px; }
    .gap { border-radius: 12px; border: 1px solid transparent; transition: background-color var(--cq-d-fast) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease); animation: g3-in var(--cq-d-base) var(--cq-ease) both; }
    .gap:hover { background: var(--cq-surface-2); }
    .gap.open { background: var(--cq-surface-2); border-color: var(--cq-border-strong); }
    .g-main { width: 100%; display: grid; grid-template-columns: 4px 28px minmax(0, 1fr) auto 70px 20px; align-items: center; gap: 10px; padding: 7px 8px 7px 6px;
      border: 0; background: transparent; text-align: left; cursor: pointer; border-radius: inherit; }
    .sevbar { align-self: stretch; min-height: 28px; border-radius: 4px; background: var(--sev); }
    .glyph { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; color: var(--cq-accent); background: var(--cq-accent-soft); }
    .txt { display: flex; flex-direction: column; min-width: 0; }
    .txt b { font: 600 13px/1.3 var(--cq-font-sans); color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .txt small { font: var(--cq-text-data); color: var(--cq-text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .txt em { font-style: normal; color: var(--sev); font-weight: 600; }
    .risk { display: inline-flex; align-items: center; justify-content: flex-end; gap: 6px; font: 600 11px/1 var(--cq-font-mono); color: var(--cq-text-2); }
    .mm { width: 26px; height: 5px; border-radius: 5px; background: var(--cq-surface-3); overflow: hidden; }
    .mm i { display: block; height: 100%; min-width: 2px; background: var(--cq-good); border-radius: 5px; }
    .chev { color: var(--cq-text-3); display: grid; place-items: center; transition: transform var(--cq-d-base) var(--cq-ease), color var(--cq-d-fast) var(--cq-ease); }
    .gap.open .chev { transform: rotate(180deg); color: var(--cq-accent); }

    .detail { padding: 2px 12px 12px 48px; display: flex; flex-direction: column; gap: 10px; animation: g3-in var(--cq-d-base) var(--cq-ease) both; }
    .d-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .crumb { display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; font: var(--cq-text-label); letter-spacing: .05em; text-transform: uppercase; color: var(--cq-text-3); }
    .gap-text { margin: 0; font: var(--cq-text-body); color: var(--cq-text); line-height: 1.55; }
    .facts { display: flex; flex-wrap: wrap; gap: 4px; }
    .vtabs { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; }
    .vtab { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 11px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface); color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 600; cursor: pointer; }
    .vtab:hover { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .vtab.on { color: var(--cq-accent); background: var(--cq-accent-soft); border-color: color-mix(in srgb, var(--cq-accent) 40%, transparent); }
    .rec { padding: 1px 6px; border-radius: var(--cq-r-pill); background: var(--cq-good-soft); color: var(--cq-good); font: var(--cq-text-data); font-weight: 700; }
    .vsum { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); line-height: 1.55; }
    .code { border-radius: 10px; border: 1px solid var(--cq-border); overflow: hidden; background: var(--cq-surface); }
    .c-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 6px 4px 10px; border-bottom: 1px solid var(--cq-border); }
    .c-head span { display: inline-flex; align-items: center; gap: 6px; font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-2); }
    .c-copy { width: 26px; height: 26px; border: 0; border-radius: 8px; background: transparent; color: var(--cq-text-3); cursor: pointer; display: grid; place-items: center; }
    .c-copy:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .gui { padding: 8px 10px; font: var(--cq-text-small); color: var(--cq-text); line-height: 1.5; }
    .cli { margin: 0; padding: 8px 10px; font: var(--cq-text-data); font-size: 12px; line-height: 1.6; color: var(--cq-text); white-space: pre-wrap; word-break: break-word; }

    .empty { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: var(--cq-s6) var(--cq-s4); color: var(--cq-text-3); text-align: center; font: var(--cq-text-small); }
    .pager { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding-top: var(--cq-s2); border-top: 1px solid var(--cq-border); font: var(--cq-text-small); }
    .pager b { color: var(--cq-text); }
    .p-acts { display: flex; gap: 6px; flex-wrap: wrap; }

    @container w2 (max-width: 560px) {
      .g-main { grid-template-columns: 4px 28px minmax(0, 1fr) auto 18px; }
      .risk { display: none; }
      .detail { padding-left: 12px; }
      .search { flex: 1; } .search input { width: 100%; }
      .tools { width: 100%; }
    }
    @media (prefers-reduced-motion: reduce) { .gap, .detail { animation: none; } }
  `],
})
export class G3OpenGapsComponent extends G3Tippable {
  protected readonly Q = G3_QUAD;
  protected readonly quadOrder = QUAD_ORDER;
  protected readonly FIRST = FIRST;
  protected readonly STEP = STEP;
  protected readonly fmtInt = fmtInt;
  protected readonly fmt1 = fmt1;
  protected readonly money = moneyFull;
  protected readonly short = (v: number) => moneyShort(v);
  protected readonly round = roundDays;

  /* ---------- data (same payload + normalisation as Dashboard 2) ---------- */
  protected readonly allGaps: OpenGapControl[] = (OPEN_GAPS_PAYLOAD?.gaps ?? []).map((g: any) => ({
    ...g, opVoice: cleanOpVoice(g.opVoice || ''), manDays: Math.round((Number(g.manDays) || 0) * 10) / 10,
  }));
  protected readonly nodes: DomainNode[] = OPEN_GAPS_PAYLOAD?.domain_nodes ?? [];
  private readonly summary = OPEN_GAPS_PAYLOAD?.org_summary ?? null;

  /** Legacy org getters: backend org_summary when present, else derived from gaps. */
  protected readonly org = (() => {
    const s = this.summary, g = this.allGaps;
    const cnt = (q: G3Quad) => g.filter(x => x.quadrant === q).length;
    const md = s ? s.total_mandays : g.reduce((a, x) => a + x.manDays, 0);
    return {
      total: s ? s.total_gaps : g.length,
      quad: { qw: s ? s.qw_count : cnt('qw'), bb: s ? s.bb_count : cnt('bb'), lh: s ? s.lh_count : cnt('lh'), bg: s ? s.bg_count : cnt('bg') } as Record<G3Quad, number>,
      manDays: Math.round(md * 10) / 10,
      opex: s ? s.total_opex : g.reduce((a, x) => a + x.opex, 0),
      capex: s ? s.total_capex : g.reduce((a, x) => a + x.capex, 0),
    };
  })();
  protected readonly orgQuadSegs: VizSegment[] = QUAD_ORDER.map(q => ({ key: q, label: G3_QUAD[q].name, value: this.org.quad[q], tone: G3_QUAD[q].tone }));
  protected readonly orgEffortSegs: VizSegment[] = QUAD_ORDER.map(q => ({
    key: q, label: G3_QUAD[q].name, tone: G3_QUAD[q].tone,
    value: Math.round(this.allGaps.filter(g => g.quadrant === q).reduce((a, g) => a + g.manDays, 0) * 10) / 10,
  }));
  protected readonly orgCostSegs: VizSegment[] = [
    { key: 'opex', label: 'Opex', value: this.org.opex, tone: 'var(--cq-medium)' },
    { key: 'capex', label: 'Capex', value: this.org.capex, tone: 'var(--cq-critical)' },
  ];

  /** Legacy countGapsForDomain / countGapsForTech (case-insensitive). */
  protected readonly domainCounts: Record<string, number> = {};
  private readonly techCounts: Record<string, number> = {};

  /* ---------- state ---------- */
  protected readonly selDomain = signal('Network Security');
  protected readonly selTech = signal('');
  private readonly selTechLabel = signal('');
  protected readonly quad = signal<G3Quad | null>(null);
  protected readonly search = signal('');
  protected readonly sort = signal<SortKey>('list');
  protected readonly activeId = signal<string | null>(null);
  protected readonly vendorIdx = signal(0);
  protected readonly copied = signal(false);
  protected readonly copiedKey = signal('');
  protected readonly tableCopied = signal(false);
  protected readonly limit = signal(FIRST);
  protected readonly showAllTech = signal(false);

  constructor() {
    super();
    for (const d of this.nodes) {
      const dn = d.name.toLowerCase();
      this.domainCounts[d.name] = this.allGaps.filter(g => g.domain.toLowerCase() === dn).length;
      for (const t of d.technologies) {
        const tc = t.code.toLowerCase();
        this.techCounts[d.name + '|' + t.code] = this.allGaps.filter(g => g.domain.toLowerCase() === dn && g.tech.toLowerCase() === tc).length;
      }
    }
  }

  /* ---------- derived ---------- */
  protected readonly scopeLabel = computed(() => {
    if (!this.selDomain()) return 'Enterprise';
    if (!this.selTech()) return this.selDomain();
    return `${this.selDomain()} → ${this.selTechLabel() || this.selTech()}`;
  });

  /** Tech rows for the selected domain, or domain rows at enterprise level. */
  protected readonly techRows = computed(() => {
    const dom = this.selDomain();
    if (!dom) {
      return this.nodes.map(d => ({ key: d.name, label: d.name, sub: `${d.technologies.length} technologies`, glyph: d.name, count: this.domainCounts[d.name] || 0, active: false, domain: d.name, code: '', techLabel: '' }))
        .sort((a, b) => b.count - a.count);
    }
    const node = this.nodes.find(n => n.name === dom);
    return (node?.technologies ?? []).map(t => ({
      key: t.code, label: t.label, sub: `${this.techCounts[dom + '|' + t.code] || 0} of ${this.domainCounts[dom] || 0} in domain`, glyph: t.code,
      count: this.techCounts[dom + '|' + t.code] || 0, active: this.selTech() === t.code, domain: dom, code: t.code, techLabel: t.label,
    })).sort((a, b) => b.count - a.count);
  });
  protected readonly visibleTechRows = computed(() => {
    const all = this.techRows();
    if (this.showAllTech()) return all;
    const top = all.slice(0, 4);
    const act = all.find(r => r.active);
    return act && !top.includes(act) ? [...top.slice(0, 3), act] : top;
  });
  protected readonly maxTechCount = computed(() => Math.max(1, ...this.techRows().map(r => r.count)));

  protected readonly scoped = computed(() => {
    const d = this.selDomain().toLowerCase(), t = this.selTech().toLowerCase();
    return this.allGaps.filter(g => (!d || g.domain.toLowerCase() === d) && (!t || g.tech.toLowerCase() === t));
  });
  protected readonly scopeQuad = computed(() => {
    const out = {} as Record<G3Quad, { count: number; effort: number }>;
    for (const q of QUAD_ORDER) {
      const list = this.scoped().filter(g => g.quadrant === q);
      out[q] = { count: list.length, effort: Math.round(list.reduce((a, g) => a + g.manDays, 0) * 10) / 10 };
    }
    return out;
  });

  /** Legacy row filter (quadrant + search), in payload order; used for copy / Excel exactly like the legacy widget. */
  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const quad = this.quad();
    return this.scoped().filter(g => {
      if (quad && g.quadrant !== quad) return false;
      if (q) return g.id.toLowerCase().includes(q) || g.opVoice.toLowerCase().includes(q) || g.workSubCategory.toLowerCase().includes(q) || g.techLabel.toLowerCase().includes(q);
      return true;
    });
  });
  private readonly sorted = computed(() => {
    const rows = this.filtered(), s = this.sort();
    if (s === 'list') return rows;
    return [...rows].sort((a, b) => s === 'risk' ? this.riskOf(b) - this.riskOf(a) : b.manDays - a.manDays);
  });
  protected readonly pageRows = computed(() => this.sorted().slice(0, this.limit()));
  protected readonly nextCount = computed(() => Math.min(STEP, this.filtered().length - this.pageRows().length));
  protected readonly maxRisk = computed(() => Math.max(0.1, ...this.scoped().map(g => this.riskOf(g))));

  protected readonly insight = computed(() => {
    const sc = this.scoped();
    if (!sc.length) return null;
    const total = Math.round(sc.reduce((a, g) => a + g.manDays, 0) * 10) / 10;
    const qw = this.scopeQuad().qw;
    return { scope: this.scopeLabel(), n: qw.count, md: fmt1(qw.effort), total: fmt1(total), share: Math.round(qw.effort / (total || 1) * 100), count: fmtInt(sc.length) };
  });

  /* ---------- interactions ---------- */
  protected pickDomain(name: string): void {
    this.selDomain.set(name); this.selTech.set(''); this.selTechLabel.set(''); this.showAllTech.set(false); this.resetView();
  }
  protected pickTechRow(r: { domain: string; code: string; techLabel: string; active: boolean }): void {
    if (!r.code) { this.pickDomain(r.domain); return; }
    if (r.active) { this.selTech.set(''); this.selTechLabel.set(''); }
    else { this.selDomain.set(r.domain); this.selTech.set(r.code); this.selTechLabel.set(r.techLabel); }
    this.resetView();
  }
  protected toggleQuad(q: G3Quad): void { this.quad.set(this.quad() === q ? null : q); this.resetView(); }
  protected setSearch(v: string): void { this.search.set(v); this.resetView(); }
  protected setSort(s: SortKey): void { this.sort.set(s); this.resetView(); }
  protected clearFilters(): void { this.quad.set(null); this.search.set(''); this.resetView(); }
  private resetView(): void { this.limit.set(FIRST); this.activeId.set(null); }

  protected toggleDetail(row: OpenGapControl): void {
    if (this.activeId() === row.id) { this.activeId.set(null); return; }
    this.activeId.set(row.id); this.copied.set(false); this.vendorIdx.set(0); this.copiedKey.set('');
  }
  protected riskOf(row: OpenGapControl): number { return row.riskCut !== undefined ? row.riskCut : (row.shareOpen || 0); }
  protected sev(s: string): string { return sevColor(s); }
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
  protected copyTable(): void {
    const rows = this.filtered();
    if (!rows.length) return;
    const header = ['S.NO', 'DOMAIN', 'TECHNOLOGY', 'PRIORITY FOCUS', 'GAPS', 'WORK SUB CATEGORY', 'EFFORT (MAN-DAYS)', 'OPEX', 'CAPEX'].join('\t');
    const lines = rows.map((r, i) => [i + 1, r.domain, r.techLabel || r.tech, quadTitle(r.quadrant), r.opVoice.replace(/[\r\n\t]+/g, ' ').trim(), r.workSubCategory, roundDays(r.manDays), r.opex, r.capex].join('\t'));
    clip([header, ...lines].join('\n'));
    this.tableCopied.set(true);
    setTimeout(() => this.tableCopied.set(false), 2500);
  }
  protected downloadExcel(): void {
    const rows = this.filtered();
    if (!rows.length) return;
    const data = rows.map((r, i) => ({
      'S.NO': i + 1, 'DOMAIN': r.domain, 'TECHNOLOGY': r.techLabel || r.tech, 'PRIORITY FOCUS': quadTitle(r.quadrant),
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
