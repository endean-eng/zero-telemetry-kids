/**
 * @file src/registry.js
 * @description Declarative registry of self-contained ES6 mini-game modules.
 */

import { ZTK_PALETTE, ZTK_TINTS } from './palette.js';

/**
 * Canonical controlled-vocabulary skill tags displayed in the Parent Menu (ADR-006).
 * @type {readonly string[]}
 */
export const ZTK_SKILLS = Object.freeze([
  'Shapes',
  'Colors',
  'Light-to-Dark Grading',
  'Size Discrimination',
  'Real-World Scale',
  'Spatial Fit',
  'Size & Ordering',
  'Timing & Rhythm',
  'Counting',
  'Cause & Effect',
  'Balance & Physics',
  'Hand-Eye Tracking',
  'Physics',
  '2D Alignment',
  'Counting (1-10)',
  'Numerals',
  'Letters & Phonics',
  'Counting & Zero',
  'Remainder Math',
  'Spatial Steering',
  'Sorting',
  'Spatial Anticipation',
  'Coordination'
]);

/**
 * Canonical Stage-1 baseline proficiency tags grouped by motor, symbolic, and audio readiness (ADR-006).
 * @type {{ MOTOR: readonly string[], SYMBOLIC: readonly string[], AUDIO: readonly string[] }}
 */
export const ZTK_PROFICIENCIES = Object.freeze({
  MOTOR: Object.freeze([
    'Tap Only',
    'Drag & Drop',
    'Hold Pedal',
    'Hold / Rocker',
    'Virtual Joystick'
  ]),
  SYMBOLIC: Object.freeze([
    'Numbers (1-10)',
    'Numbers (0-5)',
    'Letters (A-Z)'
  ]),
  AUDIO: Object.freeze([
    'Audio Needed',
    'Audio Helpful'
  ])
});

/**
 * Ordered catalog of playable mini-games sorted by ascending Stage 1 difficultyTier (1..4).
 * Each entry pairs ADR-003 ZTK_PALETTE inline SVG artwork, ADR-006 parent metadata, and a lazy
 * dynamic import() so the shell boots quickly and every module remains 100% precached by sw.js.
 * @type {Array<{id: string, title: string, category: string, ageBracket: string, difficultyTier: number, skills: string[], requires: string[], description: string, accentColor: string, iconSvg: string, loader: () => Promise<any>}>}
 */
