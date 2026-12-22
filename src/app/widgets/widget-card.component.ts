import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { WidgetDef } from './widget.model';

/**
 * Glass panel around one widget: readable title, sheet widget ID, optional link hint, and body.
 * `fill` makes the card take its container's height and scroll its body (builder canvas).
 */
@Component({
  selector: 'cq-widget-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet, CyqIconComponent],
  host: {
    '[class.is-fill]': 'fill',
    '[style.min-height.px]': 'hostMinHeight ?? null',
  },
  template: `
    <article class="panel cq-glass-panel" [class.fill]="fill">
      <header class="head" [class.drag-handle]="draggable">
        <div class="titles">
          <h3 class="title">{{ def.name }}</h3>
          @if (!compact) { <p class="sub">{{ def.summary }}</p> }
        </div>
        <span class="spacer"></span>
        @if (def.linkedTo) {
          <span class="link" [attr.title]="def.linkedTo" [attr.aria-label]="def.linkedTo" role="img"><cq-icon name="network" [size]="13" /></span>
        }
        @if (def.code) { <span class="code">{{ def.code }}</span> }
        <ng-content select="[card-actions]" />
      </header>
      <div class="body">
        <ng-container *ngComponentOutlet="def.component; inputs: def.inputs ?? {}" />
      </div>
    </article>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; min-width: 0; container: wcard / inline-size; }
    :host(.is-fill) { height: 100%; min-height: 0 !important; }
    .panel {
      display: flex; flex-direction: column; min-width: 0;
      flex: 1 1 auto;
    }
    .panel.fill { height: 100%; overflow: hidden; }
    .head {
      display: flex; align-items: center; gap: 10px; padding: 12px 18px 10px;
      border-bottom: 1px solid var(--cq-border);
    }
    .drag-handle { cursor: grab; }
    .drag-handle:active { cursor: grabbing; }
    .titles { min-width: 0; }
    .title {
      margin: 0; font: var(--cq-text-title); letter-spacing: -.01em; text-transform: none;
      color: var(--cq-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .sub { margin: 3px 0 0; font: var(--cq-text-small); color: var(--cq-text-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .spacer { flex: 1; }
    .link { color: var(--cq-accent-2); display: inline-flex; }
    .code {
      flex: none; font: var(--cq-text-data); color: var(--cq-text-3); padding: 4px 8px;
      border: 1px solid var(--cq-border); border-radius: var(--cq-r-pill);
    }
    .body { padding: var(--cq-s4) var(--cq-s5) var(--cq-s5); min-width: 0; container: w2 / inline-size; box-sizing: border-box; }
    .fill .body { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; align-items: stretch; }
    .fill .body > * { flex: 1 1 auto; width: 100%; min-height: 0; }
    @container wcard (max-width: 420px) {
      .code, .sub { display: none; }
    }
  `],
})
export class WidgetCardComponent {
  @Input({ required: true }) def!: WidgetDef;
  @Input() fill = false;
  @Input() compact = false;
  @Input() draggable = false;
  /** Optional min height from dashboard grid rhythm (px). */
  @Input() hostMinHeight?: number;
}