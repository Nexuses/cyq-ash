import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CyqIconComponent } from '../../ui/cyq-icon.component';
import { DashboardUiService } from '../../core/dashboard-ui.service';
import { QUADRANTS, SEVERITY_TONE, formatMoney } from '../../core/dashboard-data.service';

/** In-place detail panel: lists the gaps behind whatever the user clicked. */
@Component({
  selector: 'cq-detail-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CyqIconComponent],
  template: `
    @if (ui.drawer(); as d) {
      <div class="scrim" (click)="ui.close()"></div>
      <aside class="drawer cq-app" role="dialog" aria-modal="true" [attr.aria-label]="d.title">
        <header>
          <div>
            <p class="cq-label">{{ d.eyebrow }}</p>
            <h2>{{ d.title }}</h2>
            <p class="sub">{{ d.subtitle }}</p>
          </div>
          <button class="cq-btn is-icon cq-anim-host" (click)="ui.close()" aria-label="Close"><cq-icon name="close" [size]="16" /></button>
        </header>

        <div class="summary">
          <div><span class="cq-label">Gaps</span><strong>{{ d.gaps.length }}</strong></div>
          <div><span class="cq-label">Man-days</span><strong>{{ totals().md }}</strong></div>
          <div><span class="cq-label">Cost</span><strong>{{ money(totals().cost) }}</strong></div>
        </div>

        <ol class="list">
          @for (g of d.gaps; track g.id; let i = $index) {
            <li class="item cq-anim-host" [class.open]="expanded() === g.id" [style.--i]="i">
              <button class="row" (click)="expanded.set(expanded() === g.id ? '' : g.id)" [attr.aria-expanded]="expanded() === g.id">
                <span class="sev" [style.background]="tone(g.severity)"></span>
                <span class="body">
                  <span class="title">{{ g.actionGuidance || g.opVoice }}</span>
                  <span class="meta">
                    <span class="mono">{{ g.id }}</span> · {{ g.techLabel }} · {{ g.configCategory }}
                  </span>
                </span>
                <cq-icon name="chevron-down" [size]="16" class="chev" />
              </button>
              @if (expanded() === g.id) {
                <div class="detail">
                  <p>{{ g.opVoice }}</p>
                  <div class="facts">
                    <span class="cq-chip"><span class="cq-dot" [style.background]="tone(g.severity)"></span>{{ g.severity }}</span>
                    <span class="cq-chip">{{ quad(g.quadrant) }}</span>
                    <span class="cq-chip">{{ g.skill }}</span>
                    <span class="cq-chip">{{ g.manDays }} md</span>
                    <span class="cq-chip">Opex {{ money(g.opex) }}</span>
                    @if (g.capex) { <span class="cq-chip">Capex {{ money(g.capex) }}</span> }
                  </div>
                </div>
              }
            </li>
          } @empty {
            <li class="empty">Nothing matches this selection.</li>
          }
        </ol>
      </aside>
    }
  `,
  styles: [`
    .scrim { position: fixed; inset: 0; z-index: 80; background: rgba(6, 5, 14, .45); backdrop-filter: blur(3px); animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .drawer {
      position: fixed; z-index: 90; top: 12px; right: 12px; bottom: 12px; width: min(520px, calc(100vw - 24px));
      display: flex; flex-direction: column; gap: var(--cq-s4);
      padding: var(--cq-s6); border-radius: 24px;
      background: var(--cq-surface-solid); color: var(--cq-text);
      border: 1px solid var(--cq-border-strong);
      box-shadow: -30px 0 80px -30px rgba(0,0,0,.6);
      animation: slide var(--cq-d-slow) var(--cq-ease);
    }
    @keyframes slide { from { transform: translateX(40px); opacity: 0; } to { transform: none; opacity: 1; } }
    header { display: flex; align-items: flex-start; gap: var(--cq-s4); }
    header > div { flex: 1; min-width: 0; }
    h2 { font: var(--cq-text-h1); margin: 6px 0 4px; }
    .sub { color: var(--cq-text-2); font: var(--cq-text-body); }
    .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--cq-s2); }
    .summary div { padding: 12px; border-radius: var(--cq-r-inner); background: var(--cq-surface-2); border: 1px solid var(--cq-border); }
    .summary strong { display: block; margin-top: 6px; font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; }
    .list { list-style: none; margin: 0; padding: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .item { border-radius: 14px; border: 1px solid var(--cq-border); background: var(--cq-surface-2); animation: cq-rise 400ms var(--cq-ease) both; animation-delay: calc(min(var(--i), 12) * 25ms); }
    .item.open { border-color: var(--cq-border-strong); }
    .row { width: 100%; display: flex; align-items: flex-start; gap: 12px; padding: 12px; border: 0; background: transparent; text-align: left; cursor: pointer; border-radius: 14px; }
    .row:focus-visible { outline: 2px solid var(--cq-accent); }
    .sev { width: 4px; align-self: stretch; border-radius: 4px; flex: none; }
    .body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
    .title { font: 600 13px/1.4 var(--cq-font-sans); color: var(--cq-text); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .meta { font: var(--cq-text-small); color: var(--cq-text-3); }
    .mono { font: var(--cq-text-data); color: var(--cq-text-2); }
    .chev { color: var(--cq-text-3); transition: transform var(--cq-d-base) var(--cq-ease); }
    .item.open .chev { transform: rotate(180deg); }
    .detail { padding: 0 12px 14px 28px; display: flex; flex-direction: column; gap: 10px; animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .detail p { font: var(--cq-text-body); color: var(--cq-text-2); }
    .facts { display: flex; flex-wrap: wrap; gap: 6px; }
    .empty { padding: 32px; text-align: center; color: var(--cq-text-3); }
    @media (max-width: 639px) {
      .drawer { top: auto; left: 8px; right: 8px; bottom: 8px; width: auto; height: 84vh; padding: var(--cq-s4); border-radius: 22px; animation-name: rise; }
      @keyframes rise { from { transform: translateY(40px); opacity: 0; } to { transform: none; opacity: 1; } }
    }
  `],
})
export class DetailDrawerComponent {
  protected readonly ui = inject(DashboardUiService);
  protected readonly expanded = signal('');
  protected readonly money = formatMoney;

  protected readonly totals = computed(() => {
    const gaps = this.ui.drawer()?.gaps ?? [];
    return {
      md: Math.round(gaps.reduce((a, g) => a + g.manDays, 0) * 10) / 10,
      cost: gaps.reduce((a, g) => a + g.opex + g.capex, 0),
    };
  });

  protected tone(sev: string): string { return SEVERITY_TONE[sev] ?? 'var(--cq-text-3)'; }
  protected quad(q: string): string { return QUADRANTS[q as keyof typeof QUADRANTS]?.label ?? q; }
}
