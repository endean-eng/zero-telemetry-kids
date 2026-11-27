<!-- Target Path: docs/decisions/ADR-003_2026-11-25_CVD-Safe-Luminance-Staircased-Palette-And-Dual-Coding.md -->
# ADR-003: CVD-Safe Luminance-Staircased Core Palette and Dual-Coding Invariant

* **Status:** Implemented
* **Date:** 2026-11-25
* **Author:** Elijah N. Dean, BSME (`endean-eng` / Dean Innovative Design LLC)
* **Target Specification:** `zero-telemetry-kids` v1.1 Visual Primitives, Mini-Game Modules & Companion Portal (`index.html`, `AGENTS.md`, `docs/foundry/3_VISUAL_PRIMITIVES.md`, `src/palette.js`, `src/registry.js`, `src/games/*.js`, `sw.js`, and `kids-deaninno-site/src/_includes/base.njk`)
* **Supersedes / Refines:** Extends ADR-001 (Launcher Touch-Action Pan-Y and 450ms Long-Press Activation) and Transactional Service Worker Cache Updates; supersedes Section 1 of `docs/foundry/3_VISUAL_PRIMITIVES.md`

---

## 1. Context & Problem Statement

In `endean-eng/zero-telemetry-kids` (ZTK) and its companion parent portal (`kids-deaninno-site`), early childhood mini-games target children aged 3 to 5 years. Approximately 8% of biological males and 0.5% of biological females exhibit inherited Color Vision Deficiency (CVD)—predominantly red-green dichromacy or anomalous trichromacy (deuteranopia/deuteranomaly and protanopia/protanomaly). At the same time, preschool Montessori pedagogy requires preserving real-world primary and secondary color vocabulary (`Yellow`, `Green`, `Orange`, `Blue`, `Red`, `Purple`) rather than substituting abstract scientific chart hues (such as replacing green grass or tractors with cyan).

Quantitative colorimetric auditing of the legacy 6-color palette defined in `docs/foundry/3_VISUAL_PRIMITIVES.md` and `index.html` (`#dc2626` Barn Red, `#16a34a` Tractor Green, `#f59e0b` Sun Amber, `#2563eb` Sky Blue, `#7c3aed` Plum Purple, `#ea580c` Pumpkin Orange) using Machado, Oliveira, and Fernandes (2009) full dichromacy simulation matrices (cross-checked against Vienot 1999) and CIEDE2000 ($\Delta E_{00}$) perceptual distance reveals four structural defects:

1. **Sub-JND Blue/Purple Collapse Under Deuteranopia:** Legacy `SKY_BLUE` (`#2563eb`, $L^* = 46.1$) and `PLUM_PURPLE` (`#7c3aed`, $L^* = 43.4$) collapse to $\Delta E_{00} = 0.47$ ($\Delta L^* = 0.1$) under Machado deuteranopia (and $\Delta E_{00} = 0.59$ under Vienot deuteranopia). Because human Just Noticeable Difference (JND) sits near $\Delta E_{00} \approx 1.0\text{--}2.3$, these two sorting colors are mathematically indistinguishable twins to a deuteranopic child, breaking Montessori Control of Error in color-matching modules.
2. **Red/Green and Red/Orange Olive-Plane Compression:** Under deuteranopia, legacy `TRACTOR_GREEN` (`#16a34a`, $L^* = 58.8$) and `BARN_RED` (`#dc2626`, $L^* = 47.9$) collapse to $\Delta E_{00} = 7.95$ ($\Delta L^* = 3.6$), while `PUMPKIN_ORANGE` (`#ea580c`, $L^* = 56.6$) and `BARN_RED` also sit at $\Delta E_{00} = 7.95$. Under protanopia, L-cone attenuation darkens `SUN_AMBER` (`#f59e0b`) onto `TRACTOR_GREEN` ($\Delta E_{00} = 8.84$).
3. **Luminance Pile-Up (Grayscale Failure):** Legacy `PUMPKIN_ORANGE` ($L^* = 56.6$) and `TRACTOR_GREEN` ($L^* = 58.8$) differ by only $\Delta L^* = 2.2$, while `SKY_BLUE` ($L^* = 46.1$), `BARN_RED` ($L^* = 47.9$), and `PLUM_PURPLE` ($L^* = 43.4$) cluster inside a $4.5$-unit lightness band.
4. **Cross-Module Token Drift & Hue-Only Mechanics:** Existing mini-games hardcode ad-hoc Tailwind hex literals inline (e.g., `#0284c7`, `#ef4444`, `#eab308`, `#22c55e`) rather than reading shared CSS custom properties or a canonical token map, and several mechanics encode state primarily via color fills (e.g., Stage 2 colored water/flower pairs in `sprinkler-sprout-defense.js` or green/red feedback flashes in `pasture-fence-hopper.js`).

