import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterOutlet, Routes, provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { mockApiInterceptor } from './services/mock-api.interceptor';
import { ShellComponent } from './app/shell/shell.component';
import { DashboardPageComponent } from './app/pages/dashboard-page.component';
import { BuilderPageComponent } from './app/pages/builder-page.component';
import { WidgetPreviewPageComponent } from './app/pages/widget-preview-page.component';

const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: '', pathMatch: 'full', component: DashboardPageComponent, title: 'Widget dashboard · CyQ' },
      { path: 'builder', component: BuilderPageComponent, title: 'My dashboard · CyQ' },
      { path: 'widget/:id', component: WidgetPreviewPageComponent, title: 'Widget · CyQ' },
    ],
  },
  { path: '**', redirectTo: '' },
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet />`,
  styles: [`:host { display: block; min-height: 100vh; }`],
})
export class App {}

// Dark first (light mode comes later); tokens follow data-theme.
document.documentElement.setAttribute('data-theme', 'dark');

bootstrapApplication(App, {
  providers: [
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([mockApiInterceptor])),
  ],
}).catch(err => console.error(err));
