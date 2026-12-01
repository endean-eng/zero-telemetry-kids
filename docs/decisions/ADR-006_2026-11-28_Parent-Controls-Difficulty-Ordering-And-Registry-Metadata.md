# ADR-006: Math-Gated Parent Controls, Master Audio Mute, Global Difficulty Ordering, and Registry Metadata Schema

* **Status:** Implemented
* **Date:** 2026-11-28
* **Author:** Elijah N. Dean, BSME (`endean-eng` / Dean Innovative Design LLC)
* **Target Specification:** `zero-telemetry-kids` v1.x PWA Shell & Registry (`index.html`, `src/app.js`, `src/parent-controls.js`, `src/registry.js`, `sw.js`)
* **Supersedes / Refines:** Extends ADR-001 (Launcher Touch-Action Pan-Y and Long-Press Launch), ADR-003 (CVD-Safe Luminance-Staircased Palette and Dual-Coding), and ADR-004 (ADR Scope Boundary and Module Design Records)

---

## 1. Context & Problem Statement

As the `endean-eng/zero-telemetry-kids` catalog expanded to 13 self-contained ES6 mini-games spanning single-tap phonics, Montessori sensorial sorting, zero/remainder numeracy, top-down virtual-joystick earthworks, and bilateral two-thumb platforming—with `M-05` through `M-10` still queued—three structural gaps emerged in the PWA launcher shell and module registry:

1. **Unfiltered Developmental Range:** Every installed tablet exposes all 13 games simultaneously regardless of a child's age, motor readiness (e.g., `Tap Only` vs. `Virtual Joystick`), symbolic readiness (recognizing numerals `0-5`, `1-10`, or letters `A-Z`), or environment (e.g., quiet/airplane play).
2. **No Shell-Level Master Mute:** Parents in public spaces, flights, or quiet hours had no single switch inside the PWA to silence synthesized Web Audio chimes and Web Speech prompts simultaneously, nor any visual cue on the launcher indicating why audio was silent.
3. **Append-Only Catalog Drift & Opaque Game Tiles:** Appending newly created modules sequentially to the bottom of `GAME_REGISTRY` caused easy Montessori sensorial games (e.g., `Silo Cylinder Fit`, `Hay Bale Seriation`) to appear below complex multi-axis physics games (`Quarry Dozer Push`), while parents had no in-app prose descriptions or proficiency tags explaining what each game teaches or expects before handing the device to a child.

---

## 2. Decision & Governing Mechanics

We introduce a self-contained, zero-telemetry **Parent Controls** subsystem inside the PWA shell (`src/parent-controls.js`, `src/app.js`, `index.html`) paired with a **global difficulty-ordered metadata schema** in `src/registry.js`.

### 2.1 Dual-Mechanism Gate Separation (Game Exit vs. Parent Settings)

* **In-Game Exit (`2000ms` Dual-Corner Hold):** Remains unchanged inside `#stage-view` so adults can exit games quickly by muscle memory without solving arithmetic on every session transition.
* **Launcher Parent Menu (`1000ms` Long-Press + Compound Math Gate):**
  * A subtle, muted-slate `Parents` button (`#btn-parent-menu`) sits in `.launcher-header`. Opening the Math Gate requires a `1000ms` stationary hold ($\Delta d \le 10\text{ CSS px}$, omitting `setPointerCapture()` to preserve ADR-001 `pan-y` scrolling), preventing accidental toddler taps.
  * When Master Audio Mute is active, a non-interactive muted-speaker icon renders on or adjacent to `#btn-parent-menu` so adults can verify mute state at a glance without unlocking settings.
  * Every Math Gate challenge is generated strictly in the compound arithmetic form $(a \pm b) \times c$ with single-digit operands $a, b, c \in \{1, \dots, 9\}$ and multiplier $c \in \{3, \dots, 9\}$:

$$y = (a \pm b) \times c, \quad c \in \{3, \dots, 9\}, \quad (a, b) \in \begin{cases} \{2, \dots, 9\}^2 & \text{if } + \\ \{(a, b) \mid 4 \le a \le 9,\ 1 \le b \le a - 2\} & \text{if } - \end{cases}$$

  * This guarantees strictly positive non-trivial integer answers $y \in [6, 162]$ that scale reliably above Stage 2 preschooler numeracy (including older siblings sharing a tablet) while remaining mentally solvable by an adult in under three seconds.
  * **Custom Keypad & Non-Punitive Feedback:** Digits enter via an on-screen numeric keypad (zero native `<input>` focus, preventing OS soft keyboards from distorting standalone landscape viewports). Wrong answers turn red (`#a51826`), wobble horizontally for `380ms` with zero harsh buzzer, clear, and generate a fresh equation. Correct answers turn WCAG-AA green (`#15803d`), expand smoothly (`scale(1.20)` over `320ms`), and open the Parent Menu modal. Closing the Parent Menu re-locks immediately.

