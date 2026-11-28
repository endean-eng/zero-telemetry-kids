# M-03 Module Design Record: Hay Bale Seriation (`src/games/hay-bale-seriation.js`)

* **Track:** Montessori Sensorial (`M-03`)
* **Target Age:** 3-6 yrs (2-Stage Progression: Guided 4-Tier & Free 5-Tier Seriation)
* **Module File:** `src/games/hay-bale-seriation.js`
* **Governing Architecture:** `AGENTS.md`, `ADR-003` (`src/palette.js`), `ADR-004` (Module Design Record Boundary)

---

## 1. Current Design Contract (Living Spec)
* **World Frame:** Unified `1000 x 560` SVG (`preserveAspectRatio="xMidYMid meet"`) with wide bleed backdrop and `getScreenCTM()` single-`pointerId` drag projection.
* **Isolation of Quality:** Alternates between uniform-finish **Hay Bales** (`ZTK_PALETTE.SUN_YELLOW` + `ZTK_PALETTE.SOIL_BROWN` twine) and **Excavator Buckets** (`ZTK_PALETTE.PUMPKIN_ORANGE` + `#334155` trim) across rounds; all pieces within a round share identical colors so seriation relies strictly on physical dimensions.
* **Dimensional Staircase (`W_k / W_{k+1} >= 1.25`):**
  * **Stage 1 (4 Guided Tiers):** `[(268, 66), (208, 60), (152, 54), (102, 48)]` stacking upward from deck datum `y = 448` to `y = 220` with dashed pyramid silhouettes and active-tier highlight. Auto-promotes after `3` completed rounds.
  * **Stage 2 (5 Free-Stack Tiers):** `[(284, 62), (228, 56), (176, 50), (128, 46), (86, 42)]` stacking from `y = 448` to `y = 192` onto a bare flatbed deck with zero silhouette guides.
* **Ergonomic Staging & Column Drop:** Unstacked pieces are center-aligned along `cx = 730` in a guaranteed non-sorted vertical column (`108`-unit pitch in Stage 1; `86`-unit pitch in Stage 2) with non-overlapping `max(w + 36, 152) x 78` invisible hit-rects. Any drop inside the left flatbed column `[75, 475] x [110, 488]` evaluates against `nextExpectedRank` with wobble + spoken Control of Error on premature smaller pieces.

---

## 2. Rejected Approaches & Design Postmortems (DO NOT RE-IMPLEMENT)
* **Bottom Horizontal Staging Tray Beneath the Flatbed:** Rejected because stacking 5 vertical tiers (`256` world units) plus flatbed wheels (`64` units) plus top HUD (`88` units) leaves insufficient vertical headroom in `560` world units for a bottom tray without squashing the bales into thin pancakes. Side-by-side layout (flatbed left `cx = 275`, vertical staging yard right `cx = 730`) preserves full 1:1 visual proportions and generous headroom on 20:9 mobile landscape screens.
* **Allowing Arbitrary Out-of-Order Stacking (Inverted Pyramid / Tower Collapse):** Rejected because permitting a small bale to lock onto the bottom deck and then collapsing the whole tower on a later drop introduces a punitive reset failure mode that violates ZTK non-punitive ergonomics. Immediate tier-level wobble feedback (`"Look for a wider one to put underneath first!"`) delivers authentic Montessori Control of Error without destroying prior progress.
* **Per-Tier Rainbow Color Coding:** Rejected because assigning distinct `ZTK_PALETTE` hues to each bale size converts a dimensional seriation exercise into a color-memorization shortcut, violating Montessori Isolation of Quality.
