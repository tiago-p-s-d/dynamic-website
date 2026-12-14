import { Type } from '@angular/core';
import { ButtonComponent } from './button/button.component';
import { ContainerComponent } from './container/container.component';
import { HtmlComponent } from './html/html.component';
import { ImageComponent } from './image/image.component';
import { TextComponent } from './text/text.component';

/**
 * Mapa "nome do componente no banco" → componente Angular.
 * `container` é tratado diretamente no BlockListComponent para projetar filhos.
 */
export const BLOCK_REGISTRY: Record<string, Type<unknown>> = {
  text: TextComponent,
  button: ButtonComponent,
  image: ImageComponent,
  container: ContainerComponent,
  html: HtmlComponent,
};
