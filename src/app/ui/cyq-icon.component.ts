import { ChangeDetectionStrategy, Component, Input, ViewEncapsulation, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * CyQ animated icon set. Rules: DESIGN.md §7.
 * 24×24, stroke 1.75, round caps/joins, currentColor.
 * Parts with class "a" carry the icon's signature animation, which plays when the
 * nearest `.cq-anim-host` ancestor is hovered/focused, or always when [loop]="true".
 */
const ICONS: Record<string, { svg: string; motion: string }> = {
  dashboard: { motion: 'pop', svg: '<rect x="3.5" y="3.5" width="7" height="9" rx="2"/><rect class="a" x="13.5" y="3.5" width="7" height="5" rx="2"/><rect x="13.5" y="11.5" width="7" height="9" rx="2"/><rect class="a" x="3.5" y="15.5" width="7" height="5" rx="2"/>' },
  shield: { motion: 'draw', svg: '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.4 7.5 9.5 4.4-1.1 7.5-4.9 7.5-9.5V6L12 3Z"/><path class="a" pathLength="1" d="m8.8 12.2 2.2 2.2 4.4-4.6"/>' },
  radar: { motion: 'spin', svg: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5" opacity=".55"/><g class="a"><path d="M12 12 18 6"/><path d="M12 3.5A8.5 8.5 0 0 1 18 6L12 12Z" fill="currentColor" stroke="none" opacity=".18"/></g><circle cx="15.5" cy="9.2" r="1" fill="currentColor" stroke="none"/>' },
  target: { motion: 'ping', svg: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle class="a" cx="12" cy="12" r="1.6" fill="currentColor"/>' },
  alert: { motion: 'shake', svg: '<path d="M10.3 4.2 3.2 17a2 2 0 0 0 1.7 3h14.2a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z"/><g class="a"><path d="M12 9.5v4"/><circle cx="12" cy="16.6" r=".6" fill="currentColor"/></g>' },
  flame: { motion: 'flicker', svg: '<path class="a" d="M12 21c3.6 0 6.5-2.6 6.5-6.2 0-3.4-2.4-5.4-3.6-8.3-.8 1.9-1.6 2.9-3 3.6.2-2.7-.9-5-2.9-7.1-.4 3.6-4.5 6-4.5 11.3C4.5 18 8 21 12 21Z"/><path d="M12 21c-1.6 0-2.8-1.2-2.8-2.8 0-1.8 1.6-2.6 2.2-4.2.9 1 3.4 2.2 3.4 4.3 0 1.5-1.2 2.7-2.8 2.7Z" opacity=".6"/>' },
  bolt: { motion: 'flicker', svg: '<path class="a" d="M13 3 5 13.5h6L10.5 21 19 10h-6L13 3Z"/>' },
  clock: { motion: 'tick', svg: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12V7.5"/><path class="a" d="M12 12l3.2 2"/>' },
  coins: { motion: 'bounce', svg: '<ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5"/><path d="M3.5 11v4c0 1.4 2.5 2.5 5.5 2.5"/><g class="a"><ellipse cx="15.5" cy="13" rx="5" ry="2.3"/><path d="M10.5 13v3.8c0 1.3 2.2 2.3 5 2.3s5-1 5-2.3V13"/></g>' },
  users: { motion: 'pop', svg: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8"/><g class="a"><circle cx="16.8" cy="9" r="2.5"/><path d="M16 14.3c2.4-.2 4.1 1.4 4.6 3.9"/></g>' },
  grid: { motion: 'pop', svg: '<rect x="3.5" y="3.5" width="5" height="5" rx="1.4"/><rect class="a" x="9.5" y="3.5" width="5" height="5" rx="1.4"/><rect x="15.5" y="3.5" width="5" height="5" rx="1.4"/><rect class="a" x="3.5" y="9.5" width="5" height="5" rx="1.4"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.4"/><rect class="a" x="15.5" y="9.5" width="5" height="5" rx="1.4"/><rect x="3.5" y="15.5" width="5" height="5" rx="1.4"/><rect class="a" x="9.5" y="15.5" width="5" height="5" rx="1.4"/><rect x="15.5" y="15.5" width="5" height="5" rx="1.4"/>' },
  funnel: { motion: 'drip', svg: '<path d="M4 5h16l-6 7.2V18l-4 2v-7.8L4 5Z"/><circle class="a" cx="12" cy="9" r="1" fill="currentColor" stroke="none"/>' },
  layers: { motion: 'lift', svg: '<path d="m12 4 8.5 4.3L12 12.6 3.5 8.3 12 4Z"/><path class="a" d="m3.5 12.2 8.5 4.3 8.5-4.3"/><path class="a" d="m3.5 16 8.5 4.3 8.5-4.3" opacity=".6"/>' },
  activity: { motion: 'draw', svg: '<path class="a" pathLength="1" d="M3 12h4l2.5-6 5 12L17 12h4"/>' },
  bug: { motion: 'wiggle', svg: '<rect class="a" x="7.5" y="7.5" width="9" height="12" rx="4.5"/><path d="M9.5 7.6a2.5 2.5 0 0 1 5 0M12 11v8M4 13h3.5M16.5 13H20M5 8.5l2.8 1.6M19 8.5l-2.8 1.6M5 19l2.8-1.8M19 19l-2.8-1.8"/>' },
  lock: { motion: 'bounce', svg: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path class="a" d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor"/>' },
  network: { motion: 'ping', svg: '<rect x="9" y="3.5" width="6" height="5" rx="1.4"/><rect x="3.5" y="15.5" width="6" height="5" rx="1.4"/><rect x="14.5" y="15.5" width="6" height="5" rx="1.4"/><path class="a" d="M12 8.5v3.5M6.5 15.5V12h11v3.5"/>' },
  app: { motion: 'pop', svg: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 8.5h17"/><path class="a" d="m9.5 12.5-2 2 2 2M14.5 12.5l2 2-2 2"/>' },
  database: { motion: 'lift', svg: '<ellipse cx="12" cy="6" rx="7" ry="2.7"/><path d="M5 6v12c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7V6"/><path class="a" d="M5 12c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7"/>' },
  mail: { motion: 'lift', svg: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path class="a" d="m4 7 8 6 8-6"/>' },
  monitor: { motion: 'pop', svg: '<rect x="3.5" y="4.5" width="17" height="11.5" rx="2.2"/><path d="M9 20h6M12 16v4"/><path class="a" d="m9.4 10.3 1.8 1.8 3.5-3.6"/>' },
  fingerprint: { motion: 'draw', svg: '<path d="M6.3 17.5c.9-1.6 1.2-3.3 1.2-5.5a4.5 4.5 0 0 1 9 0c0 1.3-.1 2.5-.3 3.6"/><path class="a" pathLength="1" d="M12 12c0 3.3-.8 6-2.3 8.3M14.6 18.5c-.3.8-.6 1.5-1 2.2M3.8 14c.3-.7.4-1.4.4-2.1a7.8 7.8 0 0 1 13.6-5.2M20 11.5c.1 1.3 0 2.8-.3 4.3"/>' },
  eye: { motion: 'blink', svg: '<path d="M2.8 12S6 5.5 12 5.5 21.2 12 21.2 12 18 18.5 12 18.5 2.8 12 2.8 12Z"/><circle class="a" cx="12" cy="12" r="3"/>' },
  sun: { motion: 'spin', svg: '<circle cx="12" cy="12" r="4"/><g class="a"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g>' },
  moon: { motion: 'wiggle', svg: '<path class="a" d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/>' },
  bell: { motion: 'ring', svg: '<g class="a"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2Z"/></g><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>' },
  search: { motion: 'pop', svg: '<circle class="a" cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>' },
  settings: { motion: 'spin', svg: '<g class="a"><path d="M10.3 3.5h3.4l.5 2.4 1.7 1 2.3-.8 1.7 3-1.8 1.6v2l1.8 1.6-1.7 3-2.3-.8-1.7 1-.5 2.4h-3.4l-.5-2.4-1.7-1-2.3.8-1.7-3 1.8-1.6v-2L3.9 9.1l1.7-3 2.3.8 1.7-1 .7-2.4Z"/></g><circle cx="12" cy="12" r="2.8"/>' },
  menu: { motion: 'pop', svg: '<path d="M4 7h16M4 12h16"/><path class="a" d="M4 17h10"/>' },
  close: { motion: 'spin', svg: '<g class="a"><path d="M6 6l12 12M18 6 6 18"/></g>' },
  'chevron-right': { motion: 'nudge', svg: '<path class="a" d="m9.5 6 6 6-6 6"/>' },
  'chevron-down': { motion: 'drop', svg: '<path class="a" d="m6 9.5 6 6 6-6"/>' },
  'arrow-up-right': { motion: 'nudge', svg: '<g class="a"><path d="M7 17 17 7M9 7h8v8"/></g>' },
  expand: { motion: 'nudge', svg: '<g class="a"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></g>' },
  refresh: { motion: 'spin', svg: '<g class="a"><path d="M20 11a8 8 0 0 0-14.3-4.6L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.6l1.7-2.1M20 20v-4.5h-4.5"/></g>' },
  sparkle: { motion: 'twinkle', svg: '<path class="a" d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5Z"/><path d="M18.5 15.5c.3 1.6 1 2.3 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.2 2.2-.9 2.5-2.5Z"/>' },
  wrench: { motion: 'wiggle', svg: '<path class="a" d="M14.7 6.3a4 4 0 0 0 4.9 5.2l-8.4 8.4a2.1 2.1 0 0 1-3-3l8.4-8.4a4 4 0 0 0-1.9-2.2Z"/><path d="M14.5 3.6a4.3 4.3 0 0 1 5.9 5.9"/>' },
  gauge: { motion: 'swing', svg: '<path d="M4 17a8 8 0 1 1 16 0"/><path class="a" d="M12 17l3.8-5.2"/><circle cx="12" cy="17" r="1.4" fill="currentColor"/>' },
  route: { motion: 'draw', svg: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path class="a" pathLength="1" d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>' },
  calendar: { motion: 'pop', svg: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><rect class="a" x="7" y="12.5" width="3.5" height="3.5" rx=".8" fill="currentColor" stroke="none"/>' },
  logout: { motion: 'nudge', svg: '<path d="M14 4.5H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7"/><g class="a"><path d="M11 12h9.5M17 8.5l3.5 3.5-3.5 3.5"/></g>' },
  book: { motion: 'lift', svg: '<path d="M4.5 5.5A2 2 0 0 1 6.5 3.5H19v14H6.5a2 2 0 0 0-2 2v-14Z"/><path class="a" d="M4.5 19.5a2 2 0 0 0 2 2H19v-4"/>' },
  filter: { motion: 'nudge', svg: '<path d="M4 6.5h16M7 12h10"/><path class="a" d="M10 17.5h4"/>' },
  check: { motion: 'draw', svg: '<path class="a" pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/>' },
  copy: { motion: 'lift', svg: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/><path class="a" d="M15.5 8.5V6.2a1.7 1.7 0 0 0-1.7-1.7H6.2a1.7 1.7 0 0 0-1.7 1.7v7.6c0 .94.76 1.7 1.7 1.7h2.3"/>' },
  download: { motion: 'drop', svg: '<g class="a"><path d="M12 4v10.5M7.5 10.5 12 15l4.5-4.5"/></g><path d="M4.5 16.5v1.8c0 1.2 1 2.2 2.2 2.2h10.6c1.2 0 2.2-1 2.2-2.2v-1.8"/>' },
  terminal: { motion: 'blink', svg: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="m7.5 9.5 3 2.5-3 2.5"/><path class="a" d="M12.5 15h4"/>' },
  ticket: { motion: 'wiggle', svg: '<path class="a" d="M4 8.2V6.5c0-.55.45-1 1-1h14c.55 0 1 .45 1 1v1.7a2.3 2.3 0 0 0 0 4.6v1.7a2.3 2.3 0 0 0 0 4.6v.4c0 .55-.45 1-1 1H5c-.55 0-1-.45-1-1v-.4a2.3 2.3 0 0 0 0-4.6v-1.7a2.3 2.3 0 0 0 0-4.6Z"/><path d="M14.5 6v12" stroke-dasharray="1.5 2"/>' },
  globe: { motion: 'spin', svg: '<circle cx="12" cy="12" r="8.5"/><g class="a"><ellipse cx="12" cy="12" rx="3.6" ry="8.5"/></g><path d="M3.5 12h17"/>' },
  key: { motion: 'wiggle', svg: '<circle cx="8" cy="12" r="3.8"/><path class="a" d="M11.8 12H20.5M17.5 12v3M20 12v2"/>' },
  server: { motion: 'pop', svg: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><circle class="a" cx="8" cy="7.5" r=".9" fill="currentColor"/><circle class="a" cx="8" cy="16.5" r=".9" fill="currentColor"/><path d="M12 7.5h4.5M12 16.5h4.5"/>' },
  cloud: { motion: 'lift', svg: '<path class="a" d="M7.5 18.5h9.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7.5 18.5Z"/>' },
  'trend-up': { motion: 'draw', svg: '<path class="a" pathLength="1" d="m3.5 16.5 5.5-5.5 4 4 7-7.5"/><path d="M15 7.5h5v5"/>' },
  'trend-down': { motion: 'draw', svg: '<path class="a" pathLength="1" d="m3.5 7.5 5.5 5.5 4-4 7 7.5"/><path d="M15 16.5h5v-5"/>' },
  info: { motion: 'pop', svg: '<circle cx="12" cy="12" r="8.5"/><g class="a"><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/></g>' },
  pie: { motion: 'spin', svg: '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12V3.5Z"/><g class="a"><path d="M15 3.9A8.6 8.6 0 0 1 20.1 9H15V3.9Z"/></g>' },
  bars: { motion: 'pop', svg: '<path d="M4 20.5h16"/><rect class="a" x="5.5" y="11" width="3" height="7" rx="1"/><rect class="a" x="10.5" y="6" width="3" height="12" rx="1"/><rect class="a" x="15.5" y="13.5" width="3" height="4.5" rx="1"/>' },
  scan: { motion: 'drip', svg: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path class="a" d="M6.5 9h11"/>' },
};

@Component({
  selector: 'cq-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'cq-icon',
    '[class.ci-loop]': 'loop',
    '[attr.data-motion]': 'motion',
    '[attr.aria-hidden]': 'label ? null : "true"',
    '[attr.role]': 'label ? "img" : null',
    '[attr.aria-label]': 'label || null',
    '[style.--ci-size.px]': 'size',
  },
  template: `<svg viewBox="0 0 24 24" [innerHTML]="markup"></svg>`,
  styles: [`
    .cq-icon { display: inline-flex; width: var(--ci-size, 18px); height: var(--ci-size, 18px); flex: none; color: inherit; }
    .cq-icon svg { width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; overflow: visible; }
    .cq-icon .a { transform-box: fill-box; transform-origin: center; }

    @keyframes ci-pop { 0%,100% { transform: scale(1); } 45% { transform: scale(.82); } 70% { transform: scale(1.08); } }
    @keyframes ci-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
    @keyframes ci-spin { to { transform: rotate(360deg); } }
    @keyframes ci-ping { 0% { transform: scale(1); } 40% { transform: scale(1.7); opacity: .4; } 100% { transform: scale(1); opacity: 1; } }
    @keyframes ci-shake { 0%,100% { transform: translateY(0); } 25% { transform: translateY(-1.5px); } 50% { transform: translateY(1px); } 75% { transform: translateY(-.5px); } }
    @keyframes ci-flicker { 0%,100% { transform: scale(1); opacity: 1; } 20% { transform: scale(1.06,.94); opacity: .7; } 40% { transform: scale(.96,1.05); } 60% { opacity: .85; } }
    @keyframes ci-tick { from { transform: rotate(0); } to { transform: rotate(360deg); } }
    @keyframes ci-bounce { 0%,100% { transform: translateY(0); } 40% { transform: translateY(-2.5px); } 70% { transform: translateY(.6px); } }
    @keyframes ci-drip { 0% { transform: translateY(-2px); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(7px); opacity: 0; } }
    @keyframes ci-lift { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-1.8px); } }
    @keyframes ci-wiggle { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-12deg); } 75% { transform: rotate(10deg); } }
    @keyframes ci-blink { 0%,100% { transform: scaleY(1); } 45% { transform: scaleY(.1); } }
    @keyframes ci-ring { 0%,100% { transform: rotate(0); } 15% { transform: rotate(14deg); } 35% { transform: rotate(-12deg); } 55% { transform: rotate(8deg); } 75% { transform: rotate(-4deg); } }
    @keyframes ci-nudge { 0%,100% { transform: translate(0,0); } 50% { transform: translate(2px,-1px); } }
    @keyframes ci-drop { 0%,100% { transform: translateY(0); } 50% { transform: translateY(2px); } }
    @keyframes ci-twinkle { 0%,100% { transform: scale(1) rotate(0); } 50% { transform: scale(.75) rotate(45deg); } }
    @keyframes ci-swing { 0% { transform: rotate(-70deg); } 60% { transform: rotate(12deg); } 100% { transform: rotate(0); } }

    .cq-icon .a { --ci-anim: none; }
    .cq-icon[data-motion="draw"] .a { stroke-dasharray: 1; stroke-dashoffset: 0; }
    .cq-icon[data-motion="bell"] .a, .cq-icon[data-motion="ring"] .a { transform-origin: 50% 10%; }
    .cq-icon[data-motion="swing"] .a, .cq-icon[data-motion="tick"] .a { transform-box: view-box; transform-origin: 12px 17px; }
    .cq-icon[data-motion="tick"] .a { transform-origin: 12px 12px; }
    .cq-icon[data-motion="spin"] .a { transform-box: view-box; transform-origin: 12px 12px; }

    .cq-anim-host:hover .cq-icon .a, .cq-anim-host:focus-visible .cq-icon .a, .cq-icon.ci-loop .a, .cq-icon.ci-play .a {
      animation-duration: 900ms; animation-timing-function: var(--cq-ease, ease); animation-iteration-count: 1;
    }
    .cq-icon.ci-loop .a { animation-iteration-count: infinite; }
    .cq-anim-host:hover [data-motion="pop"] .a, .cq-icon.ci-loop[data-motion="pop"] .a { animation-name: ci-pop; }
    .cq-anim-host:hover [data-motion="pop"] .a:nth-of-type(2n) { animation-delay: 90ms; }
    .cq-anim-host:hover [data-motion="draw"] .a, .cq-icon.ci-loop[data-motion="draw"] .a { animation-name: ci-draw; }
    .cq-anim-host:hover [data-motion="spin"] .a, .cq-icon.ci-loop[data-motion="spin"] .a { animation-name: ci-spin; animation-timing-function: linear; }
    .cq-icon.ci-loop[data-motion="spin"] .a { animation-duration: 2.6s; }
    .cq-anim-host:hover [data-motion="ping"] .a, .cq-icon.ci-loop[data-motion="ping"] .a { animation-name: ci-ping; }
    .cq-icon.ci-loop[data-motion="ping"] .a { animation-duration: 1.8s; }
    .cq-anim-host:hover [data-motion="shake"] .a, .cq-icon.ci-loop[data-motion="shake"] .a { animation-name: ci-shake; }
    .cq-anim-host:hover [data-motion="flicker"] .a, .cq-icon.ci-loop[data-motion="flicker"] .a { animation-name: ci-flicker; }
    .cq-anim-host:hover [data-motion="tick"] .a, .cq-icon.ci-loop[data-motion="tick"] .a { animation-name: ci-tick; }
    .cq-icon.ci-loop[data-motion="tick"] .a { animation-duration: 4s; animation-timing-function: steps(12); }
    .cq-anim-host:hover [data-motion="bounce"] .a { animation-name: ci-bounce; }
    .cq-anim-host:hover [data-motion="drip"] .a, .cq-icon.ci-loop[data-motion="drip"] .a { animation-name: ci-drip; }
    .cq-icon.ci-loop[data-motion="drip"] .a { animation-duration: 1.6s; }
    .cq-anim-host:hover [data-motion="lift"] .a { animation-name: ci-lift; }
    .cq-anim-host:hover [data-motion="wiggle"] .a { animation-name: ci-wiggle; }
    .cq-anim-host:hover [data-motion="blink"] .a, .cq-icon.ci-loop[data-motion="blink"] .a { animation-name: ci-blink; }
    .cq-icon.ci-loop[data-motion="blink"] .a { animation-duration: 3.5s; }
    .cq-anim-host:hover [data-motion="ring"] .a, .cq-icon.ci-loop[data-motion="ring"] .a { animation-name: ci-ring; }
    .cq-icon.ci-loop[data-motion="ring"] .a { animation-duration: 2.4s; }
    .cq-anim-host:hover [data-motion="nudge"] .a { animation-name: ci-nudge; }
    .cq-anim-host:hover [data-motion="drop"] .a { animation-name: ci-drop; }
    .cq-anim-host:hover [data-motion="twinkle"] .a, .cq-icon.ci-loop[data-motion="twinkle"] .a { animation-name: ci-twinkle; }
    .cq-icon.ci-loop[data-motion="twinkle"] .a { animation-duration: 2.2s; }
    .cq-anim-host:hover [data-motion="swing"] .a, .cq-icon.ci-play[data-motion="swing"] .a { animation-name: ci-swing; }

    @media (prefers-reduced-motion: reduce) {
      .cq-icon .a { animation: none !important; }
    }
  `],
})
export class CyqIconComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private static cache = new Map<string, SafeHtml>();

  @Input({ required: true }) name!: string;
  @Input() size = 18;
  @Input() loop = false;
  @Input() label = '';

  get motion(): string {
    return ICONS[this.name]?.motion ?? 'pop';
  }

  get markup(): SafeHtml {
    const cached = CyqIconComponent.cache.get(this.name);
    if (cached) return cached;
    // Static, trusted markup from the ICONS table above (never user input).
    const html = this.sanitizer.bypassSecurityTrustHtml(ICONS[this.name]?.svg ?? ICONS['target'].svg);
    CyqIconComponent.cache.set(this.name, html);
    return html;
  }
}

export const CQ_ICON_NAMES = Object.keys(ICONS);
