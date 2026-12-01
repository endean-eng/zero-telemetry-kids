/**
 * @file src/games/world-scale-compare.js
 * @description M-11 World Size Compare: Montessori Sensorial semantic real-world scale mini-game.
 */

import { ZTK_PALETTE, ZTK_TINTS, ZTK_TEXT_ON_FILL } from '../palette.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
// Half-order-of-magnitude floor prevents subjective size comparisons across catalog bands.
const MIN_SCALE_RATIO = Math.sqrt(10);
const STAGE1_MIN_RATIO = 5.0;
const PENTATONIC_SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
const GROUND_Y = 468;
const LABEL_Y = 498;
const BADGE_Y = 368;
const REVEAL_H_MAX = 232;
// 36-unit floor keeps 1.0 cm insects legible beside 1250 cm barns on mute during reveal.
const REVEAL_H_MIN_FLOOR = 36;
const REVEAL_MORPH_MS = 420;
const REVEAL_HOLD_MS = 2400;
// Guards against accidental toddler double-taps immediately skipping the scale reveal.
const REVEAL_SKIP_GUARD_MS = 280;
const STAGE1_BATCH_SIZE = 3;
const STAGE2_MAX_MODE_RUN = 2;
const STAGE3_SLOT_SNAP_RADIUS = 128;

