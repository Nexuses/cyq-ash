import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, HostListener, Input, OnInit, OnDestroy, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { DomainHierarchyItem, TechHierarchyItem, WidgetScopeService } from '../../services/widget-scope.service';

@Component({
  selector: 'app-cyq-scope-dropdown',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="scope-dropdown-container" [class.is-open]="isOpen">
      <!-- Trigger Button -->
      <button
        type="button"
        class="scope-trigger-btn"
        (click)="toggleDropdown($event)"
        [title]="'Current scope: ' + displayLabel"
      >
        <span class="scope-prefix">SCOPE:</span>
        <span class="scope-text">{{ displayLabel }}</span>
        <span class="scope-count-badge" *ngIf="displayControlsCount > 0">
          {{ displayControlsCount }}
        </span>
        <svg class="scope-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>

      <!-- Staggered Dropdown Panel -->
      <div class="scope-panel" *ngIf="isOpen" (click)="$event.stopPropagation()">
        <!-- Search Bar -->
        <div class="scope-search-box">
          <svg class="search-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            class="scope-search-input"
            [(ngModel)]="searchQuery"
            placeholder="Search domain or technology..."
            (click)="$event.stopPropagation()"
            autoFocus
          />
          <button
            *ngIf="searchQuery"
            type="button"
            class="clear-search-btn"
            (click)="searchQuery = ''"
          >
            &times;
          </button>
        </div>

        <!-- Classifier Staggered Tree -->
        <div class="classifier-tree">
          <!-- All Domains Root Option -->
          <div
            *ngIf="showRootOption"
            class="classifier-node root-node"
            [class.active]="isRootSelected"
            (click)="selectScope('', '')"
          >
            <div class="node-content">
              <span class="node-indicator"></span>
              <span class="node-title">All Domains (All Technologies)</span>
            </div>
            <span class="node-badge" *ngIf="totalAllControls > 0">{{ totalAllControls }}</span>
          </div>

          <!-- Staggered Groups by Domain -->
          <div class="classifier-group" *ngFor="let dom of filteredHierarchy">
            <!-- Domain Header Option -->
            <div
              class="classifier-node domain-node"
              [class.active]="isDomainSelected(dom.domain)"
              (click)="selectScope(dom.domain, '')"
            >
              <div class="node-content">
                <span class="domain-folder-icon">
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
                  </svg>
                </span>
                <span class="node-title">All {{ dom.domain }}</span>
              </div>
              <span class="node-badge">{{ dom.total_controls }}</span>
            </div>

            <!-- Staggered Nested Tech Children -->
            <div class="classifier-children" *ngIf="dom.technologies?.length">
              <div
                class="classifier-node tech-node"
                *ngFor="let tech of dom.technologies"
                [class.active]="isTechSelected(dom.domain, tech.tech)"
                (click)="selectScope(dom.domain, tech.tech, tech.label)"
              >
                <div class="node-content">
                  <span class="tech-bullet"></span>
                  <span class="node-title tech-title">{{ tech.label }}</span>
                </div>
                <div class="tech-badge-wrap">
                  <span class="tech-code">{{ tech.tech }}</span>
                  <span class="node-badge tech-count">{{ tech.total_controls }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="classifier-empty" *ngIf="filteredHierarchy.length === 0 && !showRootOption">
            No matching domains or technologies found.
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: inline-block;
      font-family: "Manrope", monospace;
      position: relative;
    }

    .scope-dropdown-container {
      position: relative;
      display: inline-block;
    }

    /* Trigger Button - Resembling Control Management classifier trigger */
    .scope-trigger-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 36px;
      padding: 0 14px;
      border: 1px solid rgba(95, 186, 240, 0.32);
      border-radius: 10px;
      background: linear-gradient(180deg, rgba(7, 31, 48, 0.95), rgba(13, 47, 70, 0.92));
      color: #dbf1ff;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      letter-spacing: 0.04em;
      transition: all 0.2s ease;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    }

    .scope-trigger-btn:hover {
      border-color: rgba(95, 186, 240, 0.55);
      background: linear-gradient(180deg, rgba(10, 40, 60, 0.98), rgba(18, 63, 92, 0.95));
      box-shadow: 0 0 0 1px rgba(52, 151, 229, 0.25), 0 8px 20px rgba(4, 14, 24, 0.3);
      color: #ffffff;
    }

    .scope-dropdown-container.is-open .scope-trigger-btn {
      border-color: rgba(95, 186, 240, 0.7);
      background: linear-gradient(180deg, rgba(12, 47, 69, 0.98), rgba(18, 71, 101, 0.96));
      box-shadow: 0 0 0 2px rgba(88, 166, 255, 0.28), 0 12px 28px rgba(4, 14, 24, 0.4);
    }

    .scope-prefix {
      color: #58a6ff;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.08em;
    }

    .scope-text {
      color: #f0f6fc;
      font-size: 12px;
      font-weight: 700;
      max-width: 220px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .scope-count-badge {
      min-width: 18px;
      height: 18px;
      padding: 0 6px;
      border-radius: 999px;
      background: rgba(74, 171, 229, 0.25);
      border: 1px solid rgba(88, 166, 255, 0.3);
      color: #58a6ff;
      font-size: 10px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .scope-chevron {
      color: #8b949e;
      transition: transform 0.2s ease, color 0.2s ease;
    }

    .scope-dropdown-container.is-open .scope-chevron {
      transform: rotate(180deg);
      color: #58a6ff;
    }

    /* Staggered Dropdown Panel */
    .scope-panel {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      z-index: 1000;
      width: 340px;
      max-width: min(92vw, 400px);
      padding: 12px;
      border: 1px solid rgba(88, 166, 255, 0.25);
      border-radius: 14px;
      background: rgba(7, 18, 30, 0.98);
      box-shadow: 0 20px 48px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.04);
      backdrop-filter: blur(16px);
      animation: fadeIn 0.18s ease-out;
    }

    @keyframes fadeIn {
      from {
        opacity: 0;
        transform: translateY(-6px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    /* Search Box */
    .scope-search-box {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0 10px;
      min-height: 36px;
      border: 1px solid rgba(95, 216, 255, 0.2);
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.05);
      margin-bottom: 10px;
    }

    .search-icon {
      color: #58a6ff;
      flex-shrink: 0;
    }

    .scope-search-input {
      width: 100%;
      border: none;
      outline: none;
      background: transparent;
      color: #f5f7fb;
      font-size: 12px;
      font-family: inherit;
    }

    .scope-search-input::placeholder {
      color: rgba(255, 255, 255, 0.45);
    }

    .clear-search-btn {
      background: transparent;
      border: none;
      color: #8b949e;
      font-size: 16px;
      cursor: pointer;
      padding: 0 4px;
      line-height: 1;
    }

    .clear-search-btn:hover {
      color: #ffffff;
    }

    /* Classifier Tree Hierarchy */
    .classifier-tree {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 320px;
      overflow-y: auto;
      padding-right: 4px;
    }

    .classifier-tree::-webkit-scrollbar {
      width: 6px;
    }

    .classifier-tree::-webkit-scrollbar-thumb {
      background: rgba(88, 166, 255, 0.2);
      border-radius: 999px;
    }

    /* Tree Group and Staggered Children */
    .classifier-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 6px;
      border: 1px solid rgba(95, 216, 255, 0.12);
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.02);
    }

    .classifier-children {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding-left: 14px;
      border-left: 1px solid rgba(95, 216, 255, 0.22);
      margin-left: 10px;
    }

    /* Nodes */
    .classifier-node {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 7px 10px;
      border-radius: 6px;
      cursor: pointer;
      color: rgba(255, 255, 255, 0.85);
      transition: all 0.15s ease;
      user-select: none;
    }

    .classifier-node:hover {
      background: rgba(88, 166, 255, 0.12);
      color: #ffffff;
      transform: translateX(2px);
    }

    .classifier-node.active {
      background: rgba(0, 112, 185, 0.25);
      border: 1px solid rgba(88, 166, 255, 0.45);
      color: #ffffff;
      font-weight: 700;
    }

    .root-node {
      border: 1px solid rgba(88, 166, 255, 0.18);
      background: rgba(255, 255, 255, 0.03);
      font-weight: 700;
    }

    .domain-node {
      font-weight: 700;
    }

    .tech-node {
      font-weight: 500;
      font-size: 11.5px;
    }

    .node-content {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      overflow: hidden;
    }

    .node-indicator {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #58a6ff;
      flex-shrink: 0;
    }

    .domain-folder-icon {
      color: #58a6ff;
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
    }

    .tech-bullet {
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.4);
      flex-shrink: 0;
    }

    .node-title {
      font-size: 12px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .tech-title {
      font-size: 11.5px;
      color: #e6edf3;
    }

    .node-badge {
      font-size: 10px;
      font-weight: 700;
      color: #8b949e;
      background: rgba(255, 255, 255, 0.06);
      padding: 2px 6px;
      border-radius: 4px;
      flex-shrink: 0;
    }

    .classifier-node.active .node-badge {
      background: rgba(88, 166, 255, 0.25);
      color: #ffffff;
    }

    .tech-badge-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .tech-code {
      font-size: 9px;
      font-weight: 800;
      color: #8b949e;
      background: rgba(0, 0, 0, 0.4);
      padding: 1px 4px;
      border-radius: 3px;
    }

    .classifier-empty {
      padding: 16px;
      text-align: center;
      color: #8b949e;
      font-size: 12px;
    }
  `]
})
export class CyqScopeDropdownComponent implements OnInit, OnDestroy {
  private widgetScopeService = inject(WidgetScopeService);
  private elementRef = inject(ElementRef);
  private sub?: Subscription;

  @Input() domain = '';
  @Input() tech = '';
  @Input() allowAllDomains = true;
  @Output() scopeChanged = new EventEmitter<{ domain: string; tech: string; label: string }>();

  protected isOpen = false;
  protected searchQuery = '';
  protected hierarchy: DomainHierarchyItem[] = [];

  ngOnInit(): void {
    this.sub = this.widgetScopeService.hierarchy$.subscribe(list => {
      this.hierarchy = list;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isOpen = false;
    }
  }

  protected toggleDropdown(event: Event): void {
    event.stopPropagation();
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.searchQuery = '';
    }
  }

  protected selectScope(dom: string, tech: string, techLabel?: string): void {
    this.domain = dom;
    this.tech = tech;
    this.isOpen = false;

    let label = 'All Domains (All Technologies)';
    if (dom && !tech) {
      label = `All ${dom}`;
    } else if (dom && tech) {
      label = techLabel || tech;
    }

    this.scopeChanged.emit({
      domain: dom,
      tech: tech,
      label: label
    });
  }

  protected get isRootSelected(): boolean {
    return !this.domain && !this.tech;
  }

  protected isDomainSelected(dom: string): boolean {
    return this.domain === dom && !this.tech;
  }

  protected isTechSelected(dom: string, tech: string): boolean {
    return this.domain === dom && this.tech === tech;
  }

  protected get displayLabel(): string {
    if (!this.domain && !this.tech) {
      return 'All Domains';
    }
    if (this.domain && !this.tech) {
      return this.domain;
    }
    const domObj = this.hierarchy.find(d => d.domain === this.domain);
    const techObj = domObj?.technologies.find(t => t.tech === this.tech);
    return techObj?.label || this.tech;
  }

  protected get displayControlsCount(): number {
    if (!this.domain && !this.tech) {
      return this.totalAllControls;
    }
    const domObj = this.hierarchy.find(d => d.domain === this.domain);
    if (!domObj) return 0;
    if (!this.tech) {
      return domObj.total_controls;
    }
    const techObj = domObj.technologies.find(t => t.tech === this.tech);
    return techObj?.total_controls || 0;
  }

  protected get totalAllControls(): number {
    return this.hierarchy.reduce((sum, d) => sum + (d.total_controls || 0), 0);
  }

  protected get showRootOption(): boolean {
    if (!this.allowAllDomains) return false;
    if (!this.searchQuery) return true;
    const q = this.searchQuery.toLowerCase();
    return 'all domains'.includes(q) || 'all technologies'.includes(q);
  }

  protected get filteredHierarchy(): DomainHierarchyItem[] {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) {
      return this.hierarchy;
    }

    return this.hierarchy
      .map(dom => {
        const domainMatches = dom.domain.toLowerCase().includes(q);
        const matchedTechs = dom.technologies.filter(t =>
          t.label.toLowerCase().includes(q) || t.tech.toLowerCase().includes(q)
        );

        if (domainMatches) {
          return dom;
        }

        if (matchedTechs.length > 0) {
          return {
            ...dom,
            technologies: matchedTechs
          };
        }

        return null;
      })
      .filter((d): d is DomainHierarchyItem => d !== null);
  }
}
