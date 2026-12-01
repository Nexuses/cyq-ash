import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { BASE_URL } from '../../constants';

interface QuotientMetric {
  name: string;
  label: string;
  score: number;
  controls: number;
  passed: number;
  color: string;
}

const PALETTE = ['#38bdf8', '#22c55e', '#a855f7', '#f59e0b', '#ec4899', '#14b8a6', '#6366f1', '#f43f5e'];

@Component({
  selector: 'app-cyq-quotient-tag-distribution',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="widget-shell">
      <header class="widget-head">
        <div class="wh-left">
          <span class="wh-tag">CYBER QUOTIENT ARCHITECTURE</span>
          <h2>CyQ quotient tag distribution</h2>
          <p class="wh-desc">Spider-radar distribution of enterprise controls across the fundamental security capability quotients.</p>
        </div>
      </header>

      <div class="radar-container" *ngIf="!loading; else loadingState">
        <div class="radar-shell">
          <svg viewBox="0 0 340 340" class="radar" *ngIf="axes.length >= 3">
            <polygon class="ring" [attr.points]="ringOuter"></polygon>
            <polygon class="ring inner" [attr.points]="ringInner"></polygon>
            <polygon class="ring core" [attr.points]="ringCore"></polygon>
            <line *ngFor="let axis of axes" [attr.x1]="170" [attr.y1]="170" [attr.x2]="axis.x" [attr.y2]="axis.y"></line>
            <polygon class="shape" [attr.points]="points"></polygon>
            <g *ngFor="let axis of axes">
              <circle [attr.cx]="axis.dotX" [attr.cy]="axis.dotY" r="5.5"></circle>
              <text [attr.x]="axis.labelX" [attr.y]="axis.labelY">{{ axis.label }}</text>
            </g>
          </svg>
          <div class="empty-radar" *ngIf="axes.length < 3">
            <span>Insufficient capability dimensions recorded in database</span>
          </div>
        </div>

        <div class="metrics-panel">
          <div class="mp-card" *ngFor="let m of quotientMetrics">
            <div class="mp-head">
              <span class="mp-dot" [style.background]="m.color"></span>
              <span class="mp-title">{{ m.label }}</span>
            </div>
            <div class="mp-val-row">
              <span class="mp-score">{{ m.score }}%</span>
              <span class="mp-count">{{ m.passed }}/{{ m.controls }} controls</span>
            </div>
            <div class="mp-bar-bg">
              <div class="mp-bar-fill" [style.width.%]="m.score" [style.background]="m.color"></div>
            </div>
          </div>
        </div>
      </div>

      <ng-template #loadingState>
        <div class="loading-wrap">
          <div class="spinner"></div>
          <span>Loading dynamic quotient distribution from database...</span>
        </div>
      </ng-template>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif;
      color: #fff;
    }
    .widget-shell {
      padding: 24px;
      border-radius: 28px;
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 16px 42px rgba(0, 0, 0, 0.24);
    }
    .widget-head {
      margin-bottom: 20px;
    }
    .wh-tag {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #0070B9;
      display: block;
      margin-bottom: 4px;
    }
    .widget-head h2 {
      margin: 0;
      color: #ffffff;
      font-size: 22px;
      font-weight: 900;
    }
    .wh-desc {
      margin: 4px 0 0;
      color: #94a3b8;
      font-size: 12.5px;
    }
    .radar-container {
      display: grid;
      grid-template-columns: minmax(320px, 1.2fr) minmax(280px, 1fr);
      gap: 20px;
      align-items: center;
    }
    .radar-shell {
      display: grid;
      place-items: center;
      padding: 20px;
      border-radius: 22px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.06);
      min-height: 320px;
    }
    .radar {
      width: min(100%, 360px);
    }
    .ring {
      fill: none;
      stroke: rgba(255, 255, 255, 0.12);
      stroke-width: 1.5;
    }
    .ring.inner {
      stroke: rgba(255, 255, 255, 0.08);
    }
    .ring.core {
      stroke: rgba(255, 255, 255, 0.05);
    }
    .shape {
      fill: rgba(0, 112, 185, 0.3);
      stroke: #38bdf8;
      stroke-width: 2.5;
      filter: drop-shadow(0 0 8px rgba(56, 189, 248, 0.4));
    }
    line {
      stroke: rgba(255, 255, 255, 0.1);
      stroke-width: 1.5;
    }
    circle {
      fill: #38bdf8;
      stroke: #ffffff;
      stroke-width: 1.5;
    }
    text {
      fill: #cbd5e1;
      font-size: 11.5px;
      font-weight: 700;
      text-anchor: middle;
    }
    .empty-radar {
      color: #64748b;
      font-size: 13px;
      text-align: center;
    }
    .metrics-panel {
      display: grid;
      gap: 10px;
    }
    .mp-card {
      padding: 10px 14px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.07);
      border-radius: 12px;
    }
    .mp-head {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .mp-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }
    .mp-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #f1f5f9;
    }
    .mp-val-row {
      display: flex;
      justify-content: space-between;
      margin: 4px 0 6px;
      font-size: 11px;
    }
    .mp-score {
      font-weight: 800;
      color: #38bdf8;
    }
    .mp-count {
      color: #64748b;
    }
    .mp-bar-bg {
      height: 5px;
      border-radius: 99px;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
    }
    .mp-bar-fill {
      height: 100%;
      border-radius: 99px;
      transition: width 0.3s ease;
    }
    .loading-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 40px;
      color: #94a3b8;
      font-size: 13px;
    }
    .spinner {
      width: 20px;
      height: 20px;
      border: 2px solid rgba(56, 189, 248, 0.2);
      border-top-color: #38bdf8;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    @media (max-width: 800px) {
      .radar-container {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CyqQuotientTagDistributionComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);

  protected loading: boolean = true;

  protected axes: Array<{
    label: string;
    x: number;
    y: number;
    dotX: number;
    dotY: number;
    labelX: number;
    labelY: number;
  }> = [];

  protected points: string = '';
  protected ringOuter: string = '';
  protected ringInner: string = '';
  protected ringCore: string = '';

  protected quotientMetrics: QuotientMetric[] = [];

  ngOnInit(): void {
    this.loadData();
  }

  private loadData(): void {
    this.loading = true;
    this.http.get<any>(`${BASE_URL}/executive-dashboard/cyq-quotient-posture`).subscribe({
      next: (res) => {
        const rows = (res && Array.isArray(res.rows)) ? res.rows : [];
        if (rows.length > 0) {
          this.quotientMetrics = rows.map((r: any, idx: number) => ({
            name: r.label,
            label: r.label,
            score: typeof r.value === 'number' ? r.value : 0,
            controls: typeof r.total === 'number' ? r.total : 0,
            passed: typeof r.passed === 'number' ? r.passed : 0,
            color: PALETTE[idx % PALETTE.length]
          }));
        } else {
          this.quotientMetrics = [];
        }
        this.updateRadarGeometry();
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.warn('[CyqQuotientTagDistribution] Error fetching quotient posture from DB:', err);
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  private updateRadarGeometry(): void {
    const N = this.quotientMetrics.length;
    if (N < 3) {
      this.axes = [];
      this.points = '';
      this.ringOuter = '';
      this.ringInner = '';
      this.ringCore = '';
      return;
    }

    const cx = 170;
    const cy = 170;
    const R = 115;

    this.ringOuter = this.computeRingPolygon(1.0, cx, cy, R, N);
    this.ringInner = this.computeRingPolygon(0.66, cx, cy, R, N);
    this.ringCore = this.computeRingPolygon(0.33, cx, cy, R, N);

    this.axes = this.quotientMetrics.map((m, i) => {
      const angle = (i * 2 * Math.PI / N) - Math.PI / 2;
      const x = Number((cx + R * Math.cos(angle)).toFixed(1));
      const y = Number((cy + R * Math.sin(angle)).toFixed(1));

      const r = Math.max(12, (m.score / 100) * R);
      const dotX = Number((cx + r * Math.cos(angle)).toFixed(1));
      const dotY = Number((cy + r * Math.sin(angle)).toFixed(1));

      const labelDist = R + 22;
      const labelX = Number((cx + labelDist * Math.cos(angle)).toFixed(1));
      const labelY = Number((cy + labelDist * Math.sin(angle) + 4).toFixed(1));

      return {
        label: m.label || m.name,
        x, y,
        dotX, dotY,
        labelX, labelY
      };
    });

    this.points = this.axes.map(a => `${a.dotX},${a.dotY}`).join(' ');
  }

  private computeRingPolygon(fraction: number, cx: number, cy: number, R: number, N: number): string {
    const pts: string[] = [];
    for (let i = 0; i < N; i++) {
      const angle = (i * 2 * Math.PI / N) - Math.PI / 2;
      const px = (cx + fraction * R * Math.cos(angle)).toFixed(1);
      const py = (cy + fraction * R * Math.sin(angle)).toFixed(1);
      pts.push(`${px},${py}`);
    }
    return pts.join(' ');
  }
}

