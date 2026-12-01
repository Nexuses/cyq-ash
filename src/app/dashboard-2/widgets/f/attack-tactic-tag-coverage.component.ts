import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { CountUpDirective } from '../../../ui/interaction.directives';

interface TacticTile {
  label: string;
  value: number;
  id: string;
  mappedControls?: number;
}

type Band = 'strong' | 'solid' | 'moderate' | 'low';

/**
 * ATT&CK tactic tag coverage (legacy: cyq-attack-tactic-tag-coverage.component.ts).
 * Same 12 tactic tiles, same values and the same 80 / 65 / 50 banding; modern skin only.
 */
@Component({
  selector: 'cq-w2-attack-tactic-tag-coverage',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CountUpDirective],
  template: `
    <div class="wrap">
      <div class="summary">
        <div class="legend" aria-label="Coverage bands">
          @for (b of bands; track b.key) {
            <span class="lg" [class.dim]="focus() && focus() !== b.key"
                  (pointerenter)="focus.set(b.key)" (pointerleave)="focus.set(null)">
              <i [attr.data-band]="b.key"></i>{{ b.label }} <em>{{ b.range }}</em> <b>{{ counts()[b.key] }}</b>
            </span>
          }
        </div>
        <span class="cq-data total">{{ tiles.length }} tactics</span>
      </div>

      <div class="grid" role="list">
        @for (t of tiles; track t.id; let i = $index) {
          <article class="tile" role="listitem" tabindex="0" [attr.data-band]="band(t.value)" [style.--i]="i"
                   [class.dim]="focus() && focus() !== band(t.value)"
                   [attr.aria-label]="t.label + ' ' + t.value + ' percent, ' + tileStatus(t.value) + (t.mappedControls ? ', ' + t.mappedControls + ' gaps' : '')">
            <div class="t-head">
              <span class="t-id">{{ t.id }}</span>
              @if (t.mappedControls) { <span class="t-gaps">{{ t.mappedControls }} gaps</span> }
            </div>
            <strong class="t-name">{{ t.label }}</strong>
            <div class="t-row">
              <span class="t-val"><span [cqCountUp]="t.value"></span><small>%</small></span>
              <span class="t-status">{{ tileStatus(t.value) }}</span>
            </div>
            <div class="t-bar"><i [style.width.%]="t.value"></i></div>
          </article>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .wrap { display: flex; flex-direction: column; gap: var(--cq-s3); height: 100%; }
    .summary { display: flex; align-items: center; gap: var(--cq-s3); flex-wrap: wrap; }
    .total { margin-left: auto; color: var(--cq-text-3); }
    .legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font: var(--cq-text-data); color: var(--cq-text-2); }
    .lg { display: inline-flex; align-items: center; gap: 6px; cursor: default; transition: opacity var(--cq-d-fast) var(--cq-ease); }
    .lg em { font-style: normal; color: var(--cq-text-3); }
    .lg b { color: var(--cq-text); font-weight: 700; }
    .lg i { width: 10px; height: 10px; border-radius: 3px; background: var(--band); }
    .lg.dim { opacity: .4; }

    [data-band="strong"] { --band: var(--cq-good); }
    [data-band="solid"] { --band: color-mix(in srgb, var(--cq-good) 70%, var(--cq-low)); }
    [data-band="moderate"] { --band: var(--cq-medium); }
    [data-band="low"] { --band: var(--cq-critical); }

    .grid { display: grid; grid-template-columns: 1fr; gap: 10px; }
    @container w2 (min-width: 420px) { .grid { grid-template-columns: repeat(2, 1fr); } }
    @container w2 (min-width: 640px) { .grid { grid-template-columns: repeat(3, 1fr); } }
    @container w2 (min-width: 860px) { .grid { grid-template-columns: repeat(4, 1fr); } }

    .tile {
      position: relative; overflow: hidden;
      min-height: 112px; padding: 12px 14px; border-radius: var(--cq-r-inner);
      display: flex; flex-direction: column; justify-content: space-between; gap: 6px;
      background: color-mix(in srgb, var(--band) 12%, var(--cq-surface-2));
      border: 1px solid color-mix(in srgb, var(--band) 30%, var(--cq-border));
      color: var(--cq-text);
      animation: cq-rise 550ms var(--cq-ease) both; animation-delay: calc(var(--i) * 40ms);
      transition: transform var(--cq-d-base) var(--cq-ease), border-color var(--cq-d-fast) var(--cq-ease), opacity var(--cq-d-base) var(--cq-ease), box-shadow var(--cq-d-base) var(--cq-ease);
    }
    .tile::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 3px; background: var(--band); }
    .tile:hover, .tile:focus-visible {
      transform: translateY(-2px); border-color: var(--band);
      box-shadow: 0 12px 26px -16px var(--band);
    }
    .tile:focus-visible { outline: 2px solid var(--cq-accent); outline-offset: 2px; }
    .tile.dim { opacity: .35; }
    .t-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
    .t-id { font: var(--cq-text-label); letter-spacing: .06em; color: var(--cq-text-3); }
    .t-gaps { font: var(--cq-text-data); font-weight: 600; padding: 2px 7px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); color: var(--cq-text-2); font-variant-numeric: tabular-nums; }
    .t-name { font: var(--cq-text-title); color: var(--cq-text); }
    .t-row { display: flex; justify-content: space-between; align-items: baseline; }
    .t-val { font: var(--cq-text-metric-sm); font-variant-numeric: tabular-nums; letter-spacing: -.01em; color: var(--band); }
    .t-val small { font-size: 13px; margin-left: 1px; }
    .t-status { font: var(--cq-text-label); letter-spacing: .06em; text-transform: uppercase; color: var(--band); }
    .t-bar { height: 4px; border-radius: var(--cq-r-pill); background: var(--cq-surface-3); overflow: hidden; }
    .t-bar i { display: block; height: 100%; border-radius: inherit; background: var(--band); transform-origin: left; animation: grow var(--cq-d-draw) var(--cq-ease) both; animation-delay: calc(var(--i) * 40ms + 150ms); }
    @keyframes grow { from { transform: scaleX(0); } }
    @media (prefers-reduced-motion: reduce) { .tile, .t-bar i { animation: none; } }
  `],
})
export class W2AttackTacticTagCoverageComponent {
  /** Values exactly as hard-coded in the legacy widget. */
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

  protected readonly bands: Array<{ key: Band; label: string; range: string }> = [
    { key: 'strong', label: 'Strong', range: '≥80' },
    { key: 'solid', label: 'Solid', range: '65–79' },
    { key: 'moderate', label: 'Moderate', range: '50–64' },
    { key: 'low', label: 'Low', range: '<50' },
  ];

  protected readonly focus = signal<Band | null>(null);
  protected readonly counts = computed(() => {
    const c: Record<Band, number> = { strong: 0, solid: 0, moderate: 0, low: 0 };
    for (const t of this.tiles) c[this.band(t.value)]++;
    return c;
  });

  protected band(value: number): Band {
    if (value >= 80) return 'strong';
    if (value >= 65) return 'solid';
    if (value >= 50) return 'moderate';
    return 'low';
  }

  protected tileStatus(value: number): string {
    if (value >= 80) return 'Strong';
    if (value >= 65) return 'Solid';
    if (value >= 50) return 'Moderate';
    return 'Low';
  }
}