const SCALE_CATALOG = [
  {
    id: 'ladybug',
    label: 'LADYBUG',
    spoken: 'ladybug',
    sizeCm: 1.0,
    svg:
      '<line x1="26" y1="54" x2="12" y2="46" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="94" y1="54" x2="108" y2="46" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="22" y1="74" x2="8" y2="76" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="98" y1="74" x2="112" y2="76" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="28" y1="94" x2="16" y2="106" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="92" y1="94" x2="104" y2="106" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M48 26 Q42 14 32 14" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M72 26 Q78 14 88 14" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="60" cy="36" r="18" fill="#0f172a"/>' +
      '<circle cx="52" cy="31" r="3.5" fill="#ffffff"/>' +
      '<circle cx="68" cy="31" r="3.5" fill="#ffffff"/>' +
      '<ellipse cx="60" cy="70" rx="38" ry="38" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="4"/>' +
      '<line x1="60" y1="32" x2="60" y2="108" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="42" cy="54" r="6" fill="#0f172a"/>' +
      '<circle cx="78" cy="54" r="6" fill="#0f172a"/>' +
      '<circle cx="38" cy="78" r="6.5" fill="#0f172a"/>' +
      '<circle cx="82" cy="78" r="6.5" fill="#0f172a"/>' +
      '<circle cx="60" cy="92" r="5.5" fill="#0f172a"/>'
  },
  {
    id: 'ant',
    label: 'ANT',
    spoken: 'ant',
    sizeCm: 1.3,
    svg:
      '<path d="M24 40 L16 20 L6 24" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M34 39 L30 18 L42 16" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M48 74 L38 92 L28 108" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M54 76 L48 94 L44 108" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M58 76 L58 94 L58 108" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M64 74 L68 94 L72 108" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M70 72 L80 90 L86 108" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M74 70 L90 88 L100 108" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<ellipse cx="88" cy="62" rx="22" ry="19" transform="rotate(-14 88 62)" fill="#1e293b" stroke="#0f172a" stroke-width="3.5"/>' +
      '<path d="M78 52 Q88 48 98 54" fill="none" stroke="#475569" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="56" cy="68" rx="14" ry="12" fill="#1e293b" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="30" cy="54" r="16" fill="#1e293b" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="24" cy="50" r="4" fill="#ffffff"/>' +
      '<circle cx="23" cy="50" r="2" fill="#0f172a"/>' +
      '<path d="M20 60 Q25 65 31 61" fill="none" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round"/>'
  },
  {
    id: 'bee',
    label: 'BEE',
    spoken: 'bee',
    sizeCm: 1.8,
    svg:
      '<path d="M32 54 Q24 38 14 40" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M40 50 Q36 34 26 32" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>' +
      '<ellipse cx="68" cy="36" rx="15" ry="21" transform="rotate(18 68 36)" fill="#bae6fd" stroke="#0f172a" stroke-width="3.5"/>' +
      '<ellipse cx="52" cy="38" rx="15" ry="21" transform="rotate(-16 52 38)" fill="#bae6fd" stroke="#0f172a" stroke-width="3.5"/>' +
      '<polygon points="94,72 110,78 94,84" fill="#0f172a"/>' +
      '<ellipse cx="58" cy="78" rx="39" ry="30" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M48 49 Q45 78 48 107" fill="none" stroke="#0f172a" stroke-width="9"/>' +
      '<path d="M66 49 Q63 78 66 107" fill="none" stroke="#0f172a" stroke-width="9"/>' +
      '<path d="M83 56 Q80 78 83 100" fill="none" stroke="#0f172a" stroke-width="8"/>' +
      '<ellipse cx="58" cy="78" rx="39" ry="30" fill="none" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="31" cy="72" r="4.5" fill="#0f172a"/>' +
      '<circle cx="30" cy="70.5" r="1.5" fill="#ffffff"/>' +
      '<path d="M26 83 Q32 88 38 83" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>'
  },
  {
    id: 'berry',
    label: 'BERRY',
    spoken: 'berry',
    sizeCm: 3.8,
    svg:
      '<path d="M60 108 C36 106, 18 76, 22 48 C25 32, 42 28, 60 32 C78 28, 95 32, 98 48 C102 76, 84 106, 60 108 Z" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M60 14 L60 32" stroke="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M60 14 L60 32" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M60 28 L34 22 L44 38 L24 44 L48 44 L60 36 L72 44 L96 44 L76 38 L86 22 Z" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<ellipse cx="38" cy="56" rx="2.8" ry="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<ellipse cx="60" cy="54" rx="2.8" ry="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<ellipse cx="82" cy="56" rx="2.8" ry="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<ellipse cx="46" cy="72" rx="2.8" ry="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<ellipse cx="74" cy="72" rx="2.8" ry="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<ellipse cx="60" cy="84" rx="2.8" ry="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<ellipse cx="44" cy="90" rx="2.6" ry="3.6" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<ellipse cx="76" cy="90" rx="2.6" ry="3.6" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>'
  },
  {
    id: 'egg',
    label: 'EGG',
    spoken: 'egg',
    sizeCm: 5.8,
    svg:
      '<path d="M60 14 C82 14, 96 48, 94 74 C92 96, 78 108, 60 108 C42 108, 28 96, 26 74 C24 48, 38 14, 60 14 Z" fill="#fef9c3" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M78 34 C90 54, 90 88, 68 102 C82 98, 92 84, 92 68 C92 52, 86 40, 78 34 Z" fill="#cbd5e1"/>' +
      '<ellipse cx="45" cy="44" rx="7" ry="13" transform="rotate(-18 45 44)" fill="#ffffff"/>' +
      '<circle cx="64" cy="36" r="2.6" fill="' + ZTK_PALETTE.SOIL_BROWN + '"/>' +
      '<circle cx="48" cy="68" r="3.2" fill="' + ZTK_PALETTE.SOIL_BROWN + '"/>' +
      '<circle cx="72" cy="64" r="2.4" fill="' + ZTK_PALETTE.SOIL_BROWN + '"/>' +
      '<circle cx="58" cy="86" r="3" fill="' + ZTK_PALETTE.SOIL_BROWN + '"/>' +
      '<circle cx="40" cy="84" r="2.2" fill="' + ZTK_PALETTE.SOIL_BROWN + '"/>' +
      '<circle cx="76" cy="82" r="2.8" fill="' + ZTK_PALETTE.SOIL_BROWN + '"/>' +
      '<circle cx="62" cy="54" r="2" fill="' + ZTK_PALETTE.SOIL_BROWN + '"/>'
  },
  {
    id: 'apple',
    label: 'APPLE',
    spoken: 'apple',
    sizeCm: 8.0,
    svg:
      '<path d="M60 36 Q60 20 68 14" fill="none" stroke="#0f172a" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M60 36 Q60 20 68 14" fill="none" stroke="' + ZTK_PALETTE.SOIL_BROWN + '" stroke-width="4.5" stroke-linecap="round"/>' +
      '<path d="M65 24 Q82 10 96 20 Q82 34 65 24 Z" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M60 36 C44 26, 18 36, 18 66 C18 94, 38 108, 52 108 C56 108, 58 104, 60 104 C62 104, 64 108, 68 108 C82 108, 102 94, 102 66 C102 36, 76 26, 60 36 Z" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M33 50 Q28 64 34 78" fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round" opacity="0.85"/>'
  },
  {
    id: 'mouse',
    label: 'MOUSE',
    spoken: 'mouse',
    sizeCm: 10.5,
    svg:
      '<path d="M88 94 Q112 90 108 66 Q104 48 92 52" fill="none" stroke="#0f172a" stroke-width="7.5" stroke-linecap="round"/>' +
      '<path d="M88 94 Q112 90 108 66 Q104 48 92 52" fill="none" stroke="#f472b6" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="42" cy="40" r="15" fill="#94a3b8" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="42" cy="40" r="9" fill="#fee2e2"/>' +
      '<ellipse cx="44" cy="105" rx="9" ry="4" fill="#f472b6" stroke="#0f172a" stroke-width="3"/>' +
      '<ellipse cx="76" cy="105" rx="10" ry="4" fill="#f472b6" stroke="#0f172a" stroke-width="3"/>' +
      '<path d="M18 94 C18 68, 36 48, 62 48 C84 48, 96 68, 96 90 C96 102, 86 105, 58 105 C32 105, 18 102, 18 94 Z" fill="#94a3b8" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="56" cy="44" r="15" fill="#94a3b8" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="56" cy="44" r="9" fill="#fee2e2"/>' +
      '<circle cx="34" cy="76" r="4" fill="#0f172a"/>' +
      '<circle cx="33" cy="74.5" r="1.4" fill="#ffffff"/>' +
      '<circle cx="17" cy="91" r="5" fill="#f472b6" stroke="#0f172a" stroke-width="3"/>' +
      '<line x1="22" y1="88" x2="8" y2="82" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="22" y1="92" x2="8" y2="92" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="23" y1="96" x2="10" y2="101" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>'
  },
  {
    id: 'chick',
    label: 'CHICK',
    spoken: 'chick',
    sizeCm: 14.5,
    svg:
      '<line x1="50" y1="92" x2="50" y2="106" stroke="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="72" y1="92" x2="72" y2="106" stroke="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M40 107 L50 106 L58 107" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M62 107 L72 106 L80 107" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<polygon points="30,42 12,48 30,54" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<ellipse cx="64" cy="74" rx="29" ry="23" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M44 26 Q48 14 54 24 Q60 16 58 28" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="48" cy="46" r="21" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M60 66 Q80 62 84 78 Q70 86 56 78 Z" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="40" cy="42" r="4.2" fill="#0f172a"/>' +
      '<circle cx="39" cy="40.5" r="1.4" fill="#ffffff"/>'
  },
  {
    id: 'corn',
    label: 'CORN',
    spoken: 'corn',
    sizeCm: 21.0,
    svg:
      '<ellipse cx="60" cy="54" rx="21" ry="40" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="4"/>' +
      '<line x1="51" y1="20" x2="51" y2="86" stroke="#ca8a04" stroke-width="2.5"/>' +
      '<line x1="60" y1="16" x2="60" y2="88" stroke="#ca8a04" stroke-width="2.5"/>' +
      '<line x1="69" y1="20" x2="69" y2="86" stroke="#ca8a04" stroke-width="2.5"/>' +
      '<line x1="43" y1="32" x2="77" y2="32" stroke="#ca8a04" stroke-width="2.5"/>' +
      '<line x1="40" y1="46" x2="80" y2="46" stroke="#ca8a04" stroke-width="2.5"/>' +
      '<line x1="40" y1="60" x2="80" y2="60" stroke="#ca8a04" stroke-width="2.5"/>' +
      '<line x1="43" y1="74" x2="77" y2="74" stroke="#ca8a04" stroke-width="2.5"/>' +
      '<path d="M56 108 C32 104, 18 82, 22 48 C34 56, 42 74, 54 90 Z" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M64 108 C88 104, 102 82, 98 48 C86 56, 78 74, 66 90 Z" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M44 92 Q60 100 76 92 L70 108 L50 108 Z" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>'
  },
  {
    id: 'rabbit',
    label: 'RABBIT',
    spoken: 'rabbit',
    sizeCm: 28.0,
    svg:
      '<ellipse cx="44" cy="30" rx="8" ry="18" transform="rotate(-10 44 30)" fill="#f8fafc" stroke="#0f172a" stroke-width="3.5"/>' +
      '<ellipse cx="44" cy="31" rx="4" ry="12" transform="rotate(-10 44 31)" fill="#fee2e2"/>' +
      '<ellipse cx="60" cy="30" rx="8" ry="18" transform="rotate(8 60 30)" fill="#f8fafc" stroke="#0f172a" stroke-width="3.5"/>' +
      '<ellipse cx="60" cy="31" rx="4" ry="12" transform="rotate(8 60 31)" fill="#fee2e2"/>' +
      '<circle cx="92" cy="88" r="11" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<ellipse cx="64" cy="82" rx="25" ry="23" fill="#f8fafc" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M46 92 Q64 104 84 92" fill="none" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse cx="42" cy="103" rx="11" ry="5" fill="#f8fafc" stroke="#0f172a" stroke-width="3.5"/>' +
      '<ellipse cx="74" cy="103" rx="13" ry="5" fill="#f8fafc" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="48" cy="56" r="18" fill="#f8fafc" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="40" cy="53" r="3.8" fill="#0f172a"/>' +
      '<circle cx="39" cy="51.5" r="1.3" fill="#ffffff"/>' +
      '<ellipse cx="30" cy="59" rx="4" ry="3" fill="#f472b6" stroke="#0f172a" stroke-width="2.5"/>' +
      '<line x1="28" y1="62" x2="14" y2="60" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>' +
      '<line x1="28" y1="65" x2="15" y2="68" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>'
  },
  {
    id: 'pumpkin',
    label: 'PUMPKIN',
    spoken: 'pumpkin',
    sizeCm: 38.0,
    svg:
      '<path d="M60 38 Q58 20 72 16" fill="none" stroke="#0f172a" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M60 38 Q58 20 72 16" fill="none" stroke="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke-width="5.5" stroke-linecap="round"/>' +
      '<path d="M66 26 Q84 22 86 34" fill="none" stroke="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<ellipse cx="36" cy="72" rx="24" ry="34" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="4"/>' +
      '<ellipse cx="84" cy="72" rx="24" ry="34" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="4"/>' +
      '<ellipse cx="60" cy="72" rx="25" ry="36" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M52 46 Q46 72 52 98" fill="none" stroke="#fb923c" stroke-width="4" stroke-linecap="round"/>'
  },
  {
    id: 'cat',
    label: 'CAT',
    spoken: 'cat',
    sizeCm: 46.0,
    svg:
      '<path d="M80 96 Q104 90 102 54 Q100 36 90 40" fill="none" stroke="#0f172a" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M80 96 Q104 90 102 54 Q100 36 90 40" fill="none" stroke="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="58" cy="80" rx="25" ry="26" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="4"/>' +
      '<ellipse cx="58" cy="80" rx="11" ry="15" fill="#ffffff"/>' +
      '<ellipse cx="46" cy="103" rx="9" ry="5" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<ellipse cx="70" cy="103" rx="9" ry="5" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<polygon points="38,36 42,14 54,28" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<polygon points="78,36 74,14 62,28" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="58" cy="44" r="19" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="51" cy="41" r="3.5" fill="#0f172a"/>' +
      '<circle cx="65" cy="41" r="3.5" fill="#0f172a"/>' +
      '<polygon points="55,47 61,47 58,51" fill="#f472b6" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>' +
      '<line x1="42" y1="47" x2="26" y2="44" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="42" y1="51" x2="26" y2="53" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="74" y1="47" x2="90" y2="44" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="74" y1="51" x2="90" y2="53" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>'
  },
  {
    id: 'pig',
    label: 'PIG',
    spoken: 'pig',
    sizeCm: 82.0,
    svg:
      '<path d="M96 64 Q112 58 108 48 Q102 42 100 52" fill="none" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/>' +
      '<rect x="40" y="80" width="11" height="28" rx="4" fill="#fbcfe8" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="54" y="82" width="11" height="26" rx="4" fill="#fbcfe8" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="74" y="82" width="11" height="26" rx="4" fill="#fbcfe8" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="86" y="80" width="11" height="28" rx="4" fill="#fbcfe8" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="40" y="100" width="11" height="8" rx="2" fill="#0f172a"/>' +
      '<rect x="54" y="100" width="11" height="8" rx="2" fill="#0f172a"/>' +
      '<rect x="74" y="100" width="11" height="8" rx="2" fill="#0f172a"/>' +
      '<rect x="86" y="100" width="11" height="8" rx="2" fill="#0f172a"/>' +
      '<ellipse cx="66" cy="68" rx="34" ry="26" fill="#fbcfe8" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="36" cy="60" r="20" fill="#fbcfe8" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M36 42 Q48 28 54 44 Q46 52 38 48 Z" fill="#f472b6" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<ellipse cx="18" cy="65" rx="10" ry="8" fill="#f472b6" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="15" cy="64" r="2" fill="#0f172a"/>' +
      '<circle cx="21" cy="64" r="2" fill="#0f172a"/>' +
      '<circle cx="30" cy="54" r="3.8" fill="#0f172a"/>' +
      '<circle cx="29" cy="52.5" r="1.2" fill="#ffffff"/>'
  },
  {
    id: 'sheep',
    label: 'SHEEP',
    spoken: 'sheep',
    sizeCm: 96.0,
    svg:
      '<rect x="40" y="78" width="10" height="30" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="54" y="80" width="10" height="28" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="74" y="80" width="10" height="28" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="88" y="78" width="10" height="30" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="48" cy="54" r="18" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="68" cy="46" r="20" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="88" cy="56" r="18" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="52" cy="72" r="17" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="72" cy="74" r="18" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="90" cy="72" r="16" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<ellipse cx="68" cy="62" rx="28" ry="20" fill="#ffffff"/>' +
      '<ellipse cx="26" cy="58" rx="16" ry="14" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<ellipse cx="38" cy="56" rx="8" ry="4.5" transform="rotate(24 38 56)" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="28" cy="46" r="8" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="21" cy="56" r="3.6" fill="#ffffff"/>' +
      '<circle cx="20" cy="56" r="1.8" fill="#0f172a"/>'
  },
  {
    id: 'cow',
    label: 'COW',
    spoken: 'cow',
    sizeCm: 175.0,
    svg:
      '<path d="M98 52 Q110 66 104 82" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      '<ellipse cx="78" cy="82" rx="11" ry="7" fill="#fbcfe8" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="40" y="76" width="11" height="32" rx="3" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="54" y="78" width="11" height="30" rx="3" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="76" y="78" width="11" height="30" rx="3" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="88" y="76" width="11" height="32" rx="3" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="40" y="100" width="11" height="8" fill="#0f172a"/>' +
      '<rect x="54" y="100" width="11" height="8" fill="#0f172a"/>' +
      '<rect x="76" y="100" width="11" height="8" fill="#0f172a"/>' +
      '<rect x="88" y="100" width="11" height="8" fill="#0f172a"/>' +
      '<rect x="34" y="42" width="66" height="40" rx="16" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<ellipse cx="62" cy="56" rx="13" ry="11" fill="#0f172a"/>' +
      '<ellipse cx="86" cy="64" rx="10" ry="9" fill="#0f172a"/>' +
      '<circle cx="38" cy="76" r="6" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3"/>' +
      '<path d="M22 30 Q18 18 26 18" fill="none" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M36 30 Q40 18 32 18" fill="none" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="14" y="28" width="28" height="30" rx="10" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="10" y="46" width="30" height="16" rx="8" fill="#fbcfe8" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="21" cy="39" r="3.2" fill="#0f172a"/>' +
      '<circle cx="33" cy="39" r="3.2" fill="#0f172a"/>' +
      '<circle cx="19" cy="54" r="2.2" fill="#0f172a"/>' +
      '<circle cx="31" cy="54" r="2.2" fill="#0f172a"/>'
  },
  {
    id: 'horse',
    label: 'HORSE',
    spoken: 'horse',
    sizeCm: 215.0,
    svg:
      '<path d="M98 52 Q114 62 108 90" fill="none" stroke="#0f172a" stroke-width="8" stroke-linecap="round"/>' +
      '<rect x="42" y="70" width="10" height="38" rx="3" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="54" y="72" width="10" height="36" rx="3" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="76" y="72" width="10" height="36" rx="3" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="88" y="70" width="10" height="38" rx="3" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="42" y="100" width="10" height="8" fill="#0f172a"/>' +
      '<rect x="54" y="100" width="10" height="8" fill="#0f172a"/>' +
      '<rect x="76" y="100" width="10" height="8" fill="#0f172a"/>' +
      '<rect x="88" y="100" width="10" height="8" fill="#0f172a"/>' +
      '<path d="M40 52 L54 22 L44 20 L34 48 Z" fill="#0f172a"/>' +
      '<rect x="40" y="48" width="58" height="30" rx="14" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M48 64 L36 28 L24 30 L12 46 L20 56 L36 52 L42 70 Z" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>' +
      '<polygon points="30,28 34,14 40,26" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M26 30 L16 44" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="28" cy="36" r="3" fill="#0f172a"/>'
  },
  {
    id: 'tractor',
    label: 'TRACTOR',
    spoken: 'tractor',
    sizeCm: 330.0,
    svg:
      '<rect x="84" y="20" width="8" height="28" rx="2" fill="#334155" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="22" y="20" width="38" height="34" rx="6" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="28" y="26" width="26" height="20" rx="3" fill="#bae6fd" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="18" y="48" width="84" height="32" rx="7" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="60" y="56" width="36" height="8" rx="3" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<circle cx="36" cy="84" r="24" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="36" cy="84" r="11" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="88" cy="92" r="16" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="88" cy="92" r="7" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>'
  },
  {
    id: 'elephant',
    label: 'ELEPHANT',
    spoken: 'elephant',
    sizeCm: 580.0,
    svg:
      '<path d="M100 58 Q112 68 108 82" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="40" y="72" width="16" height="36" rx="5" fill="#64748b" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="58" y="76" width="14" height="32" rx="5" fill="#475569" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="74" y="76" width="14" height="32" rx="5" fill="#475569" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="86" y="72" width="16" height="36" rx="5" fill="#64748b" stroke="#0f172a" stroke-width="4"/>' +
      '<ellipse cx="68" cy="58" rx="36" ry="30" fill="#64748b" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M22 50 Q8 72 16 90 Q24 94 28 84 Q24 72 30 58" fill="#64748b" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="38" cy="46" r="22" fill="#64748b" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M26 58 Q14 66 8 58 Q16 52 28 52 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>' +
      '<ellipse cx="50" cy="48" rx="16" ry="22" fill="#94a3b8" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="28" cy="40" r="3.6" fill="#0f172a"/>' +
      '<circle cx="27" cy="38.5" r="1.2" fill="#ffffff"/>'
  },
  {
    id: 'bus',
    label: 'BUS',
    spoken: 'bus',
    sizeCm: 980.0,
    svg:
      '<rect x="26" y="28" width="12" height="8" rx="3" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="8" y="34" width="104" height="58" rx="10" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="16" y="44" width="15" height="20" rx="3" fill="#bae6fd" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="35" y="44" width="15" height="20" rx="3" fill="#bae6fd" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="54" y="44" width="15" height="20" rx="3" fill="#bae6fd" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="73" y="44" width="15" height="20" rx="3" fill="#bae6fd" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="92" y="44" width="13" height="20" rx="3" fill="#bae6fd" stroke="#0f172a" stroke-width="3"/>' +
      '<line x1="10" y1="71" x2="110" y2="71" stroke="#0f172a" stroke-width="3.5"/>' +
      '<line x1="10" y1="79" x2="110" y2="79" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="30" cy="92" r="16" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="30" cy="92" r="7" fill="#cbd5e1" stroke="#0f172a" stroke-width="2.5"/>' +
      '<circle cx="90" cy="92" r="16" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="90" cy="92" r="7" fill="#cbd5e1" stroke="#0f172a" stroke-width="2.5"/>'
  },
  {
    id: 'barn',
    label: 'BARN',
    spoken: 'barn',
    sizeCm: 1250.0,
    svg:
      '<path d="M60 14 L92 32 L106 54 V108 H14 V54 L28 32 Z" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M12 56 L28 32 L60 14 L92 32 L108 56" fill="none" stroke="#0f172a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M12 56 L28 32 L60 14 L92 32 L108 56" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="48" y="36" width="24" height="20" rx="3" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#ffffff" stroke-width="3.5"/>' +
      '<rect x="48" y="36" width="24" height="20" rx="3" fill="none" stroke="#0f172a" stroke-width="2"/>' +
      '<rect x="34" y="66" width="52" height="42" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#ffffff" stroke-width="4"/>' +
      '<line x1="60" y1="66" x2="60" y2="108" stroke="#ffffff" stroke-width="3.5"/>' +
      '<line x1="34" y1="66" x2="60" y2="108" stroke="#ffffff" stroke-width="3"/>' +
      '<line x1="60" y1="66" x2="34" y2="108" stroke="#ffffff" stroke-width="3"/>' +
      '<line x1="60" y1="66" x2="86" y2="108" stroke="#ffffff" stroke-width="3"/>' +
      '<line x1="86" y1="66" x2="60" y2="108" stroke="#ffffff" stroke-width="3"/>' +
      '<rect x="34" y="66" width="52" height="42" fill="none" stroke="#0f172a" stroke-width="2.5"/>'
  }
];

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function shuffle(arr) {
  return shuffleInPlace(arr.slice());
}

