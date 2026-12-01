# CyQ Dashboard — project rules

Angular 20 standalone app. A cyber-posture console for CyQ ("Cyber Quotient").

## Read first
- **`DESIGN.md` is mandatory.** Every UI change follows it: tokens, type scale, icon rules, motion, light + dark.
- `docs/WIDGET_REFERENCE.md` explains every widget and data point.
- **UI work:** load the project skill `cyq-visual-craft` (`.claude/skills/cyq-visual-craft/SKILL.md`) — data-to-visual recipes, banned AI-slop patterns, pre-flight checklist.

## Hard rules
1. **Never change the data.** Values come from `src/assets/mock-executive-data.json` (and the bundled `*-data.ts` files). Derive, don't edit or invent.
2. **All new dashboard metrics go through `src/app/core/dashboard-data.service.ts`** so totals match everywhere.
3. **No raw colours or font stacks in components.** Use `var(--cq-*)` tokens from `src/styles/cyq-design-system.css`. Add a token there (and document it in DESIGN.md) if one is missing.
4. **Icons:** only `<cq-icon>` from `src/app/ui/cyq-icon.component.ts`. New icons follow DESIGN.md §7 (24 grid, 1.75 stroke, round, one signature animation).
5. **Every widget works in light and dark, at 375px and 1440px, and with reduced motion.** Check all four before calling it done.
6. Clicks open detail in place (drawer/tooltip); they never navigate away.
7. **All on-screen copy is client-facing.** The dashboards are presented to the end client: never show words like "client widgets", "legacy", "rebuilt", "modernised", "same data", internal version tags (v60, v35, v42), "payload", "mock" or file/database names. Code comments may say anything.

## Layout
This repo is the **CyQ widget dashboard** product: every widget the client selected (one per row of the client's widget sheet, `CyQ Dashboard WIDGETS.xlsx`), in the portal look (Figma "cyq ui design"), dark mode first.
- `/` widget dashboard (the old dashboard's flow: lens filter, pick a widget group, see it full width).
- `/builder` drag-and-drop dashboard builder (12-column graph-sheet canvas, layout kept in the browser).
- `/widget/:id?w=<px>&h=<px>` one widget at a given size, for checking.
- **`docs/WIDGET_BUILD.md` is the contract for adding or changing a widget.** Read it before touching `src/app/widgets/`.
- `src/app/dashboard*/` and `src/components/widgets/` were copied from the earlier repos and are now owned here: edit them freely (e.g. to add a `part` input).

## Commands
- Dev: `npx ng serve --port 4220`
- Build: `npm run build` (output `dist/cyq-portal/browser`)
- Deploy: Vercel (`vercel.json`: output `dist/cyq-portal/browser`).

## Secrets
`AI_GATEWAY_API_KEY` lives in `.env.local` (git-ignored). Never print it or commit it.
