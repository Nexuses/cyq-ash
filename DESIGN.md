# CyQ Design System

The single source of truth for how the redesigned CyQ console looks, moves and talks.
Tokens live in `src/styles/cyq-design-system.css`. Icons live in `src/app/ui/cyq-icon.component.ts`.
If something you need is not here, add it here first, then use it.

## 1. Principles

1. **Practical before pretty.** Every visual exists to answer a security question ("how exposed are we", "what do we fix first", "what will it cost"). No decoration without data.
2. **Same data, clearer story.** Numbers come from the existing CyQ dataset unchanged. We may *derive* (sum, filter, ratio) but never invent or alter values.
3. **One number, one source.** Every widget reads from `DashboardDataService`. If two widgets show the same metric, they show the same value.
4. **Calm motion.** Motion explains (draw-in, count-up, hover reveal). It never loops distractingly except for live indicators. All motion respects `prefers-reduced-motion`.
5. **Both themes are first-class.** Design and check every widget in light *and* dark. Never hardcode a colour; use tokens.

## 2. Visual language

References: Sapphire UI (layout, glass cards, violet accent, heatmap), Orion (glow/orb hero), Apple Watch complications (dense micro-charts), dark light-and-shadow cards (glow gradients), Control AI (cyber-console tone).

- **Surface:** frosted glass cards (`.cq-card`) on a flat deep canvas (`--cq-bg`) with one drifting grid layer (`cq-grid-field`) and cursor-reactive light (`cq-grid-glow`). Grid drift: `--cq-grid-drift-dur` (default 32s); slow blue shine sweep: `--cq-grid-shine-dur` (default 14s). No corner aurora washes on the shell.
- **Accent:** violet (`--cq-accent`) for brand, selection and data intensity. Cyan (`--cq-accent-2`) and pink (`--cq-accent-3`) only as secondary glows and chart series.
- **Risk colour is semantic, never decorative:** `--cq-good` (removed / safe), `--cq-low`, `--cq-medium`, `--cq-high`, `--cq-critical`. Use them only to encode risk/severity.
- **Hero card** (`--cq-hero-bg`) stays a deep violet gradient in both themes; it is the one "dark island" on the light theme.

### Logo
Use the client's original CyQ logo (`src/assets/logo.png`, the "CyQ" wordmark with the star on the Q) exactly as supplied. Never redraw, recolour with gradients, or replace it. It is rendered as a CSS mask filled with `currentColor` so it is white in dark mode and ink in light mode. Minimum height 24px; keep clear space equal to the star's height.

## 3. Colour tokens

| Token | Use |
|---|---|
| `--cq-bg`, `--cq-bg-elev` | Page canvas, solid elevated surfaces |
| `--cq-surface`, `--cq-surface-2/3`, `--cq-surface-solid` | Card glass, inset wells, pressed/hover, tooltips |
| `--cq-border`, `--cq-border-strong` | Hairlines, hover borders |
| `--cq-text`, `--cq-text-2`, `--cq-text-3` | Primary, secondary, tertiary text |
| `--cq-accent`, `--cq-accent-strong`, `--cq-accent-soft` | Brand, active state, glow fills |
| `--cq-good/low/medium/high/critical` (+ `-soft`) | Risk & severity encoding |
| `--cq-heat-0 … 4` | Heatmap intensity steps (5 steps, violet) |

Contrast: body text ≥ 4.5:1, metrics and titles ≥ 3:1 in both themes.

## 4. Typography

- **Manrope** for all UI text and metrics. **JetBrains Mono** for data labels, axes, tooltips, IDs (CVE, control IDs), and uppercase eyebrow labels.
- Numbers always use `font-variant-numeric: tabular-nums`.

| Role | Token | Spec |
|---|---|---|
| Greeting / page title | `--cq-text-display` | 600, 26–36px fluid |
| Section title | `--cq-text-h1` | 600, 22px |
| Card title | `--cq-text-title` | 600, 14px, sentence case |
| Body | `--cq-text-body` | 500, 13px |
| Small / helper | `--cq-text-small` | 500, 12px |
| Eyebrow label | `--cq-text-label` | Mono 600, 11px, UPPERCASE, tracking .08em |
| Hero metric | `--cq-text-metric` | 600, 28–38px fluid |
| Secondary metric | `--cq-text-metric-sm` | 600, 22px |
| Data / axis | `--cq-text-data` | Mono 500, 11px |

**Copy rules:** card titles are nouns ("Open gaps", "Threat funnel"), sentence case, no trailing punctuation. Helper text says what the number means in plain words ("of 3,125 controls"). Use the platform's own vocabulary: control, gap, man-days, Quick Wins / Big Bets / Low-Hanging / Backlog, Resistance / Resilience / Readiness, ACT / ATTEND / WATCH / MONITOR.