---

## 2. Decision & Governing Mechanics

We adopt a **Two-Tier Visual Architecture ("Locked Core" vs. "Open Biome")**, a **Mathematically Verified 6-Color CIE $L^*$ Luminance-Staircased Core Palette**, and a mandatory **"Never Hue Alone" Dual-Coding Invariant** enforced across `zero-telemetry-kids` and `kids-deaninno-site`.

### 2.1 Two-Tier Visual Architecture ("Locked Core" vs. "Open Biome")

To unify visual identity across all ZTK mini-games and the parent website without imposing monotonous screen layouts, visual styling is strictly partitioned into two layers:

* **Tier 1 — Locked Core Layer (Mandatory Shared Tokens):** Governs (a) structural ink, borders, and surface neutrals (`--ztk-ink`, `--ztk-ink-muted`, `--ztk-bg-sky`, `--ztk-surface`, `--ztk-border`), (b) launcher cards, HUD buttons, and `ParentGate` rings, (c) the **6 canonical interactive gameplay colors** plus `--ztk-soil` earth neutral, and (d) companion website action/link tokens. Every game module and portal page MUST consume these exact hex coordinates.
* **Tier 2 — Open Biome Layer (Unconstrained Creative Freedom):** Governs non-interactive environmental backdrops and atmospheric theming—including sky gradients (such as day/sunset/night cycles in `pasture-fence-hopper.js`), rolling hills, pasture textures, quarry stone, wood grain, clouds, and decorative scenery.
* **Background Figure-Ground Envelope:** Open Biome backgrounds are unrestricted in hue but MUST NOT interfere with interactive foreground targets. Every interactive foreground sprite retains the mandatory `3px` to `5px` `#0f172a` (`--ztk-ink`) outline stroke, and background surfaces directly behind interactive pieces must maintain clean visual separation from the 6 locked foreground fills.

```mermaid
%%{init: {'theme': 'base', 'flowchart': {'wrappingWidth': 380, 'nodeSpacing': 35, 'rankSpacing': 40, 'curve': 'basis'}, 'themeVariables': { 'primaryColor': '#1e293b', 'primaryTextColor': '#f8fafc', 'primaryBorderColor': '#64748b', 'lineColor': '#94a3b8', 'edgeLabelBackground': '#1e293b', 'fontFamily': 'Consolas, monospace', 'fontSize': '15px'}}}%%
flowchart TB
    Start(["🎨 Visual Element Authored for ZTK Game or Portal"])

    subgraph Tier1["Tier 1: Visual Layer Classification"]
        DecLayer{"Interactive Target, UI Control,<br/>or Semantic Status Cue?"}
        BiomePath["Open Biome Layer<br/>(Skies, Hills, Wood, Dirt, Clouds)<br/>Creative Freedom Within Figure-Ground Envelope"]
        CorePath["Locked Core Layer<br/>Bind Exact ADR-003 Hex / CSS Variable<br/>+ Mandatory 3px-5px #0f172a Sprite Ink"]
    end

    subgraph Tier2["Tier 2: Dual-Coding & Contrast Verification Gate"]
        DecHueRule{"Does Hue Encode a Control,<br/>Target Match, or Feedback State?"}
        DualCode["Apply Never-Hue-Alone Binding:<br/>Pair Color with Silhouette, Icon, Pattern,<br/>Spatial Lock, or Spoken Prompt"]
        DecWeb{"Rendered Unbordered on<br/>Website Text or CTA Button?"}
        WebContrast["Enforce WCAG AA Contrast Floor:<br/>Links >= 4.5:1 | Solid Fill Paired Text >= 4.5:1"]
    end

    subgraph Tier3["Tier 3: Synchronized Repository & Portal Outputs"]
        ZtkOut(["🚀 ZTK PWA Shell & src/games/*.js<br/>(Unified Core + Unique Per-Game Biomes)"])
        PortalOut(["🌐 kids-deaninno-site Portal<br/>(Shared :root Tokens + Accessible UI)"])
    end

    %% Lock Tier 1 -> Tier 2 -> Tier 3 Top-to-Bottom Hierarchy
    BiomePath & CorePath ~~~ DecHueRule
    DualCode & WebContrast ~~~ ZtkOut & PortalOut

    Start --> DecLayer
    DecLayer -- "NO (Decorative Environment)" --> BiomePath
    DecLayer -- "YES (Core Interactive / UI)" ==> CorePath
    BiomePath --> ZtkOut

    CorePath --> DecHueRule
    DecHueRule -- "YES (Interactive Rule / Status)" ==> DualCode
    DecHueRule -- "NO (Neutral Chrome / Surface)" --> DecWeb
    DualCode --> DecWeb

    DecWeb -- "YES (Portal / HUD Text)" ==> WebContrast
    DecWeb -- "NO (Outlined SVG Sprite)" ==> ZtkOut
    WebContrast ==> PortalOut
    WebContrast -.-> ZtkOut

    style DecLayer fill:#2e2310,stroke:#f59e0b,stroke-width:2px,color:#fde68a
    style DecHueRule fill:#2e2310,stroke:#f59e0b,stroke-width:2px,color:#fde68a
    style DecWeb fill:#2e2310,stroke:#f59e0b,stroke-width:2px,color:#fde68a
    style ZtkOut fill:#064e3b,stroke:#10b981,stroke-width:2px,color:#ecfdf5
    style PortalOut fill:#1e3a8a,stroke:#3b82f6,stroke-width:2px,color:#eff6ff
```

