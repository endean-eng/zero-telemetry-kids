<!-- Target Path: docs/decisions/ADR-005_2026-11-27_Quarry-Dozer-Reverse-Cone-U-Cup-Blade-And-Notched-Control-Pad.md -->
# ADR-005: Quarry Dozer Reverse-Cone Hysteresis, Continuous Local-Space U-Cup Blade, and Notched Operator Control Pad

* **Status:** Implemented
* **Date:** 2026-11-27
* **Author:** Elijah N. Dean, BSME (`endean-eng` / Dean Innovative Design LLC)
* **Target Specification:** Zero Telemetry Kids (ZTK) Action & Physics Module `K-05` (`src/games/bulldozer-quarry-push.js`)
* **Supersedes / Refines:** Refines ADR-004 (Top-Down Joystick Steering and Bulldozer Physics)

---

## 1. Context & Problem Statement
* Live playtesting of the initial `K-05: Quarry Dozer Push` build (`ADR-004`) surfaced four coupled human-factors and rigid-body physics defects:
  1. **Blocked Perimeter Lanes:** Stage 2 and Stage 3 jersey barriers (`44 x 146` at `y = 146` and `y = 332`) left `< 35px` clearance against the top/bottom walls, preventing the `68px`-diameter dozer from passing above or below obstacles and cramping diagonal maneuvers.
  2. **No Reverse Backing:** Clamping forward target speed strictly positive forced the entire bulldozer to execute a wide spinning U-turn whenever a player pulled the joystick directly opposite the dozer's heading, causing the wide front blade to snag against nearby barriers or knock boulders away.
  3. **Lateral "Ice-Puck" Slippage:** Approximating the concave blade with 3 discrete circles (`r = 24` center, `r = 20` sides) created curved contact normals that deflected off-center boulders laterally out of the blade, compounded by low rolling friction (`exp(-4.8 * dt)`).
  4. **Invisible Joystick Exclusion Wall:** Rendering the dirt pad and dashed inner line directly beneath the translucent fixed joystick while enforcing an invisible rectangular collision blocker (`x < 235 && y > 325`) created an unintuitive phantom wall inside what looked like playable dirt.

## 2. Decision & Governing Mechanics
* **Wider `±50 deg` Single-Stick Reverse Cone with `10 deg` Hysteresis:**
  * Preserve intuitive single-stick compass steering while enabling effortless backing out of tight corners by introducing a boolean gear state (`isReversing`) gated on wrapped heading error $\Delta\theta = \operatorname{wrap}(\theta_{\mathrm{des}} - \theta)$:
    * Enter reverse when $|\Delta\theta| > 130^\circ$ (`2.2689 rad`).
    * Exit reverse when $|\Delta\theta| < 120^\circ$ (`2.0944 rad`).
  * While reversing, align the rear vector $(\theta_{\mathrm{des}} + \pi)$ at a damped angular rate $\omega_{\mathrm{rev}} = 3.8\text{ rad/s}$ and apply negative velocity up to $-0.68 \, v_{\max}$ so the dozer backs out cleanly without whipping its front moldboard, automatically reversing crawler tread cleat animation.
* **Continuous Local-Space 3-Segment U-Cup Blade & Heavy Gravel Damping:**
  * Transform each boulder into the bulldozer's body-fixed frame $(l_x, l_y)$ and resolve circle-vs-segment overlap against 3 continuous segments matching the rendered SVG moldboard (`backplate` from `(40, -34)` to `(40, 34)`, plus forward-angled left/right cheek-plates extending to `(64, ±56)`).
  * When a boulder is cradled inside the U-cup pocket ($l_x \in [36, 74]$, $|l_y| \le 52$) during forward pushes, damp lateral velocity ($v_{l,y} \leftarrow 0.22 \, v_{l,y} - 1.4 \, l_y$) so clusters track smoothly through turns, and increase global boulder rolling decay to:

$$v_b(t + \Delta t) = v_b(t) \cdot e^{-8.5 \Delta t}$$

* **Physically Notched L-Shaped Quarry Arena & Operator Control Pad:**
  * Carve the bottom-left corner (`x <= 252, y >= 304`) out of the SVG berm walls, dirt pad, and dashed inner perimeter line, placing the fixed joystick on a distinct raised dark-slate Operator Control Pad outside the dirt lot.
  * Enforce 1:1 AABB collision parity (`controlPadRect`) for both dozer and boulders, plus `52px` soft berm anti-pinning repulsion along the notch's top and right curb faces.
* **Open-Lane Obstacle Dimensions:**
  * Reduce jersey barriers to `34 x 96` positioned at `y = 224` and `y = 310` (`x = 390, 590` in Stage 2; `x = 405, 585` in Stage 3), guaranteeing `>= 106px` open perimeter clearance above and below and `>= 146px` horizontal stagger clearance.

## 3. Rejected Alternatives & Technical Postmortems (DO NOT RE-IMPLEMENT)
* **Rejected Option 1 (Dedicated On-Screen "Reverse" Toggle Button):** Ruled out because adding a second right-hand modal switch breaks single-thumb toddler ergonomics and introduces mode-error confusion for 3-to-4-year-olds.
* **Rejected Option 2 (Narrow `±35 deg` Reverse Cone Without Hysteresis):** Ruled out because toddlers rarely pull a touch joystick at an exact `180 deg` vector; a wider `±50 deg` cone makes backing up reliably discoverable, while the `10 deg` hysteresis deadband eliminates gear chatter at the cone boundary.
* **Rejected Option 3 (Drivable Dirt Underneath Translucent Joystick):** Ruled out because allowing the bulldozer to drive directly beneath the left thumb obscures the vehicle and blade during critical pushes; physically notching the arena around a raised Operator Control Pad resolves the visual/physical mismatch while preserving full visibility.
* **Rejected Option 4 (3-Circle Blade Approximation from `ADR-004`):** Superseded because circular contact normals inherently impart sideways kickout velocity on off-center impacts, making boulders feel slippery.

## 4. Consequences & Engineering Trade-Offs
* **180-Degree Turn Gesture:** Because pulling straight opposite the dozer's heading (`±50 deg` rear cone) now backs the dozer up rather than spinning it around, turning 180 degrees forward requires arcing the thumb outside the rear cone (`<= 120 deg` off-nose). This mirrors real skid-steer/dozer backing intuition and is well-suited to tight obstacle courses.
* **Slightly Smaller Playable Corner Area:** Notching the SVG berm visibly formalizes the bottom-left exclusion already enforced in `ADR-004`, so net playable dirt area is unchanged while visual affordance and spatial clarity improve significantly.
