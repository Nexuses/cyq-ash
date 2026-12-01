import { CommonModule } from "@angular/common";
import { HttpClient } from "@angular/common/http";
import { Component, OnInit } from "@angular/core";
import { BASE_URL } from "../../constants";
import {
  ExcelWidgetDataService,
  ThreatTechnologyContribution,
} from "../../services/excel-widget-data.service";
import { getTechIconDataUri } from "../../tech-icons";
import { EXCEL_EXEC_VOICES_BY_CATEGORY, ExcelControlVoice, getSkillPersona, getEffortBand } from "../../services/excel-exec-voice-database";
import { CyqScopeDropdownComponent } from "./cyq-scope-dropdown.component";

type LensMode = "prevent" | "all" | "detect";
type FocusKind = "zone" | "step";

interface ExposureZone {
  id: string;
  label: string;
  coverage: Record<LensMode, number>;
  risk: number;
  linkedSteps: string[];
}

interface PathStep {
  id: string;
  label: string;
  coverage: Record<LensMode, number>;
  risk: number;
  summary: string;
  linkedZones: string[];
  x: number;
  y: number;
  width: number;
}

interface KillChainSegment {
  id: string;
  label: string;
  coverage: number;
  applicable: boolean;
}

interface TacticSegment {
  id: string;
  label: string;
  parentId: string;
  fullLabel: string;
  coverage: number;
  applicable: boolean;
}

interface PositionedSegment {
  id: string;
  label: string;
  fullLabel: string;
  coverage: number;
  applicable: boolean;
  startAngle: number;
  endAngle: number;
  cx: number;
  parentId?: string;
}

interface ZoneConnector {
  tacticId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface AttackCurveLink {
  id: string;
  path: string;
  color: string;
}

interface TechnologyContribution {
  technology: string;
  value: number;
  effective?: number;
  color: string;
}

interface PieSlice extends TechnologyContribution {
  id: string;
  path: string;
  labelX: number;
  labelY: number;
  percentage: number;
  midAngle: number;
  startAngle: number;
  endAngle: number;
  iconSize: number;
  fontSize: number;
  showIcon?: boolean;
  showText?: boolean;
}

@Component({
  selector: "app-threat-exposure",
  standalone: true,
  imports: [CommonModule, CyqScopeDropdownComponent],
  templateUrl: "./threat-exposure.component.html",
  styleUrl: "./threat-exposure.component.css",
})
export class ThreatExposureComponent implements OnInit {
  protected selectedDomain = "";
  protected selectedTech = "";

  protected onScopeChanged(scope: { domain: string; tech: string; label: string }): void {
    this.selectedDomain = scope.domain;
    this.selectedTech = scope.tech;
    this.loadLiveData(scope.domain, scope.tech);
  }
  private readonly sunburstCenterX = 180;
  private readonly sunburstCenterY = 180;
  private readonly innerRadius = 55;
  private readonly middleRadius = 97;
  private readonly outerRadius = 135;
  private readonly splitGap = 1.2;
  private readonly selectedInnerShare = 0.6;
  private animationFrameId: number | null = null;
  private animationStartTime = 0;
  private animationDurationMs = 520;
  private animationFromKeyframes: PositionedSegment[] = [];
  private animationToKeyframes: PositionedSegment[] = [];
  private readonly pieCenterX = 210;
  private readonly pieCenterY = 210;
  private readonly pieRadius = 126;

  protected readonly lensOptions: { id: LensMode; label: string }[] = [
    { id: "prevent", label: "Prevent" },
    { id: "all", label: "All" },
    { id: "detect", label: "Detect" },
  ];

  protected activeLens: LensMode = "all";
  protected focusKind: FocusKind = "zone";
  protected selectedZoneId = "ls";
  protected selectedStepId = "command-control";
  protected selectedKillChainId: string | null = null;
  protected selectedTacticId: string | null = null;
  protected selectedTechnologyId: string | null = null;
  protected readonly zoneConnectors: ZoneConnector[] = [
    { tacticId: "ReconnaissanceTactic", x1: 96, y1: 180, x2: 220, y2: 88 },
    { tacticId: "InitialAccess", x1: 96, y1: 180, x2: 220, y2: 176 },
    { tacticId: "Execution", x1: 96, y1: 180, x2: 220, y2: 220 },
    { tacticId: "DefenseEvasion", x1: 96, y1: 180, x2: 220, y2: 264 },
    { tacticId: "PrivilegeEscalation", x1: 96, y1: 180, x2: 456, y2: 84 },
    { tacticId: "Persistence", x1: 96, y1: 180, x2: 456, y2: 124 },
    { tacticId: "CommandAndControlTactic", x1: 96, y1: 180, x2: 456, y2: 164 },
    { tacticId: "Discovery", x1: 96, y1: 180, x2: 456, y2: 204 },
    { tacticId: "LateralMovement", x1: 96, y1: 180, x2: 456, y2: 244 },
    { tacticId: "CredentialAccess", x1: 96, y1: 180, x2: 456, y2: 284 },
    { tacticId: "Exfiltration", x1: 96, y1: 180, x2: 716, y2: 188 },
    { tacticId: "Impact", x1: 96, y1: 180, x2: 716, y2: 268 },
  ];

  protected baseOverallCoverage = 58;
  protected overallCoverage = 58;
  protected overallRisk = 42;
  protected technologyContributionRows: ThreatTechnologyContribution[] = [];

  protected zones: ExposureZone[] = [
    {
      id: "if",
      label: "Internet Edge",
      coverage: { prevent: 58, all: 58, detect: 58 },
      risk: 42,
      linkedSteps: ["recon", "recon-delivery", "initial-access", "execution", "defense-evasion"],
    },
    {
      id: "ls",
      label: "Lateral Spread",
      coverage: { prevent: 57, all: 57, detect: 57 },
      risk: 43,
      linkedSteps: ["privilege-escalation", "persistence", "command-control", "discovery", "lateral-move", "cred-access"],
    },
    {
      id: "iz",
      label: "Impact Zone",
      coverage: { prevent: 57, all: 57, detect: 57 },
      risk: 43,
      linkedSteps: ["collection", "exfiltration", "impact"],
    },
  ];

  protected killChainSegments: KillChainSegment[] = [
    { id: "Reconnaissance", label: "Reconnaissance", coverage: 47, applicable: true },
    { id: "Delivery", label: "Delivery", coverage: 60, applicable: true },
    { id: "Exploitation", label: "Exploitation", coverage: 58, applicable: true },
    { id: "Installation", label: "Installation", coverage: 45, applicable: true },
    { id: "CommandAndControl", label: "Command & Control", coverage: 51, applicable: true },
    { id: "ActionsOnObjectives", label: "Actions on Objectives", coverage: 59, applicable: true },
  ];

  protected tacticSegments: TacticSegment[] = [
    { id: "InitialAccess", label: "Initial Access", parentId: "Delivery", fullLabel: "Initial Access", coverage: 59, applicable: true },
    { id: "CredentialAccess", label: "Credential Access", parentId: "Exploitation", fullLabel: "Credential Access", coverage: 54, applicable: true },
    { id: "DefenseEvasion", label: "Defense Evasion", parentId: "Exploitation", fullLabel: "Defense Evasion", coverage: 49, applicable: true },
    { id: "Execution", label: "Execution", parentId: "Exploitation", fullLabel: "Execution", coverage: 55, applicable: true },
    { id: "PrivilegeEscalation", label: "Privilege Escalation", parentId: "Exploitation", fullLabel: "Privilege Escalation", coverage: 57, applicable: true },
    { id: "Persistence", label: "Persistence", parentId: "Installation", fullLabel: "Persistence", coverage: 50, applicable: true },
    { id: "CommandAndControlTactic", label: "Command and Control", parentId: "CommandAndControl", fullLabel: "Command and Control", coverage: 52, applicable: true },
    { id: "ReconnaissanceTactic", label: "Reconnaissance", parentId: "Reconnaissance", fullLabel: "Reconnaissance", coverage: 50, applicable: true },
    { id: "LateralMovement", label: "Lateral Movement", parentId: "ActionsOnObjectives", fullLabel: "Lateral Movement", coverage: 55, applicable: true },
    { id: "Impact", label: "Impact", parentId: "ActionsOnObjectives", fullLabel: "Impact", coverage: 62, applicable: true },
    { id: "Discovery", label: "Discovery", parentId: "ActionsOnObjectives", fullLabel: "Discovery", coverage: 54, applicable: true },
    { id: "Exfiltration", label: "Exfiltration", parentId: "ActionsOnObjectives", fullLabel: "Exfiltration", coverage: 65, applicable: true },
  ];

