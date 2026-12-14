import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

const escapeAttr = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Renders user-defined component types from their HTML `template` + `config`. */
@Component({
  selector: 'app-dynamic-block',
  template: `<div [innerHTML]="rendered()"></div>`,
  styles: `:host { display: block; }`,
})
export class DynamicBlockComponent {
  private sanitizer = inject(DomSanitizer);

  template = input<string>('');
  config = input<Record<string, unknown>>({});

  protected rendered = computed(() => {
    const tpl = this.template() || '';
    const cfg = this.config() || {};
    const html = tpl.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => escapeAttr(cfg[key] ?? ''));
    return this.sanitizer.bypassSecurityTrustHtml(html);
  });
}