function swapPop(arr, idx) {
  const val = arr[idx];
  const last = arr.length - 1;
  if (idx !== last) arr[idx] = arr[last];
  arr.pop();
  return val;
}

function isMonotonic(items) {
  if (items.length < 3) return false;
  let asc = true;
  let desc = true;
  for (let i = 1; i < items.length; i++) {
    if (items[i].rank <= items[i - 1].rank) asc = false;
    if (items[i].rank >= items[i - 1].rank) desc = false;
  }
  return asc || desc;
}

function shuffleNonMonotonic(items) {
  let candidate = shuffle(items);
  for (let attempt = 0; attempt < 12; attempt++) {
    if (!isMonotonic(candidate)) {
      return candidate;
    }
    candidate = shuffle(items);
  }
  if (isMonotonic(candidate) && candidate.length >= 3) {
    const tmp = candidate[0];
    candidate[0] = candidate[1];
    candidate[1] = tmp;
  }
  return candidate;
}

function buildChainSampler(maxLen, minRatio) {
  const n = SCALE_CATALOG.length;
  const nextValid = new Int16Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    if (j <= i) j = i + 1;
    while (j < n && SCALE_CATALOG[j].sizeCm / SCALE_CATALOG[i].sizeCm < minRatio) {
      j++;
    }
    nextValid[i] = j;
  }
  const suf = new Array(maxLen + 1);
  const base = new Int32Array(n + 1);
  for (let i = n - 1; i >= 0; i--) {
    base[i] = n - i;
  }
  suf[1] = base;
  for (let len = 2; len <= maxLen; len++) {
    const prev = suf[len - 1];
    const cur = new Int32Array(n + 1);
    for (let i = n - 1; i >= 0; i--) {
      const nxt = nextValid[i];
      cur[i] = cur[i + 1] + (nxt < n ? prev[nxt] : 0);
    }
    suf[len] = cur;
  }
  return { nextValid: nextValid, suf: suf, n: n };
}

function sampleScaleChain(sampler, len) {
  const n = sampler.n;
  const suf = sampler.suf;
  const nextValid = sampler.nextValid;
  let rem = Math.floor(Math.random() * suf[len][0]);
  const items = new Array(len);
  let startIdx = 0;
  for (let step = 0; step < len; step++) {
    const row = suf[len - step];
    for (let i = startIdx; i < n; i++) {
      const count = row[i] - row[i + 1];
      if (rem < count) {
        items[step] = SCALE_CATALOG[i];
        startIdx = nextValid[i];
        break;
      }
      rem -= count;
    }
  }
  return items;
}

const STAGE1_SAMPLER = buildChainSampler(2, STAGE1_MIN_RATIO);
const STAGE3_SAMPLER = buildChainSampler(4, MIN_SCALE_RATIO);

const STAGE2_POOLS = (function () {
  const bigger = [];
  const smaller = [];
  const n = SCALE_CATALOG.length;
  for (let i = 0; i < n; i++) {
    const w = SCALE_CATALOG[i];
    const bPool = [];
    const sPool = [];
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const d = SCALE_CATALOG[j];
      if (w.sizeCm / d.sizeCm >= MIN_SCALE_RATIO) {
        bPool.push(d);
      } else if (d.sizeCm / w.sizeCm >= MIN_SCALE_RATIO) {
        sPool.push(d);
      }
    }
    if (bPool.length > 0) bigger.push({ winner: w, dPool: bPool });
    if (sPool.length > 0) smaller.push({ winner: w, dPool: sPool });
  }
  return { BIGGER: bigger, SMALLER: smaller };
})();

