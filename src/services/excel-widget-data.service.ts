import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { BASE_URL } from '../constants';
import { MOCK_EXECUTIVE_DATA } from './mock-data';

export interface ScoreBand {
  effective: number;
  coverage: number;
  color: string;
}

export interface ThreeRTechnologyRow {
  technology: string;
  resistance: ScoreBand;
  resilience: ScoreBand;
  readiness: ScoreBand;
}

export interface ThreeRSummaryCard {
  key: 'resistance' | 'resilience' | 'readiness';
  label: string;
  value: number;
  coveredOf: number;
  color: string;
}

export interface ThreatZone {
  id: string;
  label: string;
  coverage: number;
  risk: number;
  controls: number;
}

export interface ThreatTechnologyContribution {
  technology: string;
  value: number;
  color: string;
  controls: number;
}

export interface MatrixPoint {
  id: string;
  controlId: string;
  technology: string;
  question: string;
  impact: number;
  likelihood: number;
  size: number;
  riskBand: string;
  placement: string;
  executiveVoice: string;
  impactStatement: string;
  riskAverted: string;
  highlight: string;
  lowlight: string;
  remediationWhyItMatters: string;
}

export interface ExcelWidgetData {
  rows: ThreeRTechnologyRow[];
  summaryCards: ThreeRSummaryCard[];
  threatZones: ThreatZone[];
  threatTechnologyContributions: ThreatTechnologyContribution[];
  matrixPoints: MatrixPoint[];
  overallThreatCoverage: number;
  cyqScore?: number;
  cyqStatus?: string;
  targetScore?: number;
  budgetNeeded?: string;
}

interface DisplayRow {
  'Control ID'?: string;
  Placement?: string;
  'Config Category'?: string;
  Question?: string;
  'Impact Statement'?: string;
}

interface ScoreRow {
  'Control ID'?: string;
  Question?: string;
  'Likelihood (High=3,Medium=2,Low=1)'?: string;
  'Impact (High=3,Medium=2,Low=1)'?: string;
  'Risk Band  (Impact xLikelihood'?: string;
  'Tag Width'?: number | string;
}

interface ContentRow {
  'Control ID'?: string;
  'Executive Voice — resolved preview'?: string;
  'Remediation — Why It Matters'?: string;
  'Remediation — Risk Averted'?: string;
  Highlight?: string;
  Lowlight?: string;
}

interface WorkbookAggregate {
  technology: string;
  color: string;
  rows: Array<DisplayRow & ScoreRow & ContentRow>;
}

@Injectable({ providedIn: 'root' })
export class ExcelWidgetDataService {
  private readonly workbookFiles = [
    'CyQ_AntiMalware_Master_FINAL.xlsx',
    'CyQ_IPS_Master_FINAL.xlsx',
    'CyQ_Microsegmentation_Master_FINAL.xlsx',
    'CyQ_NAC_Master_FINAL.xlsx',
    'CyQ_NGFW_Master_FINAL.xlsx',
    'CyQ_RoutersSwitches_Master_FINAL.xlsx',
    'CyQ_SDWAN_Master_FINAL.xlsx',
    'CyQ_SWG_Master_FINAL.xlsx',
    'CyQ_VPN_Master_FINAL.xlsx',
    'CyQ_Wireless_Master_FINAL.xlsx',
  ];

  private readonly technologyMeta: Record<string, { name: string; color: string }> = {
    AntiMalware: { name: 'Anti-Malware', color: '#f97316' },
    IPS: { name: 'IPS', color: '#2563eb' },
    Microsegmentation: { name: 'Microseg', color: '#14b8a6' },
    NAC: { name: 'NAC', color: '#8b5cf6' },
    NGFW: { name: 'NGFW', color: '#0ea5e9' },
    RoutersSwitches: { name: 'Routers & Switches', color: '#22c55e' },
    SDWAN: { name: 'SD-WAN', color: '#f59e0b' },
    SWG: { name: 'SWG', color: '#eab308' },
    VPN: { name: 'VPN', color: '#ec4899' },
    Wireless: { name: 'Wireless', color: '#06b6d4' },
  };

  private readonly threeRRules = {
    resistance: ['architecture', 'policy', 'traffic', 'prevention', 'cryptography', 'access'],
    resilience: ['backup', 'resilience', 'logging', 'soc', 'capacity', 'licensing'],
    readiness: ['hardening', 'currency', 'governance', 'management'],
  } as const;

  private loadPromise: Promise<ExcelWidgetData> | null = null;

  load(): Promise<ExcelWidgetData> {
    if (!this.loadPromise) {
      this.loadPromise = this.buildData();
    }
    return this.loadPromise;
  }

