import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UIIconComponent } from './ui-icon.component';
 
import { Router } from '@angular/router';
import { RoleService } from './login.component';
import { SidebarLayoutService } from '../services/sidebar-layout.service';
import { NotificationService, NotificationResponse as ApiNotification } from '../services/notification.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="header">
      <div class="header-left">
        <button
          *ngIf="sidebarLayout.collapsed"
          type="button"
          class="sidebar-toggle-btn"
          (click)="toggleSidebar()"
          aria-label="Show navigation">
          <i class="bx bx-menu"></i>
        </button>
      </div>
      
      <div class="header-right">
        <div class="top-static-bar">
        <div class="header-actions">
          <div class="role-badge" *ngIf="currentRole as role">
            {{ role }}
          </div>

          <button
            type="button"
            class="whats-new-btn"
            (click)="goToWhatsNew()"
            aria-label="What's New"
          >
            <span class="label">What's New</span>
          </button>
          
          <button
            type="button"
            class="notification-icon icon-button"
            [class.has-unread]="unreadCount > 0"
            (click)="toggleNotifications($event)"
            [attr.aria-expanded]="isNotificationsOpen"
            aria-haspopup="true"
            aria-label="Open notifications"
          >
            <i class="bx bx-bell"></i>
            <span class="notification-count" *ngIf="unreadCount > 0">{{ unreadCount }}</span>
          </button>
          
          <div class="dropdown-panel notifications" *ngIf="isNotificationsOpen" role="menu" aria-label="Notifications menu" (click)="$event.stopPropagation()">
            <div class="dropdown-header">Notifications</div>
            <div class="dropdown-items">
              <button
                *ngFor="let n of latestNotifications"
                class="menu-item"
                role="menuitem"
                type="button"
                (click)="onNotificationClick(n)"
              >
                <i class="bx" [ngClass]="n.icon"></i>
                <div>
                  <div class="item-title">{{ n.title }}</div>
                  <div class="item-subtitle">{{ n.subtitle }}</div>
                </div>
              </button>
              <div class="menu-item" *ngIf="latestNotifications.length === 0" style="opacity: 0.8; cursor: default;">
                <i class="bx bx-check-circle"></i>
                <div>
                  <div class="item-title">No notifications</div>
                  <div class="item-subtitle">You're all caught up.</div>
                </div>
              </div>
            </div>
            <div class="dropdown-footer">
              <button type="button" class="view-all" (click)="goToNotifications()">View all</button>
            </div>
          </div>
          
          <div class="help-support">
            <span>Help & Support</span>
          </div>
          
        </div>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .header {
      height: var(--bs-topbar-height);
      background: transparent;
      color: var(--bs-topbar-item-color);
      border: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 var(--bs-spacer-3);
      position: sticky;
      top: 0;
      left: 0;
      right: 0;
      z-index: 100000;
      width: calc(100% - 0px);
      box-sizing: border-box;
      border-radius: 0;
      box-shadow: none;
      margin-bottom: var(--bs-spacer-4);
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
    }
    
    .header-left {
      flex: 1;
      max-width: 400px;
      display: flex;
      align-items: center;
    }

    .sidebar-toggle-btn {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      border: 1px solid rgba(112, 203, 255, 0.24);
      background: rgba(0, 29, 43, 0.32);
      color: #dff6ff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
    }

    .sidebar-toggle-btn:hover {
      border-color: rgba(112, 203, 255, 0.42);
      color: #ffffff;
    }
    
    .search-container {
      position: relative;
      width: 100%;
    }
    
    .search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--bs-gray-400);
      font-size: 14px;
    }
    
    .search-input {
      width: 100%;
      padding: 10px 16px 10px 36px;
      border: 1px solid var(--bs-border-color);
      border-radius: var(--bs-border-radius);
      font-size: 14px;
      background: var(--bs-topbar-search-bg);
      transition: all 0.2s ease;
    }
    
    .search-input:focus {
      outline: none;
      border-color: var(--bs-primary);
      background: var(--bs-secondary-bg);
      box-shadow: none;
    }
    
    .header-right {
      display: flex;
      align-items: center;
      margin-left: auto;
    }
    
    .top-static-bar {
      position: fixed;
      top: 0;
      right: 0;
      left: 0;
      z-index: 100001;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding: 14px 24px 10px;
      background: transparent;
      border-bottom: 0;
      box-shadow: none;
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
      pointer-events: auto;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 16px;
      position: relative;
      background: transparent;
    }
    
    .role-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 32px;
      background: rgba(0, 0, 0, 0.62);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.88);
      padding: 0 14px;
      border-radius: 10px;
      font-family: "Roboto Mono", "Consolas", monospace;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.08em;
      line-height: 1;
      text-transform: uppercase;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
    }

    .whats-new-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0;
      height: 32px;
      padding: 0 14px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.88);
      background: rgba(0, 0, 0, 0.62);
      color: #ffffff;
      cursor: pointer;
      font-family: "Roboto Mono", "Consolas", monospace;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.08em;
      line-height: 1;
      text-transform: uppercase;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
    }

    .role-badge:hover,
    .whats-new-btn:hover {
      color: #2fb7ff;
      border-color: #2fb7ff;
      background: rgba(47, 183, 255, 0.08);
    }

    .whats-new-btn i { width: 16px; height: 16px; }
    
    .notification-icon {
      position: relative;
      cursor: pointer;
      padding: 8px;
      overflow: visible;
      color: var(--bs-topbar-item-color);
      transition: color 0.2s ease, transform 0.2s ease;
    }
    
    .notification-icon i {
      width: 20px;
      height: 20px;
      color: inherit;
      display: block;
      transition: color 0.2s ease;
    }

    .notification-icon.has-unread {
      color: #ffffff;
    }

    .notification-icon.has-unread:hover {
      color: #ffffff;
    }
    
    .notification-count {
      position: absolute;
      top: -10px;
      right: 50%;
      transform: translateX(50%);
      background: var(--bs-primary);
      color: white;
      font-size: 11px;
      font-weight: 700;
      padding: 0 5px;
      height: 17px;
      min-width: 17px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.92);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
      text-align: center;
      z-index: 1;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.28);
      pointer-events: none;
    }
    
    .help-support {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 32px;
      gap: 0;
      color: #ffffff;
      font-family: "Roboto Mono", "Consolas", monospace;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
      padding: 0 14px;
      border: 1px solid rgba(255, 255, 255, 0.88);
      border-radius: 10px;
      background: rgba(0, 0, 0, 0.62);
      line-height: 1;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
    }
    
    .help-support:hover {
      color: #2fb7ff;
      border-color: #2fb7ff;
      background: rgba(47, 183, 255, 0.08);
    }

    @media (max-width: 768px) {
      .top-static-bar {
        padding: 10px 12px 8px;
      }

      .header-actions {
        gap: 10px;
        flex-wrap: wrap;
        justify-content: flex-end;
      }

      .dropdown-panel.notifications {
        top: 50px;
        right: 12px;
        width: min(360px, calc(100vw - 24px));
      }
    }
    
    @media (max-width: 768px) {
      .header {
        padding: 0 16px;
      }
      
      .search-container {
        max-width: 200px;
      }
      
      .help-support span {
        display: none;
      }
      
      .role-badge {
        display: none;
      }
    }

    /* Button reset for icon-like buttons */
    .icon-button {
      background: transparent;
      border: none;
      margin: 0;
      line-height: 0;
    }

    /* Dropdowns */
    .dropdown-panel {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      background: var(--bs-secondary-bg);
      border: 1px solid var(--bs-border-color);
      border-radius: var(--bs-border-radius-lg);
      box-shadow: var(--bs-box-shadow-lg);
      min-width: 260px;
      z-index: 100002;
      padding: 8px;
      box-sizing: border-box;
    }

    .dropdown-panel.notifications {
      position: fixed;
      top: 58px;
      right: 24px;
      width: min(360px, calc(100vw - 32px));
      padding: 12px;
      border-radius: 18px;
      border: 1px solid rgba(112, 203, 255, 0.3);
      background:
        linear-gradient(180deg, rgba(12, 34, 58, 0.98), rgba(6, 18, 33, 0.97));
      box-shadow:
        0 24px 54px rgba(0, 0, 0, 0.42),
        0 0 0 1px rgba(255, 255, 255, 0.04) inset;
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      overflow: hidden;
      z-index: 100003;
    }

    .dropdown-header {
      font-size: 12px;
      color: var(--bs-gray-500);
      padding: 4px 8px 8px 8px;
      font-weight: 600;
    }

    .dropdown-panel.notifications .dropdown-header {
      padding: 2px 4px 12px;
      color: #9fdcff;
      font-family: "Roboto Mono", "Consolas", monospace;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      border-bottom: 1px solid rgba(112, 203, 255, 0.18);
      margin-bottom: 8px;
    }

    .dropdown-items {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .menu-item {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      padding: 8px;
      border: none;
      background: transparent;
      text-align: left;
      border-radius: var(--bs-border-radius);
      cursor: pointer;
      color: var(--bs-headings-color);
    }

    .dropdown-panel.notifications .dropdown-items {
      gap: 8px;
    }

    .dropdown-panel.notifications .menu-item {
      min-height: 64px;
      padding: 12px;
      border: 1px solid rgba(112, 203, 255, 0.14);
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.04);
      color: #f5fbff;
      transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
    }

    .menu-item:hover {
      background: var(--bs-tertiary-bg);
    }

    .dropdown-panel.notifications .menu-item:hover {
      background: rgba(47, 183, 255, 0.12);
      border-color: rgba(47, 183, 255, 0.32);
      transform: translateY(-1px);
    }

    .dropdown-panel.notifications .menu-item i {
      width: 34px;
      height: 34px;
      flex: 0 0 34px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 10px;
      background: rgba(47, 183, 255, 0.14);
      color: #8fd8ff;
      font-size: 18px;
    }

    .dropdown-panel.notifications .item-title {
      color: #ffffff;
      font-size: 13px;
      font-weight: 700;
      line-height: 1.3;
      margin-bottom: 4px;
    }

    .dropdown-panel.notifications .item-subtitle {
      color: rgba(220, 239, 255, 0.76);
      font-size: 11px;
      line-height: 1.45;
    }

    .menu-item.danger {
      color: var(--bs-danger);
    }

    .menu-separator {
      height: 1px;
      background: var(--bs-border-color);
      margin: 6px 4px;
    }

    .dropdown-footer {
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px solid var(--bs-border-color);
      display: flex;
      justify-content: center;
    }

    .dropdown-panel.notifications .dropdown-footer {
      margin-top: 10px;
      padding-top: 12px;
      border-top: 1px solid rgba(112, 203, 255, 0.18);
    }

    .view-all {
      background: transparent;
      border: none;
      color: var(--bs-primary);
      font-weight: 600;
      cursor: pointer;
      padding: 6px 8px;
      border-radius: 6px;
    }

    .view-all:hover {
      background: rgba(0,0,0,0.03);
    }

    .dropdown-panel.notifications .view-all {
      min-height: 36px;
      padding: 0 16px;
      border: 1px solid rgba(112, 203, 255, 0.32);
      border-radius: 10px;
      background: rgba(47, 183, 255, 0.08);
      color: #dff6ff;
      font-family: "Roboto Mono", "Consolas", monospace;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .dropdown-panel.notifications .view-all:hover {
      background: rgba(47, 183, 255, 0.18);
      border-color: rgba(47, 183, 255, 0.5);
    }
  `]
})
export class HeaderComponent implements OnInit {
  isNotificationsOpen = false;
  currentRole: string | null = null;
  unreadCount = 0;
  latestNotifications: Array<{ id: string; title: string; subtitle: string; icon: string; unread: boolean }> = [];

  constructor(
    private roleService: RoleService,
    private router: Router,
    private notificationService: NotificationService,
    readonly sidebarLayout: SidebarLayoutService,
  ) {
    this.currentRole = this.roleService.getRole();
  }

  ngOnInit(): void {
    this.sidebarLayout.initialize();
    this.refreshNotifications();
  }

  goToWhatsNew(): void {
    this.router.navigate(['/whats-new']);
  }

  goToNotifications(): void {
    this.closeAllDropdowns();
    this.router.navigate(['/notifications']);
  }

  toggleSidebar(): void {
    this.sidebarLayout.toggleCollapsed();
  }

  toggleNotifications(event: MouseEvent): void {
    event.stopPropagation();
    this.isNotificationsOpen = !this.isNotificationsOpen;
    if (this.isNotificationsOpen) {
      this.refreshNotifications();
    }
  }

  onNotificationClick(notif: { id: string }): void {
    this.notificationService.markAsRead(notif.id).subscribe({
      next: () => {
        const found = this.latestNotifications.find(n => n.id === notif.id);
        if (found) found.unread = false;
        this.unreadCount = Math.max(0, this.unreadCount - 1);
      },
      error: () => {}
    });
    this.closeAllDropdowns();
  }

  closeAllDropdowns(): void {
    this.isNotificationsOpen = false;
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closeAllDropdowns();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closeAllDropdowns();
  }

  private refreshNotifications(): void {
    this.notificationService.getMyNotifications(0, 3, false).subscribe({
      next: (resp) => {
        this.unreadCount = resp.unread_count || 0;
        this.latestNotifications = (resp.items || []).map(n => this.toHeaderNotification(n));
      },
      error: () => {
        this.unreadCount = 0;
        this.latestNotifications = [];
      }
    });
  }

  private toHeaderNotification(n: ApiNotification): { id: string; title: string; subtitle: string; icon: string; unread: boolean } {
    const type = (n.notification_type || '').toUpperCase();
    let icon = 'bx-bell';
    if (type === 'ASSIGNMENT') icon = 'bx-clipboard';
    if (type === 'EVIDENCE_SUBMITTED') icon = 'bx-upload';
    if (type === 'EVIDENCE_APPROVED') icon = 'bx-check-circle';
    if (type === 'EVIDENCE_REFERRED_BACK') icon = 'bx-undo';
    if (type === 'REVIEW') icon = 'bx-check-circle';
    return {
      id: n.id,
      title: n.title,
      subtitle: n.message,
      icon,
      unread: !n.is_read,
    };
  }
}