function generateStage1Round(targetMode, lastWinnerId, lastPairKey) {
  const isBigger = targetMode === 'BIGGER';
  let chosen = null;
  let pairKey = '';
  for (let attempt = 0; attempt < 24; attempt++) {
    const items = sampleScaleChain(STAGE1_SAMPLER, 2);
    const winnerId = isBigger ? items[1].id : items[0].id;
    const key = items[0].id + '|' + items[1].id;
    chosen = items;
    pairKey = key;
    if (winnerId !== lastWinnerId && key !== lastPairKey) {
      break;
    }
  }
  const a = chosen[0];
  const b = chosen[1];
  const winner = isBigger ? b : a;
  const other = isBigger ? a : b;
  const items = Math.random() < 0.5 ? [a, b] : [b, a];
  return {
    items: items,
    winner: winner,
    other: other,
    pairKey: pairKey
  };
}

function generateStage2Round(targetMode, count, lastWinnerId) {
  const modePool = STAGE2_POOLS[targetMode];
  const minDistractors = count - 1;
  let pick = null;
  let filtCount = 0;
  let fallback = null;
  let candCount = 0;
  for (let i = 0; i < modePool.length; i++) {
    const entry = modePool[i];
    if (entry.dPool.length < minDistractors) continue;
    candCount++;
    if (Math.random() * candCount < 1) fallback = entry;
    if (entry.winner.id !== lastWinnerId) {
      filtCount++;
      if (Math.random() * filtCount < 1) pick = entry;
    }
  }
  if (!pick) pick = fallback;
  const dPool = pick.dPool;
  const seedIdx = Math.floor(Math.random() * dPool.length);
  const d0 = dPool[seedIdx];
  const distractors = [d0];
  const inBand = [];
  const outBand = [];

  for (let i = 0; i < dPool.length; i++) {
    if (i === seedIdx) continue;
    const d = dPool[i];
    const r = d.sizeCm > d0.sizeCm ? d.sizeCm / d0.sizeCm : d0.sizeCm / d.sizeCm;
    if (r <= 4.0) {
      inBand.push(d);
    } else {
      outBand.push(d);
    }
  }

  while (distractors.length < minDistractors) {
    const total = inBand.length + outBand.length;
    if (total === 0) break;
    let chosen;
    if (inBand.length > 0 && Math.random() < 0.65) {
      chosen = swapPop(inBand, Math.floor(Math.random() * inBand.length));
    } else {
      const idx = Math.floor(Math.random() * total);
      chosen =
        idx < inBand.length
          ? swapPop(inBand, idx)
          : swapPop(outBand, idx - inBand.length);
    }
    distractors.push(chosen);
  }

  const items = new Array(distractors.length + 1);
  items[0] = pick.winner;
  for (let i = 0; i < distractors.length; i++) {
    items[i + 1] = distractors[i];
  }
  shuffleInPlace(items);

  return {
    items: items,
    winner: pick.winner,
    distractors: distractors
  };
}

function generateStage3Round(count, lastWinnerId, lastPairKey) {
  let chosen = null;
  let pairKey = '';
  for (let attempt = 0; attempt < 24; attempt++) {
    const items = sampleScaleChain(STAGE3_SAMPLER, count);
    const largestId = items[count - 1].id;
    let key = items[0].id;
    for (let k = 1; k < count; k++) {
      key += '|' + items[k].id;
    }
    chosen = items;
    pairKey = key;
    if (largestId !== lastWinnerId && key !== lastPairKey) {
      break;
    }
  }
  const entries = new Array(count);
  for (let i = 0; i < count; i++) {
    entries[i] = { item: chosen[i], rank: i };
  }
  return {
    ordered: chosen,
    dealt: shuffleNonMonotonic(entries),
    pairKey: pairKey
  };
}

function computeRevealHeights(entries) {
  const len = entries.length;
  let lMin = Infinity;
  let lMax = 0;
  for (let i = 0; i < len; i++) {
    const entry = entries[i];
    const sz = entry.item ? entry.item.sizeCm : entry.sizeCm;
    if (sz < lMin) lMin = sz;
    if (sz > lMax) lMax = sz;
  }
  const gamma =
    lMax > lMin
      ? Math.min(1.0, Math.log(REVEAL_H_MAX / REVEAL_H_MIN_FLOOR) / Math.log(lMax / lMin))
      : 1.0;
  const heights = new Array(len);
  for (let i = 0; i < len; i++) {
    const entry = entries[i];
    const sz = entry.item ? entry.item.sizeCm : entry.sizeCm;
    heights[i] = REVEAL_H_MAX * Math.pow(sz / lMax, gamma);
  }
  return heights;
}

/**
 * Montessori Sensorial mini-game teaching semantic real-world scale across 3 manual stages.
 */
export default class WorldScaleCompareGame {
  constructor() {
    this.container = null;
    this.audio = null;
    this.speech = null;
    this.cleanups = [];
    this.timers = [];
    this.rafs = [];
    this._resetState();
    this._clearDomRefs();
  }

  _resetState() {
    this.stage = 1;
    this.targetMode = 'BIGGER';
    this.stage1BatchCount = 0;
    this.stage2ModeRunCount = 1;
    this.stage2RoundIdx = 0;
    this.stage3RoundIdx = 0;
    this.stars = 0;
    this.phase = 'PLAY';
    this.revealEnteredAt = 0;
    this.lastWinnerId = null;
    this.lastPairKey = null;
    this.cards = [];
    this.slots = [];
    this.roundWinner = null;
    this.roundOther = null;
    this.roundDistractors = [];
    this.roundOrdered = [];
    this.activePointerId = null;
    this.draggedCard = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this._dragInvCtm = null;
    this._hudStage = null;
    this._hudPromptKey = null;
    this._hudStars = null;
    this._pulseTimerId = null;
  }

  _clearDomRefs() {
    this.svgEl = null;
    this.slotsLayerEl = null;
    this.cardsLayerEl = null;
    this.dragLayerEl = null;
    this.revealLayerEl = null;
    this.fxLayerEl = null;
    this.continueCueEl = null;
    this.promptBtnEl = null;
    this.stageBtnEl = null;
    this.scorePillEl = null;
  }

  /**
   * Mounts the World Size Compare SVG stage, HUD controls, and pointer listeners.
   * @param {HTMLElement} containerEl - Host DOM container provided by the PWA shell.
   * @param {Object} audioApi - Shell-injected AudioSynth instance for chimes and thuds.
   * @param {Object} speechApi - Shell-injected VoicePrompt instance for spoken cues.
   */
  mount(containerEl, audioApi, speechApi) {
    this.container = containerEl;
    this.audio = audioApi;
    this.speech = speechApi;
    this._resetState();
    this._renderShell();
    this._bindEvents();
    this._startRound(true);
  }

  /**
   * Unmounts the game, canceling active timers, animation frames, speech, and listeners.
   */
  unmount() {
    this._clearAsync();
    this.cleanups.forEach(function (fn) { fn(); });
    this.cleanups = [];
    if (this.speech) this.speech.cancel();
    if (this.container) this.container.innerHTML = '';
    this._clearDomRefs();
    this._resetState();
  }

  _clearAsync() {
    this.timers.forEach(function (id) { clearTimeout(id); });
    this.timers = [];
    this._pulseTimerId = null;
    this.rafs.forEach(function (state) {
      state.cancelled = true;
      if (state.id) cancelAnimationFrame(state.id);
    });
    this.rafs = [];
  }

  _schedule(fn, delayMs) {
    const self = this;
    const id = setTimeout(function () {
      const idx = self.timers.indexOf(id);
      if (idx !== -1) self.timers.splice(idx, 1);
      fn();
    }, delayMs);
    this.timers.push(id);
    return id;
  }

  _runTween(durationMs, onStep, onDone) {
    const self = this;
    const state = { id: 0, cancelled: false };
    this.rafs.push(state);
    const start = performance.now();
    const tick = function (now) {
      if (state.cancelled) return;
      const rawT = durationMs > 0 ? (now - start) / durationMs : 1;
      const t = rawT < 0 ? 0 : rawT > 1 ? 1 : rawT;
      onStep(t);
      if (t < 1) {
        state.id = requestAnimationFrame(tick);
      } else {
        const idx = self.rafs.indexOf(state);
        if (idx !== -1) self.rafs.splice(idx, 1);
        if (onDone) onDone();
      }
    };
    state.id = requestAnimationFrame(tick);
  }

