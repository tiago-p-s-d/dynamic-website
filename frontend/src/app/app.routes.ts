import { Routes } from '@angular/router';
import { PageRendererComponent } from './page-renderer/page-renderer.component';

export const routes: Routes = [
  // Rotas fixas entram ANTES do coringa.
  {
    path: 'admin',
    loadComponent: () => import('./admin/admin.component').then((m) => m.AdminComponent),
  },
  { path: '**', component: PageRendererComponent },
];
