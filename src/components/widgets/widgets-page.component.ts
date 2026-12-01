import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit, Type } from '@angular/core';
import { HourglassBackgroundComponent } from '../hourglass-background.component';
import { RiskDotGridComponent } from '../risk-dot-grid.component';
import { ExcelWidgetDataService, MatrixPoint } from '../../services/excel-widget-data.service';
import { Cyq3RCombinedDashboardComponent } from './cyq-3r-combined-dashboard.component';
import { SourceWidgetViewerComponent } from './source-widget-viewer.component';
import { ThreatExposureComponent } from './threat-exposure.component';
import { WidgetDefinition } from './widget-definition';

import { ImpactLikelihoodWidgetComponent } from './impact-likelihood-widget.component';
import { CostOfDoingNothingWidgetComponent } from './cost-of-doing-nothing-widget.component';
import { PriorityFocusWidgetComponent } from './priority-focus-widget.component';
import { ThreatRadarWidgetComponent } from './threat-radar-widget.component';
import { RemediationPlannerWidgetComponent } from './remediation-planner-widget.component';
import { MobilisationPlanWidgetComponent } from './mobilisation-plan-widget.component';
import { RiskRemovedResidualWidgetComponent } from './risk-removed-residual-widget.component';
import { CyqPerTechnologyContributionComponent } from './cyq-per-technology-contribution.component';
import { CyqRoadmapByEffortComponent } from './cyq-roadmap-by-effort.component';
import { CyqControlTypeMixComponent } from './cyq-control-type-mix.component';
import { CyqConfigCategoryPostureComponent } from './cyq-config-category-posture.component';
import { CyqFeaturePostureComponent } from './cyq-feature-posture.component';
import { CyqThreatCategoryCoverageComponent } from './cyq-threat-category-coverage.component';
import { CyqExposureSurfaceComponent } from './cyq-exposure-surface.component';
import { CyqEnforcePolicyTagCoverageComponent } from './cyq-enforce-policy-tag-coverage.component';
import { OpenGapsWidgetComponent } from './open-gaps-widget.component';
import { OpenRiskByCapabilityWidgetComponent } from './open-risk-by-capability-widget.component';
import { RiskBurnDownWidgetComponent } from './risk-burn-down-widget.component';
import { OperationalGapAnalysisWidgetComponent } from './operational-gap-analysis-widget.component';
import { RemediationRoadmapWidgetComponent } from './remediation-roadmap-widget.component';
import { UnifiedKillChainWidgetComponent } from './unified-kill-chain-widget.component';
import { CyqClassifierTagBreakdownComponent } from './cyq-classifier-tag-breakdown.component';
import { CyqDefenseRoleTagMixComponent } from './cyq-defense-role-tag-mix.component';
import { CyqQuotientTagDistributionComponent } from './cyq-quotient-tag-distribution.component';
import { CyqAttackTacticTagCoverageComponent } from './cyq-attack-tactic-tag-coverage.component';
import { CyqSkillPersonaTagDistributionComponent } from './cyq-skill-persona-tag-distribution.component';
import { CyqCoverageMatrixWidgetComponent } from './cyq-coverage-matrix-widget.component';

type WidgetComponent = Type<unknown>;

