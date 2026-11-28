# ADR-005: Graduated Cylinder Dimensional Tolerance, Unified SVG Scaling, and Physical Control of Error

* **Status:** Proposed
* **Date:** 2026-11-27
* **Author:** Elijah N. Dean, BSME (`endean-eng` / Dean Innovative Design LLC)
* **Target Specification:** Zero Telemetry Kids (ZTK) Montessori Sensorial Module `M-01`
* **Supersedes / Refines:** Extends ADR-003 (CVD-Safe Luminance-Staircased Palette and Dual-Coding)

---

## 1. Context & Problem Statement
* Adapting the Montessori Knobbed Cylinders apparatus (`M-01: Silo & Pin Cylinder Fit`) to multi-aspect-ratio touchscreens (4:3 tablets, 16:9 desktops, and 20:9 mobile landscape phones) exposes three structural engineering and ergonomic failure modes:
  1. **Cross-Container Dimensional Drift:** In DOM-flexbox layouts where drop targets and draggable tokens scale via independent `vw`/`vh` CSS `clamp()` rules, a cylinder and its matching socket can drift by 10% to 20% in rendered pixel width across viewport breakpoints, destroying visual size-matching fidelity.
  2. **Sub-Ergonomic Narrow Targets:** Authentic dimensional progression requires visually slender pieces (e.g., 44 world units wide vs. 116 units wide). Binding pointer capture strictly to the visible stroke geometry causes high miss-tap rates for 3-to-4-year-old fine motor control.
  3. **Hue-Shortcut Contamination & Opaque Rejections:** Color-coding each cylinder size allows toddlers to solve the puzzle purely by chromatic matching instead of dimensional discrimination, while a generic bounce-back fails to communicate *why* a cylinder did not fit a socket.

## 2. Decision & Governing Mechanics
* **Unified `1000 x 560` SVG World Coordinate Frame:**
  * Render both the foundation socket bench and the staging tray cylinders inside a single `<svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet">` with wide bleed terrain (`x="-500"` to `1500`).
  * Because cylinder width $W_i$ and socket interior aperture $W_i + 4$ share the exact same world transform matrix, dimensional congruence holds identically across every screen aspect ratio.
* **Weber-Ratio Dimensional Staircase & Uniform Round Finish:**
  * Stage 1 isolates single-axis diameter discrimination with constant height ($H = 112$) and monotonic widths (`44`, `64`, `88`, `116`), maintaining a step ratio $W_{i+1} / W_i \ge 1.31$ so adjacent sizes remain unambiguously distinct.
  * Stage 2 introduces simultaneous 2-axis inverse width/height variation (`(44, 134)`, `(66, 108)`, `(90, 86)`, `(116, 66)`), matching Montessori Cylinder Block 3.
  * Every cylinder within a round shares an identical `ZTK_PALETTE` accent finish, enforcing Montessori Isolation of Quality and ensuring 100% CVD-agnostic solvability.
* **Decoupled Invisible Touch Hitbox & Single-Pointer `getScreenCTM()` Projection:**
  * Wrap each draggable cylinder `<g>` with a transparent `120 x 155` world-unit `<rect>` hit-area so narrow cylinders still satisfy preschool touch ergonomics without distorting visual proportions.
  * Map pointer events through `svgEl.getScreenCTM()` while latching a single `pointerId` per drag to preserve palm-rest immunity.
* **Diagnostic Physical Control of Error:**
  * Compute magnetic socket capture radius as:

$$R_{\mathrm{snap}} = \max\left(\frac{W_{\mathrm{socket}}}{2}, 52\right) + 28$$

  * On non-matching socket drops, branch feedback by physical mismatch mode: `cyl.w > socket.w` triggers a bench-rim horizontal rattle (`"Too wide for that spot!"`), while `cyl.w < socket.w` triggers a loose-fit angular wobble (`"Too loose! Try a smaller spot!"`), followed by a smooth non-punitive return to the staging tray.

## 3. Rejected Alternatives & Technical Postmortems (DO NOT RE-IMPLEMENT)
* **Rejected Option 1 (HTML Flexbox Cards with Independent `clamp()` Widths):** Ruled out because separate responsive containers for the foundation row and bottom tray introduce subtle scale ratios between sockets and draggable pieces on compact mobile landscape viewports (`max-height: 520px`), undermining exact visual size comparison.
* **Rejected Option 2 (Per-Size Color Coding):** Ruled out because pairing unique `ZTK_PALETTE` hues to each diameter turns a dimensional discrimination exercise into a duplicate of chromatic sorting (`barn-shape-sort.js` Level 1), violating Montessori Isolation of Quality.
* **Rejected Option 3 (Strict Visual-Bounds Pointer Hitbox):** Ruled out because the narrowest `44`-unit cylinder shrinks below `48 CSS px` on 412px-tall mobile screens, causing toddler drag-initiation failures and accidental drops.

## 4. Consequences & Engineering Trade-Offs
* **Fixed 4-Slot Horizontal Capacity:** Anchoring 4 sockets and 4 staging slots at `196`-unit horizontal pitch inside `1000` world units guarantees zero overlap for the `120`-unit invisible hitboxes (`76`-unit minimum dead-space gap between adjacent hit-rects), but caps single-row socket density at 4-5 cylinders without shrinking the widest `116`-unit silo.
* **Inline SVG Transform State Management:** Driving drag offsets and rim-bump/wobble animations directly on SVG `<g transform="translate(...)">` attributes avoids HTML/SVG coordinate conversion drift at the cost of implementing a small local `requestAnimationFrame` or CSS-transform transition helper inside `src/games/silo-cylinder-fit.js` rather than relying on DOM-only `PointerManager.attachDrag()`.
