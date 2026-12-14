import { Component, computed, input } from '@angular/core';
import { px, str } from '../../core/style.utils';

export interface ContainerConfig {
  direction?: 'column' | 'row';
  gap?: number | string;
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  alignItems?: 'stretch' | 'flex-start' | 'center' | 'flex-end';
  flexWrap?: 'nowrap' | 'wrap';
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number | string;
  borderRadius?: number | string;
  padding?: number | string;
  margin?: number | string;
  width?: number | string;
  height?: number | string;
  maxWidth?: number | string;
}

@Component({
  selector: 'app-container-block',
  template: `
    <div class="container-box" [style]="styles()">
      <ng-content />
    </div>
  `,
  styles: `
    :host { display: block; }
    .container-box {
      display: flex;
      min-height: 48px;
      box-sizing: border-box;
    }
  `,
})
export class ContainerComponent {
  config = input<ContainerConfig>({});

  protected styles = computed(() => {
    const c = this.config();
    const bw = px(c.borderWidth);
    const bc = str(c.borderColor);
    return {
      'flex-direction': c.direction ?? 'column',
      gap: px(c.gap) ?? '12px',
      'justify-content': str(c.justifyContent),
      'align-items': str(c.alignItems),
      'flex-wrap': str(c.flexWrap),
      'background-color': str(c.backgroundColor),
      border: bw || bc ? `${bw ?? '1px'} solid ${bc ?? '#d1d5db'}` : null,
      'border-radius': px(c.borderRadius),
      padding: px(c.padding) ?? '16px',
      margin: px(c.margin),
      width: px(c.width),
      height: px(c.height),
      'max-width': px(c.maxWidth),
    };
  });
}