@Component({
  selector: 'app-widgets-page',
  standalone: true,
  imports: [
    CommonModule,
    RiskDotGridComponent,
    HourglassBackgroundComponent,
    SourceWidgetViewerComponent,
  ],
  template: `
    <div class="widgets-page-shell">
      <div class="widgets-bg-wrapper" aria-hidden="true">
        <app-risk-dot-grid></app-risk-dot-grid>
        <app-hourglass-background></app-hourglass-background>
        <div class="widgets-brain-bg"></div>
      </div>

      <div class="widgets-content" (click)="$event.stopPropagation()">
        <section class="picker-wrap">
          <button type="button" class="picker-button" (click)="toggleDropdown($event)">
            <span>{{ selectedWidget.name }}</span>
            <strong>{{ dropdownOpen ? 'Close' : 'Open' }}</strong>
          </button>

          <div class="dropdown-panel" *ngIf="dropdownOpen">
            <div class="dropdown-search">
              <input
                type="text"
                class="dropdown-search-input"
                placeholder="Search widgets or lens"
                [value]="dropdownQuery"
                (click)="$event.stopPropagation()"
                (input)="dropdownQuery = ($any($event.target).value || '')"
              >
            </div>
            <button
              type="button"
              class="dropdown-item"
              *ngFor="let widget of filteredWidgets"
              [class.active]="widget.id === selectedId"
              (click)="selectWidget(widget.id, $event)"
            >
              <strong>{{ widget.name }}</strong>
              <small>{{ widget.lens }}</small>
            </button>
            <div class="dropdown-empty" *ngIf="!filteredWidgets.length">
              No widgets match that search.
            </div>
          </div>
        </section>

        <section class="stage">
          <div class="stage-head" *ngIf="showStageHead">
            <div class="stage-title">{{ selectedWidget.name }}</div>
            <div class="stage-subtitle">{{ selectedWidget.lens }}</div>
          </div>

          <div
            class="stage-frame dark"
            [class.stage-frame-native]="!!selectedWidget.component"
          >
            <ng-container *ngIf="selectedWidget.component; else legacyWidget">
              <ng-container *ngComponentOutlet="selectedComponent; inputs: selectedWidgetInputs"></ng-container>
            </ng-container>
            <ng-template #legacyWidget>
              <app-source-widget-viewer [widget]="selectedWidget"></app-source-widget-viewer>
            </ng-template>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-height: calc(100vh - 120px);
      background: transparent;
    }

    .widgets-page-shell {
      position: relative;
      min-height: calc(100vh - 120px);
      overflow: hidden;
      background: transparent;
    }

    .widgets-bg-wrapper {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      z-index: 0;
    }

    .widgets-brain-bg {
      display: none;
    }

    .widgets-content {
      position: relative;
      z-index: 1;
      max-width: 1520px;
      margin: 0 auto;
      padding: 24px 24px 40px;
    }

    .picker-wrap {
      position: relative;
      max-width: 460px;
      margin-bottom: 18px;
    }

    .picker-button {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      padding: 14px 16px;
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 18px;
      background: transparent;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.35);
      color: #f5f7fb;
      cursor: pointer;
    }

    .picker-button span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 14px;
      font-weight: 700;
    }

    .picker-button strong {
      color: #0070B9;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: .08em;
      text-transform: uppercase;
    }

    .dropdown-panel {
      position: absolute;
      top: calc(100% + 10px);
      left: 0;
      right: 0;
      z-index: 10;
      max-height: 360px;
      overflow-y: auto;
      padding: 10px;
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 18px;
      background: rgba(5, 5, 5, 0.98);
      box-shadow: 0 22px 44px rgba(0, 0, 0, 0.7);
      backdrop-filter: blur(14px);
    }

    .dropdown-search {
      position: sticky;
      top: 0;
      z-index: 1;
      padding: 0 0 10px;
      background: rgba(5, 5, 5, 0.98);
    }

    .dropdown-search-input {
      width: 100%;
      padding: 12px 14px;
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.05);
      color: #f5f7fb;
      font: inherit;
      outline: none;
    }

    .dropdown-search-input::placeholder {
      color: #9bb5ce;
    }

    .dropdown-search-input:focus {
      border-color: #0070B9;
      box-shadow: 0 0 0 3px rgba(0, 112, 185, 0.18);
    }

    .dropdown-panel::-webkit-scrollbar {
      width: 10px;
    }

    .dropdown-panel::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.2);
      border-radius: 999px;
    }

    .dropdown-item {
      width: 100%;
      text-align: left;
      display: block;
      padding: 12px 14px;
      border: 0;
      border-radius: 14px;
      background: transparent;
      cursor: pointer;
    }

    .dropdown-item:hover,
    .dropdown-item.active {
      background: rgba(255, 255, 255, 0.08);
    }

    .dropdown-item strong {
      display: block;
      color: #ffffff;
      font-size: 15px;
    }

    .dropdown-item small {
      display: block;
      margin-top: 6px;
      color: #9bb5ce;
      font-size: 12px;
    }

    .dropdown-empty {
      padding: 12px 14px;
      color: #9bb5ce;
      font-size: 13px;
    }

    .stage-head {
      margin: 8px 0 12px;
      padding: 0 2px;
    }

    .stage-title {
      color: #0070B9;
      font-size: 18px;
      font-weight: 800;
      line-height: 1.2;
    }

    .stage-subtitle {
      color: #dbe8f7;
      font-size: 12px;
      font-weight: 600;
      margin-top: 4px;
    }

    .stage-frame {
      border: 0;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
      overflow: visible;
    }

    .stage-frame-native {
      border: 0;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
      overflow: visible;
    }

    @media (max-width: 900px) {
      .widgets-content {
        padding: 20px 16px 32px;
      }

      .picker-wrap {
        max-width: none;
      }
    }
  `]
})
export class WidgetsPageComponent {
  protected dropdownOpen = false;
  protected dropdownQuery = '';
  protected selectedId = 'threat-exposure';

