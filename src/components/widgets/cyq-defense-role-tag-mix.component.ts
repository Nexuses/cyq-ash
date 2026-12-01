import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';

interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

@Component({
  selector: 'app-cyq-defense-role-tag-mix',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="shell">
      <article class="card">
        <header class="head">
          <div class="head-left">
            <span class="head-tag">CONTROL NATURE</span>
            <h2>Defense Role tag mix</h2>
            <span class="head-sub">Preventive vs Detective vs Recovery &amp; Telemetry</span>
          </div>
          <div class="head-total">
            Total Controls: <b>{{ total }}</b>
          </div>
        </header>

        <div class="content-body">
          <div class="body-chart">
            <svg viewBox="0 0 280 220" class="donut" aria-label="Defense role tag mix chart">
              <circle cx="140" cy="102" r="68" class="ring-bg"></circle>
              <circle
                *ngFor="let slice of slices; let i = index"
                cx="140"
                cy="102"
                r="68"
                class="ring"
                [attr.stroke]="slice.color"
                [attr.stroke-dasharray]="dashArray(slice.value)"
                [attr.stroke-dashoffset]="dashOffset(i)"
              ></circle>
              <circle cx="140" cy="102" r="44" class="donut-hole"></circle>
            </svg>
          </div>

          <div class="legend">
            <div class="lg" *ngFor="let slice of slices">
              <span class="sw" [style.background]="slice.color"></span>
              <span class="lg-label">{{ slice.label }}</span>
              <span class="lg-val"><b>{{ slice.value }}</b> ({{ percent(slice.value) }}%)</span>
            </div>
          </div>
        </div>
      </article>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .shell {
      padding: 0;
    }
    .card {
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 24px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 16px 42px rgba(0, 0, 0, 0.24);
      padding: 22px 24px;
    }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 16px;
      gap: 12px;
      flex-wrap: wrap;
    }
    .head-tag {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #0070B9;
      display: block;
      margin-bottom: 4px;
    }
    .head h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      color: #ffffff;
    }
    .head-sub {
      color: #94a3b8;
      font-size: 12px;
      font-weight: 600;
      display: block;
      margin-top: 3px;
    }
    .head-total {
      font-size: 13px;
      color: #cbd5e1;
      padding: 6px 12px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .head-total b {
      color: #38bdf8;
    }
    .content-body {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 24px;
      align-items: center;
      background: rgba(3, 36, 58, 0.35);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 20px;
      padding: 16px 20px;
    }
    .body-chart {
      display: flex;
      justify-content: center;
      align-items: center;
    }
    .donut {
      width: 260px;
      height: 200px;
      display: block;
    }
    .ring-bg, .ring {
      fill: none;
      stroke-width: 26;
      transform: rotate(-90deg);
      transform-origin: 140px 102px;
      transition: stroke-dasharray 0.35s ease;
    }
    .ring-bg {
      stroke: rgba(255, 255, 255, 0.08);
    }
    .donut-hole {
      fill: #03243A;
      stroke: rgba(255, 255, 255, 0.08);
      stroke-width: 1;
    }
    .legend {
      display: grid;
      gap: 10px;
    }
    .lg {
      font-size: 14px;
      color: #e2e8f0;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.06);
    }
    .lg-label {
      flex: 1;
      font-weight: 600;
    }
    .lg-val {
      color: #94a3b8;
    }
    .lg b {
      font-weight: 800;
      color: #ffffff;
    }
    .sw {
      width: 12px;
      height: 12px;
      border-radius: 3px;
      display: inline-block;
      flex-shrink: 0;
    }
    @media (max-width: 768px) {
      .content-body {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CyqDefenseRoleTagMixComponent implements OnInit {
  protected readonly slices: DonutSlice[] = [
    { label: 'Preventive', value: 1840, color: '#2f62ff' },
    { label: 'Detective', value: 764, color: '#16a34a' },
    { label: 'Telemetry & Logging', value: 320, color: '#38bdf8' },
    { label: 'Recovery & Restore', value: 142, color: '#f59e0b' },
    { label: 'Responsive', value: 59, color: '#ef4444' },
  ];

  private readonly circumference = 2 * Math.PI * 68;
  protected readonly total = this.slices.reduce((sum, slice) => sum + slice.value, 0);

  ngOnInit(): void {}

  protected dashArray(value: number): string {
    const arc = (value / this.total) * this.circumference;
    return `${arc} ${this.circumference - arc}`;
  }

  protected dashOffset(index: number): number {
    const used = this.slices.slice(0, index).reduce((sum, slice) => sum + (slice.value / this.total) * this.circumference, 0);
    return -used;
  }

  protected percent(value: number): number {
    return Math.round((value / this.total) * 100);
  }
}
