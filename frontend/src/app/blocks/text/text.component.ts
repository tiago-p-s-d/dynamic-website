import { Component, computed, input } from '@angular/core';
import { px, str } from '../../core/style.utils';

export interface TextConfig {
  text?: string;
  tag?: 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'span';
  color?: string;
  backgroundColor?: string;
  fontSize?: number | string;
  fontWeight?: number | string;
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  lineHeight?: number | string;
  width?: number | string;
  height?: number | string;
  margin?: number | string;
  padding?: number | string;
}

@Component({
  selector: 'app-text',
  template: `
    @switch (tag()) {
      @case ('h1') { <h1 [style]="styles()">{{ text() }}</h1> }
      @case ('h2') { <h2 [style]="styles()">{{ text() }}</h2> }
      @case ('h3') { <h3 [style]="styles()">{{ text() }}</h3> }
      @case ('h4') { <h4 [style]="styles()">{{ text() }}</h4> }
      @case ('span') { <span [style]="styles()">{{ text() }}</span> }
      @default { <p [style]="styles()">{{ text() }}</p> }
    }
  `,
  styles: `
    :host { display: block; }
    h1, h2, h3, h4, p { margin: 0; white-space: pre-line; }
  `,
})
export class TextComponent {
  config = input<TextConfig>({});

  protected text = computed(() => this.config().text ?? '');
  protected tag = computed(() => this.config().tag ?? 'p');

  protected styles = computed(() => {
    const c = this.config();
    return {
      color: str(c.color),
      'background-color': str(c.backgroundColor),
      'font-size': px(c.fontSize),
      'font-weight': str(c.fontWeight),
      'font-style': str(c.fontStyle),
      'text-align': str(c.textAlign),
      'line-height': str(c.lineHeight),
      width: px(c.width),
      height: px(c.height),
      margin: px(c.margin),
      padding: px(c.padding),
    };
  });
}
