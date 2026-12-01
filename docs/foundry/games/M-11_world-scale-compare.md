# M-11 Module Design Record: World Size Compare (`src/games/world-scale-compare.js`)

* **Track:** Montessori Sensorial (`M-11`)
* **Target Age:** 3-6 yrs (3-Stage Manual Progression: Pair Tap, Extremum Group Pick, Scale Seriation)
* **Module File:** `src/games/world-scale-compare.js`
* **Governing Architecture:** `AGENTS.md`, `ADR-003` (`src/palette.js`), `ADR-004` (Module Design Record Boundary), `ADR-006` (Parent Controls & Proficiency Tags)

---

## 1. Current Design Contract (Living Spec)
* **World Frame & Mute-First Ergonomics:** Unified `1000 x 560` inline SVG (`preserveAspectRatio="xMidYMid meet"`). Tagged `requires: ['Tap Only']` with zero audio or reading dependency. Active target (`BIGGER` vs. `SMALLER`) is communicated via a paired **Dual-Circle Relative-Scale Emblem** (solid filled active circle + dashed ghost reference circle) that pulses on mode switches and on wrong taps/drops.
* **Half-Decade Subjectivity Floor (`ratio >= sqrt(10) ~= 3.1623`):** 20-item `SCALE_CATALOG` (`1.0 cm` Ladybug to `1250.0 cm` Barn) excludes elongated skinny outliers and high-variance/toy-ambiguous nouns so linear span, area, and mass stay monotonic.
* **3-Stage Progression (Intentional Toggle Only — Zero Auto-Promotion):**
  * **Stage 1 (Pair Tap):** `2` normalized cards (`ratio >= 5.0`); instruction locked in batches of `3` completed rounds (`3` `BIGGER`, then `3` `SMALLER`).
  * **Stage 2 (Group Pick):** `3` or `4` normalized cards; only the winning extremum must clear all distractors by `>= 3.1623x`, allowing comparable-scale distractors.
  * **Stage 3 (Order Scale):** Drag `3` or `4` cards (all adjacent steps `>= 3.1623x`) into locked left-to-right `Smallest -> Biggest` pedestal slots (order-independent slot locking with single-`pointerId` `getScreenCTM()` projection).
* **Shared-Baseline Scale & Inequality (`<` / `>`) Reveal:** Completed rounds dissolve card frames onto `y = 468`, scale sprites via clamped power-law (`H_i = 232 * (L_i / L_max)^gamma`, `H_min >= 36`), insert mathematically verified `<` or `>` badges (`Stage 1` left-vs-right `<` or `>`; `Stage 2` Winner vs. Distractor cluster `>` or `<`; `Stage 3` transitive `<` chain), and hold for `2400 ms` after morph with tap-to-expedite (`280 ms` double-tap guard).

---

## 2. Rejected Approaches & Design Postmortems (DO NOT RE-IMPLEMENT)
* **True Unclamped Linear Visual Scaling During Reveal:** Rejected because comparing `1.0 cm` (`LADYBUG`) to `1250 cm` (`BARN`) at `1250:1` renders the insect at `< 0.2 px` on a `1000 x 560` canvas, making it invisible on mute. Clamping visual height ratio via power-law exponent `gamma = min(1, ln(232/36) / ln(L_max/L_min))` preserves exact 1:1 linear scaling up to `6.44x` while guaranteeing a crisp `36`-unit floor on extreme pairs.
* **Inserting `<` Between Unseparated Stage 2 Distractors:** Rejected because Stage 2 intentionally permits similar-scale distractors (e.g., `APPLE 8.0 cm` and `MOUSE 10.5 cm`, `1.31x` < `3.1623x`); asserting `APPLE < MOUSE < COW` would violate the `10^0.5` non-subjectivity threshold. Grouping distractors opposite the Winner (`WINNER > [DISTRACTORS]` or `WINNER < [DISTRACTORS]`) guarantees every `<` / `>` symbol on screen represents a `>= 3.1623x` gap.
* **Math Inequalities (`>` / `<`) or Up/Down Arrows as the Primary Pre-Round Prompt:** Rejected for pre-round prompting because 3-year-olds cannot decode abstract `<` / `>` operators a priori and interpret vertical arrows as spatial height (`sky` / `ground`). `<` and `>` are introduced *post-answer* alongside physically scaled sprites where their meaning is self-evident.
* **Automatic Stage Promotion After N Rounds:** Rejected for this module so toddlers mastering Stage 1 binary comparisons are not unexpectedly dropped into 4-card layouts or Stage 3 drag-and-drop seriation without an intentional stage toggle.
