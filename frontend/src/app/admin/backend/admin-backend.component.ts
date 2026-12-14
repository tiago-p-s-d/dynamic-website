import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { forkJoin } from 'rxjs';
import { API_URL } from '../../core/api.config';
import {
  BackendBuilderService,
  CreateColumnInput,
  DynamicColumnType,
  DynamicTable,
} from '../../core/backend-builder.service';
import { ComponentType, Page } from '../../core/models';
import { PageService } from '../../core/page.service';
import { AdminToolbarComponent } from '../toolbar/admin-toolbar.component';

/** Backend builder screen: dynamic MySQL tables, runtime CRUD/login endpoints, and API overview. */
@Component({
  selector: 'app-admin-backend',
  imports: [AdminToolbarComponent],
  template: `
    <app-admin-toolbar>
      <ng-container toolbar-center>
        <strong>Backend Builder · Banco &amp; Lógica</strong>
        <span class="status" [class.ok]="status() === 'ok'" [class.err]="status() === 'error'">
          {{ status() === 'loading' ? 'Verificando…' : status() === 'ok' ? 'Online' : 'Offline' }}
        </span>
      </ng-container>
      <ng-container toolbar-right>
        <a class="tb" [href]="siteZipUrl" download>↓ Baixar site (.zip)</a>
        <button type="button" class="tb primary" [disabled]="status() === 'loading'" (click)="refresh()">
          Atualizar
        </button>
      </ng-container>
    </app-admin-toolbar>

    <div class="content">
      @if (error(); as err) {
        <div class="banner error" role="alert">
          <strong>Erro:</strong> {{ err }}
          <button type="button" class="close-err" (click)="error.set(null)">×</button>
        </div>
      }

      <!-- Construtor de Tabelas Dinâmicas -->
      <section class="card">
        <header class="card-head">
          <span>Criar Nova Tabela no Banco (prefixo automático <code>app_</code>)</span>
        </header>
        <form class="builder-form" (submit)="createTable($event)">
          <div class="table-name-row">
            <label>
              <span>Nome da tabela (ex.: users, posts, leads)</span>
              <input class="mono" [value]="newTableName()" (input)="newTableName.set(val($event))" placeholder="users" required />
            </label>
            <button type="button" class="btn" (click)="addDraftColumn()">+ Coluna</button>
            <button type="submit" class="btn primary" [disabled]="busy() || !newTableName().trim()">Criar Tabela</button>
          </div>

          <div class="col-list">
            @for (col of draftColumns(); track $index; let i = $index) {
              <div class="col-row">
                <input class="mono" placeholder="nome_coluna" [value]="col.name" (input)="patchColumn(i, 'name', val($event))" />
                <select [value]="col.type" (change)="patchColumnType(i, val($event))">
                  <option value="string">Texto curto (string)</option>
                  <option value="text">Texto longo (text)</option>
                  <option value="integer">Inteiro (integer)</option>
                  <option value="decimal">Decimal (decimal)</option>
                  <option value="boolean">Booleano (boolean)</option>
                  <option value="datetime">Data/Hora (datetime)</option>
                  <option value="password">Senha (hash scrypt)</option>
                </select>
                <label class="chk">
                  <input type="checkbox" [checked]="col.unique" (change)="patchColumnFlag(i, 'unique', checked($event))" />
                  Único
                </label>
                <label class="chk">
                  <input type="checkbox" [checked]="col.nullable" (change)="patchColumnFlag(i, 'nullable', checked($event))" />
                  Opcional
                </label>
                <button type="button" class="del" (click)="removeDraftColumn(i)" [disabled]="draftColumns().length <= 1">✕</button>
              </div>
            }
          </div>
        </form>
      </section>

      <!-- Tabelas criadas + Registros + Teste de Login -->
      <div class="grid">
        <section class="card">
          <header class="card-head">
            <span>Tabelas Dinâmicas ({{ tables().length }})</span>
          </header>
          @if (tables().length) {
            <ul class="table-list">
              @for (t of tables(); track t.physicalName) {
                <li [class.active]="selectedTable()?.name === t.name">
                  <button type="button" class="select-tbl" (click)="openTable(t)">
                    <strong class="mono">{{ t.name }}</strong>
                    <span class="muted mono">{{ t.physicalName }} · {{ t.columns.length }} col.</span>
                  </button>
                  <button type="button" class="del" title="Excluir tabela" (click)="dropTable(t)">✕</button>
                </li>
              }
            </ul>
          } @else {
            <p class="empty">Nenhuma tabela dinâmica criada ainda (ex.: crie <code>users</code> acima).</p>
          }
        </section>

        <section class="card">
          <header class="card-head">
            <span>Endpoints Gerados</span>
          </header>
          @if (selectedTable(); as tbl) {
            <ul class="endpoints mono">
              <li><span>GET</span> /api/runtime/{{ tbl.name }}</li>
              <li><span>POST</span> /api/runtime/{{ tbl.name }}</li>
              <li><span>DELETE</span> /api/runtime/{{ tbl.name }}/:id</li>
              <li><span>POST</span> /api/runtime/{{ tbl.name }}/login</li>
            </ul>
          } @else {
            <ul class="endpoints mono">
              <li><span>GET / POST</span> /api/backend/tables</li>
              <li><span>DELETE</span> /api/backend/tables/:table</li>
              <li><span>GET / POST</span> /api/runtime/:table</li>
              <li><span>POST</span> /api/runtime/:table/login</li>
            </ul>
          }
        </section>
      </div>

      @if (selectedTable(); as tbl) {
        <section class="card">
          <header class="card-head">
            <span>Registros de <code>{{ tbl.name }}</code> ({{ rows().length }})</span>
          </header>

          <form class="insert-row" (submit)="insertRow($event)">
            @for (col of editableColumns(); track col.name) {
              <input
                [type]="isSecret(col.name) ? 'password' : 'text'"
                [placeholder]="col.name + (col.nullable ? '' : ' *')"
                [value]="newRow()[col.name] ?? ''"
                (input)="setNewRowField(col.name, val($event))"
              />
            }
            <button type="submit" class="btn primary" [disabled]="busy()">Inserir registro</button>
          </form>

          @if (rows().length) {
            <div class="table-scroll">
              <table>
                <thead>
                  <tr>
                    @for (col of visibleColumns(); track col.name) {
                      <th>{{ col.name }}</th>
                    }
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of rows(); track row['id']) {
                    <tr>
                      @for (col of visibleColumns(); track col.name) {
                        <td class="mono">{{ row[col.name] ?? '—' }}</td>
                      }
                      <td>
                        <button type="button" class="del" (click)="deleteRow(row)">Excluir</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <p class="empty">Nenhum registro em <code>{{ tbl.name }}</code> ainda.</p>
          }

          <form class="login-test" (submit)="runLoginTest($event)">
            <strong>Testar Login (<code>POST /api/runtime/{{ tbl.name }}/login</code>)</strong>
            <div class="login-fields">
              <input class="mono" placeholder="campo (ex.: email)" [value]="loginIdField()" (input)="loginIdField.set(val($event))" />
              <input placeholder="valor (ex.: user@site.com)" [value]="loginIdentifier()" (input)="loginIdentifier.set(val($event))" />
              <input type="password" placeholder="senha" [value]="loginPassword()" (input)="loginPassword.set(val($event))" />
              <button type="submit" class="btn" [disabled]="busy()">Testar</button>
            </div>
            @if (loginResult(); as res) {
              <div class="login-ok mono">{{ res }}</div>
            }
          </form>
        </section>
      }

      <!-- Resumo do Sistema -->
      <div class="grid">
        <section class="card">
          <header class="card-head">Conexão ({{ apiUrl }})</header>
          <dl>
            <dt>Páginas</dt><dd>{{ pages().length }}</dd>
            <dt>Componentes</dt><dd>{{ components().length }}</dd>
            <dt>Tabelas app_*</dt><dd>{{ tables().length }}</dd>
          </dl>
        </section>

        <section class="card">
          <header class="card-head">Páginas cadastradas</header>
          @if (pages().length) {
            <ul class="endpoints">
              @for (p of pages(); track p.id) {
                <li class="page-item">
                  <span>{{ p.title }}</span>
                  <span class="mono muted">{{ p.url }}</span>
                  <a [href]="p.url" target="_blank" rel="noopener">Abrir</a>
                </li>
              }
            </ul>
          } @else {
            <p class="empty">Nenhuma página cadastrada.</p>
          }
        </section>
      </div>
    </div>
  `,
  styleUrl: './admin-backend.component.css',
})
export class AdminBackendComponent {
  private api = inject(PageService);
  private backendApi = inject(BackendBuilderService);