### 2.2 Mathematically Verified 6-Color Luminance-Staircased Core Palette

To preserve recognizable preschool color names (`Yellow`, `Green`, `Orange`, `Blue`, `Red`, `Purple`) while guaranteeing discriminability under deuteranopia, protanopia, tritanopia, and pure grayscale, all 6 canonical gameplay tokens are locked into a **uniform, strictly monotonic CIE $L^*$ luminance staircase** (`min adjacent step = 11.25`, `max adjacent step = 16.27`, step spread `5.02`) across both dichromatic confusion planes:

* **Warm Confusion Plane (Red-Green-Orange-Yellow):** `SUN_YELLOW` ($L^* = 89.1$) > `TRACTOR_GREEN` ($L^* = 72.8$) > `PUMPKIN_ORANGE` ($L^* = 58.4$) > `BARN_RED` ($L^* = 35.6$). Placing `TRACTOR_GREEN` **above** `PUMPKIN_ORANGE` in lightness is mathematically critical: under protanopia, L-cone attenuation darkens orange and red while leaving green bright, widening their separation rather than collapsing them onto the same lightness plane.
* **Cool Confusion Plane (Blue-Purple):** `SKY_BLUE` ($L^* = 47.1$) > `PLUM_PURPLE` ($L^* = 22.3$), enforcing a $\Delta L^* = 24.8$ lightness split across the blue-violet axis while clamping `PLUM_PURPLE` above the $L^* = 20$ near-black visibility cliff (HSV $V = 46.7$%).

| Rank | Semantic Token | CSS Variable | Hex | CIE $L^*$ | Adjacent $\Delta L^*$ | Hue Angle | Paired Text on Fill | Contrast on Fill | Contrast vs `#ffffff` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `1` | `SUN_YELLOW` | `--ztk-yellow` | `#fde02e` | `89.1` | `--` | `51.6 deg` | `#0f172a` | `13.5 : 1` (AAA) | `1.3 : 1` (outline req.) |
| `2` | `TRACTOR_GREEN` | `--ztk-green` | `#24cc78` | `72.8` | `16.3` | `150.0 deg` | `#0f172a` | `8.5 : 1` (AAA) | `2.1 : 1` (outline req.) |
| `3` | `PUMPKIN_ORANGE` | `--ztk-orange` | `#e66608` | `58.4` | `14.5` | `25.4 deg` | `#0f172a` | `5.3 : 1` (AA) | `3.4 : 1` (AA Graph) |
| `4` | `SKY_BLUE` | `--ztk-blue` | `#0b74ba` | `47.1` | `11.3` | `204.0 deg` | `#ffffff` | `5.0 : 1` (AA) | `5.0 : 1` (AA Text) |
| `5` | `BARN_RED` | `--ztk-red` | `#a51826` | `35.6` | `11.5` | `354.0 deg` | `#ffffff` | `7.6 : 1` (AAA) | `7.6 : 1` (AAA) |
| `6` | `PLUM_PURPLE` | `--ztk-purple` | `#4e1877` | `22.3` | `13.3` | `274.1 deg` | `#ffffff` | `12.2 : 1` (AAA) | `12.2 : 1` (AAA) |

