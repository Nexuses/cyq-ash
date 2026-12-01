import { Component, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { RoleService } from './login.component';
import { GlobalStatLogoComponent } from './global-stat-logo.component';
import { SidebarLayoutService } from '../services/sidebar-layout.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, GlobalStatLogoComponent],
  template: `
    <aside class="sidebar" [class.collapsed]="sidebarLayout.collapsed">
      <div class="sidebar-header">
        <div class="logo">
          <span class="logo-img" aria-label="CYQ logo">
            <span class="logo-img-shell">
              <img class="logo-img-image" src="assets/login-logo.png" alt="" />
              <span class="logo-img-star logo-img-star-glow" aria-hidden="true">
                <app-global-stat-logo></app-global-stat-logo>
              </span>
              <span class="logo-img-star logo-img-star-core" aria-hidden="true">
                <app-global-stat-logo></app-global-stat-logo>
              </span>
            </span>
          </span>
        </div>
        <div class="curve-divider" aria-hidden="true"></div>
      </div>
      
      <div class="sidebar-label">{{ currentPageLabel }}</div>
      
      <nav class="sidebar-nav">
        <!-- Personal Section (for all roles including Administrator) -->
        <div class="nav-section" *ngIf="showSection('profile')">
          <div class="nav-item" [class.active]="isPersonalSubmenuActive()" (click)="toggleSection('profile')">
            <i class="fas fa-user"></i>
            <span>Personal</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('profile')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('profile')">
            <div class="submenu-item" [class.active]="activeItem === 'my-account'" (click)="navigateTo('my-account')">
              <i class="fas fa-user-circle"></i>
              <span>My Account</span>
            </div>
            <div class="submenu-item" *ngIf="isAdministrator" [class.active]="activeItem === 'password-security'" (click)="navigateTo('password-security')">
              <i class="fas fa-lock"></i>
              <span>Password Security</span>
            </div>
          </div>
        </div>
        
        <div class="nav-section" *ngIf="showSection('overview')">
          <div class="nav-item" [class.active]="activeItem === 'overview'" (click)="navigateTo('overview')">
            <i class="fas fa-chart-pie"></i>
            <span>Overview</span>
          </div>
        </div>
        
        <div class="nav-section" *ngIf="showSection('dashboard')">
          <div class="nav-item" [class.active]="activeItem === 'dashboard' || activeItem === 'operational-dashboard' || activeItem === 'executive-dashboard'" (click)="navigateTo('dashboard')">
            <i class="fas fa-chart-bar"></i>
            <span>Dashboard</span>
          </div>
        </div>
        
        <div class="nav-section" *ngIf="showSection('dashboard-charts')">
          <div class="nav-item" [class.active]="activeItem === 'widgets'" (click)="navigateTo('widgets')">
            <i class="bx bx-bar-chart-alt-2"></i>
            <span>Widgets</span>
          </div>
        </div>

        <div class="nav-section" *ngIf="showSection('threat-exposure')">
          <div class="nav-item" [class.active]="activeItem === 'threat-exposure'" (click)="navigateTo('threat-exposure')">
            <i class="fas fa-shield-virus"></i>
            <span>Threat & Exposure</span>
          </div>
        </div>
        
        <div class="nav-section" *ngIf="showSection('risk')">
          <div class="nav-item" [class.active]="activeItem === 'risk-exposure'" (click)="navigateTo('risk-exposure')">
            <i class="fas fa-exclamation-triangle"></i>
            <span>Risk Exposure</span>
          </div>
          <div class="nav-item" [class.active]="isRiskSubmenuActive()" (click)="toggleSection('risk')">
            <i class="fas fa-circle"></i>
            <span>Risk Categories</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('risk')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('risk')">
            <div class="submenu-item" [class.active]="activeItem === 'regulatory-risks'" (click)="navigateTo('regulatory-risks')">
              <i class="fas fa-exclamation-triangle"></i>
              <span>Regulatory Risks</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'compliance-risks'" (click)="navigateTo('compliance-risks')">
              <i class="fas fa-exclamation-triangle"></i>
              <span>Compliance Risks</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'cyber-risks'" (click)="navigateTo('cyber-risks')">
              <i class="fas fa-exclamation-triangle"></i>
              <span>Cyber Risks</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'business-continuity'" (click)="navigateTo('business-continuity')">
              <i class="fas fa-sync-alt"></i>
              <span>Business Continuity</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'data-breach'" (click)="navigateTo('data-breach')">
              <i class="fas fa-database"></i>
              <span>Data Breach</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'supply-chain'" (click)="navigateTo('supply-chain')">
              <i class="fas fa-truck"></i>
              <span>Supply Chain</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'individual-risks'" (click)="navigateTo('individual-risks')">
              <i class="fas fa-eye"></i>
              <span>Individual Risks View</span>
            </div>
          </div>
        </div>
        
        <div class="nav-section" *ngIf="showSection('compliance')">
          <div class="nav-item" [class.active]="isComplianceSubmenuActive()" (click)="toggleSection('compliance')">
            <i class="fas fa-check-circle"></i>
            <span>Compliance Maturity</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('compliance')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('compliance')">
            <div class="submenu-item" [class.active]="activeItem === 'iso-27001'" (click)="navigateTo('iso-27001')">
              <i class="fas fa-shield-alt"></i>
              <span>ISO 27001</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'sebi'" (click)="navigateTo('sebi')">
              <i class="fas fa-shield-alt"></i>
              <span>SEBI</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'nist'" (click)="navigateTo('nist')">
              <i class="fas fa-shield-alt"></i>
              <span>NIST</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'cis'" (click)="navigateTo('cis')">
              <i class="fas fa-shield-alt"></i>
              <span>CIS</span>
            </div>
          </div>
        </div>
        
        <div class="nav-section" *ngIf="showSection('posture')">
          <div class="nav-item" [class.active]="activeItem === 'posture-maturity'" (click)="navigateTo('posture-maturity')">
            <i class="fas fa-chart-line"></i>
            <span>Posture Maturity</span>
          </div>
        </div>
        
        <div class="nav-section" *ngIf="showSection('audit')">
          <div class="nav-item" [class.active]="isAuditSubmenuActive()" (click)="toggleSection('audit')">
            <i class="fas fa-clipboard"></i>
            <span>Audit Management</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('audit')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('audit')">
            <div class="submenu-item" *ngIf="isAllowed('audit-plan')" [class.active]="activeItem === 'audit-plan'" (click)="navigateTo('audit-plan')">
              <i class="fas fa-file-alt"></i>
              <span>Audit Plan</span>
            </div>
            <div class="submenu-item" *ngIf="isAllowed('audit-schedule')" [class.active]="activeItem === 'audit-schedule'" (click)="navigateTo('audit-schedule')">
              <i class="fas fa-calendar"></i>
              <span>Audit Schedule</span>
            </div>
            <div class="submenu-item" *ngIf="isAllowed('compliance-calendar')" [class.active]="activeItem === 'compliance-calendar'" (click)="navigateTo('compliance-calendar')">
              <i class="fas fa-calendar"></i>
              <span>Compliance Calendar</span>
            </div>
            <!--<div class="submenu-item" *ngIf="isAllowed('participants')" [class.active]="activeItem === 'participants'" (click)="navigateTo('participants')">
              <i class="fas fa-users"></i>
              <span>Participants</span>
            </div> -->
            <div class="submenu-item" *ngIf="isAllowed('initiate-audit')" [class.active]="activeItem === 'initiate-audit'" (click)="navigateTo('initiate-audit')">
              <i class="fas fa-plus-circle"></i>
              <span>Initiate Audit</span>
            </div>
            <div class="submenu-item" *ngIf="isAllowed('evidence-lifecycle')" [class.active]="activeItem === 'evidence-lifecycle'" (click)="navigateTo('evidence-lifecycle')">
              <i class="fas fa-search"></i>
              <span>Evidence Lifecycle</span>
            </div>
            <div class="submenu-item" *ngIf="isAllowed('review-revalidation')" [class.active]="activeItem === 'review-revalidation'" (click)="navigateTo('review-revalidation')">
              <i class="fas fa-sync-alt"></i>
              <span>Review & Revalidation</span>
            </div>
            <div class="submenu-item" *ngIf="isAllowed('report-recommendation')" [class.active]="activeItem === 'report-recommendation'" (click)="navigateTo('report-recommendation')">
              <i class="fas fa-chart-bar"></i>
              <span>Report & Recommendation</span>
            </div>
            <div class="submenu-item" *ngIf="isAllowed('follow-up')" [class.active]="activeItem === 'follow-up'" (click)="navigateTo('follow-up')">
              <i class="fas fa-exchange-alt"></i>
              <span>Follow-up</span>
            </div>
          </div>
        </div>
        
        <div class="nav-section" *ngIf="showSection('settings')">
          <div class="nav-item" [class.active]="isSettingsSubmenuActive()" (click)="toggleSection('settings')">
            <i class="fas fa-cog"></i>
            <span>Settings</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('settings')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('settings')">
            <div class="submenu-item" *ngIf="isAllowed('password-security')" [class.active]="activeItem === 'password-security'" (click)="navigateTo('password-security')">
              <i class="fas fa-lock"></i>
              <span>Password Security</span>
            </div>
            <div class="submenu-item" *ngIf="isAllowed('activity-logs')" [class.active]="activeItem === 'activity-logs'" (click)="navigateTo('activity-logs')">
              <i class="fas fa-chart-line"></i>
              <span>Activity Logs</span>
            </div>
            <div class="submenu-item" *ngIf="isAllowed('requests')" [class.active]="activeItem === 'requests'" (click)="navigateTo('requests')">
              <i class="fas fa-comments"></i>
              <span>Requests</span>
            </div>
          </div>
        </div>
        
        <!-- Administrator: Organisational Group -->
        <div class="nav-section" *ngIf="showSection('organisational')">
          <div class="nav-item" [class.active]="isOrganisationalGroupActive()" (click)="toggleSection('organisational')">
            <i class="fas fa-building"></i>
            <span>Organizational</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('organisational')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('organisational')">
            <!-- Plan -->
            <div class="submenu-item" [class.active]="isPlanSubmenuActive()" (click)="toggleSection('plan')">
            <i class="fas fa-clipboard-list"></i>
            <span>Plan</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('plan')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('plan')">
            <div class="submenu-item" [class.active]="activeItem === 'licensing-info'" (click)="navigateTo('licensing-info')">
              <i class="fas fa-certificate"></i>
              <span>Licensing Info</span>
          </div>
        </div>
        
            <!-- Org Detail -->
            <div class="submenu-item" [class.active]="activeItem === 'org-detail'" (click)="navigateTo('org-detail')">
            <i class="fas fa-building"></i>
            <span>Org. Detail</span>
        </div>

            <div class="submenu-item" [class.active]="activeItem === 'org-scope'" (click)="navigateTo('org-scope')">
            <i class="fas fa-layer-group"></i>
            <span>Scope</span>
        </div>
        
            <!-- Users -->
            <div class="submenu-item" [class.active]="isUsersSubmenuActive()" (click)="toggleSection('users')">
            <i class="fas fa-users"></i>
            <span>Users</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('users')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('users')">
            <div class="submenu-item" [class.active]="activeItem === 'user-management'" (click)="navigateTo('user-management')">
              <i class="fas fa-list"></i>
              <span>User Management</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'add-new-user'" (click)="navigateTo('add-new-user')">
              <i class="fas fa-user-plus"></i>
              <span>Add New User</span>
          </div>
        </div>
        
            <!-- Roles -->
            <div class="submenu-item" [class.active]="isRolesSubmenuActive()" (click)="toggleSection('roles')">
            <i class="fas fa-user-tag"></i>
            <span>Roles</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('roles')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('roles')">
            <div class="submenu-item" [class.active]="activeItem === 'create-role'" (click)="navigateTo('create-role')">
              <i class="fas fa-plus-circle"></i>
              <span>Create New Roles</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'view-roles'" (click)="navigateTo('view-roles')">
              <i class="fas fa-eye"></i>
              <span>View Existing Roles</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'search-roles'" (click)="navigateTo('search-roles')">
              <i class="fas fa-search"></i>
              <span>Search by Role & User</span>
          </div>
        </div>
        
            <!-- Authentication Security -->
            <div class="submenu-item" [class.active]="activeItem === 'authentication-security'" (click)="navigateTo('authentication-security')">
            <i class="fas fa-shield-alt"></i>
            <span>Authentication Security</span>
        </div>
          </div>
        </div>
        
        <!-- Administrator: Tasks/Activities Group -->
        <div class="nav-section" *ngIf="showSection('tasks')">
          <div class="nav-item" [class.active]="isTasksGroupActive()" (click)="toggleSection('tasks')">
            <i class="fas fa-tasks"></i>
            <span>Tasks/Activities</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('tasks')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('tasks')">
            <div class="submenu-item" [class.active]="activeItem === 'control-management'" (click)="navigateTo('control-management')">
              <i class="fas fa-question-circle"></i>
              <span>Control Management</span>
            </div>
            <div class="submenu-item" [class.active]="activeItem === 'requests-assigned'" (click)="navigateTo('requests-assigned')">
              <i class="fas fa-tasks"></i>
              <span>Requests/Assigned</span>
        </div>
            <div class="submenu-item" [class.active]="activeItem === 'alerts-notifications'" (click)="navigateTo('alerts-notifications')">
            <i class="fas fa-bell"></i>
            <span>Alerts and Notifications</span>
          </div>
            <div class="submenu-item" [class.active]="activeItem === 'integrations'" (click)="navigateTo('integrations')">
            <i class="fas fa-plug"></i>
            <span>Integrations</span>
            </div>
          </div>
        </div>
        
        <div class="nav-section" *ngIf="showSection('getting-started')">
          <div class="nav-item" [class.active]="isGettingStartedSubmenuActive()" (click)="toggleSection('getting-started')">
            <i class="fas fa-book"></i>
            <span>Getting Started</span>
            <i class="fas fa-chevron-down expand-icon" [class.rotated]="isSectionExpanded('getting-started')"></i>
          </div>
          <div class="nav-submenu" [class.expanded]="isSectionExpanded('getting-started')">
            <div class="submenu-item" *ngIf="isAllowed('getting-started-guide')" [class.active]="activeItem === 'getting-started-guide'" (click)="navigateTo('getting-started-guide')">
              <i class="fas fa-info-circle"></i>
              <span>Getting Started Guide</span>
            </div>
          </div>
        </div>
      </nav>
      
      <div class="sidebar-footer">
        <div class="nav-item logout" (click)="logout()">
          <i class="fas fa-sign-out-alt"></i>
          <span>Log out</span>
        </div>
      </div>
      <button type="button" class="sidebar-resize-handle" (pointerdown)="startResize($event)" aria-label="Resize sidebar"></button>
    </aside>
  `,
  styles: [`
    .sidebar {
      width: var(--bs-main-nav-width);
      height: 100vh;
      background: #001A2B;
      display: flex;
      flex-direction: column;
      position: fixed;
      left: 0;
      top: 0;
      z-index: 100;
      overflow: hidden;
      box-shadow: none;
      border-right: 0;
      transition: var(--bs-transition);
      font-family: inherit;
      will-change: width, transform;
    }
    
    .sidebar-header {
      min-height: 285px;
      padding: 54px 26px 96px;
      background: #001A2B;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      position: relative;
      isolation: isolate;
      overflow: hidden;
    }

    .sidebar-header::before {
      content: '';
      position: absolute;
      width: 104px;
      height: 168px;
      left: -74px;
      top: 46px;
      background: #000000;
      border-radius: 50%;
      z-index: 0;
    }

    .sidebar-header::after {
      content: none;
    }

    .curve-divider {
      position: absolute;
      inset: 90px 0 -100px 0;
      pointer-events: none;
      z-index: 0;
      overflow: hidden;
    }

    .curve-divider::before,
    .curve-divider::after {
      content: '';
      position: absolute;
      border-radius: 50%;
      opacity: 1;
      box-sizing: border-box;
    }

    .curve-divider::before {
      width: 525.5703599242173px;
      height: 525.5703599242173px;
      top: 130px;
      left: -90px;
      background: #000000;
      transform: rotate(-19.06deg);
    }

    .curve-divider::after {
      width: 497.5075338735999px;
      height: 497.5075338735999px;
      top: 155px;
      left: -90px;
      background: #001A2B;
      border: 1px solid #001A2B;
      transform: rotate(-32.59deg);
    }
    
    .logo {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 112px;
      position: relative;
      z-index: 1;
    }

    .logo-img {
      width: 170px;
      height: var(--bs-logo-lg-height);
      max-height: var(--bs-logo-lg-height);
      display: block;
    }

    .logo-img-shell {
      position: relative;
      width: 100%;
      height: 100%;
      display: block;
    }

    .logo-img-image {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: contain;
      object-position: center;
    }

    .logo-img-star {
      position: absolute;
      left: 50%;
      top: -39%;
      width: 13.5%;
      height: 50%;
      display: block;
      pointer-events: none;
      transform: scaleX(-1) rotate(-16deg);
      transform-origin: center center;
      animation: sidebarBrandStarPulse 8.8s ease-in-out infinite;
    }

    .logo-img-star app-global-stat-logo {
      width: 100%;
      height: 100%;
      display: block;
    }

    .logo-img-star-glow {
      opacity: 0.28;
      filter:
        brightness(1.65)
        blur(1.8px)
        drop-shadow(0 0 10px rgba(255, 255, 255, 0.92))
        drop-shadow(0 0 22px rgba(255, 255, 255, 0.82))
        drop-shadow(0 0 34px rgba(255, 255, 255, 0.68));
      animation-name: sidebarBrandStarGlowPulse;
    }

    .logo-img-star-core {
      opacity: 1;
      filter:
        brightness(2.2)
        saturate(0)
        contrast(1.15)
        drop-shadow(0 0 6px rgba(255, 255, 255, 0.8))
        drop-shadow(0 0 14px rgba(255, 255, 255, 0.5));
    }

    @keyframes sidebarBrandStarPulse {
      0%, 65%, 100% {
        opacity: 0.84;
        transform: scaleX(-1) rotate(-16deg) translate3d(0, 0, 0) scale(0.94);
        filter:
          brightness(2)
          saturate(0)
          drop-shadow(0 0 4px rgba(255, 255, 255, 0.58))
          drop-shadow(0 0 10px rgba(255, 255, 255, 0.24));
      }
      8%, 28% {
        opacity: 1;
        transform: scaleX(-1) rotate(-16deg) translate3d(0, -2px, 0) scale(1);
        filter:
          brightness(2.35)
          saturate(0)
          drop-shadow(0 0 10px rgba(255, 255, 255, 0.95))
          drop-shadow(0 0 20px rgba(255, 255, 255, 0.74));
      }
      36% {
        opacity: 0.9;
        transform: scaleX(-1) rotate(-16deg) translate3d(0, 1px, 0) scale(0.93);
        filter:
          brightness(1.85)
          saturate(0)
          drop-shadow(0 0 5px rgba(255, 255, 255, 0.52))
          drop-shadow(0 0 11px rgba(255, 255, 255, 0.22));
      }
    }

    @keyframes sidebarBrandStarGlowPulse {
      0%, 65%, 100% {
        opacity: 0.18;
        transform: scaleX(-1) rotate(-16deg) translate3d(0, 0, 0) scale(0.96);
      }
      8%, 28% {
        opacity: 0.9;
        transform: scaleX(-1) rotate(-16deg) translate3d(0, -2px, 0) scale(1.12);
      }
      36% {
        opacity: 0.24;
        transform: scaleX(-1) rotate(-16deg) translate3d(0, 1px, 0) scale(0.98);
      }
    }
    
    .sidebar-label {
      padding: 0px var(--bs-main-nav-item-padding-x) 20px;
      margin-top: 10px;
      font-size: var(--bs-sidebar-label-size, 16px);
      line-height: 1;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: 0;
      text-transform: uppercase;
    }
    
    .sidebar-nav {
      flex: 1;
      padding: 2px var(--bs-main-nav-item-padding-x) 12px var(--bs-main-nav-item-padding-x);
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: rgba(255,255,255,0.26) transparent;
    }

    .sidebar-nav::-webkit-scrollbar {
      width: 4px;
    }

    .sidebar-nav::-webkit-scrollbar-thumb {
      background: rgba(255,255,255,0.26);
      border-radius: 999px;
    }
    
    .nav-section {
      margin-bottom: 0;
    }
    
    .nav-item {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 26px;
      padding: var(--bs-main-nav-item-padding-y) 0;
      color: #ffffff;
      cursor: pointer;
      transition: var(--bs-transition);
      font-size: var(--bs-main-nav-item-font-size);
      line-height: 1.25;
      font-weight: 800;
      letter-spacing: 0;
      text-transform: uppercase;
      border-radius: 0;
    }
    
    .nav-item:hover {
      background-color: transparent;
      color: #18f2e8;
    }
    
    .nav-item.active {
      background-color: transparent;
      color: #18f2e8;
      font-weight: 800;
    }
    
    .nav-item i:first-child {
      display: none;
    }
    
    .nav-item span {
      flex: 1;
    }
    
    .expand-icon {
      font-size: 10px;
      color: #18f2e8;
      transition: transform 0.2s ease;
    }
    
    .expand-icon.rotated {
      transform: rotate(180deg);
    }
    
    .nav-submenu {
      max-height: 0;
      overflow: hidden;
      transition: max-height 0.3s ease, opacity 0.2s ease;
      opacity: 0;
      background-color: transparent;
    }
    
    .nav-submenu.expanded {
      max-height: 600px;
      opacity: 1;
    }
    
    .submenu-item {
      padding: 6px 0 6px 18px;
      font-size: var(--bs-sidebar-submenu-size, 11px);
      line-height: 1.25;
      font-weight: 800;
      color: #ffffff;
      cursor: pointer;
      transition: var(--bs-transition);
      border-left: 0;
      letter-spacing: 0;
      text-transform: uppercase;
    }
    
    .submenu-item:hover {
      background-color: transparent;
      color: #18f2e8;
      transform: translateX(3px);
    }
    
    .submenu-item.active {
      background-color: transparent;
      color: #18f2e8;
      font-weight: 800;
      border-left-color: transparent;
    }

    /* Nested submenu (children of sub-parents like Plan/Users/Roles/Permissions) */
    .nav-submenu .nav-submenu .submenu-item {
      padding-left: 32px;
      font-size: var(--bs-sidebar-submenu-size, 11px);
      opacity: 0.95;
    }
    
    .submenu-item i {
      display: none;
    }
    
    .sidebar-footer {
      padding: 18px var(--bs-main-nav-item-padding-x) 26px var(--bs-main-nav-item-padding-x);
    }

    .sidebar-resize-handle {
      position: absolute;
      top: 0;
      right: -3px;
      width: 8px;
      height: 100%;
      cursor: ew-resize;
      background: transparent;
      border: 0;
      padding: 0;
      z-index: 8;
    }

    .sidebar-resize-handle::after {
      content: '';
      position: absolute;
      top: 20%;
      bottom: 20%;
      left: 3px;
      width: 2px;
      border-radius: 999px;
      background: rgba(24, 242, 232, 0.4);
      opacity: 0;
      transition: opacity 0.2s ease, background 0.2s ease;
    }

    .sidebar:hover .sidebar-resize-handle::after,
    .sidebar-resize-handle:focus-visible::after {
      opacity: 1;
    }

    .sidebar.collapsed {
      width: 0 !important;
      transform: translateX(-100%);
      pointer-events: none;
    }
    
    .logout {
      color: #ffffff;
    }
    
    .logout:hover {
      color: #18f2e8;
      background-color: transparent;
    }
    
    @media (max-width: 768px) {
      .sidebar {
        transform: translateX(-100%);
        transition: transform 0.3s ease;
      }
        transform: scaleX(-1) rotate(-16deg) translate3d(0, 0, 0) scale(0.96);
      }
      8%, 28% {
        opacity: 0.9;
        transform: scaleX(-1) rotate(-16deg) translate3d(0, -2px, 0) scale(1.12);
      }
      36% {
        opacity: 0.24;
        transform: scaleX(-1) rotate(-16deg) translate3d(0, 1px, 0) scale(0.98);
      }
    }
    
    .sidebar-label {
      padding: 0px var(--bs-main-nav-item-padding-x) 20px;
      margin-top: 10px;
      font-size: var(--bs-sidebar-label-size, 16px);
      line-height: 1;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: 0;
      text-transform: uppercase;
    }
    
    .sidebar-nav {
      flex: 1;
      padding: 2px var(--bs-main-nav-item-padding-x) 12px var(--bs-main-nav-item-padding-x);
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: rgba(255,255,255,0.26) transparent;
    }

    .sidebar-nav::-webkit-scrollbar {
      width: 4px;
    }

    .sidebar-nav::-webkit-scrollbar-thumb {
      background: rgba(255,255,255,0.26);
      border-radius: 999px;
    }
    
    .nav-section {
      margin-bottom: 0;
    }
    
    .nav-item {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 26px;
      padding: var(--bs-main-nav-item-padding-y) 0;
      color: #ffffff;
      cursor: pointer;
      transition: var(--bs-transition);
      font-size: var(--bs-main-nav-item-font-size);
      line-height: 1.25;
      font-weight: 800;
      letter-spacing: 0;
      text-transform: uppercase;
      border-radius: 0;
    }
    
    .nav-item:hover {
      background-color: transparent;
      color: #18f2e8;
    }
    
    .nav-item.active {
      background-color: transparent;
      color: #18f2e8;
      font-weight: 800;
    }
    
    .nav-item i:first-child {
      display: none;
    }
    
    .nav-item span {
      flex: 1;
    }
    
    .expand-icon {
      font-size: 10px;
      color: #18f2e8;
      transition: transform 0.2s ease;
    }
    
    .expand-icon.rotated {
      transform: rotate(180deg);
    }
    
    .nav-submenu {
      max-height: 0;
      overflow: hidden;
      transition: max-height 0.3s ease, opacity 0.2s ease;
      opacity: 0;
      background-color: transparent;
    }
    
    .nav-submenu.expanded {
      max-height: 600px;
      opacity: 1;
    }
    
    .submenu-item {
      padding: 6px 0 6px 18px;
      font-size: var(--bs-sidebar-submenu-size, 11px);
      line-height: 1.25;
      font-weight: 800;
      color: #ffffff;
      cursor: pointer;
      transition: var(--bs-transition);
      border-left: 0;
      letter-spacing: 0;
      text-transform: uppercase;
    }
    
    .submenu-item:hover {
      background-color: transparent;
      color: #18f2e8;
      transform: translateX(3px);
    }
    
    .submenu-item.active {
      background-color: transparent;
      color: #18f2e8;
      font-weight: 800;
      border-left-color: transparent;
    }

    /* Nested submenu (children of sub-parents like Plan/Users/Roles/Permissions) */
    .nav-submenu .nav-submenu .submenu-item {
      padding-left: 32px;
      font-size: var(--bs-sidebar-submenu-size, 11px);
      opacity: 0.95;
    }
    
    .submenu-item i {
      display: none;
    }
    
    .sidebar-footer {
      padding: 18px var(--bs-main-nav-item-padding-x) 26px var(--bs-main-nav-item-padding-x);
    }

    .sidebar-resize-handle {
      position: absolute;
      top: 0;
      right: -3px;
      width: 8px;
      height: 100%;
      cursor: ew-resize;
      background: transparent;
      border: 0;
      padding: 0;
      z-index: 8;
    }

    .sidebar-resize-handle::after {
      content: '';
      position: absolute;
      top: 20%;
      bottom: 20%;
      left: 3px;
      width: 2px;
      border-radius: 999px;
      background: rgba(24, 242, 232, 0.4);
      opacity: 0;
      transition: opacity 0.2s ease, background 0.2s ease;
    }

    .sidebar:hover .sidebar-resize-handle::after,
    .sidebar-resize-handle:focus-visible::after {
      opacity: 1;
    }

    .sidebar.collapsed {
      width: 0 !important;
      transform: translateX(-100%);
      pointer-events: none;
    }
    
    .logout {
      color: #ffffff;
    }
    
    .logout:hover {
      color: #18f2e8;
      background-color: transparent;
    }
    
    @media (max-width: 768px) {
      .sidebar {
        transform: translateX(-100%);
        transition: transform 0.3s ease;
      }
      
      .sidebar.open { transform: translateX(0); }
    }
  `]
})
export class SidebarComponent {
  readonly sidebarLayout = inject(SidebarLayoutService);
  activeItem = 'widgets';
  expandedSections: string[] = [];
  private allowedSet = new Set<string>();
  private isResizing = false;
  private readonly pageLabels: Record<string, string> = {
    overview: 'Overview',
    dashboard: 'Dashboard',
    widgets: 'Widgets',
    'threat-exposure': 'Threat & Exposure',
    'dashboard-charts': 'Dashboard Charts',
    'my-account': 'My Account',
    'password-security': 'Password Security',
    'risk-exposure': 'Risk Exposure',
    'regulatory-risks': 'Regulatory Risks',
    'compliance-risks': 'Compliance Risks',
    'cyber-risks': 'Cyber Risks',
    'business-continuity': 'Business Continuity',
    'data-breach': 'Data Breach',
    'supply-chain': 'Supply Chain',
    'individual-risks': 'Individual Risks View',
    'iso-27001': 'ISO 27001',
    sebi: 'SEBI',
    nist: 'NIST',
    cis: 'CIS',
    'posture-maturity': 'Posture Maturity',
    'audit-plan': 'Audit Plan',
    'audit-schedule': 'Audit Schedule',
    'compliance-calendar': 'Compliance Calendar',
    participants: 'Participants',
    'initiate-audit': 'Initiate Audit',
    'evidence-lifecycle': 'Evidence Lifecycle',
    'review-revalidation': 'Review & Revalidation',
    'report-recommendation': 'Report & Recommendation',
    'follow-up': 'Follow-up',
    'activity-logs': 'Activity Logs',
    requests: 'Requests',
    'licensing-info': 'Licensing Info',
    'org-detail': 'Org. Detail',
    'org-scope': 'Scope',
    'user-management': 'User Management',
    'add-new-user': 'Add New User',
    'create-role': 'Create Role',
    'view-roles': 'View Roles',
    'search-roles': 'Search Roles',
    'authentication-security': 'Authentication Security',
    'control-management': 'Control Management',
    'requests-assigned': 'Requests Assigned',
    'alerts-notifications': 'Alerts & Notifications',
    integrations: 'Integrations',
    'getting-started-guide': 'Getting Started Guide',
    'executive-dashboard': 'Dashboard',
    'operational-dashboard': 'Dashboard'
  };

