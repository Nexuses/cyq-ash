import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { BASE_URL } from '../../constants';

interface SkillRow {
  skill: string;
  count: number;
  pct: number;
  color: string;
}

@Component({
  selector: 'app-cyq-skill-persona-tag-distribution',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="widget-shell">
      <header class="widget-head">
        <div class="wh-left">
          <span class="wh-tag">RESOURCE ALLOCATION</span>
          <h2>Skill / persona tag distribution</h2>
        </div>
      </header>

      <div class="panel">
        <div class="donut-box">
          <div class="donut" [style.background]="gradient"></div>
          <div class="donut-core">
            <span class="core-val">{{ totalGaps | number }}</span>
            <span class="core-lbl">Open Gaps</span>
          </div>
        </div>

        <div class="legend">
          <article *ngFor="let row of rows" class="persona-row">
            <i class="dot" [style.background]="row.color"></i>
            <div class="info">
              <span class="p-name">{{ row.skill }}</span>
            </div>
            <div class="stat">
              <strong>{{ row.pct }}%</strong>
              <span class="p-cnt">{{ row.count | number }} gaps</span>
            </div>
          </article>
        </div>
      </div>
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
    .panel {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 28px;
      align-items: center;
      padding: 20px 24px;
      border-radius: 22px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.06);
    }
    .donut-box {
      position: relative;
      width: 220px;
      height: 220px;
      margin: auto;
    }
    .donut {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      box-shadow: 0 0 24px rgba(0, 0, 0, 0.5);
      transition: background 0.3s ease;
    }
    .donut-core {
      position: absolute;
      inset: 42px;
      border-radius: 50%;
      background: #050505;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .core-val {
      font-size: 24px;
      font-weight: 900;
      color: #ffffff;
      line-height: 1;
    }
    .core-lbl {
      font-size: 10px;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-top: 4px;
    }
    .legend {
      display: grid;
      gap: 12px;
    }
    .persona-row {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 12px 16px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.06);
      transition: background 0.15s ease, transform 0.15s ease;
    }
    .persona-row:hover {
      background: rgba(255, 255, 255, 0.06);
      transform: translateX(2px);
    }
    .dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .info {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .p-name {
      font-size: 14px;
      font-weight: 800;
      color: #f1f5f9;
      letter-spacing: 0.02em;
    }
    .stat {
      text-align: right;
      display: flex;
      flex-direction: column;
    }
    .stat strong {
      font-size: 15px;
      font-weight: 900;
      color: #ffffff;
    }
    .p-cnt {
      font-size: 11px;
      color: #64748b;
    }
    @media (max-width: 900px) {
      .panel {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CyqSkillPersonaTagDistributionComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);

  protected totalGaps: number = 0;
  protected rows: SkillRow[] = [];
  protected gradient: string = 'conic-gradient(rgba(255,255,255,0.08) 0 100%)';

  ngOnInit(): void {
    this.loadData();
  }

  private loadData(): void {
    this.http.get<any>(`${BASE_URL}/executive-dashboard/open-gaps`).subscribe({
      next: (res) => {
        const gaps = (res && res.gaps) ? res.gaps : [];
        const counts: Record<string, number> = { L1: 0, L2: 0, L3: 0 };
        for (const g of gaps) {
          const sk = String(g.skill || '').trim().toUpperCase();
          if (sk.includes('L1')) {
            counts['L1']++;
          } else if (sk.includes('L3')) {
            counts['L3']++;
          } else {
            counts['L2']++;
          }
        }
        this.totalGaps = gaps.length || (counts['L1'] + counts['L2'] + counts['L3']);
        const tot = this.totalGaps || 1;
        this.rows = [
          { skill: 'L1', count: counts['L1'], pct: Math.round((counts['L1'] / tot) * 1000) / 10, color: '#10b981' },
          { skill: 'L2', count: counts['L2'], pct: Math.round((counts['L2'] / tot) * 1000) / 10, color: '#38bdf8' },
          { skill: 'L3', count: counts['L3'], pct: Math.round((counts['L3'] / tot) * 1000) / 10, color: '#a855f7' },
        ];
        this.updateGradient();
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.warn('[SkillPersonaTagDistribution] Error fetching open gaps from DB:', err);
      }
    });
  }

  private updateGradient(): void {
    if (!this.rows.length || !this.totalGaps) {
      this.gradient = 'conic-gradient(rgba(255,255,255,0.08) 0 100%)';
      return;
    }
    let currentDeg = 0;
    const segments: string[] = [];
    for (const r of this.rows) {
      const deg = (r.count / this.totalGaps) * 360;
      segments.push(`${r.color} ${currentDeg.toFixed(1)}deg ${(currentDeg + deg).toFixed(1)}deg`);
      currentDeg += deg;
    }
    this.gradient = `conic-gradient(${segments.join(', ')})`;
  }
}
