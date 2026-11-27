<!-- Target Path: docs/decisions/ADR-004_2026-11-27_Top-Down-Joystick-Steering-And-Bulldozer-Physics.md -->
# ADR-004: Top-Down Fixed Virtual Joystick Steering, Inertia Decay, and Anti-Pinning Bulldozer Physics

* **Status:** Implemented
* **Date:** 2026-11-27
* **Author:** Elijah N. Dean, BSME (`endean-eng` / Dean Innovative Design LLC)
* **Target Specification:** Zero Telemetry Kids (ZTK) Action & Physics Module `K-05`
* **Supersedes / Refines:** Extends ADR-003 (CVD-Safe Luminance-Staircased Palette and Dual-Coding)

---

## 1. Context & Problem Statement
* Prior `Action & Physics` modules (`K-01` through `K-04`) use 1D horizontal sliding, whole-screen tap timing, or discrete left/right foot pedals. Introducing a top-down 2D vehicle pushing game (`K-05: Quarry Dozer Push`) creates three distinct human-factors and rigid-body physics failure modes for 3-to-6-year-old players on touchscreens:
  1. **Control-Frame Inversion & Palm-Rest Hijacking:** Standard top-down tank controls invert left/right perception whenever the vehicle faces downward, and floating multi-touch joysticks fail when a toddler's right palm rests on the screen or their left thumb drifts past the bezel ring.
  2. **Wall/Corner Pinning Soft-Locks:** In top-down pushing games with hard rectangular walls, pushing a round object flush against an edge makes it geometrically impossible for a front-mounted blade to get behind the object, creating an unrecoverable frustration state.
  3. **Flat-Blade Squirting & Abrupt Velocity Stops:** A flat rigid blade pushes circular boulders sideways off the moldboard on slight off-axis contact, while zero-inertia stops feel robotic and excessively long coasting causes overshooting into wrong pits.

## 2. Decision & Governing Mechanics
* **Fixed Bottom-Left Direct-Heading Virtual Joystick:**
  * Anchor a persistent high-contrast joystick bezel at world coordinates `(135, 425)` in the `1000 x 560` SVG coordinate frame (`168px` outer bezel, `78px` thumb knob, `230 x 230 px` capture region) so muscle memory stays spatially invariant and the top-left Dual-Corner Parent Gate remains unobstructed.
  * Lock input to the first `pointerId` inside the capture zone (ignoring secondary palm contacts) and clamp radial deflection to $r = \min(1.0, d / R_{\max})$ when the thumb slides outside the bezel ring.
  * Map stick displacement $(\Delta x, \Delta y)$ outside a `14%` center deadzone directly to desired world compass heading $\theta_{\mathrm{des}} = \operatorname{atan2}(\Delta y, \Delta x)$, rotating the bulldozer smoothly along the shortest wrapped angular path at $\omega_{\max} = 6.0\text{ rad/s}$.
* **Exponential Heavy-Tracked Momentum Decay:**
  * On thumb release (`pointerup` / `pointercancel`), drop target throttle to zero and decay linear velocity exponentially:

$$v(t + \Delta t) = v(t) \cdot e^{-9.5 \Delta t}$$

  * This produces a deterministic `~220 ms` heavy-tracked settle time (`< 25px` coast distance from peak speed `215 px/s`), conveying physical mass without causing pit overshoots.
* **Concave 3-Circle Moldboard & Anti-Pinning Perimeter Berms:**
  * Model the `116px` dozer blade as a recessed center pocket flanked by two forward-angled side cheek-plates (`+14px` forward offset) so clusters of 2-3 boulders self-center in the blade pocket during pushes.
  * Surround the playable arena with a `52px` sloped earthen berm stand-off zone that applies a smooth inward repulsion force to boulders approaching any boundary, guaranteeing clearance for the dozer blade behind every boulder at all times.
* **Randomized `3-8` Wave Cardinality & Clearance-Checked Scatter:**
  * Draw $N \in \{3, 4, 5, 6, 7, 8\}$ boulders per wave and place them via rejection sampling (with a deterministic safe-grid fallback) respecting explicit exclusion buffers around the joystick zone, top HUD, dozer start, quarry pits, Stage 2/3 jersey barriers, and neighboring boulders.
  * Enforce ADR-003 dual-coding (`ZTK_DUAL_CUES.renderEmblem()`) on Stage 3 `BARN_RED` and `SKY_BLUE` pits and boulders, and resolve wrong-pit drops via a non-punitive radial pop-out impulse + `audioApi.playGentleThud()`.

## 3. Rejected Alternatives & Technical Postmortems (DO NOT RE-IMPLEMENT)
* **Rejected Option 1 (Tank-Style Left/Right Rotation + Throttle):** Ruled out because heading-relative left/right steering reverses spatial mapping whenever the vehicle points toward the bottom of the screen, causing severe cognitive overload for 3-to-4-year-old operators.
* **Rejected Option 2 (Floating / Dynamic Re-Centering Joystick):** Ruled out because an invisible or shifting touch origin removes visual affordance for pre-literate toddlers and increases accidental captures when a child taps boulders directly on the dirt lot.
* **Rejected Option 3 (Hard Rectangular Arena Walls Without Repulsion Buffer):** Ruled out because a boulder pushed into a 90-degree corner or flush against a wall cannot be extracted by a forward-only dozer blade without adding a complex reverse/scoop mechanic, creating a soft-lock fail state.
* **Rejected Option 4 (Flat Line-Segment Dozer Blade):** Ruled out because any non-zero lateral offset between blade normal and boulder center imparts lateral velocity that ejects boulders off the blade edge before reaching the pit.

## 4. Consequences & Engineering Trade-Offs
* **Bottom-Left Playable Footprint Reduction:** Anchoring a fixed `168px` joystick bezel and `230 x 230 px` capture zone permanently reserves the bottom-left quadrant of the `1000 x 560` world; boulder spawn rejection sampling and perimeter berm repulsion must explicitly exclude this region so no boulder ever hides under the child's thumb.
* **Multi-Iteration Collision Budget:** Resolving 3-circle concave blade contacts, up to `8` boulder-boulder pairs, and `2-3` jersey barrier MTV colliders requires 2-3 solver iterations per `requestAnimationFrame` tick; with `N <= 8`, total pairwise checks remain $O(N^2) \le 28$ pairs per iteration, keeping frame time well under `1 ms` on mobile browsers.
