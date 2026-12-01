import { Component, Input, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';

type IconName = string; // Boxicons class suffix, e.g., "bxs-up-arrow", "bx-plus"
type IconStyle = 'bx' | 'bxs' | 'bxl'; // outline, solid, logos
type IconBackground = 'none' | 'circle' | 'square';

@Component({
  selector: 'ui-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="ui-icon" [ngClass]="bgClass" [style.width.px]="containerSize" [style.height.px]="containerSize" [style.backgroundColor]="resolvedBackgroundColor">
      <i [attr.class]="computedClassString" [style.fontSize.px]="iconSize" [style.color]="color || null" [attr.aria-hidden]="ariaHidden"></i>
    </span>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; justify-content: center; line-height: 1; }
    .ui-icon { display: inline-flex; align-items: center; justify-content: center; color: inherit; }
    .bg-circle { border-radius: 50%; }
    .bg-square { border-radius: 8px; }
    .bg-circle, .bg-square { background: var(--gray-100); color: inherit; }
    i { display: inline-block; vertical-align: middle; color: inherit; font-family: 'boxicons' !important; font-style: normal; font-weight: normal; line-height: 1; }
  `]
  , encapsulation: ViewEncapsulation.None
})
export class UIIconComponent {
  @Input() name: IconName = 'bx-dot';
  @Input() style: IconStyle = 'bx';
  @Input() size = 20; // logical size knob (px for icon glyph)
  @Input() background: IconBackground = 'none';
  @Input() containerPadding = 8; // inner padding around icon when background used
  @Input() ariaHidden: boolean | null = true;
  @Input() color?: string; // CSS color value
  @Input() backgroundColor?: string; // CSS color value for the container

  get computedClass(): string[] {
    // Normalize: consumers can pass either full class name or suffix
    const parts = this.name.split(' ');
    // Ensure the style prefix exists for first token
    const normalized = parts.map((token, index) => {
      if (index === 0 && !/^bx[sxl]-/.test(token)) {
        return `${this.style}-${token}`;
      }
      return token;
    });
    // Always include root style class
    return ['bx', ...normalized];
  }
  get computedClassString(): string {
    return this.computedClass.join(' ');
  }

  get iconSize(): number { return this.size; }
  get containerSize(): number | null {
    if (this.background === 'none') return null;
    return this.size + this.containerPadding * 2;
  }
  get bgClass(): string[] {
    if (this.background === 'circle') return ['bg-circle'];
    if (this.background === 'square') return ['bg-square'];
    return [];
  }
  get resolvedBackgroundColor(): string | null {
    if (this.background === 'none') return null;
    if (this.backgroundColor) return this.backgroundColor;
    return 'var(--gray-100)';
  }
}