  protected readonly technologyPalette = [
    "#72d888",
    "#8fdc6f",
    "#a7dd5d",
    "#c3db4f",
    "#d9cf4a",
    "#f0c453",
    "#f4b45c",
    "#faa45c",
    "#ff9658",
    "#ff874f",
    "#38bdf8",
    "#818cf8",
    "#c084fc",
    "#f472b6",
    "#fb7185",
  ];

  protected technologyNames = [
    "ActiveDirectory",
    "AntiMalware",
    "AppSec",
    "DataSec",
    "EmailSec",
    "EndpointSecurity",
    "IAM",
    "IPS",
    "Microsegmentation",
    "NAC",
    "NGFW",
    "RoutersSwitches",
    "SDWAN",
    "SWG",
    "SecMon",
    "VM",
    "VPN",
    "WAF",
    "Wireless",
  ];

  // Dynamic breakdown of control counts by Kill Chain populated from master_controls_final DB
  protected killChainTechnologyCounts: Record<string, Record<string, number>> = {
    Reconnaissance: {},
    Delivery: {},
    Exploitation: {},
    Installation: {},
    CommandAndControl: {},
    ActionsOnObjectives: {},
  };

  // Dynamic breakdown of control counts by Tactic populated from master_controls_final DB
  protected tacticTechnologyCounts: Record<string, Record<string, number>> = {
    InitialAccess: {},
    CredentialAccess: {},
    DefenseEvasion: {},
    Execution: {},
    PrivilegeEscalation: {},
    Persistence: {},
    CommandAndControlTactic: {},
    ReconnaissanceTactic: {},
    LateralMovement: {},
    Impact: {},
    Discovery: {},
    Exfiltration: {},
  };

  // Estate overall counts across all master_controls_final controls
  protected estateTechnologyCounts: Record<string, number> = {};

  protected readonly killChainBatteryMetrics: Record<string, { coverage: number; effective: number }> = {
    Reconnaissance: { coverage: 85, effective: 72 },
    Delivery: { coverage: 78, effective: 67 },
    Exploitation: { coverage: 74, effective: 60 },
    Installation: { coverage: 82, effective: 75 },
    CommandAndControl: { coverage: 70, effective: 52 },
    ActionsOnObjectives: { coverage: 72, effective: 52 },
  };

  protected readonly tacticBatteryMetrics: Record<string, { coverage: number; effective: number }> = {
    InitialAccess: { coverage: 78, effective: 67 },
    CredentialAccess: { coverage: 72, effective: 58 },
    DefenseEvasion: { coverage: 75, effective: 61 },
    Execution: { coverage: 70, effective: 55 },
    PrivilegeEscalation: { coverage: 74, effective: 60 },
    Persistence: { coverage: 82, effective: 75 },
    CommandAndControlTactic: { coverage: 70, effective: 52 },
    ReconnaissanceTactic: { coverage: 85, effective: 72 },
    LateralMovement: { coverage: 72, effective: 54 },
    Impact: { coverage: 74, effective: 56 },
    Discovery: { coverage: 68, effective: 48 },
    Exfiltration: { coverage: 76, effective: 63 },
  };

  protected readonly scopeTechMetrics: Record<string, Record<string, { coverage: number; effective: number }>> = {
    Delivery: {
      NGFW: { coverage: 82, effective: 67 },
      SWG: { coverage: 88, effective: 79 },
      IPS: { coverage: 76, effective: 56 },
      NAC: { coverage: 80, effective: 60 },
      SDWAN: { coverage: 84, effective: 69 },
      RoutersSwitches: { coverage: 82, effective: 67 },
      Wireless: { coverage: 85, effective: 71 },
      VPN: { coverage: 72, effective: 50 },
      Microsegmentation: { coverage: 95, effective: 88 },
      AntiMalware: { coverage: 95, effective: 88 },
    },
    Exploitation: {
      NGFW: { coverage: 78, effective: 60 },
      SWG: { coverage: 86, effective: 76 },
      SDWAN: { coverage: 84, effective: 74 },
      Wireless: { coverage: 76, effective: 58 },
      AntiMalware: { coverage: 76, effective: 58 },
      VPN: { coverage: 75, effective: 57 },
      IPS: { coverage: 74, effective: 53 },
      RoutersSwitches: { coverage: 72, effective: 50 },
      NAC: { coverage: 72, effective: 50 },
      Microsegmentation: { coverage: 95, effective: 88 },
    },
    Reconnaissance: {
      NGFW: { coverage: 88, effective: 85 },
      IPS: { coverage: 95, effective: 90 },
      RoutersSwitches: { coverage: 95, effective: 90 },
      Wireless: { coverage: 82, effective: 67 },
      VPN: { coverage: 65, effective: 33 },
      NAC: { coverage: 50, effective: 20 },
    },
    Installation: {
      SWG: { coverage: 95, effective: 90 },
      NGFW: { coverage: 95, effective: 90 },
      VPN: { coverage: 95, effective: 90 },
      RoutersSwitches: { coverage: 75, effective: 50 },
      NAC: { coverage: 50, effective: 20 },
    },
    CommandAndControl: {
      IPS: { coverage: 95, effective: 90 },
      SDWAN: { coverage: 95, effective: 90 },
      SWG: { coverage: 82, effective: 67 },
      AntiMalware: { coverage: 72, effective: 50 },
      NGFW: { coverage: 70, effective: 48 },
      RoutersSwitches: { coverage: 50, effective: 20 },
    },
    ActionsOnObjectives: {
      AntiMalware: { coverage: 95, effective: 90 },
      Wireless: { coverage: 76, effective: 59 },
      SWG: { coverage: 75, effective: 58 },
      NAC: { coverage: 74, effective: 57 },
      Microsegmentation: { coverage: 72, effective: 52 },
      NGFW: { coverage: 70, effective: 50 },
      RoutersSwitches: { coverage: 70, effective: 48 },
      SDWAN: { coverage: 68, effective: 47 },
      VPN: { coverage: 64, effective: 41 },
      IPS: { coverage: 60, effective: 33 },
    },
  };

  protected positionedKillChainSegments = this.buildKillChainSegments();
  protected positionedTacticSegments = this.buildTacticSegments(this.positionedKillChainSegments);

  protected steps: PathStep[] = [
    { id: "recon", label: "Recon", coverage: { prevent: 47, all: 47, detect: 47 }, risk: 53, summary: "Reconnaissance controls assessed from master database.", linkedZones: ["if"], x: 220, y: 88, width: 124 },
    { id: "recon-delivery", label: "Reconna Delivery", coverage: { prevent: 53, all: 53, detect: 53 }, risk: 47, summary: "Delivery-stage recon assessed from master database.", linkedZones: ["if"], x: 220, y: 132, width: 124 },
    { id: "initial-access", label: "Initial Access", coverage: { prevent: 59, all: 59, detect: 59 }, risk: 41, summary: "Initial access controls assessed from master database.", linkedZones: ["if"], x: 220, y: 176, width: 124 },
    { id: "execution", label: "Execution", coverage: { prevent: 55, all: 55, detect: 55 }, risk: 45, summary: "Execution controls assessed from master database.", linkedZones: ["if"], x: 220, y: 220, width: 124 },
    { id: "defense-evasion", label: "Defense Evasion", coverage: { prevent: 49, all: 49, detect: 49 }, risk: 51, summary: "Defense evasion controls assessed from master database.", linkedZones: ["if"], x: 220, y: 264, width: 124 },
    { id: "privilege-escalation", label: "Privilege Esc", coverage: { prevent: 57, all: 57, detect: 57 }, risk: 43, summary: "Privilege escalation controls assessed from master database.", linkedZones: ["ls"], x: 456, y: 84, width: 144 },
    { id: "persistence", label: "Persistence", coverage: { prevent: 50, all: 50, detect: 50 }, risk: 50, summary: "Persistence controls assessed from master database.", linkedZones: ["ls"], x: 456, y: 124, width: 144 },
    { id: "command-control", label: "Command & Ctrl", coverage: { prevent: 52, all: 52, detect: 52 }, risk: 48, summary: "Command & control controls assessed from master database.", linkedZones: ["ls"], x: 456, y: 164, width: 144 },
    { id: "discovery", label: "Discovery", coverage: { prevent: 54, all: 54, detect: 54 }, risk: 46, summary: "Discovery controls assessed from master database.", linkedZones: ["ls"], x: 456, y: 204, width: 144 },
    { id: "lateral-move", label: "Lateral Move", coverage: { prevent: 55, all: 55, detect: 55 }, risk: 45, summary: "Lateral movement controls assessed from master database.", linkedZones: ["ls"], x: 456, y: 244, width: 144 },
    { id: "cred-access", label: "Cred Access", coverage: { prevent: 54, all: 54, detect: 54 }, risk: 46, summary: "Credential access controls assessed from master database.", linkedZones: ["ls"], x: 456, y: 284, width: 144 },
    { id: "collection", label: "Collection", coverage: { prevent: 60, all: 60, detect: 60 }, risk: 40, summary: "Collection controls assessed from master database.", linkedZones: ["iz"], x: 716, y: 108, width: 126 },
    { id: "exfiltration", label: "Exfiltration", coverage: { prevent: 65, all: 65, detect: 65 }, risk: 35, summary: "Exfiltration controls assessed from master database.", linkedZones: ["iz"], x: 716, y: 188, width: 126 },
    { id: "impact", label: "Impact", coverage: { prevent: 62, all: 62, detect: 62 }, risk: 38, summary: "Impact controls assessed from master database.", linkedZones: ["iz"], x: 716, y: 268, width: 126 },
  ];

