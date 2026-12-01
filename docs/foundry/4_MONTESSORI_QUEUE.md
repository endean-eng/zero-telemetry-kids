# `4_MONTESSORI_QUEUE.md` — Public-Domain Montessori & Early Childhood Seed Specifications

All modules in this queue derive directly from century-old, public-domain **Montessori Sensorial, Practical Life, Numeracy, and Language apparatuses** (1909–1914) combined with state Early Learning and Development Standards for 36-to-48-month-olds.

To compile any item below in a single pass, prompt the agent:
> *"Compile Queue Item `<ID>` (`<Target File>`) strictly obeying `1_AGENTS.md`, `2_ENGINE_CONTRACT.md`, and `3_VISUAL_PRIMITIVES.md`."*

---

## Launch Triad (Phase 3 Modules)

### `L-01` — Shape & Color Barn Sort (`src/games/barn-shape-sort.js`)
* **Pedagogical Basis:** Montessori Geometric Cabinet & Chromatic Pairing.
* **Target Age & Skill:** 3.0–4.5 yrs; visual discrimination of shape and primary/secondary color.
* **State Machine:**
  1. Render 2 or 3 barn doors across the top/middle stage, each displaying a high-contrast geometric cutout (`circle`, `square`, `triangle`, `hexagon`) and color tint.
  2. Spawn 3 matching geometric tokens ($104 \times 104\text{ px}$) in the bottom staging tray.
  3. Speak prompt: *"Put the shapes into their matching barn doors!"*
  4. On drag release within $+24\text{ px}$ snap radius of the matching barn door, snap into place, call `audio.playSuccessChord()`, and speak the shape + color name (*"Red circle!"*).

### `L-02` — Tractor Harvest Counting 1–10 (`src/games/tractor-harvest-count.js`)
* **Pedagogical Basis:** Montessori Spindle Box & Number Rods (One-to-One Correspondence).
* **Target Age & Skill:** 3.0–4.5 yrs; cardinality and counting $1\text{–}10$.
* **State Machine:**
  1. Render a green tractor pulling a grain wagon displaying a large numeral ($1$ through $10$).
  2. Spawn a patch of draggable harvest items (pumpkins, corn ears, apples) in the field below.
  3. On each valid drop into the wagon bed, increment the wagon counter, play an ascending pentatonic note, and speak the current count aloud (*"One... Two... Three!"*).
  4. Once the target count is reached, play `audio.playSuccessChord()`, animate the tractor driving across the screen, and spawn the next number round.

### `L-03` — Letter & Phonics Bubble Pop (`src/games/phonics-bubble-pop.js`)
* **Pedagogical Basis:** Phonemic awareness (associating letter glyphs with phonetic sounds).
* **Target Age & Skill:** 3.0–4.5 yrs; stress-free tap recognition of uppercase/lowercase letters and phonetic sounds.
* **State Machine:**
  1. Float 4 oversized translucent bubbles ($120 \times 120\text{ px}$) gently upward/across the screen containing high-contrast letters.
  2. Speak target prompt: *"Pop the bubble with the letter S... sss!"*
  3. Tapping the matching bubble bursts it with an SVG star particle ring and `audio.playSuccessChord()`; tapping a distractor bubble gently wobbles it and speaks its letter name so every tap is educational.

---

## Montessori Sensorial & Practical Life Expansion Queue (Phase 6)

### `M-01` — Silo & Pin Cylinder Fit (`src/games/silo-cylinder-fit.js`)
* **Apparatus:** Montessori Knobbed Cylinders (Blocks 1–3).
* **Skill:** Visual discrimination of diameter and height; 1-to-1 dimensional matching with physical Control of Error.
* **Mechanic:**
  1. Render a `1000 x 560` foundation socket bench (`BENCH_DATUM_Y = 225`, `SLOT_X = [205, 402, 598, 795]`) and bottom staging tray (`TRAY_BASELINE_Y = 510`).
  2. **Stage 1 (`Width Fit`):** 4 constant-height cylinders (`h = 112`) with Weber-ratio graduated diameters (`w in [44, 64, 88, 116]`, $\ge 25\%$ steps) ordered monotonically across the bench.
  3. **Stage 2 (`Width & Height`):** Simultaneous inverse width-to-height progression (`[(44, 134), (66, 108), (90, 86), (116, 66)]`) shuffled across all 4 foundation sockets.
  4. **Isolation of Quality & Ergonomics:** All 4 cylinders share an identical color finish within each round (alternating Corrugated Grain Silos and Machinery Hitch Pins across rounds), include a `120 x 155` invisible hitbox expansion, and enforce a 5-branch physical Control of Error state machine (exact match flush datum seating at `225 + depth`, too-wide rim-bump rattle, too-narrow loose angular wobble, height-mismatch datum alert, and open-air gentle return).

