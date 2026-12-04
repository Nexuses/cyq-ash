import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { WidgetDef } from './widget.model';

/**
 * Portal-style panel around one widget: mono caps title, the sheet widget ID, an optional
 * "follows" hint, header actions (projected) and the widget body.
 * `fill` makes the card take its container's height and scroll its body (builder canvas).
 */
@Component({
  selector: 'cq-widget-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet, CyqIconComponent],
  host: { '[class.is-fill]': 'fill' },
  template: `
    <article class="panel" [class.fill]="fill">
      <header class="head" [class.drag-handle]="draggable">
        <span class="ico"><cq-icon [name]="def.icon" [size]="15" /></span>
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
    :host(.is-fill) { height: 100%; }
    .panel {
      position: relative; display: flex; flex-direction: column; min-width: 0;
      background: var(--cq-surface-solid); border: 1px solid var(--cq-border);
      border-radius: var(--cq-r-card); box-shadow: var(--cq-shadow);
    }
    /* Corner ticks, as on the portal panels */
    .panel::before, .panel::after {
      content: ''; position: absolute; width: 10px; height: 10px; pointer-events: none;
      border-color: var(--cq-border-strong); border-style: solid;
    }
    .panel::before { top: -1px; left: -1px; border-width: 1px 0 0 1px; }
    .panel::after { bottom: -1px; right: -1px; border-width: 0 1px 1px 0; }
    /* Grow to the row height so cards side by side end on the same line. */
    .panel { flex: 1 1 auto; }
    .panel.fill { height: 100%; }
    .head {
      display: flex; align-items: center; gap: 10px; padding: 12px 14px 10px;
      border-bottom: 1px solid var(--cq-border);
    }
    .drag-handle { cursor: grab; }
    .drag-handle:active { cursor: grabbing; }
    .ico {
      width: 28px; height: 28px; flex: none; display: grid; place-items: center;
      border: 1px solid var(--cq-border-strong); border-radius: var(--cq-r-chip);
      color: var(--cq-accent-3); background: var(--cq-surface-2);
    }
    .titles { min-width: 0; }
    .title {
      margin: 0; font: var(--cq-text-label); font-size: 12px; letter-spacing: .08em; text-transform: uppercase;
      color: var(--cq-accent-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .sub { margin: 3px 0 0; font: var(--cq-text-small); color: var(--cq-text-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .spacer { flex: 1; }
    .link { color: var(--cq-accent-2); display: inline-flex; }
    .code {
      flex: none; font: var(--cq-text-data); color: var(--cq-text-3); padding: 3px 6px;
      border: 1px solid var(--cq-border); border-radius: var(--cq-r-chip);
    }
    /* "w2" is the container name the reused widget styles query. */
    .body { padding: 14px; min-width: 0; container: w2 / inline-size; }
    .fill .body { flex: 1; min-height: 0; overflow: auto; } /* no overscroll containment: at the end the wheel goes on to the page */
    @container wcard (max-width: 420px) {
      .code, .sub { display: none; }
    }
  `],
})
export class WidgetCardComponent {
  @Input({ required: true }) def!: WidgetDef;
  /** Fill the container height and scroll the body (builder canvas). */
  @Input() fill = false;
  /** Hide the summary line. */
  @Input() compact = false;
  /** Header acts as a drag handle (builder). */
  @Input() draggable = false;
}
