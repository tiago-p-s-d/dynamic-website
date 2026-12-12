import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgComponentOutlet } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { catchError, map, of, startWith, switchMap, tap } from 'rxjs';
import { BLOCK_REGISTRY } from '../blocks/registry';
import { PageWithComponents } from '../core/models';
import { PageService } from '../core/page.service';

type ViewState =
  | { status: 'loading' }
  | { status: 'ok'; page: PageWithComponents }
  | { status: 'not-found'; url: string }
  | { status: 'error'; message: string };

@Component({
  selector: 'app-page-renderer',
  imports: [NgComponentOutlet],
  templateUrl: './page-renderer.component.html',
  styleUrl: './page-renderer.component.css',
})
export class PageRendererComponent {
  private route = inject(ActivatedRoute);
  private pages = inject(PageService);
  private title = inject(Title);

  protected readonly registry = BLOCK_REGISTRY;

  // A rota '**' reaproveita o componente entre navegações, então reagimos a cada mudança de URL.
  protected state = toSignal(
    this.route.url.pipe(
      map((segments) => '/' + segments.map((s) => s.path).join('/')),
      switchMap((url) =>
        this.pages.getPageByUrl(url).pipe(
          tap((page) => this.title.setTitle(page.title)),
          map((page): ViewState => ({ status: 'ok', page })),
          catchError((err: HttpErrorResponse) =>
            of<ViewState>(
              err.status === 404
                ? { status: 'not-found', url }
                : { status: 'error', message: err.message },
            ),
          ),
          startWith<ViewState>({ status: 'loading' }),
        ),
      ),
    ),
    { initialValue: { status: 'loading' } as ViewState },
  );

  /** Só os componentes de nível raiz, na ordem de order_index (aninhamento vem na Etapa 3). */
  protected rootComponents = computed(() => {
    const s = this.state();
    if (s.status !== 'ok') return [];
    return s.page.components
      .filter((c) => c.parent_id === null)
      .sort((a, b) => a.order_index - b.order_index);
  });
}
