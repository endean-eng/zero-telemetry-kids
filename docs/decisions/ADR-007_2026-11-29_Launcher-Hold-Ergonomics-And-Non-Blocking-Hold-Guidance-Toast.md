# ADR-007: Launcher Hold-to-Launch Ergonomics (26px Drift / 350ms Dwell) and Non-Blocking Hold-Guidance Toast

* **Status:** Implemented
* **Date:** 2026-11-29
* **Author:** Elijah N. Dean, BSME (`endean-eng` / Dean Innovative Design LLC)
* **Target Specification:** `zero-telemetry-kids` v1.x PWA Shell (`index.html`, `src/app.js`, `src/parent-controls.js`, `sw.js`)
* **Supersedes / Refines:** Refines ADR-001 (Launcher Touch-Action Pan-Y and Long-Press Launch) and ADR-006 (Math-Gated Parent Controls, Master Audio Mute, Global Difficulty Ordering, and Registry Metadata Schema)

---

## 1. Context & Problem Statement

Field testing of the `ADR-001` (`450 ms` hold, `10 CSS px` drift guard) and `ADR-006` (`1000 ms` Parents button hold, `10 CSS px` drift guard) launcher controls on physical smartphones and tablets surfaced two usability failure modes:

1. **Excessive Hold-to-Scroll Cancellation Sensitivity:**
   * Pressing an adult thumb or finger pad flat onto capacitive glass routinely shifts the computed touch centroid by `10-18 CSS px` horizontally or diagonally as skin compresses against the screen. Because `SCROLL_CANCEL_PX = 10` aborted the hold immediately upon crossing `10 CSS px`, deliberate stationary presses frequently self-cancelled before completion.
   * Simultaneously, because `#launcher-view, #launcher-view *` enforces `touch-action: pan-y !important` to guarantee edge-to-edge native vertical scrolling, mobile browser compositors enforce their own internal vertical touch slop (`~8 CSS px` on Android Chrome; `~10-12 CSS px` on iOS Safari) and emit `pointercancel` whenever resting vertical finger roll crosses that threshold during a `450 ms` dwell.
2. **Silent Failure on Uninitiated Single Taps (Discoverability Gap):**
   * Standard web and mobile app conventions train adult operators to expect single-tap tile activation. When a first-time adult operator taps a `.game-card` (or `#btn-parent-menu`) and releases prior to the hold duration, the radial SVG progress ring vanishes within a few frames and nothing launches. Without explicit feedback explaining the hold mechanic, first-time caregivers perceive the application as frozen or broken.

---

## 2. Decision & Governing Mechanics

We refine the launcher's touch-ergonomic parameters across both `.game-card` (`src/app.js`) and `#btn-parent-menu` (`src/parent-controls.js`) and introduce a scroll-filtered, non-blocking guidance toast (`#launcher-hold-hint`) in `index.html`.

### 2.1 Expanded JS Drift Tolerance (`26 CSS px`) and Tightened Card Dwell (`350 ms`)

Because web applications cannot reconfigure the mobile OS compositor's internal `pan-y` vertical touch slop without sacrificing native scrolling, we combine two complementary levers while preserving `touch-action: pan-y !important` and omitting `setPointerCapture()`:

| Control Surface | Prior Hold (`ADR-001` / `ADR-006`) | Updated Hold (`ADR-007`) | Prior Drift Guard | Updated Drift Guard | Rationale |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `.game-card` (`src/app.js`) | `450 ms` | `350 ms` | `10 CSS px` | `26 CSS px` | Cuts dwell window by 22% to reduce vertical roll past OS `pan-y` slop while absorbing horizontal/diagonal pad compression. |
| `#btn-parent-menu` (`src/parent-controls.js`) | `1000 ms` | `1000 ms` | `10 CSS px` | `26 CSS px` | Preserves 1-second child-resistance floor while preventing thumb-pad centroid drift from aborting adult holds. |

* **Activation Criterion:** For initial contact coordinates $(x_0, y_0)$ at timestamp $t_0$, a hold remains valid while Euclidean pointer displacement $\Delta d$ satisfies:

$$\Delta d = \sqrt{(x - x_0)^2 + (y - y_0)^2} \le 26\text{ CSS px}$$

* **Tap-vs-Hold Safety Margin:** A `350 ms` card dwell remains approximately 2.5x to 4x longer than typical involuntary single taps (`60-140 ms`) and scroll flicks, preserving accidental-launch protection for 3-to-4-year-olds while noticeably improving launch reliability on touchscreens.

### 2.2 Non-Blocking, Scroll-Filtered Hold-Guidance Toast (`#launcher-hold-hint`)

To close the discoverability gap without interfering with toddler autonomy or scroll gestures, `#app-root` renders a fixed top-center status pill (`#launcher-hold-hint`, `pointer-events: none`, `role="status"`, `aria-live="polite"`, `z-index: 920`) styled in high-contrast dark slate (`rgba(15, 23, 42, 0.94)`) with white text and an `ADR-003` `ZTK_PALETTE.TRACTOR_GREEN` (`#24cc78`) border and mini radial-ring SVG icon.

