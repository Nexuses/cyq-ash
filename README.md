# CyQ widget review

A single page for reviewing the redesigned CyQ widgets with the client. For every widget in the client's widget sheet (`CyQ Dashboard WIDGETS.xlsx`, "Final Selection"), it shows:

- **Left:** the old (current, dark) widget.
- **Right:** the design selected for it in the sheet.

The sheet sets each widget's name, widget ID (e.g. `CyQ-3R-1-OS`) and final selection. The selection deck (`CYQ_WIdgets.pptx`) gives the picture of each design: **Deck slide N** opens it (`src/assets/deck/sNN.jpg`).

Every widget is the real, interactive Angular component with the real data. They are copied unchanged from `cyq-widgets-redesign-main` (old widgets, Dashboard 1/2/3); none of them are screenshots. The sheet's D1 / D2 / D3 are the deck's labels: D1 = Dashboard 1 (`src/app/dashboard/`), D2 = Dashboard 2 (`dashboard-2/`), D3 = Dashboard 3 (`dashboard-3/`).

## How the right-hand panel is chosen

| Sheet selection | Right panel |
| --- | --- |
| One new design (D1, D2 or D3) | That design. |
| Old design | Default tab: **Dark design · new style** (the D2 version of the same layout, light by default). Second tab: **Dark design · as selected**. A banner says the dark one was chosen. |
| Two designs (e.g. "OLD D / D3") | A tab for each, new design first. When the pair is Old + D2, the D2 tab stands in for the new-style copy. |
| No selection (only Risk × effort) | Tabs for the options on the slide (D2 first). |

Decisions where the sheet needed interpreting (agreed 2026-11-25):
- **Remediation Planner · Benchmark vs custom** says D1, but only the old and D2 versions exist: shown as **D2**.
- **Live threats · Hit list** says D3: shown as D3's highest-priority CVE list.
- **Cost of Doing Nothing · Trajectory** asks for D3's top band and graph with the old/D2 options: shown as **D3 and D2 tabs** with a note; no combined widget is built.

Some widgets have no slide in the deck (the Hit List view and the Priority view switch); their sidebar number shows "–". When a slide shows only one panel or tab of a bigger widget, the panes open the whole widget, click that tab and scroll to that panel.

The **Light / Dark** switch in the right pane's header shows the new designs in either theme; the choice is kept as you move between widgets. It is hidden on **Dark design · as selected**, which is always the current dark widget.

Sidebar dots: green = selected, amber = dark design selected, purple = two selected, dashed = not selected yet. Click the legend to filter. Search also matches widget IDs. `j` / `k` move to the next / previous widget. Links are shareable (`?w=<id>`).

## Where things live

- `src/app/compare/compare.catalog.ts`: every widget from the sheet (name, ID, selection, deck slide) and which component renders each design. **Edit this to change a selection.**
- `src/app/compare/compare.model.ts`: the rules in the table above.
- `src/app/compare/widget-stage.component.ts`: renders one design in its theme, fits wide widgets to the pane, and jumps to the focused tab or panel.
- `src/app/compare/compare-page.component.ts`: sidebar, split view and deck-slide viewer.
- `src/components/widgets/`: old widgets. `src/app/dashboard*/`: options D1, D2 and D3 (these files are copied from the main repo and left unchanged).

## Run

```bash
npm install --legacy-peer-deps
npx ng serve --port 4210
```

## Deploy (Vercel)

`vercel.json` is already set: build `npm run build`, output `dist/cyq-portal/browser`, SPA rewrites.
