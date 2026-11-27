# K-05 Module Design Record: Quarry Dozer Push (`src/games/bulldozer-quarry-push.js`)

* **Track:** Action & Physics (`K-05`)
* **Target Age:** 3-6 yrs (3-Stage Progression)
* **Module File:** `src/games/bulldozer-quarry-push.js`
* **Governing Architecture:** `AGENTS.md`, `ADR-003` (`src/palette.js` + `ZTK_DUAL_CUES`), `ADR-004` (Module Design Record Boundary)

---

## 1. Current Design Contract (Living Spec)

### 1.1 Viewport, Palette & Notched Arena Geometry
* **World Frame:** Virtual `1000 x 560` SVG (`preserveAspectRatio="xMidYMid meet"`) with wide earthworks bleed rect (`x="-500" y="-300" width="2000" height="1160"`).
* **Notched Operator Control Pad:** The bottom-left corner (`x <= 252, y >= 304`) is physically notched out of the L-shaped quarry berm walls, dirt pad, and dashed inner perimeter guide, placing the fixed joystick on a raised dark-slate control pad outside playable dirt. Collision enforces 1:1 parity via `controlPadRect` AABB resolution for both the dozer and boulders.
* **Anti-Pinning Perimeter Berms:** Playable bounds (`x in [68, 932]`, `y in [118, 512]`) plus the notch curb faces apply a `52px` soft-repulsion stand-off zone to boulders so no boulder can wedge flush against a wall where the front blade cannot maneuver behind it.

### 1.2 Fixed Virtual Joystick & Reverse-Cone Kinematics
* **Control Origin & Palm-Rest Isolation:** Fixed world center `(135, 425)` (`168px` bezel, `78px` knob, `230 x 230 px` capture zone) leaving the top-left `96 x 96 px` Dual-Corner Parent Gate clear. Locks to the first `pointerId` inside the capture zone and clamps radial deflection to `r = min(1.0, d / R_max)`.
* **Direct-Heading + Wider Reverse Cone (`10 deg` Hysteresis):** Outside a `14%` center deadzone, compass heading error $\Delta\theta = \operatorname{wrap}(\theta_{\mathrm{des}} - \theta)$ controls gear state:
  * Forward direct-heading steering ($\omega_{\max} = 6.0\text{ rad/s}$, $v_{\max} = 215\text{ px/s}$) while $|\Delta\theta| \le 130^\circ$.
  * Enter reverse gear (`isReversing = true`) when $|\Delta\theta| > 130^\circ$; exit reverse when $|\Delta\theta| < 120^\circ$.
  * In reverse, align rear vector $(\theta_{\mathrm{des}} + \pi)$ at $\omega_{\mathrm{rev}} = 3.8\text{ rad/s}$ and drive up to $-0.68 \, v_{\max}$ with reversed crawler tread scrolling.
* **Exponential Release Decay:** On thumb release, velocity decays exponentially over timestep $\Delta t \le 0.05\text{ s}$ (`~220 ms` settle time, snapping to `0` below `4 px/s`):

$$v(t + \Delta t) = v(t) \cdot e^{-9.5 \Delta t}$$

### 1.3 Continuous Local-Space U-Cup Blade & Heavy Gravel Friction
* **3-Segment Moldboard Collider:** Transform each boulder into dozer-local space $(l_x, l_y)$ and resolve circle-vs-segment overlap against 3 continuous segments matching the rendered SVG blade: backplate `(40, -34)` to `(40, 34)` and forward-angled cheek-plates extending to `(64, +/-56)`.
* **Pocket Grip & Rolling Decay:** While a boulder sits inside the U-cup pocket (`lx in [36, 74]`, `|ly| <= 52`) during forward pushes, damp lateral slip (`vly = vly * 0.22 - ly * 1.4`) to keep 2-3 boulder clusters cradled through turns. Global boulder rolling decay uses heavy gravel friction:

$$v_b(t + \Delta t) = v_b(t) \cdot e^{-8.5 \Delta t}$$

### 1.4 Stages, Open-Lane Obstacles & Randomized `3-8` Waves
* **Wave Cardinality & Scatter:** Each wave draws $N \in \{3, 4, 5, 6, 7, 8\}$ boulders placed via rejection sampling (`120` attempts + deterministic fallback grid) with clearance buffers for the joystick pad, top HUD (`y < 130`), dozer start (`>= 140px`), pits (`>= pitRadius + boulderRadius + 50px`), barriers (`>= 48px`), and inter-boulder spacing (`>= 78px`).
* **Open-Lane Obstacles (Stages 2 & 3):** Jersey barriers are `34 x 96` at `y = 224` and `y = 310` (`x = 390, 590` in Stage 2; `x = 405, 585` in Stage 3), guaranteeing `>= 106px` open perimeter clearance above and below and `>= 146px` diagonal channel width.
* **Stage 3 ADR-003 Dual-Coding:** `BARN_RED` (`#a51826`) and `SKY_BLUE` (`#0b74ba`) pits and boulders both render `ZTK_DUAL_CUES.renderEmblem()` overlays. Wrong-pit pushes trigger a non-punitive radial pop-out impulse + `audioApi.playGentleThud()` + spoken hint.

---

## 2. Rejected Approaches & Playtest Postmortems (DO NOT RE-IMPLEMENT)

* **Tank-Style Relative Left/Right Steering:** Rejected because left/right controls invert visually whenever the dozer faces downward, overloading 3-to-4-year-old spatial mapping.
* **Floating / Dynamic Re-Centering Joystick:** Rejected because shifting touch origins remove visual affordance for pre-literate toddlers and cause accidental captures when tapping boulders.
* **Dedicated On-Screen "Reverse" Button:** Rejected because a second modal control breaks single-thumb ergonomics and introduces mode-error confusion.
* **Narrow `+/-35 deg` Reverse Cone Without Hysteresis:** Rejected because toddlers rarely pull an exact `180 deg` vector; widening to `+/-50 deg` (`> 130 deg` off-nose) with a `10 deg` hysteresis exit (`< 120 deg`) prevents gear chatter while making backing up reliably discoverable.
* **Flat Blade & 3-Circle Blade Approximations:** Both rejected—flat segments shed off-axis boulders, and 3 discrete circles (`r = 24` center, `r = 20` sides) created curved normals that kicked boulders sideways out of the blade, compounded by low `exp(-4.8 * dt)` friction.
* **Hard Rectangular Arena Walls Without Repulsion Buffer:** Rejected because boulders pinned flush against edges or corners cannot be extracted by a front-mounted blade.
* **Invisible Joystick Exclusion Box / Drivable Dirt Under Joystick:** Rejected—an invisible wall under rendered dirt felt broken, while driving underneath the thumb obscured the dozer. Physically notching the L-shaped berm around a raised Operator Control Pad aligns visual and collision geometry 1:1.
* **Oversized `44 x 146` Barriers Near Walls:** Rejected after playtesting showed `< 35px` perimeter clearance blocked top/bottom lanes and cramped diagonal maneuvering.