  constructor(private router: Router, private roleService: RoleService) { }

  ngOnInit() {
    this.sidebarLayout.initialize();
    const path = location.pathname.replace(/^\//, '') || 'widgets';
    this.activeItem = path === '' ? 'widgets' : path;
    this.updateExpandedSections();

    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        const newPath = event.urlAfterRedirects.replace(/^\//, '') || 'dashboard';
        this.activeItem = newPath;
        this.updateExpandedSections();
      }
    });

    if (!this.roleService.getRole()) {
      this.roleService.setRole('Internal Auditor');
    }

    this.allowedSet = this.buildAllowedSet(this.roleService.getRole());
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.sidebarLayout.syncViewport();
  }

  startResize(event: PointerEvent): void {
    if (this.sidebarLayout.collapsed) {
      this.sidebarLayout.openSidebar();
    }
    this.isResizing = true;
    event.preventDefault();
    event.stopPropagation();
  }

  @HostListener('document:pointermove', ['$event'])
  onPointerMove(event: PointerEvent): void {
    if (!this.isResizing) {
      return;
    }
    this.sidebarLayout.setWidthFromPointer(event.clientX);
  }

  @HostListener('document:pointerup')
  onPointerUp(): void {
    this.isResizing = false;
  }

  navigateTo(page: string) {
    const role = this.roleService.getRole();
    if (page === 'dashboard' && role === 'Executive Management') {
      page = 'executive-dashboard';
    } else if (page === 'dashboard' && role === 'Administrator') {
      page = 'operational-dashboard';
    }
    this.activeItem = page;
    this.updateExpandedSections();
    this.router.navigate(['/', page]);
  }

  updateExpandedSections() {
    this.expandedSections = [];
    if (this.isPersonalSubmenuActive()) this.expandedSections.push('profile');
    if (this.isOrganisationalGroupActive()) this.expandedSections.push('organisational');
    if (this.isPlanSubmenuActive()) this.expandedSections.push('plan');
    if (this.isUsersSubmenuActive()) this.expandedSections.push('users');
    if (this.isRolesSubmenuActive()) this.expandedSections.push('roles');
    if (this.isTasksGroupActive()) this.expandedSections.push('tasks');
    if (this.isRiskSubmenuActive()) this.expandedSections.push('risk');
    else if (this.isComplianceSubmenuActive()) this.expandedSections.push('compliance');
    else if (this.isAuditSubmenuActive()) this.expandedSections.push('audit');
    else if (this.isSettingsSubmenuActive()) this.expandedSections.push('settings');
    else if (this.isGettingStartedSubmenuActive()) this.expandedSections.push('getting-started');
  }

  toggleSection(section: string) {
    const index = this.expandedSections.indexOf(section);
    if (index > -1) this.expandedSections.splice(index, 1);
    else this.expandedSections.push(section);
  }

  isSectionExpanded(section: string): boolean {
    return this.expandedSections.includes(section);
  }

  isRiskSubmenuActive(): boolean {
    return ['regulatory-risks', 'compliance-risks', 'cyber-risks', 'business-continuity', 'data-breach', 'supply-chain', 'individual-risks'].includes(this.activeItem);
  }

  isComplianceSubmenuActive(): boolean {
    return ['iso-27001', 'sebi', 'nist', 'cis'].includes(this.activeItem);
  }

  isAuditSubmenuActive(): boolean {
    return ['audit-plan', 'audit-schedule', 'compliance-calendar', 'participants', 'initiate-audit', 'evidence-lifecycle', 'review-revalidation', 'report-recommendation', 'follow-up'].includes(this.activeItem);
  }

  isSettingsSubmenuActive(): boolean {
    return ['password-security', 'activity-logs', 'requests'].includes(this.activeItem);
  }

  isGettingStartedSubmenuActive(): boolean {
    return this.activeItem === 'getting-started-guide';
  }

  isPersonalSubmenuActive(): boolean {
    return ['my-account', 'password-security'].includes(this.activeItem);
  }

  isPlanSubmenuActive(): boolean {
    return this.activeItem === 'licensing-info';
  }

  isUsersSubmenuActive(): boolean {
    return ['user-management', 'add-new-user'].includes(this.activeItem);
  }

  isRolesSubmenuActive(): boolean {
    return ['create-role', 'view-roles', 'search-roles'].includes(this.activeItem);
  }

  isOrganisationalGroupActive(): boolean {
    return this.isPlanSubmenuActive() || this.isUsersSubmenuActive() || this.isRolesSubmenuActive() || ['org-detail', 'org-scope', 'authentication-security'].includes(this.activeItem);
  }

  isTasksGroupActive(): boolean {
    return ['control-management', 'requests-assigned', 'alerts-notifications', 'integrations'].includes(this.activeItem);
  }

  get isAdministrator(): boolean {
    return this.roleService.getRole() === 'Administrator';
  }

  get currentPageLabel(): string {
    return this.pageLabels[this.activeItem] ?? this.toTitleCase(this.activeItem);
  }

  logout() {
    localStorage.removeItem('hasCompletedWelcome');
    this.roleService.clearRole();
    this.router.navigate(['/login']);
  }

  private buildAllowedSet(role: string | null): Set<string> {
    if (role === 'External Auditor') {
      return new Set(['my-account', 'password-security', 'getting-started-guide', 'evidence-lifecycle', 'review-revalidation', 'report-recommendation', 'follow-up']);
    }
    if (role === '3rd Party' || role === 'Participant / Auditee') {
      return new Set(['my-account', 'compliance-calendar', 'evidence-lifecycle', 'requests', 'follow-up', 'password-security', 'getting-started-guide']);
    }
    if (role === 'HOD') {
      return new Set(['my-account', 'password-security', 'dashboard', 'posture-maturity', 'risk-exposure', 'evidence-lifecycle', 'report-recommendation', 'follow-up', 'requests', 'overview', 'getting-started-guide']);
    }
    if (role === 'Administrator') {
      return new Set(['operational-dashboard', 'my-account', 'password-security', 'licensing-info', 'org-detail', 'org-scope', 'user-management', 'add-new-user', 'create-role', 'view-roles', 'search-roles', 'authentication-security', 'control-management', 'requests-assigned', 'alerts-notifications', 'integrations', 'getting-started-guide']);
    }
    if (role === 'Executive Management') {
      return new Set(['my-account', 'password-security', 'executive-dashboard', 'widgets', 'threat-exposure', 'getting-started-guide']);
    }
    if (role === 'Posture') {
      return new Set(['my-account', 'password-security', 'dashboard', 'posture-maturity', 'activity-logs', 'requests', 'getting-started-guide']);
    }
    return new Set<string>(['dashboard', 'my-account', 'risk-exposure', 'regulatory-risks', 'compliance-risks', 'cyber-risks', 'business-continuity', 'data-breach', 'supply-chain', 'individual-risks', 'iso-27001', 'sebi', 'nist', 'cis', 'posture-maturity', 'audit-plan', 'audit-schedule', 'compliance-calendar', 'participants', 'initiate-audit', 'evidence-lifecycle', 'review-revalidation', 'report-recommendation', 'follow-up', 'password-security', 'activity-logs', 'requests', 'getting-started-guide', 'whats-new', 'notifications']);
  }

  isAllowed(route: string): boolean {
    return this.allowedSet.has(route);
  }

  showSection(section: 'profile' | 'dashboard' | 'risk' | 'compliance' | 'posture' | 'audit' | 'settings' | 'getting-started' | 'overview' | 'organisational' | 'tasks' | 'dashboard-charts' | 'threat-exposure'): boolean {
    const role = this.roleService.getRole();
    if (role === 'External Auditor') {
      if (section === 'profile' || section === 'audit' || section === 'settings' || section === 'getting-started') return true;
      return false;
    }
    if (role === '3rd Party' || role === 'Participant / Auditee') {
      if (section === 'profile' || section === 'audit' || section === 'settings' || section === 'getting-started') return true;
      return false;
    }
    if (role === 'HOD') {
      if (section === 'profile' || section === 'dashboard' || section === 'audit' || section === 'settings' || section === 'getting-started' || section === 'overview') return true;
      return false;
    }
    if (role === 'Administrator') {
      if (section === 'profile' || section === 'dashboard' || section === 'organisational' || section === 'tasks' || section === 'getting-started') return true;
      return false;
    }
    if (role === 'Executive Management') {
      if (section === 'profile' || section === 'dashboard' || section === 'dashboard-charts' || section === 'threat-exposure' || section === 'getting-started') return true;
      return false;
    }
    if (role === 'Posture') {
      if (section === 'profile' || section === 'dashboard' || section === 'posture' || section === 'settings' || section === 'getting-started') return true;
      return false;
    }
    if (section === 'profile' || section === 'dashboard' || section === 'risk' || section === 'compliance' || section === 'posture' || section === 'audit' || section === 'settings' || section === 'getting-started') return true;
    return false;
  }

  private toTitleCase(value: string): string {
    return value
      .split('-')
      .filter(Boolean)
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
}
