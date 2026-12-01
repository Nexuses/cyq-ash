# CyQ Widgets — Platform & Data Reference

Working reference for the redesign. Built from reading the code and running every widget at `localhost:4205/widgets` (2026-11-06).

## 1. What the platform is

**CyQ ("Cyber Quotient")** is a cyber-posture assessment product. An org answers yes/no/partial audit **controls** (questions) per security **technology**. Each control is scored, tagged (ATT&CK tactic, kill-chain phase, exposure, threat, 3R, effort, skill, cost...), and rolled up into widgets for executives (CISO/board) and operators (engineers).

Pitch line used in the UI: *"Just as a person has an IQ, your cyber has a Quotient."* Headline score: **CyQ 49/100, "Needs Improvement", target ~93 "Leading"**.

### Scope hierarchy (drives the SCOPE dropdown on most widgets)

| Domain | Controls | Technologies (controls) |
|---|---|---|
| Network Security | 1096 | NGFW 404, SWG 113, Routers & Switches 88, Wireless 85, IPS 83, VPN 83, NAC 65, SD-WAN 64, Microsegmentation 58, Anti-Malware 53 |
| Identity & Access | 818 | Active Directory 530, IAM 288 |
| Application Security | 453 | WAF 317, AppSec 136 |
| Endpoint Security | 256 | Endpoint Protection 256 |
| Security Operations | 221 | SIEM/SOC 158, Vulnerability Mgmt 63 |
| Data Security | 192 | DataSec 192 |
| Email Security | 89 | Email Gateway 89 |
| **Total** | **3125** | 19 technologies |

Headline numbers: **3125 controls · 1252 open gaps (score 0) · 190 open critical gaps · 999.5–2512 man-days (varies by widget) · ₹10.39 Cr / $2.06M opex + $9.66M capex**.

## 2. Architecture