export const GAME_REGISTRY = [
  {
    id: 'barn-shape-sort',
    title: 'Barn Shape Sort',
    category: 'Montessori Sensorial',
    ageBracket: '3-5 yrs',
    difficultyTier: 1,
    skills: ['Shapes', 'Colors'],
    requires: ['Drag & Drop'],
    description: 'Drag farm shapes into matching barn doors. Level 1 matches shape and color, Level 2 removes color hints, and Level 3 adds 12 shapes.',
    accentColor: ZTK_PALETTE.BARN_RED,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<path d="M48 12 L12 42 V84 H84 V42 Z" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="34" y="50" width="28" height="34" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="48" cy="34" r="8" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '</svg>',
    loader: () => import('./games/barn-shape-sort.js')
  },
  {
    id: 'barn-color-tablets',
    title: 'Barn Color Tablets',
    category: 'Montessori Sensorial',
    ageBracket: '3-6 yrs',
    difficultyTier: 1,
    skills: ['Colors', 'Light-to-Dark Grading'],
    requires: ['Drag & Drop'],
    description: 'Pair matching color tablets with shape emblems into barn stalls. Stage 2 orders five shades of one color from lightest to darkest.',
    accentColor: ZTK_PALETTE.PLUM_PURPLE,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<g transform="translate(26, 52) rotate(-18)">' +
      '<rect x="-18" y="-26" width="36" height="52" rx="5" fill="#d6b384" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="-12" y="-22" width="24" height="44" rx="3" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '</g>' +
      '<g transform="translate(48, 48)">' +
      '<rect x="-18" y="-26" width="36" height="52" rx="5" fill="#d6b384" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="-12" y="-22" width="24" height="44" rx="3" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '</g>' +
      '<g transform="translate(70, 52) rotate(18)">' +
      '<rect x="-18" y="-26" width="36" height="52" rx="5" fill="#d6b384" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="-12" y="-22" width="24" height="44" rx="3" fill="' + ZTK_PALETTE.SKY_BLUE + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '</g>' +
      '</svg>',
    loader: () => import('./games/barn-color-tablets.js')
  },
  {
    id: 'silo-cylinder-fit',
    title: 'Silo Cylinder Fit',
    category: 'Montessori Sensorial',
    ageBracket: '3-5 yrs',
    difficultyTier: 1,
    skills: ['Size Discrimination', 'Spatial Fit'],
    requires: ['Drag & Drop'],
    description: 'Fit four grain silos into matching foundation sockets by size. Stage 1 varies width only; Stage 2 changes both width and height.',
    accentColor: ZTK_PALETTE.PUMPKIN_ORANGE,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<rect x="10" y="70" width="76" height="14" rx="4" fill="#cbd5e1" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="16" y="38" width="14" height="32" rx="3" fill="#e2e8f0" stroke="#0f172a" stroke-width="3"/>' +
      '<polygon points="14,38 23,24 32,38" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="36" y="32" width="20" height="38" rx="3" fill="#e2e8f0" stroke="#0f172a" stroke-width="3"/>' +
      '<polygon points="34,32 46,18 58,32" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="62" y="26" width="24" height="44" rx="3" fill="#e2e8f0" stroke="#0f172a" stroke-width="3"/>' +
      '<polygon points="60,26 74,12 88,26" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>' +
      '</svg>',
    loader: () => import('./games/silo-cylinder-fit.js')
  },
  {
    id: 'hay-bale-seriation',
    title: 'Hay Bale Seriation',
    category: 'Montessori Sensorial',
    ageBracket: '3-6 yrs',
    difficultyTier: 1,
    skills: ['Size & Ordering'],
    requires: ['Drag & Drop'],
    description: 'Stack hay bales or excavator buckets onto a flatbed trailer from widest base to smallest top. Stage 2 removes the outline guides.',
    accentColor: ZTK_PALETTE.SUN_YELLOW,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<rect x="10" y="64" width="76" height="10" rx="3" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="26" cy="78" r="9" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="26" cy="78" r="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<circle cx="70" cy="78" r="9" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="70" cy="78" r="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<rect x="14" y="46" width="68" height="18" rx="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<line x1="32" y1="46" x2="32" y2="64" stroke="' + ZTK_PALETTE.SOIL_BROWN + '" stroke-width="3"/>' +
      '<line x1="64" y1="46" x2="64" y2="64" stroke="' + ZTK_PALETTE.SOIL_BROWN + '" stroke-width="3"/>' +
      '<rect x="24" y="30" width="48" height="16" rx="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<line x1="38" y1="30" x2="38" y2="46" stroke="' + ZTK_PALETTE.SOIL_BROWN + '" stroke-width="3"/>' +
      '<line x1="58" y1="30" x2="58" y2="46" stroke="' + ZTK_PALETTE.SOIL_BROWN + '" stroke-width="3"/>' +
      '<rect x="34" y="16" width="28" height="14" rx="4" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '</svg>',
    loader: () => import('./games/hay-bale-seriation.js')
  },
  {
    id: 'world-scale-compare',
    title: 'World Size Compare',
    category: 'Montessori Sensorial',
    ageBracket: '3-6 yrs',
    difficultyTier: 1,
    skills: ['Size Discrimination', 'Real-World Scale'],
    requires: ['Tap Only'],
    description: 'Compare real-world sizes of familiar farm and everyday objects, from ladybugs to barns. Stage 1 taps bigger or smaller pairs, Stage 2 picks from a group, and Stage 3 orders smallest to biggest.',
    accentColor: ZTK_PALETTE.SKY_BLUE,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<line x1="6" y1="78" x2="90" y2="78" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="18" cy="61" r="4" fill="#0f172a"/>' +
      '<ellipse cx="18" cy="70" rx="8" ry="8" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<line x1="18" y1="62" x2="18" y2="78" stroke="#0f172a" stroke-width="2"/>' +
      '<circle cx="14.5" cy="69" r="1.5" fill="#0f172a"/>' +
      '<circle cx="21.5" cy="69" r="1.5" fill="#0f172a"/>' +
      '<path d="M41 51 L32 58 L41 65" fill="none" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M68 20 L82 32 L88 46 V78 H48 V46 L54 32 Z" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M47 47 L54 32 L68 20 L82 32 L89 47" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="62" y="34" width="12" height="10" rx="2" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#ffffff" stroke-width="2"/>' +
      '<rect x="57" y="54" width="22" height="24" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#ffffff" stroke-width="2.5"/>' +
      '<line x1="68" y1="54" x2="68" y2="78" stroke="#ffffff" stroke-width="2"/>' +
      '<line x1="57" y1="54" x2="79" y2="78" stroke="#ffffff" stroke-width="2"/>' +
      '<line x1="79" y1="54" x2="57" y2="78" stroke="#ffffff" stroke-width="2"/>' +
      '</svg>',
    loader: () => import('./games/world-scale-compare.js')
  },
  {
    id: 'pasture-fence-hopper',
    title: 'Pasture Fence Hopper',
    category: 'Action & Physics',
    ageBracket: '3-6 yrs',
    difficultyTier: 2,
    skills: ['Timing & Rhythm', 'Counting'],
    requires: ['Tap Only'],
    description: 'Tap anywhere to hop a sheep over pasture fences, hay bales, and puddles while counting jumps. Stage 2 adds a mid-air double hop.',
    accentColor: ZTK_PALETTE.SUN_YELLOW,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<rect x="58" y="54" width="8" height="30" rx="2" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="76" y="54" width="8" height="30" rx="2" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="54" y="62" width="34" height="6" rx="2" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>' +
      '<line x1="24" y1="54" x2="18" y2="68" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="42" y1="54" x2="48" y2="66" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="24" cy="38" r="12" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="42" cy="38" r="12" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="33" cy="30" r="13" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="33" cy="44" r="11" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="52" cy="34" r="10" fill="#1e293b" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="55" cy="32" r="2.5" fill="#ffffff"/>' +
      '</svg>',
    loader: () => import('./games/pasture-fence-hopper.js')
  },
  {
    id: 'tractor-hill-hauler',
    title: 'Tractor Hill Hauler',
    category: 'Action & Physics',
    ageBracket: '3-6 yrs',
    difficultyTier: 2,
    skills: ['Cause & Effect', 'Balance & Physics'],
    requires: ['Hold Pedal'],
    description: 'Hold the GO and SLOW pedals to drive a tractor over rolling hills while balancing pumpkins in the trailer.',
    accentColor: ZTK_PALETTE.TRACTOR_GREEN,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<path d="M8 78 Q48 52 88 38 L88 86 L8 86 Z" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<g transform="translate(24, 58) rotate(-20)">' +
      '<rect x="2" y="-30" width="22" height="18" rx="4" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="0" y="-16" width="44" height="16" rx="4" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="34" y="-26" width="5" height="12" rx="1.5" fill="#334155" stroke="#0f172a" stroke-width="2"/>' +
      '<circle cx="10" cy="0" r="11" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="10" cy="0" r="4.5" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<circle cx="38" cy="2" r="8" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="38" cy="2" r="3.5" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '</g>' +
      '</svg>',
    loader: () => import('./games/tractor-hill-hauler.js')
  },
  {
    id: 'hay-bale-bounce',
    title: 'Hay Bale Bounce',
    category: 'Action & Physics',
    ageBracket: '3-6 yrs',
    difficultyTier: 2,
    skills: ['Hand-Eye Tracking', 'Physics'],
    requires: ['Drag & Drop'],
    description: 'Slide the hay wagon left and right to bounce falling crops into the barn loft. Stage 2 adds numbered aim baskets (1-3).',
    accentColor: ZTK_PALETTE.PUMPKIN_ORANGE,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<path d="M48 44 Q48 22 48 18" fill="none" stroke="#94a3b8" stroke-width="3" stroke-dasharray="4 4"/>' +
      '<circle cx="48" cy="26" r="14" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<path d="M48 12 L51 6" stroke="' + ZTK_PALETTE.SOIL_BROWN + '" stroke-width="3.5" stroke-linecap="round"/>' +
      '<rect x="14" y="54" width="68" height="20" rx="7" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<line x1="36" y1="54" x2="36" y2="74" stroke="#ca8a04" stroke-width="3"/>' +
      '<line x1="60" y1="54" x2="60" y2="74" stroke="#ca8a04" stroke-width="3"/>' +
      '<circle cx="28" cy="78" r="8" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="68" cy="78" r="8" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '</svg>',
    loader: () => import('./games/hay-bale-bounce.js')
  },
  {
    id: 'sprinkler-sprout-defense',
    title: 'Sprinkler Sprouts',
    category: 'Action & Physics',
    ageBracket: '3-6 yrs',
    difficultyTier: 2,
    skills: ['2D Alignment', 'Colors', 'Shapes'],
    requires: ['Drag & Drop'],
    description: 'Slide the sprinkler cart to catch falling raindrops and bloom garden sprouts. Stage 2 matches water colors and shape emblems.',
    accentColor: ZTK_PALETTE.SKY_BLUE,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<circle cx="36" cy="26" r="11" fill="#e2e8f0" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="60" cy="26" r="11" fill="#e2e8f0" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="48" cy="20" r="13" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="48" cy="10" r="7" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<path d="M48 38 C53 45, 54 51, 48 54 C42 51, 43 45, 48 38 Z" fill="' + ZTK_PALETTE.SKY_BLUE + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<rect x="20" y="60" width="56" height="18" rx="7" fill="' + ZTK_PALETTE.SKY_BLUE + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="32" cy="80" r="7" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="64" cy="80" r="7" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '</svg>',
    loader: () => import('./games/sprinkler-sprout-defense.js')
  },
  {
    id: 'tractor-harvest-count',
    title: 'Tractor Counting',
    category: 'Montessori Numeracy',
    ageBracket: '3-5 yrs',
    difficultyTier: 3,
    skills: ['Counting (1-10)', 'Numerals'],
    requires: ['Drag & Drop', 'Numbers (1-10)', 'Audio Helpful'],
    description: 'Count and drag apples, corn, and pumpkins (1 to 9) into the matching numbered grain wagon with spoken counting feedback.',
    accentColor: ZTK_PALETTE.TRACTOR_GREEN,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<rect x="18" y="16" width="32" height="28" rx="5" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="24" y="21" width="20" height="16" rx="3" fill="#bae6fd" stroke="#0f172a" stroke-width="2.5"/>' +
      '<rect x="66" y="20" width="6" height="18" rx="2" fill="#334155" stroke="#0f172a" stroke-width="2.5"/>' +
      '<rect x="14" y="36" width="66" height="26" rx="6" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="30" cy="64" r="18" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="30" cy="64" r="8" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<circle cx="68" cy="69" r="13" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="68" cy="69" r="5.5" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '</svg>',
    loader: () => import('./games/tractor-harvest-count.js')
  },
  {
    id: 'phonics-bubble-pop',
    title: 'Phonics Bubbles',
    category: 'Montessori Language',
    ageBracket: '3-5 yrs',
    difficultyTier: 3,
    skills: ['Letters & Phonics'],
    requires: ['Tap Only', 'Letters (A-Z)', 'Audio Needed'],
    description: 'Listen to a spoken letter sound and pop the matching floating letter bubble. Stress-free taps announce any bubble touched.',
    accentColor: ZTK_PALETTE.SKY_BLUE,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<circle cx="48" cy="48" r="34" fill="' + ZTK_TINTS.SKY_BLUE + '" stroke="' + ZTK_PALETTE.SKY_BLUE + '" stroke-width="5"/>' +
      '<circle cx="34" cy="32" r="7" fill="#ffffff"/>' +
      '<text x="48" y="60" text-anchor="middle" font-size="36" font-weight="900" fill="' + ZTK_PALETTE.SKY_BLUE + '" font-family="system-ui, sans-serif">A</text>' +
      '</svg>',
    loader: () => import('./games/phonics-bubble-pop.js')
  },
  {
    id: 'grain-cart-spindles',
    title: 'Grain Cart Zero',
    category: 'Montessori Numeracy',
    ageBracket: '3-6 yrs',
    difficultyTier: 3,
    skills: ['Counting & Zero', 'Remainder Math'],
    requires: ['Drag & Drop', 'Numbers (0-5)'],
    description: 'Distribute an exact harvest across numbered grain carts, including a 0 cart that must stay empty, until every cart matches its number.',
    accentColor: ZTK_PALETTE.BARN_RED,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<line x1="6" y1="74" x2="90" y2="74" stroke="#475569" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="42" y1="58" x2="54" y2="58" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="8" y="38" width="36" height="26" rx="4" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="17" y="42" width="18" height="18" rx="3" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>' +
      '<text x="26" y="56" text-anchor="middle" font-size="14" font-weight="900" fill="#0f172a" font-family="system-ui, sans-serif">0</text>' +
      '<circle cx="17" cy="68" r="6" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>' +
      '<circle cx="35" cy="68" r="6" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>' +
      '<ellipse cx="63" cy="30" rx="5" ry="11" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<ellipse cx="77" cy="30" rx="5" ry="11" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<rect x="52" y="38" width="36" height="26" rx="4" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="61" y="42" width="18" height="18" rx="3" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>' +
      '<text x="70" y="56" text-anchor="middle" font-size="14" font-weight="900" fill="#0f172a" font-family="system-ui, sans-serif">2</text>' +
      '<circle cx="61" cy="68" r="6" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>' +
      '<circle cx="79" cy="68" r="6" fill="#1e293b" stroke="#0f172a" stroke-width="2.5"/>' +
      '</svg>',
    loader: () => import('./games/grain-cart-spindles.js')
  },
  {
    id: 'bulldozer-quarry-push',
    title: 'Quarry Dozer Push',
    category: 'Action & Physics',
    ageBracket: '3-6 yrs',
    difficultyTier: 4,
    skills: ['Spatial Steering', 'Sorting'],
    requires: ['Virtual Joystick'],
    description: 'Steer a quarry bulldozer with a virtual joystick to push boulders into pits. Stages 2 and 3 add barriers and color-and-shape sorting.',
    accentColor: ZTK_PALETTE.SUN_YELLOW,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<circle cx="74" cy="48" r="12" fill="#94a3b8" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="14" y="20" width="38" height="10" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="14" y="66" width="38" height="10" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="16" y="28" width="34" height="40" rx="6" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="22" y="36" width="20" height="24" rx="4" fill="#fef9c3" stroke="#0f172a" stroke-width="3"/>' +
      '<line x1="50" y1="34" x2="58" y2="34" stroke="#475569" stroke-width="4" stroke-linecap="round"/>' +
      '<line x1="50" y1="62" x2="58" y2="62" stroke="#475569" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M62 20 L56 30 V66 L62 76" fill="none" stroke="#0f172a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M62 20 L56 30 V66 L62 76" fill="none" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>',
    loader: () => import('./games/bulldozer-quarry-push.js')
  },
  {
    id: 'barn-loft-climber',
    title: 'Barn Loft Climber',
    category: 'Action & Physics',
    ageBracket: '3-6 yrs',
    difficultyTier: 4,
    skills: ['Spatial Anticipation', 'Coordination'],
    requires: ['Hold / Rocker'],
    description: 'Guide a barn cat up stacked hay-loft platforms with a safety-net hay wagon below. Stage 2 adds two-thumb jumping, moving beams, and +2 stars.',
    accentColor: ZTK_PALETTE.PUMPKIN_ORANGE,
    iconSvg:
      '<svg viewBox="0 0 96 96" width="88" height="88">' +
      '<rect x="12" y="66" width="72" height="16" rx="5" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<line x1="32" y1="66" x2="32" y2="82" stroke="' + ZTK_PALETTE.SOIL_BROWN + '" stroke-width="3"/>' +
      '<line x1="64" y1="66" x2="64" y2="82" stroke="' + ZTK_PALETTE.SOIL_BROWN + '" stroke-width="3"/>' +
      '<path d="M26 46 Q12 36 18 24" fill="none" stroke="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke-width="6" stroke-linecap="round"/>' +
      '<ellipse cx="46" cy="46" rx="18" ry="13" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<polygon points="40,16 44,28 34,26" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>' +
      '<polygon points="62,16 66,26 56,28" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="52" cy="30" r="12" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="48" cy="28" r="2.2" fill="#0f172a"/>' +
      '<circle cx="56" cy="28" r="2.2" fill="#0f172a"/>' +
      '<ellipse cx="52" cy="33" rx="4.5" ry="3" fill="#ffffff"/>' +
      '</svg>',
    loader: () => import('./games/barn-loft-climber.js')
  }
];