  _renderShell() {
    this.container.innerHTML =
      '<style>' +
      '.wsc-root {' +
      '  position: relative; width: 100%; height: 100%; overflow: hidden;' +
      '  background: #bae6fd; touch-action: none;' +
      '  user-select: none; -webkit-user-select: none;' +
      '}' +
      '.wsc-top-bar {' +
      '  position: absolute; top: 0; left: 0; right: 0;' +
      '  padding: 10px 108px 0 108px; display: flex;' +
      '  justify-content: space-between; align-items: center;' +
      '  gap: 10px; z-index: 20; pointer-events: none;' +
      '}' +
      '.wsc-prompt-btn {' +
      '  pointer-events: auto; cursor: pointer; min-height: 58px; min-width: 140px;' +
      '  padding: 4px 18px 4px 12px; border: 4px solid #0f172a; border-radius: 999px;' +
      '  box-shadow: 0 5px 0 #0f172a; color: #0f172a;' +
      '  font-size: 1.15rem; font-weight: 900; letter-spacing: 0.03em;' +
      '  display: inline-flex; align-items: center; justify-content: center; gap: 10px;' +
      '  transition: background-color 180ms ease;' +
      '}' +
      '.wsc-prompt-btn svg { height: 42px; width: auto; display: block; flex-shrink: 0; }' +
      '.wsc-prompt-btn.is-pulsing { animation: wscPulse 520ms ease-out; }' +
      '@keyframes wscPulse {' +
      '  0% { transform: scale(1); box-shadow: 0 5px 0 #0f172a, 0 0 0 0 rgba(253, 224, 46, 0.95); }' +
      '  28% { transform: scale(1.12); box-shadow: 0 5px 0 #0f172a, 0 0 0 10px rgba(253, 224, 46, 0.85); }' +
      '  58% { transform: scale(0.96); box-shadow: 0 5px 0 #0f172a, 0 0 0 14px rgba(15, 23, 42, 0.35); }' +
      '  80% { transform: scale(1.05); box-shadow: 0 5px 0 #0f172a, 0 0 0 6px rgba(253, 224, 46, 0.45); }' +
      '  100% { transform: scale(1); box-shadow: 0 5px 0 #0f172a, 0 0 0 0 rgba(253, 224, 46, 0); }' +
      '}' +
      '.wsc-stage-btn {' +
      '  pointer-events: auto; cursor: pointer; min-height: 54px; min-width: 96px;' +
      '  padding: 8px 18px; border-radius: 999px; border: 3.5px solid #0f172a;' +
      '  box-shadow: 0 5px 0 #0f172a;' +
      '  background: ' + ZTK_PALETTE.SKY_BLUE + ';' +
      '  color: ' + ZTK_TEXT_ON_FILL.SKY_BLUE + ';' +
      '  font-size: 1.02rem; font-weight: 900; white-space: nowrap;' +
      '  display: inline-flex; align-items: center; justify-content: center;' +
      '}' +
      '.wsc-score-pill {' +
      '  pointer-events: auto; min-height: 54px; min-width: 84px;' +
      '  padding: 8px 18px; border-radius: 999px; background: #ffffff; color: #0f172a;' +
      '  border: 3.5px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.1rem; font-weight: 900; white-space: nowrap;' +
      '  display: inline-flex; align-items: center; justify-content: center;' +
      '}' +
      '#wsc-svg { width: 100%; height: 100%; display: block; touch-action: none; }' +
      '.wsc-card { cursor: pointer; touch-action: none; }' +
      '.wsc-card.is-draggable { cursor: grab; }' +
      '.wsc-card.is-draggable:active { cursor: grabbing; }' +
      '@media (max-height: 520px) {' +
      '  .wsc-top-bar { padding: 6px 104px 0 104px; gap: 6px; }' +
      '  .wsc-prompt-btn, .wsc-stage-btn, .wsc-score-pill {' +
      '    height: 42px; min-height: 40px; padding: 2px 12px;' +
      '    font-size: 0.9rem; border-width: 3px; box-shadow: 0 3px 0 #0f172a;' +
      '  }' +
      '  .wsc-prompt-btn { gap: 6px; min-width: 112px; }' +
      '  .wsc-prompt-btn svg { height: 30px; width: auto; }' +
      '}' +
      '</style>' +
      '<div class="wsc-root">' +
      '<div class="wsc-top-bar">' +
      '<button type="button" class="wsc-prompt-btn" id="wsc-prompt-btn" aria-label="Target Size Prompt"></button>' +
      '<button type="button" class="wsc-stage-btn" id="wsc-stage-btn"></button>' +
      '<div class="wsc-score-pill" id="wsc-score-pill">\u2605 0</div>' +
      '</div>' +
      '<svg id="wsc-svg" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet">' +
      '<rect x="-500" y="-300" width="2000" height="620" fill="#bae6fd"/>' +
      '<rect x="-500" y="190" width="2000" height="140" fill="#e0f2fe"/>' +
      '<circle cx="130" cy="110" r="34" fill="' + ZTK_PALETTE.SUN_YELLOW + '" opacity="0.92"/>' +
      '<ellipse cx="320" cy="126" rx="44" ry="18" fill="#ffffff" opacity="0.88"/>' +
      '<ellipse cx="348" cy="118" rx="30" ry="16" fill="#ffffff" opacity="0.88"/>' +
      '<ellipse cx="770" cy="120" rx="50" ry="20" fill="#ffffff" opacity="0.86"/>' +
      '<ellipse cx="804" cy="112" rx="34" ry="16" fill="#ffffff" opacity="0.86"/>' +
      '<path d="M-500 328 Q-120 264 260 318 T1040 312 T1500 320 L1500 440 L-500 440 Z" fill="#86efac"/>' +
      '<rect x="-500" y="346" width="2000" height="520" fill="#4ade80"/>' +
      '<rect x="-500" y="454" width="2000" height="320" fill="#bbf7d0"/>' +
      '<g id="wsc-slots-layer"></g>' +
      '<g id="wsc-cards-layer"></g>' +
      '<g id="wsc-drag-layer"></g>' +
      '<g id="wsc-reveal-layer"></g>' +
      '<g id="wsc-fx-layer"></g>' +
      '<g id="wsc-continue-cue"></g>' +
      '</svg>' +
      '</div>';

    this.svgEl = this.container.querySelector('#wsc-svg');
    this.slotsLayerEl = this.container.querySelector('#wsc-slots-layer');
    this.cardsLayerEl = this.container.querySelector('#wsc-cards-layer');
    this.dragLayerEl = this.container.querySelector('#wsc-drag-layer');
    this.revealLayerEl = this.container.querySelector('#wsc-reveal-layer');
    this.fxLayerEl = this.container.querySelector('#wsc-fx-layer');
    this.continueCueEl = this.container.querySelector('#wsc-continue-cue');
    this.promptBtnEl = this.container.querySelector('#wsc-prompt-btn');
    this.stageBtnEl = this.container.querySelector('#wsc-stage-btn');
    this.scorePillEl = this.container.querySelector('#wsc-score-pill');
  }

  _bindEvents() {
    const self = this;

    const onPromptClick = function (e) {
      e.preventDefault();
      if (self.audio) self.audio.playNote(523.25, 0.12);
      self._pulseTargetEmblem();
      self._speakRoundPrompt();
    };

    const onStageCycle = function (e) {
      e.preventDefault();
      self._clearAsync();
      if (self.speech) self.speech.cancel();
      self.activePointerId = null;
      self.draggedCard = null;
      self._dragInvCtm = null;
      self.stage = self.stage === 1 ? 2 : self.stage === 2 ? 3 : 1;
      if (self.stage === 1) {
        self.targetMode = 'BIGGER';
        self.stage1BatchCount = 0;
      } else if (self.stage === 2) {
        self.targetMode = 'BIGGER';
        self.stage2ModeRunCount = 1;
        self.stage2RoundIdx = 0;
      } else {
        self.stage3RoundIdx = 0;
      }
      if (self.audio) self.audio.playNote(659.25, 0.15);
      self._startRound(true);
    };

    const onStagePointerDown = function (e) {
      if (self.phase !== 'REVEAL') return;
      if (performance.now() - self.revealEnteredAt < REVEAL_SKIP_GUARD_MS) return;
      e.preventDefault();
      self._clearAsync();
      if (self.speech) self.speech.cancel();
      if (self.audio) self.audio.playNote(587.33, 0.08);
      self._advanceAfterReveal();
    };

    const onPointerMove = function (e) {
      if (e.pointerId !== self.activePointerId || !self.draggedCard) return;
      e.preventDefault();
      const pt = self._clientToWorld(e.clientX, e.clientY);
      const rawX = pt.x - self.dragOffsetX;
      const rawY = pt.y - self.dragOffsetY;
      const cx = rawX < 88 ? 88 : rawX > 912 ? 912 : rawX;
      const cy = rawY < 112 ? 112 : rawY > 498 ? 498 : rawY;
      self.draggedCard.x = cx;
      self.draggedCard.y = cy;
      self.draggedCard.el.setAttribute(
        'transform',
        'translate(' + cx.toFixed(1) + ', ' + cy.toFixed(1) + ') scale(1.04)'
      );
    };

    const onPointerUp = function (e) {
      if (e.pointerId !== self.activePointerId || !self.draggedCard) return;
      e.preventDefault();
      const card = self.draggedCard;
      self.activePointerId = null;
      self.draggedCard = null;
      self._dragInvCtm = null;
      self._evaluateStage3Drop(card);
    };

    this.promptBtnEl.addEventListener('click', onPromptClick);
    this.stageBtnEl.addEventListener('click', onStageCycle);
    this.svgEl.addEventListener('pointerdown', onStagePointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    this.cleanups.push(function () {
      if (self.promptBtnEl) self.promptBtnEl.removeEventListener('click', onPromptClick);
      if (self.stageBtnEl) self.stageBtnEl.removeEventListener('click', onStageCycle);
      if (self.svgEl) self.svgEl.removeEventListener('pointerdown', onStagePointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    });
  }

  _getInvCtm() {
    if (!this.svgEl) return null;
    try {
      const ctm = this.svgEl.getScreenCTM();
      return ctm ? ctm.inverse() : null;
    } catch (_) {
      return null;
    }
  }

  _clientToWorld(clientX, clientY) {
    if (!this.svgEl) return { x: 500, y: 280 };
    const inv = this._dragInvCtm || this._getInvCtm();
    if (inv) {
      return {
        x: clientX * inv.a + clientY * inv.c + inv.e,
        y: clientX * inv.b + clientY * inv.d + inv.f
      };
    }
    const rect = this.svgEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: ((clientX - rect.left) / rect.width) * 1000,
        y: ((clientY - rect.top) / rect.height) * 560
      };
    }
    return { x: 500, y: 280 };
  }

  _updateScorePill() {
    if (this.scorePillEl && this._hudStars !== this.stars) {
      this._hudStars = this.stars;
      this.scorePillEl.textContent = '\u2605 ' + this.stars;
    }
  }