  protected readonly widgets: WidgetDefinition[] = [
    {
      id: '3-rs-combined-dashboard',
      name: "3 R's combined dashboard",
      type: 'CyQ section',
      lens: 'CyQ Network Security',
      summary: 'Combined executive posture view.',
      component: Cyq3RCombinedDashboardComponent,
    },
    {
      id: 'threat-exposure',
      name: 'Threat Exposure',
      type: 'CyQ section',
      lens: 'Threat Exposure v42',
      summary: 'Threat exposure dashboard.',
      component: ThreatExposureComponent,
    },
    {
      id: 'unified-kill-chain',
      name: 'UKC(unified kill chain)',
      displayName: 'UKC (Unified Kill Chain)',
      type: 'UKC Attack & Defence Matrix',
      lens: 'UKC v42',
      summary: '18-phase Unified Kill Chain matrix with 3-cycle attack progression and defence coverage.',
      component: UnifiedKillChainWidgetComponent,
    },
    {
      id: 'open-risk-impact-likelihood',
      name: 'Impact x likelihood',
      type: 'Bubble risk matrix',
      lens: 'Executive v60',
      summary: 'Excel-backed impact-versus-likelihood graph and detail panel.',
      component: ImpactLikelihoodWidgetComponent,
    },
    {
      id: 'cost-of-doing-nothing',
      name: 'Cost of Doing Nothing',
      type: 'Risk Compounding Analysis',
      lens: 'Executive v60',
      summary: 'Dynamic compounding risk trajectory model comparing inaction vs remediation timelines.',
      component: CostOfDoingNothingWidgetComponent,
    },
    {
      id: 'priority-where-to-focus',
      name: 'Priority — Where to focus',
      type: 'Risk x Effort Matrix',
      lens: 'Executive v60',
      summary: 'Actionable priority quadrant (Quick Wins, Big Bets, Low-Hanging, Backlog) with engine & work heatmaps.',
      component: PriorityFocusWidgetComponent,
    },
    {
      id: 'live-threats-matched-gaps',
      name: 'Live threats — matched to our gaps',
      type: 'Threat radar plot',
      lens: 'Executive v60',
      summary: 'Dynamic 360° Threat Radar sweep and correlated gap explanation panel.',
      component: ThreatRadarWidgetComponent,
    },
    {
      id: 'remediation-planner',
      name: 'Remediation planner',
      type: 'Worksheet & Dashboard',
      lens: 'Executive v60',
      summary: 'Interactive remediation planner worksheet and executive dashboard with Bill of Work, Capex BOM, and Team Capacity.',
      component: RemediationPlannerWidgetComponent,
    },
    {
      id: 'mobilisation-plan',
      name: 'The Mobilisation Plan',
      type: 'Executive planning',
      lens: 'Executive v60',
      summary: 'Executive budget mobilisation plan comparing in-house fixes vs budget-dependent initiatives.',
      component: MobilisationPlanWidgetComponent,
    },
    {
      id: 'risk-removed-vs-residual',
      name: 'Risk removed vs residual',
      type: 'Stacked bar & resourcing',
      lens: 'Executive v60',
      summary: 'Stacked visual showing risk points eliminated vs lingering exposure with green-orange-red man-days breakdown.',
      component: RiskRemovedResidualWidgetComponent,
    },
    {
      id: 'per-technology-contribution',
      name: 'Per-technology contribution',
      type: 'Tornado bar chart',
      lens: 'CyQ Network Security',
      summary: 'Who carries the domain, who drags — posture score uplift and drag per technology domain.',
      component: CyqPerTechnologyContributionComponent,
    },
    {
      id: 'roadmap-by-effort',
      name: 'Roadmap by effort',
      type: 'Stat cards',
      lens: 'CyQ Network Security',
      summary: 'Sequence the work — remediation milestones partitioned by effort categories.',
      component: CyqRoadmapByEffortComponent,
    },
    {
      id: 'control-type-mix',
      name: 'Control-type mix',
      type: 'Donut chart',
      lens: 'CyQ Network Security',
      summary: 'Config-fixable vs governance — distribution of Technology, Process, and Policy controls.',
      component: CyqControlTypeMixComponent,
    },
    {
      id: 'config-category-posture',
      name: 'Config-category posture',
      type: 'Bar chart',
      lens: 'CyQ Network Security',
      summary: 'Pass rate by configuration category area.',
      component: CyqConfigCategoryPostureComponent,
    },
    {
      id: 'feature-posture',
      name: 'Feature posture',
      type: 'Bar chart',
      lens: 'CyQ Network Security',
      summary: 'Pass rate by feature area based on zero and non-zero control scores.',
      component: CyqFeaturePostureComponent,
    },
    {
      id: 'threat-category-coverage',
      name: 'Threat category coverage',
      type: 'Bar chart',
      lens: 'CyQ Network Security',
      summary: 'Coverage by active threat category.',
      component: CyqThreatCategoryCoverageComponent,
    },
    {
      id: 'exposure-surface',
      name: 'Exposure surface',
      type: 'Bar chart',
      lens: 'CyQ Network Security',
      summary: 'Surface exposure breakdown by path (External, Partner, Internal).',
      component: CyqExposureSurfaceComponent,
    },
    {
      id: 'enforce-policy-tag-coverage',
      name: 'Enforce policy tag coverage',
      type: 'Bar chart',
      lens: 'CyQ Network Security',
      summary: 'Coverage breakdown for enforce policy tags.',
      component: CyqEnforcePolicyTagCoverageComponent,
    },
    {
      id: 'open-maps',
      name: 'Open gaps',
      type: 'Gap inventory & audit',
      lens: 'Executive v60',
      summary: 'Filterable inventory of open audit gaps across enterprise defense controls with remediation guidance.',
      component: OpenGapsWidgetComponent,
    },
    {
      id: 'open-risk-by-capability',
      name: 'Open risk by capability - free to fix vs needs budget',
      type: 'Segmented horizontal bar chart',
      lens: 'Executive v60',
      summary: 'Capability split bars illustrating free-to-fix in-house work versus budget-dependent initiatives.',
      component: OpenRiskByCapabilityWidgetComponent,
    },
    {
      id: 'risk-burn-down',
      name: 'Executive Gap Analysis',
      type: 'Executive gap analysis & burn-down',
      lens: 'Remediation v35',
      summary: 'Executive gap analysis with cost of remediation and prioritization strategy.',
      component: RiskBurnDownWidgetComponent,
    },
    {
      id: 'operational-gap-analysis',
      name: 'Operational Gap Analysis',
      type: 'Operational gap analysis & skill matrix',
      lens: 'Remediation v35',
      summary: 'Operational gap analysis with domain selection, cost, prioritization strategy, effort, skill level division, and config category effort.',
      component: OperationalGapAnalysisWidgetComponent,
    },
    {
      id: 'remediation-roadmap',
      name: 'Remediation roadmap',
      type: 'Prioritized gap list',
      lens: 'Remediation v35',
      summary: 'Sequenced remediation roadmap across all controls with effort categories, skill levels, CLI & GUI fix guidance, and compliance.',
      component: RemediationRoadmapWidgetComponent,
    },
    {
      id: 'classifier-tag-breakdown',
      name: 'Classifier tag breakdown',
      type: 'Classification Heatmap',
      lens: 'CyQ Network Security',
      summary: 'Breakdown of controls across Core, Advanced, and Foundational classifier tags.',
      component: CyqClassifierTagBreakdownComponent,
    },
    {
      id: 'defense-role-tag-mix',
      name: 'Defense Role tag mix',
      type: 'Tag mix donut chart',
      lens: 'CyQ Network Security',
      summary: 'Distribution and coverage across Preventive, Detective, Telemetry & Logging, Responsive, and Recovery defense roles.',
      component: CyqDefenseRoleTagMixComponent,
    },
    {
      id: 'cyq-quotient-tag-distribution',
      name: 'CyQ quotient tag distribution',
      type: 'Radar & posture split',
      lens: 'CyQ Network Security',
      summary: 'Spider radar distribution and posture scores across CyQ quotient assessment tags.',
      component: CyqQuotientTagDistributionComponent,
    },
    {
      id: 'attack-tactic-tag-coverage',
      name: 'ATT&CK tactic tag coverage',
      type: 'Matrix coverage',
      lens: 'CyQ Network Security',
      summary: 'Pass rates and control volumes across enterprise ATT&CK tactic tags.',
      component: CyqAttackTacticTagCoverageComponent,
    },
    {
      id: 'skill-persona-tag-distribution',
      name: 'Skill / persona tag distribution',
      type: 'Skill tier donut & table',
      lens: 'CyQ Network Security',
      summary: 'Distribution of open gap remediation responsibilities across L1, L2, and L3 technical skill tiers directly from DB.',
      component: CyqSkillPersonaTagDistributionComponent,
    },
    {
      id: 'cyq-coverage-matrix',
      name: 'CyQ Coverage & Score Matrix',
      displayName: 'CyQ Coverage & Score Matrix (ATT&CK / D3FEND / Mitigations / Data Components)',
      type: 'ATT&CK & D3FEND Matrix',
      lens: 'MITRE Framework v18/v19',
      summary: 'Unified interactive matrix mapping enterprise controls across ATT&CK, D3FEND, Mitigations, Data Components, DAO, SIEM vs EDR, and Detection Chains.',
      component: CyqCoverageMatrixWidgetComponent,
      inputs: {
        defaultTab: 'ATT&CK',
        customTitle: 'CyQ Coverage & Score Matrix',
        customTag: 'ATT&CK & D3FEND Matrix',
      },
    },
    {
      id: 'what-we-can-do-now',
      name: 'What we can do now',
      type: 'Planning cards',
      lens: 'Executive v60',
      summary: 'Original executive planning card for fixes achievable with existing resources.',
      sourceFile: 'CyQ_Executive_v60 (1).html',
      selectors: ['.pcard.pcnow'],
    },
    {
      id: 'what-needs-budget',
      name: 'What needs budget',
      type: 'Planning cards',
      lens: 'Executive v60',
      summary: 'Original executive planning card for budget-dependent work.',
      sourceFile: 'CyQ_Executive_v60 (1).html',
      selectors: ['.pcard.pcbud'],
    },
  ];