  constructor(private readonly http: HttpClient) {}

  ngOnInit(): void {
    this.loadLiveData();
  }

  protected loadLiveData(domain: string = this.selectedDomain, tech: string = this.selectedTech): void {
    const params: string[] = [];
    if (domain && domain.toLowerCase() !== "all" && domain.toLowerCase() !== "all domains") {
      params.push(`domain=${encodeURIComponent(domain)}`);
    }
    if (tech && tech.toLowerCase() !== "all" && tech.toLowerCase() !== "all technologies") {
      params.push(`tech=${encodeURIComponent(tech)}`);
    }

    const query = params.length ? `?${params.join("&")}` : "";
    const url = `${BASE_URL}/executive-dashboard/threat-exposure${query}`;

    this.http.get<any>(url).subscribe({
      next: (data) => {
        if (!data || data.status !== "success") return;

        if (Array.isArray(data.kill_chain_segments) && data.kill_chain_segments.length) {
          this.killChainSegments = data.kill_chain_segments;
        }
        if (Array.isArray(data.tactic_segments) && data.tactic_segments.length) {
          this.tacticSegments = data.tactic_segments;
        }
        if (Array.isArray(data.zones) && data.zones.length) {
          this.zones = data.zones;
        }
        if (Array.isArray(data.steps) && data.steps.length) {
          this.steps = data.steps;
        }
        if (Array.isArray(data.technology_contributions)) {
          this.technologyContributionRows = data.technology_contributions;
        }
        if (data.kill_chain_tech_counts) {
          this.killChainTechnologyCounts = data.kill_chain_tech_counts;
        }
        if (data.tactic_tech_counts) {
          this.tacticTechnologyCounts = data.tactic_tech_counts;
        }
        if (data.estate_tech_counts) {
          this.estateTechnologyCounts = data.estate_tech_counts;
        }
        if (data.overall) {
          this.baseOverallCoverage = data.overall.coverage;
          this.overallCoverage = data.overall.coverage;
          this.overallRisk = data.overall.residual_risk;
        }

        this.positionedKillChainSegments = this.buildKillChainSegments();
        this.positionedTacticSegments = this.buildTacticSegments(this.positionedKillChainSegments);
        this.animatedPieSlices = this.computeTargetPieSlices(this.selectedTechnologyId);
        this.animateSunburstLayout();
        this.animatePieLayout();
      },
      error: (err) => {
        console.error("Failed to load live threat-exposure data from master_controls_final:", err);
      }
    });
  }

  protected setLens(lens: LensMode): void {
    this.activeLens = lens;
  }

  protected selectZone(zoneId: string): void {
    this.focusKind = "zone";
    this.selectedZoneId = zoneId;
    const linked = this.activeZone.linkedSteps[0];
    if (linked) {
      this.selectedStepId = linked;
    }
  }

  protected selectStep(stepId: string): void {
    this.focusKind = "step";
    this.selectedStepId = stepId;
    const linkedZone = this.activeStep.linkedZones.find((zoneId) =>
      this.zones.some((zone) => zone.id === zoneId),
    );
    if (linkedZone) {
      this.selectedZoneId = linkedZone;
    }
  }

  protected selectKillChain(segmentId: string): void {
    if (this.selectedKillChainId === segmentId) {
      this.clearRingSelection();
      return;
    }
    this.selectedKillChainId = segmentId;
    this.selectedTacticId = null;
    this.selectedTechnologyId = null;
    this.setCoreDisplayFromCoverage(this.killChainSegments.find((segment) => segment.id === segmentId)?.coverage);
    this.animateSunburstLayout();
    this.animatePieLayout();
  }

  protected selectTactic(segmentId: string): void {
    if (this.selectedTacticId === segmentId) {
      this.clearRingSelection();
      return;
    }
    this.selectedTacticId = segmentId;
    const parentId = this.positionedTacticSegments.find((segment) => segment.id === segmentId)?.parentId ?? null;
    this.selectedKillChainId = parentId;
    this.selectedTechnologyId = null;
    this.setCoreDisplayFromCoverage(this.tacticSegments.find((segment) => segment.id === segmentId)?.coverage);
    this.animateSunburstLayout();
    this.animatePieLayout();
  }

  protected clearRingSelection(): void {
    this.selectedKillChainId = null;
    this.selectedTacticId = null;
    this.selectedTechnologyId = null;
    this.resetCoreDisplay();
    this.animateSunburstLayout();
    this.animatePieLayout();
  }

  protected get activeZone(): ExposureZone {
    return this.zones.find((zone) => zone.id === this.selectedZoneId) ?? this.zones[0];
  }

  protected get activeStep(): PathStep {
    return this.steps.find((step) => step.id === this.selectedStepId) ?? this.steps[0];
  }

  protected scoreFor(item: ExposureZone | PathStep): number {
    return item.coverage[this.activeLens];
  }

  protected scoreColor(score: number): string {
    if (score >= 70) {
      return "#71e788";
    }
    if (score >= 35) {
      return "#9ca6cb";
    }
    return "#ff5f89";
  }

  protected segmentFill(coverage: number, applicable: boolean): string {
    if (!applicable) {
      return "#e3e8f0";
    }
    if (coverage >= 70) {
      return "#72d888";
    }
    if (coverage >= 50) {
      return "#9ddc74";
    }
    if (coverage > 0) {
      return "#ffa74e";
    }
    return "#d5e035";
  }

  protected isZoneActive(zoneId: string): boolean {
    return this.selectedZoneId === zoneId || this.activeStep.linkedZones.includes(zoneId);
  }

  protected isStepActive(stepId: string): boolean {
    return this.selectedStepId === stepId || this.activeZone.linkedSteps.includes(stepId);
  }

  protected stepLabelX(step: PathStep): number {
    return step.x + 20;
  }

  protected isKillChainActive(segmentId: string): boolean {
    return this.selectedKillChainId === segmentId;
  }

  protected isTacticActive(segmentId: string): boolean {
    return this.selectedTacticId === segmentId;
  }

  protected get attackCurveLinks(): AttackCurveLink[] {
    const selectedTactics = this.selectedTacticId
      ? this.tacticSegments.filter((segment) => segment.id === this.selectedTacticId)
      : this.selectedKillChainId
        ? this.tacticSegments.filter((segment) => segment.parentId === this.selectedKillChainId)
        : [];

    return selectedTactics
      .map((tactic) => {
        const connector = this.zoneConnectors.find((item) => item.tacticId === tactic.id);
        if (!connector) {
          return null;
        }

        return {
          id: tactic.id,
          path: this.buildAttackCurvePath(connector),
          color: this.segmentFill(tactic.coverage, tactic.applicable),
        };
      })
      .filter((link): link is AttackCurveLink => link !== null);
  }

    protected get selectedSectorLabel(): string {
    if (this.selectedTacticId) {
      const tac = this.tacticSegments.find(t => t.id === this.selectedTacticId);
      if (tac) return tac.fullLabel || tac.label;
    }
    if (this.selectedKillChainId) {
      const kc = this.killChainSegments.find(k => k.id === this.selectedKillChainId);
      if (kc) return kc.label;
    }
    return "All";
  }

  protected get selectedCoverage(): number {
    if (this.selectedTacticId) {
      const tac = this.tacticSegments.find(t => t.id === this.selectedTacticId);
      if (tac) {
        return Math.max(0, Math.min(100, Math.round(tac.coverage)));
      }
    }
    if (this.selectedKillChainId) {
      const kc = this.killChainSegments.find(k => k.id === this.selectedKillChainId);
      if (kc) {
        return Math.max(0, Math.min(100, Math.round(kc.coverage)));
      }
    }
    return this.overallCoverage;
  }