  _updateHud() {
    if (this.stageBtnEl && this._hudStage !== this.stage) {
      this._hudStage = this.stage;
      if (this.stage === 1) {
        this.stageBtnEl.textContent = '\u2605 Stage 1: Pair Tap';
      } else if (this.stage === 2) {
        this.stageBtnEl.textContent = '\u2605\u2605 Stage 2: Group Pick';
      } else {
        this.stageBtnEl.textContent = '\u2605\u2605\u2605 Stage 3: Order Scale';
      }
    }
    this._updateScorePill();
    if (!this.promptBtnEl) return;

    const promptKey = this.stage === 3 ? 'STAGE3' : this.targetMode;
    if (this._hudPromptKey === promptKey) return;
    this._hudPromptKey = promptKey;

    if (promptKey === 'STAGE3') {
      this.promptBtnEl.style.backgroundColor = ZTK_TINTS.TRACTOR_GREEN;
      this.promptBtnEl.innerHTML =
        '<svg viewBox="0 0 92 52" aria-hidden="true">' +
        '<circle cx="16" cy="26" r="6" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3"/>' +
        '<circle cx="41" cy="26" r="11" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3"/>' +
        '<circle cx="72" cy="26" r="17" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3"/>' +
        '</svg>' +
        '<span>SMALL TO BIG</span>';
      return;
    }

    if (promptKey === 'BIGGER') {
      this.promptBtnEl.style.backgroundColor = ZTK_TINTS.PUMPKIN_ORANGE;
      this.promptBtnEl.innerHTML =
        '<svg viewBox="0 0 92 52" aria-hidden="true">' +
        '<circle cx="26" cy="26" r="8" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="4 3"/>' +
        '<circle cx="64" cy="26" r="20" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="4"/>' +
        '<circle cx="64" cy="26" r="24" fill="none" stroke="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke-width="2" stroke-dasharray="5 3"/>' +
        '</svg>' +
        '<span>BIGGER</span>';
      return;
    }

    this.promptBtnEl.style.backgroundColor = ZTK_TINTS.SKY_BLUE;
    this.promptBtnEl.innerHTML =
      '<svg viewBox="0 0 92 52" aria-hidden="true">' +
      '<circle cx="26" cy="26" r="8.5" fill="' + ZTK_PALETTE.SKY_BLUE + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="26" cy="26" r="14" fill="none" stroke="#0f172a" stroke-width="2" stroke-dasharray="4 3"/>' +
      '<circle cx="64" cy="26" r="20" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="5 4"/>' +
      '</svg>' +
      '<span>SMALLER</span>';
  }

  _pulseTargetEmblem() {
    if (!this.promptBtnEl) return;
    if (this._pulseTimerId !== null) {
      clearTimeout(this._pulseTimerId);
      const idx = this.timers.indexOf(this._pulseTimerId);
      if (idx !== -1) this.timers.splice(idx, 1);
      this._pulseTimerId = null;
    }
    const btn = this.promptBtnEl;
    const self = this;
    btn.classList.remove('is-pulsing');
    void btn.offsetWidth;
    btn.classList.add('is-pulsing');
    this._pulseTimerId = this._schedule(function () {
      self._pulseTimerId = null;
      if (btn) btn.classList.remove('is-pulsing');
    }, 540);
  }

  _speakRoundPrompt() {
    if (!this.speech) return;
    if (this.stage === 1) {
      this.speech.speak(
        this.targetMode === 'BIGGER'
          ? 'Which one is BIGGER in real life?'
          : 'Which one is SMALLER in real life?'
      );
      return;
    }
    if (this.stage === 2) {
      this.speech.speak(
        this.targetMode === 'BIGGER'
          ? 'Tap the BIGGEST one in real life!'
          : 'Tap the SMALLEST one in real life!'
      );
      return;
    }
    this.speech.speak('Order them from SMALLEST to BIGGEST!');
  }

  _startRound(modeJustSwitched) {
    this._clearAsync();
    this.phase = 'PLAY';
    this.activePointerId = null;
    this.draggedCard = null;
    this._dragInvCtm = null;
    this.cards = [];
    this.slots = [];

    if (this.slotsLayerEl) this.slotsLayerEl.innerHTML = '';
    if (this.cardsLayerEl) this.cardsLayerEl.innerHTML = '';
    if (this.dragLayerEl) this.dragLayerEl.innerHTML = '';
    if (this.revealLayerEl) this.revealLayerEl.innerHTML = '';
    if (this.fxLayerEl) this.fxLayerEl.innerHTML = '';
    if (this.continueCueEl) this.continueCueEl.innerHTML = '';

    this._updateHud();

    if (this.stage === 1) {
      this._setupStage1Round();
    } else if (this.stage === 2) {
      this._setupStage2Round();
    } else {
      this._setupStage3Round();
    }

    if (modeJustSwitched) {
      this._pulseTargetEmblem();
    }

    const self = this;
    this._schedule(function () {
      if (self.phase === 'PLAY') {
        self._speakRoundPrompt();
      }
    }, 180);
  }

  _createCardNode(card, draggable) {
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', draggable ? 'wsc-card is-draggable' : 'wsc-card');
    g.setAttribute('transform', 'translate(' + card.x + ', ' + card.y + ')');

    const hw = card.w * 0.5;
    const hh = card.h * 0.5;
    const spriteTransform =
      'translate(0, ' + card.spriteBottomOffset + ') scale(' + card.spriteScale + ') translate(-60, -108)';

    g.innerHTML =
      '<g class="wsc-card-frame">' +
      '<rect x="' + (-hw + 4) + '" y="' + (-hh + 6) + '" width="' + card.w + '" height="' + card.h + '" rx="22" fill="#0f172a" opacity="0.16"/>' +
      '<rect class="wsc-card-bg" x="' + (-hw) + '" y="' + (-hh) + '" width="' + card.w + '" height="' + card.h + '" rx="22" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<text x="0" y="' + card.labelLocalY + '" text-anchor="middle" font-size="' + card.labelFontSize + '" font-weight="900" fill="#0f172a" font-family="system-ui, -apple-system, sans-serif">' + card.item.label + '</text>' +
      '</g>' +
      '<g class="wsc-card-sprite" transform="' + spriteTransform + '">' +
      card.item.svg +
      '</g>';

    card.el = g;
    card.frameEl = g.querySelector('.wsc-card-frame');
    card.bgEl = g.querySelector('.wsc-card-bg');
    card.spriteEl = g.querySelector('.wsc-card-sprite');
    return g;
  }

