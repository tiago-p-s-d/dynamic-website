import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** Top bar shared by every admin screen (Figma-like). Center/right slots are projected. */
@Component({
  selector: 'app-admin-toolbar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div class="left">
      <span class="logo">◆</span>
      <nav>
        <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Design</a>
        <a routerLink="/admin/backend" routerLinkActive="active">Backend</a>
      </nav>
    </div>
    <div class="center"><ng-content select="[toolbar-center]" /></div>
    <div class="right"><ng-content select="[toolbar-right]" /></div>
  `,
  styleUrl: './admin-toolbar.component.css',
})
export class AdminToolbarComponent {}