> [!IMPORTANT]
> **Hard Luminance Boundary Constraints (Top & Bottom of Staircase):**
> 1. **Light Fill Outlines:** `SUN_YELLOW` (`#fde02e`) and `TRACTOR_GREEN` (`#24cc78`) MUST ALWAYS be enclosed by the mandatory `3px` to `5px` `--ztk-ink` (`#0f172a`) stroke on light backgrounds (`13.5 : 1` and `8.5 : 1` stroke contrast). Never render unbordered text in `#fde02e` or `#24cc78` on light backgrounds; use the dedicated accessible UI tokens in Section 2.4.
> 2. **Dark Fill Floor (`PLUM_PURPLE` Clamp):** `#4e1877` ($L^* = 22.3$, `1.46 : 1` against `#0f172a` ink) is the **strict lower lightness floor**. Do NOT darken `PLUM_PURPLE` further. Whenever a purple interactive element sits adjacent to dark slate cutouts (e.g., `#1e293b` shape holes in `barn-shape-sort.js`), preserve high-contrast white door backings or `#94a3b8` dashed perimeter rings so the dark cutout silhouette remains unmistakably separated from the barn wall.

### 2.3 Quantitative Dichromacy Verification (Legacy vs. ADR-003)

Contrast ratio follows WCAG 2.1 relative luminance $Y = 0.2126 R_{\mathrm{lin}} + 0.7152 G_{\mathrm{lin}} + 0.0722 B_{\mathrm{lin}}$:

$$C_{\mathrm{ratio}} = \frac{Y_{\mathrm{hi}} + 0.05}{Y_{\mathrm{lo}} + 0.05}$$

Every pairwise combination across the 6 canonical gameplay tokens was evaluated in CIE $L^*a^*b^*$ (D65) using CIEDE2000 ($\Delta E_{00}$) under Normal vision and Machado (2009) severity `1.0` linear-sRGB dichromacy projections (with Vienot 1999 cross-verification):

| Vision Regime | Legacy Worst Pair & $\Delta E_{00}$ | ADR-003 Worst Pair & $\Delta E_{00}$ | Worst-Case Gain | Floor Status (`>= 13.5`) |
| :--- | :--- | :--- | :--- | :--- |
| Normal Trichromacy | `Orange / Red` (`14.37`) | `Orange / Red` (`28.92`) | `2.01x` | PASS |
| Deuteranopia (Machado 2009) | `Blue / Purple` (`0.47`) | `Green / Orange` (`14.78`) | `31.45x` | PASS |
| Protanopia (Machado 2009) | `Blue / Purple` (`4.82`) | `Yellow / Green` (`14.69`) | `3.05x` | PASS |
| Tritanopia (Machado 2009) | `Orange / Red` (`7.07`) | `Orange / Red` (`20.28`) | `2.87x` | PASS |
| Deuteranopia (Vienot 1999) | `Blue / Purple` (`0.59`) | `Green / Orange` (`14.40`) | `24.41x` | PASS |
| Protanopia (Vienot 1999) | `Blue / Purple` (`7.19`) | `Yellow / Green` (`13.81`) | `1.92x` | PASS |

Critical pair-by-pair Machado (2009) verification confirms elimination of every legacy collision axis:

| Critical Color Pair | Normal ($\Delta E_{00}$) | Deuteranopia ($\Delta E_{00}$ / $\Delta L^*$) | Protanopia ($\Delta E_{00}$ / $\Delta L^*$) | Tritanopia ($\Delta E_{00}$ / $\Delta L^*$) |
| :--- | :--- | :--- | :--- | :--- |
| `SKY_BLUE` vs `PLUM_PURPLE` | `34.61` (was `15.12`) | `18.14` / `21.8` (was `0.47`) | `23.40` / `27.4` (was `4.82`) | `45.18` / `27.1` (was `18.87`) |
| `TRACTOR_GREEN` vs `BARN_RED` | `79.54` (was `72.46`) | `29.47` / `30.9` (was `7.95`) | `48.78` / `48.3` (was `23.93`) | `72.84` / `35.4` (was `65.48`) |
| `PUMPKIN_ORANGE` vs `BARN_RED` | `28.92` (was `14.37`) | `24.18` / `22.5` (was `7.95`) | `25.20` / `23.7` (was `12.41`) | `20.28` / `20.1` (was `7.07`) |
| `TRACTOR_GREEN` vs `PUMPKIN_ORANGE` | `60.63` (was `62.19`) | `14.78` / `8.4` (was `11.19`) | `21.39` / `24.6` (was `12.56`) | `69.31` / `15.3` (was `66.54`) |
| `SUN_YELLOW` vs `TRACTOR_GREEN` | `33.46` (was `45.60`) | `20.83` / `19.7` (was `19.30`) | `14.69` / `11.2` (was `8.84`) | `42.19` / `13.5` (was `57.97`) |
| `TRACTOR_GREEN` vs `SKY_BLUE` | `51.28` (was `56.01`) | `49.80` / `25.8` (was `55.39`) | `51.60` / `25.2` (was `58.12`) | `22.81` / `23.0` (was `17.80`) |
| `BARN_RED` vs `PLUM_PURPLE` | `33.97` (was `37.00`) | `48.95` / `16.7` (was `42.99`) | `39.82` / `4.2` (was `32.49`) | `29.87` / `14.7` (was `24.97`) |

### 2.4 Shared CSS Token Contract (`zero-telemetry-kids` & `kids-deaninno-site`)

Both `zero-telemetry-kids/index.html` and `kids-deaninno-site/src/_includes/base.njk` MUST define the unified `:root` token block below. Legacy variable aliases (`--barn-red`, `--tractor-green`, `--primary`, etc.) map directly to the canonical `--ztk-*` tokens during migration so zero downstream selectors break:

```css
:root {
  /* Tier 1A: Structural Ink, Neutrals & Earth Accent */
  --ztk-ink: #0f172a;          /* L* 8.0  | Mandatory 3px-5px sprite outline & primary text (17.9:1 on #fff) */
  --ztk-ink-muted: #475569;    /* L* 35.7 | Secondary copy & captions (7.6:1 on #fff, 7.1:1 on #f0f9ff) */
  --ztk-bg-sky: #f0f9ff;       /* L* 97.4 | Default calm app & portal page canvas */
  --ztk-surface: #ffffff;      /* L* 100  | Launcher cards, HUD pills, portal containers */
  --ztk-border: #cbd5e1;       /* L* 84.9 | Soft structural dividers */
  --ztk-soil: #78350f;         /* L* 30.8 | Earth/wood structural accent (wagons, trunks, stems) */

  /* Tier 1B: 6 Canonical CVD-Safe, Luminance-Staircased Gameplay Colors */
  --ztk-yellow: #fde02e;       /* L* 89.1 | Paired fill text: #0f172a (13.5:1 AAA) */
  --ztk-green: #24cc78;        /* L* 72.8 | Paired fill text: #0f172a (8.5:1 AAA)  */
  --ztk-orange: #e66608;       /* L* 58.4 | Paired fill text: #0f172a (5.3:1 AA)   */
  --ztk-blue: #0b74ba;         /* L* 47.1 | Paired fill text: #ffffff (5.0:1 AA)   */
  --ztk-red: #a51826;          /* L* 35.6 | Paired fill text: #ffffff (7.6:1 AAA)  */
  --ztk-purple: #4e1877;       /* L* 22.3 | Paired fill text: #ffffff (12.2:1 AAA) */

  /* Tier 1C: Paired Soft Tints (Badges, Callouts, Feedback Surfaces) */
  --ztk-yellow-tint: #fef9c3;  /* Pair with --ztk-amber-text (#92400e, 6.6:1) */
  --ztk-green-tint: #dcfce7;   /* Pair with --ztk-green-text (#14532d, 8.3:1) */
  --ztk-orange-tint: #ffedd5;  /* Pair with --ztk-ink (#0f172a, 15.6:1) */
  --ztk-blue-tint: #dbeafe;    /* Pair with --ztk-blue-text (#1e40af, 7.2:1) */
  --ztk-red-tint: #fee2e2;     /* Pair with --ztk-red (#a51826, 6.2:1) */
  --ztk-purple-tint: #f3e8ff;  /* Pair with --ztk-purple (#4e1877, 10.3:1) */

  /* Tier 1D: Unbordered Website UI / Text-Safe Tokens (kids-deaninno-site) */
  --ztk-link: var(--ztk-blue); /* #0b74ba | 5.0:1 on #ffffff, 4.7:1 on #f0f9ff (WCAG AA) */
  --ztk-green-ui: #15803d;     /* L* 46.9 | White-text web CTA buttons & privacy border (5.0:1) */
  --ztk-green-text: #14532d;   /* Dark green callout text on --ztk-green-tint (8.3:1) */
  --ztk-amber-text: #92400e;   /* Dark amber pill text on --ztk-yellow-tint (6.6:1) */
  --ztk-blue-text: #1e40af;    /* Dark blue pill text on --ztk-blue-tint (7.2:1) */

  /* Backward-Compatible Legacy Aliases (Remove After Full Repo Migration) */
  --bg-sky: var(--ztk-bg-sky);
  --bg-card: var(--ztk-surface);
  --ink-primary: var(--ztk-ink);
  --ink-muted: var(--ztk-ink-muted);
  --ink: var(--ztk-ink);
  --muted: var(--ztk-ink-muted);
  --border-soft: var(--ztk-border);
  --primary: var(--ztk-link);
  --barn-red: var(--ztk-red);
  --tractor-green: var(--ztk-green);
  --sun-amber: var(--ztk-yellow);
  --sky-blue: var(--ztk-blue);
  --plum-purple: var(--ztk-purple);
  --pumpkin-orange: var(--ztk-orange);
  --green: var(--ztk-green-ui);
  --orange: var(--ztk-orange);
}
```