  private async buildData(): Promise<ExcelWidgetData> {
    const cached3r = MOCK_EXECUTIVE_DATA['/executive-dashboard/3r-threat-posture'];
    if (cached3r && Array.isArray(cached3r.rows) && Array.isArray(cached3r.threatZones)) {
      return cached3r as ExcelWidgetData;
    }

    const aggregates = await Promise.all(this.workbookFiles.map((file) => this.loadWorkbook(file)));
    const rows = aggregates.map((aggregate) => this.buildThreeRRow(aggregate));
    const summaryCards = this.buildSummaryCards(rows);
    const threatZones = this.buildThreatZones(aggregates);
    const threatTechnologyContributions = this.buildThreatTechnologyContributions(aggregates);
    const matrixPoints = this.buildMatrixPoints(aggregates);
    const overallThreatCoverage = this.average(threatZones.map((zone) => zone.coverage));

    return {
      rows,
      summaryCards,
      threatZones,
      threatTechnologyContributions,
      matrixPoints,
      overallThreatCoverage,
    };
  }

  private async loadWorkbook(fileName: string): Promise<WorkbookAggregate> {
    const response = await fetch(`/assets/excel-masters/${fileName}`);
    if (!response.ok) {
      throw new Error(`Could not load ${fileName}`);
    }

    const workbook = XLSX.read(await response.arrayBuffer(), { type: 'array' });
    const displaySheetName = workbook.SheetNames.find((name) => /FINAL Display/i.test(name));
    const scoreSheetName = workbook.SheetNames.find((name) => /FINAL SCORE/i.test(name));
    const contentSheetName = workbook.SheetNames.find((name) => /Content Database/i.test(name));
    if (!displaySheetName || !scoreSheetName || !contentSheetName) {
      throw new Error(`Missing expected sheets in ${fileName}`);
    }

    const displayRows = XLSX.utils.sheet_to_json<DisplayRow>(workbook.Sheets[displaySheetName], { defval: '' });
    const scoreRows = XLSX.utils.sheet_to_json<ScoreRow>(workbook.Sheets[scoreSheetName], { defval: '' });
    const contentRows = XLSX.utils.sheet_to_json<ContentRow>(workbook.Sheets[contentSheetName], { defval: '' });
    const scoreById = new Map(scoreRows.map((row) => [String(row['Control ID'] ?? ''), row]));
    const contentById = new Map(contentRows.map((row) => [String(row['Control ID'] ?? ''), row]));
    const key = this.extractTechnologyKey(fileName);
    const meta = this.technologyMeta[key] ?? { name: key, color: '#38bdf8' };

    return {
      technology: meta.name,
      color: meta.color,
      rows: displayRows.map((row) => ({
        ...row,
        ...(scoreById.get(String(row['Control ID'] ?? '')) ?? {}),
        ...(contentById.get(String(row['Control ID'] ?? '')) ?? {}),
      })),
    };
  }

  private extractTechnologyKey(fileName: string): string {
    return fileName
      .replace(/^CyQ_/, '')
      .replace(/_Master_FINAL\.xlsx$/i, '')
      .trim();
  }

  private buildThreeRRow(aggregate: WorkbookAggregate): ThreeRTechnologyRow {
    return {
      technology: aggregate.technology,
      resistance: this.buildBand(aggregate.rows, this.threeRRules.resistance, aggregate.color),
      resilience: this.buildBand(aggregate.rows, this.threeRRules.resilience, this.mixHex(aggregate.color, '#ffffff', 0.22)),
      readiness: this.buildBand(aggregate.rows, this.threeRRules.readiness, this.mixHex(aggregate.color, '#facc15', 0.34)),
    };
  }

  private buildBand(rows: Array<DisplayRow & ScoreRow>, keywords: readonly string[], color: string): ScoreBand {
    const matched = rows.filter((row) => keywords.some((keyword) => this.rowText(row).includes(keyword)));
    const source = matched.length ? matched : rows;
    const effective = this.scoreRowsToEffectiveness(source);
    const rawCoverage = Math.round((source.length / Math.max(rows.length, 1)) * 100);
    const coverage = Math.min(100, Math.max(effective + 8, rawCoverage));

    return {
      effective,
      coverage,
      color,
    };
  }

  private buildSummaryCards(rows: ThreeRTechnologyRow[]): ThreeRSummaryCard[] {
    return [
      {
        key: 'resistance',
        label: 'Resistance',
        value: this.average(rows.map((row) => row.resistance.effective)),
        coveredOf: this.average(rows.map((row) => row.resistance.coverage)),
        color: '#2563eb',
      },
      {
        key: 'resilience',
        label: 'Resilience',
        value: this.average(rows.map((row) => row.resilience.effective)),
        coveredOf: this.average(rows.map((row) => row.resilience.coverage)),
        color: '#7c3aed',
      },
      {
        key: 'readiness',
        label: 'Readiness',
        value: this.average(rows.map((row) => row.readiness.effective)),
        coveredOf: this.average(rows.map((row) => row.readiness.coverage)),
        color: '#d97706',
      },
    ];
  }

