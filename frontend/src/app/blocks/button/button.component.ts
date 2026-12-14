import { Component, computed, input } from '@angular/core';
import { px, str } from '../../core/style.utils';

export interface ButtonConfig {
  label?: string;
  href?: string;
  target?: '_self' | '_blank';
  color?: string;
  backgroundColor?: string;
  fontSize?: number | string;
  fontWeight?: number | string;
  borderRadius?: number | string;
  paddingX?: number | string;
  paddingY?: number | string;
  width?: number | string;
  height?: number | string;
  margin?: number | string;
  align?: 'left' | 'center' | 'right';
}

@Component({
  selector: 'app-button-block',
  template: `
    <div class="wrap" [style.text-align]="align()">
      @if (href()) {
        <a class="btn" [href]="href()" [target]="target()" [rel]="target() === '_blank' ? 'noopener noreferrer' : null" [style]="styles()">
          {{ label() }}
        </a>
      } @else {
        <button type="button" class="btn" [style]="styles()">{{ label() }}</button>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .btn {
      display: inline-block;
      border: 0;
      cursor: pointer;
      text-decoration: none;
      font-family: inherit;
      line-height: 1.2;
    }
  `,
})
export class ButtonComponent {
  config = input<ButtonConfig>({});

  protected label = computed(() => this.config().label || 'Botão');
  protected href = computed(() => str(this.config().href));
  protected target = computed(() => this.config().target ?? '_self');
  protected align = computed(() => this.config().align ?? 'left');

  protected styles = computed(() => {
    const c = this.config();
    const py = px(c.paddingY) ?? '10px';
    const pxVal = px(c.paddingX) ?? '20px';
    return {
      color: str(c.color) ?? '#ffffff',
      'background-color': str(c.backgroundColor) ?? '#2563eb',
      'font-size': px(c.fontSize) ?? '16px',
      'font-weight': str(c.fontWeight) ?? '600',
      'border-radius': px(c.borderRadius) ?? '6px',
      padding: `${py} ${pxVal}`,
      width: px(c.width),
      height: px(c.height),
      margin: px(c.margin),
    };
  });
}
