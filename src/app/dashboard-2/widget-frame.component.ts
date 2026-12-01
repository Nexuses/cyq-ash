import { ChangeDetectionStrategy, Component, HostListener, Input, Type, signal } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { CyqIconComponent } from '../ui/cyq-icon.component';
import { SpotlightDirective } from '../ui/interaction.directives';

/**
 * Standard card frame for every Dashboard 2 widget: icon · title · subtitle · lens chip · expand.
 * The widget component renders the body only. "Expand" opens the same component full-screen in place.
 */
@Component({
  selector: 'cq-w2-frame',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet, CyqIconComponent, SpotlightDirective],
  template: `
    <!-- Entrance animation lives on the card, not the host: a transformed ancestor would trap the fixed full-screen overlay. -->
    <article class="cq-card cq-anim-host frame cq-enter" cqSpotlight>
      <header class="cq-card-head head">
        <span class="cq-icon-chip"><cq-icon [name]="icon" [size]="16" /></span>
        <div class="titles">
          <h3 class="cq-card-title">{{ title }}</h3>
          <p class="cq-card-sub">{{ subtitle }}</p>
        </div>
        <span class="cq-spacer"></span>
        <span class="cq-chip lens">{{ lens }}</span>
        <button class="cq-btn is-icon cq-anim-host" (click)="expanded.set(true)" [attr.aria-label]="'Expand ' + title" title="Expand">
          <cq-icon name="expand" [size]="14" />
        </button>
      </header>
      <div class="body">
        @if (!expanded()) {
          <ng-container *ngComponentOutlet="component; inputs: inputs ?? {}" />
        } @else {
          <div class="placeholder">Open in full screen</div>
        }
      </div>
    </article>

    @if (expanded()) {
      <div class="fs-scrim" (click)="expanded.set(false)"></div>
      <section class="fs cq-app" role="dialog" aria-modal="true" [attr.aria-label]="title">
        <header class="cq-card-head head">
          <span class="cq-icon-chip"><cq-icon [name]="icon" [size]="16" /></span>
          <div class="titles">
            <h3 class="cq-card-title">{{ title }}</h3>
            <p class="cq-card-sub">{{ subtitle }}</p>
          </div>
          <span class="cq-spacer"></span>
          <span class="cq-chip lens">{{ lens }}</span>
          <button class="cq-btn is-icon cq-anim-host" (click)="expanded.set(false)" aria-label="Close full screen"><cq-icon name="close" [size]="14" /></button>
        </header>
        <div class="fs-body is-expanded">
          <ng-container *ngComponentOutlet="component; inputs: inputs ?? {}" />
        </div>
      </section>
    }
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .frame { height: 100%; display: flex; flex-direction: column; }
    .head { align-items: flex-start; }
    .titles { min-width: 0; }
    .cq-card-sub { margin-top: 2px; }
    .lens { flex: none; }
    /* Widgets size themselves with @container (w2 …) queries: same component, card or full screen. */
    .body, .fs-body { container: w2 / inline-size; }
    .body { flex: 1; min-height: 0; min-width: 0; display: flex; flex-direction: column; }
    .body > * { flex: 1; min-width: 0; }
    .placeholder { display: grid; place-items: center; min-height: 160px; color: var(--cq-text-3); font: var(--cq-text-small); border: 1px dashed var(--cq-border); border-radius: var(--cq-r-inner); }
    .fs-scrim { position: fixed; inset: 0; z-index: 70; background: rgba(6, 5, 14, .55); backdrop-filter: blur(4px); animation: cq-fade var(--cq-d-base) var(--cq-ease); }
    .fs {
      position: fixed; z-index: 75; inset: 16px; display: flex; flex-direction: column; gap: var(--cq-s3);
      padding: var(--cq-s6); border-radius: 24px; overflow: hidden;
      background: var(--cq-surface-solid); border: 1px solid var(--cq-border-strong);
      box-shadow: 0 40px 120px -30px rgba(0,0,0,.7);
      animation: cq-rise 350ms var(--cq-ease) both;
    }
    .fs-body { flex: 1; min-height: 0; overflow: auto; }
    @media (max-width: 639px) {
      .lens { display: none; }
      .fs { inset: 6px; padding: var(--cq-s4); border-radius: 18px; }
    }
  `],
})
export class W2FrameComponent {
  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
  @Input() icon = 'grid';
  @Input() lens = '';
  @Input({ required: true }) component!: Type<unknown>;
  @Input() inputs?: Record<string, unknown>;
  protected readonly expanded = signal(false);

  @HostListener('document:keydown.escape')
  onEsc(): void { this.expanded.set(false); }
}
