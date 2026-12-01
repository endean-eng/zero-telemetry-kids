# `zero-telemetry-kids` — Implementation Roadmap & Pedagogical Queue

> **Status:** Active Repository Initialization  
> **Target Budget:** $2.3\text{ hrs}$ Human Time / $1.6\text{ hrs}$ Agent Time ($\approx 140\text{ EV cost at } C_{\text{opp}} = 60/\text{hr}$)  
> **Canonical Repo:** `endean-eng/zero-telemetry-kids`  
> **Parent Mirror:** `deaninno.com/kids`

---

## Phase 1: Repository & Context Triad Scaffolding (`15m Human` / `5m Agent`)
- [x] **1.1** Decide on canonical repository slug (`endean-eng/zero-telemetry-kids`).
- [x] **1.2** Generate initial Two-Tier `README.md`, dual MIT/CC-BY 4.0 `LICENSE.md`, and `To Do.md`.
- [x] **1.3** Author root `AGENTS.md` enforcing:
  - Strict air-gapped Content Security Policy (`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self';`).
  - Zero external `npm` dependencies, font CDNs, or telemetry SDKs.
  - Procedural inline `<svg>` rendering and zero-MP3 audio (`window.speechSynthesis` at $0.85\text{–}0.90\times$ rate + `AudioContext` pentatonic oscillator chords).
  - Motor-ergonomic guardrails: $\ge 96 \times 96\text{ CSS px}$ touch targets, $+24\text{ px}$ magnetic snap radius, independent `pointerId` palm-rest debouncing, zero failure timers/buzzers, and the $2.0\text{-second}$ Dual-Corner Parent Gate.
- [x] **1.4** Request Mode 1 Roo Inbox Active Brief (`/dev-archivist`) to generate `.roo/inbox/active-brief.md` for Argon/Carbon.
- [ ] **1.5** Execute `python3 tokenme-sync.py --init` to establish the root `TOKENME.txt` v2.1 index.

---

## Phase 2: PWA Shell, Audio Synth, & Offline Cache (`20m Human` / `20m Agent`)
- [x] **2.1** Build `index.html` with locked `<meta http-equiv="Content-Security-Policy">`, responsive landscape viewport lock, and game launcher grid.
- [x] **2.2** Build `manifest.json` configured with `"display": "standalone"` and `"orientation": "landscape"`.
- [x] **2.3** Build `sw.js` cache-first Service Worker that pre-caches $100\%$ of HTML, JS, and SVG assets in `CacheStorage` for instant Airplane Mode execution.
- [x] **2.4** Implement `src/app.js` core services:
  - `AudioSynth`: Web Audio API pentatonic marimba/chime reward chords and gentle low-frequency miss thuds.
  - `VoicePrompt`: Offline `window.speechSynthesis` wrapper with rate clamped to $0.85\text{–}0.90\times$.
  - `ParentGate`: Simultaneous top-left + top-right corner hold detector ($2.0\text{ seconds}$) to unlock parent settings and exits.
  - `PointerManager`: Multi-touch debouncer that isolates active drag `pointerId` from palm/thumb bezel resting.
- [x] **2.5** Implement `src/install-helper.js` smart OS-aware onboarding bar (hidden when `display-mode: standalone` matches):
  - **Android (Chrome/Edge/Samsung):** Intercept `beforeinstallprompt` for a 1-tap **`[📲 Tap Here to Install App for Offline Play]`** button.
  - **iPadOS / iOS (Safari):** Detect `/iPad|iPhone|iPod/` (and `navigator.maxTouchPoints > 1`) to render the visual **Share `[⍐]` $\rightarrow$ Add to Home Screen `[➕]`** callout.

---

## Phase 3: Initial 3 Launch Mini-Game Modules (`45m Human` / `45m Agent`)
- [x] **3.1** Create `src/registry.js` and enforce the standardized ES6 module contract (`mount(containerEl, audioApi, speechApi)`, `unmount()`).
- [x] **3.2** **Launch Module 1 (`src/games/barn-shape-sort.js`):** *Shape & Color Barn Sort* — Dragging high-contrast geometric shapes and farm produce into matching barn doors ($96\text{ px}$ hitboxes, $+24\text{ px}$ magnetic snap).
- [x] **3.3** **Launch Module 2 (`src/games/tractor-harvest-count.js`):** *Tractor Harvest Counting ($1\text{–}10$)* — One-to-one correspondence counting by loading harvests into numbered grain wagons with spoken count feedback on each drop.
- [x] **3.4** **Launch Module 3 (`src/games/phonics-bubble-pop.js`):** *Letter & Phonics Bubble Pop* — Oversized floating letters and phonetic voice prompts for stress-free tap recognition.