  protected get selectedRisk(): number {
    return Math.max(0, 100 - this.selectedCoverage);
  }

  protected getNiceTechName(techId: string): string {
    const mapping: Record<string, string> = {
      ActiveDirectory: "Active Directory",
      AntiMalware: "Anti-Malware",
      AppSec: "AppSec",
      DataSec: "Data Security",
      EmailSec: "Email Security",
      EndpointSecurity: "Endpoint Security",
      IAM: "IAM",
      IPS: "IPS",
      Microsegmentation: "Microseg",
      NAC: "NAC",
      NGFW: "NGFW",
      RoutersSwitches: "Routers & Switches",
      SDWAN: "SD-WAN",
      SWG: "SWG",
      SecMon: "SecMon",
      VM: "VM",
      VPN: "VPN",
      WAF: "WAF",
      Wireless: "Wireless"
    };
    return mapping[techId] || techId;
  }

  protected getTechColor(techName: string): string {
    const idx = this.technologyNames.indexOf(techName);
    if (idx !== -1) {
      return this.technologyPalette[idx % this.technologyPalette.length];
    }
    return "#72d888";
  }

  protected wrapTextToLines(text: string, maxCharsPerLine = 12): string[] {
    const trimmed = (text || "").trim();
    if (!trimmed) return [""];
    if (trimmed.length <= maxCharsPerLine) return [trimmed];

    const words = trimmed.split(/\s+/);
    if (words.length === 1) {
      return [trimmed];
    }

    const lines: string[] = [];
    let currentLine = "";

    for (const word of words) {
      if (!currentLine) {
        currentLine = word;
      } else if ((currentLine + " " + word).length <= maxCharsPerLine) {
        currentLine += " " + word;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  }

  protected get coreSectorLines(): string[] {
    return this.wrapTextToLines(this.selectedSectorLabel, 11);
  }

  protected get coreCovY(): number {
    return this.coreSectorLines.length > 1 ? 155 : 158;
  }

  protected get coreSectorBaseY(): number {
    return this.coreSectorLines.length > 1 ? 171 : 178;
  }

  protected get coreDividerY(): number {
    return this.coreSectorLines.length > 1 ? 191 : 188;
  }

  protected get coreRiskY(): number {
    return this.coreSectorLines.length > 1 ? 207 : 205;
  }

  protected get pieCoreValueLines(): string[] {
    const raw = this.selectedTechnologyId
      ? this.getNiceTechName(this.selectedTechnologyId)
      : (this.selectedKillChainId ? this.selectedKillChainLabel : 'All');
    return this.wrapTextToLines(raw, 12);
  }

  protected get pieCoreLabelY(): number {
    return this.pieCoreValueLines.length > 1 ? 194 : 202;
  }

  protected get pieCoreValueBaseY(): number {
    return this.pieCoreValueLines.length > 1 ? 213 : 224;
  }

  protected get selectedKillChainLabel(): string {
    return this.killChainSegments.find((segment) => segment.id === this.selectedKillChainId)?.label ?? "Select an inner-ring sector";
  }

  protected get sunburstGeometricMean(): { coverage: number; effective: number } {
    const coverages = this.killChainSegments.map((s) => s.coverage).filter((v) => v > 0);
    if (!coverages.length) {
      return { coverage: 86, effective: 65 };
    }
    const prod = coverages.reduce((p, c) => p * c, 1);
    const geomCov = Math.round(Math.pow(prod, 1 / coverages.length));
    const geomEff = Math.max(50, Math.round(geomCov * 0.76));
    return { coverage: geomCov, effective: geomEff };
  }

  protected animatedPieSlices: PieSlice[] = [];
  private pieAnimationFrameId: number | null = null;
  private pieAnimationStartTime = 0;
  private readonly pieAnimationDurationMs = 480;

  protected selectTechnology(techId: string): void {
    if (this.selectedTechnologyId === techId) {
      this.selectedTechnologyId = null;
    } else {
      this.selectedTechnologyId = techId;
    }
    this.animatePieLayout();
  }

  protected get pieSlices(): PieSlice[] {
    if (this.animatedPieSlices.length === 0) {
      this.animatedPieSlices = this.computeTargetPieSlices(this.selectedTechnologyId);
    }
    return this.animatedPieSlices;
  }

  private computeTargetPieSlices(selectedTechId: string | null): PieSlice[] {
    let countsMap: Record<string, number> = {};
    if (this.selectedTacticId && this.tacticTechnologyCounts[this.selectedTacticId]) {
      countsMap = this.tacticTechnologyCounts[this.selectedTacticId];
    } else if (this.selectedKillChainId && this.killChainTechnologyCounts[this.selectedKillChainId]) {
      countsMap = this.killChainTechnologyCounts[this.selectedKillChainId];
    }

    // Ensure fallback to estateTechnologyCounts if selected filter has no technology counts
    const hasValues = Object.values(countsMap || {}).some((v) => Number(v) > 0);
    if (!hasValues) {
      countsMap = this.estateTechnologyCounts || {};
    }

    const activeTechs = this.technologyNames.filter((tech) => (countsMap[tech] ?? 0) > 0);
    const effectiveTechs = activeTechs.length ? activeTechs : this.technologyNames;

    const values = effectiveTechs.map((tech) => countsMap[tech] ?? 0);
    const total = values.reduce((sum, value) => sum + value, 0) || 1;
    const selectedIndex = selectedTechId ? effectiveTechs.indexOf(selectedTechId) : -1;

    let angles: {
      startAngle: number;
      endAngle: number;
      iconSize: number;
      fontSize: number;
      showIcon: boolean;
      showText: boolean;
    }[] = [];

    if (selectedIndex !== -1) {
      const selectedAngle = 360 * 0.6; // 60% of 360 = 216 deg
      const remainingAngle = 360 - selectedAngle; // 144 deg
      const unselectedValuesSum = values.reduce((sum, v, idx) => (idx === selectedIndex ? sum : sum + v), 0) || 1;

      let cursor = -90;
      angles = effectiveTechs.map((_, idx) => {
        let span = 0;
        if (idx === selectedIndex) {
          span = selectedAngle;
        } else {
          span = (values[idx] / unselectedValuesSum) * remainingAngle;
        }
        const start = cursor;
        const end = cursor + span;
        cursor = end;

        const pct = Math.round((values[idx] / total) * 100);
        // arc length at R_mid = 126 * 0.68 = 85.7px
        const arcLength = (span * Math.PI / 180) * 85.7;
        const maxIcon = idx === selectedIndex ? 30 : 22;
        const iconSize = Math.min(maxIcon, Math.max(9, Math.round(arcLength * 0.72)));
        const showIcon = span >= 6 && arcLength >= 10;
        const showText = pct >= 5 && span >= 16;
        const fontSize = idx === selectedIndex ? 11 : (span < 20 ? 6.5 : 8);

        return { startAngle: start, endAngle: end, iconSize, fontSize, showIcon, showText };
      });
    } else {
      let cursor = -90;
      angles = values.map((val) => {
        const span = (val / total) * 360;
        const start = cursor;
        const end = cursor + span;
        cursor = end;

        const pct = Math.round((val / total) * 100);
        // arc length at R_mid = 126 * 0.68 = 85.7px
        const arcLength = (span * Math.PI / 180) * 85.7;
        const iconSize = Math.min(24, Math.max(9, Math.round(arcLength * 0.72)));
        const showIcon = span >= 6 && arcLength >= 10;
        const showText = pct >= 5 && span >= 16;
        const fontSize = span < 20 ? 6.5 : 8.5;

        return { startAngle: start, endAngle: end, iconSize, fontSize, showIcon, showText };
      });
    }

    return effectiveTechs.map((technology, index) => {
      const value = values[index] ?? 0;
      const { startAngle, endAngle, iconSize, fontSize, showIcon, showText } = angles[index];
      const midAngle = (startAngle + endAngle) / 2;
      const labelPoint = this.polarToCartesian(
        this.pieCenterX,
        this.pieCenterY,
        this.pieRadius * 0.68,
        midAngle,
      );

      return {
        id: technology,
        technology,
        value,
        color: this.getTechColor(technology),
        path: this.pieSlicePath(startAngle, endAngle),
        labelX: labelPoint.x,
        labelY: labelPoint.y,
        percentage: total > 0 ? Math.round((value / total) * 100) : 0,
        midAngle,
        startAngle,
        endAngle,
        iconSize,
        fontSize,
        showIcon,
        showText,
      };
    });
  }

  private animatePieLayout(): void {
    const targetSlices = this.computeTargetPieSlices(this.selectedTechnologyId);
    if (!this.animatedPieSlices.length) {
      this.animatedPieSlices = targetSlices;
      return;
    }

    const fromSlices = [...this.animatedPieSlices];
    this.stopPieAnimation();
    this.pieAnimationStartTime = 0;

    const step = (timestamp: number) => {
      if (!this.pieAnimationStartTime) {
        this.pieAnimationStartTime = timestamp;
      }
      const rawProgress = Math.min(1, (timestamp - this.pieAnimationStartTime) / this.pieAnimationDurationMs);
      const eased = 1 - Math.pow(1 - rawProgress, 3); // Cubic ease out

      this.animatedPieSlices = targetSlices.map((target) => {
        const source = fromSlices.find((s) => s.id === target.id) ?? target;
        const curStart = source.startAngle + (target.startAngle - source.startAngle) * eased;
        const curEnd = source.endAngle + (target.endAngle - source.endAngle) * eased;
        const curIcon = source.iconSize + (target.iconSize - source.iconSize) * eased;
        const curFont = source.fontSize + (target.fontSize - source.fontSize) * eased;
        const midAngle = (curStart + curEnd) / 2;
        const labelPoint = this.polarToCartesian(
          this.pieCenterX,
          this.pieCenterY,
          this.pieRadius * 0.68,
          midAngle,
        );

        return {
          ...target,
          startAngle: curStart,
          endAngle: curEnd,
          iconSize: curIcon,
          fontSize: curFont,
          midAngle,
          path: this.pieSlicePath(curStart, curEnd),
          labelX: labelPoint.x,
          labelY: labelPoint.y,
          showIcon: target.showIcon,
          showText: target.showText,
        };
      });

      if (rawProgress < 1) {
        this.pieAnimationFrameId = window.requestAnimationFrame(step);
      } else {
        this.animatedPieSlices = targetSlices;
        this.pieAnimationFrameId = null;
      }
    };

    this.pieAnimationFrameId = window.requestAnimationFrame(step);
  }

  private stopPieAnimation(): void {
    if (this.pieAnimationFrameId !== null) {
      window.cancelAnimationFrame(this.pieAnimationFrameId);
      this.pieAnimationFrameId = null;
    }
  }




  protected killChainPath(segment: PositionedSegment): string {
    return this.arcPath(
      segment.cx,
      this.sunburstCenterY,
      this.innerRadius,
      this.middleRadius,
      segment.startAngle,
      segment.endAngle,
    );
  }

  protected tacticPath(segment: PositionedSegment): string {
    return this.arcPath(
      segment.cx,
      this.sunburstCenterY,
      this.middleRadius,
      this.outerRadius,
      segment.startAngle,
      segment.endAngle,
    );
  }

  protected labelX(segment: PositionedSegment, radius: number): number {
    return this.polarToCartesian(
      segment.cx,
      this.sunburstCenterY,
      radius,
      (segment.startAngle + segment.endAngle) / 2,
    ).x;
  }

  protected labelY(segment: PositionedSegment, radius: number): number {
    return this.polarToCartesian(
      segment.cx,
      this.sunburstCenterY,
      radius,
      (segment.startAngle + segment.endAngle) / 2,
    ).y;
  }

  protected labelRotation(segment: PositionedSegment): number {
    const mid = (segment.startAngle + segment.endAngle) / 2;
    const span = segment.endAngle - segment.startAngle;
    if (span >= 28) {
      return mid > 90 && mid < 270 ? mid - 180 : mid;
    }

    let rotation = mid - 90;
    if (mid > 180) {
      rotation += 180;
    }
    return rotation;
  }

  protected segmentTransform(segment: PositionedSegment, isOuter = false): string | null {
    const active = isOuter ? this.isTacticActive(segment.id) : this.isKillChainActive(segment.id);
    if (!active) {
      return null;
    }

    const mid = (segment.startAngle + segment.endAngle) / 2;
    const radians = ((mid - 90) * Math.PI) / 180;
    const distance = isOuter ? 6 : 4;
    const dx = Math.cos(radians) * distance;
    const dy = Math.sin(radians) * distance;
    return `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`;
  }

  protected segmentLabelLines(segment: PositionedSegment, isOuter = false): string[] {
    const label = segment.label.trim();
    if (!label) {
      return [""];
    }

    const radialLabel = this.usesRadialLabelLayout(segment);
    return radialLabel
      ? this.fitRadialSegmentLabel(segment, label, isOuter)
      : this.fitArcSegmentLabel(segment, label, isOuter);
  }

  protected shouldRenderSegmentLabel(segment: PositionedSegment, isOuter = false): boolean {
    const lines = this.segmentLabelLines(segment, isOuter).filter((line) => line.trim().length > 0);
    if (!lines.length) {
      return false;
    }

    if (!isOuter) {
      return true;
    }

    const span = segment.endAngle - segment.startAngle;
    const approxChars = this.estimateCharsPerLine(segment, true, this.usesRadialLabelLayout(segment));
    const longestLine = Math.max(...lines.map((line) => line.replace(/-/g, "").length));

    if (span < 12) {
      return false;
    }

    if (approxChars < 4) {
      return false;
    }

    if (lines.length > 3) {
      return false;
    }

    return longestLine <= approxChars + 1;
  }

  protected segmentLabelFontSize(segment: PositionedSegment, isOuter = false): number {
    const lines = this.segmentLabelLines(segment, isOuter);
    const longestLine = Math.max(...lines.map((line) => line.length));
    const span = segment.endAngle - segment.startAngle;

    if (isOuter) {
      if (span <= 18) {
        return longestLine <= 7 ? 6 : longestLine <= 10 ? 5.4 : 4.8;
      }
      if (longestLine <= 8) {
        return 8.8;
      }
      if (longestLine <= 11) {
        return 7.2;
      }
      if (longestLine <= 14) {
        return 6.1;
      }
      return 5.2;
    }

    if (span <= 24) {
      return longestLine <= 7 ? 7 : longestLine <= 10 ? 6.1 : 5.2;
    }
    if (longestLine <= 8) {
      return 8.8;
    }
    if (longestLine <= 10) {
      return 7.4;
    }
    if (longestLine <= 13) {
      return 6.2;
    }
    return 5.3;
  }

  protected segmentLabelLineY(
    segment: PositionedSegment,
    index: number,
    isOuter = false,
    radius?: number,
  ): number {
    const targetRadius = radius ?? (isOuter ? 111 : 74);
    const baseY = this.labelY(segment, targetRadius);
    const lines = this.segmentLabelLines(segment, isOuter);
    const fontSize = this.segmentLabelFontSize(segment, isOuter);

    if (lines.length === 1) {
      return baseY;
    }

    const lineGap = fontSize * 0.9;
    const blockHeight = lineGap * (lines.length - 1);
    return baseY - blockHeight / 2 + index * lineGap;
  }

  protected trackByTech(_index: number, _row: TechnologyContribution): string {
    return 'single-battery-card';
  }

  protected activeCisoVoiceModalCategory: string | null = null;
  protected cisoVoiceSearchQuery = '';
  protected copiedFeedback = false;
  protected copiedRowId: string | null = null;

  protected getSkillPersona(ctrl: any): string {
    return getSkillPersona(ctrl);
  }

  protected getEffortBand(ctrl: any): string {
    return getEffortBand(ctrl);
  }

  protected getEffortClass(ctrl: any): string {
    const e = getEffortBand(ctrl).toLowerCase();
    if (e.includes('light') || e.includes('low')) return 'Light';
    if (e.includes('project') || e.includes('high')) return 'Project';
    return 'Moderate';
  }

  protected cisoModalPage = 1;
  protected readonly cisoModalPageSize = 10;

  protected get totalCisoPages(): number {
    return Math.ceil(this.getCisoModalControls().length / this.cisoModalPageSize) || 1;
  }

  protected getPaginatedCisoModalControls(): ExcelControlVoice[] {
    const controls = this.getCisoModalControls();
    const start = (this.cisoModalPage - 1) * this.cisoModalPageSize;
    return controls.slice(start, start + this.cisoModalPageSize);
  }

  protected prevCisoPage(): void {
    if (this.cisoModalPage > 1) {
      this.cisoModalPage--;
    }
  }

  protected nextCisoPage(): void {
    if (this.cisoModalPage < this.totalCisoPages) {
      this.cisoModalPage++;
    }
  }

  protected goToCisoPage(p: number | string): void {
    if (typeof p === 'number' && p >= 1 && p <= this.totalCisoPages) {
      this.cisoModalPage = p;
    }
  }

  protected get cisoPageNumbers(): (number | string)[] {
    const total = this.totalCisoPages;
    const current = this.cisoModalPage;
    if (total <= 7) {
      const pages: number[] = [];
      for (let i = 1; i <= total; i++) pages.push(i);
      return pages;
    }
    if (current <= 4) {
      return [1, 2, 3, 4, 5, '...', total];
    }
    if (current >= total - 3) {
      return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
    }
    return [1, '...', current - 1, current, current + 1, '...', total];
  }

  protected get cisoPageStartItem(): number {
    const total = this.getCisoModalControls().length;
    if (total === 0) return 0;
    return (this.cisoModalPage - 1) * this.cisoModalPageSize + 1;
  }

  protected get cisoPageEndItem(): number {
    const total = this.getCisoModalControls().length;
    return Math.min(this.cisoModalPage * this.cisoModalPageSize, total);
  }

  protected copyRowControlToClipboard(ctrl: ExcelControlVoice): void {
    const voice = ctrl.cisoVoice || ctrl.sentence;
    const textToCopy = `${ctrl.controlId} (${ctrl.tech}): ${voice}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
      this.copiedRowId = ctrl.controlId;
      setTimeout(() => {
        if (this.copiedRowId === ctrl.controlId) {
          this.copiedRowId = null;
        }
      }, 2000);
    });
  }

  protected copyModalGapsToClipboard(): void {
    const controls = this.getCisoModalControls();
    if (!controls.length) return;

    const formattedText = controls.map((c, idx) => {
      const voice = c.cisoVoice || c.sentence;
      return `[${idx + 1}] ${c.controlId} (${c.tech})\nCategory: ${c.category || 'General'}\nCISO Voice (Threat Impact): ${voice}\n`;
    }).join('\n' + '='.repeat(40) + '\n\n');

    const headerText = `=== CYQ CISO VOICE MASTER DATABASE (${this.activeCisoVoiceModalCategory || 'Selected'} Category) ===\nTotal Controls: ${controls.length}\n\n`;

    navigator.clipboard.writeText(headerText + formattedText).then(() => {
      this.copiedFeedback = true;
      setTimeout(() => {
        this.copiedFeedback = false;
      }, 2000);
    });
  }

  protected openCisoVoiceModal(category: string, event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.activeCisoVoiceModalCategory = category;
    this.cisoVoiceSearchQuery = '';
    this.cisoModalPage = 1;
  }

  protected closeCisoVoiceModal(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.activeCisoVoiceModalCategory = null;
    this.cisoVoiceSearchQuery = '';
    this.cisoModalPage = 1;
  }

  protected onCisoSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.cisoVoiceSearchQuery = target ? target.value : '';
    this.cisoModalPage = 1;
  }

  protected getCisoModalControls(): ExcelControlVoice[] {
    if (!this.activeCisoVoiceModalCategory) return [];
    const cat = this.activeCisoVoiceModalCategory;

    let list: ExcelControlVoice[] = [];
    for (const [key, val] of Object.entries(EXCEL_EXEC_VOICES_BY_CATEGORY)) {
      if (key.toLowerCase().includes(cat.toLowerCase()) || cat.toLowerCase().includes(key.toLowerCase())) {
        list.push(...val);
      } else {
        const matchingTechs = val.filter(v => v.tech.toLowerCase().includes(cat.toLowerCase()) || cat.toLowerCase().includes(v.tech.toLowerCase()));
        if (matchingTechs.length) {
          list.push(...matchingTechs);
        }
      }
    }

    if (!list.length) {
      list = Object.values(EXCEL_EXEC_VOICES_BY_CATEGORY).flat();
    }

    if (this.cisoVoiceSearchQuery.trim()) {
      const q = this.cisoVoiceSearchQuery.toLowerCase();
      return list.filter(item => 
        item.controlId.toLowerCase().includes(q) || 
        (item.cisoVoice || item.sentence).toLowerCase().includes(q) ||
        item.tech.toLowerCase().includes(q)
      );
    }

    return list;
  }

  private getTechMetricsForCurrentScope(techName: string): { coverage: number; effective: number } {
    const scopeId = this.selectedTacticId || this.selectedKillChainId;
    if (scopeId && this.scopeTechMetrics[scopeId]?.[techName]) {
      return this.scopeTechMetrics[scopeId][techName];
    }
    if (this.techRandomValues[techName]) {
      return this.techRandomValues[techName];
    }
    return { coverage: 82, effective: 65 };
  }

  private getScopeMetrics(scopeId: string): { coverage: number; effective: number } {
    if (this.killChainBatteryMetrics[scopeId]) {
      return this.killChainBatteryMetrics[scopeId];
    }
    if (this.tacticBatteryMetrics[scopeId]) {
      return this.tacticBatteryMetrics[scopeId];
    }
    const cov = this.selectedCoverage;
    return {
      coverage: Math.min(95, Math.max(65, cov + 12)),
      effective: Math.max(35, Math.min(cov, Math.round(cov * 0.88))),
    };
  }

  protected legendRows(): TechnologyContribution[] {
    if (this.selectedTechnologyId) {
      const activeTech = this.selectedTechnologyId;
      const techSlice = this.pieSlices.find((s) => s.id === activeTech);
      const metrics = this.getTechMetricsForCurrentScope(activeTech);
      return [
        {
          technology: this.getNiceTechName(activeTech),
          value: metrics.coverage,
          effective: metrics.effective,
          color: techSlice?.color || this.getTechColor(activeTech),
        },
      ];
    }

    if (this.selectedTacticId) {
      const tac = this.tacticSegments.find((t) => t.id === this.selectedTacticId);
      const label = tac?.fullLabel || tac?.label || "Tactic";
      const metrics = this.getScopeMetrics(this.selectedTacticId);
      return [
        {
          technology: label,
          value: metrics.coverage,
          effective: metrics.effective,
          color: this.segmentFill(this.selectedCoverage, true),
        },
      ];
    }

    if (this.selectedKillChainId) {
      const kc = this.killChainSegments.find((k) => k.id === this.selectedKillChainId);
      const label = kc?.label || "Kill Chain";
      const metrics = this.getScopeMetrics(this.selectedKillChainId);
      return [
        {
          technology: label,
          value: metrics.coverage,
          effective: metrics.effective,
          color: this.segmentFill(this.selectedCoverage, true),
        },
      ];
    }

    const geom = this.sunburstGeometricMean;
    return [
      {
        technology: "All",
        value: geom.coverage,
        effective: geom.effective,
        color: "#72d888",
      },
    ];
  }

  protected isPieSliceActive(sliceId: string): boolean {
    return this.selectedTechnologyId === sliceId;
  }

  protected pieSliceTransform(slice: PieSlice): string | null {
    if (!this.isPieSliceActive(slice.id)) {
      return null;
    }

    const radians = ((slice.midAngle - 90) * Math.PI) / 180;
    const distance = 10;
    const dx = Math.cos(radians) * distance;
    const dy = Math.sin(radians) * distance;
    return `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`;
  }

  protected readonly techPostureMetrics: Record<string, { riskRemoved: number; partialMitigated: number; unmitigated: number }> = {
    ActiveDirectory: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
    AntiMalware: { riskRemoved: 60, partialMitigated: 16, unmitigated: 24 },
    AppSec: { riskRemoved: 60, partialMitigated: 15, unmitigated: 25 },
    DataSec: { riskRemoved: 58, partialMitigated: 15, unmitigated: 27 },
    EmailSec: { riskRemoved: 57, partialMitigated: 16, unmitigated: 27 },
    EndpointSecurity: { riskRemoved: 65, partialMitigated: 14, unmitigated: 21 },
    IAM: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
    IPS: { riskRemoved: 59, partialMitigated: 15, unmitigated: 26 },
    Microsegmentation: { riskRemoved: 61, partialMitigated: 14, unmitigated: 25 },
    NAC: { riskRemoved: 48, partialMitigated: 19, unmitigated: 33 },
    NGFW: { riskRemoved: 56, partialMitigated: 16, unmitigated: 28 },
    RoutersSwitches: { riskRemoved: 49, partialMitigated: 19, unmitigated: 32 },
    SDWAN: { riskRemoved: 54, partialMitigated: 16, unmitigated: 30 },
    SWG: { riskRemoved: 55, partialMitigated: 18, unmitigated: 27 },
    SecMon: { riskRemoved: 55, partialMitigated: 17, unmitigated: 28 },
    VM: { riskRemoved: 38, partialMitigated: 24, unmitigated: 38 },
    VPN: { riskRemoved: 65, partialMitigated: 13, unmitigated: 22 },
    WAF: { riskRemoved: 61, partialMitigated: 15, unmitigated: 24 },
    Wireless: { riskRemoved: 62, partialMitigated: 14, unmitigated: 24 },
    "Aggregate average": { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
    All: { riskRemoved: 58, partialMitigated: 16, unmitigated: 26 },
  };

  protected getRiskMetrics(row: { technology?: string; effective?: number; value?: number }): { riskRemoved: number; partialMitigated: number; unmitigated: number } {
    const rawName = (row?.technology || "").replace(/[\s&-]+/g, "").toLowerCase();
    for (const [key, metrics] of Object.entries(this.techPostureMetrics)) {
      if (key.replace(/[\s&-]+/g, "").toLowerCase() === rawName) {
        return metrics;
      }
    }
    const rem = Math.max(20, Math.min(85, Math.round(row?.effective || (row?.value ? row.value * 0.75 : 58))));
    const part = Math.max(10, Math.min(30, Math.round((100 - rem) * 0.38)));
    const unmit = Math.max(5, 100 - rem - part);
    return { riskRemoved: rem, partialMitigated: part, unmitigated: unmit };
  }

  protected getRiskRemoved(row: any): number {
    return this.getRiskMetrics(row).riskRemoved;
  }

  protected getPartialMitigated(row: any): number {
    return this.getRiskMetrics(row).partialMitigated;
  }

  protected getUnmitigated(row: any): number {
    return this.getRiskMetrics(row).unmitigated;
  }

  protected getPartialDiagonalBg(color: string): string {
    const c = color || "#38bdf8";
    return `repeating-linear-gradient(-45deg, ${c} 0, ${c} 2.5px, transparent 2.5px, transparent 5.5px)`;
  }

  private readonly techRandomValues: Record<string, { coverage: number; effective: number }> = {
    AntiMalware: { coverage: 92, effective: 74 },
    IPS: { coverage: 84, effective: 61 },
    Microsegmentation: { coverage: 78, effective: 56 },
    NAC: { coverage: 88, effective: 68 },
    NGFW: { coverage: 95, effective: 81 },
    RoutersSwitches: { coverage: 76, effective: 54 },
    SDWAN: { coverage: 82, effective: 63 },
    SWG: { coverage: 90, effective: 72 },
    VPN: { coverage: 86, effective: 66 },
    Wireless: { coverage: 74, effective: 52 },
    "Aggregate average": { coverage: 86, effective: 65 },
  };

  protected getCoveragePercent(row: { technology?: string; value: number; coverage?: number }): number {
    const raw = row.coverage ?? row.value;
    return Math.min(98, Math.max(20, Math.round(raw)));
  }

  protected getEffectivePercent(row: { technology?: string; effective?: number; value: number }): number {
    if (row.effective !== undefined && row.effective > 0) {
      return Math.min(96, Math.max(15, Math.round(row.effective)));
    }
    const cov = this.getCoveragePercent(row);
    return Math.max(20, Math.min(cov - 8, Math.round(cov * 0.76)));
  }

  protected getBadgeTransform(pct: number): string {
    if (pct < 22) {
      return 'translateX(0%)';
    }
    if (pct > 78) {
      return 'translateX(-100%)';
    }
    return 'translateX(-50%)';
  }

  protected contributionPercent(row: TechnologyContribution): number {
    return this.getEffectivePercent(row);
  }

  protected contributionFillWidth(row: TechnologyContribution): string {
    return `${this.getEffectivePercent(row)}%`;
  }

  protected zoneCoverage(zoneId: "if" | "ls" | "iz"): number {
    return this.zones.find((zone) => zone.id === zoneId)?.coverage.all ?? 0;
  }

  protected getSvgIconDataUri(tech: string): string {
    return getTechIconDataUri(tech);
  }

  protected pieLabelLines(label: string): string[] {
    if (label.length <= 12) {
      return [label];
    }

    if (!label.includes(" ")) {
      return this.breakSingleWord(label, 10);
    }

    const words = label.split(" ");
    let bestLeft = label;
    let bestRight = "";
    let bestScore = Number.POSITIVE_INFINITY;

    for (let index = 1; index < words.length; index += 1) {
      const left = words.slice(0, index).join(" ");
      const right = words.slice(index).join(" ");
      const score = Math.abs(left.length - right.length);
      if (left.length <= 13 && right.length <= 13 && score < bestScore) {
        bestLeft = left;
        bestRight = right;
        bestScore = score;
      }
    }

    if (bestRight) {
      return [bestLeft, bestRight];
    }

    return this.breakSingleWord(label, 10);
  }

  protected pieLabelFontSize(slice: PieSlice): number {
    const lines = this.pieLabelLines(slice.technology);
    const longestLine = Math.max(...lines.map((line) => line.length));

    if (slice.percentage <= 6) {
      return 6.1;
    }
    if (longestLine <= 7) {
      return 10;
    }
    if (longestLine <= 9) {
      return 8.4;
    }
    if (longestLine <= 11) {
      return 7.3;
    }
    return 6.2;
  }

  protected pieLabelRotation(slice: PieSlice): number {
    const rotation = slice.midAngle;
    return rotation > 90 && rotation < 270 ? rotation - 180 : rotation;
  }

  protected pieLabelLineY(slice: PieSlice, index: number): number {
    const lines = this.pieLabelLines(slice.technology);
    if (lines.length === 1) {
      return slice.labelY;
    }

    const gap = this.pieLabelFontSize(slice) * 0.82;
    return slice.labelY + (index === 0 ? -gap / 2 : gap / 2);
  }

  private buildKillChainSegments(): PositionedSegment[] {
    const segmentCount = this.killChainSegments.length;
    const fullCircle = 360;
    const selectedAngle = fullCircle * this.selectedInnerShare;
    const defaultAngle = fullCircle / segmentCount;
    const selectedId = this.selectedKillChainId;

    if (!selectedId || !this.killChainSegments.some((segment) => segment.id === selectedId)) {
      return this.killChainSegments.map((segment, index) => ({
        id: segment.id,
        label: segment.label,
        fullLabel: segment.label,
        coverage: segment.coverage,
        applicable: segment.applicable,
        startAngle: index * defaultAngle,
        endAngle: (index + 1) * defaultAngle,
        cx: this.sunburstCenterX,
      }));
    }

    const remainingCount = Math.max(1, segmentCount - 1);
    const otherAngle = (fullCircle - selectedAngle) / remainingCount;
    const ordered = this.killChainSegments;
    const selectedIndex = ordered.findIndex((segment) => segment.id === selectedId);
    let cursor = 0;

    return ordered.map((segment, index) => {
      const span = index === selectedIndex ? selectedAngle : otherAngle;
      const positioned: PositionedSegment = {
        id: segment.id,
        label: segment.label,
        fullLabel: segment.label,
        coverage: segment.coverage,
        applicable: segment.applicable,
        startAngle: cursor,
        endAngle: cursor + span,
        cx: this.sunburstCenterX,
      };
      cursor += span;
      return positioned;
    });
  }

  private applyDynamicCoverage(): void {
    this.positionedKillChainSegments = this.buildKillChainSegments();
    this.positionedTacticSegments = this.buildTacticSegments(this.positionedKillChainSegments);
  }

  private resetCoreDisplay(): void {
    this.overallCoverage = this.baseOverallCoverage;
    this.overallRisk = Math.max(0, 100 - this.overallCoverage);
  }

  private setCoreDisplayFromCoverage(coverage: number | undefined): void {
    const safeCoverage = Number.isFinite(coverage) ? Math.max(0, Math.min(100, Math.round(coverage ?? 0))) : 0;
    this.overallCoverage = safeCoverage;
    this.overallRisk = 100 - safeCoverage;
  }

  private findTechnologyContribution(technology: string): number | null {
    const normalized = technology.toLowerCase().replace(/[\s&-]+/g, "");
    const match = this.technologyContributionRows.find(
      (row) => row.technology.toLowerCase().replace(/[\s&-]+/g, "") === normalized,
    );
    return match ? match.value : null;
  }

  private breakSingleWord(label: string, preferredMaxChars: number): string[] {
    if (label.length <= preferredMaxChars) {
      return [label];
    }

    const pivot = Math.ceil(label.length / 2);
    const leftTarget = Math.min(Math.max(preferredMaxChars - 1, 3), pivot);
    const left = label.slice(0, leftTarget).trim();
    const right = label.slice(leftTarget).trim();

    if (!right) {
      return [label];
    }

    return [`${left}-`, right];
  }

  private usesRadialLabelLayout(segment: PositionedSegment): boolean {
    return segment.endAngle - segment.startAngle < 28;
  }

  private fitArcSegmentLabel(
    segment: PositionedSegment,
    label: string,
    isOuter: boolean,
  ): string[] {
    const maxLines = isOuter ? 3 : 2;
    const approxChars = this.estimateCharsPerLine(segment, isOuter, false);
    return this.wrapSegmentLabel(label, approxChars, maxLines);
  }

  private fitRadialSegmentLabel(
    segment: PositionedSegment,
    label: string,
    isOuter: boolean,
  ): string[] {
    const maxLines = isOuter ? 4 : 3;
    const approxChars = this.estimateCharsPerLine(segment, isOuter, true);
    return this.wrapSegmentLabel(label, approxChars, maxLines);
  }

  private estimateCharsPerLine(
    segment: PositionedSegment,
    isOuter: boolean,
    radial: boolean,
  ): number {
    const spanRadians = ((segment.endAngle - segment.startAngle) * Math.PI) / 180;
    const radius = isOuter ? 111 : 74;
    const ringThickness = isOuter
      ? this.outerRadius - this.middleRadius
      : this.middleRadius - this.innerRadius;
    const alongArc = radius * spanRadians;
    const usableWidth = radial ? ringThickness - 8 : alongArc - 10;
    const charWidth = radial ? 5.6 : 4.9;
    return Math.max(3, Math.floor(usableWidth / charWidth));
  }

  private wrapSegmentLabel(label: string, maxChars: number, maxLines: number): string[] {
    if (label.length <= maxChars) {
      return [label];
    }

    const words = label.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = "";

    const pushLine = (value: string) => {
      if (value) {
        lines.push(value);
      }
    };

    for (const word of words) {
      if (word.length > maxChars) {
        if (current) {
          pushLine(current);
          current = "";
        }
        const chunks = this.breakWordAcrossLines(word, maxChars);
        for (const chunk of chunks) {
          pushLine(chunk);
        }
        continue;
      }

      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length <= maxChars) {
        current = candidate;
      } else {
        pushLine(current);
        current = word;
      }
    }

    pushLine(current);

    if (lines.length <= maxLines) {
      return lines;
    }

    const collapsed = [...lines.slice(0, maxLines - 1)];
    const remainder = lines.slice(maxLines - 1).join(" ");
    if (remainder.length <= maxChars) {
      collapsed.push(remainder);
      return collapsed;
    }

    const finalLines = [...collapsed, ...this.breakWordAcrossLines(remainder.replace(/\s+/g, "-"), maxChars)];
    return finalLines.slice(0, maxLines);
  }

  private breakWordAcrossLines(word: string, maxChars: number): string[] {
    if (word.length <= maxChars) {
      return [word];
    }

    const parts: string[] = [];
    let remaining = word;
    const sliceSize = Math.max(2, maxChars - 1);

    while (remaining.length > maxChars) {
      parts.push(`${remaining.slice(0, sliceSize)}-`);
      remaining = remaining.slice(sliceSize);
    }

    if (remaining) {
      parts.push(remaining);
    }

    return parts;
  }

  private buildTacticSegments(killChainSegments: PositionedSegment[]): PositionedSegment[] {
    return killChainSegments.flatMap((segment) => {
      const children = this.tacticSegments.filter((child) => child.parentId === segment.id);
      if (!children.length) {
        return [];
      }

      const totalCoverage = children.reduce((sum, child) => sum + child.coverage, 0);
      let cursor = segment.startAngle;
      return children.map((child, index) => {
        const isLast = index === children.length - 1;
        const proportionalSpan = totalCoverage > 0
          ? ((segment.endAngle - segment.startAngle) * child.coverage) / totalCoverage
          : (segment.endAngle - segment.startAngle) / children.length;
        const startAngle = cursor;
        const endAngle = isLast ? segment.endAngle : cursor + proportionalSpan;
        cursor = endAngle;
        return {
          id: child.id,
          label: child.label,
          fullLabel: child.fullLabel,
          coverage: child.coverage,
          applicable: child.applicable,
          startAngle,
          endAngle,
          cx: segment.cx,
          parentId: segment.id,
        };
      });
    });
  }

  private animateSunburstLayout(): void {
    const nextKillChainSegments = this.buildKillChainSegments();
    const nextTacticSegments = this.buildTacticSegments(nextKillChainSegments);
    const fromKillChainSegments = this.positionedKillChainSegments;
    const fromTacticSegments = this.positionedTacticSegments;

    this.stopSunburstAnimation();
    this.animationFromKeyframes = [...fromKillChainSegments, ...fromTacticSegments];
    this.animationToKeyframes = [...nextKillChainSegments, ...nextTacticSegments];
    this.animationStartTime = 0;

    const step = (timestamp: number) => {
      if (!this.animationStartTime) {
        this.animationStartTime = timestamp;
      }

      const rawProgress = Math.min(1, (timestamp - this.animationStartTime) / this.animationDurationMs);
      const eased = 1 - Math.pow(1 - rawProgress, 3);

      this.positionedKillChainSegments = this.interpolateSegments(
        fromKillChainSegments,
        nextKillChainSegments,
        eased,
      );
      this.positionedTacticSegments = this.interpolateSegments(
        fromTacticSegments,
        nextTacticSegments,
        eased,
      );

      if (rawProgress < 1) {
        this.animationFrameId = window.requestAnimationFrame(step);
      } else {
        this.positionedKillChainSegments = nextKillChainSegments;
        this.positionedTacticSegments = nextTacticSegments;
        this.animationFrameId = null;
      }
    };

    this.animationFrameId = window.requestAnimationFrame(step);
  }

  private interpolateSegments(
    fromSegments: PositionedSegment[],
    toSegments: PositionedSegment[],
    progress: number,
  ): PositionedSegment[] {
    return toSegments.map((target) => {
      const source = fromSegments.find((segment) => segment.id === target.id) ?? target;
      return {
        ...target,
        startAngle: this.interpolateValue(source.startAngle, target.startAngle, progress),
        endAngle: this.interpolateValue(source.endAngle, target.endAngle, progress),
        cx: this.interpolateValue(source.cx, target.cx, progress),
      };
    });
  }

  private interpolateValue(from: number, to: number, progress: number): number {
    return from + (to - from) * progress;
  }

  private stopSunburstAnimation(): void {
    if (this.animationFrameId !== null) {
      window.cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private buildAttackCurvePath(connector: ZoneConnector): string {
    const controlX1 = connector.x1 + (connector.x2 - connector.x1) * 0.35;
    const controlY1 = connector.y1 - 42;
    const controlX2 = connector.x1 + (connector.x2 - connector.x1) * 0.78;
    const controlY2 = connector.y2 - 28;

    return `M ${connector.x1} ${connector.y1} C ${controlX1.toFixed(1)} ${controlY1.toFixed(1)}, ${controlX2.toFixed(1)} ${controlY2.toFixed(1)}, ${connector.x2} ${connector.y2}`;
  }

  private pieSlicePath(startAngle: number, endAngle: number): string {
    const start = this.polarToCartesian(this.pieCenterX, this.pieCenterY, this.pieRadius, startAngle);
    const end = this.polarToCartesian(this.pieCenterX, this.pieCenterY, this.pieRadius, endAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;

    return [
      `M ${this.pieCenterX} ${this.pieCenterY}`,
      `L ${start.x.toFixed(1)} ${start.y.toFixed(1)}`,
      `A ${this.pieRadius} ${this.pieRadius} 0 ${largeArc} 1 ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
      "Z",
    ].join(" ");
  }

  private arcPath(
    cx: number,
    cy: number,
    innerRadius: number,
    outerRadius: number,
    startAngle: number,
    endAngle: number,
  ): string {
    const startOuter = this.polarToCartesian(cx, cy, outerRadius, startAngle);
    const endOuter = this.polarToCartesian(cx, cy, outerRadius, endAngle);
    const endInner = this.polarToCartesian(cx, cy, innerRadius, endAngle);
    const startInner = this.polarToCartesian(cx, cy, innerRadius, startAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;

    return [
      `M ${startOuter.x.toFixed(1)} ${startOuter.y.toFixed(1)}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${endOuter.x.toFixed(1)} ${endOuter.y.toFixed(1)}`,
      `L ${endInner.x.toFixed(1)} ${endInner.y.toFixed(1)}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${startInner.x.toFixed(1)} ${startInner.y.toFixed(1)}`,
      "Z",
    ].join(" ");
  }

  private polarToCartesian(cx: number, cy: number, radius: number, angle: number) {
    const radians = ((angle - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(radians),
      y: cy + radius * Math.sin(radians),
    };
  }
}