For inline SVG generation inside zero-dependency ES6 mini-games (where SVG `fill="..."` attributes cannot always rely on inherited CSS variables across standalone exports), `src/palette.js` (zero-dependency ES6 constant export, registered in `sw.js` `PRECACHE_ASSETS`) will expose the frozen `ZTK_PALETTE` object as the single source of truth for all `src/games/*.js` modules and `src/registry.js` icons.

### 2.5 The "Never Hue Alone" Dual-Coding Invariant (`AGENTS.md` Rule 3.6)

Luminance separation is a defensive floor, not a standalone accessibility mechanism. Every interactive mechanic across ZTK and `kids-deaninno-site` MUST satisfy the **"Never Hue Alone"** invariant across three operational classes:

1. **Class 1 — Interactive Controls & Polarity Signals (Hard Requirement):**
   * Controls conveying opposite physical or UI actions (such as GO vs. BRAKE pedals in `tractor-hill-hauler.js`, active hold rings, favorite stars/hearts, or Install/Launch buttons on `kids-deaninno-site`) MUST pair color with (a) an unmistakable high-contrast geometric icon (e.g., forward right-pointing triangle/arrow for GO vs. stop octagon/vertical bars for BRAKE), (b) fixed spatial positioning, and (c) dark-ink or white-ink contrast meeting WCAG AA (`>= 4.5 : 1`).
2. **Class 2 — Color-Coded Gameplay Targets & Matching Rules (Canonical Secondary Cue Binding):**
   * Whenever a game requires matching a movable item, spray stream, or vehicle to a color-coded target (e.g., Stage 2 colored sprinklers/flowers in `sprinkler-sprout-defense.js`, Stage 3 color-coded quarry pits in `bulldozer-quarry-push.js`, or combined shape+color rounds in `barn-shape-sort.js`), each of the 6 canonical gameplay tokens MUST carry a redundant non-color visual cue from the table below alongside spoken color labeling via `speechApi.speak()`:

| Canonical Token | Hex | Luminance Rank | Default Redundant Shape / Emblem Cue | Default Redundant Rim / SVG Pattern Cue |
| :--- | :--- | :--- | :--- | :--- |
| `SUN_YELLOW` | `#fde02e` | `1 (Lightest)` | 5-point Star / Sunburst rays | Open dot array (`circle` stipple) |
| `TRACTOR_GREEN` | `#24cc78` | `2` | Leaf / Equilateral Triangle | Diagonal stripes (`45 deg`) |
| `PUMPKIN_ORANGE` | `#e66608` | `3` | Rounded Square / Ribbed Pumpkin | Vertical ribs / bars |
| `SKY_BLUE` | `#0b74ba` | `4` | Water Drop / Circle | Horizontal wave / ripple lines |
| `BARN_RED` | `#a51826` | `5` | Barn Gable / Heart / 4-petal Bloom | Cross-hatch / plus marks |
| `PLUM_PURPLE` | `#4e1877` | `6 (Darkest)` | Hexagon / Cluster of 3 Grapes | Double concentric ring / dashed rim |

   * **Narrow Montessori Isolation-of-Difficulty Exception:** If a future Montessori sensorial module isolates chromatic discrimination as its sole pedagogical objective (e.g., *Montessori Color Tablets* where identical rectangular tablets are matched purely by hue), geometric shape variation may be omitted ONLY IF (a) all tablets use strictly the ADR-003 luminance-staircased hex values (ensuring $\Delta E_{00} \ge 14.69$ across dichromacies), and (b) tapping any tablet speaks its color name aloud via `speechApi.speak()` for multimodal verification.
