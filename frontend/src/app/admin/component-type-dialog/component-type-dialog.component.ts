import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FieldSchema, FieldType } from '../../blocks/schemas';
import { ComponentType } from '../../core/models';
import { PageService } from '../../core/page.service';

interface DraftField {
  key: string;
  label: string;
  type: FieldType;
  defaultValue: string;
  optionsText: string;
}

const BUILTINS = new Set(['text', 'container', 'button', 'image', 'html']);

/** Dialog to create/edit custom layer types (template + editable attributes). */
@Component({
  selector: 'app-component-type-dialog',
  template: `
    <div class="backdrop" (click)="closed.emit()">
      <div class="dialog" (click)="$event.stopPropagation()">
        <header class="head">
          <strong>Tipos de Camada Customizados</strong>
          <button type="button" class="close" (click)="closed.emit()">×</button>
        </header>

        <div class="body">
          <aside class="sidebar">
            <button type="button" class="new-btn" (click)="startNew()">+ Novo tipo</button>
            <ul>
              @for (t of customTypes(); track t.id) {
                <li>
                  <button type="button" [class.active]="editingId() === t.id" (click)="editType(t)">
                    <span class="mono">{{ t.name }}</span>
                    <small>{{ t.schema?.label || t.description || 'Sem descrição' }}</small>
                  </button>
                </li>
              } @empty {
                <li class="muted">Nenhum tipo customizado ainda.</li>
              }
            </ul>
          </aside>

          <form class="editor" (submit)="save($event)">
            @if (error(); as err) {
              <div class="err" role="alert">{{ err }}</div>
            }

            <div class="row2">
              <label>
                <span>Identificador (ex.: link)</span>
                <input class="mono" [value]="name()" [disabled]="editingId() !== null" (input)="name.set(val($event))" placeholder="link" required />
              </label>
              <label>
                <span>Nome exibido</span>
                <input [value]="label()" (input)="label.set(val($event))" placeholder="Link (<a>)" required />
              </label>
            </div>

            <label>
              <span>Descrição (opcional)</span>
              <input [value]="description()" (input)="description.set(val($event))" placeholder="Link estilizado com URL" />
            </label>

            <label>
              <span>Template HTML (use <code>{{ '{{atributo}}' }}</code> para valores editáveis)</span>
              <textarea rows="4" class="mono" [value]="template()" (input)="template.set(val($event))" required></textarea>
            </label>

            <div class="fields-head">
              <strong>Atributos editáveis</strong>
              <button type="button" (click)="addField()">+ Atributo</button>
            </div>

            <div class="fields-list">
              @for (f of fields(); track $index; let i = $index) {
                <div class="field-row">
                  <input class="mono" placeholder="chave (ex.: href)" [value]="f.key" (input)="patchField(i, 'key', val($event))" />
                  <input placeholder="rótulo (ex.: URL)" [value]="f.label" (input)="patchField(i, 'label', val($event))" />
                  <select [value]="f.type" (change)="patchField(i, 'type', val($event))">
                    <option value="text">Texto</option>
                    <option value="textarea">Texto longo</option>
                    <option value="number">Número</option>
                    <option value="color">Cor</option>
                    <option value="select">Lista (select)</option>
                  </select>
                  <input placeholder="padrão" [value]="f.defaultValue" (input)="patchField(i, 'defaultValue', val($event))" />
                  <button type="button" class="del" title="Remover atributo" (click)="removeField(i)">✕</button>
                  @if (f.type === 'select') {
                    <input class="opts" placeholder="opções separadas por vírgula (ex.: _self,_blank)" [value]="f.optionsText" (input)="patchField(i, 'optionsText', val($event))" />
                  }
                </div>
              }
            </div>

            <footer class="foot">
              @if (editingId() !== null) {
                <button type="button" class="danger" [disabled]="busy()" (click)="removeType()">Excluir tipo</button>
              }
              <span class="spacer"></span>
              <button type="button" (click)="closed.emit()">Fechar</button>
              <button type="submit" class="primary" [disabled]="busy()">
                {{ editingId() === null ? 'Criar tipo' : 'Salvar alterações' }}
              </button>
            </footer>
          </form>
        </div>
      </div>
    </div>
  `,
  styleUrl: './component-type-dialog.component.css',
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class ComponentTypeDialogComponent {
  private api = inject(PageService);

  types = input.required<ComponentType[]>();
  closed = output<void>();
  changed = output<void>();

  protected customTypes = computed(() => this.types().filter((t) => !BUILTINS.has(t.name)));

  protected editingId = signal<number | null>(null);
  protected name = signal('link');
  protected label = signal('Link');
  protected description = signal('Link HTML (<a>)');
  protected template = signal('<a href="{{href}}" target="{{target}}" style="color: {{color}}">{{text}}</a>');
  protected fields = signal<DraftField[]>([
    { key: 'text', label: 'Texto', type: 'text', defaultValue: 'Saiba mais', optionsText: '' },
    { key: 'href', label: 'URL (href)', type: 'text', defaultValue: 'https://example.com', optionsText: '' },
    { key: 'target', label: 'Abrir em', type: 'select', defaultValue: '_self', optionsText: '_self,_blank' },
    { key: 'color', label: 'Cor', type: 'color', defaultValue: '#2563eb', optionsText: '' },
  ]);

  protected busy = signal(false);
  protected error = signal<string | null>(null);

  protected startNew() {
    this.editingId.set(null);
    this.error.set(null);
    this.name.set('');
    this.label.set('');
    this.description.set('');
    this.template.set('<a href="{{href}}" style="color: {{color}}">{{text}}</a>');
    this.fields.set([
      { key: 'text', label: 'Texto', type: 'text', defaultValue: 'Texto', optionsText: '' },
      { key: 'href', label: 'URL', type: 'text', defaultValue: '#', optionsText: '' },
      { key: 'color', label: 'Cor', type: 'color', defaultValue: '#2563eb', optionsText: '' },
    ]);
  }

  protected editType(t: ComponentType) {
    this.editingId.set(t.id);
    this.error.set(null);
    this.name.set(t.name);
    this.label.set(t.schema?.label ?? t.name);
    this.description.set(t.description ?? '');
    this.template.set(t.template ?? '');
    const defaults = t.schema?.defaults ?? {};
    this.fields.set(
      (t.schema?.fields ?? []).map((f) => ({
        key: f.key,
        label: f.label,
        type: f.type,
        defaultValue: defaults[f.key] !== undefined ? String(defaults[f.key]) : '',
        optionsText: (f.options ?? []).map((o) => o.value).join(','),
      })),
    );
  }

  protected addField() {
    this.fields.update((list) => [...list, { key: '', label: '', type: 'text', defaultValue: '', optionsText: '' }]);
  }

  protected removeField(index: number) {
    this.fields.update((list) => list.filter((_, i) => i !== index));
  }

  protected patchField(index: number, prop: keyof DraftField, value: string) {
    this.fields.update((list) => list.map((item, i) => (i === index ? { ...item, [prop]: value } : item)));
  }

  protected save(event: Event) {
    event.preventDefault();
    this.error.set(null);

    const parsedFields: FieldSchema[] = [];
    const defaults: Record<string, unknown> = {};
    for (const f of this.fields()) {
      const key = f.key.trim();
      if (!key) continue;
      const schemaField: FieldSchema = {
        key,
        label: f.label.trim() || key,
        type: f.type,
      };
      if (f.type === 'select') {
        schemaField.options = f.optionsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((v) => ({ value: v, label: v }));
      }
      parsedFields.push(schemaField);
      if (f.defaultValue !== '') {
        defaults[key] = f.type === 'number' && !Number.isNaN(Number(f.defaultValue)) ? Number(f.defaultValue) : f.defaultValue;
      }
    }

    const schema = {
      label: this.label().trim() || this.name().trim(),
      fields: parsedFields,
      defaults,
    };

    this.busy.set(true);
    const id = this.editingId();
    const req =
      id === null
        ? this.api.createComponentType({
            name: this.name().trim().toLowerCase(),
            description: this.description().trim() || null,
            template: this.template().trim(),
            schema,
          })
        : this.api.updateComponentType(id, {
            description: this.description().trim() || null,
            template: this.template().trim(),
            schema,
          });

    req.subscribe({
      next: (saved) => {
        this.busy.set(false);
        this.editingId.set(saved.id);
        this.changed.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.busy.set(false);
        this.error.set(e?.error?.error ?? e?.message ?? 'Erro ao salvar tipo');
      },
    });
  }

  protected removeType() {
    const id = this.editingId();
    if (id === null || !confirm('Excluir este tipo de camada?')) return;
    this.busy.set(true);
    this.api.deleteComponentType(id).subscribe({
      next: () => {
        this.busy.set(false);
        this.startNew();
        this.changed.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.busy.set(false);
        this.error.set(e?.error?.error ?? e?.message ?? 'Erro ao excluir tipo');
      },
    });
  }

  protected val(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
