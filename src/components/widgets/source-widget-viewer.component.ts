import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { WidgetDefinition } from "./widget-definition";

@Component({
  selector: "app-source-widget-viewer",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="viewer-shell"
      [class.viewer-shell-compact]="isImpactLikelihoodWidget"
      [class.viewer-shell-modal-open]="modalOpen"
    >
      <div class="viewer-meta" *ngIf="widget && !isImpactLikelihoodWidget && !isPlanningCardWidget">
        <div class="viewer-type">{{ widget.type }}</div>
        <div class="viewer-summary">{{ widget.summary }}</div>
      </div>

      <div class="viewer-frame-wrap" [class.viewer-frame-wrap-compact]="isImpactLikelihoodWidget">
        <iframe
          #frame
          class="viewer-frame"
          [class.viewer-frame-compact]="isImpactLikelihoodWidget"
          [class.viewer-frame-loading]="isPlanningCardWidget && loading"
          [class.viewer-frame-modal-open]="modalOpen"
          title="Source widget preview"
          sandbox="allow-scripts allow-same-origin"
        ></iframe>
      </div>

      <div class="viewer-skeleton" *ngIf="isPlanningCardWidget && loading" aria-hidden="true">
        <div class="skeleton-title"></div>
        <div class="skeleton-grid">
          <div class="skeleton-card">
            <span></span><span></span><span></span><span></span>
          </div>
          <div class="skeleton-card">
            <span></span><span></span><span></span><span></span>
          </div>
        </div>
      </div>

      <div class="viewer-state" *ngIf="loading && !isPlanningCardWidget">Loading original widget...</div>
      <div class="viewer-state viewer-error" *ngIf="error">{{ error }}</div>
    </div>

    <div class="planning-modal-backdrop" *ngIf="planningModalOpen" (click)="closePlanningModal()">
      <div class="planning-modal-window" (click)="$event.stopPropagation()">
        <div class="planning-modal-header">
          <div class="planning-modal-title" [innerHTML]="planningModalTitle"></div>
          <button type="button" class="planning-modal-close" (click)="closePlanningModal()">x</button>
        </div>
        <div class="planning-modal-body" [innerHTML]="planningModalBody"></div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .viewer-shell {
        position: relative;
        border: 1px solid rgba(255,255,255,.08);
        border-radius: 18px;
        background: #050505;
        overflow: hidden;
        box-shadow: inset 0 0 0 1px rgba(255,255,255,.04), 0 12px 28px rgba(0, 0, 0, 0.24);
      }

      .viewer-meta {
        padding: 14px 18px 10px;
        border-bottom: 1px solid rgba(255,255,255,.08);
        background: transparent;
      }

      .viewer-type {
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #0070B9;
      }

      .viewer-summary {
        margin-top: 6px;
        font-size: 13px;
        color: #dbe8f7;
        line-height: 1.45;
      }

      .viewer-frame-wrap {
        background: #050505;
      }

      .viewer-frame {
        width: 100%;
        min-height: 440px;
        border: 0;
        display: block;
        background: transparent;
      }

      .viewer-frame-loading {
        visibility: hidden;
        height: 0 !important;
        min-height: 0 !important;
      }

      .viewer-skeleton {
        padding: 18px;
        background: #050505;
      }

      .skeleton-title,
      .skeleton-card span {
        display: block;
        border-radius: 10px;
        background: linear-gradient(90deg, rgba(3,36,58,.72), rgba(7,48,74,.92), rgba(3,36,58,.72));
        background-size: 220% 100%;
        animation: skeletonSweep 1.15s ease-in-out infinite;
      }

      .skeleton-title {
        width: 280px;
        max-width: 70%;
        height: 34px;
        margin-bottom: 16px;
      }

      .skeleton-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }

      .skeleton-card {
        min-height: 220px;
        padding: 18px;
        border-radius: 24px;
        border: 1px solid rgba(255,255,255,.08);
        background: rgba(3, 36, 58, .32);
      }

      .skeleton-card span {
        height: 18px;
        margin-bottom: 14px;
      }

      .skeleton-card span:nth-child(1) {
        width: 62%;
        height: 42px;
      }

      .skeleton-card span:nth-child(2) {
        width: 42%;
      }

      .skeleton-card span:nth-child(3) {
        width: 78%;
      }

      .skeleton-card span:nth-child(4) {
        width: 55%;
      }

      @keyframes skeletonSweep {
        0% { background-position: 120% 0; }
        100% { background-position: -120% 0; }
      }

      .viewer-state {
        padding: 12px 18px 16px;
        font-size: 12px;
        color: #dbe8f7;
      }

      .viewer-shell-compact {
        border: 0;
        border-radius: 0;
        box-shadow: none;
        background: transparent;
      }

      .viewer-shell-modal-open {
        overflow: visible;
      }

      .viewer-frame-wrap-compact {
        max-width: 920px;
        margin: 0 auto;
        padding: 8px 0 0;
        background: transparent;
      }

      .viewer-frame-compact {
        min-height: 620px;
      }

      .viewer-frame-modal-open {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh !important;
        z-index: 1000;
        background: transparent;
      }

      .viewer-error {
        color: #b14036;
      }

      .planning-modal-backdrop {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        z-index: 2147483647 !important;
        background: rgba(0,0,0,0.85) !important;
        backdrop-filter: blur(10px) !important;
        -webkit-backdrop-filter: blur(10px) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 20px !important;
        box-sizing: border-box !important;
      }

      .planning-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(10, 16, 28, 0.65);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 99999;
        padding: 20px;
        animation: fadeIn 0.15s ease-out;
      }

      .planning-modal-window {
        width: 480px;
        max-width: 95vw;
        max-height: 88vh;
        border-radius: 16px;
        background: #050607;
        border: 1px solid rgba(255, 255, 255, 0.1);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.7), 0 0 24px rgba(0, 0, 0, 0.5);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        animation: popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      }

      .planning-modal-header {
        position: sticky;
        top: 0;
        background: #050607;
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 14px 18px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        font-size: 15px;
        font-weight: 800;
        color: #9cd7ff;
        z-index: 1;
      }

      .planning-modal-title {
        color: #9cd7ff;
        font-size: 14.5px;
        font-weight: 800;
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        line-height: 1.35;
      }

      .planning-modal-title svg {
        vertical-align: middle;
      }

      .planning-modal-close {
        cursor: pointer;
        font-size: 22px;
        color: #9aa3b0;
        line-height: 1;
        background: transparent;
        border: none;
        padding: 0;
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.15s ease;
      }

      .planning-modal-close:hover {
        color: #ffffff;
      }

      .planning-modal-body {
        padding: 14px 18px;
        overflow-y: auto;
        color: #ffffff;
        font-size: 12px;
      }

      .planning-modal-body .qb {
        margin-bottom: 12px;
      }

      .planning-modal-body .qb:last-child {
        margin-bottom: 0;
      }

      .planning-modal-body .qbh {
        font-size: 10px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: .04em;
        color: #8a94a3;
        margin-bottom: 7px;
      }

      .planning-modal-body .qct {
        font-size: 11px;
        color: #d6dee8;
        line-height: 1.45;
      }

      .planning-modal-body .qgap2 {
        display: flex;
        gap: 9px;
        align-items: flex-start;
        margin-bottom: 8px;
        padding: 0;
        border-bottom: none;
      }

      .planning-modal-body .qeng {
        flex: 0 0 auto;
        width: 26px;
        height: 26px;
        border-radius: 7px;
        background: #0f1114;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-top: 1px;
        border: 1px solid rgba(255, 255, 255, .08);
      }

      .planning-modal-body .qeng svg {
        width: 14px;
        height: 14px;
      }

      .planning-modal-body .qgapt {
        font-size: 11px;
        color: #d6dee8;
        line-height: 1.4;
      }

      .planning-modal-body .qgapt b {
        color: #ffffff;
        font-weight: 700;
      }

      .planning-modal-body .cutchip {
        font-size: 8.5px;
        font-weight: 800;
        color: #9cd7ff;
        background: rgba(31, 78, 120, .18);
        border-radius: 4px;
        padding: 1px 5px;
        margin-left: 4px;
        display: inline-block;
      }

      .planning-modal-body .agechip {
        font-size: 8px;
        font-weight: 800;
        border-radius: 4px;
        padding: 1px 5px;
        margin-left: 4px;
        display: inline-block;
      }

      .planning-modal-body .agechip.Chronic {
        color: #ff9a9a;
        background: rgba(192, 57, 43, .18);
      }

      .planning-modal-body .agechip.Recurring {
        color: #f5c08f;
        background: rgba(154, 90, 42, .18);
      }

      .planning-modal-body .agechip.Fresh {
        color: #f2df95;
        background: rgba(138, 109, 18, .18);
      }

      .planning-modal-body .bdec2 {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        margin-top: 6px;
      }

      .planning-modal-body .bdchip {
        font-size: 11px;
        font-weight: 700;
        color: #d6dee8;
        background: #0f1114;
        border: 1px solid rgba(255, 255, 255, .08);
        border-radius: 7px;
        padding: 4px 10px;
      }

      .planning-modal-body .bdchip b {
        color: #ff9a9a;
      }

      .planning-modal-title .shband {
        font-size: 11px;
        font-weight: 800;
        margin-left: 6px;
        padding: 3px 10px;
        border-radius: 20px;
      }

      .planning-modal-title .qhdico {
        display: inline-flex;
        vertical-align: -3px;
        margin-right: 7px;
      }

      @keyframes popIn {
        from {
          opacity: 0;
          transform: scale(0.96);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }

      @keyframes fadeIn {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }

      @media (max-width: 760px) {
        .skeleton-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class SourceWidgetViewerComponent
  implements AfterViewInit, OnChanges, OnDestroy
{
  @Input({ required: true }) widget!: WidgetDefinition;

  @ViewChild("frame", { static: true })
  private readonly frameRef!: ElementRef<HTMLIFrameElement>;

  protected loading = true;
  protected error = "";
  protected modalOpen = false;
  protected planningModalOpen = false;
  protected planningModalTitle = "";
  protected planningModalBody = "";

  protected closePlanningModal(): void {
    this.planningModalOpen = false;
    this.modalOpen = false;
    this.syncParentScrollLock();
  }

  protected get isImpactLikelihoodWidget(): boolean {
    return this.widget?.id === "open-risk-impact-likelihood";
  }

  protected get isPlanningCardWidget(): boolean {
    return (
      this.widget?.id === "what-we-can-do-now" ||
      this.widget?.id === "what-needs-budget"
    );
  }

  private resizeHandle: ReturnType<typeof setInterval> | null = null;
  private lastLoadedId = "";
  private viewReady = false;
  private readonly messageHandler = (event: MessageEvent) => {
    const data = event.data;
    if (!data || data.widgetId !== this.widget?.id) {
      return;
    }

    if (data.type === "cyq-widget-modal") {
      this.modalOpen = !!data.open;
      this.syncParentScrollLock();
    } else if (data.type === "cyq-planning-modal") {
      this.planningModalOpen = !!data.open;
      this.planningModalTitle = data.title || "";
      this.planningModalBody = data.html || "";
      this.modalOpen = !!data.open;
      this.syncParentScrollLock();
    }
  };

  ngAfterViewInit(): void {
    this.viewReady = true;
    window.addEventListener("message", this.messageHandler);
    this.loadWidget();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["widget"] && this.viewReady) {
      this.lastLoadedId = "";
      this.loadWidget();
    }
  }

  ngOnDestroy(): void {
    this.stopResizeLoop();
    window.removeEventListener("message", this.messageHandler);
    this.modalOpen = false;
    this.syncParentScrollLock();
  }

  private async loadWidget(): Promise<void> {
    if (!this.widget || this.lastLoadedId === this.widget.id) {
      this.syncFrameHeight();
      return;
    }

    this.loading = true;
    this.error = "";
    this.modalOpen = false;
    this.syncParentScrollLock();
    this.lastLoadedId = this.widget.id;

    try {
      const response = await fetch(`/assets/dashboards/${this.widget.sourceFile}`);
      if (!response.ok) {
        throw new Error(`Could not load ${this.widget.sourceFile}.`);
      }

      const html = await response.text();
      const frame = this.frameRef.nativeElement;
      frame.srcdoc = this.buildIsolatedHtml(html, this.widget);
      frame.onload = () => {
        window.setTimeout(() => this.syncFrameHeight(), 120);
        if (!this.isPlanningCardWidget) {
          window.setTimeout(() => this.syncFrameHeight(), 500);
          window.setTimeout(() => this.syncFrameHeight(), 1000);
        }
        if (this.isImpactLikelihoodWidget) {
          window.setTimeout(() => this.stopResizeLoop(), 1200);
        }
      };

      if (!this.isImpactLikelihoodWidget && !this.isPlanningCardWidget) {
        this.startResizeLoop();
      }
    } catch (error) {
      this.error =
        error instanceof Error
          ? error.message
          : "Unable to load the selected widget.";
      this.loading = false;
    }
  }

  private startResizeLoop(): void {
    this.stopResizeLoop();
    this.resizeHandle = setInterval(() => this.syncFrameHeight(), 800) as any;
  }

  private stopResizeLoop(): void {
    if (this.resizeHandle) {
      clearInterval(this.resizeHandle);
      this.resizeHandle = null;
    }
  }

  private syncParentScrollLock(): void {
    document.body.style.overflow = this.modalOpen ? "hidden" : "";
    document.documentElement.style.overflow = this.modalOpen ? "hidden" : "";
  }

  private syncFrameHeight(): void {
    const frame = this.frameRef.nativeElement;

    try {
      const doc = frame.contentDocument;
      if (!doc?.body) {
        return;
      }

      const height = Math.max(
        doc.body.scrollHeight,
        doc.documentElement?.scrollHeight ?? 0,
      );

      if (height > 0) {
        frame.style.height = `${height + 4}px`;
        this.loading = false;
      }
    } catch {
      // Ignore transient iframe access issues during reload.
    }
  }

  private buildIsolatedHtml(
    html: string,
    widget: WidgetDefinition,
  ): string {
    const selectors = JSON.stringify(widget.selectors);
    const forceVisibleSelectors = JSON.stringify(
      widget.forceVisibleSelectors ?? [],
    );
    const widgetId = JSON.stringify(widget.id);

    const isolationScript = `
<script>
(function () {
  var selectors = ${selectors};
  var forceVisibleSelectors = ${forceVisibleSelectors};
  var widgetId = ${widgetId};
  var modalObserver = null;
  var modalResizeHandler = null;

  function notifyModalState(open) {
    try {
      window.parent.postMessage({ type: "cyq-widget-modal", widgetId: widgetId, open: !!open }, "*");
    } catch (_) {}
  }

  function getSidebarWidth() {
    try {
      var parentDocument = window.parent && window.parent.document;
      if (!parentDocument) return 0;
      var sidebar = parentDocument.querySelector(".sidebar");
      if (!(sidebar instanceof HTMLElement)) return 0;
      var sidebarRect = sidebar.getBoundingClientRect();
      var sidebarStyle = window.parent.getComputedStyle(sidebar);
      var hiddenByTransform =
        sidebarStyle.transform && sidebarStyle.transform !== "none" && sidebarRect.right <= 0;
      if (
        sidebarStyle.display === "none" ||
        sidebarStyle.visibility === "hidden" ||
        sidebarRect.width <= 0 ||
        hiddenByTransform
      ) {
        return 0;
      }
      return Math.max(0, Math.round(sidebarRect.width));
    } catch (_) {
      return 0;
    }
  }

  function syncImpactModalLayout(modal) {
    if (!(modal instanceof HTMLElement)) return;
    var sidebarWidth = getSidebarWidth();
    var layout = document.getElementById("impact-layout");
    var sheet = modal.querySelector(".sheet");
    var matrix = document.getElementById("matrix");
    var availableWidth = Math.max(window.innerWidth - sidebarWidth, 0);
    var gap = 24;
    var innerWidth = Math.max(720, availableWidth - 48);
    var diagramWidth = Math.max(340, Math.floor((innerWidth - gap) / 2));
    var panelWidth = Math.max(340, innerWidth - gap - diagramWidth);

    if (layout instanceof HTMLElement) {
      layout.style.display = "grid";
      layout.style.gridTemplateColumns = diagramWidth + "px " + panelWidth + "px";
      layout.style.columnGap = gap + "px";
      layout.style.alignItems = "start";
      layout.style.maxWidth = innerWidth + "px";
    }

    if (matrix instanceof HTMLElement) {
      matrix.style.maxWidth = diagramWidth + "px";
      matrix.style.width = "100%";
      matrix.style.gridColumn = "1";
      matrix.style.gridRow = "1";
    }

    modal.style.position = "relative";
    modal.style.left = "0";
    modal.style.right = "auto";
    modal.style.top = "0";
    modal.style.bottom = "auto";
    modal.style.width = panelWidth + "px";
    modal.style.padding = "0";
    modal.style.background = "transparent";
    modal.style.zIndex = "4";
    modal.style.gridColumn = "2";
    modal.style.gridRow = "1";
    modal.style.alignSelf = "start";

    if (!(sheet instanceof HTMLElement)) return;

    sheet.style.position = "relative";
    sheet.style.margin = "0";
    sheet.style.left = "0";
    sheet.style.top = "0";
    sheet.style.width = "100%";
    sheet.style.maxWidth = "100%";
    sheet.style.maxHeight = "none";
    sheet.style.overflow = "hidden";
  }

  function watchImpactModal() {
    if (widgetId !== "open-risk-impact-likelihood") return;
    var modal = document.getElementById("sheetbg");
    var riskm = document.getElementById("riskm");
    var matrix = document.getElementById("matrix");
    if (!modal) return;
    modal.classList.add("open");
    if (riskm instanceof HTMLElement && matrix instanceof HTMLElement) {
      var parent = riskm.parentElement;
      var layout = document.getElementById("impact-layout");
      if (!(layout instanceof HTMLElement) && parent instanceof HTMLElement) {
        layout = document.createElement("div");
        layout.id = "impact-layout";
        parent.insertBefore(layout, riskm);
      }
      if (layout instanceof HTMLElement) {
        if (matrix.parentElement !== layout) {
          layout.appendChild(matrix);
        }
        if (modal.parentElement !== layout) {
          layout.appendChild(modal);
        }
      }
      riskm.remove();
    }

    var sheetTitle = document.getElementById("sheettitle");
    var sheetBody = document.getElementById("sheetbody");

    if (sheetTitle) {
      sheetTitle.innerHTML = '<span class="qhdico"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ff7b72" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 16H3z"/><path d="M12 9v5"/><circle cx="12" cy="17.4" r=".4"/></svg></span> High risk <span class="shband">Medium × High</span>';
    }

    if (sheetBody) {
      sheetBody.innerHTML = 
        '<div class="qb qb1"><div class="cellpos"><div class="cellrb">High</div><div class="cellil">Medium impact × High likelihood</div></div><div class="qgap"><div class="qgt"><b>54</b> open gaps</div><div class="qgt2">1062 risk-weight sits in this zone</div></div></div>' +
        '<div class="qb q2"><div class="qcol crisk"><div class="qch"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="#ff7b72" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2l6 11H2z"/><path d="M8 7v3"/><circle cx="8" cy="11.6" r=".3"/></svg> WHAT THIS MEANS</div><div class="qct">Likely to be hit, but the damage is contained — close opportunistically.</div></div></div>' +
        '<div class="qb"><div class="qbh">HOW LONG IT HAS BEEN OPEN</div><div class="perschips"><span class="pchip pc-chr">Chronic <b>13</b></span><span class="pchip pc-rec">Recurring <b>19</b></span><span class="pchip pc-fr">Fresh <b>22</b></span></div></div>' +
        '<div class="qb"><div class="qbh">OPEN GAPS — RISK CUT IF CLOSED</div>' +
        '<div class="qgap2"><span class="qeng"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;position:relative;z-index:10;"><rect x="3" y="4" width="18" height="16" rx="3.5"/><line x1="3" y1="11.5" x2="21" y2="11.5"/><line x1="9" y1="4" x2="9" y2="11.5"/><line x1="15" y1="11.5" x2="15" y2="20"/></svg></span><div class="qgapt"><b>Architecture</b> <span class="cutchip">cuts 1% risk</span> <span class="agechip Recurring">Recurring</span><br>Within the data centre, are server groups (e.g. web, application, database tiers) segmented into separate zones rather than sharing one flat...</div></div>' +
        '<div class="qgap2"><span class="qeng"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;position:relative;z-index:10;"><rect x="3" y="4" width="18" height="16" rx="3.5"/><line x1="3" y1="11.5" x2="21" y2="11.5"/><line x1="9" y1="4" x2="9" y2="11.5"/><line x1="15" y1="11.5" x2="15" y2="20"/></svg></span><div class="qgapt"><b>Architecture</b> <span class="cutchip">cuts 1% risk</span> <span class="agechip Chronic">Chronic</span><br>No divided the network into zones based on business function or application role (e.g. outside-in, inside-out, internal-only) in place....</div></div>' +
        '<div class="qgap2"><span class="qeng"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;position:relative;z-index:10;"><rect x="3" y="4" width="18" height="16" rx="3.5"/><line x1="3" y1="11.5" x2="21" y2="11.5"/><line x1="9" y1="4" x2="9" y2="11.5"/><line x1="15" y1="11.5" x2="15" y2="20"/></svg></span><div class="qgapt"><b>Platform-Hardening</b> <span class="cutchip">cuts 1% risk</span> <span class="agechip Recurring">Recurring</span><br>Stateful inspection is not enabled on the NGFWs....</div></div>' +
        '<div class="qgap2"><span class="qeng"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;position:relative;z-index:10;"><rect x="3" y="4" width="18" height="16" rx="3.5"/><line x1="3" y1="11.5" x2="21" y2="11.5"/><line x1="9" y1="4" x2="9" y2="11.5"/><line x1="15" y1="11.5" x2="15" y2="20"/></svg></span><div class="qgapt"><b>Policy</b> <span class="cutchip">cuts 1% risk</span> <span class="agechip Fresh">Fresh</span><br>Policies/profiles are not configured to protect against TCP segmentation and other packet-based attacks....</div></div>' +
        '<div class="qgap2"><span class="qeng"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;position:relative;z-index:10;"><rect x="3" y="4" width="18" height="16" rx="3.5"/><line x1="3" y1="11.5" x2="21" y2="11.5"/><line x1="9" y1="4" x2="9" y2="11.5"/><line x1="15" y1="11.5" x2="15" y2="20"/></svg></span><div class="qgapt"><b>Policy</b> <span class="cutchip">cuts 1% risk</span> <span class="agechip Recurring">Recurring</span><br>Anti-spoofing is not enabled on all interfaces....</div></div>' +
        '<div class="qgap2"><span class="qeng"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;position:relative;z-index:10;"><rect x="3" y="4" width="18" height="16" rx="3.5"/><line x1="3" y1="11.5" x2="21" y2="11.5"/><line x1="9" y1="4" x2="9" y2="11.5"/><line x1="15" y1="11.5" x2="15" y2="20"/></svg></span><div class="qgapt"><b>Policy</b> <span class="cutchip">cuts 1% risk</span> <span class="agechip Fresh">Fresh</span><br>Out-of-state TCP packets are not dropped....</div></div>' +
        '<div class="viewall"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="#58a6ff" stroke-width="1.4" stroke-linecap="round"><path d="M5 4h8M5 8h8M5 12h8M2 4h.01M2 8h.01M2 12h.01"/></svg> View all 54 gaps</div></div>' +
        '<div class="qb"><div class="qbh">ENGINES CONTRIBUTING TO THIS RISK</div><div class="perschips engwrap">' +
        '<span class="engchip"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#8b949e" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3.5" width="12" height="9" rx="1"/><path d="M2 7h12M6 3.5v3.5M10 7v5.5"/></svg> Firewall <b>32</b></span>' +
        '<span class="engchip"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#8b949e" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="5.4"/><path d="M2.6 8h10.8M8 2.6c1.9 2 1.9 8.8 0 10.8M8 2.6c-1.9 2-1.9 8.8 0 10.8"/></svg> Web-Filtering <b>7</b></span>' +
        '<span class="engchip"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#8b949e" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="3.2"/><path d="M8 2.4v2M8 11.6v2M2.4 8h2M11.6 8h2"/></svg> Anti-Malware <b>5</b></span>' +
        '<span class="engchip"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#8b949e" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="10" height="6.2" rx="1"/><path d="M5 7V5a3 3 0 016 0v2"/></svg> VPN <b>3</b></span>' +
        '<span class="engchip"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#8b949e" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="5.5" r="2.3"/><path d="M3.6 13.4c0-2.5 2-3.7 4.4-3.7s4.4 1.2 4.4 3.7"/></svg> Identity <b>2</b></span>' +
        '<span class="engchip"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#8b949e" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M2.5 6h11M6 2.5v11"/></svg> Sandbox <b>2</b></span>' +
        '<span class="engchip"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#8b949e" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="10" height="6.2" rx="1"/><path d="M5 7V5a3 3 0 016 0v2"/></svg> SSL-Inspection <b>1</b></span>' +
        '<span class="engchip"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#8b949e" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2l5 2v3.5c0 3-2 4.8-5 5.5-3-.7-5-2.5-5-5.5V4z"/></svg> IPS <b>1</b></span>' +
        '</div></div>' +
        '<div class="qb"><div class="qbh">ADVERSARY TECHNIQUES THIS EXPOSES</div><div class="thtags"><span class="thtag">Lateral Movement</span><span class="thtag">Phishing / Credential Theft</span><span class="thtag">Malware / Drive-by</span></div></div>' +
        '<div class="qb"><div class="qbh">EFFORT &amp; COST TO CLOSE</div><div class="qcgrid"><div class="qcst"><div class="qcl">EFFORT</div><div class="qcv">130 md</div></div><div class="qcst"><div class="qcl">OPEX</div><div class="qcv" style="color:#58a6ff">$56k</div></div><div class="qcst"><div class="qcl">CAPEX</div><div class="qcv" style="color:#ff7b72">$13k</div></div></div></div>' +
        '<div class="shlink">Open in Remediation dashboard →</div>';
    }


    var send = function () {
      syncImpactModalLayout(modal);
      notifyModalState(false);
    };

    send();
    modalObserver = new MutationObserver(send);
    modalObserver.observe(modal, { attributes: true, attributeFilter: ["class"] });

    modalResizeHandler = function () {
      syncImpactModalLayout(modal);
    };
    window.addEventListener("resize", modalResizeHandler);
    try {
      window.parent.addEventListener("resize", modalResizeHandler);
    } catch (_) {}

    window.addEventListener("beforeunload", function () {
      if (modalResizeHandler) {
        window.removeEventListener("resize", modalResizeHandler);
        try {
          window.parent.removeEventListener("resize", modalResizeHandler);
        } catch (_) {}
      }
      notifyModalState(false);
    });
  }

  function planningTabsHtml(activeScope) {
    var labels = [
      { key: "all", label: "Overall" },
      { key: "Defensibility", label: "Defensibility" },
      { key: "Intelligence", label: "Intelligence" },
      { key: "Resistance", label: "Resistance" },
      { key: "Effectiveness", label: "Effectiveness" },
      { key: "Integration", label: "Integration" }
    ];
    activeScope = activeScope || "all";
    return '<div class="planning-tabs">' + labels.map(function(item) {
      return '<button class="planning-tab' + (item.key === activeScope ? ' on' : '') + '" type="button" data-scope="' + item.key + '">' + item.label + '</button>';
    }).join("") + '</div>';
  }

  function renderDynamicPlanningCard(scopeKey) {
    if (widgetId !== "what-we-can-do-now" && widgetId !== "what-needs-budget") return;
    if (!window.D || !window.D.plan || !window.D.plan.scope) return;

    scopeKey = scopeKey || "all";
    var scopeObj = window.D.plan.scope[scopeKey] || window.D.plan.scope.all;
    if (!scopeObj) return;

    var k = function(n) { return "$" + Math.round((n || 0) / 1000) + "k"; };
    var stage = document.getElementById("widget-stage");
    if (!stage) return;

    if (widgetId === "what-we-can-do-now") {
      var s = scopeObj.now || {};
      var nr = s.rows || [];
      var top3 = nr.slice(0, 3).map(function(g) {
        return '<div class="bitem nob"><div class="bit"><b>' + (g.gap || g.tag) + '</b></div><div class="biq">' + (g.eng || 'Firewall') + ' · <span style="color:#0070B9;font-weight:700">' + (g.controlId || '') + '</span></div></div>';
      }).join('');

      stage.innerHTML =
        '<div class="budget-plan-shell">' +
          '<h2 class="budget-plan-title">What we can do now</h2>' +
          '<div class="pcard pcnow" style="width:100%">' +
            '<div class="pcbig" style="color:#16365C">' + (s.md || 0) + ' <span class="pcu">man-days · existing team</span></div>' +
            '<div class="pctags">' +
              '<span class="ptchip tgreen">cuts ' + (s.riskpct || 0) + '% of open risk</span>' +
              '<span class="ptchip tblue">' + (s.gaps || 0) + ' gaps addressed</span>' +
            '</div>' +
            '<div class="pcres">' +
              '<div class="pcrh">Resourcing (man-days)</div>' +
              (typeof window.lbar === "function" ? window.lbar(s) : '<div class="tbar"><span class="tseg tsL1" style="flex:' + Math.max(1, s.l1 || 0) + '"></span><span class="tseg tsL2" style="flex:' + Math.max(1, s.l2 || 0) + '"></span><span class="tseg tsL3" style="flex:' + Math.max(1, s.l3 || 0) + '"></span></div>') +
              '<div class="pcrd"><span class="tdot tsL1"></span>L1 ' + (s.l1 || 0) + ' · <span class="tdot tsL2"></span>L2 ' + (s.l2 || 0) + ' · <span class="tdot tsL3"></span>L3 ' + (s.l3 || 0) + '</div>' +
            '</div>' +
            (top3 ? '<div class="pcrh" style="margin-top:11px">Top 3 by risk addressed</div>' + top3 : '') +
            '<div class="budget-engine-row">' + (typeof window.vizPanel === "function" ? window.vizPanel("By engine", "eng", nr, scopeKey, "now") : '') + '</div>' +
          '</div>' +
        '</div>';
    } else if (widgetId === "what-needs-budget") {
      var s = scopeObj.budget || {};
      var br = s.rows || [];
      var items = (window.D.plan.items || []).filter(function(it) {
        return scopeKey === 'all' || it.q === scopeKey || it.q === 'Across quotients';
      });

      var whyItems = '';
      if (items.length) {
        whyItems = '<div class="pcrh" style="margin-top:14px">Why these need budget</div>' +
          items.map(function(it, idx) {
            return '<div class="bitem" onclick="openItem(' + (window.D.plan.items ? window.D.plan.items.indexOf(it) : idx) + ')">' +
              '<div class="bit"><b>' + it.name + '</b><span class="bicost">' + it.cost + '</span></div>' +
              '<div class="biq">' + it.q + (it.risk ? ' · ' + it.risk + '% of open risk' : '') + '</div>' +
            '</div>';
          }).join('');
      }

      stage.innerHTML =
        '<div class="budget-plan-shell">' +
          '<h2 class="budget-plan-title">What needs budget</h2>' +
          '<div class="pcard pcbud budget-summary-card" style="width:100%">' +
            '<div class="pcbig" style="color:#C0392B">cuts a further ' + (s.riskpct || 0) + '% <span class="pcu">of open risk</span></div>' +
            '<div class="pctags">' +
              '<span class="ptchip tred">' + (s.gaps || 0) + ' gaps</span>' +
              '<span class="ptchip tred">' + (s.md || 0) + ' man-days</span>' +
              '<span class="ptchip tred">' + k(s.opex || 0) + ' Opex</span>' +
              '<span class="ptchip tred">' + k(s.capex || 0) + ' Capex</span>' +
            '</div>' +
            '<div class="pcres">' +
              '<div class="pcrh">Resourcing needed (man-days)</div>' +
              (typeof window.lbar === "function" ? window.lbar(s) : '<div class="tbar"><span class="tseg tsL1" style="flex:' + Math.max(1, s.l1 || 0) + '"></span><span class="tseg tsL2" style="flex:' + Math.max(1, s.l2 || 0) + '"></span><span class="tseg tsL3" style="flex:' + Math.max(1, s.l3 || 0) + '"></span></div>') +
              '<div class="pcrd"><span class="tdot tsL1"></span>L1 ' + (s.l1 || 0) + ' · <span class="tdot tsL2"></span>L2 ' + (s.l2 || 0) + ' · <span class="tdot tsL3"></span>L3 ' + (s.l3 || 0) + '</div>' +
            '</div>' +
            whyItems +
            '<div class="budget-engine-row" style="margin-top:14px">' + (typeof window.vizPanel === "function" ? window.vizPanel("By engine", "eng", br, scopeKey, "budget") : '') + '</div>' +
          '</div>' +
        '</div>';
    }

    bindPlanningTabClicks(stage);
  }

  function bindPlanningTabClicks(root) {
    if (!(root instanceof HTMLElement)) return;
    root.querySelectorAll(".planning-tab").forEach(function(tab) {
      tab.addEventListener("click", function() {
        var scope = tab.getAttribute("data-scope") || "all";
        renderDynamicPlanningCard(scope);
      });
    });
  }

  function enhancePlanningSheet() {
    if (widgetId !== "what-we-can-do-now" && widgetId !== "what-needs-budget") return;
    if (window.__planningSheetEnhanced) return;
    window.__planningSheetEnhanced = true;

    window.openSheet = function(title, html) {
      try {
        window.parent.postMessage({ type: "cyq-planning-modal", widgetId: widgetId, open: true, title: title, html: html }, "*");
      } catch (_) {}
    };

    window.closeSheet = function() {
      try {
        window.parent.postMessage({ type: "cyq-planning-modal", widgetId: widgetId, open: false }, "*");
      } catch (_) {}
    };
  }

  function setVisible(selector) {
    document.querySelectorAll(selector).forEach(function (element) {
      if (!(element instanceof HTMLElement)) return;
      element.style.display = "";
      element.style.visibility = "visible";
      element.style.opacity = "1";
    });
  }

  function closestWidget(element) {
    return (
      element.closest(".panel, .card, .pcard, .trcard, .hlpanel, .gcol, .mbox, .planwrap, .cc, .cutc") ||
      element
    );
  }

  function normalizeNode(node) {
    if (!(node instanceof HTMLElement)) return null;
    if (node.matches(".modal")) {
      var box = node.querySelector(".mbox");
      return box instanceof HTMLElement ? box : node;
    }
    return closestWidget(node);
  }

  function isolate() {
    forceVisibleSelectors.forEach(setVisible);

    var selected = [];
    selectors.forEach(function (selector) {
      document.querySelectorAll(selector).forEach(function (match) {
        var node = normalizeNode(match);
        if (node && selected.indexOf(node) === -1) {
          selected.push(node);
        }
      });
    });

    var body = document.body;
    body.innerHTML = "";

    var stage = document.createElement("div");
    stage.id = "widget-stage";

    if (!selected.length) {
      var empty = document.createElement("div");
      empty.className = "widget-missing";
      empty.textContent = "Widget source not found in dashboard HTML.";
      stage.appendChild(empty);
    } else {
      selected.forEach(function (node) {
        if (node.classList.contains("mbox")) {
          var modalWrap = document.createElement("div");
          modalWrap.className = "modal-static";
          modalWrap.appendChild(node);
          stage.appendChild(modalWrap);
          return;
        }

        stage.appendChild(node);
      });
    }

    body.appendChild(stage);
    if (widgetId === "what-we-can-do-now" || widgetId === "what-needs-budget") {
      renderDynamicPlanningCard("all");
    }
    enhancePlanningSheet();

    var style = document.createElement("style");
    style.textContent =
      "html,body{margin:0;padding:0;background:transparent;}" +
      "body{font-family:Inter,Segoe UI,Arial,sans-serif;overflow:auto;}" +
      "#widget-stage{display:grid;gap:16px;padding:16px;background:transparent;}" +
      ".widget-missing{padding:18px;border:1px dashed #d3dbe5;border-radius:14px;background:#fff;color:#5c7083;font-size:13px;}" +
      ".panel,.card,.pcard,.trcard,.hlpanel,.gcol,.mbox,.planwrap,.cc,.cutc{margin:0 !important;max-width:none !important;width:auto !important;}" +
      ".modal-static{display:block !important;position:static !important;inset:auto !important;background:transparent !important;padding:0 !important;}" +
      ".modal-static .mbox{box-shadow:none !important;max-height:none !important;}" +
      (widgetId === "what-we-can-do-now" || widgetId === "what-needs-budget" ? ".sheetbg{display:none !important;}" : ".modal,.sheetbg{display:block !important;position:static !important;inset:auto !important;background:transparent !important;padding:0 !important;}") +
      ".mx,.sheetx{display:none !important;}" +
      "header,.hd{display:none !important;}" +
      ".wrap{padding:0 !important;margin:0 !important;max-width:none !important;}" +
      ".dash,.prio-row,.bow-row,.galaxy,.threatrow,.costrow,.planrow2,.planrow3,.lower,.hlsec{margin:0 !important;}" +
      ".sec,.lenspanel,.provband,.funcstrip,.lensstrip{margin:0 !important;}" +
      ".provband,.funcstrip,.lensstrip{display:none !important;}";

    if (widgetId === "bill-of-work") {
      style.textContent +=
        ".card{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24) !important;}" +
        ".card>*{background:transparent !important;}" +
        ".sech,.sech *{color:#0070B9 !important;}" +
        "#bow{background:rgba(3,36,58,.5) !important;}" +
        ".brow,.bmaj{background:rgba(3,36,58,.5) !important;}" +
        ".brow:hover{background:rgba(7,48,74,.5) !important;}" +
        ".brow .bt,.brow .bc{color:#fff !important;}";
    }

    if (widgetId === "effort-cost-team-timeline") {
      style.textContent +=
        ".card{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24) !important;}" +
        ".card>*{background:transparent !important;}" +
        ".sech,.sech *{color:#0070B9 !important;}" +
        ".cardhd>span,.cardhd>span *{color:#dbe8f7 !important;}" +
        "#einputs,.team{background:rgba(3,36,58,.5) !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:16px !important;}" +
        "#einputs{padding:10px 12px !important;}" +
        ".team{padding:14px 16px !important;}" +
        ".er,.er.eh,.er.tot,.ttile,.tstat{background:rgba(3,36,58,.5) !important;color:#fff !important;border-color:rgba(255,255,255,.08) !important;}" +
        ".er{border-radius:10px !important;}" +
        ".er:hover{background:rgba(7,48,74,.5) !important;}" +
        ".er.eh span,.er .lab,.er .ctr,.er .rt,.team h4,.tsub,.tval,.tsl,.tsv,.leg,.leg *{color:#fff !important;}" +
        ".er.eh span,.team h4{color:#0070B9 !important;}" +
        ".ttile,.tstat,.tinner{background:rgba(3,36,58,.5) !important;}" +
        ".ttile:hover,.tstat:hover{background:rgba(7,48,74,.5) !important;}" +
        ".team input,.etable input,.card select{background:#050505 !important;color:#fff !important;border:1px solid rgba(255,255,255,.16) !important;}" +
        ".tbadge{color:#fff !important;}" +
        ".bsk{color:#fff !important;}";
    }

    if (widgetId === "risk-burn-down") {
      style.textContent +=
        ".card{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24) !important;}" +
        ".card>*{background:transparent !important;}" +
        ".sech,.sech *{color:#0070B9 !important;}" +
        ".bsub,.bd .mt,.bd .pl,.bpersist,.bpersist .bpl{color:#dbe8f7 !important;}" +
        "#burnviz,#burnrows,#burnpersist,.bnote{background:rgba(3,36,58,.5) !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:16px !important;}" +
        "#burnviz{padding:12px 14px !important;}" +
        "#burnrows{padding:8px 10px !important;gap:8px !important;}" +
        "#burnpersist,.bnote{padding:12px 14px !important;}" +
        ".bbar{background:rgba(255,255,255,.08) !important;box-shadow:none !important;}" +
        ".bbrk span{border-top-color:rgba(255,255,255,.14) !important;}" +
        ".bd{background:rgba(3,36,58,.5) !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:12px !important;padding:10px 12px !important;}" +
        ".bd:hover{background:rgba(7,48,74,.5) !important;}" +
        ".bd .nm{color:#fff !important;}" +
        ".bd .bdic{box-shadow:none !important;}" +
        ".bnote{color:#fff !important;}" +
        ".bnote b{color:#fff !important;}" +
        ".bnote b.g{color:#1E8449 !important;}";
    }

    if (widgetId === "live-threats-matched-gaps") {
      style.textContent +=
        ".threatrow{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:24px !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24) !important;padding:16px 18px !important;align-items:stretch !important;gap:18px !important;overflow:visible !important;}" +
        ".threatrow>*{background:transparent !important;}" +
        ".tradar,.tdcol,.tdexpsub,.tdexp,.mchip,.engchip,.thtag,.tdcat,.srcline{background:rgba(3,36,58,.5) !important;border-color:rgba(255,255,255,.08) !important;}" +
        ".tradar{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:22px !important;padding:14px !important;flex:0 0 44% !important;min-width:0 !important;overflow:hidden !important;}" +
        ".tdcol{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;padding:14px 0 14px 20px !important;border-radius:22px !important;flex:1 1 56% !important;min-width:0 !important;max-height:none !important;overflow:visible !important;}" +
        ".tdhd,.tdwhy,.tdthreat,.tdcatname,.tdttl,.tdsubh,.tdsrc .lab,.tdexp .lab{color:#0070B9 !important;}" +
        ".tdcol,.tdcol *,.radcap,.srcline,.tdhint,.tdrow,.tdsrc,.tdmsrc,.tdexptxt,.tdexp,.mchip,.thtag,.engchip,.tdrec li{color:#fff !important;}" +
        ".mchip.massm,.engchip,.thtag{background:rgba(7,48,74,.42) !important;}" +
        ".tdrel{border-bottom:1px solid rgba(255,255,255,.08) !important;}" +
        ".srcline{border-top:1px solid rgba(255,255,255,.08) !important;padding:10px 12px 0 !important;}" +
        ".srcline a{color:#dbe8f7 !important;}" +
        ".tradar #scope,.tradar #scope svg{background:transparent !important;border-radius:18px !important;}" +
        ".tradar #scope{padding:8px !important;overflow:visible !important;}" +
        ".tradar #scope svg{width:100% !important;height:auto !important;display:block !important;}" +
        ".tdcol::-webkit-scrollbar{display:none !important;}";
    }

    if (widgetId === "what-we-can-do-now" || widgetId === "what-needs-budget") {
      style.textContent +=
        ".pcard{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:24px !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24) !important;padding:16px 18px !important;}" +
        ".pcard>*{background:transparent !important;}" +
        ".pci,.pcrh,.vph{color:#0070B9 !important;}" +
        ".pcard .pci{font-size:28px !important;line-height:1.18 !important;}" +
        ".pcbig,.pcstats b,.bit b,.cutbig,.vv,.qtot td,.qtl{color:#fff !important;}" +
        ".pcu,.pcstats div,.pcnote,.pcrd,.pcsub,.vhdr,.vk,.vg,.qtab th,.qtab td,.cutu,.cutd,.cutflag,.askbar,.askl{color:#dbe8f7 !important;}" +
        ".pcres,.pcnote,.qsplit{border-top:1px solid rgba(255,255,255,.08) !important;}" +
        ".pctag,.bdchip,.ptchip,.cutchip,.askl,.cutflag{border-color:rgba(255,255,255,.12) !important;}" +
        ".bitem,.vpanel,.cutc,.askbar{background:rgba(3,36,58,.5) !important;border:1px solid rgba(255,255,255,.08) !important;}" +
        ".bitem:hover,.vrow:hover,.cutc:hover{background:rgba(7,48,74,.5) !important;border-color:rgba(255,255,255,.12) !important;}" +
        ".bdchip,.ptchip,.cutchip,.askl,.cutflag{background:rgba(7,48,74,.42) !important;}" +
        ".qtab tbody tr:hover{background:rgba(7,48,74,.5) !important;}" +
        ".qtot td{background:rgba(3,36,58,.5) !important;border-top:1px solid rgba(255,255,255,.1) !important;}" +
        ".qtab th,.qtab td{border-bottom-color:rgba(255,255,255,.08) !important;}" +
        ".vbar,.qsbar,.engbar{background:rgba(255,255,255,.08) !important;}" +
        ".pcnow,.pcbud{border-color:rgba(255,255,255,.08) !important;}" +
        ".tbar{display:flex !important;height:18px !important;border-radius:9px !important;overflow:hidden !important;margin:10px 0 8px !important;gap:2px !important;}" +
        ".tseg{display:block !important;border-radius:3px !important;height:100% !important;}" +
        ".tsL1{background:#82C46B !important;}" +
        ".tsL2{background:#2E6CA4 !important;}" +
        ".tsL3{background:#C0392B !important;}" +
        ".budget-plan-shell{display:grid !important;gap:16px !important;}" +
        ".budget-plan-title{margin:0 !important;color:#0070B9 !important;font-size:28px !important;line-height:1.18 !important;font-weight:800 !important;}" +
        ".planning-tabs{display:flex !important;flex-wrap:wrap !important;gap:8px !important;margin:0 0 14px !important;}" +
        ".budget-plan-shell>.planning-tabs{margin-bottom:0 !important;}" +
        ".planning-tab{appearance:none !important;border:1px solid rgba(255,255,255,.1) !important;border-radius:999px !important;background:rgba(3,36,58,.58) !important;color:#dbe8f7 !important;font-size:11px !important;font-weight:800 !important;padding:7px 13px !important;cursor:pointer !important;}" +
        ".planning-tab:hover{background:rgba(7,48,74,.72) !important;color:#fff !important;}" +
        ".planning-tab.on{background:#07304A !important;border-color:rgba(0,112,185,.62) !important;color:#fff !important;box-shadow:0 0 0 1px rgba(0,112,185,.22) inset !important;}" +
        ".budget-engine-row{margin:14px 0 12px !important;}" +
        ".budget-engine-row .vpanel{min-height:0 !important;}" +
        ".budget-plan-grid{display:grid !important;grid-template-columns:minmax(0,1fr) minmax(0,1fr) !important;gap:16px !important;align-items:stretch !important;}" +
        ".budget-plan-grid>.pcard{height:100% !important;}" +
        ".budget-engine-column{min-width:0 !important;}" +
        ".budget-engine-column .vpanel{height:100% !important;min-height:100% !important;}" +
        ".sheetbg{position:absolute !important;display:none !important;align-items:center !important;justify-content:center !important;padding:24px !important;background:rgba(5,5,5,.72) !important;z-index:9999 !important;box-sizing:border-box !important;}" +
        ".sheetbg.open{display:flex !important;}" +
        ".sheet{width:min(760px,96vw) !important;max-height:82vh !important;overflow:auto !important;background:#050505 !important;border:1px solid rgba(255,255,255,.1) !important;border-radius:24px !important;box-shadow:0 24px 70px rgba(0,0,0,.62),inset 0 0 0 1px rgba(255,255,255,.04) !important;color:#dbe8f7 !important;}" +
        ".sheethd{position:sticky !important;top:0 !important;display:flex !important;align-items:center !important;justify-content:space-between !important;gap:14px !important;padding:15px 18px !important;background:#050505 !important;border-bottom:1px solid rgba(255,255,255,.08) !important;color:#fff !important;font-size:16px !important;font-weight:800 !important;z-index:2 !important;}" +
        ".sheetx{display:inline-flex !important;align-items:center !important;justify-content:center !important;width:30px !important;height:30px !important;border-radius:999px !important;background:rgba(255,255,255,.08) !important;color:#fff !important;cursor:pointer !important;font-size:16px !important;line-height:1 !important;}" +
        ".sheetbody{padding:16px 18px 18px !important;background:#050505 !important;color:#dbe8f7 !important;}" +
        ".sheet .qb{background:rgba(3,36,58,.5) !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:16px !important;padding:12px 14px !important;margin:0 0 12px !important;}" +
        ".sheet .qbh{color:#0070B9 !important;font-size:10px !important;font-weight:800 !important;text-transform:uppercase !important;letter-spacing:.05em !important;margin-bottom:9px !important;}" +
        ".sheet .qgap2{display:flex !important;gap:10px !important;align-items:flex-start !important;padding:9px 0 !important;border-bottom:1px solid rgba(255,255,255,.08) !important;}" +
        ".sheet .qgap2:last-child{border-bottom:0 !important;}" +
        ".sheet .qgapt{color:#dbe8f7 !important;font-size:12px !important;line-height:1.45 !important;}" +
        ".sheet .qgapt b{color:#fff !important;}" +
        ".sheet .qeng{display:inline-flex !important;align-items:center !important;justify-content:center !important;width:28px !important;height:28px !important;border-radius:8px !important;background:rgba(7,48,74,.6) !important;border:1px solid rgba(255,255,255,.1) !important;flex:0 0 28px !important;}" +
        ".sheet .cutchip,.sheet .agechip{border:1px solid rgba(255,255,255,.12) !important;border-radius:999px !important;padding:2px 7px !important;font-size:9px !important;font-weight:800 !important;background:rgba(7,48,74,.42) !important;color:#fff !important;}" +
        "@media(max-width:760px){.budget-plan-grid{grid-template-columns:1fr !important;}}";
    }

    if (widgetId === "priority-where-focus") {
      style.textContent +=
        ".card{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24) !important;}" +
        ".card>*{background:transparent !important;}" +
        ".sech,.sech *{color:#0070B9 !important;}" +
        "#matrix,#legbar,.slide{background:rgba(3,36,58,.5) !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:16px !important;}" +
        "#matrix{padding:12px 14px !important;}" +
        "#legbar{padding:10px 12px !important;}" +
        ".slide{padding:4px !important;}" +
        ".slide .knob{background:#07304A !important;box-shadow:none !important;}" +
        ".slide button{color:#dbe8f7 !important;}" +
        ".slide button.on{color:#fff !important;}" +
        "#matrix text,.legbar,.lq,.lq *{color:#fff !important;fill:#fff !important;}" +
        "#matrix svg rect[fill='url(#riskbg)']{opacity:.22;}" +
        "#matrix svg rect[stroke='#dbe1ea']{stroke:rgba(255,255,255,.16) !important;}" +
        "#matrix svg text[fill='#aab4c2'],#matrix svg text[fill='#6b7280'],#matrix svg text[fill='#323a46']{fill:#dbe8f7 !important;}" +
        "#matrix svg line,#matrix svg path[stroke='#dbe1ea']{stroke:rgba(255,255,255,.14) !important;}";
    }

    if (widgetId === "defence-posture") {
      style.textContent +=
        ".panel{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24) !important;border-radius:24px !important;}" +
        ".panel>*{background:transparent !important;}" +
        ".sech,.sech *,.pt2,.pt2 *{color:#0070B9 !important;}" +
        ".cd,.rhead,.tnote,.psub,.lab,.lab.on{color:#dbe8f7 !important;}" +
        ".resid,.dbox,.tgtwrap,.dualbar,.slider,.zrow,.trow,.wcbtn,.detbtn{background:rgba(3,36,58,.5) !important;border-color:rgba(255,255,255,.08) !important;}" +
        ".resid,.tgtwrap{border:1px solid rgba(255,255,255,.08) !important;border-radius:16px !important;padding:12px 14px !important;}" +
        ".t2row,.t2row b{color:#03243A !important;}" +
        ".zrow,.trow{border-bottom:1px solid rgba(255,255,255,.08) !important;}" +
        ".zn,.zpc,.tn,.tpc,.resid .rtop,.wcbtn,.detbtn{color:#fff !important;}" +
        ".zmeta,.resid .rtop,.reachsub,.reachsub2{color:#dbe8f7 !important;}" +
        ".zbar,.tbar,.dualbar{background:rgba(255,255,255,.08) !important;box-shadow:none !important;}" +
        ".db-now{background:#dbe8f7 !important;}" +
        ".db-target{background:#0070B9 !important;}" +
        ".rng{background:#03243A !important;}" +
        ".rng::-webkit-slider-thumb{background:#07304A !important;border-color:#dbe8f7 !important;}" +
        ".rng::-moz-range-thumb{background:#07304A !important;border-color:#dbe8f7 !important;}" +
        ".wcbtn:hover,.detbtn:hover{background:rgba(7,48,74,.5) !important;}";
    }

    if (widgetId === "remediation-roadmap-to-75" || widgetId === "remediation-desk-roadmap" || widgetId === "threat-remediation-roadmap") {
      style.textContent +=
        ".panel,.card{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24) !important;border-radius:24px !important;}" +
        ".panel>*,.card>*{background:transparent !important;}" +
        ".sech,.sech *,#ghead,.rhead,.rhead *{color:#0070B9 !important;}" +
        ".remwrap,.glist,.find,.find2,.g2,.fixpanel,.fxcmd,.fxtxt,.reflink,.acts .act,.muted,.viewall,.flchip,.chip,.agpill,.effpill,.iceng,.ftw,.fhw{color:#fff !important;}" +
        ".find,.find2,.g2,.fixpanel,.fxcmd,.acts .act,.reflink,.rtoolbar,.ahd,.arow,.glist .g2,.remwrap .rrow{background:rgba(3,36,58,.5) !important;border-color:rgba(255,255,255,.08) !important;}" +
        ".find,.find2,.g2,.fixpanel,.fxcmd,.arow{border:1px solid rgba(255,255,255,.08) !important;border-radius:14px !important;}" +
        ".find:hover,.find2:hover,.g2:hover,.arow:hover,.acts .act:hover,.reflink:hover{background:rgba(7,48,74,.5) !important;}" +
        ".find .ft,.find2 .ftt,.aname,.rt,.fhw,.rd,.fxtxt,.refnote,.supt,.lift,.ease,.aeng,.agpill,.effpill,.iceng,.fh,.ft,.rmain,.rb,.rr{color:#fff !important;}" +
        ".g2 .eng,.g2 .eng *,.g2 .head,.g2 .pill,.g2 .skill,.g2 .pbadge{color:#fff !important;}" +
        ".g2 .eng,.g2 .pill{background:rgba(7,48,74,.42) !important;border:1px solid rgba(255,255,255,.1) !important;}" +
        ".ahd span,.rd,.fh,.fhw,.refnote,.supt,.cd,.muted{color:#dbe8f7 !important;}" +
        ".flchip,.wcbtn,.detbtn,.reflink,.act{background:rgba(7,48,74,.42) !important;border:1px solid rgba(255,255,255,.1) !important;color:#dbe8f7 !important;}" +
        ".remwrap .rrow,.g2,.arow{border-bottom:1px solid rgba(255,255,255,.08) !important;}" +
        ".ease.e-q,.effpill.e-q{background:rgba(30,132,73,.22) !important;}" +
        ".ease.e-m,.effpill.e-m{background:rgba(181,101,29,.22) !important;}" +
        ".ease.e-p,.effpill.e-p{background:rgba(58,77,107,.32) !important;}";
    }

    if (widgetId === "component-highlights" || widgetId === "component-lowlights" || widgetId === "threat-highlights" || widgetId === "threat-lowlights") {
      style.textContent +=
        ".panel,.hlpanel{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24) !important;border-radius:24px !important;}" +
        ".panel>*,.hlpanel>*{background:transparent !important;}" +
        ".pt2,.pt2 *,.sech,.sech *{color:#0070B9 !important;}" +
        ".psub,.lab,.find .fh,.find .ft,.find .fchips,.fh,.foundinfo,.swrow,.detbtn,.viewall,.muted{color:#dbe8f7 !important;}" +
        ".find,.find2{background:rgba(3,36,58,.5) !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:14px !important;padding:10px 12px !important;}" +
        ".find:hover,.find2:hover{background:rgba(7,48,74,.5) !important;}" +
        ".find .ft,.find2 .ftt,.find2 .fhw{color:#fff !important;}" +
        ".fpill,.agpill,.effpill,.chip,.flchip{border:1px solid rgba(255,255,255,.1) !important;}" +
        ".sw .track,.tog,.hltog,.slide{background:rgba(3,36,58,.5) !important;border-color:rgba(255,255,255,.08) !important;}" +
        ".track.on,.tog button.on{background:#07304A !important;}" +
        ".tog button,.lab,.swrow span{color:#dbe8f7 !important;}" +
        ".tog button.on{color:#fff !important;}";
    }

    if (widgetId === "five-quotients") {
      style.textContent +=
        ".rcol{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:24px !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.24) !important;padding:16px 18px !important;}" +
        ".rcol>*{background:transparent !important;}" +
        ".cc,#spider{background:rgba(3,36,58,.5) !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:18px !important;}" +
        ".cc{padding:12px 14px !important;}" +
        ".rcol #spider{padding:10px !important;}" +
        ".qcap,.qcapr,.qcaprow,.qcapc,.qcapr2,.qct,.qct1,.qgt,.qgt2,.qul li,.splegend{color:#dbe8f7 !important;}" +
        ".qcapr2{border-top:1px solid rgba(255,255,255,.08) !important;}" +
        ".splegend{margin-top:10px !important;}" +
        "#spider svg text[fill='#323a46'],#spider svg text[fill='#6b7280'],#spider svg text[fill='#9aa3b0']{fill:#dbe8f7 !important;}" +
        "#spider svg path[stroke='#e7edf6'],#spider svg line[stroke='#e7edf6'],#spider svg circle[stroke='#e7edf6']{stroke:rgba(255,255,255,.14) !important;}";
    }

    if (widgetId === "open-risk-impact-likelihood") {
      style.textContent +=
        "html,body,#widget-stage{background:transparent !important;}" +
        ".matleg{background:transparent !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:16px !important;padding:10px 12px !important;color:#dbe8f7 !important;}" +
        "#riskm{background:transparent !important;border:0 !important;border-radius:0 !important;box-shadow:none !important;padding:0 !important;display:contents !important;}" +
        "#riskm>*{background:transparent !important;}" +
        "#riskm>div,#riskm .rcol,#riskm .cc{background:transparent !important;border:0 !important;box-shadow:none !important;}" +
        "#riskm .sech,#riskm .sech2,#riskm .subh,#riskm .hd{display:none !important;}" +
        "#impact-layout{max-width:none !important;margin:0 !important;padding:4px 0 !important;min-height:0 !important;display:grid !important;grid-template-columns:minmax(320px,1.05fr) minmax(340px,0.95fr) !important;column-gap:20px !important;align-items:start !important;}" +
        "#matrix{background:transparent !important;border:0 !important;border-radius:18px !important;padding:8px 10px !important;max-width:520px !important;margin:0 !important;box-shadow:none !important;}" +
        "#matrix svg circle{display:none !important;}" +
        "#matrix svg text[font-size='12.5']{display:none !important;}" +
        "#matrix svg text[font-weight='600']{display:none !important;}" +
        "#matrix svg rect[fill='url(#riskbg)']{opacity:.22;}" +
        "#matrix svg rect[stroke='#dbe1ea'],#matrix svg path[stroke='#dbe1ea'],#matrix svg line[stroke='#dbe1ea']{stroke:rgba(255,255,255,.14) !important;}" +
        "#matrix svg text[fill='#aab4c2'],#matrix svg text[fill='#6b7280'],#matrix svg text[fill='#323a46']{fill:#dbe8f7 !important;}" +
        ".qcap{background:#050505 !important;border:1px solid rgba(255,255,255,.08) !important;border-radius:18px !important;padding:12px 14px !important;max-width:560px !important;margin:12px 0 0 !important;grid-column:1 !important;}" +
        ".qcap,.qcapr,.qcaprow,.qcapc,.qcapr2,.qct1{color:#dbe8f7 !important;}" +
        ".matleg .ms{border-color:rgba(255,255,255,.1) !important;}" +
        "#sheetbg{position:relative !important;inset:auto !important;display:block !important;padding:0 !important;background:transparent !important;z-index:4 !important;width:100% !important;}" +
        "#sheetbg .sheet{position:relative !important;margin:0 !important;width:100% !important;max-width:100% !important;max-height:600px !important;overflow-y:auto !important;background:#050505 !important;border-radius:24px !important;border:1px solid rgba(255,255,255,.08) !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.04),0 16px 42px rgba(0,0,0,.35) !important;color:#c9d1d9 !important;}" +
        "#sheetbg .sheet::-webkit-scrollbar{width:5px !important;}" +
        "#sheetbg .sheet::-webkit-scrollbar-track{background:rgba(255,255,255,.02) !important;}" +
        "#sheetbg .sheet::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15) !important;border-radius:3px !important;}" +
        "#sheetbg .sheethd{position:sticky !important;top:0 !important;background:#050505 !important;border-bottom:1px solid rgba(255,255,255,.08) !important;padding:12px 16px !important;font-size:16px !important;font-weight:800 !important;color:#f0f6fc !important;display:flex !important;align-items:center !important;justify-content:space-between !important;z-index:10 !important;}" +
        "#sheetbg .shband{background:rgba(211,84,0,0.2) !important;color:#ffa657 !important;border:1px solid rgba(211,84,0,0.4) !important;font-weight:800 !important;font-size:11px !important;padding:3px 10px !important;border-radius:20px !important;margin-left:8px !important;}" +
        "#sheetbg .sheetx{display:none !important;}" +
        "#sheetbg .sheetbody{background:#050505 !important;border-radius:0 0 24px 24px !important;padding:14px 16px !important;color:#c9d1d9 !important;}" +
        "#sheetbg .qb{margin-bottom:14px !important;}" +
        "#sheetbg .qb1{display:flex !important;align-items:center !important;gap:14px !important;background:rgba(255,255,255,0.02) !important;border:1px solid rgba(255,255,255,0.06) !important;border-radius:16px !important;padding:10px 14px !important;}" +
        "#sheetbg .cellpos{background:rgba(192,57,43,0.15) !important;border:1px solid rgba(192,57,43,0.4) !important;border-radius:12px !important;padding:8px 12px !important;text-anchor:middle !important;text-align:center !important;min-width:100px !important;}" +
        "#sheetbg .cellrb{color:#ff7b72 !important;font-size:18px !important;font-weight:800 !important;}" +
        "#sheetbg .cellil{color:#8b949e !important;font-size:9.5px !important;font-weight:700 !important;margin-top:2px !important;}" +
        "#sheetbg .qgap{flex:1 !important;}" +
        "#sheetbg .qgt{font-size:12px !important;color:#c9d1d9 !important;font-weight:600 !important;}" +
        "#sheetbg .qgt b{font-size:24px !important;font-weight:800 !important;color:#ff7b72 !important;margin-right:4px !important;}" +
        "#sheetbg .qgt2{font-size:11px !important;color:#8b949e !important;margin-top:2px !important;}" +
        "#sheetbg .crisk{background:rgba(192,57,43,0.12) !important;border:1px solid rgba(192,57,43,0.28) !important;border-radius:12px !important;padding:10px 12px !important;}" +
        "#sheetbg .crisk .qch{color:#ff7b72 !important;font-weight:800 !important;font-size:10px !important;text-transform:uppercase !important;letter-spacing:.04em !important;margin-bottom:4px !important;}" +
        "#sheetbg .crisk .qct{color:#c9d1d9 !important;font-size:11.5px !important;line-height:1.45 !important;}" +
        "#sheetbg .qbh{font-size:10px !important;font-weight:800 !important;text-transform:uppercase !important;letter-spacing:.05em !important;color:#8b949e !important;margin-top:14px !important;margin-bottom:8px !important;}" +
        "#sheetbg .perschips{display:flex !important;flex-wrap:wrap !important;gap:8px !important;}" +
        "#sheetbg .pchip{font-size:11px !important;font-weight:700 !important;border-radius:8px !important;padding:4px 10px !important;}" +
        "#sheetbg .pc-chr,#sheetbg .pchip.pc-chr{background:rgba(192,57,43,0.2) !important;border:1px solid rgba(192,57,43,0.4) !important;color:#ff7b72 !important;}" +
        "#sheetbg .pc-rec,#sheetbg .pchip.pc-rec{background:rgba(211,84,0,0.2) !important;border:1px solid rgba(211,84,0,0.4) !important;color:#ffa657 !important;}" +
        "#sheetbg .pc-fr,#sheetbg .pchip.pc-fr{background:rgba(243,156,18,0.2) !important;border:1px solid rgba(243,156,18,0.4) !important;color:#d29922 !important;}" +
        "#sheetbg .qgap2{display:flex !important;gap:10px !important;align-items:flex-start !important;margin-bottom:8px !important;max-width:100% !important;overflow:hidden !important;}" +
        "#sheetbg .qeng{flex:0 0 auto !important;width:28px !important;height:28px !important;border-radius:8px !important;background:rgba(255,255,255,0.08) !important;border:1px solid rgba(255,255,255,0.18) !important;display:flex !important;align-items:center !important;justify-content:center !important;margin-top:1px !important;color:#ffffff !important;position:relative !important;z-index:2 !important;}" +
        "#sheetbg .qeng svg{width:16px !important;height:16px !important;stroke:#ffffff !important;fill:none !important;display:block !important;position:relative !important;z-index:10 !important;opacity:1 !important;visibility:visible !important;}" +
        "#sheetbg .qeng svg path,#sheetbg .qeng svg rect,#sheetbg .qeng svg line{stroke:#ffffff !important;fill:none !important;opacity:1 !important;}" +
        "#sheetbg .qgapt{font-size:11px !important;color:#c9d1d9 !important;line-height:1.4 !important;flex:1 !important;min-width:0 !important;overflow:hidden !important;text-overflow:ellipsis !important;white-space:nowrap !important;display:block !important;}" +
        "#sheetbg .qgapt b{color:#f0f6fc !important;font-weight:800 !important;margin-right:4px !important;}" +
        "#sheetbg .cutchip{font-size:8.5px !important;font-weight:800 !important;color:#58a6ff !important;background:rgba(41,128,185,0.2) !important;border:1px solid rgba(41,128,185,0.4) !important;border-radius:4px !important;padding:1px 6px !important;margin-right:4px !important;}" +
        "#sheetbg .agechip{font-size:8px !important;font-weight:800 !important;border-radius:4px !important;padding:1px 6px !important;}" +
        "#sheetbg .agechip.Chronic{color:#ff7b72 !important;background:rgba(192,57,43,0.2) !important;}" +
        "#sheetbg .agechip.Recurring{color:#ffa657 !important;background:rgba(211,84,0,0.2) !important;}" +
        "#sheetbg .agechip.Fresh{color:#d29922 !important;background:rgba(243,156,18,0.2) !important;}" +
        "#sheetbg .viewall{display:inline-flex !important;align-items:center !important;gap:6px !important;font-size:11px !important;font-weight:800 !important;color:#58a6ff !important;cursor:pointer !important;margin-top:6px !important;}" +
        "#sheetbg .engchip{display:inline-flex !important;align-items:center !important;gap:5px !important;font-size:11px !important;font-weight:700 !important;color:#c9d1d9 !important;background:rgba(255,255,255,0.04) !important;border:1px solid rgba(255,255,255,0.08) !important;border-radius:8px !important;padding:4px 10px !important;}" +
        "#sheetbg .engchip b{color:#58a6ff !important;font-weight:800 !important;margin-left:3px !important;}" +
        "#sheetbg .thtags{display:flex !important;flex-wrap:wrap !important;gap:6px !important;}" +
        "#sheetbg .thtag{font-size:11px !important;font-weight:700 !important;color:#ff7b72 !important;background:rgba(192,57,43,0.15) !important;border:1px solid rgba(192,57,43,0.3) !important;border-radius:8px !important;padding:4px 10px !important;}" +
        "#sheetbg .qcgrid{display:flex !important;gap:10px !important;}" +
        "#sheetbg .qcst{flex:1 !important;background:rgba(255,255,255,0.03) !important;border:1px solid rgba(255,255,255,0.08) !important;border-radius:12px !important;padding:9px !important;text-align:center !important;}" +
        "#sheetbg .qcl{font-size:9px !important;font-weight:800 !important;text-transform:uppercase !important;color:#8b949e !important;}" +
        "#sheetbg .qcv{font-size:15px !important;font-weight:800 !important;color:#f0f6fc !important;margin-top:2px !important;}" +
        "#sheetbg .shlink{margin-top:12px !important;font-size:12px !important;font-weight:800 !important;color:#58a6ff !important;background:rgba(31,78,120,0.25) !important;border:1px solid rgba(31,78,120,0.4) !important;border-radius:12px !important;padding:11px 12px !important;text-align:center !important;cursor:pointer !important;}" +
        "html,body{overflow-x:hidden !important;}";
        ".costrow>*{background:transparent !important;}" +
        ".costgraph,.cdcol,.cdwrap,.cdrvi,.cdvn,.cdthr .thtag,.costlegend{background:rgba(3,36,58,.5) !important;border-color:rgba(255,255,255,.08) !important;}" +
        ".costgraph,.cdcol,.cdwrap,.costlegend{border:1px solid rgba(255,255,255,.08) !important;border-radius:18px !important;padding:12px 14px !important;}" +
        ".cdcol{border-left:1px solid rgba(255,255,255,.08) !important;}" +
        ".cdh{color:#0070B9 !important;}" +
        ".cdlead,.cdrvi,.cdrvi b,.cdthreats,.pers,.pers b,.costlegend,.costformula,.thtag{color:#dbe8f7 !important;}" +
        ".cdrvi.big .cdvn{background:#C0392B !important;color:#fff !important;}" +
        ".cdrvi .cdvn{background:rgba(192,57,43,.28) !important;color:#fff !important;}" +
        ".cdthr .thtag{background:rgba(7,48,74,.42) !important;border:1px solid rgba(255,255,255,.1) !important;}" +
        ".costlegend,.pers,.cdwrap{border-top:1px solid rgba(255,255,255,.08) !important;}" +
        "#cost svg text[fill='#323a46'],#cost svg text[fill='#6b7280'],#cost svg text[fill='#9aa3b0']{fill:#dbe8f7 !important;}" +
        "#cost svg path[stroke='#dbe1ea'],#cost svg line[stroke='#dbe1ea']{stroke:rgba(255,255,255,.14) !important;}";
    }

    document.head.appendChild(style);
    watchImpactModal();

  }

  window.addEventListener("load", function () {
    window.setTimeout(isolate, 120);
  });
})();
</script>`;

    if (html.includes("</body>")) {
      return html.replace("</body>", isolationScript + "</body>");
    }

    return html + isolationScript;
  }
}
