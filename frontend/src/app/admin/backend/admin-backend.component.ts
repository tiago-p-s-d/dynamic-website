import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { forkJoin } from 'rxjs';
import { API_URL } from '../../core/api.config';
import { ComponentType, Page } from '../../core/models';
import { PageService } from '../../core/page.service';
import { AdminToolbarComponent } from '../toolbar/admin-toolbar.component';

/** Backend overview screen linked from the "Backend" tab in the admin toolbar. */
@Component({
  selector: 'app-admin-backend',
  imports: [AdminToolbarComponent],
  template: `
    <app-admin-toolbar>
      <ng-container toolbar-center>
        <strong>API &amp; Banco de Dados</strong>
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
          <strong>Falha ao conectar na API ({{ apiUrl }}):</strong> {{ err }}
        </div>
      }

      <div class="grid">
        <section class="card">
          <header>Conexão</header>
          <dl>
            <dt>Base URL</dt><dd class="mono">{{ apiUrl }}</dd>
            <dt>Status</dt><dd>{{ status() === 'ok' ? 'Conectado' : status() === 'loading' ? 'Carregando…' : 'Indisponível' }}</dd>
            <dt>Páginas</dt><dd>{{ pages().length }}</dd>
            <dt>Componentes</dt><dd>{{ components().length }}</dd>
          </dl>
        </section>

        <section class="card">
          <header>Endpoints disponíveis</header>
          <ul class="endpoints mono">
            <li><span>GET / POST</span> /api/pages</li>
            <li><span>GET / PUT / DELETE</span> /api/pages/:id</li>
            <li><span>GET</span> /api/pages/:id/export(.zip)</li>
            <li><span>GET</span> /api/components</li>
            <li><span>POST / PUT / DELETE</span> /api/page-components</li>
            <li><span>GET</span> /api/export/site(.zip)</li>
          </ul>
        </section>
      </div>

      <section class="card">
        <header>Catálogo de Componentes (tabela <code>components</code>)</header>
        @if (components().length) {
          <table>
            <thead>
              <tr><th>ID</th><th>Nome</th><th>Descrição</th></tr>
            </thead>
            <tbody>
              @for (c of components(); track c.id) {
                <tr>
                  <td class="mono">#{{ c.id }}</td>
                  <td class="mono">{{ c.name }}</td>
                  <td>{{ c.description || '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="empty">Nenhum componente cadastrado.</p>
        }
      </section>

      <section class="card">
        <header>Páginas cadastradas (tabela <code>pages</code>)</header>
        @if (pages().length) {
          <table>
            <thead>
              <tr><th>ID</th><th>Título</th><th>Rota</th><th>Ações</th></tr>
            </thead>
            <tbody>
              @for (p of pages(); track p.id) {
                <tr>
                  <td class="mono">#{{ p.id }}</td>
                  <td>{{ p.title }}</td>
                  <td class="mono">{{ p.url }}</td>
                  <td class="actions">
                    <a [href]="p.url" target="_blank" rel="noopener">Abrir</a>
                    <a [href]="pageZipUrl(p.id)" download>Exportar .zip</a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="empty">Nenhuma página cadastrada.</p>
        }
      </section>
    </div>
  `,
  styleUrl: './admin-backend.component.css',
})
export class AdminBackendComponent {
  private api = inject(PageService);

  protected readonly apiUrl = API_URL;
  protected readonly siteZipUrl = this.api.siteZipUrl();

  protected status = signal<'loading' | 'ok' | 'error'>('loading');
  protected error = signal<string | null>(null);
  protected pages = signal<Page[]>([]);
  protected components = signal<ComponentType[]>([]);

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
    }).subscribe({
      next: ({ pages, components }) => {
        this.pages.set(pages);
        this.components.set(components);
        this.status.set('ok');
      },
      error: (e: HttpErrorResponse) => {
        this.status.set('error');
        this.error.set(e?.error?.error ?? e?.message ?? 'Erro inesperado');
      },
    });
  }

  protected pageZipUrl(id: number): string {
    return this.api.pageZipUrl(id);
  }
}
