import { Component, computed, input } from '@angular/core';
import { px, str } from '../../core/style.utils';

export interface ImageConfig {
  src?: string;
  alt?: string;
  width?: number | string;
  height?: number | string;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none';
  borderRadius?: number | string;
  margin?: number | string;
  align?: 'left' | 'center' | 'right';
}

@Component({
  selector: 'app-image-block',
  template: `
    <div class="wrap" [style.text-align]="align()">
      @if (src()) {
        <img [src]="src()" [alt]="alt()" [style]="styles()" />
      } @else {
        <div class="placeholder" [style]="styles()">Imagem sem URL (configure o campo src)</div>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    img { max-width: 100%; display: inline-block; vertical-align: middle; }
    .placeholder {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 120px;
      width: 100%;
      border: 1px dashed #9ca3af;
      background: #f3f4f6;
      color: #6b7280;
      font-size: 0.875rem;
      padding: 1rem;
      box-sizing: border-box;
    }
  `,
})
export class ImageComponent {
  config = input<ImageConfig>({});

  protected src = computed(() => str(this.config().src));
  protected alt = computed(() => this.config().alt ?? '');
  protected align = computed(() => this.config().align ?? 'left');

  protected styles = computed(() => {
    const c = this.config();
    return {
      width: px(c.width),
      height: px(c.height),
      'object-fit': str(c.objectFit),
      'border-radius': px(c.borderRadius),
      margin: px(c.margin),
    };
  });
}