```mermaid
%%{init: {'theme': 'base', 'flowchart': {'wrappingWidth': 380, 'nodeSpacing': 35, 'rankSpacing': 42, 'curve': 'basis'}, 'themeVariables': { 'primaryColor': '#1e293b', 'primaryTextColor': '#f8fafc', 'primaryBorderColor': '#64748b', 'lineColor': '#94a3b8', 'edgeLabelBackground': '#1e293b', 'fontFamily': 'Consolas, monospace', 'fontSize': '15px'}}}%%
flowchart TB
    Start(["👆 Adult Presses Subtle Parents Button in #launcher-view"])

    subgraph Tier1["Tier 1: 1000ms Stationary Long-Press Guard"]
        DecHold{"Stationary Hold >= 1000ms<br/>with Drift <= 10px?"}
        IgnoreTap["Cancel Progress Ring<br/>(Remain in Launcher / Allow pan-y Scroll)"]
    end

    subgraph Tier2["Tier 2: Compound Arithmetic Math Gate"]
        RollMath["Generate (a +/- b) * c Challenge<br/>Render Custom Numeric Keypad (No Native Input)"]
        DecAnswer{"Submitted Keypad Value<br/>Matches Exact Product?"}
        WrongAnim["Turn Digits Red (#a51826) & Wobble 380ms<br/>(Zero Buzzer) -> Clear Buffer"]
        RightAnim["Turn Digits Green (#15803d) & Expand 320ms"]
    end

    subgraph Tier3["Tier 3: Parent Menu Modal & Local State Commit"]
        OpenMenu["Open Parent Menu Modal<br/>(Master Mute + Per-Game Switches + Descriptions/Tags)"]
        SavePrefs["Persist Opt-Out State to localStorage<br/>(ztk_parent_prefs_v1) & Re-Render Launcher"]
        Done(["🔒 Modal Closed -> Gate Re-Locked & Launcher Filtered"])
    end

    %% Lock Tier 1 -> Tier 2 -> Tier 3 Top-to-Bottom Hierarchy
    IgnoreTap ~~~ RollMath
    WrongAnim & RightAnim ~~~ OpenMenu

    Start --> DecHold
    DecHold -- "NO (Short Tap / Scroll)" --> IgnoreTap
    DecHold -- "YES (>= 1000ms)" ==> RollMath

    RollMath --> DecAnswer
    DecAnswer -- "NO (Wrong Answer)" --> WrongAnim
    WrongAnim --> RollMath
    DecAnswer -- "YES (Correct)" ==> RightAnim

    RightAnim ==> OpenMenu
    OpenMenu --> SavePrefs
    SavePrefs ==> Done

    style DecHold fill:#2e2310,stroke:#f59e0b,stroke-width:2px,color:#fde68a
    style DecAnswer fill:#2e2310,stroke:#f59e0b,stroke-width:2px,color:#fde68a
    style Done fill:#064e3b,stroke:#10b981,stroke-width:2px,color:#ecfdf5
    style IgnoreTap fill:#1e3a8a,stroke:#3b82f6,stroke-width:2px,color:#eff6ff
```

### 2.2 Shell-Level Master Audio Mute & Opt-Out Local Persistence

* **Authoritative Shell Gating:** `SoundEngine` and `SpeechEngine` in `src/app.js` enforce a `muted` boolean checked at entry to `playNote()`, `playSuccessChord()`, `playGentleThud()`, and `speak()`, calling `window.speechSynthesis.cancel()` immediately upon muting. Because all mini-game modules receive `audioApi` and `speechApi` via `mount()`, zero modifications are required inside `src/games/*.js`, and direct instantiation of `AudioContext` or `window.speechSynthesis` inside game modules is strictly prohibited.
* **Opt-Out Local Persistence (`ztk_parent_prefs_v1`):**
  * Persisted strictly in `localStorage` as `{ disabledGames: string[], audioMuted: boolean }` (completely isolated from `sw.js` `CacheStorage` version buckets so preferences survive app updates).
  * Storing *disabled* IDs (opt-out) rather than *enabled* IDs guarantees that newly released mini-games automatically appear on existing tablets without requiring parent intervention.
  * **Launcher Filtering & Floor Invariants:** Upstream `getEnabledGames()` filters both `draftHeroPicks()` and `#game-grid`. Favorited IDs inside `ztk_favorites_v1` remain untouched when a game is hidden so hearts restore automatically upon re-enabling. The Parent Menu enforces a `>= 1` enabled-game floor, collapses `.hero-section` whenever `<= 2` games remain enabled to prevent duplicate tiles, and surfaces a non-blocking inline advisory on `Audio Needed` games while Master Mute is active.

