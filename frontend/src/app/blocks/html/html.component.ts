import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { px, str } from '../../core/style.utils';

export interface HtmlConfig {
  html?: string;
  css?: string;
  backgroundColor?: string;
  width?: number | string;
  height?: number | string;
  padding?: number | string;
  margin?: number | string;
}

@Component({
  selector: 'app-html-block',
  template: `
    @if (rawHtml().trim()) {
      <div [style]="styles()" [innerHTML]="safeHtml()"></div>
    } @else {
      <div class="placeholder" [style]="styles()">Bloco HTML vazio (cole seu HTML nas propriedades)</div>
    }
  `,
  styles: `
    :host { display: block; }
    .placeholder {
      padding: 0.75rem 1rem;
      border: 1px dashed #9ca3af;
      background: #f3f4f6;
      color: #6b7280;
      font-size: 0.875rem;
    }
  `,
})
export class HtmlComponent {
  private sanitizer = inject(DomSanitizer);

  config = input<HtmlConfig>({});

  protected rawHtml = computed(() => this.config().html ?? '');

  protected safeHtml = computed(() => {
    const css = str(this.config().css);
    const content = (css ? `<style>${css}</style>` : '') + this.rawHtml();
    return this.sanitizer.bypassSecurityTrustHtml(content);
  });

  protected styles = computed(() => {
    const c = this.config();
    return {
      'background-color': str(c.backgroundColor),
      width: px(c.width),
      height: px(c.height),
      padding: px(c.padding),
      margin: px(c.margin),
    };
  });
}
