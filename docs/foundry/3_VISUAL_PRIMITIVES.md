# `3_VISUAL_PRIMITIVES.md` — High-Contrast CVD-Safe Color Palette & Parametric Inline SVG Library (`ADR-003`)

Use these canonical `ADR-003` CIE $L^*$ luminance-staircased color tokens (`src/palette.js`) and inline SVG templates across all `zero-telemetry-kids` mini-games to maintain visual cohesion, color-vision-deficiency (CVD) separability, high figure-ground contrast for 3-to-4-year-olds, and zero raster asset bloat.

---

## 1. Canonical Luminance-Staircased Core Palette (`ADR-003` / `src/palette.js`)

| Semantic Token | Hex Value | CIE $L^*$ | Paired Fill Text (`ZTK_TEXT_ON_FILL`) | Dual-Cue Emblem (`ZTK_DUAL_CUES`) | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `SUN_YELLOW` | `#fde02e` | `89.1` | `#0f172a` (`13.5:1` AAA) | `star` (5-point star) | Primary yellow/gold shapes, corn, wheel hubs, sunflowers, hay bales |
| `TRACTOR_GREEN` | `#24cc78` | `72.8` | `#0f172a` (`8.5:1` AAA) | `leaf` (upward triangle) | Primary green shapes, tractors, leaves, GO pedal (`#0f172a` ink) |
| `PUMPKIN_ORANGE` | `#e66608` | `58.4` | `#0f172a` (`5.3:1` AA) | `square` (rounded square) | Secondary orange shapes, pumpkins, grain wagon beds, carrots |
| `SKY_BLUE` | `#0b74ba` | `47.1` | `#ffffff` (`5.0:1` AA) | `drop` (water droplet) | Primary blue shapes, sprinkler tanks, water droplets, phonics bubbles |
| `BARN_RED` | `#a51826` | `35.6` | `#ffffff` (`7.6:1` AAA) | `heart` (heart bloom) | Primary red shapes, barns, apples, strawberries, SLOW/BRAKE pedal |
| `PLUM_PURPLE` | `#4e1877` | `22.3` | `#ffffff` (`12.2:1` AAA) | `hexagon` (6-sided polygon) | Secondary purple shapes, plums, grapes, Stage 2 flower clouds |
| `SOIL_BROWN` | `#78350f` | `24.8` | `#ffffff` (`10.7:1` AAA) | — | Apple stems, tree trunks, sunflower centers, rich soil |
| `INK_OUTLINE` | `#0f172a` | `7.8` | `#ffffff` (`17.4:1` AAA) | — | Mandatory `3px–5px` high-contrast stroke around all foreground sprites |

---

## 2. Reusable Inline SVG Templates

### 2.1 Red Barn Target (`viewBox="0 0 200 210"`)
<svg viewBox="0 0 200 210" width="180" height="190">
  <path d="M100 14 L16 82 V198 H184 V82 Z" fill="#a51826" stroke="#0f172a" stroke-width="6" stroke-linejoin="round"/>
  <path d="M100 14 L8 86 M100 14 L192 86" stroke="#ffffff" stroke-width="8" stroke-linecap="round"/>
  <rect x="38" y="80" width="124" height="118" rx="10" fill="#f8fafc" stroke="#0f172a" stroke-width="5"/>
  <circle cx="100" cy="52" r="14" fill="#fde02e" stroke="#0f172a" stroke-width="4"/>
</svg>

### 2.2 Green Row-Crop Tractor with Animated Exhaust Smoke (`viewBox="0 -30 160 170"`)
<!-- Note: Cab is ALWAYS on the left over the large rear drive wheel (cx="46", r="32");
     hood and exhaust stack are on the right over the smaller front steering wheel (cx="112", r="22"). -->
<svg viewBox="0 -30 160 170" width="154" height="156" style="overflow:visible;">
  <circle class="smoke-puff-1" cx="117" cy="18" r="9" fill="#cbd5e1" stroke="#64748b" stroke-width="2" opacity="0"/>
  <circle class="smoke-puff-2" cx="117" cy="18" r="11" fill="#e2e8f0" stroke="#64748b" stroke-width="2" opacity="0"/>
  <circle class="smoke-puff-3" cx="117" cy="18" r="8" fill="#f1f5f9" stroke="#64748b" stroke-width="2" opacity="0"/>
  <rect x="28" y="20" width="54" height="46" rx="8" fill="#24cc78" stroke="#0f172a" stroke-width="5"/>
  <rect x="38" y="28" width="34" height="26" rx="4" fill="#bae6fd" stroke="#0f172a" stroke-width="3"/>
  <rect x="20" y="54" width="112" height="44" rx="10" fill="#24cc78" stroke="#0f172a" stroke-width="5"/>
  <rect x="112" y="26" width="10" height="30" rx="3" fill="#334155" stroke="#0f172a" stroke-width="3"/>
  <circle cx="46" cy="98" r="32" fill="#1e293b" stroke="#0f172a" stroke-width="5"/>
  <circle cx="46" cy="98" r="14" fill="#fde02e" stroke="#0f172a" stroke-width="3"/>
  <circle cx="112" cy="106" r="22" fill="#1e293b" stroke="#0f172a" stroke-width="5"/>
  <circle cx="112" cy="106" r="9" fill="#fde02e" stroke="#0f172a" stroke-width="3"/>
</svg>

