import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { catchError, map, of, startWith, switchMap, tap } from 'rxjs';
import { PageWithComponents } from '../core/models';
import { PageService } from '../core/page.service';
import { BlockListComponent } from '../shared/block-list.component';

type ViewState =
  | { status: 'loading' }
  | { status: 'ok'; page: PageWithComponents }
  | { status: 'not-found'; url: string }
  | { status: 'error'; message: string };

@Component({
  selector: 'app-page-renderer',
  imports: [BlockListComponent],
  templateUrl: './page-renderer.component.html',
  styleUrl: './page-renderer.component.css',
})
export class PageRendererComponent {
  private route = inject(ActivatedRoute);
  private pages = inject(PageService);
  private title = inject(Title);
  private sanitizer = inject(DomSanitizer);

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

  /** Só os componentes de nível raiz, na ordem de order_index. */
  protected allComponents = computed(() => {
    const s = this.state();
    return s.status === 'ok' ? s.page.components : [];
  });

  protected rootComponents = computed(() =>
    this.allComponents()
      .filter((c) => c.parent_id === null)
      .sort((a, b) => a.order_index - b.order_index),
  );

  protected customStyleTag = computed(() => {
    const s = this.state();
    const css = s.status === 'ok' ? s.page.custom_css : null;
    return css && css.trim() ? this.sanitizer.bypassSecurityTrustHtml(`<style>${css}</style>`) : null;
  });
}
