import { ChangeDetectionStrategy, Component, HostListener, Input, OnDestroy, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { CyqIconComponent } from '../../../ui/cyq-icon.component';
import { BlockSourceItem, DEFAULT_HITLIST_DATA, HitListItem, HitListPayload } from '../../../../components/widgets/hitlist-data';
import { LiveThreatLinks } from '../../../widgets/links/live-threats.links';

/* Hit List view, ported 1:1 from legacy threat-radar-widget.component.ts (Hit List methods + template). */

export type HV = 'ACT' | 'ATTEND' | 'MONITOR' | 'WATCH' | 'TRACK';
type IocRow = { ioc: string; type: string; mal: string; src: string };

/** Legacy hit-list verdict colours (#e0463f / #e8802f / #c99a2f / #2f9e8b / #6b7891) → tokens. */
export const HV_COLOR: Record<string, string> = {
  ACT: 'var(--cq-critical)', ATTEND: 'var(--cq-high)', MONITOR: 'var(--cq-medium)', WATCH: 'var(--cq-accent-2)', TRACK: 'var(--cq-text-3)',
};
export const HV_LABEL: Record<string, string> = { ACT: 'ACT NOW', ATTEND: 'ATTEND', MONITOR: 'MONITOR', WATCH: 'WATCH', TRACK: 'TRACK' };
export const HV_ACTION: Record<string, string> = {
  ACT: 'Act immediately — patch & block today',
  ATTEND: 'You are exposed — harden the gap & block',
  MONITOR: 'Possible exposure — verify, then act',
  WATCH: 'Relevant to your sector — keep watch',
  TRACK: 'Informational — track only',
};

/** Hit-list rung → action bucket (legacy verdictOf). Shared with the Hit list widget so counts match. */
export function hitVerdict(rung: number): HV {
  const r2v: Record<number, HV> = { 1: 'ACT', 2: 'ACT', 3: 'ATTEND', 4: 'ATTEND', 5: 'MONITOR', 6: 'WATCH', 7: 'TRACK' };
  return r2v[rung] || 'TRACK';
}

@Component({
  selector: 'cq-b-hitlist',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <div class="hl">
      <!-- Verdict tiles + global exporters -->
      <div class="band" [class.solo]="part === 'buckets'">
        <div class="tiles">
          @for (v of order; track v; let i = $index) {
            <button type="button" class="tile cq-anim-host" [class.off]="group(v).length === 0" [class.on]="filter() === v" [style.--rc]="color(v)" [style.--i]="i"
                    [title]="action(v)" [attr.aria-pressed]="filter() === v" (click)="setFilter(filter() === v ? 'ALL' : v)">
              <b>{{ group(v).length }}</b><span>{{ label(v) }}</span>
            </button>
          }
        </div>
        @if (part === 'all') {
        <div class="gact">
          <button type="button" class="cq-btn cq-anim-host" (click)="copyAllIocs()" title="Copy all IOCs">
            <svg class="ic" viewBox="0 0 24 24"><rect x="9" y="9" width="11.5" height="11.5" rx="2.2"/><path d="M15 9V5.5A2 2 0 0 0 13 3.5H5.5a2 2 0 0 0-2 2V13a2 2 0 0 0 2 2H9"/></svg>Copy
          </button>
          <div class="rel">
            <button type="button" class="cq-btn cq-anim-host" (click)="toggleMenu('global_auto', $event)" [attr.aria-expanded]="menu() === 'global_auto'" title="Automate all IOCs to security platform">
              <cq-icon name="bolt" [size]="13" />Automate<cq-icon name="chevron-down" [size]="11" />
            </button>
            @if (menu() === 'global_auto') {
              <div class="pop" role="menu" (click)="$event.stopPropagation()">
                <div class="pop-h">Target platform</div>
                @for (p of platforms; track p) { <button type="button" role="menuitem" (click)="automatePlatform(p)">{{ p }}</button> }
              </div>
            }
          </div>
          <div class="rel">
            <button type="button" class="cq-btn cq-anim-host" (click)="toggleMenu('global_dl', $event)" [attr.aria-expanded]="menu() === 'global_dl'" title="Download all IOCs">
              <svg class="ic" viewBox="0 0 24 24"><path d="M12 4v11m0 0-4.2-4.2M12 15l4.2-4.2"/><path d="M4.5 15.5v2.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5"/></svg>Download<cq-icon name="chevron-down" [size]="11" />
            </button>
            @if (menu() === 'global_dl') {
              <div class="pop" role="menu" (click)="$event.stopPropagation()">
                <div class="pop-h">Format</div>
                <button type="button" role="menuitem" (click)="downloadIocs('txt')">Plain text (.txt)</button>
                <button type="button" role="menuitem" (click)="downloadIocs('csv')">CSV (.csv)</button>
                <button type="button" role="menuitem" (click)="downloadIocs('stix')">STIX 2.1 (.json)</button>
              </div>
            }
          </div>
        </div>
        }
      </div>

      @if (part === 'buckets') {
        <p class="bhint">
          @if (filter() === 'ALL') { Pick a bucket to filter the hit list. <b>{{ data.items.length }}</b> threats in all. }
          @else { <span class="bv" [style.--rc]="color(filter())">{{ label(filter()) }}</span> {{ action(filter()) }} · <button type="button" class="clear" (click)="setFilter('ALL')">Show all</button> }
        </p>
      }

      @if (part === 'all') {
      <!-- Verdict filter pills -->
      <div class="pills" role="tablist" aria-label="Verdict filter">
        <button type="button" role="tab" class="pill" [class.on]="filter() === 'ALL'" [attr.aria-selected]="filter() === 'ALL'" (click)="setFilter('ALL')" style="--rc: var(--cq-accent)">
          <i></i>ALL THREATS<span class="cnt">{{ data.items.length }}</span>
        </button>
        @for (v of order; track v) {
          <button type="button" role="tab" class="pill" [class.on]="filter() === v" [attr.aria-selected]="filter() === v" [style.--rc]="color(v)" (click)="setFilter(v)">
            <i></i>{{ label(v) }}<span class="cnt">{{ group(v).length }}</span>
          </button>
        }
      </div>

      <!-- Summary + page size -->
      <div class="sum">
        <span><b>{{ activeTargetsCount() }}</b> block targets · <b>{{ activeIocCount(null) }}</b> IOCs ready to push · <span class="muted">{{ blocked().size }} not applicable</span></span>
        <label class="ps">Per page
          <select [value]="'' + pageSize()" (change)="setPageSize(+$any($event.target).value)">
            <option value="5">5</option><option value="10">10</option><option value="0">All</option>
          </select>
        </label>
      </div>

      <!-- Cards -->
      @if (filtered().length > 0) {
        <div class="cards">
          @for (it of paginated(); track it.id; let ci = $index) {
            <article class="card" [class.done]="isBlocked(it.id)" [style.--rc]="color(verdictOf(it.rung))" [style.--i]="ci">
              <div class="strip">
                <span class="vpill">{{ label(verdictOf(it.rung)) }}</span>
                <span class="act">{{ action(verdictOf(it.rung)) }}</span>
              </div>

              <div class="bnd">
                <div class="bl">
                  <span class="cq-label">Exposure</span>
                  <span class="seg" role="group" [attr.aria-label]="'Applicability of ' + it.id">
                    <button type="button" [class.sel]="!isBlocked(it.id)" [attr.aria-pressed]="!isBlocked(it.id)" (click)="setThreatApplicable(it.id, true)">Applicable</button>
                    <button type="button" class="na" [class.sel]="isBlocked(it.id)" [attr.aria-pressed]="isBlocked(it.id)" (click)="setThreatApplicable(it.id, false)">Not applicable</button>
                  </span>
                </div>
                <div class="b1">
                  <span class="kind">{{ it.kind === 'CVE' ? 'CVE' : (it.kind === 'Technique' ? 'Technique' : 'Threat actor') }}</span>
                  <b class="id">{{ it.id }}</b>
                  <span class="ttl">{{ it.title || '' }}</span>
                </div>
              </div>

              <div class="bnd">
                <div class="bl"><span class="cq-label">Applicability</span></div>
                <div class="b2">
                  <span><i>Matching assets</i><b>{{ it.assets?.count || 0 }}</b></span>
                  <span><i>Active indicators</i><b>{{ activeIocCount(it) }} IOCs</b></span>
                  @if (it.exploited || it.ransom) {
                    <span><i>Status</i>
                      @if (it.exploited) { <em class="tag exp">actively exploited</em> }
                      @if (it.ransom) { <em class="tag rw">ransomware</em> }
                    </span>
                  }
                </div>
                @if (it.remediate) { <div class="fix"><cq-icon name="wrench" [size]="13" /><i>Fix</i><b>{{ it.remediate.root }}</b></div> }
              </div>

              <div class="bnd">
                <div class="bl">
                  <span class="cq-label">Block list —</span>
                  <span class="blcount">{{ activeMalwareCount(it) }} {{ activeMalwareCount(it) === 1 ? 'target' : 'targets' }} · {{ activeIocCount(it) }} IOCs</span>
                  @if (it.block_sources && it.block_sources.length > 0) {
                    <span class="itemacts">
                      <button type="button" class="cq-btn sm cq-anim-host" (click)="copyItemIocs(it)" [title]="'Copy IOCs (' + activeIocCount(it) + ')'">
                        <svg class="ic" viewBox="0 0 24 24"><rect x="9" y="9" width="11.5" height="11.5" rx="2.2"/><path d="M15 9V5.5A2 2 0 0 0 13 3.5H5.5a2 2 0 0 0-2 2V13a2 2 0 0 0 2 2H9"/></svg>Copy
                      </button>
                      <span class="rel">
                        <button type="button" class="cq-btn sm cq-anim-host" (click)="toggleMenu('item_auto_' + it.id, $event)" title="Automate IOCs to defense platform">
                          <cq-icon name="bolt" [size]="12" />Automate<cq-icon name="chevron-down" [size]="10" />
                        </button>
                        @if (menu() === 'item_auto_' + it.id) {
                          <div class="pop" role="menu" (click)="$event.stopPropagation()">
                            <div class="pop-h">Target platform</div>
                            @for (p of platforms; track p) { <button type="button" role="menuitem" (click)="automateItemPlatform(it, p)">{{ p }}</button> }
                          </div>
                        }
                      </span>
                      <span class="rel">
                        <button type="button" class="cq-btn sm cq-anim-host" (click)="toggleMenu('item_dl_' + it.id, $event)" title="Download IOCs">
                          <svg class="ic" viewBox="0 0 24 24"><path d="M12 4v11m0 0-4.2-4.2M12 15l4.2-4.2"/><path d="M4.5 15.5v2.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5"/></svg>Download<cq-icon name="chevron-down" [size]="10" />
                        </button>
                        @if (menu() === 'item_dl_' + it.id) {
                          <div class="pop" role="menu" (click)="$event.stopPropagation()">
                            <div class="pop-h">Format</div>
                            <button type="button" role="menuitem" (click)="downloadItemIocs(it, 'txt')">Plain text (.txt)</button>
                            <button type="button" role="menuitem" (click)="downloadItemIocs(it, 'csv')">CSV (.csv)</button>
                            <button type="button" role="menuitem" (click)="downloadItemIocs(it, 'stix')">STIX 2.1 (.json)</button>
                          </div>
                        }
                      </span>
                    </span>
                  }
                </div>

                <div class="mcs">
                  @if (it.block_sources && it.block_sources.length > 0) {
                    @for (s of paginatedMalware(it); track s.name) {
                      <div class="mc" [class.mdone]="isMalBlocked(s.name)">
                        <div class="mc-h">
                          <span class="mc-name"><span class="mdot"></span><b>{{ s.name }}</b></span>
                          <span class="seg sm" role="group" [attr.aria-label]="'Applicability of ' + s.name">
                            <button type="button" [class.sel]="!isMalBlocked(s.name)" [attr.aria-pressed]="!isMalBlocked(s.name)" (click)="setMalwareApplicable(s.name, true)">Applicable</button>
                            <button type="button" class="na" [class.sel]="isMalBlocked(s.name)" [attr.aria-pressed]="isMalBlocked(s.name)" (click)="setMalwareApplicable(s.name, false)">Not applicable</button>
                          </span>
                        </div>
                        <dl class="mc-dl">
                          <div><dt>Threat actor</dt><dd>
                            @if (s.actors_c && s.actors_c.length > 0) {
                              @for (a of s.actors_c; track $index; let last = $last) {
                                <span class="actor">{{ a.n }}@if (a.cc) { <span class="flag" [innerHTML]="flag(a.cc)"></span><span class="cc">{{ a.cc }}</span> }{{ last ? '' : ',' }}</span>
                              }
                            } @else { — }
                          </dd></div>
                          <div><dt>Target sector</dt><dd>{{ s.sectors && s.sectors.length > 0 ? s.sectors.join(', ') : '—' }}</dd></div>
                          <div><dt>Last seen</dt><dd>{{ formatLastSeen(s.seen) }}</dd></div>
                          @if (s.summary || s.attribution) { <div><dt>Source</dt><dd>{{ s.summary || s.attribution }}</dd></div> }
                          <div><dt>Indicators</dt><dd class="mono">{{ formatIocCounts(s.counts) }}</dd></div>
                        </dl>
                      </div>
                    }
                    @if ((it.block_sources || []).length > malwarePageSize) {
                      <div class="mpg">
                        <span>Showing {{ isMalExpanded(it.id) ? (it.block_sources || []).length : paginatedMalware(it).length }} of {{ (it.block_sources || []).length }} malware families</span>
                        <span class="mpg-act">
                          <button type="button" class="cq-btn sm" (click)="toggleMalExpanded(it.id)">{{ isMalExpanded(it.id) ? 'Collapse' : 'Show all (' + (it.block_sources || []).length + ')' }}</button>
                          @if (!isMalExpanded(it.id)) {
                            <button type="button" class="cq-btn sm is-icon" [disabled]="malPage(it.id) === 1" (click)="setMalPage(it, malPage(it.id) - 1)" aria-label="Previous malware page"><cq-icon name="chevron-right" [size]="12" class="flip" /></button>
                            <span class="mono">{{ malPage(it.id) }} / {{ totalMalPages(it) }}</span>
                            <button type="button" class="cq-btn sm is-icon" [disabled]="malPage(it.id) >= totalMalPages(it)" (click)="setMalPage(it, malPage(it.id) + 1)" aria-label="Next malware page"><cq-icon name="chevron-right" [size]="12" /></button>
                          }
                        </span>
                      </div>
                    }
                  } @else {
                    <div class="nosrc">No malware-attributed IOCs — remediate / detect only.</div>
                  }
                </div>
              </div>
            </article>
          }
        </div>

        <div class="pager">
          <span class="mono">{{ rangeText() }}</span>
          <div class="pg">
            <button type="button" class="cq-btn sm" [disabled]="page() === 1" (click)="setPage(1)" title="First page">« First</button>
            <button type="button" class="cq-btn sm" [disabled]="page() === 1" (click)="setPage(page() - 1)">‹ Prev</button>
            @for (p of pageNumbers(); track p) {
              <button type="button" class="cq-btn sm num" [class.cur]="p === page()" [attr.aria-current]="p === page() ? 'page' : null" (click)="setPage(p)">{{ p }}</button>
            }
            <button type="button" class="cq-btn sm" [disabled]="page() >= totalPages()" (click)="setPage(page() + 1)">Next ›</button>
            <button type="button" class="cq-btn sm" [disabled]="page() >= totalPages()" (click)="setPage(totalPages())" title="Last page">Last »</button>
          </div>
        </div>
      } @else {
        <div class="empty">
          <cq-icon name="shield" [size]="32" />
          <b>No threats match current filters</b>
          <span>There are no threats found in the selected category or all items are marked not applicable.</span>
          <button type="button" class="cq-btn is-primary" (click)="setFilter('ALL'); hideNotApplicable.set(false)">Reset filters</button>
        </div>
      }

      }

      <div class="toast-wrap" aria-live="polite"><div class="toast" [class.show]="toastOn()">{{ toastMsg() }}</div></div>
    </div>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .hl { display: flex; flex-direction: column; gap: var(--cq-s3); min-width: 0; }
    .ic { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; flex: none; }
    .mono { font-family: var(--cq-font-mono); font-variant-numeric: tabular-nums; }
    .muted { color: var(--cq-text-3); }
    .flip { transform: rotate(180deg); }

    .band { display: flex; flex-wrap: wrap; gap: var(--cq-s3); align-items: center; justify-content: space-between; }
    .tiles { display: grid; grid-template-columns: repeat(5, minmax(64px, 1fr)); gap: var(--cq-s2); flex: 1 1 420px; }
    @container w2 (max-width: 520px) { .tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    .tile {
      display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 10px 12px; border-radius: var(--cq-r-inner); cursor: pointer; text-align: left;
      background: color-mix(in srgb, var(--rc) 9%, var(--cq-surface-2)); border: 1px solid color-mix(in srgb, var(--rc) 28%, transparent); color: var(--cq-text);
      animation: cq-rise 450ms var(--cq-ease) both; animation-delay: calc(var(--i) * 50ms);
      transition: transform var(--cq-d-base) var(--cq-ease), border-color var(--cq-d-base) var(--cq-ease), background-color var(--cq-d-base) var(--cq-ease);
    }
    .band.solo .tiles { flex: 1 1 100%; }
    .bhint { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .bhint b { color: var(--cq-text); font-variant-numeric: tabular-nums; }
    .bv { font: var(--cq-text-label); letter-spacing: .08em; color: var(--rc); padding: 2px 8px; border: 1px solid color-mix(in srgb, var(--rc) 50%, transparent); border-radius: var(--cq-r-pill); }
    .clear { border: 0; background: transparent; padding: 0; color: var(--cq-accent); font: var(--cq-text-small); font-weight: 700; cursor: pointer; }
    .clear:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .tile b { font: var(--cq-text-metric-sm); color: var(--rc); font-variant-numeric: tabular-nums; }
    .tile span { font: var(--cq-text-label); letter-spacing: .06em; color: var(--cq-text-2); }
    .tile:hover { transform: translateY(-1px); border-color: var(--rc); }
    .tile.on { background: color-mix(in srgb, var(--rc) 20%, var(--cq-surface-2)); border-color: var(--rc); box-shadow: 0 0 0 1px var(--rc) inset; }
    .tile.off { opacity: .45; }
    .tile:focus-visible { outline: 2px solid var(--rc); outline-offset: 2px; }
    .gact { display: flex; flex-wrap: wrap; gap: 6px; }
    .rel { position: relative; display: inline-flex; }
    .pop { position: absolute; right: 0; top: calc(100% + 6px); z-index: 12; min-width: 220px; padding: 6px; border-radius: var(--cq-r-inner); background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong); box-shadow: 0 18px 40px -16px rgba(0,0,0,.5); display: flex; flex-direction: column; animation: cq-rise 200ms var(--cq-ease) both; }
    .pop-h { font: var(--cq-text-label); letter-spacing: .08em; text-transform: uppercase; color: var(--cq-text-3); padding: 6px 8px; }
    .pop button { border: 0; background: transparent; text-align: left; padding: 8px; border-radius: var(--cq-r-chip); font: var(--cq-text-small); color: var(--cq-text); cursor: pointer; }
    .pop button:hover, .pop button:focus-visible { background: var(--cq-surface-3); outline: none; }

    .pills { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: thin; }
    .pill { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text-2); font: var(--cq-text-label); letter-spacing: .05em; cursor: pointer; transition: all var(--cq-d-fast) var(--cq-ease); }
    .pill i { width: 7px; height: 7px; border-radius: 50%; background: var(--rc); }
    .pill .cnt { font-variant-numeric: tabular-nums; padding: 1px 6px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); color: var(--cq-text); }
    .pill:hover { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .pill.on { color: var(--cq-text); border-color: var(--rc); background: color-mix(in srgb, var(--rc) 12%, transparent); }
    .pill:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }

    .sum { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .sum b { color: var(--cq-text); font-variant-numeric: tabular-nums; }
    .ps { display: inline-flex; align-items: center; gap: 8px; color: var(--cq-text-3); }
    .ps select { height: 28px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border); background: var(--cq-surface-2); color: var(--cq-text); font: var(--cq-text-small); padding: 0 10px; cursor: pointer; }
    .ps select option { background: var(--cq-surface-solid); color: var(--cq-text); }
    .ps select:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }

    .cards { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--cq-s3); }
    .card { border-radius: var(--cq-r-inner); border: 1px solid var(--cq-border); background: var(--cq-surface-2); overflow: hidden; position: relative; animation: cq-rise 450ms var(--cq-ease) both; animation-delay: calc(var(--i) * 50ms); transition: opacity var(--cq-d-base) var(--cq-ease); }
    .card::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--rc); }
    .card.done { opacity: .55; }
    .card.done::before { background: var(--cq-text-3); }
    .strip { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 14px 10px 16px; background: color-mix(in srgb, var(--rc) 8%, transparent); border-bottom: 1px solid var(--cq-border); }
    .vpill { font: var(--cq-text-label); letter-spacing: .08em; color: var(--rc); padding: 3px 9px; border-radius: var(--cq-r-pill); border: 1px solid color-mix(in srgb, var(--rc) 50%, transparent); }
    .act { font: var(--cq-text-small); color: var(--cq-text-2); }
    .bnd { padding: 12px 14px 12px 16px; border-bottom: 1px solid var(--cq-border); display: flex; flex-direction: column; gap: 8px; }
    .bnd:last-child { border-bottom: 0; }
    .bl { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .blcount { font: var(--cq-text-data); color: var(--cq-text-2); }
    .itemacts { display: inline-flex; flex-wrap: wrap; gap: 6px; margin-left: auto; }
    .cq-btn.sm { height: 26px; padding: 0 10px; font-size: 11.5px; }
    .cq-btn.sm.is-icon { width: 26px; padding: 0; }
    .cq-btn:disabled { opacity: .4; cursor: default; }
    .seg { display: inline-flex; padding: 2px; gap: 2px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); }
    .seg button { height: 22px; padding: 0 10px; border: 0; border-radius: var(--cq-r-pill); background: transparent; color: var(--cq-text-3); font: 600 11px var(--cq-font-sans); cursor: pointer; transition: all var(--cq-d-fast) var(--cq-ease); }
    .seg button.sel { background: var(--cq-good-soft); color: var(--cq-good); }
    .seg button.na.sel { background: var(--cq-critical-soft); color: var(--cq-critical); }
    .seg button:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    .seg.sm button { height: 20px; padding: 0 8px; font-size: 10.5px; }
    .b1 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 10px; }
    .kind { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--cq-text-3); }
    .id { font: 700 14px var(--cq-font-mono); color: var(--cq-text); }
    .ttl { font: var(--cq-text-body); color: var(--cq-text-2); }
    .b2 { display: flex; flex-wrap: wrap; gap: 6px 18px; font: var(--cq-text-small); color: var(--cq-text); }
    .b2 span { display: inline-flex; align-items: center; gap: 6px; }
    .b2 i { font-style: normal; color: var(--cq-text-3); }
    .b2 b { font-variant-numeric: tabular-nums; }
    .tag { font-style: normal; font: var(--cq-text-data); font-weight: 700; padding: 2px 8px; border-radius: var(--cq-r-pill); }
    .tag.exp { color: var(--cq-critical); background: var(--cq-critical-soft); }
    .tag.rw { color: var(--cq-high); background: color-mix(in srgb, var(--cq-high) 14%, transparent); }
    .fix { display: flex; align-items: flex-start; gap: 6px; font: var(--cq-text-small); color: var(--cq-text-2); padding: 8px 10px; border-radius: var(--cq-r-chip); background: var(--cq-good-soft); }
    .fix cq-icon { color: var(--cq-good); margin-top: 1px; }
    .fix i { font-style: normal; font-weight: 700; color: var(--cq-good); }
    .fix b { font-weight: 600; color: var(--cq-text); }
    .mcs { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
    @container w2 (min-width: 760px) { .mcs { grid-template-columns: repeat(2, minmax(0, 1fr)); } .mpg, .nosrc { grid-column: 1 / -1; } }
    .mc { padding: 10px 12px; border-radius: var(--cq-r-chip); border: 1px solid var(--cq-border); background: var(--cq-surface-2); display: flex; flex-direction: column; gap: 8px; transition: opacity var(--cq-d-base) var(--cq-ease); }
    .mc.mdone { opacity: .5; }
    .mc-h { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px; }
    .mc-name { display: inline-flex; align-items: center; gap: 7px; font: var(--cq-text-title); color: var(--cq-text); }
    .mdot { width: 7px; height: 7px; border-radius: 50%; background: var(--rc); }
    .mc.mdone .mdot { background: var(--cq-text-3); }
    .mc-dl { margin: 0; display: flex; flex-direction: column; gap: 4px; }
    .mc-dl div { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 8px; font: var(--cq-text-small); }
    .mc-dl dt { color: var(--cq-text-3); }
    .mc-dl dd { margin: 0; color: var(--cq-text); overflow-wrap: anywhere; }
    .actor { display: inline-flex; align-items: center; gap: 4px; margin-right: 4px; }
    .flag { display: inline-flex; border-radius: 2px; overflow: hidden; box-shadow: 0 0 0 1px var(--cq-border); }
    .flag ::ng-deep svg { display: block; }
    .cc { font: var(--cq-text-data); color: var(--cq-text-3); }
    .mpg { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; font: var(--cq-text-small); color: var(--cq-text-3); }
    .mpg-act { display: inline-flex; align-items: center; gap: 6px; }
    .nosrc { font: var(--cq-text-small); color: var(--cq-text-3); padding: 8px 0; }

    .pager { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; font: var(--cq-text-small); color: var(--cq-text-3); }
    .pg { display: flex; flex-wrap: wrap; gap: 4px; }
    .num { min-width: 26px; justify-content: center; padding: 0 8px; }
    .num.cur { background: var(--cq-accent); border-color: transparent; color: var(--cq-text-inverse); }

    .empty { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; padding: var(--cq-s8) var(--cq-s4); color: var(--cq-text-3); font: var(--cq-text-small); border: 1px dashed var(--cq-border-strong); border-radius: var(--cq-r-inner); }
    .empty b { font: var(--cq-text-title); color: var(--cq-text); }

    .toast-wrap { position: sticky; bottom: 12px; height: 0; display: flex; justify-content: center; z-index: 20; pointer-events: none; }
    .toast { transform: translateY(calc(-100% + 8px)); opacity: 0; padding: 10px 16px; border-radius: var(--cq-r-inner); background: var(--cq-surface-solid); color: var(--cq-text); border: 1px solid var(--cq-border-strong); box-shadow: 0 16px 40px -14px rgba(0,0,0,.5); font: var(--cq-text-small); max-width: min(520px, 92%); transition: opacity var(--cq-d-base) var(--cq-ease), transform var(--cq-d-base) var(--cq-ease); }
    .toast.show { opacity: 1; transform: translateY(-100%); }
  `],
})
export class ThreatHitlistComponent implements OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly data: HitListPayload = DEFAULT_HITLIST_DATA;
  protected readonly order: HV[] = ['ACT', 'ATTEND', 'MONITOR', 'WATCH', 'TRACK'];
  protected readonly platforms = ['SOAR (XSOAR / Splunk SOAR)', 'Firewall / IPS', 'WAF', 'EDR / XDR', 'SIEM', 'DNS / Secure Web Gateway'];
  protected readonly malwarePageSize = 2;

  /** 'all' = whole hit list; 'buckets' = only the five action buckets (link source for the Hit list widget). */
  @Input() part: 'all' | 'buckets' = 'all';
  /* The picked bucket lives in LiveThreatLinks so the Hit list widget follows it. */
  protected readonly filter = inject(LiveThreatLinks).bucket;
  protected readonly pageSize = signal(5);
  private readonly globalPage = signal(1);
  protected readonly hideNotApplicable = signal(false);
  protected readonly menu = signal<string | null>(null);
  protected readonly blocked = signal<Set<string>>(new Set());
  private readonly blockedMal = signal<Set<string>>(new Set());
  private readonly malPageMap = signal<Record<string, number>>({});
  private readonly malExpanded = signal<Set<string>>(new Set());
  protected readonly toastOn = signal(false);
  protected readonly toastMsg = signal('');
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    try { const v = localStorage.getItem('cyq_blocked'); if (v) this.blocked.set(new Set(JSON.parse(v))); } catch { this.blocked.set(new Set()); }
    try { const v = localStorage.getItem('cyq_blocked_mal'); if (v) this.blockedMal.set(new Set(JSON.parse(v))); } catch { this.blockedMal.set(new Set()); }
  }
  ngOnDestroy(): void { if (this.toastTimer) clearTimeout(this.toastTimer); }

  @HostListener('document:click') onDocClick(): void { this.menu.set(null); }
  @HostListener('document:keydown.escape') onEsc(): void { this.menu.set(null); }

  protected color(v: string): string { return HV_COLOR[v] || HV_COLOR['TRACK']; }
  protected label(v: string): string { return HV_LABEL[v] || v; }
  protected action(v: string): string { return HV_ACTION[v] || ''; }
  protected verdictOf(rung: number): HV { return hitVerdict(rung); }
  protected group(v: string): HitListItem[] { return this.data.items.filter(it => this.verdictOf(it.rung) === v); }

  protected isBlocked(id: string): boolean { return this.blocked().has(id); }
  protected isMalBlocked(name: string): boolean { return this.blockedMal().has(name); }

  protected setFilter(v: 'ALL' | HV): void { this.filter.set(v); this.globalPage.set(1); }
  protected setPageSize(n: number): void { this.pageSize.set(n); this.globalPage.set(1); }

  protected filtered(): HitListItem[] {
    let items = this.data.items || [];
    const f = this.filter();
    if (f !== 'ALL') items = items.filter(it => this.verdictOf(it.rung) === f);
    if (this.hideNotApplicable()) items = items.filter(it => !this.isBlocked(it.id));
    return items.slice().sort((a, b) => (this.isBlocked(a.id) ? 1 : 0) - (this.isBlocked(b.id) ? 1 : 0));
  }
  protected totalPages(): number { const ps = this.pageSize(); return !ps || ps <= 0 ? 1 : Math.max(1, Math.ceil(this.filtered().length / ps)); }
  protected page(): number { return Math.max(1, Math.min(this.globalPage(), this.totalPages())); }
  protected setPage(p: number): void { this.globalPage.set(Math.max(1, Math.min(p, this.totalPages()))); }
  protected paginated(): HitListItem[] {
    const items = this.filtered(); const ps = this.pageSize();
    if (!ps || ps <= 0) return items;
    const start = (this.page() - 1) * ps;
    return items.slice(start, start + ps);
  }
  protected pageNumbers(): number[] { return Array.from({ length: this.totalPages() }, (_, i) => i + 1); }
  protected rangeText(): string {
    const total = this.filtered().length; const ps = this.pageSize();
    if (total === 0) return '0 of 0 threats';
    if (!ps || ps <= 0) return `Showing all ${total} of ${total} threats`;
    const p = this.page();
    return `Showing ${(p - 1) * ps + 1}–${Math.min(p * ps, total)} of ${total} threats (Page ${p} of ${this.totalPages()})`;
  }

  /* malware sub-cards */
  private sortedMalware(sources: BlockSourceItem[]): BlockSourceItem[] {
    return (sources || []).slice().sort((a, b) => (this.isMalBlocked(a.name) ? 1 : 0) - (this.isMalBlocked(b.name) ? 1 : 0));
  }
  protected paginatedMalware(it: HitListItem): BlockSourceItem[] {
    const s = this.sortedMalware(it.block_sources || []);
    if (this.malExpanded().has(it.id)) return s;
    const start = (this.malPage(it.id) - 1) * this.malwarePageSize;
    return s.slice(start, start + this.malwarePageSize);
  }
  protected isMalExpanded(id: string): boolean { return this.malExpanded().has(id); }
  protected toggleMalExpanded(id: string): void { const n = new Set(this.malExpanded()); n.has(id) ? n.delete(id) : n.add(id); this.malExpanded.set(n); }
  protected malPage(id: string): number { return this.malPageMap()[id] || 1; }
  protected totalMalPages(it: HitListItem): number { return Math.max(1, Math.ceil((it.block_sources || []).length / this.malwarePageSize)); }
  protected setMalPage(it: HitListItem, p: number): void { this.malPageMap.set({ ...this.malPageMap(), [it.id]: Math.max(1, Math.min(p, this.totalMalPages(it))) }); }

  /* applicability */
  protected setThreatApplicable(id: string, applicable: boolean): void {
    const n = new Set(this.blocked());
    if (applicable) { n.delete(id); this.showToast(`Marked applicable: ${id}`); } else { n.add(id); this.showToast(`Marked not applicable: ${id}`); }
    this.blocked.set(n);
    try { localStorage.setItem('cyq_blocked', JSON.stringify([...n])); } catch { /* storage unavailable */ }
  }
  protected setMalwareApplicable(name: string, applicable: boolean): void {
    const n = new Set(this.blockedMal());
    if (applicable) { n.delete(name); this.showToast(`Marked applicable: ${name}`); } else { n.add(name); this.showToast(`Marked not applicable — excluded from exports: ${name}`); }
    this.blockedMal.set(n);
    try { localStorage.setItem('cyq_blocked_mal', JSON.stringify([...n])); } catch { /* storage unavailable */ }
  }

  /* counts (legacy) */
  protected activeTargetsCount(): number {
    const set = new Set<string>();
    this.data.items.forEach(it => (it.block_sources || []).forEach(s => { if (!this.isMalBlocked(s.name)) set.add(s.name); }));
    return set.size;
  }
  protected activeMalwareCount(it: HitListItem): number { return (it.block_sources || []).filter(s => !this.isMalBlocked(s.name)).length; }
  protected activeIocCount(itemOrNull: HitListItem | null): number {
    const items = itemOrNull ? [itemOrNull] : this.data.items;
    let sum = 0;
    items.forEach(it => {
      if (!itemOrNull && this.isBlocked(it.id)) return;
      (it.block_sources || []).forEach(s => {
        if (!s || this.isMalBlocked(s.name)) return;
        if (s.counts) sum += (s.counts.hash || 0) + (s.counts.domain || 0) + (s.counts.ip || 0);
        else sum += (s.hashes?.length || 0) + (s.domains?.length || 0) + (s.ips?.length || 0);
      });
    });
    return sum;
  }
  private iocRows(itemOrNull: HitListItem | null): IocRow[] {
    const rows: IocRow[] = [];
    const items = itemOrNull ? [itemOrNull] : this.data.items;
    items.forEach(it => (it.block_sources || []).forEach(s => {
      if (!s || this.isMalBlocked(s.name)) return;
      (s.hashes || []).forEach(x => rows.push({ ioc: x, type: 'hash', mal: s.name, src: s.attribution }));
      (s.domains || []).forEach(x => rows.push({ ioc: x, type: 'domain', mal: s.name, src: s.attribution }));
      (s.ips || []).forEach(x => rows.push({ ioc: x, type: 'ip', mal: s.name, src: s.attribution }));
    }));
    const seen = new Set<string>();
    return rows.filter(r => (seen.has(r.ioc) ? false : (seen.add(r.ioc), true)));
  }

  /* menus & exports */
  protected toggleMenu(id: string, ev?: Event): void { ev?.stopPropagation(); this.menu.set(this.menu() === id ? null : id); }
  protected copyAllIocs(): void { const r = this.iocRows(null); this.copy(r.map(x => x.ioc).join('\n'), `Copied ${r.length} IOCs to clipboard`); }
  protected copyItemIocs(it: HitListItem): void { const r = this.iocRows(it); this.copy(r.map(x => x.ioc).join('\n'), `Copied ${r.length} IOCs for ${it.id} to clipboard`); }
  private copy(txt: string, ok: string): void {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(() => this.showToast(ok), () => this.copyFallback(txt, ok));
    else this.copyFallback(txt, ok);
  }
  private copyFallback(txt: string, ok: string): void {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    try { document.execCommand('copy'); this.showToast(ok); } catch { this.showToast('Copy blocked by browser — use Download instead'); }
    document.body.removeChild(ta);
  }
  protected downloadIocs(fmt: 'txt' | 'csv' | 'stix'): void { this.download(this.iocRows(null), 'all_targets', fmt); }
  protected downloadItemIocs(it: HitListItem, fmt: 'txt' | 'csv' | 'stix'): void { this.download(this.iocRows(it), it.id, fmt); }
  private download(rows: IocRow[], scope: string, fmt: 'txt' | 'csv' | 'stix'): void {
    this.menu.set(null);
    let data = '', ext = 'txt', mime = 'text/plain';
    if (fmt === 'csv') {
      data = 'indicator,type,malware_or_actor,attribution\n' + rows.map(r => [r.ioc, r.type, r.mal, r.src].join(',')).join('\n');
      ext = 'csv'; mime = 'text/csv';
    } else if (fmt === 'stix') {
      const now = new Date().toISOString();
      const pat = (r: { ioc: string; type: string }) => r.type === 'hash' ? `[file:hashes.'SHA-256' = '${r.ioc}']`
        : r.type === 'ip' ? `[ipv4-addr:value = '${String(r.ioc).split(':')[0]}']` : `[domain-name:value = '${r.ioc}']`;
      const uid = () => (crypto && crypto.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(16).slice(2));
      const objs = rows.map(r => ({ type: 'indicator', spec_version: '2.1', id: 'indicator--' + uid(), created: now, modified: now, name: r.mal + ' indicator', pattern: pat(r), pattern_type: 'stix', valid_from: now, labels: ['malicious-activity'] }));
      data = JSON.stringify({ type: 'bundle', id: 'bundle--cyq-' + uid(), objects: objs }, null, 2);
      ext = 'json'; mime = 'application/json';
    } else {
      data = rows.map(r => r.ioc).join('\n');
    }
    const name = `cyq_iocs_${String(scope).replace(/[^A-Za-z0-9._-]+/g, '_')}.${ext}`;
    const url = URL.createObjectURL(new Blob([data], { type: mime }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 150);
    this.showToast(`Downloaded ${rows.length} IOCs (${ext.toUpperCase()})`);
  }
  protected automatePlatform(p: string): void {
    this.menu.set(null);
    this.showToast(`Queued ${this.iocRows(null).length} IOCs → ${p} · demo: connect ${p.split(' ')[0]} API to push live`);
  }
  protected automateItemPlatform(it: HitListItem, p: string): void {
    this.menu.set(null);
    this.showToast(`Queued ${this.iocRows(it).length} IOCs for ${it.id} → ${p} · demo: connect ${p.split(' ')[0]} API to push live`);
  }
  private showToast(msg: string): void {
    this.toastMsg.set(msg); this.toastOn.set(true);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastOn.set(false), 2500);
  }

  /* formatting (legacy) */
  protected formatIocCounts(c?: { hash: number; domain: number; ip: number }): string {
    if (!c) return '0 Hashes · 0 Domains · 0 IP Addresses';
    const h = c.hash || 0, d = c.domain || 0, ip = c.ip || 0;
    return `${h} ${h === 1 ? 'Hash' : 'Hashes'} · ${d} ${d === 1 ? 'Domain' : 'Domains'} · ${ip} ${ip === 1 ? 'IP Address' : 'IP Addresses'}`;
  }
  protected formatLastSeen(seen?: string): string {
    if (!seen || seen === '—' || seen.trim() === '') return '—';
    const parsed = new Date(seen);
    if (isNaN(parsed.getTime())) return seen;
    const days = Math.floor((Date.now() - parsed.getTime()) / 86400000);
    let rel: string;
    if (days < 0) rel = 'Recently';
    else if (days === 0) rel = 'Today';
    else if (days === 1) rel = 'Yesterday';
    else if (days < 7) rel = `${days} days ago`;
    else if (days < 30) { const w = Math.max(1, Math.floor(days / 7)); rel = `${w} ${w === 1 ? 'week' : 'weeks'} ago`; }
    else if (days < 365) { const m = Math.max(1, Math.floor(days / 30)); rel = `${m} ${m === 1 ? 'month' : 'months'} ago`; }
    else { const y = Math.max(1, Math.floor(days / 365)); rel = `${y} ${y === 1 ? 'year' : 'years'} ago`; }
    return `${parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} (${rel})`;
  }

  /** Country flags (legacy getFlagSvg). Flag colours are imagery, not UI colour. */
  private static flagCache = new Map<string, SafeHtml>();
  protected flag(cc: string): SafeHtml | string {
    const code = String(cc || '').trim().toUpperCase();
    const hit = ThreatHitlistComponent.flagCache.get(code);
    if (hit) return hit;
    const star = (cx: number, cy: number, r: number, f: string) => {
      let p = '';
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2; const rr = i % 2 ? r * 0.382 : r;
        p += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(3) + ' ' + (cy + rr * Math.sin(a)).toFixed(3);
      }
      return '<path d="' + p + 'Z" fill="' + f + '"/>';
    };
    const cres = (cx: number, cy: number, r: number, f: string, cut: string) =>
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + f + '"/><circle cx="' + (cx + r * 0.38).toFixed(3) + '" cy="' + cy + '" r="' + (r * 0.82).toFixed(3) + '" fill="' + cut + '"/>';
    const hstripe = (cols: string[]) => cols.map((c, i) => '<rect y="' + ((i * 2) / cols.length).toFixed(3) + '" width="3" height="' + (2 / cols.length).toFixed(3) + '" fill="' + c + '"/>').join('');
    const flags: Record<string, string> = {
      RU: '<rect width="3" height="2" fill="#0039A6"/><rect width="3" height="0.667" fill="#fff"/><rect y="1.333" width="3" height="0.667" fill="#D52B1E"/>',
      VN: '<rect width="3" height="2" fill="#DA251D"/>' + star(1.5, 1, 0.62, '#FF0'),
      CN: '<rect width="3" height="2" fill="#DE2910"/>' + star(0.6, 0.5, 0.32, '#FFDE00') + star(1.15, 0.22, 0.1, '#FFDE00') + star(1.35, 0.45, 0.1, '#FFDE00') + star(1.35, 0.8, 0.1, '#FFDE00') + star(1.15, 1.05, 0.1, '#FFDE00'),
      IR: '<rect width="3" height="2" fill="#fff"/><rect width="3" height="0.667" fill="#239F40"/><rect y="1.333" width="3" height="0.667" fill="#DA0000"/>',
      NG: '<rect width="3" height="2" fill="#fff"/><rect width="1" height="2" fill="#008751"/><rect x="2" width="1" height="2" fill="#008751"/>',
      PK: '<rect width="3" height="2" fill="#01411C"/><rect width="0.75" height="2" fill="#fff"/>' + cres(2.0, 1, 0.4, '#fff', '#01411C') + star(2.42, 0.68, 0.16, '#fff'),
      MY: '<rect width="3" height="2" fill="#CC0001"/>' + [0.143, 0.429, 0.714, 1.0, 1.286, 1.571, 1.857].map(y => '<rect y="' + y + '" width="3" height="0.143" fill="#fff"/>').join('') + '<rect width="1.5" height="1" fill="#010066"/>' + cres(0.6, 0.5, 0.28, '#FC0', '#010066') + star(1.02, 0.5, 0.16, '#FC0'),
      US: '<rect width="3" height="2" fill="#B22234"/>' + [0.154, 0.462, 0.769, 1.077, 1.385, 1.692].map(y => '<rect y="' + y + '" width="3" height="0.154" fill="#fff"/>').join('') + '<rect width="1.2" height="1.077" fill="#3C3B6E"/>' + [0.2, 0.5, 0.8, 1.1].flatMap(x => [0.25, 0.55, 0.85].map(y => '<circle cx="' + x + '" cy="' + y + '" r="0.05" fill="#fff"/>')).join(''),
      KP: '<rect width="3" height="2" fill="#024FA2"/><rect y="0.45" width="3" height="1.1" fill="#fff"/><rect y="0.6" width="3" height="0.8" fill="#ED1C27"/><circle cx="0.95" cy="1" r="0.32" fill="#fff"/>' + star(0.95, 1, 0.22, '#ED1C27'),
      IN: '<rect width="3" height="2" fill="#fff"/><rect width="3" height="0.667" fill="#FF9933"/><rect y="1.333" width="3" height="0.667" fill="#138808"/><circle cx="1.5" cy="1" r="0.2" fill="none" stroke="#000080" stroke-width="0.04"/>',
      UA: '<rect width="3" height="2" fill="#FFD500"/><rect width="3" height="1" fill="#005BBB"/>',
      KR: '<rect width="3" height="2" fill="#fff"/><circle cx="1.5" cy="1" r="0.33" fill="#CD2E3A"/><path d="M1.17 1 a0.165 0.165 0 0 1 0.33 0 a0.165 0.165 0 0 0 0.33 0 a0.33 0.33 0 0 1 -0.66 0 z" fill="#0047A0"/>',
      GB: '<rect width="3" height="2" fill="#012169"/><path d="M0 0 L3 2 M3 0 L0 2" stroke="#fff" stroke-width="0.4"/><path d="M1.5 0 V2 M0 1 H3" stroke="#fff" stroke-width="0.5"/><path d="M1.5 0 V2 M0 1 H3" stroke="#C8102E" stroke-width="0.3"/>',
      FR: '<rect width="3" height="2" fill="#fff"/><rect width="1" height="2" fill="#0055A4"/><rect x="2" width="1" height="2" fill="#EF4135"/>',
      DE: hstripe(['#000', '#DD0000', '#FFCE00']),
      SY: hstripe(['#CE1126', '#fff', '#000']) + star(1.2, 1, 0.14, '#007A3D') + star(1.8, 1, 0.14, '#007A3D'),
    };
    if (!flags[code]) return '';
    // Static markup built above from fixed shapes (never user input).
    const html = this.sanitizer.bypassSecurityTrustHtml(`<svg viewBox="0 0 3 2" width="18" height="12" preserveAspectRatio="none">${flags[code]}</svg>`);
    ThreatHitlistComponent.flagCache.set(code, html);
    return html;
  }
}
