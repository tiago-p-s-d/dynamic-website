import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { BLOCK_REGISTRY } from '../blocks/registry';
import { PageComponentNode } from '../core/models';

/** Renders a list of blocks through the registry. In `editable` mode blocks can be clicked/selected. */
@Component({
  selector: 'app-block-list',
  imports: [NgComponentOutlet, NgTemplateOutlet],
  template: `
    @for (block of blocks(); track block.id) {
      @if (editable()) {
        <div
          class="editable"
          [class.selected]="block.id === selectedId()"
          (click)="selectBlock.emit(block.id)"
        >
          <ng-container *ngTemplateOutlet="render; context: { $implicit: block }" />
        </div>
      } @else {
        <ng-container *ngTemplateOutlet="render; context: { $implicit: block }" />
      }
    }

    <ng-template #render let-block>
      @if (registry[block.component]; as cmp) {
        <ng-container *ngComponentOutlet="cmp; inputs: { config: block.config }" />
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
  editable = input(false);
  selectedId = input<number | null>(null);
  selectBlock = output<number>();

  protected readonly registry = BLOCK_REGISTRY;
}