3. **Class 3 — Feedback States & Score Indicators:**
   * Never communicate success vs. gentle miss exclusively via a green vs. red tint shift (such as `.pfh-sky-counter.pop` vs. `.bump` in `pasture-fence-hopper.js`). Always pair visual tint feedback with unmistakable kinematic motion (upward pop/scale vs. gentle horizontal settle) and distinct synthesized audio cues (`audioApi.playSuccessChord()` vs. `audioApi.playGentleThud()`).

### 2.6 Repository & Portal Migration Scope

Upon acceptance of this ADR, implementation proceeds in a deterministic sequence (followed by `python3 tokenme-sync.py` and a `CACHE_NAME` increment in `sw.js`):

1. **Governance & Primitives:** Update `AGENTS.md` (add Section 3.6 "CVD-Safe Palette & Never Hue Alone Invariant") and rewrite Section 1 + SVG fill literals in `docs/foundry/3_VISUAL_PRIMITIVES.md`.
2. **Core Token Module & PWA Shell:** Create `src/palette.js`, append `./src/palette.js` to `PRECACHE_ASSETS` in `sw.js`, update `:root` and `.install-btn` (switch text to `--ztk-ink` `#0f172a` on `--ztk-green` `#24cc78`, or fill to `--ztk-green-ui` `#15803d` with `#ffffff` text) in `index.html`, update `manifest.json` barn icon fill from `#dc2626` to `#a51826`, and align launcher accent tokens in `src/registry.js`.
3. **Existing Mini-Game Modules (`src/games/*.js`):** Refactor hardcoded color tables and interactive sprites in `barn-shape-sort.js`, `sprinkler-sprout-defense.js` (add distinct petal/emblem silhouettes to Stage 2 colored flowers and water buckets), `tractor-hill-hauler.js` (verify GO/BRAKE icon + `#0f172a` text on `#24cc78` GO pedal and `#ffffff` text on `#a51826` BRAKE pedal), `tractor-harvest-count.js`, `hay-bale-bounce.js`, `pasture-fence-hopper.js`, and `phonics-bubble-pop.js` to import from `../palette.js`.
4. **Companion Website (`kids-deaninno-site`):** Sync `:root` in `src/_includes/base.njk` to the exact ADR-003 tokens, verify header gradient (`#0b74ba` -> `#075985`) and CTA buttons (`--ztk-green-ui` `#15803d` with `#ffffff` text, or `--ztk-green` `#24cc78` with `#0f172a` ink + `#0f172a` border matching the PWA aesthetic), and confirm all badge/pill contrast ratios clear `4.5 : 1`.

---

## 3. Rejected Alternatives & Technical Postmortems (DO NOT RE-IMPLEMENT)

