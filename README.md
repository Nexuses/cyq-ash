# CyQ Dashboard

The CyQ widget dashboard: every widget the client selected, as its own placeable widget, in the
portal's dark look. Users either browse the widget dashboard or build their own on a drag-and-drop
canvas.

- **Widgets:** one per row of the client's widget sheet (`CyQ Dashboard WIDGETS.xlsx`, "Final Selection"),
  named and coded as in the sheet (e.g. `CyQ-3R-1-OS`). Each renders the design the client selected
  for that row. Per the client meeting, a selection fixes the data representation, not the colours or
  fonts; the look follows the portal design (Figma "cyq ui design").
- **Linked widgets:** where the sheet says a widget "changes based on" another (pick an R → the
  sunburst updates → pick a technology → the battery updates), they share state, wherever they sit.
- **Widget dashboard (`/`):** the old dashboard's flow: search, filter by lens, pick a widget group and
  see it full width, or show all.
- **My dashboard (`/builder`):** a 12-column graph-sheet canvas. Drag widgets in from the library (or
  press Add), move them by the header, resize from the corner. The layout is kept in the browser.

## Run

```bash
npm install --legacy-peer-deps
npx ng serve --port 4220
```

Build: `npm run build` (output `dist/cyq-portal/browser`).

## Where things live

- `src/app/widgets/registry/`: every widget (id, sheet code, name, size, component). `index.ts` merges the groups.
- `src/app/widgets/links/`: shared state for linked widgets.
- `src/app/widgets/widget-card.component.ts`: the panel around each widget.
- `src/app/pages/`: widget dashboard, builder (`builder-layout.ts` has the grid maths), single-widget preview.
- `src/app/dashboard*/`, `src/components/widgets/`: the widget implementations (D1, D2, D3 and the original widgets).
- `src/styles/cyq-design-system.css`: tokens. Dark is the default; light comes next.
- `docs/WIDGET_BUILD.md`: how to add or change a widget.

## Status

- Dark mode first. Light mode (dashboard, audit portal, login) comes after.
- Data is the bundled snapshot (`src/assets/mock-executive-data.json`); no backend.