### 2.3 Global Difficulty Ordering & Controlled Registry Metadata (`src/registry.js`)

* **Global Interleaved Difficulty Ladder (`difficultyTier: 1..4`):** `GAME_REGISTRY` is ordered globally from lowest to highest **Stage 1 entry barrier** across both Montessori and Action & Physics tracks:
  * **Tier 1 (Concrete Drag & Visual Match):** `Barn Shape Sort`, `Barn Color Tablets`, `Silo Cylinder Fit`, `Hay Bale Seriation`.
  * **Tier 2 (Single-Axis / Single-Action Kinetic):** `Pasture Fence Hopper`, `Tractor Hill Hauler`, `Hay Bale Bounce`, `Sprinkler Sprouts`.
  * **Tier 3 (Symbolic Numeracy & Phonics):** `Tractor Counting`, `Phonics Bubbles`, `Grain Cart Zero`.
  * **Tier 4 (Multi-Axis Joystick & Continuous Spatial Platforming):** `Quarry Dozer Push`, `Barn Loft Climber`.
* **Controlled Schema & Stage-1 Honesty:** Every `GAME_REGISTRY` entry MUST supply `difficultyTier`, plain-English `description` (everyday parent language explaining Stage 1 and Stage 2 additions), `skills[]`, and `requires[]` scoped strictly to **Stage 1 baseline proficiencies**—explicitly distinguishing motor controls (`Tap Only`, `Drag & Drop`, `Hold Pedal`, `Hold / Rocker`, `Virtual Joystick`), symbolic readiness (`Numbers (1-10)`, `Numbers (0-5)`, `Letters (A-Z)`), and audio dependency (`Audio Needed`, `Audio Helpful`). New modules MUST be inserted into their matching `difficultyTier` band rather than appended to the bottom of the array.

---

## 3. Rejected Alternatives & Technical Postmortems (DO NOT RE-IMPLEMENT)

* **Rejected Option 1 (Opt-In `enabledGames` Allowlist in `localStorage`):** Storing an allowlist of enabled game IDs would silently hide every newly shipped mini-game (`M-05`–`M-10+`) on existing installed tablets until a parent discovered and manually toggled it on. Opt-out `disabledGames` preserves forward compatibility.
* **Rejected Option 2 (Single-Digit Addition Gate `a + b` or Native `<input type="number">`):** Single-digit addition is routinely solved by 5-to-6-year-olds (and older siblings sharing family tablets), while native `<input>` focus triggers mobile OS virtual keyboards that resize `100dvh` standalone PWA viewports and clip the modal.
* **Rejected Option 3 (Per-Game Stage 1 / Stage 2 Locks in v1 Parent Menu):** Forcing stage locks from the Parent Menu would require mutating the `mount()` interface contract across all 13 existing game modules, violating shell isolation and inflating test surface for marginal v1 gain.
* **Rejected Option 4 (Cloud/Account Preference Sync):** Syncing parental controls across devices would require authentication, a remote backend, and relaxing `connect-src 'self'`, directly violating the Zero-Telemetry air-gap guarantee. Accepting preference reset on browser cache clear or PWA uninstall is an explicit architectural invariant.
* **Rejected Option 5 (Tagging Stage-2-Only Numerals Inside `requires[]`):** Marking `Hay Bale Bounce` or `Barn Loft Climber` as requiring `Numbers` when Stage 1 is 100% symbol-free would mislead parents of 3-year-olds into hiding accessible games. Keeping `requires[]` strictly to Stage 1 prerequisites and noting Stage 2 upgrades in `description` preserves accuracy.

---

## 4. Consequences & Engineering Trade-Offs

* **Strict Shell Isolation & Zero Game-Module Churn:** All 13 existing mini-game modules gain visibility control and Master Audio Mute with zero edits inside `src/games/*.js`, enforced going forward by banning raw `AudioContext`/`speechSynthesis` calls in game modules.
* **Local-Only Persistence Trade-Off:** Parent preferences persist seamlessly across Service Worker release upgrades (`v24 -> v25+`), but clearing browser site data or uninstalling the standalone PWA resets `ztk_parent_prefs_v1` to defaults (all games enabled, audio unmuted). This trade-off is explicitly documented in `PRIVACY.md`.
* **Maintenance Discipline on Registry Additions:** Future game implementations (`M-05` through `M-10` and community submissions) MUST select an appropriate global `difficultyTier` insertion index and populate plain-English `description`, `skills[]`, and Stage-1 `requires[]` tags rather than appending raw stubs to `src/registry.js`.
