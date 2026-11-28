# M-04 Module Design Record: Grain Cart Spindles (`src/games/grain-cart-spindles.js`)

* **Track:** Montessori Numeracy (`M-04`)
* **Target Age:** 3-6 yrs (2-Stage Progression: Meet Zero & Shuffled Spindle Box)
* **Module File:** `src/games/grain-cart-spindles.js`
* **Governing Architecture:** `AGENTS.md`, `ADR-003` (`src/palette.js`), `ADR-004` (Module Design Record Boundary)

---

## 1. Current Design Contract (Living Spec)
* **World Frame:** Unified `1000 x 560` SVG (`preserveAspectRatio="xMidYMid meet"`) with wide bleed backdrop and `getScreenCTM()` single-`pointerId` bi-directional dragging (`trough <-> cart` and `cart <-> cart`).
* **Differentiation from `L-02` (`tractor-harvest-count.js`):** Displays `4` (Stage 1, monotonic `0` first) or `5` (Stage 2, shuffled `0` position) coupled numbered grain carts simultaneously with an **exact supply pool** (`S = sum(targets)`, `6 <= S <= 10`).
* **Concept of Zero (`0` Bin):** Dropping any item into the `0` cart triggers a gentle horizontal rim-bounce, `audioApi.playGentleThud()`, and `"Zero means empty! Leave zero empty!"`, returning the item to the supply trough. Stage 1 includes a subtle dashed `"EMPTY"` watermark; Stage 2 removes it.
* **Self-Correcting Control of Error:** Non-zero carts permit overfilling (up to `6` visible fanned items) and allow dragging items back out. When the supply trough reaches `0` remaining items, an exact match celebrates and rolls the train off-screen; any mismatch highlights overfilled (`PUMPKIN_ORANGE`) and underfilled (`SKY_BLUE`) placards with a spoken transfer hint (`"Cart X has too many, and Cart Y needs more! Move one over!"`) without ever resetting progress.

---

## 2. Rejected Approaches & Design Postmortems (DO NOT RE-IMPLEMENT)
* **Hard-Capping Non-Zero Carts at `cart.target` During Dragging:** Rejected because rejecting drops the instant `count === target` turns `M-04` into a near-duplicate of `tractor-harvest-count.js` (`L-02`) and eliminates the core Montessori Spindle Box insight—discovering by remainder that overfilling one compartment leaves too few spindles for another.
* **Spawning `0-9` Full Classical Spindle Box (`45` Spindles) on Screen:** Rejected because `45` draggable SVG items inside `1000 x 560` world space cannot meet the `>= 96 x 96 CSS px` preschool touch target floor and creates overwhelming visual clutter on mobile landscape viewports. Capping rounds at `4-5` carts and `6-10` exact items preserves full Spindle Box remainder math at toddler-safe scale.
* **Requiring a Separate "Check Answer" Button:** Rejected because 3-to-4-year-olds routinely forget to press a submit button after emptying the supply trough; evaluating automatically whenever `poolCount === 0` keeps the loop frictionless while still supporting live placard taps for spoken counts.
