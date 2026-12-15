import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterOutlet, Routes, provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { mockApiInterceptor } from './services/mock-api.interceptor';
import { ShellComponent } from './app/shell/shell.component';
import { DashboardPageComponent } from './app/pages/dashboard-page.component';
import { BuilderPageComponent } from './app/pages/builder-page.component';
import { WidgetPreviewPageComponent } from './app/pages/widget-preview-page.component';
import { LoginPageComponent } from './app/pages/login-page.component';
import { WelcomePageComponent } from './app/pages/welcome-page.component';
import { FigmaExportPageComponent } from './app/pages/figma-export-page.component';

const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: LoginPageComponent, title: 'Sign in · CyQ' },
  { path: 'figma', component: FigmaExportPageComponent, title: 'Widgets for design · CyQ' },
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: 'welcome', component: WelcomePageComponent, title: 'Welcome · CyQ' },
      { path: 'widgets', component: DashboardPageComponent, title: 'Widget dashboard · CyQ' },
      { path: 'builder', component: BuilderPageComponent, title: 'My dashboard · CyQ' },
      { path: 'widget/:id', component: WidgetPreviewPageComponent, title: 'Widget · CyQ' },
    ],
  },
  { path: '**', redirectTo: 'welcome' },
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
// body.cq-body turns off the original widgets' global font/button locks (global_styles.css).
document.body.classList.add('cq-body');

bootstrapApplication(App, {
  providers: [
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([mockApiInterceptor])),
  ],
}).catch(err => console.error(err));
