import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { ALL, DOMAIN_META, DashboardDataService } from '../core/dashboard-data.service';
import { ScoreHeroComponent } from './widgets/score-hero.component';
import { BudgetCardComponent, CriticalCardComponent, EffortCardComponent, OpenGapsCardComponent } from './widgets/metric-widgets';
import { LiveThreatsComponent, ThreatFunnelComponent } from './widgets/threat-widgets';
import { DomainBoardComponent, GapHeatmapComponent, KillChainComponent, PostureRingsComponent, PriorityQuadrantsComponent } from './widgets/posture-widgets';

@Component({
  selector: 'cq-dashboard-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CyqIconComponent, ScoreHeroComponent, OpenGapsCardComponent, CriticalCardComponent, EffortCardComponent, BudgetCardComponent,
    LiveThreatsComponent, ThreatFunnelComponent, GapHeatmapComponent, PriorityQuadrantsComponent, PostureRingsComponent,
    KillChainComponent, DomainBoardComponent,
  ],
  template: `
    <section class="intro cq-enter">
      <div>
        <p class="hello">{{ greeting }}, <span>Security Lead</span></p>
        <h1>What needs your attention today?</h1>
      </div>
      <div class="intro-meta">
        <span class="cq-chip"><span class="cq-dot live"></span>Threat intel {{ intelDate }}</span>
        <span class="cq-chip">{{ data.kpis().controls.toLocaleString() }} controls in scope</span>
      </div>
    </section>

    <nav class="scopes cq-enter" style="--i: 1" aria-label="Domain scope">
      <button class="scope cq-anim-host" [class.is-active]="data.scope() === ALL" (click)="data.setScope(ALL)">
        <cq-icon name="layers" [size]="14" /> All domains
      </button>
      @for (d of data.domains; track d) {
        <button class="scope cq-anim-host" [class.is-active]="data.scope() === d" (click)="data.setScope(d)">
          <cq-icon [name]="icon(d)" [size]="14" /> {{ d }}
        </button>
      }
    </nav>

    <div class="grid">
      <cq-open-gaps-card class="a-gaps cq-enter" style="--i: 2" />
      <cq-score-hero class="a-hero cq-enter" style="--i: 3" />
      <cq-live-threats class="a-threats cq-enter" style="--i: 4" />

      <cq-critical-card class="a-crit cq-enter" style="--i: 5" />
      <cq-effort-card class="a-effort cq-enter" style="--i: 6" />
      <cq-gap-heatmap class="a-heat cq-enter" style="--i: 7" />
      <cq-budget-card class="a-budget cq-enter" style="--i: 8" />
      <cq-posture-rings class="a-rings cq-enter" style="--i: 9" />

      <cq-threat-funnel class="a-funnel cq-enter" style="--i: 10" />
      <cq-priority-quadrants class="a-quad cq-enter" style="--i: 11" />

      <cq-kill-chain class="a-kill cq-enter" style="--i: 12" />
      <cq-domain-board class="a-domains cq-enter" style="--i: 13" />
    </div>

    <footer class="foot">
      <span>CyQ · Cyber Quotient</span>
      <span>Scope: {{ data.scope() }} · {{ data.kpis().openGaps.toLocaleString() }} open gaps</span>
    </footer>
  `,
  styles: [`
    :host { display: block; max-width: 1560px; margin: 0 auto; }
    .intro { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--cq-s4); flex-wrap: wrap; margin: var(--cq-s2) 0 var(--cq-s5); }
    .hello { font: var(--cq-text-display); color: var(--cq-text-3); }
    .hello span { color: var(--cq-text); }
    h1 { font: var(--cq-text-display); color: var(--cq-text); letter-spacing: -.02em; }
    .intro-meta { display: flex; gap: 8px; flex-wrap: wrap; }
    .live { background: var(--cq-good); box-shadow: 0 0 8px var(--cq-good); animation: cq-pulse 2s ease-in-out infinite; }

    .scopes { display: flex; gap: 8px; overflow-x: auto; padding: 2px 2px 10px; margin-bottom: var(--cq-s3); scrollbar-width: none; }
    .scopes::-webkit-scrollbar { display: none; }
    .scope {
      flex: none; display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 14px;
      border-radius: 999px; border: 1px solid var(--cq-border); background: var(--cq-surface);
      backdrop-filter: blur(12px); color: var(--cq-text-2); font: 600 12px/1 var(--cq-font-sans); cursor: pointer;
      transition: all var(--cq-d-base) var(--cq-ease);
    }
    .scope:hover { color: var(--cq-text); border-color: var(--cq-border-strong); }
    .scope.is-active { background: var(--cq-text); color: var(--cq-bg); border-color: transparent; box-shadow: 0 8px 20px -10px var(--cq-accent); }
    .scope:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }

    .grid {
      display: grid; gap: var(--cq-gap);
      grid-template-columns: repeat(12, minmax(0, 1fr));
      grid-template-areas:
        "gaps   gaps   gaps   hero hero hero hero hero hero threats threats threats"
        "crit   crit   crit   effort effort effort heat heat heat heat heat heat"
        "budget budget budget rings  rings  rings  heat heat heat heat heat heat"
        "funnel funnel funnel funnel funnel funnel funnel quad quad quad quad quad"
        "kill   kill   kill   kill   kill   kill   kill   domains domains domains domains domains";
    }
    .a-gaps { grid-area: gaps; } .a-hero { grid-area: hero; } .a-threats { grid-area: threats; }
    .a-crit { grid-area: crit; } .a-effort { grid-area: effort; } .a-heat { grid-area: heat; }
    .a-budget { grid-area: budget; } .a-rings { grid-area: rings; }
    .a-funnel { grid-area: funnel; } .a-quad { grid-area: quad; }
    .a-kill { grid-area: kill; } .a-domains { grid-area: domains; }
    .grid > * { min-width: 0; }

    @media (max-width: 1279px) {
      .grid {
        grid-template-columns: repeat(6, minmax(0, 1fr));
        grid-template-areas:
          "hero hero hero hero hero hero"
          "gaps gaps gaps threats threats threats"
          "crit crit crit threats threats threats"
          "effort effort effort budget budget budget"
          "heat heat heat heat heat heat"
          "rings rings rings quad quad quad"
          "funnel funnel funnel funnel funnel funnel"
          "kill kill kill kill kill kill"
          "domains domains domains domains domains domains";
      }
    }
    @media (max-width: 639px) {
      .grid {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas: "hero" "gaps" "crit" "threats" "effort" "budget" "quad" "heat" "rings" "funnel" "kill" "domains";
      }
      .intro { margin-top: 0; }
      .hello { font: 600 17px/1.3 var(--cq-font-sans); }
      h1 { font: 600 24px/1.2 var(--cq-font-sans); }
    }

    .foot { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: var(--cq-s8) 0 var(--cq-s4); font: var(--cq-text-data); color: var(--cq-text-3); }
  `],
})
export class DashboardPageComponent {
  protected readonly ALL = ALL;
  protected readonly data = inject(DashboardDataService);
  protected readonly greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  })();
  protected readonly intelDate = this.data.intelDate;
  protected icon(d: string): string { return DOMAIN_META[d]?.icon ?? 'layers'; }
}
