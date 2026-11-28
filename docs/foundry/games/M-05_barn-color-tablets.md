# M-02 Module Design Record: Barn Color Tablets (`src/games/barn-color-tablets.js`)

* **Track:** Montessori Sensorial (`M-02`)
* **Target Age:** 3-6 yrs (2-Stage Progression: Color Box 2 & Color Box 3)
* **Module File:** `src/games/barn-color-tablets.js`
* **Governing Architecture:** `AGENTS.md`, `ADR-003` (`src/palette.js` + `ZTK_DUAL_CUES`), `ADR-004` (Module Design Record Boundary)

---

## 1. Current Design Contract (Living Spec)
* **World Frame:** Unified `1000 x 560` SVG (`preserveAspectRatio="xMidYMid meet"`) with wide bleed backdrop and `getScreenCTM()` single-`pointerId` drag projection; every tablet `<g>` carries an invisible `148 x 136` world-unit hit-rect.
* **Stage 1 (Color Box 2 — Chromatic Pairing):** `4` shuffled wooden-framed tablets per round drawn from all `6` canonical `ZTK_CORE_COLORS`, paired to `4` gabled barn stalls (`216`-unit pitch) with mandatory `ZTK_DUAL_CUES.renderEmblem()` overlays, `#ffffff` interior stall doors (protecting `PLUM_PURPLE` `#4e1877` contrast), and spoken color naming. Auto-promotes after `3` completed rounds.
* **Stage 2 (Color Box 3 — Single-Hue Luminance Grading):** `5` precomputed monochromatic swatches per round across `4` hue families (`blue`, `red`, `green`, `purple`) anchored directly on `ZTK_PALETTE` tokens (`#0b74ba`, `#a51826`, `#24cc78`, `#4e1877`) and spaced by `dL* ~ 16-18`. Ordered light-to-dark along a `5`-slot barn ledge (`176`-unit pitch) guided by a Sun (`LIGHT`) to Moon (`DARK`) grayscale rail. Emblems are omitted under ADR-003's Montessori Isolation-of-Difficulty exception because single-hue lightness grading is 100% invariant under all dichromacies and achromatopsia.
* **Directional Control of Error:** Stage 2 mismatches branch between `"That one is lighter! Try closer to the sun!"` and `"That one is darker! Try closer to the moon!"` with `audioApi.playGentleThud()` and non-punitive return to the staging tray.

---

## 2. Rejected Approaches & Design Postmortems (DO NOT RE-IMPLEMENT)
* **Including a Yellow or Orange Monochromatic Darkening Ramp in Stage 2:** Rejected because darkening high-value yellow (`#fde02e`, `L* = 89.1`) into `L* = 25-45` induces a perceptual hue shift into muddy olive-brown, breaking the single-hue light-to-dark mental model.
* **7-Step Classical Wooden Color Box 3 Layout on Mobile:** Rejected because placing 7 side-by-side draggable wooden tablets inside `1000` world units compresses individual targets below ergonomic preschool touch bounds on 412px-tall mobile landscape screens. Five steps (`176`-unit pitch) retain generous `148 x 136` world-unit hitboxes and unmistakable `dL* >= 16` separation.
* **Runtime HSL Lightness Interpolation:** Rejected because uniform HSL `L` steps yield uneven CIE `L*` perceptual gaps across blue, green, and red channels and risk drifting away from canonical `ZTK_PALETTE` anchor hexes.
