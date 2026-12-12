import { Type } from '@angular/core';
import { TextComponent } from './text/text.component';

/**
 * Mapa "nome do componente no banco" → componente Angular.
 * Para um bloco novo: crie o componente (com input `config`) e registre aqui.
 */
export const BLOCK_REGISTRY: Record<string, Type<unknown>> = {
  text: TextComponent,
};
