import { Component, input, linkedSignal, output, signal, untracked } from '@angular/core';
import { FieldSchema } from '../../blocks/schemas';

type Config = Record<string, unknown>;

/**
 * Edits a block `config`. With `fields` it renders a visual form;
 * without them it falls back to a raw JSON editor.
 */
@Component({
  selector: 'app-config-form',
  templateUrl: './config-form.component.html',
  styleUrl: './config-form.component.css',
})
export class ConfigFormComponent {
  /** Identifies the block being edited; resets the JSON editor when it changes. */
  blockKey = input.required<number>();
  fields = input<FieldSchema[] | undefined>();
  value = input.required<Config>();
  valueChange = output<Config>();

  protected jsonText = linkedSignal({
    source: this.blockKey,
    computation: () => JSON.stringify(untracked(this.value), null, 2),
  });
  protected jsonError = signal<string | null>(null);

  protected asString(key: string): string {
    const v = this.value()[key];
    return v === undefined || v === null ? '' : String(v);
  }

  /** <input type="color"> only accepts #rrggbb. */
  protected asColor(key: string): string {
    const v = this.asString(key).trim();
    if (/^#[0-9a-f]{6}$/i.test(v)) return v;
    const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v);
    return short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : '#000000';
  }

  protected set(key: string, raw: string) {
    const next = { ...this.value() };
    if (raw === '') delete next[key];
    else next[key] = raw;
    this.valueChange.emit(next);
  }

  protected setNumber(key: string, raw: string) {
    const n = Number(raw);
    const next = { ...this.value() };
    if (raw === '' || Number.isNaN(n)) delete next[key];
    else next[key] = n;
    this.valueChange.emit(next);
  }

  protected setJson(text: string) {
    this.jsonText.set(text);
    try {
      const parsed = JSON.parse(text);
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('O config precisa ser um objeto JSON ({ ... })');
      }
      this.jsonError.set(null);
      this.valueChange.emit(parsed);
    } catch (e) {
      this.jsonError.set((e as Error).message);
    }
  }

  protected target(event: Event) {
    return (event.target as HTMLInputElement).value;
  }
}