### 2.3 Compact Launcher Tractor Icon (`viewBox="0 0 96 96"`)
<svg viewBox="0 0 96 96" width="88" height="88">
  <rect x="18" y="16" width="32" height="28" rx="5" fill="#24cc78" stroke="#0f172a" stroke-width="4"/>
  <rect x="24" y="21" width="20" height="16" rx="3" fill="#bae6fd" stroke="#0f172a" stroke-width="2.5"/>
  <rect x="66" y="20" width="6" height="18" rx="2" fill="#334155" stroke="#0f172a" stroke-width="2.5"/>
  <rect x="14" y="36" width="66" height="26" rx="6" fill="#24cc78" stroke="#0f172a" stroke-width="4"/>
  <circle cx="30" cy="64" r="18" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>
  <circle cx="30" cy="64" r="8" fill="#fde02e" stroke="#0f172a" stroke-width="2.5"/>
  <circle cx="68" cy="69" r="13" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>
  <circle cx="68" cy="69" r="5.5" fill="#fde02e" stroke="#0f172a" stroke-width="2.5"/>
</svg>

### 2.4 Coupled Grain Wagon with Hitch Drawbar & Pin (`viewBox="0 0 340 140"`)
<svg viewBox="0 0 340 140" width="340" height="136">
  <line x1="268" y1="82" x2="338" y2="82" stroke="#0f172a" stroke-width="10" stroke-linecap="round"/>
  <circle cx="332" cy="82" r="7" fill="#fde02e" stroke="#0f172a" stroke-width="3"/>
  <polygon points="16,24 296,24 268,98 44,98" fill="#e66608" stroke="#0f172a" stroke-width="5" stroke-linejoin="round"/>
  <circle cx="84" cy="108" r="24" fill="#1e293b" stroke="#0f172a" stroke-width="5"/>
  <circle cx="84" cy="108" r="10" fill="#fde02e"/>
  <circle cx="228" cy="108" r="24" fill="#1e293b" stroke="#0f172a" stroke-width="5"/>
  <circle cx="228" cy="108" r="10" fill="#fde02e"/>
</svg>

### 2.5 Corrugated Grain Bin / Silo (`viewBox="0 0 140 180"`)
<svg viewBox="0 0 140 180" width="120" height="154">
  <polygon points="70,14 18,54 122,54" fill="#cbd5e1" stroke="#0f172a" stroke-width="5" stroke-linejoin="round"/>
  <rect x="22" y="54" width="96" height="114" rx="6" fill="#e2e8f0" stroke="#0f172a" stroke-width="5"/>
  <line x1="22" y1="82" x2="118" y2="82" stroke="#94a3b8" stroke-width="4"/>
  <line x1="22" y1="110" x2="118" y2="110" stroke="#94a3b8" stroke-width="4"/>
  <line x1="22" y1="138" x2="118" y2="138" stroke="#94a3b8" stroke-width="4"/>
</svg>

### 2.6 Harvest Crop Tokens (`viewBox="0 0 96 96"`)
* **Pumpkin:**
  <svg viewBox="0 0 96 96" width="92" height="92"><path d="M44 14 C44 8, 54 8, 54 18 L52 28 L44 28 Z" fill="#24cc78" stroke="#0f172a" stroke-width="4"/><ellipse cx="32" cy="56" rx="20" ry="26" fill="#e66608" stroke="#0f172a" stroke-width="4"/><ellipse cx="64" cy="56" rx="20" ry="26" fill="#e66608" stroke="#0f172a" stroke-width="4"/><ellipse cx="48" cy="56" rx="22" ry="28" fill="#e66608" stroke="#0f172a" stroke-width="4"/></svg>
* **Apple:**
  <svg viewBox="0 0 96 96" width="92" height="92"><path d="M48 24 L52 10" stroke="#78350f" stroke-width="6" stroke-linecap="round"/><ellipse cx="60" cy="18" rx="10" ry="5" transform="rotate(-20 60 18)" fill="#24cc78" stroke="#0f172a" stroke-width="3"/><circle cx="48" cy="56" r="28" fill="#a51826" stroke="#0f172a" stroke-width="4"/><circle cx="38" cy="46" r="6" fill="#fca5a5"/></svg>
* **Ear of Corn:**
  <svg viewBox="0 0 96 96" width="92" height="92"><ellipse cx="48" cy="48" rx="18" ry="32" fill="#fde02e" stroke="#0f172a" stroke-width="4"/><path d="M30 56 Q22 78 48 84 Q38 66 32 52 Z" fill="#24cc78" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/><path d="M66 56 Q74 78 48 84 Q58 66 64 52 Z" fill="#24cc78" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/></svg>

### 2.7 Geometric Shape Primitives (`viewBox="0 0 104 104"`)
* **Circle:** `<circle cx="52" cy="52" r="40" fill="#a51826" stroke="#0f172a" stroke-width="5"/>`
* **Square:** `<rect x="14" y="14" width="76" height="76" rx="10" fill="#24cc78" stroke="#0f172a" stroke-width="5"/>`
* **Triangle:** `<polygon points="52,12 92,88 12,88" fill="#fde02e" stroke="#0f172a" stroke-width="5" stroke-linejoin="round"/>`
* **Hexagon:** `<polygon points="52,10 90,31 90,73 52,94 14,73 14,31" fill="#0b74ba" stroke="#0f172a" stroke-width="5" stroke-linejoin="round"/>`
