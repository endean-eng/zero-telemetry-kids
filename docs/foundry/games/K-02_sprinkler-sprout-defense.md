# K-02 Module Design Record: Sprinkler Sprouts (`src/games/sprinkler-sprout-defense.js`)

* **Track:** Action & Physics (`K-02`)
* **Target Age:** 3-5 yrs (2-Stage Progression: 2D Coordinate Alignment & Dual-Coded Selective Filtering)
* **Module File:** `src/games/sprinkler-sprout-defense.js`
* **Governing Architecture:** `AGENTS.md`, `ADR-003` (`src/palette.js`), `ADR-004` (Module Design Record Boundary)

---

## 1. Current Design Contract (Living Spec)
* **World Frame & Pointer Mapping:** Unified `1000 x 560` SVG (`preserveAspectRatio="xMidYMid meet"`) with wide-bleed sky/pasture backdrop (`x = -500..1500`) and `getScreenCTM()` 1:1 horizontal pointer tracking for the bottom sprinkler cart (`cartWidth = 136`, `cartHeight = 64`, `cartY = 456`, single-`pointerId` latch + desktop keyboard parity).
* **Counter-Drifting Target Rows:** Two staggered rows (`startY = 148`, `spacingY = 98` in Stage 1 / `104` in Stage 2) drifting in opposite horizontal directions (`rowDirs = [1, -1]`; speeds `[52, 64]` in Stage 1, `[60, 78]` in Stage 2) and bouncing cleanly within `x in [90, 910]`.
* **Stage 2 Luminance-Staircased Triad (`ADR-003`):** Three maximally separated targets spanning the CIE $L^*$ staircase with wide steps (`30.7` and `36.1`) and zero dark-end protanopic crowding:
  * `yellow`: `SUN_YELLOW` (`#fde02e`, $L^* = 89.1$), dark ink `#0f172a`, **5-Point Star** crown & belly emblem, prompt `"Water the YELLOW STAR clouds!"`.
  * `orange`: `PUMPKIN_ORANGE` (`#e66608`, $L^* = 58.4$), dark ink `#0f172a`, **Ribbed Rounded-Square** crown & belly emblem, prompt `"Water the ORANGE SQUARE clouds!"`.
  * `purple`: `PLUM_PURPLE` (`#4e1877`, $L^* = 22.3$), white ink `#ffffff`, **Hexagon** crown & belly emblem, prompt `"Water the PURPLE HEXAGON clouds!"`.
* **Pure White Cloud Bodies & Macro-Silhouettes:** Stage 2 clouds render in pure `#ffffff` with `4px` `#0f172a` outer strokes and clean interior fills (no internal puff seams or belly smiley face clutter), topped by a distinct per-target flower-crown silhouette (`y = -34`) and stamped on the belly (`(0, 4)`) with an oversized (`~30-36` SVG units, `>= 1.5x` emblem scale) color-filled macro-emblem framed by a mandatory `3.5px` `#0f172a` stroke (guaranteeing contrast for `SUN_YELLOW` on `#ffffff`).
* **Dual-Coded Cart Tank & Upward Projectiles:** Stage 2 cart tanks fill with the active target hex (omitting the pale horizontal highlight bar) and stamp `ZTK_DUAL_CUES.renderEmblem(id, textOnFill, 1.45)` at the tank center. Stage 2 droplets use an enlarged upward teardrop (`M0 20 C-14 4, -16 -12, 0 -20 C16 -12, 14 4, 0 20 Z`, `radius: 16`) stamped with an inner `ZTK_DUAL_CUES.renderEmblem(id, textOnFill, 0.8)` at `(0, -2)` so the spray stream above the child's hand continuously reinforces target identity.
* **Mute-First Top-Right Target Medallion:** Anchored as the rightmost child of `.ssd-top-bar` (class `.ssd-target-medallion`, intentionally avoiding `-btn` to bypass `index.html` compact pill padding overrides) inside the existing `110px` desktop / `68px` compact right margin clear of the Dual-Corner Parent Gate. Hidden in Stage 1; visible in Stage 2 (`76x76px` desktop/tablet, `44x44px` under `max-height: 520px`, `#f0f9ff` sky-tinted backdrop with `position: relative` so the pure `#ffffff` miniature cloud pops cleanly), rendering a live miniature `_buildColoredBudCloudSvg(targetColorObj)` (`viewBox="-46 -54 92 84"`). Plays a `1.1s` scale-and-halo attention pulse (`ssd-medallion-pulse`, `18px` peak outer halo) on every Stage 2 wave start, repeats the chime, dual-coded voice prompt, and pulse on tap (`stopPropagation()`), and pairs with tightened compact-landscape `.ssd-top-bar` gap/typography rules so all 4 HUD items stay cleanly inside the `68px` Parent Gate margins down to `844 x 390`.

---

## 2. Rejected Approaches & Design Postmortems (DO NOT RE-IMPLEMENT)
* **Red / Yellow / Purple Stage 2 Triad (`BARN_RED` + `SUN_YELLOW` + `PLUM_PURPLE`):** Rejected because `BARN_RED` ($L^* = 35.6$) and `PLUM_PURPLE` ($L^* = 22.3$) cluster at the bottom of the luminance staircase and collapse to $\Delta L^* = 4.2$ under protanopia. Substituting `PUMPKIN_ORANGE` ($L^* = 58.4$) restores wide, even lightness separation across all CVD regimes and grayscale.
* **Pastel-Tinted Cloud Puffs (`#fee2e2` / `#f3e8ff`) on `#f0f9ff` Sky:** Rejected because near-white tints wash out figure-ground separation against the light sky gradient and force children to squint at small top flower buds while clouds drift at `60-78 u/s`. Pure `#ffffff` clouds with bold `#0f172a` outlines and oversized stroked belly emblems keep silhouette matching effortless in motion.
* **Hue-Only Teardrop Projectiles in Stage 2:** Rejected because identical droplet silhouettes across target waves violate the `ADR-003` "Never Hue Alone" invariant and waste the upward spray stream visible above a toddler's finger when their hand covers the sprinkler cart.
* **Standalone Floating Upper-Right Sky Target Badge:** Rejected in favor of anchoring `.ssd-target-medallion` inside `.ssd-top-bar` (left of the Dual-Corner Parent Gate margin) to guarantee zero occlusion of Row 0 drifting clouds (`y = 148`) on compact mobile landscape viewports (`<= 520px` height).
