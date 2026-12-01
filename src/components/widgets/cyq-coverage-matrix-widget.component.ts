import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, inject, Input, OnChanges, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { DomSanitizer, SafeHtml, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-cyq-coverage-matrix-widget',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="matrix-widget-wrapper">
      <div class="matrix-widget-header">
        <div class="mwh-left">
          <div class="mwh-tag">{{ customTag || 'ATT&CK & D3FEND Matrix' }}</div>
          <h2 class="mwh-title">{{ customTitle || 'CyQ Coverage & Score Matrix' }}</h2>
          <p class="mwh-sub" *ngIf="customSub">
            {{ customSub }}
          </p>
        </div>
        <div class="mwh-actions">
          <button type="button" class="mwh-btn" (click)="reloadFrame()" title="Reload Matrix">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M23 4v6h-6M1 20v-6h6"></path>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
            Reload Matrix
          </button>
          <a [href]="rawUrl" target="_blank" class="mwh-btn primary" title="Open full screen in new tab">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
            Full Window
          </a>
        </div>
      </div>

      <div class="matrix-frame-container">
        <iframe
          #matrixFrame
          class="matrix-iframe"
          [src]="safeUrl"
          [style.height]="iframeHeight"
          (load)="onIframeLoad()"
          title="CyQ Coverage & Score Matrix"
          sandbox="allow-scripts allow-same-origin allow-modals"
          scrolling="no"
        ></iframe>
      </div>
    </div>

    <!-- Fixed Centered Modal Overlay (Executive Dashboard Contribution UI Style) -->
    <div class="fixed-modal-overlay" *ngIf="activeModalHtmlSafe" (click)="onOverlayClick($event)">
      <div class="fixed-modal-dialog" [innerHTML]="activeModalHtmlSafe"></div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .matrix-widget-wrapper {
      background: #050505;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 24px;
      box-shadow: 0 16px 42px rgba(0, 0, 0, 0.4);
      overflow: visible;
      display: flex;
      flex-direction: column;
    }

    .matrix-widget-header {
      padding: 20px 24px 16px;
      background: linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0) 100%);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      flex-wrap: wrap;
    }

    .mwh-left {
      flex: 1;
      min-width: 280px;
    }

    .mwh-tag {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #38bdf8;
      margin-bottom: 4px;
    }

    .mwh-title {
      margin: 0;
      font-size: 20px;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.01em;
    }

    .mwh-sub {
      margin: 4px 0 0;
      font-size: 12.5px;
      color: #94a3b8;
      line-height: 1.45;
    }

    .mwh-actions {
      display: flex;
      gap: 10px;
      align-items: center;
    }

    .mwh-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      text-decoration: none;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #cbd5e1;
      transition: all 0.15s ease;
    }

    .mwh-btn:hover {
      background: rgba(255, 255, 255, 0.12);
      border-color: rgba(255, 255, 255, 0.25);
      color: #ffffff;
    }

    .mwh-btn.primary {
      background: rgba(0, 112, 185, 0.35);
      border-color: #38bdf8;
      color: #bae6fd;
    }

    .mwh-btn.primary:hover {
      background: rgba(0, 112, 185, 0.6);
      color: #ffffff;
    }

    .matrix-frame-container {
      width: 100%;
      min-height: 420px;
      background: #14171c;
      position: relative;
      overflow: visible;
      transition: min-height 0.2s ease;
    }

    .matrix-iframe {
      width: 100%;
      min-height: 420px;
      border: none;
      display: block;
      background: transparent;
      overflow: hidden;
      transition: height 0.2s ease;
    }

    /* Fixed Viewport Modal Styles (Matching Executive Dashboard Contribution Card UI) */
    .fixed-modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(4, 8, 16, 0.82);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 999999;
      padding: 16px;
      box-sizing: border-box;
      animation: fadeIn 0.15s ease-out;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.98); }
      to { opacity: 1; transform: scale(1); }
    }

    .fixed-modal-dialog {
      background: rgba(13, 17, 23, 0.98);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 20px;
      max-width: 680px;
      width: 100%;
      max-height: 85vh;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 0;
      position: relative;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85), inset 0 0 0 1px rgba(255, 255, 255, 0.04);
      color: #f1f5f9;
      box-sizing: border-box;
      scrollbar-width: thin;
      scrollbar-color: rgba(255, 255, 255, 0.2) transparent;
      font-family: inherit;
    }

    .fixed-modal-dialog::-webkit-scrollbar {
      width: 6px;
    }
    .fixed-modal-dialog::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.2);
      border-radius: 3px;
    }

    :host ::ng-deep .fixed-modal-dialog .m-card {
      padding: 22px 24px;
      position: relative;
    }

    :host ::ng-deep .fixed-modal-dialog .m-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      margin-bottom: 14px;
      padding-bottom: 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }

    :host ::ng-deep .fixed-modal-dialog .m-head-left h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
      color: #0070B9;
      letter-spacing: -0.01em;
      word-break: break-word;
    }

    :host ::ng-deep .fixed-modal-dialog .m-head-left span {
      display: block;
      margin-top: 4px;
      color: #dbe8f7;
      font-size: 12.5px;
      font-weight: 600;
    }

    :host ::ng-deep .fixed-modal-dialog .x {
      position: absolute;
      top: 18px;
      right: 18px;
      cursor: pointer;
      font-size: 22px;
      color: #94a3b8;
      line-height: 1;
      transition: all 0.15s;
      width: 28px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
    }

    :host ::ng-deep .fixed-modal-dialog .x:hover {
      color: #fff;
      background: rgba(255, 255, 255, 0.1);
    }

    :host ::ng-deep .fixed-modal-dialog .m-meta-strip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 10px;
      margin-bottom: 16px;
    }

    :host ::ng-deep .fixed-modal-dialog .m-meta-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
    }

    :host ::ng-deep .fixed-modal-dialog .m-meta-label {
      color: #8b949e;
      font-weight: 600;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    :host ::ng-deep .fixed-modal-dialog .m-meta-val {
      font-weight: 800;
      color: #ffffff;
      font-size: 13px;
    }

    :host ::ng-deep .fixed-modal-dialog .pipe-badge {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    :host ::ng-deep .fixed-modal-dialog .pipe-both { background: rgba(139, 92, 246, 0.2); color: #c4b5fd; border: 1px solid rgba(139, 92, 246, 0.4); }
    :host ::ng-deep .fixed-modal-dialog .pipe-siem { background: rgba(59, 130, 246, 0.2); color: #93c5fd; border: 1px solid rgba(59, 130, 246, 0.4); }
    :host ::ng-deep .fixed-modal-dialog .pipe-edr { background: rgba(16, 185, 129, 0.2); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.4); }
    :host ::ng-deep .fixed-modal-dialog .pipe-none { background: rgba(239, 68, 68, 0.2); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.4); }

    :host ::ng-deep .fixed-modal-dialog .m-chart-header-row {
      display: grid;
      grid-template-columns: 120px 1fr 140px;
      align-items: center;
      gap: 14px;
      margin-bottom: 8px;
      padding-bottom: 6px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    }

    :host ::ng-deep .fixed-modal-dialog .m-tech-col-header {
      font-size: 11.5px;
      font-weight: 800;
      text-transform: uppercase;
      color: #8b949e;
      letter-spacing: 0.04em;
    }

    :host ::ng-deep .fixed-modal-dialog .m-bars-header-grid {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    :host ::ng-deep .fixed-modal-dialog .m-header-title {
      font-size: 11.5px;
      font-weight: 800;
      color: #f0f6fc;
      letter-spacing: 0.02em;
      text-transform: uppercase;
    }

    :host ::ng-deep .fixed-modal-dialog .m-legend-mini {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 10.5px;
      color: #8b949e;
      font-weight: 600;
    }

    :host ::ng-deep .fixed-modal-dialog .m-mini-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      display: inline-block;
    }

    :host ::ng-deep .fixed-modal-dialog .m-mini-dot.green { background: #10b981; }
    :host ::ng-deep .fixed-modal-dialog .m-mini-dot.orange { background: #FA9200; }
    :host ::ng-deep .fixed-modal-dialog .m-mini-dot.red { background: #BA2525; }

    :host ::ng-deep .fixed-modal-dialog .m-tech-rows-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 48vh;
      overflow-y: auto;
      padding-right: 4px;
    }

    :host ::ng-deep .fixed-modal-dialog .m-tech-row {
      display: grid;
      grid-template-columns: 120px 1fr 140px;
      align-items: center;
      gap: 14px;
      padding: 6px 10px;
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.04);
      border-radius: 8px;
      transition: background 0.15s ease;
      box-sizing: border-box;
    }

    :host ::ng-deep .fixed-modal-dialog .m-tech-row:hover {
      background: rgba(255, 255, 255, 0.05);
      border-color: rgba(56, 189, 248, 0.2);
    }

    :host ::ng-deep .fixed-modal-dialog .m-tech-name-col {
      font-size: 12.5px;
      font-weight: 700;
      color: #f0f6fc;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    :host ::ng-deep .fixed-modal-dialog .m-track-area {
      width: 100%;
      position: relative;
      display: flex;
      align-items: center;
    }

    :host ::ng-deep .fixed-modal-dialog .m-score-bar {
      width: 100%;
      height: 20px;
      display: flex;
      border-radius: 6px;
      background: rgba(0, 0, 0, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.08);
      overflow: hidden;
      position: relative;
    }

    :host ::ng-deep .fixed-modal-dialog .m-score-seg {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: width 0.3s ease, filter 0.15s ease;
      border-right: 1px solid rgba(0, 0, 0, 0.2);
      position: relative;
      cursor: pointer;
    }

    :host ::ng-deep .fixed-modal-dialog .m-score-seg:last-child {
      border-right: none;
    }

    :host ::ng-deep .fixed-modal-dialog .m-score-seg:hover {
      filter: brightness(1.2);
      z-index: 10;
    }

    :host ::ng-deep .fixed-modal-dialog .m-score-green {
      background-color: #10b981 !important;
    }

    :host ::ng-deep .fixed-modal-dialog .m-score-orange {
      background-color: #FA9200 !important;
    }

    :host ::ng-deep .fixed-modal-dialog .m-score-red {
      background-color: #BA2525 !important;
    }

    :host ::ng-deep .fixed-modal-dialog .m-seg-text {
      font-size: 10px;
      font-weight: 900;
      color: #ffffff;
      padding: 0 3px;
      white-space: nowrap;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9);
      user-select: none;
    }

    :host ::ng-deep .fixed-modal-dialog .m-bar-track {
      width: 100%;
      height: 18px;
      background: rgba(255, 255, 255, 0.06);
      border-radius: 6px;
      overflow: hidden;
      position: relative;
      display: flex;
    }

    :host ::ng-deep .fixed-modal-dialog .m-bar-fill {
      height: 100%;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: width 0.3s ease;
    }

    :host ::ng-deep .fixed-modal-dialog .m-bar-inner-text {
      font-size: 10px;
      font-weight: 800;
      color: #ffffff;
      text-shadow: 0 1px 2px rgba(0,0,0,0.8);
    }

    :host ::ng-deep .fixed-modal-dialog .m-tech-meta-col {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
    }

    :host ::ng-deep .fixed-modal-dialog .m-ctrl-text {
      font-size: 11px;
      color: #cbd5e1;
      font-weight: 600;
      white-space: nowrap;
    }

    :host ::ng-deep .fixed-modal-dialog .m-score-badge {
      font-size: 11.5px;
      font-weight: 800;
      min-width: 38px;
      text-align: right;
    }
  `]
})
export class CyqCoverageMatrixWidgetComponent implements OnInit, OnChanges {
  @Input() defaultTab: string = 'ATT&CK';
  @Input() customTitle?: string;
  @Input() customSub?: string;
  @Input() customTag?: string;

  @ViewChild('matrixFrame') matrixFrame?: ElementRef<HTMLIFrameElement>;

  private readonly sanitizer = inject(DomSanitizer);

  protected iframeHeight: string = '580px';
  protected rawUrl: string = '/assets/dashboards/CyQ_Coverage_Matrix.html';
  protected safeUrl: SafeResourceUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.rawUrl);
  protected activeModalHtmlSafe: SafeHtml | null = null;

  ngOnInit(): void {
    this.updateUrl();
  }

  ngOnChanges(_changes: SimpleChanges): void {
    this.updateUrl();
  }

  @HostListener('window:message', ['$event'])
  protected onWindowMessage(event: MessageEvent): void {
    if (event.data && event.data.type === 'CYQ_MATRIX_HEIGHT' && event.data.height) {
      const h = Math.max(380, Number(event.data.height));
      this.iframeHeight = `${h}px`;
    } else if (event.data && event.data.type === 'CYQ_MATRIX_MODAL_OPEN' && event.data.html) {
      this.activeModalHtmlSafe = this.sanitizer.bypassSecurityTrustHtml(event.data.html);
    } else if (event.data && event.data.type === 'CYQ_MATRIX_MODAL_CLOSE') {
      this.closeModal();
    }
  }

  @HostListener('window:keydown.escape')
  protected onEscape(): void {
    this.closeModal();
  }

  protected closeModal(): void {
    this.activeModalHtmlSafe = null;
    try {
      this.matrixFrame?.nativeElement.contentWindow?.postMessage({ type: 'CYQ_MATRIX_MODAL_CLOSE_INTERNAL' }, '*');
    } catch(e){}
  }

  protected onOverlayClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.classList.contains('fixed-modal-overlay') || target.classList.contains('x') || target.closest('.x')) {
      this.closeModal();
    }
  }

  protected onIframeLoad(): void {
    try {
      const doc = this.matrixFrame?.nativeElement.contentDocument;
      if (doc) {
        const wrap = doc.querySelector('.wrap') as HTMLElement;
        const h = wrap ? (wrap.getBoundingClientRect().height + 20) : (doc.body.scrollHeight + 10);
        if (h > 300) {
          this.iframeHeight = `${Math.ceil(h)}px`;
        }
      }
    } catch (e) { }
  }

  private updateUrl(): void {
    const tab = (this.defaultTab || 'ATT&CK').trim();
    this.rawUrl = `/assets/dashboards/CyQ_Coverage_Matrix.html?tab=${encodeURIComponent(tab)}`;
    this.safeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.rawUrl);
    if (this.matrixFrame?.nativeElement) {
      this.matrixFrame.nativeElement.src = this.rawUrl;
    }
  }

  public reloadFrame(): void {
    if (this.matrixFrame?.nativeElement) {
      this.matrixFrame.nativeElement.src = this.rawUrl;
    }
  }
}