  _spawnCards(entries, cfg, draggable, onDown) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const item = entry.item ? entry.item : entry;
      const rank = typeof entry.rank === 'number' ? entry.rank : 0;
      const cx = cfg.centers[i];
      const card = {
        index: i,
        item: item,
        rank: rank,
        x: cx,
        y: cfg.y,
        homeX: cx,
        homeY: cfg.y,
        w: cfg.w,
        h: cfg.h,
        spriteScale: cfg.spriteScale,
        spriteBottomOffset: cfg.spriteBottomOffset,
        labelLocalY: cfg.labelLocalY,
        labelFontSize: cfg.labelFontSize,
        animating: false,
        locked: false
      };
      const node = this._createCardNode(card, draggable);
      node.addEventListener('pointerdown', function (e) {
        onDown(e, card);
      });
      frag.appendChild(node);
      this.cards.push(card);
    }
    if (this.cardsLayerEl) this.cardsLayerEl.appendChild(frag);
  }

  _wobbleCard(card, baseX, baseY, durationMs, onDone) {
    this._runTween(
      durationMs,
      function (t) {
        const dx = Math.sin(t * Math.PI * 4) * 10 * (1 - t * 0.35);
        card.el.setAttribute('transform', 'translate(' + (baseX + dx).toFixed(1) + ', ' + baseY + ')');
      },
      onDone
    );
  }

  _setupStage1Round() {
    const round = generateStage1Round(this.targetMode, this.lastWinnerId, this.lastPairKey);
    this.roundWinner = round.winner;
    this.roundOther = round.other;
    this.roundDistractors = [round.other];
    this.roundOrdered = [];
    this.lastWinnerId = round.winner.id;
    this.lastPairKey = round.pairKey;

    const self = this;
    this._spawnCards(
      round.items,
      {
        centers: [310, 690],
        y: 315,
        w: 256,
        h: 284,
        spriteScale: 1.75,
        spriteBottomOffset: 76,
        labelLocalY: 118,
        labelFontSize: 24
      },
      false,
      function (e, card) {
        self._onTapCard(e, card);
      }
    );
  }

  _setupStage2Round() {
    const count = this.stage2RoundIdx % 2 === 0 ? 3 : 4;
    const round = generateStage2Round(this.targetMode, count, this.lastWinnerId);
    this.roundWinner = round.winner;
    this.roundOther = null;
    this.roundDistractors = round.distractors.slice().sort(function (a, b) {
      return a.sizeCm - b.sizeCm;
    });
    this.roundOrdered = [];
    this.lastWinnerId = round.winner.id;
    this.lastPairKey = null;

    const self = this;
    this._spawnCards(
      round.items,
      count === 3
        ? {
            centers: [220, 500, 780],
            y: 315,
            w: 224,
            h: 268,
            spriteScale: 1.55,
            spriteBottomOffset: 72,
            labelLocalY: 112,
            labelFontSize: 22
          }
        : {
            centers: [164, 388, 612, 836],
            y: 315,
            w: 196,
            h: 252,
            spriteScale: 1.36,
            spriteBottomOffset: 66,
            labelLocalY: 104,
            labelFontSize: 20
          },
      false,
      function (e, card) {
        self._onTapCard(e, card);
      }
    );
  }

  _setupStage3Round() {
    const count = this.stage3RoundIdx % 2 === 0 ? 3 : 4;
    const round = generateStage3Round(count, this.lastWinnerId, this.lastPairKey);
    this.roundWinner = round.ordered[round.ordered.length - 1];
    this.roundOther = null;
    this.roundDistractors = [];
    this.roundOrdered = round.ordered;
    this.lastWinnerId = this.roundWinner.id;
    this.lastPairKey = round.pairKey;

    const centers = count === 3 ? [230, 500, 770] : [170, 390, 610, 830];
    let slotsSvg = '';

    for (let k = 0; k < count; k++) {
      const cx = centers[k];
      const cy = 422;
      const r = 7 + (k / (count - 1)) * 11;
      const slot = {
        index: k,
        x: cx,
        y: cy,
        w: 184,
        h: 176,
        r: r,
        occupied: false
      };
      this.slots.push(slot);

      slotsSvg +=
        '<g class="wsc-slot" data-slot="' + k + '">' +
        '<rect x="' + (cx - 92) + '" y="' + (cy - 88) + '" width="184" height="176" rx="22" fill="#ffffff" fill-opacity="0.72" stroke="#0f172a" stroke-width="3.5" stroke-dasharray="10 6"/>' +
        '<g id="wsc-slot-badge-' + k + '" transform="translate(' + cx + ', ' + cy + ')">' +
        '<circle cx="0" cy="0" r="' + r.toFixed(1) + '" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3"/>' +
        '</g>' +
        '</g>';

      if (k < count - 1) {
        const midX = (centers[k] + centers[k + 1]) * 0.5;
        slotsSvg +=
          '<g transform="translate(' + midX + ', ' + cy + ')">' +
          '<path d="M7 -10 L-7 0 L7 10" fill="none" stroke="#64748b" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
          '</g>';
      }
    }

    this.slotsLayerEl.innerHTML = slotsSvg;
    for (let k = 0; k < this.slots.length; k++) {
      this.slots[k].badgeEl = this.slotsLayerEl.querySelector('#wsc-slot-badge-' + k);
    }

    const self = this;
    this._spawnCards(
      round.dealt,
      {
        centers: centers,
        y: 206,
        w: 176,
        h: 172,
        spriteScale: 1.04,
        spriteBottomOffset: 44,
        labelLocalY: 72,
        labelFontSize: 18
      },
      true,
      function (e, card) {
        self._onStage3CardDown(e, card);
      }
    );
  }

  _onTapCard(e, card) {
    if (this.phase !== 'PLAY' || card.animating) return;
    e.preventDefault();
    e.stopPropagation();

    if (card.item.id === this.roundWinner.id) {
      if (this.audio) this.audio.playSuccessChord();
      this.stars += 1;
      this._updateScorePill();
      this._spawnBurst(card.x, card.y, 8);

      if (this.speech) {
        if (this.stage === 1) {
          this.speech.speak(
            'Yes! The ' +
              this.roundWinner.spoken +
              ' is ' +
              (this.targetMode === 'BIGGER' ? 'bigger' : 'smaller') +
              ' than the ' +
              this.roundOther.spoken +
              '!'
          );
        } else {
          this.speech.speak(
            'Yes! The ' +
              this.roundWinner.spoken +
              ' is the ' +
              (this.targetMode === 'BIGGER' ? 'biggest' : 'smallest') +
              '!'
          );
        }
      }

      this._enterScaleReveal();
      return;
    }

    card.animating = true;
    if (this.audio) this.audio.playGentleThud();
    this._pulseTargetEmblem();
    if (this.speech) {
      this.speech.speak(
        'Think about real life! Tap the ' +
          (this.targetMode === 'BIGGER' ? 'BIGGER' : 'SMALLER') +
          ' one!'
      );
    }

    const baseX = card.x;
    const baseY = card.y;
    this._wobbleCard(card, baseX, baseY, 260, function () {
      card.animating = false;
      if (card.el) {
        card.el.setAttribute('transform', 'translate(' + baseX + ', ' + baseY + ')');
      }
    });
  }

  _onStage3CardDown(e, card) {
    if (
      this.phase !== 'PLAY' ||
      this.activePointerId !== null ||
      card.locked ||
      card.animating
    ) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    this.activePointerId = e.pointerId;
    this.draggedCard = card;
    this._dragInvCtm = this._getInvCtm();

    const pt = this._clientToWorld(e.clientX, e.clientY);
    this.dragOffsetX = pt.x - card.x;
    this.dragOffsetY = pt.y - card.y;

    if (this.dragLayerEl && card.el.parentNode !== this.dragLayerEl) {
      this.dragLayerEl.appendChild(card.el);
    }
    card.el.setAttribute(
      'transform',
      'translate(' + card.x.toFixed(1) + ', ' + card.y.toFixed(1) + ') scale(1.04)'
    );
    if (this.audio) this.audio.playNote(440.0, 0.1);
  }

  _evaluateStage3Drop(card) {
    let bestSlot = null;
    let bestDist = Infinity;

    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      if (slot.occupied) continue;
      const dx = card.x - slot.x;
      const dy = card.y - slot.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= STAGE3_SLOT_SNAP_RADIUS && dist < bestDist) {
        bestDist = dist;
        bestSlot = slot;
      }
    }

    if (!bestSlot) {
      this._glideCardTo(card, card.homeX, card.homeY, 180);
      return;
    }

    if (bestSlot.index === card.rank) {
      this._lockStage3Card(card, bestSlot);
      return;
    }

    this._rejectStage3Card(card, bestSlot);
  }

  _glideCardTo(card, targetX, targetY, durationMs, opts) {
    const cfg = opts || {};
    const power = cfg.easePower || 3;
    const startScale = cfg.startScale || 1;
    const onDone = cfg.onDone || null;
    card.animating = true;
    const startX = card.x;
    const startY = card.y;
    const self = this;

    this._runTween(
      durationMs,
      function (t) {
        const ease = 1 - Math.pow(1 - t, power);
        card.x = startX + (targetX - startX) * ease;
        card.y = startY + (targetY - startY) * ease;
        const scalePart =
          startScale !== 1
            ? ' scale(' + (startScale + (1 - startScale) * ease).toFixed(3) + ')'
            : '';
        card.el.setAttribute(
          'transform',
          'translate(' + card.x.toFixed(1) + ', ' + card.y.toFixed(1) + ')' + scalePart
        );
      },
      function () {
        card.x = targetX;
        card.y = targetY;
        card.animating = false;
        card.el.setAttribute('transform', 'translate(' + targetX + ', ' + targetY + ')');
        if (self.cardsLayerEl && card.el.parentNode !== self.cardsLayerEl) {
          self.cardsLayerEl.appendChild(card.el);
        }
        if (onDone) onDone();
      }
    );
  }

  _lockStage3Card(card, slot) {
    card.locked = true;
    slot.occupied = true;
    card.el.style.pointerEvents = 'none';
    if (card.bgEl) {
      card.bgEl.setAttribute('stroke', ZTK_PALETTE.TRACTOR_GREEN);
      card.bgEl.setAttribute('stroke-width', '5');
    }

    const allLocked = this.slots.every(function (s) { return s.occupied; });
    if (this.audio) {
      this.audio.playNote(
        PENTATONIC_SCALE[slot.index % PENTATONIC_SCALE.length],
        0.22,
        'triangle',
        0.16
      );
    }
    if (!allLocked && this.speech) {
      this.speech.speak(card.item.spoken);
    }

    const self = this;
    this._glideCardTo(card, slot.x, slot.y, 140, {
      easePower: 2,
      startScale: 1.04,
      onDone: function () {
        self._spawnBurst(slot.x, slot.y, 6);
        if (allLocked) {
          if (self.audio) self.audio.playSuccessChord();
          self.stars += 1;
          self._updateScorePill();
          if (self.speech) self.speech.speak('Awesome! From smallest to biggest!');
          self._enterScaleReveal();
        }
      }
    });
  }

  _pulseSlotBadge(slot) {
    if (!slot || !slot.badgeEl) return;
    const el = slot.badgeEl;
    const sx = slot.x;
    const sy = slot.y;
    this._runTween(
      360,
      function (t) {
        const sc = 1 + Math.sin(t * Math.PI) * 0.45;
        el.setAttribute('transform', 'translate(' + sx + ', ' + sy + ') scale(' + sc.toFixed(3) + ')');
      },
      function () {
        el.setAttribute('transform', 'translate(' + sx + ', ' + sy + ')');
      }
    );
  }

  _rejectStage3Card(card, slot) {
    card.animating = true;
    card.x = slot.x;
    card.y = slot.y;

    if (this.audio) this.audio.playGentleThud();
    this._pulseTargetEmblem();
    this._pulseSlotBadge(slot);

    if (this.speech) {
      this.speech.speak(
        card.rank > slot.index
          ? 'That one is bigger! Try a bigger spot on the right!'
          : 'That one is smaller! Try a smaller spot on the left!'
      );
    }

    const self = this;
    this._wobbleCard(card, slot.x, slot.y, 240, function () {
      self._glideCardTo(card, card.homeX, card.homeY, 200);
    });
  }

  _buildRevealLayout() {
    const entries = [];
    const badges = [];

    if (this.stage === 1) {
      const leftItem = this.cards[0].item;
      const rightItem = this.cards[1].item;
      entries.push({ item: leftItem, targetCx: 290 });
      entries.push({ item: rightItem, targetCx: 710 });
      badges.push({
        cx: 500,
        symbol: leftItem.sizeCm < rightItem.sizeCm ? '<' : '>'
      });
      return { entries: entries, badges: badges };
    }

    if (this.stage === 2) {
      const n = this.cards.length;
      const isBigger = this.targetMode === 'BIGGER';
      const distCenters = isBigger
        ? n === 3 ? [605, 815] : [555, 705, 855]
        : n === 3 ? [535, 795] : [490, 680, 870];
      entries.push({ item: this.roundWinner, targetCx: isBigger ? 245 : 185 });
      badges.push({ cx: isBigger ? 415 : 315, symbol: isBigger ? '>' : '<' });
      for (let i = 0; i < this.roundDistractors.length; i++) {
        entries.push({ item: this.roundDistractors[i], targetCx: distCenters[i] });
      }
      return { entries: entries, badges: badges };
    }

    const n = this.roundOrdered.length;
    const xs = n === 3 ? [200, 500, 800] : [148, 382, 616, 850];
    const badgeXs = n === 3 ? [350, 650] : [265, 499, 733];
    for (let i = 0; i < n; i++) {
      entries.push({ item: this.roundOrdered[i], targetCx: xs[i] });
    }
    for (let j = 0; j < badgeXs.length; j++) {
      badges.push({ cx: badgeXs[j], symbol: '<' });
    }
    return { entries: entries, badges: badges };
  }

  _enterScaleReveal() {
    this.phase = 'REVEAL';
    this.revealEnteredAt = performance.now();
    this.activePointerId = null;
    this.draggedCard = null;
    this._dragInvCtm = null;

    if (this.slotsLayerEl) this.slotsLayerEl.innerHTML = '';
    if (this.dragLayerEl) this.dragLayerEl.innerHTML = '';

    const cardByItemId = {};
    const fadingFrames = [];
    for (let i = 0; i < this.cards.length; i++) {
      const c = this.cards[i];
      cardByItemId[c.item.id] = c;
      fadingFrames.push(c.frameEl);
    }

    const layout = this._buildRevealLayout();
    const revealEntries = layout.entries;
    const badges = layout.badges;
    const heights = computeRevealHeights(revealEntries);

    const frag = document.createDocumentFragment();
    const groundLine = document.createElementNS(SVG_NS, 'line');
    groundLine.setAttribute('x1', '90');
    groundLine.setAttribute('y1', String(GROUND_Y));
    groundLine.setAttribute('x2', '910');
    groundLine.setAttribute('y2', String(GROUND_Y));
    groundLine.setAttribute('stroke', '#0f172a');
    groundLine.setAttribute('stroke-width', '5');
    groundLine.setAttribute('stroke-linecap', 'round');
    frag.appendChild(groundLine);

    const spriteNodes = [];
    for (let i = 0; i < revealEntries.length; i++) {
      const entry = revealEntries[i];
      const srcCard = cardByItemId[entry.item.id];
      const startX = srcCard ? srcCard.x : entry.targetCx;
      const startY = srcCard ? srcCard.y + srcCard.spriteBottomOffset : GROUND_Y;
      const startScale = srcCard ? srcCard.spriteScale : 1.0;
      const endScale = heights[i] / 96;

      let spriteG;
      if (srcCard && srcCard.spriteEl) {
        spriteG = srcCard.spriteEl;
      } else {
        spriteG = document.createElementNS(SVG_NS, 'g');
        spriteG.innerHTML = entry.item.svg;
      }
      spriteG.setAttribute(
        'transform',
        'translate(' + startX.toFixed(1) + ', ' + startY.toFixed(1) + ') scale(' + startScale.toFixed(3) + ') translate(-60, -108)'
      );
      frag.appendChild(spriteG);

      const pillW = Math.max(88, entry.item.label.length * 13 + 24);
      const labelG = document.createElementNS(SVG_NS, 'g');
      labelG.setAttribute('transform', 'translate(' + entry.targetCx + ', ' + LABEL_Y + ')');
      labelG.setAttribute('opacity', '0');
      labelG.innerHTML =
        '<rect x="' + (-pillW * 0.5) + '" y="-14" width="' + pillW + '" height="28" rx="14" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
        '<text x="0" y="6" text-anchor="middle" font-size="16" font-weight="900" fill="#0f172a" font-family="system-ui, -apple-system, sans-serif">' + entry.item.label + '</text>';
      frag.appendChild(labelG);

      spriteNodes.push({
        el: spriteG,
        labelEl: labelG,
        startX: startX,
        startY: startY,
        startScale: startScale,
        endX: entry.targetCx,
        endY: GROUND_Y,
        endScale: endScale
      });
    }

    const badgeEls = [];
    for (let b = 0; b < badges.length; b++) {
      const bd = badges[b];
      const bg = document.createElementNS(SVG_NS, 'g');
      bg.setAttribute('transform', 'translate(' + bd.cx + ', ' + BADGE_Y + ') scale(0.01)');
      bg.setAttribute('opacity', '0');
      const pathD = bd.symbol === '<' ? 'M10 -12 L-10 0 L10 12' : 'M-10 -12 L10 0 L-10 12';
      bg.innerHTML =
        '<rect x="-28" y="-28" width="56" height="56" rx="16" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
        '<path d="' + pathD + '" fill="none" stroke="#0f172a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
      frag.appendChild(bg);
      badgeEls.push({ el: bg, cx: bd.cx });
    }

    this.revealLayerEl.innerHTML = '';
    this.revealLayerEl.appendChild(frag);

    if (this.continueCueEl) {
      this.continueCueEl.innerHTML =
        '<g transform="translate(866, 538)">' +
        '<rect x="-102" y="-15" width="204" height="30" rx="15" fill="#ffffff" fill-opacity="0.92" stroke="#0f172a" stroke-width="2.5"/>' +
        '<text x="0" y="5" text-anchor="middle" font-size="15" font-weight="900" fill="#0f172a" font-family="system-ui, -apple-system, sans-serif">Tap to continue \u25B6</text>' +
        '</g>';
    }

    const self = this;
    let framesCleared = false;
    const fadeScale = REVEAL_MORPH_MS / 280;
    this._runTween(
      REVEAL_MORPH_MS,
      function (t) {
        if (!framesCleared) {
          const fadeT = Math.min(1, t * fadeScale);
          if (fadeT >= 1) {
            framesCleared = true;
            if (self.phase === 'REVEAL' && self.cardsLayerEl) {
              self.cardsLayerEl.innerHTML = '';
            }
          } else {
            const op = (1 - fadeT).toFixed(2);
            for (let i = 0; i < fadingFrames.length; i++) {
              if (fadingFrames[i]) fadingFrames[i].setAttribute('opacity', op);
            }
          }
        }
        const ease = 1 - Math.pow(1 - t, 3);
        const labelOp = t < 0.35 ? 0 : (t - 0.35) / 0.65;
        for (let i = 0; i < spriteNodes.length; i++) {
          const s = spriteNodes[i];
          const curX = s.startX + (s.endX - s.startX) * ease;
          const curY = s.startY + (s.endY - s.startY) * ease;
          const curSc = s.startScale + (s.endScale - s.startScale) * ease;
          s.el.setAttribute(
            'transform',
            'translate(' + curX.toFixed(1) + ', ' + curY.toFixed(1) + ') scale(' + curSc.toFixed(3) + ') translate(-60, -108)'
          );
          s.labelEl.setAttribute('opacity', labelOp.toFixed(2));
        }
      },
      function () {
        if (!framesCleared && self.phase === 'REVEAL' && self.cardsLayerEl) {
          framesCleared = true;
          self.cardsLayerEl.innerHTML = '';
        }
      }
    );

    this._schedule(function () {
      if (self.phase !== 'REVEAL') return;
      if (self.audio) self.audio.playNote(659.25, 0.09, 'triangle', 0.12);
      self._runTween(
        180,
        function (t) {
          const sc = t < 0.7 ? 0.35 + (t / 0.7) * 0.78 : 1.13 - ((t - 0.7) / 0.3) * 0.13;
          const op = Math.min(1, t * 2.5);
          for (let i = 0; i < badgeEls.length; i++) {
            const b = badgeEls[i];
            b.el.setAttribute('opacity', op.toFixed(2));
            b.el.setAttribute(
              'transform',
              'translate(' + b.cx + ', ' + BADGE_Y + ') scale(' + sc.toFixed(3) + ')'
            );
          }
        },
        null
      );
    }, REVEAL_MORPH_MS + 180);

    this._schedule(function () {
      if (self.phase === 'REVEAL') {
        self._advanceAfterReveal();
      }
    }, REVEAL_MORPH_MS + REVEAL_HOLD_MS);
  }

  _advanceAfterReveal() {
    let modeJustSwitched = false;

    if (this.stage === 1) {
      this.stage1BatchCount += 1;
      if (this.stage1BatchCount >= STAGE1_BATCH_SIZE) {
        this.stage1BatchCount = 0;
        this.targetMode = this.targetMode === 'BIGGER' ? 'SMALLER' : 'BIGGER';
        modeJustSwitched = true;
      }
    } else if (this.stage === 2) {
      this.stage2RoundIdx += 1;
      let nextMode;
      if (this.stage2ModeRunCount >= STAGE2_MAX_MODE_RUN) {
        nextMode = this.targetMode === 'BIGGER' ? 'SMALLER' : 'BIGGER';
      } else {
        nextMode = Math.random() < 0.5 ? 'BIGGER' : 'SMALLER';
      }
      if (nextMode !== this.targetMode) {
        this.targetMode = nextMode;
        this.stage2ModeRunCount = 1;
        modeJustSwitched = true;
      } else {
        this.stage2ModeRunCount += 1;
      }
    } else {
      this.stage3RoundIdx += 1;
    }

    this._startRound(modeJustSwitched);
  }

  _spawnBurst(cx, cy, count) {
    if (!this.fxLayerEl) return;
    const ringEl = document.createElementNS(SVG_NS, 'g');
    const stars = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('transform', 'translate(' + cx + ', ' + cy + ')');
      const fill = i % 2 === 0 ? ZTK_PALETTE.SUN_YELLOW : ZTK_PALETTE.TRACTOR_GREEN;
      g.innerHTML =
        '<polygon points="0,-10 3,-3 10,-3 4.5,1.5 6.5,8.5 0,4.5 -6.5,8.5 -4.5,1.5 -10,-3 -3,-3" fill="' + fill + '" stroke="#0f172a" stroke-width="2"/>';
      ringEl.appendChild(g);
      stars.push({ el: g, cos: Math.cos(angle), sin: Math.sin(angle) });
    }
    this.fxLayerEl.appendChild(ringEl);

    this._runTween(
      380,
      function (t) {
        const radius = 18 + t * 62;
        const opacity = 1 - t;
        ringEl.setAttribute('opacity', opacity.toFixed(2));
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const px = cx + s.cos * radius;
          const py = cy + s.sin * radius;
          s.el.setAttribute('transform', 'translate(' + px.toFixed(1) + ', ' + py.toFixed(1) + ')');
        }
      },
      function () {
        if (ringEl.parentNode) ringEl.parentNode.removeChild(ringEl);
      }
    );
  }
}