### `M-02` — Barn Stall Color Tablets (`src/games/barn-color-tablets.js`)
* **Apparatus:** Montessori Color Tablets (Box 2 Chromatic Pairing & Box 3 Single-Hue Luminance Grading).
* **Skill:** Chromatic pairing, color vocabulary, and single-hue lightness seriation (`Lightest` to `Darkest`).
* **Mechanic:**
  1. Render a `1000 x 560` unified SVG farm workbench with an upper barn stall / luminance ledge zone and bottom wooden staging tray (`TRAY_Y = 444`), wrapping every wooden-framed color tablet in an oversized `148 x 136` world-unit invisible touch hitbox.
  2. **Stage 1 (`Color Pairs` — Color Box 2):** Draw 4 distinct hues per round from all 6 canonical `ZTK_CORE_COLORS` using a non-repeating shuffle bag; pair wooden-framed tablets into gabled barn stalls (`STAGE1_X = [175, 392, 608, 825]`, `#ffffff` interior stall doors) with mandatory `ZTK_DUAL_CUES.renderEmblem()` icons and spoken color confirmation. Auto-promotes after 3 consecutive rounds.
  3. **Stage 2 (`Light to Dark` — Color Box 3):** Order 5 precomputed monochromatic swatches of a single hue family (`Blue`, `Red`, `Green`, or `Purple`, spaced by $\Delta L^* \approx 16\text{–}18$ and anchored on `ZTK_PALETTE`) from `Lightest` (sun side) to `Darkest` (moon side) across 5 recessed wooden ledge slots (`STAGE2_X = [148, 324, 500, 676, 852]`) with directional Control of Error (`"closer to the sun"` vs. `"closer to the moon"`).

### `M-03` — Hay Bale Tower Seriation (`src/games/hay-bale-seriation.js`)
* **Apparatus:** Montessori Pink Tower & Brown Stair.
* **Skill:** Dimensional seriation (ordering from widest base to narrowest peak) with uniform-finish Isolation of Quality.
* **Mechanic:**
  1. Render a unified `1000 x 560` SVG world with a left-side flatbed trailer (`cx = 275`, deck datum `y = 448`) inside `#hbs-rig-group` and a right-side vertical staging yard (`cx = 730`) holding pieces in a guaranteed non-sorted vertical shuffle.
  2. **Stage 1 (`Guided Stack`):** 4 graduated tiers (`[(268, 66), (208, 60), (152, 54), (102, 48)]`, `y = 220..448`) with dashed pyramid silhouette guides and active-tier highlight. Auto-promotes to Stage 2 after 3 consecutive rounds.
  3. **Stage 2 (`Free Seriation`):** 5 graduated tiers (`[(284, 62), (228, 56), (176, 50), (128, 46), (86, 42)]`, `y = 192..448`) stacked onto a bare flatbed deck with zero silhouette guides.
  4. **Isolation of Quality & Control of Error:** Alternates uniform-finish Hay Bales (`ZTK_PALETTE.SUN_YELLOW`) and Excavator Buckets (`ZTK_PALETTE.PUMPKIN_ORANGE`) across rounds, wraps each piece in a non-overlapping `max(w + 36, 152) x 78` hitbox, accepts drops across the `[75, 475] x [110, 488]` flatbed column, and gives premature smaller pieces a `260 ms` wobble + `playGentleThud()` + spoken hint before returning to staging.