---

## Phase 4: `deaninno.com/kids` Parent Portal & Backlog Intake (`45m Human` / `15m Agent`)
- [x] **4.1** Configure static submodule or automated build mirror from `endean-eng/zero-telemetry-kids` to `deaninno.com/kids`.
- [x] **4.2** Build the parent-facing landing section with clear "Why" messaging (*100% Free, Zero Ads, Works Offline on Flights & Road Trips*) and visual install steps.
- [x] **4.3** Wire up the serverless 3-field **"Parent Idea $\rightarrow$ Agent Prompt"** form (via Cloudflare Pages Functions, Web3Forms, or Formspree with honeypot anti-spam):
  1. **Child's Age Bracket:** `[ 2–3 yrs | 3–4 yrs | 4–5 yrs ]`
  2. **Target Skill or Theme:** *(Free text)*
  3. **What frustrates you or your child in existing apps that try to teach this?** *(Free text)*

---

## Phase 5: Epistemic Sync, Verification, & Dual-Track Launch (`15m Human` / `10m Agent`)
- [ ] **5.1** Execute `python3 tokenme-sync.py` to index all `DOMAIN_CODE` ES6 modules and `OPAQUE_ASSET` SVGs.
- [ ] **5.2** Hydrate all `[AGENT_POPULATE_SYMBOLS]` slots in `TOKENME.txt` and verify zero drift via `python3 tokenme-sync.py --check`.
- [x] **5.3** Enable GitHub Pages deployment and verify Airplane Mode standalone execution on physical Android and iPad tablets.

---

## Phase 6: "Montessori-in-a-Notebook" Foundry & Expansion Queue (Spare Token Sink)

To compile additional clean-room modules using expiring monthly compute quota with zero third-party IP contamination, initialize a dedicated Gemini Notebook with four pinned specification files:

- [x] **6.1** Generate Pinned File 1: `1_AGENTS.md` (Hard architectural, CSP, and 3-year-old ergonomic guardrails).
- [x] **6.2** Generate Pinned File 2: `2_ENGINE_CONTRACT.md` (Plug-and-play ES6 `GameModule` lifecycle interface).
- [x] **6.3** Generate Pinned File 3: `3_VISUAL_PRIMITIVES.md` (Reusable parametric inline SVG library: Red Barn, Green Tractor, Grain Bin, Excavator, Geometric Shapes, Friendly Animals).
- [x] **6.4** Generate Pinned File 4: `4_MONTESSORI_QUEUE.md` (Public-domain Montessori Sensorial, Numeracy, Language, & Practical Life seed specifications — all modules enforce ADR-003 `ZTK_PALETTE` / `ZTK_DUAL_CUES` and Stage 1 / Stage 2 developmental scaling):
  - [x] **M-01 (`src/games/silo-cylinder-fit.js`):** *Knobbed Cylinders Adaptation* — Visual discrimination of diameter and height by fitting 4 graduated grain silos or machinery hitch pins into matching foundation sockets (Stage 1: width-only; Stage 2: simultaneous width + height).
  - [x] **M-02 (`src/games/barn-color-tablets.js`):** *Color Tablets (Box 2 & Box 3) Adaptation* — Stage 1 pairs the 6 locked `ZTK_PALETTE` colors with mandatory `ZTK_DUAL_CUES` emblems into barn stalls; Stage 2 introduces Color Box 3 luminance grading (ordering 4–5 tints/shades of a single hue from lightest to darkest, 100% CVD-accessible).
  - [x] **M-03 (`src/games/hay-bale-seriation.js`):** *Pink Tower / Brown Stair Adaptation* — Dimensional seriation by stacking 5 graduated hay bales or excavator buckets onto a flatbed trailer from widest base to narrowest peak (Stage 1: 4 items with silhouette guides; Stage 2: 5 items free-stack).
  - [x] **M-04 (`src/games/grain-cart-spindles.js`):** *Spindle Box Adaptation (Zero & Multi-Bin Control of Error)* — Displays 4–5 numbered grain bins simultaneously (including a `0` bin that must remain empty) with an exact pool of loose corn/pumpkins, teaching the empty set and self-correcting remainder math distinct from `tractor-harvest-count.js`.
  - [ ] **M-05 (`src/games/tractor-letter-trace.js`):** *Sandpaper Letters Adaptation* — Phonemic awareness and directional pre-writing motor control by driving a miniature tractor along oversized high-contrast letter furrows (Stage 1: single strokes `l`, `o`, `c`, `s`; Stage 2: lowercase `m`, `a`, `t`, `p` with directional arrow guides).
  - [ ] **M-06 (`src/games/machine-patch-shapes.js`):** *Geometric Cabinet & Constructive Triangles Adaptation* — Stage 1 patches advanced polygons (trapezoid, hexagon, rhombus, pentagon) onto farm machinery silhouettes; Stage 2 introduces composite tangram assembly (e.g., fitting two right triangles together to patch a square cab window).
  - [ ] **M-07 (`src/games/acoustic-bale-match.js`):** *Sound Cylinders / Montessori Bells Adaptation* — Pure auditory discrimination and pitch pairing using Web Audio API pentatonic tones and synthesized farm calls (Stage 1: 3 wide-interval pairs; Stage 2: 4–5 closer-interval pairs).
  - [ ] **M-08 (`src/games/fence-post-patterns.js`):** *Montessori Pattern Recognition & Sequencing* — Completing visual farm sequences along a pasture fence line (Stage 1: `ABAB` patterns; Stage 2: `AAB` and `ABC` patterns using dual-coded crops and shapes).
  - [ ] **M-09 (`src/games/barn-door-memory.js`):** *Sensorial Working Memory & Spatial Recall* — Flip-and-match barn doors reusing `3_VISUAL_PRIMITIVES.md` SVGs with spoken audio cues on reveal (Stage 1: $2 \times 2$ / $2 \times 3$ picture pairs; Stage 2: $3 \times 4$ grid matching uppercase-to-lowercase letters or numeral-to-quantity).
  - [ ] **M-10 (`src/games/irrigation-pipe-flow.js`):** *Practical Life Mechanical Cause-and-Effect* — Tap-to-rotate irrigation pipe segments (straight, elbow, T-junction) to route water from a windmill pump to a dry garden bed (Stage 1: 3–4 oversized tiles on a $2 \times 3$ grid; Stage 2: $3 \times 4$ grid with rock obstacles).
  - [x] **M-11 (`src/games/world-scale-compare.js`):** *World Size Compare* — Semantic real-world scale across 20 objects (`1.0 cm` Ladybug to `1250 cm` Barn) with a mute-first Dual-Circle target emblem, $\ge 10^{0.5}$ (`3.1623x`) half-decade separation, and shared-baseline `<` / `>` scale reveal (Stage 1: 2-card pair tap in 3-round batches; Stage 2: 3–4 card extremum pick; Stage 3: 3–4 card Smallest-to-Biggest drag seriation).
