# Widget build contract

Every placeable widget is **one row of the client's widget sheet** ("Final Selection"). It renders the
design the client selected for that row. Per the client meeting, "selected" fixes the **data
representation** (layout, chart type, information flow), not colours, fonts or icons: those follow the
portal look (dark glass panels, soft radii, sentence-case titles, light-blue figures; tokens in
`src/styles/cyq-design-system.css`).

## The pieces

| Piece | File | Owner |
| --- | --- | --- |
| Widget type, family list | `src/app/widgets/widget.model.ts` | lead only |
| Registry (merges the groups) | `src/app/widgets/registry/index.ts` | lead only |
| Your group's widgets | `src/app/widgets/registry/group-<a|b|c|d>.ts` | that group |
| Card frame | `src/app/widgets/widget-card.component.ts` | lead only |
| Cross-widget links | `src/app/widgets/links/<family>.links.ts` | the family's group |
| Pages, shell, tokens | `src/app/pages/`, `src/app/shell/`, `src/styles/` | lead only |

## Adding a widget

1. **Pick the component** that renders the selected design:
   - `D1` → `src/app/dashboard/widgets/` · `D2` → `src/app/dashboard-2/widgets/` · `D3` → `src/app/dashboard-3/widgets/`.
   - **Old design selected** → use the D2 version (it keeps the old layout) in dark mode.
   - **Two designs selected** → your brief says which one to build.
2. **One sheet row, one widget.** Most designs are composites (one component shows several sheet rows).
   Add `@Input() part: 'all' | '<a>' | '<b>' … = 'all'` to the component and wrap each section in
   `@if (part === 'all' || part === '<a>')`. `'all'` must keep today's output unchanged.
   In a single part, drop headings the card already shows (the card title is the sheet name).
3. **Links between widgets.** When the sheet says a row "changes based on" another row, the state lives
   in a root service in `src/app/widgets/links/<family>.links.ts` (signals), e.g.
   ```ts
   @Injectable({ providedIn: 'root' })
   export class ThreeRLinks {
     readonly r = signal<'Resistance' | 'Resilience' | 'Readiness'>('Resistance');
     readonly tech = signal<string | null>(null);
   }
   ```
   The source widget writes it on click; the follower reads it. Replace the component's local signal
   with the service's, so the composite (`part: 'all'`) still works. Set `linkedTo` on the follower:
   `'Follows <source widget name>'`.
4. **Register it** in your group file:
   ```ts
   {
     id: 'cyq-3r-1-os',            // sheet code, lower-case. No code? '<family code>-<short-slug>', e.g. 'cyq-cdn-2-why'
     code: 'CyQ-3R-1-OS',          // exact sheet code; omit when the sheet has none
     name: 'Overall score',        // sheet name, tidied (sentence case)
     family: '3 R Combined Dashboard',   // must match a FAMILIES name
     summary: 'CyQ score out of 100 and how far it is from Leading',  // one client-facing line
     icon: 'gauge',                // a cq-icon name (see src/app/ui/cyq-icon.component.ts)
     size: { w: 4, h: 7 },         // width must be 4 (⅓), 6 (½), or 12 (full) columns; h in 40px rows (+12px gap)
     minSize: { w: 4, h: 5 },
     component: ScoreHeroComponent, inputs: { part: 'score' },
     source: 'D1',                 // code-only
   }
   ```
   Pick `size` so the widget fits its content at that size on a 1440px screen (builder column ≈ 80px).

## Layout widths

Horizontal span is fixed to **three tiers** on the 12-column grid:

| Columns | Span | Use |
| --- | --- | --- |
| 4 | ⅓ width | KPI-style, narrow widgets |
| 6 | ½ width | Standard charts and tables |
| 12 | Full width | Maps, wide composites |

Use `snapCol()` from `src/app/pages/builder-layout.ts` when adding or resizing. The widget dashboard sets **min-height** from `size.h` so rows align without empty gaps; builder height stays flexible.

## Look

- Tokens only (`var(--cq-*)`), no raw colours. Use `var(--cq-r-card)`, `var(--cq-r-inner)`, `var(--cq-r-chip)`, `var(--cq-r-pill)` for corners.
- Card titles are sentence case (`var(--cq-text-title)`); mono caps only for eyebrows and data labels (`var(--cq-text-label)` / `var(--cq-text-data)`). Figures use `var(--cq-figure)` or semantic tones.
- Pie/donut labels belong **outside** the slice with leader lines (`src/app/ui/viz/pie-callouts.ts`); use a compact legend for thin slices.
- Works at phone width (card ≈ 340px wide) and at its builder size; reduced motion respected.
- **Copy is client-facing** (CLAUDE.md rule 7): no "legacy", "D1/D2/D3", "old design", "mock", "payload", version tags or file names on screen.
- **Never change the data** (CLAUDE.md rule 1).

## Checking your work

- `npx tsc -p tsconfig.app.json --noEmit` must pass; keep the build green (other people share the dev server).
- Dev server: http://localhost:4220 (already running; don't start another).
- `http://localhost:4220/widget/<id>?w=1100` (wide), `?w=360` (phone), `?w=<w*92-12>&h=<h*52-12>` (its builder size).
- In the browser, open **your own tab** and pass its tabId to every call; don't touch other tabs.
- No `console.error` from your widgets; links work (click the source, the follower updates).