## 5. Layout & spacing

- 4pt spacing scale `--cq-s1…s10`. Card padding 20px. Grid gap 16px.
- **Desktop ≥ 1280px:** sidebar 236px + 12-column content grid.
- **Laptop 1024–1279px:** collapsed icon sidebar (72px) + 12-column grid.
- **Tablet 640–1023px:** sidebar becomes a drawer; 6-column grid (cards span 3 or 6).
- **Mobile < 640px:** single column, sticky compact top bar, horizontal-scroll chips, tap targets ≥ 40px.
- Radii: card 20, inner well 12, chip 10, pill 999.

## 6. Components

- `.cq-card` — glass card with cursor spotlight (`cqSpotlight` directive sets `--mx/--my`). Add `.is-interactive` when clickable; must also be keyboard focusable (`tabindex="0"`, Enter/Space).
- `.cq-card-head` — icon chip (`.cq-icon-chip` + `cq-icon`) · title · spacer · actions (`.cq-btn`).
- `.cq-btn` (`.is-icon`, `.is-primary`), `.cq-seg` segmented control, `.cq-chip`, `.cq-dot`, `.cq-tooltip`, `.cq-hatch` (remaining/unfilled).
- **Interaction contract:** hover reveals detail (tooltip or highlight), click selects or opens the detail drawer *in place*. Clicking never navigates away or reflows the grid.

## 7. Iconography

All icons are inline SVG from `<cq-icon name="…">`. No icon fonts and no raster icons in new UI.

- 24×24 viewBox, 2px live area padding, **1.75 stroke**, `stroke-linecap: round`, `stroke-linejoin: round`, `fill: none`, colour = `currentColor`.
- Geometric, rounded, consistent optical weight. One accent detail per icon max (e.g. the sweep line of the radar).
- **Animation:** every icon has one signature motion, triggered on hover of its nearest `.cq-anim-host` (cards, buttons, nav items) or permanently with `[loop]="true"` for live indicators only. Duration 600–1200ms, `--cq-ease`. Motion must read as meaning: radar sweeps, shield draws its check, bolt flickers, bell rings, gauge needle swings.
- Sizes: 16 (inline/buttons), 18 (nav), 20 (card chips), 28+ (empty states).

## 8. Motion

| Token | Value | Use |
|---|---|---|
| `--cq-d-fast` | 150ms | Hover colour, press |
| `--cq-d-base` | 250ms | Borders, small moves |
| `--cq-d-slow` | 450ms | Theme change, spotlight, drawers |
| `--cq-d-draw` | 1100ms | Chart draw-in, count-up |
| `--cq-ease` | cubic-bezier(.2,.8,.2,1) | Default |
| `--cq-ease-spring` | cubic-bezier(.34,1.56,.64,1) | Selection pop |

- Page load: cards rise in, staggered 60ms (`.cq-enter` + `--i`).
- Charts draw from 0; metrics count up once.
- Background glows drift slowly and lean toward the cursor (max ±40px parallax).
- `prefers-reduced-motion`: everything resolves instantly; background is static.

## 9. Data visualisation

- Heatmaps: 5 intensity steps `--cq-heat-0…4`, rounded 6px cells, tooltip on hover, legend always shown.
- Progress/split bars: filled segment = solid token colour; remaining = `.cq-hatch`.
- Rings/gauges: 10–12px stroke, round caps, track = `--cq-surface-3`.
- Every chart shows its unit and has a hover tooltip with exact values. Never rely on colour alone: pair it with a label or position.
- Scope: widgets that can be filtered by domain must react to the scope chips; widgets that only exist at enterprise level show an "Enterprise" chip.

## 10. Artwork

AI-generated artwork (via Vercel AI Gateway) is allowed only for the hero/empty states, must suit both themes (sits inside the always-dark hero), and is stored in `src/assets/art/`. Budget: ≤ $1 per generation batch; record cost in the commit message.

## 11. Visual storytelling (Dashboard 3 and onward)

Text is the caption, the visual is the content. Every icon, glow, gradient and animation must encode data or state; if deleting it loses no information, remove it. The full recipe table (data shape → visual), the banned AI-slop patterns with CyQ replacements, and the pre-flight checklist live in the project skill `.claude/skills/cyq-visual-craft/SKILL.md`. Visual primitives live in `src/app/ui/viz/`. Technology identity uses `<cq-tech-glyph>` (the client's own icons from `src/tech-icons.ts`, recoloured to `currentColor`).