  @HostListener('document:click')
  protected handleDocumentClick(): void {
    this.dropdownOpen = false;
  }

  protected toggleDropdown(event: Event): void {
    event.stopPropagation();
    this.dropdownOpen = !this.dropdownOpen;
  }

  protected selectWidget(id: string, event: Event): void {
    event.stopPropagation();
    this.selectedId = id;
    this.dropdownOpen = false;
    this.dropdownQuery = '';
  }

  protected get selectedWidget(): WidgetDefinition {
    return this.widgets.find(widget => widget.id === this.selectedId) ?? this.widgets[0];
  }

  protected get selectedComponent(): WidgetComponent | null {
    return (this.selectedWidget.component as WidgetComponent | undefined) ?? null;
  }

  protected get selectedWidgetInputs(): Record<string, unknown> {
    return this.selectedWidget.inputs ?? {};
  }

  protected get filteredWidgets(): WidgetDefinition[] {
    const query = this.dropdownQuery.trim().toLowerCase();
    if (!query) {
      return this.widgets;
    }

    return this.widgets.filter(widget =>
      widget.name.toLowerCase().includes(query) ||
      (widget.displayName && widget.displayName.toLowerCase().includes(query)) ||
      widget.lens.toLowerCase().includes(query) ||
      widget.type.toLowerCase().includes(query)
    );
  }

  protected get showStageHead(): boolean {
    return this.selectedWidget.id === '3-rs-combined-dashboard';
  }
}
