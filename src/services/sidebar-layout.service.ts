import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SidebarLayoutService {
  private readonly storageWidthKey = 'cyq.sidebar.width';
  private readonly storageCollapsedKey = 'cyq.sidebar.collapsed';
  private readonly defaultWidthRatio = 0.2;
  private readonly minVisibleRatio = 0.1;
  private readonly maxVisibleRatio = 0.2;

  widthPx = 0;
  collapsed = false;
  private lastExpandedWidthPx = 0;

  initialize(): void {
    const defaultWidthPx = this.getDefaultWidthPx();
    const storedWidthRaw = localStorage.getItem(this.storageWidthKey);
    const storedWidth = storedWidthRaw ? Number(storedWidthRaw) : defaultWidthPx;
    const storedCollapsed = localStorage.getItem(this.storageCollapsedKey) === 'true';
    this.collapsed = storedCollapsed;
    this.widthPx = Number.isFinite(storedWidth) && storedWidth > 0 ? storedWidth : defaultWidthPx;
    this.lastExpandedWidthPx = this.widthPx;
    this.applyViewportConstraints();
    this.applyToDocument();
  }

  syncViewport(): void {
    this.applyViewportConstraints();
    this.applyToDocument();
  }

  toggleCollapsed(): void {
    if (this.collapsed) {
      this.openSidebar();
      return;
    }
    this.collapseSidebar();
  }

  openSidebar(): void {
    this.collapsed = false;
    this.widthPx = this.clampWidth(this.lastExpandedWidthPx || this.getDefaultWidthPx());
    this.persist();
    this.applyToDocument();
  }

  collapseSidebar(): void {
    this.lastExpandedWidthPx = this.widthPx;
    this.collapsed = true;
    this.persist();
    this.applyToDocument();
  }

  setWidthFromPointer(clientX: number): void {
    const viewportWidth = Math.max(window.innerWidth || document.documentElement.clientWidth || 0, 320);
    const minWidth = Math.max(1, Math.floor(viewportWidth * this.minVisibleRatio));
    const maxWidth = Math.max(minWidth, Math.floor(viewportWidth * this.maxVisibleRatio));
    if (clientX < minWidth) {
      this.collapseSidebar();
      return;
    }
    const nextWidth = Math.max(minWidth, Math.min(maxWidth, Math.round(clientX)));

    this.widthPx = nextWidth;
    this.lastExpandedWidthPx = nextWidth;
    this.collapsed = false;
    this.persist();
    this.applyToDocument();
  }

  private applyViewportConstraints(): void {
    const viewportWidth = Math.max(window.innerWidth || document.documentElement.clientWidth || 0, 320);
    const minWidth = Math.max(1, Math.floor(viewportWidth * this.minVisibleRatio));
    const maxWidth = Math.max(minWidth, Math.floor(viewportWidth * this.maxVisibleRatio));

    if (this.collapsed) {
      this.widthPx = this.clampWidth(this.lastExpandedWidthPx || this.getDefaultWidthPx(), minWidth, maxWidth);
      return;
    }

    if (this.widthPx < minWidth) {
      this.collapseSidebar();
      return;
    }

    this.widthPx = this.clampWidth(this.widthPx, minWidth, maxWidth);
    this.lastExpandedWidthPx = this.widthPx;
    this.persist();
  }

  private clampWidth(widthPx: number, minWidth?: number, maxWidth?: number): number {
    const viewportWidth = Math.max(window.innerWidth || document.documentElement.clientWidth || 0, 320);
    const min = minWidth ?? Math.max(1, Math.floor(viewportWidth * this.minVisibleRatio));
    const max = maxWidth ?? Math.max(min, Math.floor(viewportWidth * this.maxVisibleRatio));
    return Math.max(min, Math.min(max, Math.round(widthPx)));
  }

  private getDefaultWidthPx(): number {
    const viewportWidth = Math.max(window.innerWidth || document.documentElement.clientWidth || 0, 320);
    return this.clampWidth(viewportWidth * this.defaultWidthRatio);
  }

  private applyToDocument(): void {
    const root = document.documentElement;
    if (this.collapsed) {
      root.setAttribute('data-menu-size', 'hidden');
      root.style.setProperty('--bs-main-nav-width', '0px');
      root.style.setProperty('--bs-main-nav-item-font-size', '0px');
      root.style.setProperty('--bs-main-nav-item-padding-x', '0px');
      root.style.setProperty('--bs-main-nav-item-padding-y', '0px');
      root.style.setProperty('--bs-main-nav-item-icon-size', '0px');
      root.style.setProperty('--bs-logo-lg-height', '0px');
      return;
    }

    const viewportWidth = Math.max(window.innerWidth || document.documentElement.clientWidth || 0, 320);
    const defaultWidthPx = this.getDefaultWidthPx();
    const scale = Math.min(1.45, Math.max(0.9, this.widthPx / defaultWidthPx));
    const fontSize = Math.round(13 + (scale - 0.9) * 4);
    const padX = Math.round(14 + (scale - 0.9) * 12);
    const padY = Math.round(8 + (scale - 0.9) * 4);
    const iconSize = Math.round(16 + (scale - 0.9) * 4);
    const logoHeight = Math.round(Math.min(84, Math.max(48, this.widthPx * 0.22)));
    const labelSize = Math.round(14 + (scale - 0.9) * 4);
    const submenuSize = Math.round(11 + (scale - 0.9) * 3);

    root.removeAttribute('data-menu-size');
    root.style.setProperty('--bs-main-nav-width', `${this.widthPx}px`);
    root.style.setProperty('--bs-main-nav-width-sm', `${Math.max(72, Math.round(viewportWidth * 0.08))}px`);
    root.style.setProperty('--bs-main-nav-item-font-size', `${fontSize}px`);
    root.style.setProperty('--bs-main-nav-item-padding-x', `${padX}px`);
    root.style.setProperty('--bs-main-nav-item-padding-y', `${padY}px`);
    root.style.setProperty('--bs-main-nav-item-icon-size', `${iconSize}px`);
    root.style.setProperty('--bs-logo-lg-height', `${logoHeight}px`);
    root.style.setProperty('--bs-sidebar-label-size', `${labelSize}px`);
    root.style.setProperty('--bs-sidebar-submenu-size', `${submenuSize}px`);
  }

  private persist(): void {
    localStorage.setItem(this.storageWidthKey, String(this.widthPx));
    localStorage.setItem(this.storageCollapsedKey, String(this.collapsed));
  }
}
