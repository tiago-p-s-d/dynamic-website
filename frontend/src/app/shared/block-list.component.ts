import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { ContainerComponent } from '../blocks/container/container.component';
import { DynamicBlockComponent } from '../blocks/dynamic/dynamic-block.component';
import { BLOCK_REGISTRY } from '../blocks/registry';
import { PageComponentNode } from '../core/models';

/**
 * Renders a list of blocks (and nested children inside `container` blocks).
 * In `editable` mode blocks can be clicked/selected without bubbling to parents.
 */
@Component({
  selector: 'app-block-list',
  imports: [NgComponentOutlet, NgTemplateOutlet, ContainerComponent, DynamicBlockComponent],
  template: `
    @for (block of blocks(); track block.id) {
      @if (editable()) {
        <div
          class="editable"
          [class.selected]="block.id === selectedId()"
          (click)="$event.stopPropagation(); selectBlock.emit(block.id)"
          (contextmenu)="onContextMenu(block.id, $event)"
        >
          <ng-container *ngTemplateOutlet="render; context: { $implicit: block }" />
        </div>
      } @else {
        <ng-container *ngTemplateOutlet="render; context: { $implicit: block }" />
      }
    }

    <ng-template #render let-block>
      @if (block.component === 'container') {
        <app-container-block [config]="block.config">
          <app-block-list
            [blocks]="childrenOf(block.id)"
            [allBlocks]="effectiveAll()"
            [editable]="editable()"
            [selectedId]="selectedId()"
            (selectBlock)="selectBlock.emit($event)"
            (contextBlock)="contextBlock.emit($event)"
          />
        </app-container-block>
      } @else if (registry[block.component]; as cmp) {
        <ng-container *ngComponentOutlet="cmp; inputs: { config: block.config }" />
      } @else if (block.template) {
        <app-dynamic-block [template]="block.template" [config]="block.config" />
      } @else {
        <div class="unknown">Componente sem renderizador: "{{ block.component }}"</div>
      }
    </ng-template>
  `,
  styles: `
    :host { display: contents; }
    .editable {
      outline: 1px dashed transparent;
      outline-offset: 4px;
      cursor: pointer;
      border-radius: 2px;
    }
    .editable:hover { outline-color: #93c5fd; }
    .editable.selected { outline: 2px solid #2563eb; }
    .unknown {
      padding: 0.75rem 1rem;
      border: 1px dashed #f59e0b;
      color: #92400e;
      background: #fffbeb;
      font-size: 0.875rem;
    }
  `,
})
export class BlockListComponent {
  blocks = input.required<PageComponentNode[]>();
  allBlocks = input<PageComponentNode[] | null>(null);
  editable = input(false);
  selectedId = input<number | null>(null);
  selectBlock = output<number>();
  contextBlock = output<{ id: number; x: number; y: number }>();

  protected readonly registry = BLOCK_REGISTRY;
  protected effectiveAll = computed(() => this.allBlocks() ?? this.blocks());

  protected onContextMenu(id: number, event: MouseEvent) {
    if (!this.editable()) return;
    event.preventDefault();
    event.stopPropagation();
    this.contextBlock.emit({ id, x: event.clientX, y: event.clientY });
  }

  protected childrenOf(parentId: number): PageComponentNode[] {
    return this.effectiveAll()
      .filter((c) => c.parent_id === parentId)
      .sort((a, b) => a.order_index - b.order_index || a.id - b.id);
  }
}