  private buildThreatZones(aggregates: WorkbookAggregate[]): ThreatZone[] {
    const zones = [
      { id: 'edge', label: 'Internet Edge', placements: ['perimeter', 'external', 'internet'] },
      { id: 'lateral', label: 'Lateral Spread', placements: ['internal', 'data centre', 'data center', 'core', 'east-west'] },
      { id: 'control', label: 'Control Plane', placements: ['management', 'all zones', 'all'] },
    ];

    return zones.map((zone) => {
      const rows = aggregates.flatMap((aggregate) =>
        aggregate.rows.filter((row) => zone.placements.some((placement) => String(row.Placement ?? '').toLowerCase().includes(placement))),
      );
      const coverage = this.scoreRowsToEffectiveness(rows);

      return {
        id: zone.id,
        label: zone.label,
        coverage,
        risk: 100 - coverage,
        controls: rows.length,
      };
    });
  }

  private buildThreatTechnologyContributions(aggregates: WorkbookAggregate[]): ThreatTechnologyContribution[] {
    const totals = aggregates.map((aggregate) => {
      const criticality = aggregate.rows.reduce(
        (sum, row) => sum + this.riskBandScore(String(row['Risk Band  (Impact xLikelihood'] ?? ''), 0),
        0,
      );
      return {
        technology: aggregate.technology,
        value: criticality,
        color: aggregate.color,
        controls: aggregate.rows.length,
      };
    });

    const totalValue = totals.reduce((sum, item) => sum + item.value, 0) || 1;
    return totals
      .map((item) => ({
        ...item,
        value: Math.round((item.value / totalValue) * 100),
      }))
      .sort((a, b) => b.value - a.value);
  }

  private buildMatrixPoints(aggregates: WorkbookAggregate[]): MatrixPoint[] {
    return aggregates
      .flatMap((aggregate) =>
        aggregate.rows.map((row, index) => ({
          id: `${aggregate.technology}-${index}`,
          controlId: String(row['Control ID'] ?? ''),
          technology: aggregate.technology,
          question: String(row.Question ?? row['Control ID'] ?? 'Untitled control'),
          impact: this.levelScore(String(row['Impact (High=3,Medium=2,Low=1)'] ?? '')),
          likelihood: this.levelScore(String(row['Likelihood (High=3,Medium=2,Low=1)'] ?? '')),
          size: Math.max(10, this.tagWidthScore(row['Tag Width']) * 6),
          riskBand: String(row['Risk Band  (Impact xLikelihood'] ?? 'Unknown'),
          placement: String(row.Placement ?? 'Unspecified'),
          executiveVoice: String(row['Executive Voice — resolved preview'] ?? '').trim(),
          impactStatement: String(row['Impact Statement'] ?? '').trim(),
          riskAverted: String(row['Remediation — Risk Averted'] ?? '').trim(),
          highlight: String(row.Highlight ?? '').trim(),
          lowlight: String(row.Lowlight ?? '').trim(),
          remediationWhyItMatters: String(row['Remediation — Why It Matters'] ?? '').trim(),
        })),
      )
      .sort((a, b) => (b.impact * b.likelihood) - (a.impact * a.likelihood))
      .slice(0, 60);
  }

  private rowText(row: DisplayRow): string {
    return `${row.Placement ?? ''} ${row['Config Category'] ?? ''}`.toLowerCase();
  }

  private scoreRowsToEffectiveness(rows: Array<DisplayRow & ScoreRow>): number {
    if (!rows.length) {
      return 0;
    }
    const averageRisk = rows.reduce(
      (sum, row) => sum + this.riskBandScore(String(row['Risk Band  (Impact xLikelihood'] ?? ''), 2),
      0,
    ) / rows.length;
    return Math.round(Math.max(0, 100 - ((averageRisk - 1) / 3) * 100));
  }

  private riskBandScore(value: string, fallback: number): number {
    switch (value.toLowerCase()) {
      case 'critical':
        return 4;
      case 'high':
        return 3;
      case 'medium':
        return 2;
      case 'low':
        return 1;
      default:
        return fallback;
    }
  }

  private levelScore(value: string): number {
    switch (value.toLowerCase()) {
      case 'high':
        return 3;
      case 'medium':
        return 2;
      case 'low':
        return 1;
      default:
        return 1;
    }
  }

  private tagWidthScore(value: number | string | undefined): number {
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric > 0 ? numeric : 1;
  }

  private average(values: number[]): number {
    if (!values.length) {
      return 0;
    }
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  }

  private mixHex(base: string, target: string, amount: number): string {
    const clamp = (value: number) => Math.max(0, Math.min(255, value));
    const parse = (hex: string) => hex.replace('#', '').match(/.{1,2}/g)?.map((part) => parseInt(part, 16)) ?? [0, 0, 0];
    const [r1, g1, b1] = parse(base);
    const [r2, g2, b2] = parse(target);
    const blend = (first: number, second: number) => clamp(Math.round(first + (second - first) * amount)).toString(16).padStart(2, '0');
    return `#${blend(r1, r2)}${blend(g1, g2)}${blend(b1, b2)}`;
  }
}
