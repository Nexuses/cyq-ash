import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';

interface TacticTile {
  label: string;
  value: number;
  id: string;
  mappedControls?: number;
}

@Component({
  selector: 'app-cyq-attack-tactic-tag-coverage',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="widget-shell">
      <header class="widget-head">
        <div class="wh-left">
          <span class="wh-tag">MITRE ATT&amp;CK FRAMEWORK</span>
          <h2>ATT&amp;CK tactic tag coverage</h2>
        </div>
      </header>

      <div class="tile-grid">
        <article
          *ngFor="let tile of tiles"
          [style.background]="tileColor(tile.value)"
          class="tactic-tile"
        >
          <div class="tt-header">
            <span class="tt-id">{{ tile.id }}</span>
            <span class="tt-ctrls" *ngIf="tile.mappedControls">{{ tile.mappedControls }} gaps</span>
          </div>
          <strong class="tt-name">{{ tile.label }}</strong>
          <div class="tt-val-row">
            <span class="tt-val">{{ tile.value }}%</span>
            <span class="tt-status">{{ tileStatus(tile.value) }}</span>
          </div>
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
    .tile-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 14px;
      padding: 16px;
      border-radius: 22px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.06);
    }
    .tactic-tile {
      min-height: 116px;
      padding: 14px 16px;
      border-radius: 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      color: #fff;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.15), 0 6px 16px rgba(0, 0, 0, 0.3);
      transition: transform 0.2s ease, filter 0.2s ease;
      cursor: pointer;
    }
    .tactic-tile:hover {
      transform: translateY(-2px);
      filter: brightness(1.12);
    }
    .tt-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10.5px;
      opacity: 0.9;
    }
    .tt-id {
      font-weight: 800;
      letter-spacing: 0.04em;
    }
    .tt-ctrls {
      background: rgba(0, 0, 0, 0.25);
      padding: 1px 6px;
      border-radius: 6px;
      font-weight: 700;
    }
    .tt-name {
      font-size: 14.5px;
      font-weight: 800;
      line-height: 1.25;
      margin: 4px 0;
    }
    .tt-val-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }
    .tt-val {
      font-size: 26px;
      font-weight: 900;
      letter-spacing: -0.02em;
    }
    .tt-status {
      font-size: 11px;
      font-weight: 700;
      opacity: 0.9;
    }
    @media (max-width: 992px) {
      .tile-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    @media (max-width: 600px) {
      .tile-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CyqAttackTacticTagCoverageComponent implements OnInit {
  protected readonly tiles: TacticTile[] = [
    { id: 'TA0043', label: 'Reconnaissance', value: 47, mappedControls: 33 },
    { id: 'TA0001', label: 'Initial Access', value: 47, mappedControls: 579 },
    { id: 'TA0002', label: 'Execution', value: 42, mappedControls: 184 },
    { id: 'TA0003', label: 'Persistence', value: 58, mappedControls: 242 },
    { id: 'TA0004', label: 'Privilege Escalation', value: 74, mappedControls: 168 },
    { id: 'TA0005', label: 'Defense Evasion', value: 39, mappedControls: 412 },
    { id: 'TA0006', label: 'Credential Access', value: 42, mappedControls: 295 },
    { id: 'TA0007', label: 'Discovery', value: 76, mappedControls: 210 },
    { id: 'TA0008', label: 'Lateral Movement', value: 41, mappedControls: 156 },
    { id: 'TA0009', label: 'Collection', value: 87, mappedControls: 189 },
    { id: 'TA0011', label: 'Command and Control', value: 62, mappedControls: 214 },
    { id: 'TA0010', label: 'Exfiltration', value: 87, mappedControls: 125 },
  ];

  ngOnInit(): void {}

  protected tileColor(value: number): string {
    if (value >= 80) return 'linear-gradient(135deg, #16a34a, #15803d)';
    if (value >= 65) return 'linear-gradient(135deg, #22c55e, #16a34a)';
    if (value >= 50) return 'linear-gradient(135deg, #d97706, #b45309)';
    return 'linear-gradient(135deg, #dc2626, #b91c1c)';
  }

  protected tileStatus(value: number): string {
    if (value >= 80) return 'Strong';
    if (value >= 65) return 'Solid';
    if (value >= 50) return 'Moderate';
    return 'Low';
  }
}