* **Scroll-Delta & Compositor Exclusion Invariant:** On `pointerdown`, the launcher latches the initial scroll offset $S_0$ of `#launcher-view`. On premature `pointerup` (elapsed time $\Delta t$ strictly less than target dwell $T_{\mathrm{hold}}$), the toast fires if and only if all three conditions hold:

$$\Delta t < T_{\mathrm{hold}} \;\land\; \Delta d \le 26\text{ CSS px} \;\land\; \left|S_{\mathrm{up}} - S_0\right| < 8\text{ CSS px}$$

* **Compositor `pointercancel` Suppression:** Any `pointercancel` event cancels the active hold **silently** without showing the toast. This guarantees that deliberate scroll drags—including overscroll drags initiated at the top (`scrollTop === 0`) or bottom boundary where $|S_{\mathrm{up}} - S_0| = 0$—never falsely trigger the guidance pill.
* **Sub-Control Isolation:** Quick taps on `.fav-toggle-btn` and `#btn-shuffle-hero` stop propagation on `pointerdown` and never enter the hold state machine, preventing false toast triggers.
* **Contextual Messaging & Lifecycle:**
  * `.game-card` released at $\Delta t < 150\text{ ms}$: `"Press and hold a game to open"`
  * `.game-card` released at $150\text{ ms} \le \Delta t < 350\text{ ms}$: `"Keep holding until the green ring fills!"`
  * `#btn-parent-menu` released at $\Delta t < 1000\text{ ms}$: `"Press and hold Parents for 1 second"`
  * Auto-dismisses after `2400 ms` (resetting the timer cleanly on repeated taps), dismisses immediately upon starting a new hold, launching a game, or opening the Math Gate / Parent Menu, and emits **zero audio** to honor both the zero-punishment audio contract and `ADR-006` Master Audio Mute.
* **Visual Token Cohesion:** Both `.hold-ring-progress` on `.game-card` and `.hold-hint-icon` inside `#launcher-hold-hint` standardize on `ZTK_PALETTE.TRACTOR_GREEN` (`#24cc78`), eliminating legacy `#22c55e` green mismatch.

---

## 3. Rejected Alternatives & Technical Postmortems (DO NOT RE-IMPLEMENT)

* **Rejected Option 1 (Intercepting Early `touchmove` with `e.preventDefault()` to Fake a Wider Vertical Deadzone):** In Chromium and WebKit pointer/touch pipelines, calling `preventDefault()` on the first `touchmove` permanently locks out the browser's native compositor scroll for the remainder of that touch gesture. Attempting to suppress native `pan-y` scrolling during the first `26 px` of vertical drag would either break scrolling across the card grid or require re-implementing custom JavaScript inertia scrolling.
* **Rejected Option 2 (Blocking Modal Pop-Up with an "OK" Dismiss Button on Failed Taps):** Toddlers routinely single-tap game cards while exploring the launcher. A blocking dialog would trap pre-literate 3-year-olds behind an unreadable text prompt requiring adult intervention. A top-center, `pointer-events: none`, auto-fading pill informs observant adults while remaining 100% invisible to toddler touch flow.
* **Rejected Option 3 (Triggering the Guidance Toast on `pointercancel`):** Because mobile browsers emit `pointercancel` whenever the compositor takes over a vertical scroll—even at `scrollTop === 0` where scroll offset does not change—firing the toast on `pointercancel` would spam the hold prompt whenever users swipe up/down at the top or bottom of the library.
* **Rejected Option 4 (Reverting `.game-card` to Instant Single-Tap Launch):** Reverting to single-tap launch re-introduces accidental game transitions (including fullscreen/landscape shifts) whenever toddlers handle tablets or initiate tentative scroll drags, directly regressing `ADR-001`.
* **Rejected Option 5 (Playing a Spoken Voice Prompt or Miss Thud on Failed Card Taps):** Playing Web Speech or `playGentleThud()` on every brief card tap creates repetitive audio spam when children tap multiple tiles and conflicts with quiet-environment expectations.

---

## 4. Consequences & Engineering Trade-Offs

* **Improved Touch Forgiveness Without Sacrificing Native Scrolling:** Widening `SCROLL_CANCEL_PX` to `26 CSS px` and shortening `.game-card` dwell to `350 ms` dramatically reduces unintended hold cancellations on mobile glass while keeping `#launcher-view` 100% natively scrollable from any coordinate.
* **Residual Native Vertical Slop Bound:** Because native `touch-action: pan-y` remains authoritative, a rapid vertical finger roll exceeding the OS compositor's ~8-12 CSS px threshold during the `350 ms` (or `1000 ms`) dwell will still hand off to native scrolling via `pointercancel`. This is an accepted physical boundary trade-off prioritized in favor of native scroll fidelity.
* **Zero Game-Module Churn & Transactional Cache Bump:** All changes remain strictly isolated to the PWA shell (`index.html`, `src/app.js`, `src/parent-controls.js`, `sw.js`), requiring zero edits inside `src/games/*.js` and a single `+1` `CACHE_NAME` increment in `sw.js` for atomic offline rollout.
