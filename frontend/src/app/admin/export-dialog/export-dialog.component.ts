import { Component, computed, inject, input, output, signal } from '@angular/core';
import { ExportedFile, Page } from '../../core/models';
import { PageService } from '../../core/page.service';

/** Shows the generated HTML/CSS/JS of a page and offers zip downloads. */
@Component({
  selector: 'app-export-dialog',
  templateUrl: './export-dialog.component.html',
  styleUrl: './export-dialog.component.css',
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class ExportDialogComponent {
  private api = inject(PageService);

  page = input.required<Page>();
  /** When true the editor has unsaved changes, which are not part of the export. */
  unsaved = input(false);
  closed = output<void>();

  protected files = signal<ExportedFile[]>([]);
  protected activePath = signal('index.html');
  protected loading = signal(true);
  protected error = signal<string | null>(null);
  protected copied = signal(false);

  protected active = computed(() => this.files().find((f) => f.path === this.activePath()) ?? null);
  protected pageZip = computed(() => this.api.pageZipUrl(this.page().id));
  protected readonly siteZip = this.api.siteZipUrl();

  ngOnInit() {
    this.api.exportPage(this.page().id).subscribe({
      next: ({ files }) => {
        this.files.set(files);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(e?.error?.error ?? e?.message ?? 'Erro ao exportar');
        this.loading.set(false);
      },
    });
  }

  protected async copy() {
    const file = this.active();
    if (!file) return;
    await navigator.clipboard.writeText(file.content);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1500);
  }

  /** Downloads only the file being viewed. */
  protected download() {
    const file = this.active();
    if (!file) return;
    const types: Record<string, string> = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
    const ext = file.path.split('.').pop() ?? '';
    const url = URL.createObjectURL(new Blob([file.content], { type: types[ext] ?? 'text/plain' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: file.path });
    a.click();
    URL.revokeObjectURL(url);
  }
}
