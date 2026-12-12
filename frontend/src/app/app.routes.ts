import { Routes } from '@angular/router';
import { PageRendererComponent } from './page-renderer/page-renderer.component';

export const routes: Routes = [
  // Rotas fixas (ex.: /admin) entram ANTES do coringa.
  { path: '**', component: PageRendererComponent },
];