  protected readonly apiUrl = API_URL;
  protected readonly siteZipUrl = this.api.siteZipUrl();

  protected status = signal<'loading' | 'ok' | 'error'>('loading');
  protected busy = signal(false);
  protected error = signal<string | null>(null);

  protected pages = signal<Page[]>([]);
  protected components = signal<ComponentType[]>([]);
  protected tables = signal<DynamicTable[]>([]);

  protected newTableName = signal('users');
  protected draftColumns = signal<CreateColumnInput[]>([
    { name: 'name', type: 'string', nullable: false, unique: false },
    { name: 'email', type: 'string', nullable: false, unique: true },
    { name: 'password', type: 'password', nullable: false, unique: false },
  ]);

  protected selectedTable = signal<DynamicTable | null>(null);
  protected rows = signal<Record<string, unknown>[]>([]);
  protected newRow = signal<Record<string, string | undefined>>({});

  protected loginIdField = signal('email');
  protected loginIdentifier = signal('');
  protected loginPassword = signal('');
  protected loginResult = signal<string | null>(null);

  protected editableColumns = computed(() =>
    (this.selectedTable()?.columns ?? []).filter((c) => c.name !== 'id' && c.name !== 'created_at' && c.name !== 'updated_at'),
  );

  protected visibleColumns = computed(() =>
    (this.selectedTable()?.columns ?? []).filter((c) => !this.isSecret(c.name)),
  );

  constructor() {
    inject(Title).setTitle('Admin · Backend');
    this.refresh();
  }