### `M-04` — Grain Cart Zero & Spindles (`src/games/grain-cart-spindles.js`)
* **Apparatus:** Montessori Spindle Box (introducing the concept of `0` as an empty set and exact-pool remainder Control of Error).
* **Skill:** Numeracy $0\text{–}4$, empty-set recognition (`0`), and simultaneous multi-bin distribution with self-correcting remainder math.
* **Mechanic:**
  1. Render a unified `1000 x 560` SVG rail yard with `4` (Stage 1) or `5` (Stage 2) coupled, uniform-finish numbered grain carts (`#gcs-train-group`, `y = 115..336`) above a wooden supply trough (`y = 362..534`) holding the **exact total sum** of loose corn ears or pumpkins ($S = \sum T_i$, $6 \le S \le 10$).
  2. **Stage 1 (`Meet Zero`):** 4 carts ordered monotonically left-to-right with `0` always first (`[0, 1, 2, 3]`, `[0, 1, 2, 4]`, `[0, 1, 3, 4]`) and a subtle dashed `"EMPTY"` scaffold watermark above the `0` hopper. Auto-promotes after 3 consecutive rounds.
  3. **Stage 2 (`Spindle Box`):** 5 carts in shuffled order (`[0, 1, 2, 3, 4]`, `[0, 1, 1, 2, 4]`, `[0, 1, 2, 2, 4]`, `[0, 1, 2, 3, 3]`) with the watermark removed so the child identifies `0` purely by its numeral placard in any position.
  4. **Bi-Directional Drag & Exact-Pool Control of Error:** Dropping an item onto the `0` cart triggers a `240 ms` gentle horizontal rim-bounce, `playGentleThud()`, and `"Zero means empty! Leave zero empty!"` before returning to the trough. Non-zero carts allow overfilling (up to `6` visible fanned items) and bi-directional drag-out (`trough <-> cart` and `cart <-> cart`). Emptying the trough auto-evaluates the train: exact matches celebrate and roll the coupled train off-screen, while mismatches highlight overfilled (`PUMPKIN_ORANGE`) and underfilled (`SKY_BLUE`) cart placards with a spoken transfer cue without resetting progress.

### `M-05` — Tractor Sandpaper Letter Trace (`src/games/tractor-letter-trace.js`)
* **Apparatus:** Montessori Sandpaper Letters (`s`, `m`, `a`, `t`, `c`, `p`).
* **Skill:** Directional stroke formation and phonetic sound reinforcement.
* **Mechanic:** Child drags a miniature green tractor along a wide, high-contrast dirt furrow shaped like a letter from the green start star to the checkered flag, uncovering crops along the path.

### `M-06` — Machinery Geometric Patch (`src/games/machine-patch-shapes.js`)
* **Apparatus:** Montessori Geometric Cabinet Insets.
* **Skill:** Plane geometry recognition (`circle`, `square`, `triangle`, `rectangle`, `trapezoid`, `hexagon`).
* **Mechanic:** Drag geometric sheet-metal patches onto matching cutouts on a friendly combine harvester or barn roof.

### `M-07` — Acoustic Hay Bale Match (`src/games/acoustic-bale-match.js`)
* **Apparatus:** Montessori Sound Cylinders & Montessori Bells.
* **Skill:** Auditory pitch discrimination and pairing.
* **Mechanic:** Tap hay bales on the left to hear a Web Audio pentatonic pitch, then drag it to the hay bale on the right that plays the identical frequency.

### `M-11` — World Size Compare (`src/games/world-scale-compare.js`)
* **Apparatus:** Montessori Sensorial Semantic Real-World Scale & Seriation (`M-11`).
* **Skill:** Real-world size discrimination, mute-first relative scale recognition, and Smallest-to-Biggest seriation across 20 farm and everyday objects (`1.0 cm` Ladybug to `1250.0 cm` Barn).
* **Mechanic:**
  1. Render a `1000 x 560` inline SVG meadow stage with a mute-first **Dual-Circle Relative-Scale Emblem** in the top prompt pill (pulsing on mode switches and wrong taps/drops) and manual-only 3-stage toggling.
  2. **Stage 1 (`Pair Tap`):** `2` equal-sized cards (`ratio >= 5.0`), locked in `3`-round batches (`BIGGER x 3`, then `SMALLER x 3`).
  3. **Stage 2 (`Group Pick`):** `3` or `4` equal-sized cards; tap the extremum clearing all distractors by `>= sqrt(10)` (`3.1623x`), allowing comparable-scale distractors.
  4. **Stage 3 (`Order Scale`):** Drag `3` or `4` cards (adjacent steps `>= 3.1623x`) into locked left-to-right `Smallest -> Biggest` pedestal slots using single-`pointerId` `getScreenCTM()` projection.
  5. **Shared-Baseline Reveal:** Morph sprites onto `y = 468` using clamped power-law height scaling (`H_min >= 36`) and insert non-subjective `<` / `>` inequality medallions (`2400 ms` hold with `280 ms` tap-to-expedite guard).

---

## Kinematic Action & Intuitive Physics Queue (Track 3)