- [ ] **6.5** **Action & Physics Track (`K-01`–`K-06`):** Non-violent, zero-fail-state kinetic physics modules enforcing `1000 x 560` `xMidYMid meet` SVG worlds, `getScreenCTM()` touch projection, and ADR-003 compliance:
  - [x] **K-01 (`src/games/hay-bale-bounce.js`):** *Hay Bale Bounce* — 1D horizontal paddle tracking and elastic crop-bouncing into the barn loft (Stage 1: wide wagon; Stage 2: numbered aim baskets).
  - [x] **K-02 (`src/games/sprinkler-sprout-defense.js`):** *Sprinkler Sprout Defense* — 2D horizontal alignment watering overhead rainclouds and sprouts (Stage 1: open watering; Stage 2: ADR-003 dual-coded color filtering).
  - [x] **K-03 (`src/games/pasture-fence-hopper.js`):** *Pasture Fence Hopper* — One-tap timing and rhythmic counting as a sheep hops over fences, hay bales, and puddles (Stage 1: single hop; Stage 2: mid-air double jump).
  - [x] **K-04 (`src/games/tractor-hill-hauler.js`):** *Tractor Hill Hauler* — Dual-pedal (`GO` / `SLOW`) Newtonian hill-climbing and load-balancing with tumbling pumpkins.
  - [x] **K-05 (`src/games/bulldozer-quarry-push.js`):** *Quarry Dozer Push* — Top-down tracked bulldozer with fixed bottom-left direct-heading virtual joystick, exponential momentum decay, concave blade cluster physics, and 3-stage progression (Clear Lot $\rightarrow$ Obstacles $\rightarrow$ Dual-Coded Color Sort).
  - [ ] **K-06 (`src/games/barn-loft-climber.js`):** *Barn Loft Climber* — Vertical spatial anticipation jumping up stacked hay-loft platforms (Stage 1: wide auto-bounce hay platforms with trailing hay-wagon safety net; Stage 2: moving pulley beams and numbered star collection).