* **Rejected Option 1 (Direct Port of Scientific 3-Channel Infographics Palette — Mid-Cerulean / Bright Gold / Deep Vermilion):** Substituting abstract engineering-chart colors (replacing green grass/tractors with cyan/cerulean) eliminates red-green confusion at the cost of breaking preschool real-world color literacy. Three-to-five-year-olds learning foundational color names require authentic, recognizable `Green`, `Red`, `Yellow`, `Orange`, `Blue`, and `Purple` tokens.
* **Rejected Option 2 (Placing `TRACTOR_GREEN` Darker Than `PUMPKIN_ORANGE` — Classic Dark Deere Green `#128a46` at $L^* = 50.4$ vs. Bright Orange `#ea680c` at $L^* = 59.4$):** Simulation under Machado (2009) protanopia proved that L-cone loss pulls orange down by roughly $10$ $L^*$ units, causing `PUMPKIN_ORANGE` and dark `TRACTOR_GREEN` to collide at identical perceived lightness ($\Delta L^* = 0.0$, $\Delta E_{00} = 7.63$), while simultaneously pulling dark green into `BARN_RED` under deuteranopia ($\Delta E_{00} = 7.26$). Elevating `TRACTOR_GREEN` (`#24cc78`, $L^* = 72.8$) above `PUMPKIN_ORANGE` (`#e66608`, $L^* = 58.4$) eliminates both collisions simultaneously.
* **Rejected Option 3 (Lighter Mid-Red `#b21a28` / Mid-Purple `#581c87` Draft):** Initial prototyping placed `BARN_RED` at $L^* = 38.5$ and `PLUM_PURPLE` at $L^* = 25.7$, leaving a compressed `8.63`-unit luminance step between `SKY_BLUE` and `BARN_RED` and limiting `BARN_RED` white-text contrast to `6.8 : 1` (AA+). Stepping red to `#a51826` ($L^* = 35.6$) and purple to `#4e1877` ($L^* = 22.3$) raised the global minimum staircase step from `8.63` to `11.25`, upgraded `BARN_RED` to WCAG AAA (`7.6 : 1`), widened deuteranopic `SKY_BLUE` / `PLUM_PURPLE` separation from $\Delta E_{00} = 15.30$ to $18.14$, and raised tritanopic `PUMPKIN_ORANGE` / `BARN_RED` separation from $17.56$ to $20.28$.
* **Rejected Option 4 (Pushing `PLUM_PURPLE` Below $L^* = 20$):** Testing `#441258` ($L^* = 17.3$) reduced contrast against the mandatory `#0f172a` sprite outline to `1.3 : 1`, causing purple sprites to visually read as near-black on budget tablet panels at low brightness. Clamping `PLUM_PURPLE` at `#4e1877` ($L^* = 22.3$) preserves unambiguous violet chroma while maintaining strong blue/purple separation.
* **Rejected Option 5 (Global Palette Lock Covering Environmental Backgrounds):** Restricting skies, hills, dirt, and decorative scenes to the 6 core hues would force every mini-game to share identical visual atmospheres and break day/sunset/night sky transitions (e.g., `pasture-fence-hopper.js`). The Two-Tier split achieves cross-app brand cohesion while preserving full per-game environmental creativity.
* **Rejected Option 6 (Runtime Colorblind Mode Toggle in Parent Settings):** Adding a hidden CVD toggle requires parents to diagnose color vision deficiency in a 3-year-old—years before most children are clinically screened (typically ages 5 to 7). Baking universal CVD discriminability and dual-coding directly into the default palette protects undiagnosed children automatically with zero UI configuration overhead.

---

## 4. Consequences & Engineering Trade-Offs

* **Brighter Default Tractor Green & Dark-Ink Pairing:** Shifting `TRACTOR_GREEN` from `#16a34a` ($L^* = 58.8$) to `#24cc78` ($L^* = 72.8$) moves foreground green sprites toward a crisper, brighter spring-emerald hue. On filled UI buttons (such as GO pedals, `.install-btn`, or website CTAs), `#24cc78` MUST be paired with dark ink (`#0f172a`, `8.5 : 1` AAA) rather than white text (`2.1 : 1`, WCAG fail); website buttons requiring white text must reference `--ztk-green-ui` (`#15803d`, `5.0 : 1` AA).
* **Tighter Purple-to-Ink Stroke Contrast (`1.46 : 1`):** Stepping `PLUM_PURPLE` down to `#4e1877` maximizes blue/purple CVD separation and achieves `12.2 : 1` contrast against light canvases, while bringing its fill closer to the `#0f172a` outline. Purple interactive sprites remain sharply defined on light backgrounds (`#ffffff` / `#f0f9ff`), but any purple sprite rendered over dark backgrounds or dark shape cutouts must retain an intervening light backdrop or high-contrast dashed border.
* **One Additional Static Module (`src/palette.js`):** Centralizing hex tokens and canonical dual-coding SVG pattern helpers into `src/palette.js` adds $< 2.5\text{ KB}$ to the offline `CacheStorage` footprint and requires adding `./src/palette.js` to `PRECACHE_ASSETS` in `sw.js` alongside a `CACHE_NAME` bump.
* **Incremental Migration Surface Across Existing Games:** All 7 existing mini-game modules, `docs/foundry/3_VISUAL_PRIMITIVES.md`, `index.html`, `manifest.json`, and `kids-deaninno-site/src/_includes/base.njk` require a one-time refactor pass to replace legacy hex literals and add redundant shape/emblem cues to Stage 2 color-matching targets. Once migrated, future modules compiled against `AGENTS.md` and `src/palette.js` inherit full CVD compliance by default.