  protected refresh() {
    this.status.set('loading');
    this.error.set(null);
    forkJoin({
      pages: this.api.listPages(),
      components: this.api.listComponentTypes(),
      tables: this.backendApi.listTables(),
    }).subscribe({
      next: ({ pages, components, tables }) => {
        this.pages.set(pages);
        this.components.set(components);
        this.tables.set(tables);
        this.status.set('ok');
        const current = this.selectedTable();
        if (current) {
          const match = tables.find((t) => t.name === current.name) ?? null;
          if (match) this.openTable(match);
          else this.selectedTable.set(null);
        }
      },
      error: (e: HttpErrorResponse) => {
        this.status.set('error');
        this.fail(e);
      },
    });
  }

  protected addDraftColumn() {
    this.draftColumns.update((cols) => [...cols, { name: '', type: 'string', nullable: false, unique: false }]);
  }

  protected removeDraftColumn(index: number) {
    this.draftColumns.update((cols) => cols.filter((_, i) => i !== index));
  }

  protected patchColumn(index: number, prop: 'name', value: string) {
    this.draftColumns.update((cols) => cols.map((c, i) => (i === index ? { ...c, [prop]: value } : c)));
  }

  protected patchColumnType(index: number, value: string) {
    this.draftColumns.update((cols) => cols.map((c, i) => (i === index ? { ...c, type: value as DynamicColumnType } : c)));
  }

  protected patchColumnFlag(index: number, prop: 'unique' | 'nullable', value: boolean) {
    this.draftColumns.update((cols) => cols.map((c, i) => (i === index ? { ...c, [prop]: value } : c)));
  }

  protected createTable(event: Event) {
    event.preventDefault();
    this.busy.set(true);
    this.error.set(null);
    const cols = this.draftColumns().filter((c) => c.name.trim());
    this.backendApi.createTable(this.newTableName().trim(), cols).subscribe({
      next: (created) => {
        this.busy.set(false);
        this.newTableName.set('');
        this.tables.update((list) => [...list, created]);
        this.openTable(created);
      },
      error: (e: HttpErrorResponse) => this.fail(e),
    });
  }

  protected openTable(table: DynamicTable) {
    this.selectedTable.set(table);
    this.newRow.set({});
    this.loginResult.set(null);
    this.backendApi.listRows(table.name).subscribe({
      next: (rows) => this.rows.set(rows),
      error: (e: HttpErrorResponse) => this.fail(e),
    });
  }

  protected dropTable(table: DynamicTable) {
    if (!confirm(`Excluir a tabela "${table.name}" (${table.physicalName}) e todos os seus registros?`)) return;
    this.busy.set(true);
    this.backendApi.dropTable(table.name).subscribe({
      next: () => {
        this.busy.set(false);
        if (this.selectedTable()?.name === table.name) {
          this.selectedTable.set(null);
          this.rows.set([]);
        }
        this.tables.update((list) => list.filter((t) => t.name !== table.name));
      },
      error: (e: HttpErrorResponse) => this.fail(e),
    });
  }

  protected setNewRowField(col: string, value: string) {
    this.newRow.update((r) => ({ ...r, [col]: value }));
  }

  protected insertRow(event: Event) {
    event.preventDefault();
    const tbl = this.selectedTable();
    if (!tbl) return;
    this.busy.set(true);
    this.error.set(null);
    this.backendApi.insertRow(tbl.name, this.newRow()).subscribe({
      next: (created) => {
        this.busy.set(false);
        this.newRow.set({});
        this.rows.update((list) => [created, ...list]);
      },
      error: (e: HttpErrorResponse) => this.fail(e),
    });
  }

  protected deleteRow(row: Record<string, unknown>) {
    const tbl = this.selectedTable();
    const id = Number(row['id']);
    if (!tbl || !id) return;
    this.busy.set(true);
    this.backendApi.deleteRow(tbl.name, id).subscribe({
      next: () => {
        this.busy.set(false);
        this.rows.update((list) => list.filter((r) => Number(r['id']) !== id));
      },
      error: (e: HttpErrorResponse) => this.fail(e),
    });
  }

  protected runLoginTest(event: Event) {
    event.preventDefault();
    const tbl = this.selectedTable();
    if (!tbl) return;
    this.busy.set(true);
    this.error.set(null);
    this.loginResult.set(null);
    this.backendApi
      .testLogin(tbl.name, {
        identifierField: this.loginIdField().trim() || 'email',
        identifier: this.loginIdentifier(),
        passwordField: 'password',
        password: this.loginPassword(),
      })
      .subscribe({
        next: (res) => {
          this.busy.set(false);
          this.loginResult.set(`Login OK: ${JSON.stringify(res.user)}`);
        },
        error: (e: HttpErrorResponse) => this.fail(e),
      });
  }

  protected isSecret(colName: string): boolean {
    return colName === 'password' || colName === 'password_hash' || colName.endsWith('_password');
  }

  private fail(e: HttpErrorResponse) {
    this.busy.set(false);
    this.error.set(e?.error?.error ?? e?.message ?? 'Erro inesperado');
  }

  protected val(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected checked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }
}
