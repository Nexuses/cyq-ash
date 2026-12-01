import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BASE_URL } from '../../constants';

interface TreemapBlock {
  label: string;
  value: string;
  col: string;
  row: string;
  color: string;
  count?: number;
}

@Component({
  selector: 'app-cyq-classifier-tag-breakdown',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="widget-shell">
      <header class="widget-head">
        <div class="wh-left">
          <span class="wh-tag">FINE-GRAINED TAXONOMY</span>
          <h2>Classifier tag breakdown</h2>
          <p class="wh-desc">Treemap representation of control density across fine-grained classifiers and defense capabilities.</p>
        </div>
      </header>

      <div class="treemap">
        <article
          *ngFor="let block of blocks"
          [style.gridColumn]="block.col"
          [style.gridRow]="block.row"
          [style.background]="block.color"
          class="tm-cell"
        >
          <div class="tm-top">
            <strong>{{ block.label }}</strong>
            <span class="tm-badge" *ngIf="block.count">{{ block.count }} controls</span>
          </div>
          <span class="tm-val">{{ block.value }}</span>
        </article>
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
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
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
    .treemap {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      grid-template-rows: repeat(4, 96px);
      gap: 12px;
      padding: 16px;
      border-radius: 22px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.06);
    }
    .tm-cell {
      padding: 16px;
      border-radius: 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      color: #fff;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12), 0 8px 24px rgba(0, 0, 0, 0.25);
      transition: transform 0.2s ease, filter 0.2s ease;
      cursor: pointer;
    }
    .tm-cell:hover {
      transform: translateY(-2px);
      filter: brightness(1.1);
    }
    .tm-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    strong {
      font-size: 16px;
      font-weight: 800;
      letter-spacing: -0.01em;
    }
    .tm-badge {
      font-size: 10.5px;
      font-weight: 700;
      background: rgba(0, 0, 0, 0.25);
      padding: 2px 8px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.15);
    }
    .tm-val {
      font-size: 32px;
      font-weight: 900;
      letter-spacing: -0.02em;
    }
    @media (max-width: 900px) {
      .treemap {
        grid-template-columns: repeat(2, 1fr);
        grid-template-rows: auto;
      }
      .tm-cell {
        min-height: 110px;
        grid-column: auto !important;
        grid-row: auto !important;
      }
    }
  `]
})
export class CyqClassifierTagBreakdownComponent implements OnInit {
  protected blocks: TreemapBlock[] = [
    { label: 'Technology', value: '91%', col: 'span 3', row: 'span 2', color: 'linear-gradient(135deg, #2f62ff, #1d4ed8)', count: 2843 },
    { label: 'Process', value: '9%', col: 'span 2', row: 'span 1', color: 'linear-gradient(135deg, #f59e0b, #d97706)', count: 281 },
    { label: 'Policy', value: '1%', col: 'span 1', row: 'span 1', color: 'linear-gradient(135deg, #64748b, #475569)', count: 31 },
    { label: 'Prevent', value: '61%', col: 'span 2', row: 'span 2', color: 'linear-gradient(135deg, #17a65b, #15803d)', count: 1906 },
    { label: 'Detect', value: '24%', col: 'span 1', row: 'span 2', color: 'linear-gradient(135deg, #7a3ff2, #6d28d9)', count: 750 },
    { label: 'Recover', value: '15%', col: 'span 3', row: 'span 1', color: 'linear-gradient(135deg, #ef4444, #b91c1c)', count: 468 },
  ];

  ngOnInit(): void {}
}