- **Angular 20 standalone app**, Tailwind + SCSS, `lucide-angular`, `xlsx`. Single route: `/widgets` (`src/main.ts`).
- Shell: `LayoutComponent` = `SidebarComponent` (big nav, mostly non-functional in this demo) + `HeaderComponent` (Administrator / What's New / bell / Help) + animated `HourglassBackgroundComponent` + `RiskDotGridComponent`.
- `WidgetsPageComponent` (`src/components/widgets/widgets-page.component.ts`) holds the **widget registry** (32 entries) and a searchable picker dropdown. One widget renders at a time.
- **No backend.** `mock-api.interceptor.ts` intercepts every `http://localhost:8000/executive-dashboard/*` call and returns data from `src/assets/mock-executive-data.json` (~158k lines, 21 endpoint payloads).
- Other bundled data: `hitlist-data.ts`, `remediation-planner-data.ts`, `remediation-roadmap-data.ts`, `excel-effort-map.ts`, `excel-exec-voice-database.ts`, `excel_bubbles_data.json`.
- `src/assets/excel-masters/*.xlsx` — 10 Network Security master workbooks (the source of truth). Only used as fallback when the 3R mock is missing.
- `src/assets/dashboards/*.html` — legacy standalone HTML dashboards; widgets #29/#30 embed slices of `CyQ_Executive_v60 (1).html` via `SourceWidgetViewerComponent`. The Coverage Matrix also has an HTML original.
- Design tokens: background `#000a12` / near-black, primary blue `#0070B9`, light text `#f5f7fb`, muted `#9bb5ce`. Risk palette: green `#10b981`, ambers `#FAAF00/#FA9200/#FA7900`, reds `#FC826A/#E64809/#BA2525`.

## 3. The data model (Excel master workbook, per technology)

Each `CyQ_<Tech>_Master_FINAL.xlsx` has these sheets, keyed by **Control ID** (e.g. `CyQ-NGFW-ARCH-01`):

| Sheet | Key fields |
|---|---|
| FINAL Display | Question, Impact Statement, Evidence Category, **Placement** (Perimeter/Internal/All...), Vendor, Classifier (`Firewall › Perimeter`), **Config Category** |
| FINAL SCORE | **Score** (yes=1 / no=0, partial 0.25–0.75), Auditee Weightage, **Likelihood** (H/M/L=3/2/1), **Impact** (H/M/L), **Risk Band** (Impact×Likelihood → Low/Medium/High/Critical), Tag Width, Blast Radius, Compliance Breadth |
| FINAL Tags | Feature, Control Type (Technology/Process/Policy), **Detect Capability**, **Enforce Policy**, **CyQ quotient**, **Exposure**, **Kill-Chain**, **ATT&CK Tactic**, **Threat Coverage**, **3R membership** (Resistance/Resilience/Readiness), KEV match, gating rule |
| EFFORT TAGS | Work Sub-category (+ code A1, B2...), **Skill** L1/L2/L3, **Effort Band** Light/Moderate/Project, Capex/Opex flags & $ |
| Vendor Remediation | Per-vendor (Palo Alto, FortiGate, Check Point, Cisco, Sophos, Juniper, SonicWall) recommendation, GUI path, CLI command, refs, training video |
| Content Database | **Executive Voice**, **Operational Voice**, **CISO Voice**, MITRE/exposure threat impact text, Highlight/Lowlight, Tactic/Technique IDs, Remediation Why-It-Matters / Risk Averted, process & policy templates, auditor voice |
| FINAL JUSTIFICATION | "Why" for every tag + compliance justifications |
| FINAL COMPLIANCE | CIS vendor benchmark refs + ISO 27001/27002, NIST CSF 2.0, 800-53, 800-41, 800-207, CIS v8.1, COBIT, SOC 2, PCI-DSS 4.0.1, SWIFT CSCF |

**Derived concepts used everywhere**
- **Risk removed / Partial / Unmitigated** = score 1 / 0.25–0.75 / 0.
- **Open gap** = control with score 0.
- **Priority quadrant** = Risk (High/Critical vs Low/Medium) × Effort (Light vs Moderate/Project): ⚡ Quick Wins (106 gaps), ◎ Big Bets (448), 🫗 Low-Hanging (288), 🗓 Backlog (410).
- **Free to fix vs Needs budget** = gaps with zero capex/opex vs those needing spend.
- **3R** = Resistance (prevent), Resilience (contain/recover), Readiness (hardening/governance).

## 4. Widget catalogue (32)

`#` = position in picker. Endpoint = mock key under `/executive-dashboard/`.

### A. Headline / executive posture

| # | Widget | Visual | What it represents | Data |
|---|---|---|---|---|
| 0 | **3 R's combined dashboard** | CyQ shield score + 3 waffle grids + tech pie + "battery" drilldown | Overall CyQ score (49 → target 93) and Resistance/Resilience/Readiness split into removed/partial/unmitigated %; per-technology share of each R | `3r-threat-posture` (rows per tech with effective/coverage per R, summaryCards, cyqScore, targetScore) |
| 1 | **Threat Exposure** (default) | Sunburst "Exposure Map" (kill-chain ring + ATT&CK tactic ring), tech contribution, Adversary→Internet Edge→Lateral Spread→Impact Zone flow | Coverage 47% / Risk 53% across kill-chain phases & tactics; coverage by zone | `threat-exposure` |
| 2 | **UKC (Unified Kill Chain)** | 18-phase matrix in 3 cycles (In / Through / Out) | Defence coverage % per UKC phase (e.g. Recon 75%, Weaponization 0%, Objectives 100%) | `unified-kill-chain` |
| 3 | **Impact × Likelihood** | 3×3 bubble matrix | Count of open risk per impact/likelihood cell; "Act now" top-right vs "Watch" bottom-left; click for detail panel with executive voice | `excel_bubbles_data.json`, exec-voice DB |
| 4 | **Cost of Doing Nothing** | What-if dial + compounding line chart (Do nothing vs Your plan) | Risk compounding 12.5%/qtr (→150% in 12 mo) if 190 open critical gaps stay open; tied to CISA KEV + ATT&CK techniques (top: T1190) | `cost-of-doing-nothing` (bands, kev_items, mitre summary) |
| 5 | **Priority — Where to focus** | Risk × Effort grid with 4 quadrants, tabs Overall / By engine / By work | Open gaps per quadrant (99 / 455 / 283 / 415) to sequence work | `priority-focus` |
| 6 | **Live threats — matched to our gaps** | Radar sweep, Threat Board / Hit List, 4-stage funnel, Match×Exposure verdict grid | 385,524 known vulns → 821 in env → 318 exploitable (KEV/EPSS) → 200 exposed; verdicts ACT 37 / ATTEND 66 / WATCH 58 / MONITOR 39; CVE dossiers, Excel export | `threat-radar`, `hitlist-data.ts` |

### B. Planning, cost & resourcing

| # | Widget | Visual | What it represents | Data |
|---|---|---|---|---|
| 7 | **Remediation planner** | Worksheet + Dashboard tabs; editable Bill of Work table | Gaps × man-days × L1/L2/L3 day-rates → cost; currency switch (INR/USD/EUR/GBP), Benchmark vs Custom rates, Capex BOM, team capacity | `remediation-planner-data.ts` |
| 8 | **The Mobilisation Plan** | Two cards: "Do now" vs "Needs budget" | In-house: 661 md, cuts 73% of open risk, 962 gaps, L1/L2/L3 split, top gaps; budget: $15k items | `mobilisation-plan` |
| 9 | **Risk removed vs residual** | Stacked bar + effort cards | Controls by score band and man-days to close | `risk-removed-residual` |
| 11 | **Roadmap by effort** | 4 stat cards | Man-days, gaps, cost (₹) per quadrant; total 2512 md | `roadmap-by-effort` |
| 19 | **Open risk by capability — free vs budget** | Split cards + segmented bars by Detect Capability | 70% free (878 gaps, 307 md, $0 capex) vs 30% budget (374 gaps, 641 md, $6.7M capex, $1.3M/yr opex) | `detect-capability-summary`, `open-gaps` |
| 20 | **Executive Gap Analysis** | Verdict + 3 cost tiers + burn-down | Autonomous (31% risk cut, $0) / Opex approval (47%) / Capex; priority split per tier | `open-gaps` |
| 21 | **Operational Gap Analysis** | Domain tree + verdict + cost/priority/effort/skill/config-category panels | Same as #20 for engineers, with skill and config-category effort | `open-gaps` |
| 29 | **What we can do now** (legacy HTML) | Card | In-house fixes from the v60 HTML | `CyQ_Executive_v60 (1).html` |
| 30 | **What needs budget** (legacy HTML) | Card | Budget items, "cuts a further 39%" | same |

### C. Gap inventory & work

| # | Widget | Visual | What it represents | Data |
|---|---|---|---|---|
| 18 | **Open gaps** | Org summary + domain/tech tree + filterable gap list | All 1252 gaps with quadrant, effort, opex/capex, guidance, vendor GUI/CLI, compliance; Excel export | `open-gaps` (each gap: id, domain, tech, configCategory, opVoice, manDays, skill, opex, capex, quadrant, severity, vendors[], cli, gui, compliances, scoreGain...) |
| 22 | **Remediation roadmap** | Domain tree + effort filter (Light 1197 / Moderate 45 / Project 10) + prioritized list | Sequenced fixes with CLI & GUI steps, skill, compliance; Excel export | `remediation-roadmap-data.ts` |

### D. Posture breakdowns (bar lists, "pass rate" = score-1 controls / total)

| # | Widget | Breaks posture down by | Data |
|---|---|---|---|
| 10 | **Per-technology contribution** | Tornado: each tech's share of domain, achieved vs unrealized, removed/partial/unmitigated | `per-technology-contribution` |
| 12 | **Control-type mix** | Donut: Technology 2734 (87%) / Process 306 / Policy 85 | `control-type-mix` |
| 13 | **Config-category posture** | Config category (Access & Identity, Hardening, Logging & SOC...) | `config-category-posture` |
| 14 | **Feature posture** | Feature (Logging, RBAC, Backup, SIEM...) | `feature-posture` |
| 15 | **Threat category coverage** | Threat (Unauthorized Access, Ransomware, Phishing, DDoS...) | `threat-category-coverage` |
| 16 | **Exposure surface** | Boundary (Internet-facing, Egress, East-West, Management plane...) | `exposure-surface` |
| 17 | **Enforce policy tag coverage** | Policy codes (DET-LOG, PRO-AAU, PRO-HRD, RCV-BCK, GOV-OWN...) | `enforce-policy-coverage` |
| 23 | **Classifier tag breakdown** | Treemap: Technology/Process/Policy × Prevent/Detect/Recover | derived |
| 24 | **Defense Role tag mix** | Donut: Preventive 59%, Detective 24%, Telemetry 10%, Recovery 5%, Responsive 2% | derived |
| 25 | **CyQ quotient tag distribution** | Radar: Efficacy, Foundation, Visibility, Leverage, Depth | `cyq-quotient-posture` |
| 26 | **ATT&CK tactic tag coverage** | 12 tactics TA0043…TA0010 with gaps, %, rating (Low/Moderate/Solid/Strong) | derived |
| 27 | **Skill / persona tag distribution** | Donut: L1 23% / L2 50% / L3 27% of 1252 gaps | derived |

### E. Framework matrix

| # | Widget | What it represents |
|---|---|---|
| 28 | **CyQ Coverage & Score Matrix** | MITRE ATT&CK / D3FEND / Mitigations / Data Components / DAO / SIEM vs EDR / Detection Chains tabs. Technique tiles colour-coded by score; headline Overall 48%, ATT&CK 48%, D3FEND 49%... |

Bar-list widgets #13–17 have a Technology/Domain toggle and an icon per row that opens a per-tech contribution breakdown.

## 5. Things I noticed (worth fixing in the redesign)

1. **Numbers disagree across widgets.** Total effort is 999.5 md (Open gaps), 2512 md (Roadmap), 1742 md (`risk-removed-residual` JSON) and 5476.5 / 13224 md (Risk removed widget as rendered). "Do now" is 661 md / 73% (Mobilisation) vs 1525 md / 78% (legacy card). Each widget computes on its own instead of from one shared dataset.
2. **Legacy "What we can do now" shows impossible values**: engine risk cut 985%, 325%, 208%.
3. **Risk removed vs residual** renders "Partial Mitigation 0 man-days" and 2794 controls while the payload says 924 partial / 3125 total.
4. **Currency mix**: ₹ (Roadmap), $ (Open gaps, Mobilisation), switchable (Planner).
5. **Scope labels are inconsistent**: "All Domains" vs "ALL" vs "All Domains (Enterprise)" vs "Next-Gen Firewall" defaults.
6. Exposure-surface / enforce-policy categories contain near-duplicates ("Management plane", "Management-Control Plane", "Management/Control Plane").
7. Sidebar shows ~25 nav items that go nowhere in this demo.
8. Several widget files are very large (impact-likelihood 9.4k lines, threat-radar 7k), with data inlined in components.
