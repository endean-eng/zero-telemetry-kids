/**
 * @file src/palette.js
 * @description Canonical ADR-003 CVD-Safe, Luminance-Staircased Core Palette
 *              and "Never Hue Alone" dual-coding SVG emblem helpers.
 *              100% pure ASCII, zero external dependencies, zero template literals.
 */

/**
 * Frozen Tier 1 canonical color tokens ordered along the CIE L* staircase.
 */
export const ZTK_PALETTE = Object.freeze({
  INK_OUTLINE: '#0f172a',
  INK_MUTED: '#475569',
  BG_SKY: '#f0f9ff',
  SURFACE: '#ffffff',
  BORDER_SOFT: '#cbd5e1',
  SOIL_BROWN: '#78350f',
  SUN_YELLOW: '#fde02e',
  TRACTOR_GREEN: '#24cc78',
  PUMPKIN_ORANGE: '#e66608',
  SKY_BLUE: '#0b74ba',
  BARN_RED: '#a51826',
  PLUM_PURPLE: '#4e1877',
  GREEN_UI: '#15803d',
  GREEN_TEXT: '#14532d',
  AMBER_TEXT: '#92400e',
  BLUE_TEXT: '#1e40af'
});

/**
 * Paired soft background tints for Tier 1C surfaces and cards.
 */
export const ZTK_TINTS = Object.freeze({
  SUN_YELLOW: '#fef9c3',
  TRACTOR_GREEN: '#dcfce7',
  PUMPKIN_ORANGE: '#ffedd5',
  SKY_BLUE: '#dbeafe',
  BARN_RED: '#fee2e2',
  PLUM_PURPLE: '#f3e8ff'
});

/**
 * High-contrast foreground ink tokens paired with each Tier 1B fill color.
 */
export const ZTK_TEXT_ON_FILL = Object.freeze({
  SUN_YELLOW: '#0f172a',
  TRACTOR_GREEN: '#0f172a',
  PUMPKIN_ORANGE: '#0f172a',
  SKY_BLUE: '#ffffff',
  BARN_RED: '#ffffff',
  PLUM_PURPLE: '#ffffff'
});

/**
 * Canonical 6-color list ordered strictly from lightest to darkest (CIE L* staircase).
 */
export const ZTK_CORE_COLORS = Object.freeze([
  Object.freeze({
    id: 'yellow',
    token: 'SUN_YELLOW',
    name: 'Yellow',
    hex: ZTK_PALETTE.SUN_YELLOW,
    tint: ZTK_TINTS.SUN_YELLOW,
    textOnFill: ZTK_TEXT_ON_FILL.SUN_YELLOW,
    emblemId: 'star'
  }),
  Object.freeze({
    id: 'green',
    token: 'TRACTOR_GREEN',
    name: 'Green',
    hex: ZTK_PALETTE.TRACTOR_GREEN,
    tint: ZTK_TINTS.TRACTOR_GREEN,
    textOnFill: ZTK_TEXT_ON_FILL.TRACTOR_GREEN,
    emblemId: 'leaf'
  }),
  Object.freeze({
    id: 'orange',
    token: 'PUMPKIN_ORANGE',
    name: 'Orange',
    hex: ZTK_PALETTE.PUMPKIN_ORANGE,
    tint: ZTK_TINTS.PUMPKIN_ORANGE,
    textOnFill: ZTK_TEXT_ON_FILL.PUMPKIN_ORANGE,
    emblemId: 'square'
  }),
  Object.freeze({
    id: 'blue',
    token: 'SKY_BLUE',
    name: 'Blue',
    hex: ZTK_PALETTE.SKY_BLUE,
    tint: ZTK_TINTS.SKY_BLUE,
    textOnFill: ZTK_TEXT_ON_FILL.SKY_BLUE,
    emblemId: 'drop'
  }),
  Object.freeze({
    id: 'red',
    token: 'BARN_RED',
    name: 'Red',
    hex: ZTK_PALETTE.BARN_RED,
    tint: ZTK_TINTS.BARN_RED,
    textOnFill: ZTK_TEXT_ON_FILL.BARN_RED,
    emblemId: 'heart'
  }),
  Object.freeze({
    id: 'purple',
    token: 'PLUM_PURPLE',
    name: 'Purple',
    hex: ZTK_PALETTE.PLUM_PURPLE,
    tint: ZTK_TINTS.PLUM_PURPLE,
    textOnFill: ZTK_TEXT_ON_FILL.PLUM_PURPLE,
    emblemId: 'hexagon'
  })
]);

/**
 * Renders a centered 24x24-origin (-12..12) inline SVG emblem for "Never Hue Alone" dual-coding.
 * Designed to sit cleanly inside buttons, flower centers, cart tanks, or sorting badges.
 *
 * @param {string} colorId - 'yellow' | 'green' | 'orange' | 'blue' | 'red' | 'purple'
 * @param {string} [strokeColor] - Defaults to paired high-contrast textOnFill color
 * @param {number} [scale] - Optional uniform scale factor (default 1)
 * @returns {string} Inline SVG markup string centered at (0, 0)
 */
export function renderDualCueEmblem(colorId, strokeColor, scale) {
  const entry = ZTK_CORE_COLORS.find((c) => c.id === colorId) || ZTK_CORE_COLORS[3];
  const ink = strokeColor || entry.textOnFill;
  const s = typeof scale === 'number' ? scale : 1;
  const wrapStart = s !== 1 ? '<g transform="scale(' + s + ')">' : '<g>';

  if (colorId === 'yellow') {
    return (
      wrapStart +
      '<polygon points="0,-11 3.2,-3.6 11,-3.2 5,1.8 6.8,9.6 0,5.4 -6.8,9.6 -5,1.8 -11,-3.2 -3.2,-3.6" ' +
      'fill="' + ink + '" stroke="none"/>' +
      '</g>'
    );
  }
  if (colorId === 'green') {
    return (
      wrapStart +
      '<polygon points="0,-10 10,8 -10,8" fill="' + ink + '" stroke="none"/>' +
      '</g>'
    );
  }
  if (colorId === 'orange') {
    return (
      wrapStart +
      '<rect x="-8.5" y="-8.5" width="17" height="17" rx="3" fill="' + ink + '" stroke="none"/>' +
      '</g>'
    );
  }
  if (colorId === 'blue') {
    return (
      wrapStart +
      '<path d="M0 -11 C5 -4, 8 1, 8 4.5 A8 8 0 0 1 -8 4.5 C-8 1, -5 -4, 0 -11 Z" fill="' + ink + '" stroke="none"/>' +
      '</g>'
    );
  }
  if (colorId === 'red') {
    return (
      wrapStart +
      '<path d="M0 9.5 C-9 3.5, -11 -2.5, -6.5 -6.8 C-3.5 -9.5, 0 -6.5, 0 -4 C0 -6.5, 3.5 -9.5, 6.5 -6.8 C11 -2.5, 9 3.5, 0 9.5 Z" ' +
      'fill="' + ink + '" stroke="none"/>' +
      '</g>'
    );
  }
  return (
    wrapStart +
    '<polygon points="0,-10 9,-5 9,5 0,10 -9,5 -9,-5" fill="' + ink + '" stroke="none"/>' +
    '</g>'
  );
}

/**
 * Frozen facade exposing the canonical dual-coding SVG emblem renderer.
 */
export const ZTK_DUAL_CUES = Object.freeze({
  renderEmblem: renderDualCueEmblem
});
