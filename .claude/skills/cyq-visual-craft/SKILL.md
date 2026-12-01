---
name: cyq-visual-craft
description: Use for ANY UI work on the CyQ dashboards (new widget, redesign, visual polish, icons, charts, Dashboard 3). Turns text-heavy security data into visual-first widgets that feel like a premium cyber console without looking like generic "AI slop". Read before writing or reviewing any widget template or style.
---

# CyQ Visual Craft — visual-first widgets without AI slop

Companion to `DESIGN.md` (tokens, type, icons, motion) and `CLAUDE.md` (hard rules).
DESIGN.md says *what the system is*; this skill says *how to turn a data point into a visual* and *how to avoid the tells of generic AI UI*.
Also consult the installed skills `redesign-existing-projects` (audit checklist) and `high-end-visual-design` when polishing.

Sources this is distilled from: the Impeccable anti-pattern catalogue (pbakaus/impeccable), the wystack AI-slop catalogue, Leonxlnx/taste-skill, Hallmark, and SOC dashboard practice (persona-specific views, few actionable KPIs, visuals only where a table can't show the insight).

## 1. The core rule

**Every visual element must encode data or state. If you delete it and the reader loses no information, it was slop.**

Glass, glow, icons and motion are allowed — the client asked for an "AI-powered console" feel — but only when they *mean* something:

| Element | Allowed when it… | Slop when it… |
|---|---|---|
| Glass / blur | separates an elevated layer (card over canvas, drawer over page, AI-insight callout) | is on every nested box ("cards on cards") |
| Glow | marks live, critical, selected or "act now" state | is the default look of everything |
| Gradient | encodes a continuous scale (risk heat, coverage, flow volume) | is decoration, or fills headings/metrics as gradient text |
| Icon | identifies a technology, domain, severity, verdict or action | sits above every heading as a decorative circle ("iconitis") |
| Sparkline / micro-chart | plots real values from the payload with a hover readout | is a fake squiggle with no data |
| Animation | explains (draws a value, reveals a change, signals live data) | loops for attention, or bounces |

## 2. Data point → visual recipes

Pick the recipe by the *shape* of the data, not by habit.

| Data shape | Visual | CyQ primitive |
|---|---|---|
| Single score vs target | radial gauge with target tick | `cq-viz-ring` |
| Part of a whole (n of total) | waffle / dot-matrix of 100 units, or segmented meter | `cq-viz-dots`, `cq-viz-meter` |
| Split into 3–5 categories | segmented meter with labelled segments; donut only if ≤5 | `cq-viz-meter` |
| Ranking (techs, domains) | horizontal bars sorted, with the tech glyph as the row marker | `cq-viz-bar-row` |
| Two-sided split (free vs budget, removed vs open) | diverging / tornado bar | `cq-viz-meter` (two segments) |
| Trend / projection over time | area line with points and hover readout | `cq-viz-spark` |
| Funnel / narrowing | tapered flow band with stage pills | (widget-level SVG) |
| Matrix (impact × likelihood, risk × effort) | 3×3 or 2×2 grid, bubble area = volume | (widget-level SVG) |
| Coverage per stage / phase | row of filled "tanks" or arc segments, colour = band | `cq-viz-tank` |
| Status of many items | dot grid coloured by verdict/severity | `cq-viz-dots` |
| A finding the reader should act on | AI-insight callout: one sentence computed from the data + the number that proves it | `cq-insight` |
| A long list (gaps, CVEs) | top 5 as visual rows (severity bar, tech glyph, effort pill) + "show all" in the drawer | `cq-viz-bar-row` |

Rules:
- **Text is the caption, not the content.** Lead with the visual; the sentence explains it.
- Replace bullet lists with icon rows: tech glyph · label · micro-meter · value.
- Every number has a unit and a comparison (of total, vs target, Δ, % kept).
- Max **one hero number per widget**. Supporting numbers are smaller and sit next to their visual.
- Insights must be *computed* from the payload (e.g. "Closing the 106 Quick Wins removes 9% of open risk in 168 man-days"). Never write insight copy that the data doesn't support.

## 3. Banned patterns (AI tells) and the CyQ replacement

Typography
- Gradient text on headings or metrics → solid `--cq-text`; accent only on one keyword at most.
- Monospace everywhere as "tech theatre" → mono only for IDs, axes, data labels (DESIGN.md §4).
- All-caps eyebrow above every block → use eyebrows only for section labels; card titles are sentence case.

Colour
- Purple→blue gradient as decoration, cyan-on-black "cyberpunk" defaults, neon glow everywhere → violet accent is the *brand*, used for selection/emphasis; risk uses the semantic scale only.
- Gray text on coloured backgrounds → tint text toward the background or use `--cq-text`.
- Pure #000 / #fff → tokens (`--cq-bg`, `--cq-surface-solid`).

Layout
- Cardocalypse / cards on cards → one card per widget; inside, use wells (`--cq-surface-2`) or plain rows, never another bordered card with a shadow.
- Identical icon + heading + paragraph tiles repeated ("side-tab cards") → vary by data: one tile per *category* with its own micro-visual.
- Lazy border accent (thick coloured left border on a rounded card) → a 4px severity *bar* inside a row is fine; a thick border on a card is not.
- Uniform padding everywhere → rhythm: 20px card, 12px wells, 6–8px row gaps.
- Hero-metric template (big number, tiny label, three stats, gradient) everywhere → only the score hero uses it.

Motion
- Bounce / elastic easing → `--cq-ease` deceleration; `--cq-ease-spring` only for a selection pop.
- Animation soup → **one orchestrated entrance per widget** (draw-in or count-up), then stillness. Loops only for live indicators (radar sweep, live dot).
- Animating width/height/margin → animate `transform`, `opacity`, `stroke-dasharray`, `clip-path`.

Interaction & copy
- Every button primary → one primary action per widget max.
- "View all" / "Click here" / "Submit" → verb + object: "Show 1,252 gaps", "Export CVE list".
- Tooltip tours / modals for detail → in-place expand, drawer, or hover readout.
- Empty state as wallpaper → say why it is empty and what to change ("No ACT threats in Email Security — try All domains").

## 4. Icons

- UI icons: `<cq-icon>` (DESIGN.md §7). Technology identity: `<cq-tech-glyph tech="NGFW">` — the client's own technology icons from `src/tech-icons.ts`, recoloured to `currentColor`.
- An icon must label a *thing* (tech, domain, severity, verdict, action). Never as decoration on a heading.
- Animated icons play on hover of their row/card (`.cq-anim-host`) or loop only for live states.
- Avoid cliché metaphors where a more specific one exists (radar for threat intel, route for remediation path, funnel for narrowing).

## 5. "AI-powered console" feel, done honestly

- **Insight callouts** (`cq-insight`): glass layer, animated sparkle glyph, one computed sentence, the proving number in bold, optional action. Max one per widget.
- **Live signals**: pulsing dot only when the data is live/time-bound (threat intel date, ACT verdicts).
- **Scan / sweep** effects only on threat widgets (radar, funnel), never on financial or planning widgets.
- **Cursor light**: card spotlight on hover is fine (system-wide); no extra glow layers per widget.

## 6. Pre-flight checklist (run before calling a widget done)

1. Delete test: does every icon, glow, gradient and animation carry information?
2. Is there exactly one hero number, and does every number have a unit + comparison?
3. Are lists turned into visual rows (glyph + meter + value), with long tails in the drawer?
4. Is the insight sentence computed from the payload, and does it match the visual?
5. No gradient text, no cards-on-cards, no thick side borders, no bounce.
6. Light **and** dark, 375px **and** 1440px, reduced motion: still readable, nothing lost.
7. Hover shows exact values; keyboard can reach every interactive element.
8. Numbers identical to the legacy widget / data service (CLAUDE.md rule 1).