### `K-05` — Quarry Dozer Push (`src/games/bulldozer-quarry-push.js`)
* **Pedagogical & Motor Basis:** 2D directional vector mapping, heavy-equipment spatial planning, cardinality ($3\text{–}8$ items per wave), and ADR-003 dual-coded chromatic sorting.
* **Target Age & Skill:** 3.0–6.0 yrs; single-thumb fixed virtual joystick steering with exponential momentum decay (`~220 ms` stop), multi-boulder concave blade pushing, obstacle navigation, and non-punitive color sorting.
* **State Machine:**
  1. Render a `1000 x 560` top-down construction earthworks arena bounded by a `52px` anti-pinning sloped earthen berm stand-off zone, a fixed bottom-left virtual joystick at `(135, 425)` (`168px` bezel, `230 x 230 px` palm-isolated capture zone, `14%` deadzone), and a `SUN_YELLOW` tracked bulldozer with a `116px` 3-circle concave moldboard blade.
  2. Spawn a randomized wave of $N \in \{3, 4, 5, 6, 7, 8\}$ boulders placed via clearance-checked rejection sampling (excluding joystick, HUD, dozer spawn, pit rims, obstacles, and neighbor boulders).
  3. **Stage 1 (`Clear Lot`):** Push $N$ neutral boulders into 1 large quarry pit (`r = 66px`, magnetic capture lip `r + 18px`) with ascending pentatonic chimes and spoken running count.
  4. **Stage 2 (`Obstacles`):** Navigate around fixed concrete jersey barriers with smooth MTV sliding separation and throttled `playGentleThud()` feedback.
  5. **Stage 3 (`Color Sort`):** Push dual-coded `BARN_RED` (Heart emblem) and `SKY_BLUE` (Water-Drop emblem) boulders into matching `ZTK_DUAL_CUES` quarry pits; wrong-pit entries gently pop back onto the dirt pad (`110 px/s` radial impulse) with `playGentleThud()` and a spoken hint.

### `K-06` — Barn Loft Climber (`src/games/barn-loft-climber.js`)
* **Pedagogical & Motor Basis:** Vertical spatial anticipation, bilateral two-thumb motor coordination, ordinal height counting, and non-punitive platforming physics.
* **Target Age & Skill:** 3.0–6.0 yrs; Stage 1 single-finger slide / rocker steering with automatic upward bounce and trailing safety net recovery; Stage 2 bilateral rocker + manual jump timing with `150 ms` input buffering, `120 ms` coyote time, moving pulley beams, `+2` star collection, and gentle critter knockback.
* **State Machine:**
  1. Render a unified `1000 x 560` SVG barn shaft (`x in [110, 890]`) flanked by scrolling timber barn columns (`x = -500..110`, `890..1500`), cycling across 3 Open Biome backdrops (Ground Stalls, High Rafters, Cupola Sky) every `15` rafters, with a trailing **Hay Wagon Safety Net** anchored at `screenY = 514`.
  2. Procedurally generate reachable rafters obeying $g = 1180\text{ u/s}^2$, $v_{\mathrm{jump}} = -620\text{ u/s}$ ($H_{\max} \approx 162.9\text{ u}$), vertical spacing $\Delta y \in [78, 108]$ ($\le 0.66 \, H_{\max}$), and horizontal span $|\Delta x| \le 255$ (Stage 1) / $\le 235$ (Stage 2), inserting a full-width **Barn Cupola Milestone** every `15` platforms.
  3. **Stage 1 (`Auto-Bounce`):** Wide golden hay bales and rafters (`190–230` units) auto-bounce the orange striped Barn Cat (`vy = -620`) on every downward landing with pentatonic chimes and spoken height counting; landing in the trailing Hay Wagon Safety Net plays `playGentleThud()`, puffs golden straw, and auto-launches right back up (`vy = -590`).
  4. **Stage 2 (`Jump & Critters`):** Bilateral controls with independent `movePointerId` (bottom-left `[ ◀ | ▶ ]` rocker pad) and `jumpPointerId` (bottom-right `TRACTOR_GREEN` `JUMP` button), narrower rafters (`124–156` units), horizontally gliding Pulley Beams (`cat.x += plat.vx * dt` carry), floating `+2` Numbered Stars, and patrolling Barn Critters (Chickens, Barn Mice, Sleepy Owls) that apply gentle non-punitive knockback + `750 ms` shimmer invulnerability.
