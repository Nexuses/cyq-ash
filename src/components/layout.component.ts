import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { SidebarComponent } from './sidebar.component';
import { HeaderComponent } from './header.component';
import { RoleService } from './login.component';
import { HourglassBackgroundComponent } from './hourglass-background.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, HeaderComponent, HourglassBackgroundComponent],
  template: `
    <div class="app-layout">
      <app-sidebar></app-sidebar>
      <div class="main-content">
        <main class="content-area">
          <app-hourglass-background *ngIf="showSharedHourglassBackground"></app-hourglass-background>
          <app-header></app-header>
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `
})
export class LayoutComponent {
  constructor(_roleService: RoleService, private router: Router) {}

  get showSharedHourglassBackground(): boolean {
    const url = this.router.url.split('?')[0].split('#')[0];
    return url !== '/dashboard' && url !== '/executive-dashboard' && url !== '/operational-dashboard' && url !== '/my-account';
  }
}


