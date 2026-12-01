import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../ui/cyq-icon.component';
import { DEFAULT_HITLIST_DATA, HitListItem } from '../../../components/widgets/hitlist-data';
import { HV, HV_ACTION, HV_COLOR, HV_LABEL, hitVerdict } from '../../dashboard-2/widgets/b/threat-hitlist.component';
import { LiveThreatLinks } from '../links/live-threats.links';

/**
 * CyQ-LiveT-HIT "Hit list": the same hit-list items the action buckets (CyQ-LiveT-Action) count,
 * filtered by the bucket picked there, drawn in the Dashboard 3 "Highest-priority CVEs" row style
 * (verdict bar, id + KEV flag, CVSS / EPSS meters, expandable detail with the remediation ladder).
 * Order and bucket mapping are the hit list's own (rung order, hitVerdict), so tile count = list length.
 */
@Component({
  selector: 'cq-gb-hit-list-cves',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    <div class="hl">
      <div class="rows-head">
        <span class="cq-label">
          @if (bucket() === 'ALL') { All buckets · {{ items().length }} threats } @else { <span class="bk" [style.--v]="color(bucket())">{{ label(bucket()) }}</span> · {{ items().length }} {{ items().length === 1 ? 'threat' : 'threats' }} }
        </span>
        <span class="legend"><span>CVSS</span><span>EPSS</span></span>
      </div>
      @if (bucket() !== 'ALL') { <p class="act">{{ action(bucket()) }}</p> }

      <div class="rows" [class.scroll]="showAll()">
        @for (t of rows(); track t.id; let i = $index) {
          <div class="row-wrap" [class.open]="open() === t.id">
            <button type="button" class="row cq-anim-host" [style.--v]="color(v(t))" [style.--i]="i" [attr.aria-expanded]="open() === t.id" (click)="toggle(t.id)">
              <span class="vbar"></span>
              <span class="glyph"><cq-icon [name]="t.kind === 'CVE' ? 'bug' : t.kind === 'Technique' ? 'target' : 'users'" [size]="15" /></span>
              <span class="main">
                <span class="id">{{ t.id }}@if (t.exploited) { <em class="kev" title="Actively exploited">KEV</em> }@if (t.ransom) { <em class="kev rw" title="Ransomware-linked">RW</em> }</span>
                <span class="ttl">{{ shortTitle(t) }}</span>
              </span>
              <span class="mm m1" [attr.title]="'CVSS ' + (t.cvss || 'not scored')">
                <i class="ml">CVSS</i><span class="mt"><span class="mf" [style.width.%]="cvssPct(t)" [style.background]="cvssTone(t)"></span></span><b>{{ t.cvss || '—' }}</b>
              </span>
              <span class="mm m2" [attr.title]="'EPSS ' + (t.epss ?? '—')">
                <i class="ml">EPSS</i><span class="mt"><span class="mf" [style.width.%]="epssPct(t)" [style.background]="epssTone(t)"></span></span><b>{{ epssLabel(t) }}</b>
              </span>
              <cq-icon name="chevron-down" [size]="13" class="chev" />
            </button>
            @if (open() === t.id) {
              <div class="detail">
                @if (t.reason) { <p class="desc">{{ t.reason }}</p> }
                <div class="nums">
                  <span class="num"><span class="cq-label">{{ label(v(t)) }}</span>{{ action(v(t)) }}</span>
                  @if (t.confidence) { <span class="num" title="Match confidence"><cq-icon name="check" [size]="13" /><b>{{ t.confidence }}</b> match</span> }
                  <span class="num" title="Matching assets"><cq-icon name="server" [size]="13" /><b>{{ t.assets?.count || 0 }}</b> hosts</span>
                  <span class="num" title="Indicators to block"><cq-icon name="lock" [size]="13" /><b>{{ iocs(t) }}</b> IOCs</span>
                </div>
                @if (t.remediate) {
                  <ol class="ladder" aria-label="Remediation priority ladder">
                    @if (t.remediate.root) { <li [title]="t.remediate.root" style="--r: var(--cq-good)"><cq-icon name="wrench" [size]="13" />Patch</li> }
                    @if (t.remediate.compensating) { <li [title]="t.remediate.compensating" style="--r: var(--cq-high)"><cq-icon name="shield" [size]="13" />Compensate</li> }
                    @if (iocs(t)) { <li [title]="iocs(t) + ' indicators to block'" style="--r: var(--cq-accent-2)"><cq-icon name="lock" [size]="13" />Block · {{ iocs(t) }} IOCs</li> }
                  </ol>
                }
                @if (t.matched_via) { <span class="src">{{ t.matched_via }}</span> }
              </div>
            }
          </div>
        } @empty {
          <p class="empty">No {{ bucket() === 'ALL' ? '' : label(bucket()) + ' ' }}threats on the hit list. Pick another bucket.</p>
        }
      </div>
      @if (items().length > 5) {
        <button type="button" class="more cq-anim-host" (click)="showAll.set(!showAll())" [attr.aria-expanded]="showAll()">
          {{ showAll() ? 'Show top 5' : 'Show all ' + items().length }} <cq-icon name="chevron-down" [size]="12" [class.flip]="showAll()" />
        </button>
      }
    </div>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .hl { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
    .rows-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .bk { color: var(--v); }
    .act { margin: -6px 0 0; font: var(--cq-text-small); color: var(--cq-text-2); }
    .legend { display: none; gap: 8px; font: var(--cq-text-data); color: var(--cq-text-3); }
    .legend span { width: 64px; text-align: center; }
    .rows { display: flex; flex-direction: column; gap: 2px; }
    .rows.scroll { max-height: 420px; overflow: auto; padding-right: 4px; }
    .row-wrap { border-radius: var(--cq-r-inner); transition: background-color var(--cq-d-fast) var(--cq-ease); }
    .row-wrap.open { background: var(--cq-surface-2); }
    .row { width: 100%; display: grid; grid-template-columns: 3px 28px minmax(0, 1fr) minmax(0, 1fr) 18px; grid-template-areas: "bar g main main chev" "bar g m1 m2 chev";
           align-items: center; column-gap: 10px; row-gap: 5px; padding: 8px 8px 8px 0; border: 0; border-radius: var(--cq-r-inner); background: transparent; text-align: left; cursor: pointer;
           color: var(--cq-text); animation: cq-rise 400ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 10) * 40ms); }
    .row:hover { background: var(--cq-surface-2); }
    .row:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 1px; }
    @container w2 (min-width: 460px) {
      .legend { display: flex; padding-right: 28px; }
      .row { grid-template-columns: 3px 28px minmax(0, 1fr) 64px 64px 18px; grid-template-areas: "bar g main m1 m2 chev"; }
    }
    .vbar { grid-area: bar; align-self: stretch; border-radius: 2px; background: var(--v); }
    .glyph { grid-area: g; display: grid; place-items: center; width: 28px; height: 28px; border-radius: var(--cq-r-chip); color: var(--v); background: color-mix(in srgb, var(--v) 12%, transparent); }
    .main { grid-area: main; display: flex; flex-direction: column; min-width: 0; }
    .id { display: flex; align-items: center; gap: 6px; font: 600 12px/1.3 var(--cq-font-mono); color: var(--cq-text); }
    .kev { font: 700 9px/1 var(--cq-font-mono); font-style: normal; letter-spacing: .06em; padding: 3px 5px; border-radius: var(--cq-r-chip); color: var(--cq-critical); background: var(--cq-critical-soft); }
    .kev.rw { color: var(--cq-high); background: color-mix(in srgb, var(--cq-high) 14%, transparent); }
    .ttl { font: var(--cq-text-small); color: var(--cq-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mm { display: inline-flex; align-items: center; gap: 6px; width: 100%; min-width: 0; }
    .ml { font: 600 9px/1 var(--cq-font-mono); font-style: normal; letter-spacing: .06em; color: var(--cq-text-3); }
    @container w2 (min-width: 460px) { .ml { display: none; } }
    .m1 { grid-area: m1; } .m2 { grid-area: m2; }
    .mt { flex: 1; height: 5px; border-radius: 2px; background: var(--cq-surface-3); overflow: hidden; }
    .mf { display: block; height: 100%; transform-origin: left; animation: hl-grow 800ms var(--cq-ease) both; }
    @keyframes hl-grow { from { transform: scaleX(0); } }
    .mm b { font: 600 11px/1 var(--cq-font-mono); color: var(--cq-text); min-width: 26px; text-align: right; }
    .chev { grid-area: chev; color: var(--cq-text-3); transition: transform var(--cq-d-base) var(--cq-ease); }
    .row[aria-expanded="true"] .chev { transform: rotate(180deg); }
    .detail { display: flex; flex-direction: column; gap: 10px; padding: 2px 12px 12px 41px; animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .desc { margin: 0; font: var(--cq-text-small); color: var(--cq-text-2); }
    .nums { display: flex; gap: 8px 14px; flex-wrap: wrap; }
    .num { display: inline-flex; align-items: center; gap: 5px; font: var(--cq-text-small); color: var(--cq-text-2); }
    .num cq-icon { color: var(--cq-text-3); }
    .num b { font: 700 13px/1 var(--cq-font-mono); color: var(--cq-text); }
    .ladder { list-style: none; margin: 0; padding: 0; display: flex; gap: 6px; flex-wrap: wrap; counter-reset: rung; }
    .ladder li { counter-increment: rung; display: inline-flex; align-items: center; gap: 5px; height: 26px; padding: 0 9px; border-radius: var(--cq-r-pill); font: 600 11px/1 var(--cq-font-sans);
                 color: var(--cq-text); background: color-mix(in srgb, var(--r) 13%, transparent); border: 1px solid color-mix(in srgb, var(--r) 35%, transparent); cursor: help; }
    .ladder li::before { content: counter(rung); font: 700 10px/1 var(--cq-font-mono); color: var(--r); }
    .ladder li cq-icon { color: var(--r); }
    .src { font: var(--cq-text-data); color: var(--cq-text-3); }
    .empty { margin: 0; padding: 14px; text-align: center; font: var(--cq-text-small); color: var(--cq-text-3); border: 1px dashed var(--cq-border); border-radius: var(--cq-r-inner); }
    .more { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 12px; border-radius: var(--cq-r-pill); border: 1px solid var(--cq-border);
            background: var(--cq-surface-2); color: var(--cq-text-2); font: var(--cq-text-small); font-weight: 600; cursor: pointer; }
    .more:hover { background: var(--cq-surface-3); color: var(--cq-text); }
    .more:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .flip { transform: rotate(180deg); }
  `],
})
export class HitListCvesComponent {
  protected readonly bucket = inject(LiveThreatLinks).bucket;
  protected readonly open = signal<string | null>(null);
  protected readonly showAll = signal(false);
  private readonly all: HitListItem[] = DEFAULT_HITLIST_DATA.items ?? [];

  /** Same filter as the bucket tiles (ThreatHitlistComponent.group): every item whose rung maps to the bucket. */
  protected readonly items = computed(() => { const b = this.bucket(); return b === 'ALL' ? this.all : this.all.filter(t => hitVerdict(t.rung) === b); });
  protected readonly rows = computed(() => (this.showAll() ? this.items() : this.items().slice(0, 5)));

  protected v(t: HitListItem): HV { return hitVerdict(t.rung); }
  protected color(v: string): string { return HV_COLOR[v] ?? HV_COLOR['TRACK']; }
  protected label(v: string): string { return HV_LABEL[v] ?? v; }
  protected action(v: string): string { return HV_ACTION[v] ?? ''; }
  protected toggle(id: string): void { this.open.set(this.open() === id ? null : id); }
  protected shortTitle(t: HitListItem): string { return (t.title || '').replace(/\s*Vulnerability$/i, '').trim(); }
  protected iocs(t: HitListItem): number {
    return (t.block_sources || []).reduce((n, s) => n + (s.counts ? (s.counts.hash || 0) + (s.counts.domain || 0) + (s.counts.ip || 0) : (s.hashes?.length || 0) + (s.domains?.length || 0) + (s.ips?.length || 0)), 0);
  }
  protected cvssPct(t: HitListItem): number { const v = Number(t.cvss); return t.cvss === '' || isNaN(v) ? 0 : v * 10; }
  protected cvssTone(t: HitListItem): string { const v = Number(t.cvss); return v >= 9 ? 'var(--cq-critical)' : v >= 7 ? 'var(--cq-high)' : v >= 4 ? 'var(--cq-medium)' : 'var(--cq-low)'; }
  protected epssPct(t: HitListItem): number { const v = Number(t.epss); return isNaN(v) ? 0 : v * 100; }
  protected epssTone(t: HitListItem): string { const v = Number(t.epss); return v >= 0.36 ? 'var(--cq-critical)' : v >= 0.1 ? 'var(--cq-medium)' : 'var(--cq-low)'; }
  /** EPSS truncated (not rounded) to 2 decimals, as in the Dashboard 3 list. */
  protected epssLabel(t: HitListItem): string { const v = Number(t.epss); return t.epss === undefined || t.epss === '' || isNaN(v) ? '—' : (Math.floor(v * 100) / 100).toFixed(2); }
}
