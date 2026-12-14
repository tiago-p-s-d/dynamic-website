import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, computed, inject, linkedSignal, signal } from '@angular/core';
import { DomSanitizer, Title } from '@angular/platform-browser';
import { Observable, forkJoin } from 'rxjs';
import { BLOCK_SCHEMAS } from '../blocks/schemas';
import { buildLiveHtml } from '../core/live-html.utils';
import { ComponentType, Page, PageComponentNode, PageWithComponents } from '../core/models';
import { PageService } from '../core/page.service';
import { BlockListComponent } from '../shared/block-list.component';
import { ComponentTypeDialogComponent } from './component-type-dialog/component-type-dialog.component';
import { ConfigFormComponent } from './config-form/config-form.component';
import { ExportDialogComponent } from './export-dialog/export-dialog.component';
import { AdminToolbarComponent } from './toolbar/admin-toolbar.component';

type Config = Record<string, unknown>;

export const DEVICES = [
  { id: 'desktop', label: 'Desktop', width: 1280 },
  { id: 'tablet', label: 'Tablet', width: 768 },
  { id: 'mobile', label: 'Mobile', width: 375 },
] as const;

@Component({
  selector: 'app-admin',
  imports: [BlockListComponent, ConfigFormComponent, AdminToolbarComponent, ExportDialogComponent, ComponentTypeDialogComponent],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent {
  private api = inject(PageService);
  private sanitizer = inject(DomSanitizer);

  protected readonly schemas = BLOCK_SCHEMAS;

  protected pages = signal<Page[]>([]);
  protected componentTypes = signal<ComponentType[]>([]);
  protected page = signal<PageWithComponents | null>(null);
  protected selectedId = signal<number | null>(null);
  /** Unsaved edits of the selected block; drives the live preview. */
  protected draft = signal<Config | null>(null);

  protected newUrl = signal('');
  protected newTitle = signal('');
  protected newType = signal('text');

  protected editTitle = signal('');
  protected editUrl = signal('');

  protected readonly devices = DEVICES;
  protected device = signal<(typeof DEVICES)[number]>(DEVICES[0]);
  protected zoom = signal(0.75);

  protected exportOpen = signal(false);
  protected typesOpen = signal(false);
  protected liveHtmlOpen = signal(true);
  protected codeTab = signal<'html' | 'css' | 'js'>('html');
  protected pageCss = signal('');
  protected pageJs = signal('');
  protected copiedHtml = signal(false);

  protected contextMenu = signal<{ id: number; x: number; y: number } | null>(null);

  protected draggedId = signal<number | null>(null);
  protected dropTargetId = signal<number | 'root' | null>(null);

  protected busy = signal(false);
  protected error = signal<string | null>(null);

  protected allBlocks = computed(() => this.page()?.components ?? []);

  protected blocks = computed(() =>
    this.allBlocks()
      .filter((c) => c.parent_id === null)
      .sort((a, b) => a.order_index - b.order_index || a.id - b.id),
  );

  /** Flattened tree for the Layers panel so nested children appear indented under containers. */
  protected layerRows = computed(() => {
    const all = this.allBlocks();
    const out: { node: PageComponentNode; depth: number; siblingCount: number; index: number }[] = [];
    const walk = (parentId: number | null, depth: number) => {
      const siblings = all
        .filter((c) => c.parent_id === parentId)
        .sort((a, b) => a.order_index - b.order_index || a.id - b.id);
      siblings.forEach((node, index) => {
        out.push({ node, depth, siblingCount: siblings.length, index });
        walk(node.id, depth + 1);
      });
    };
    walk(null, 0);
    return out;
  });

  protected selected = computed(() => this.allBlocks().find((b) => b.id === this.selectedId()) ?? null);

  protected dirty = computed(() => {
    const block = this.selected();
    const draft = this.draft();
    return !!block && !!draft && JSON.stringify(block.config) !== JSON.stringify(draft);
  });

  protected pageDirty = computed(() => {
    const p = this.page();
    if (!p) return false;
    return this.editTitle().trim() !== p.title || this.editUrl().trim() !== p.url;
  });

  protected previewAllBlocks = computed(() => {
    const id = this.selectedId();
    const draft = this.draft();
    const typesByName = new Map(this.componentTypes().map((t) => [t.name, t]));
    return this.allBlocks().map((b) => {
      const withTpl = b.template ? b : { ...b, template: typesByName.get(b.component)?.template ?? null };
      return withTpl.id === id && draft ? { ...withTpl, config: draft } : withTpl;
    });
  });

  protected previewBlocks = computed(() =>
    this.previewAllBlocks()
      .filter((c) => c.parent_id === null)
      .sort((a, b) => a.order_index - b.order_index || a.id - b.id),
  );

  protected liveHtml = computed(() => buildLiveHtml(this.previewAllBlocks()));

  protected htmlDraft = linkedSignal(() => this.liveHtml());

  protected previewCustomStyleTag = computed(() => {
    const css = this.pageCss();
    return css && css.trim() ? this.sanitizer.bypassSecurityTrustHtml(`<style>${css}</style>`) : null;
  });

  protected codeDirty = computed(() => {
    const p = this.page();
    if (!p) return false;
    return this.pageCss() !== (p.custom_css ?? '') || this.pageJs() !== (p.custom_js ?? '');
  });

  protected contextBlock = computed(() => {
    const cm = this.contextMenu();
    return cm ? this.allBlocks().find((b) => b.id === cm.id) ?? null : null;
  });

  constructor() {
    inject(Title).setTitle('Admin · Page Builder');
    this.loadPages();
    this.loadComponentTypes();
  }

  protected loadComponentTypes() {
    this.api.listComponentTypes().subscribe({
      next: (types) => this.componentTypes.set(types),
      error: (e) => this.fail(e),
    });
  }

  // ---------- pages ----------

  private loadPages() {
    this.api.listPages().subscribe({
      next: (pages) => this.pages.set(pages),
      error: (e) => this.fail(e),
    });
  }

  protected openPage(id: number) {
    if (!this.confirmDiscard()) return;
    this.api.getPage(id).subscribe({
      next: (page) => {
        this.page.set(page);
        this.editTitle.set(page.title);
        this.editUrl.set(page.url);
        this.pageCss.set(page.custom_css ?? '');
        this.pageJs.set(page.custom_js ?? '');
        this.select(null, true);
      },
      error: (e) => this.fail(e),
    });
  }

  protected createPage(event: Event) {
    event.preventDefault();
    const url = this.newUrl().trim();
    const title = this.newTitle().trim();
    if (!url || !title) return;

    this.run(this.api.createPage({ url, title }), (page) => {
      this.newUrl.set('');
      this.newTitle.set('');
      this.loadPages();
      this.openPage(page.id);
    });
  }

  protected savePageMeta(event: Event) {
    event.preventDefault();
    const p = this.page();
    const title = this.editTitle().trim();
    const url = this.editUrl().trim();
    if (!p || !title || !url) return;

    this.run(this.api.updatePage(p.id, { title, url }), (updated) => {
      this.page.update((cur) => (cur ? { ...cur, title: updated.title, url: updated.url } : cur));
      this.editTitle.set(updated.title);
      this.editUrl.set(updated.url);
      this.pages.update((list) => list.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
    });
  }

  protected deletePage() {
    const page = this.page();
    if (!page || !confirm(`Excluir a página "${page.title}" (${page.url}) e todos os seus componentes?`)) return;
    this.run(this.api.deletePage(page.id), () => {
      this.page.set(null);
      this.select(null, true);
      this.loadPages();
    });
  }

  // ---------- blocks ----------

  protected select(id: number | null, force = false) {
    if (id === this.selectedId()) return;
    if (!force && !this.confirmDiscard()) return;
    this.selectedId.set(id);
    const block = this.allBlocks().find((b) => b.id === id);
    this.draft.set(block ? structuredClone(block.config) : null);
  }

  protected addBlock(explicitParentId?: number | null) {
    const page = this.page();
    const type = this.newType();
    if (!page || !this.confirmDiscard()) return;

    const selected = this.selected();
    const parentId =
      explicitParentId !== undefined
        ? explicitParentId
        : selected?.component === 'container'
          ? selected.id
          : selected?.parent_id ?? null;
    const schema = this.schemaFor(type);
    const config = structuredClone(schema?.defaults ?? {});
    this.run(this.api.addComponent({ page_id: page.id, component: type, parent_id: parentId, config }), (node) => {
      const tpl = this.componentTypes().find((t) => t.name === type)?.template ?? null;
      this.patchComponents((list) => [...list, { ...node, template: tpl }]);
      this.select(node.id, true);
    });
  }

  protected availableParents(block: PageComponentNode): PageComponentNode[] {
    const all = this.allBlocks();
    const excluded = new Set<number>([block.id]);
    let added = true;
    while (added) {
      added = false;
      for (const node of all) {
        if (node.parent_id !== null && excluded.has(node.parent_id) && !excluded.has(node.id)) {
          excluded.add(node.id);
          added = true;
        }
      }
    }
    return all.filter((c) => c.component === 'container' && !excluded.has(c.id));
  }

  protected moveToParent(block: PageComponentNode, rawParentId: string) {
    const parentId = rawParentId === '' ? null : Number(rawParentId);
    if (parentId === block.parent_id) return;
    const siblingCount = this.allBlocks().filter((c) => c.parent_id === parentId).length;
    this.run(this.api.updateComponent(block.id, { parent_id: parentId, order_index: siblingCount }), (node) => {
      this.patchComponents((list) =>
        list.map((c) => (c.id === node.id ? { ...c, parent_id: node.parent_id, order_index: node.order_index } : c)),
      );
    });
  }

  protected save() {
    const block = this.selected();
    const draft = this.draft();
    if (!block || !draft) return;
    this.run(this.api.updateComponent(block.id, { config: draft }), (node) => {
      this.patchComponents((list) => list.map((c) => (c.id === node.id ? node : c)));
      this.draft.set(structuredClone(node.config));
    });
  }

  protected discard() {
    const block = this.selected();
    this.draft.set(block ? structuredClone(block.config) : null);
  }

  protected removeBlock(block: PageComponentNode) {
    if (!confirm(`Remover este componente "${block.component}"?`)) return;
    this.run(this.api.deleteComponent(block.id), () => {
      if (this.selectedId() === block.id) this.select(null, true);
      this.patchComponents((list) => list.filter((c) => c.id !== block.id && c.parent_id !== block.id));
    });
  }

  /** Moves a block up/down and renumbers order_index of its siblings (0..n-1). */
  protected move(block: PageComponentNode, delta: -1 | 1) {
    const list = this.allBlocks()
      .filter((c) => c.parent_id === block.parent_id)
      .sort((a, b) => a.order_index - b.order_index || a.id - b.id);
    const from = list.findIndex((b) => b.id === block.id);
    const to = from + delta;
    if (to < 0 || to >= list.length) return;
    [list[from], list[to]] = [list[to], list[from]];

    const changed = list
      .map((b, index) => ({ b, index }))
      .filter(({ b, index }) => b.order_index !== index);
    if (!changed.length) return;

    this.run(
      forkJoin(changed.map(({ b, index }) => this.api.updateComponent(b.id, { order_index: index }))),
      (nodes) => {
        const byId = new Map(nodes.map((n) => [n.id, n.order_index]));
        this.patchComponents((all) =>
          all.map((c) => (byId.has(c.id) ? { ...c, order_index: byId.get(c.id)! } : c)),
        );
      },
    );
  }

  protected summary(block: PageComponentNode): string {
    const text = block.config['text'] ?? block.config['label'] ?? block.config['html'];
    if (typeof text === 'string' && text.trim()) return text.trim().slice(0, 60);
    return `#${block.id}`;
  }

  protected schemaFor(name: string): { label?: string; fields?: import('../blocks/schemas').FieldSchema[]; defaults?: Record<string, unknown> } | null {
    return this.componentTypes().find((t) => t.name === name)?.schema ?? this.schemas[name] ?? null;
  }

  protected typeLabel(name: string): string {
    return this.schemaFor(name)?.label ?? name;
  }

  // ---------- drag & drop ----------

  protected onDragStart(id: number, event: DragEvent) {
    this.draggedId.set(id);
    event.dataTransfer?.setData('text/plain', String(id));
  }

  protected onDragOver(target: number | 'root', event: DragEvent) {
    if (this.draggedId() === null || this.draggedId() === target) return;
    event.preventDefault();
    event.stopPropagation();
    this.dropTargetId.set(target);
  }

  protected onDropOnBlock(target: PageComponentNode, event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    const draggedId = this.draggedId();
    this.onDragEnd();
    if (draggedId === null || draggedId === target.id) return;

    const dragged = this.allBlocks().find((b) => b.id === draggedId);
    if (!dragged) return;

    // Prevent dropping a container into its own descendant
    if (this.isDescendant(draggedId, target.id)) {
      this.error.set('Não é possível colocar um container dentro de si mesmo ou de um filho.');
      return;
    }

    if (target.component === 'container') {
      const siblingCount = this.allBlocks().filter((c) => c.parent_id === target.id).length;
      this.run(this.api.updateComponent(dragged.id, { parent_id: target.id, order_index: siblingCount }), (node) => {
        this.patchComponents((list) =>
          list.map((c) => (c.id === node.id ? { ...c, parent_id: node.parent_id, order_index: node.order_index } : c)),
        );
      });
      return;
    }

    // Reorder / move next to target inside target.parent_id
    const targetParent = target.parent_id;
    const siblings = this.allBlocks()
      .filter((c) => c.parent_id === targetParent && c.id !== dragged.id)
      .sort((a, b) => a.order_index - b.order_index || a.id - b.id);
    const targetIdx = siblings.findIndex((s) => s.id === target.id);
    siblings.splice(targetIdx < 0 ? siblings.length : targetIdx, 0, { ...dragged, parent_id: targetParent });

    const updates = siblings
      .map((b, index) => ({ b, index }))
      .filter(({ b, index }) => b.id === dragged.id || b.order_index !== index);

    this.run(
      forkJoin(
        updates.map(({ b, index }) =>
          this.api.updateComponent(b.id, b.id === dragged.id ? { parent_id: targetParent, order_index: index } : { order_index: index }),
        ),
      ),
      (nodes) => {
        const byId = new Map(nodes.map((n) => [n.id, n]));
        this.patchComponents((all) =>
          all.map((c) => {
            const u = byId.get(c.id);
            return u ? { ...c, parent_id: u.parent_id, order_index: u.order_index } : c;
          }),
        );
      },
    );
  }

  protected onDropOnRoot(event: DragEvent) {
    event.preventDefault();
    const draggedId = this.draggedId();
    this.onDragEnd();
    if (draggedId === null) return;
    const dragged = this.allBlocks().find((b) => b.id === draggedId);
    if (!dragged || dragged.parent_id === null) return;
    const rootCount = this.allBlocks().filter((c) => c.parent_id === null).length;
    this.run(this.api.updateComponent(dragged.id, { parent_id: null, order_index: rootCount }), (node) => {
      this.patchComponents((list) =>
        list.map((c) => (c.id === node.id ? { ...c, parent_id: null, order_index: node.order_index } : c)),
      );
    });
  }

  protected onDragEnd() {
    this.draggedId.set(null);
    this.dropTargetId.set(null);
  }

  private isDescendant(ancestorId: number, candidateId: number): boolean {
    let cur = this.allBlocks().find((b) => b.id === candidateId);
    while (cur && cur.parent_id !== null) {
      if (cur.parent_id === ancestorId) return true;
      cur = this.allBlocks().find((b) => b.id === cur!.parent_id);
    }
    return false;
  }

  protected async copyLiveHtml() {
    await navigator.clipboard.writeText(this.htmlDraft());
    this.copiedHtml.set(true);
    setTimeout(() => this.copiedHtml.set(false), 1500);
  }

  protected applyHtmlDraft() {
    const page = this.page();
    if (!page) return;
    const html = this.htmlDraft();
    const sel = this.selected();
    if (sel && sel.component === 'html') {
      const nextConfig = { ...sel.config, html };
      this.run(this.api.updateComponent(sel.id, { config: nextConfig }), (node) => {
        this.patchComponents((list) => list.map((c) => (c.id === node.id ? { ...c, config: node.config } : c)));
        this.draft.set(structuredClone(node.config));
      });
      return;
    }
    this.run(this.api.addComponent({ page_id: page.id, component: 'html', config: { html, css: '' } }), (node) => {
      this.patchComponents((list) => [...list, node]);
      this.select(node.id, true);
    });
  }

  protected savePageCode() {
    const p = this.page();
    if (!p) return;
    this.run(this.api.updatePage(p.id, { custom_css: this.pageCss(), custom_js: this.pageJs() }), (updated) => {
      this.page.update((cur) =>
        cur ? { ...cur, custom_css: updated.custom_css, custom_js: updated.custom_js } : cur,
      );
    });
  }

  // ---------- context menu ----------

  protected openContextMenu(ev: { id: number; x: number; y: number }) {
    this.contextMenu.set(ev);
  }

  protected createChildFromContext(block: PageComponentNode) {
    this.contextMenu.set(null);
    if (block.component !== 'container') {
      this.error.set(`Apenas componentes do tipo "container" podem conter filhos ("${block.component}" não aceita filhos).`);
      return;
    }
    this.addBlock(block.id);
  }

  @HostListener('document:click')
  protected closeContextMenu() {
    if (this.contextMenu()) this.contextMenu.set(null);
  }

  // ---------- canvas ----------

  protected setZoom(delta: number) {
    this.zoom.update((z) => Math.min(2, Math.max(0.25, Math.round((z + delta) * 100) / 100)));
  }

  protected selectDevice(id: string) {
    const d = this.devices.find((x) => x.id === id);
    if (d) this.device.set(d);
  }

  /** Figma-like shortcuts: Esc deselects, Delete removes, Ctrl/Cmd+S saves, Ctrl/Cmd +/- zooms. */
  @HostListener('document:keydown', ['$event'])
  protected onKey(e: KeyboardEvent) {
    if (this.exportOpen()) return; // the dialog handles its own keys
    const typing = (e.target as HTMLElement).closest('input, textarea, select');
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key === 's') {
      e.preventDefault();
      if (this.dirty()) this.save();
    } else if (mod && (e.key === '=' || e.key === '+')) {
      e.preventDefault();
      this.setZoom(0.1);
    } else if (mod && e.key === '-') {
      e.preventDefault();
      this.setZoom(-0.1);
    } else if (!typing && e.key === 'Escape') {
      this.select(null);
    } else if (!typing && (e.key === 'Delete' || e.key === 'Backspace') && this.selected()) {
      e.preventDefault();
      this.removeBlock(this.selected()!);
    }
  }

  // ---------- helpers ----------

  private patchComponents(fn: (list: PageComponentNode[]) => PageComponentNode[]) {
    this.page.update((p) => (p ? { ...p, components: fn(p.components) } : p));
  }

  private confirmDiscard(): boolean {
    return !this.dirty() || confirm('Há alterações não salvas neste componente. Descartar?');
  }

  private run<T>(obs: Observable<T>, onSuccess: (value: T) => void) {
    this.busy.set(true);
    this.error.set(null);
    obs.subscribe({
      next: (value) => {
        this.busy.set(false);
        onSuccess(value);
      },
      error: (e) => this.fail(e),
    });
  }

  private fail(e: unknown) {
    this.busy.set(false);
    const err = e as HttpErrorResponse;
    this.error.set(err?.error?.error ?? err?.message ?? 'Erro inesperado');
  }

  protected value(event: Event) {
    return (event.target as HTMLInputElement).value;
  }
}
