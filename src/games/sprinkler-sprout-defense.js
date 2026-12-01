/**
 * @file src/games/sprinkler-sprout-defense.js
 * @description Kinematic Action & Physics Module (K-02): Sprinkler Sprout Defense.
 *              Non-violent agricultural Space Invaders adaptation teaching 2D horizontal
 *              coordinate alignment (Stage 1) and selective color/attribute filtering (Stage 2).
 *              100% pure ASCII with Unicode escapes and zero template literals.
 */

import { ZTK_PALETTE, ZTK_CORE_COLORS, ZTK_DUAL_CUES } from '../palette.js';

const PENTATONIC_SCALE = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.00, // G4
  440.00, // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.00, // A5
  1046.50 // C6
];

const NUMBER_WORDS = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve'
];

/**
 * Maps a ZTK_CORE_COLORS entry ID into a Stage 1/2 sprinkler target descriptor.
 * @param {string} id - Canonical color identifier ('blue', 'yellow', 'orange', 'purple').
 * @returns {{id: string, label: string, shapeLabel: string, hex: string, tint: string, textOnFill: string}}
 */
function toStageColor(id) {
  const base = ZTK_CORE_COLORS.find((c) => c.id === id);
  return {
    id: base.id,
    label: base.name.toUpperCase(),
    shapeLabel: base.emblemId.toUpperCase(),
    hex: base.hex,
    tint: base.tint,
    textOnFill: base.textOnFill
  };
}

/**
 * Shuffles a single sky target row in place using Fisher-Yates so cloud/bee order varies per wave.
 * @param {Array<Object>} arr - Row specification objects to reorder in place.
 */
function shuffleRow(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
  }
}

const STAGE1_WATER_COLOR = toStageColor('blue');

const STAGE2_COLORS = ['yellow', 'orange', 'purple'].map(toStageColor);

/**
 * Sprinkler sprout-watering mini-game with ZTK_PALETTE tokens and Stage 2 ZTK_DUAL_CUES emblems.
 */
export default class SprinklerSproutDefenseGame {
  constructor() {
    this.container = null;
    this.audio = null;
    this.speech = null;
    this.cleanups = [];
    this.timers = new Set();
    this.medallionPulseTimerId = null;
    this.medallionPulseRafId = null;
    this.scorePopTimerId = null;
    this.rafId = null;

    this.stageEl = null;
    this.svgEl = null;
    this.repeatBtnEl = null;
    this.levelBtnEl = null;
    this.promptLabelEl = null;
    this.scorePillEl = null;
    this.medallionEl = null;
    this.rainbowEl = null;
    this.dropletsLayerEl = null;
    this.targetsLayerEl = null;
    this.particlesLayerEl = null;
    this.cartGroupEl = null;
    this._hudTargetKey = null;
    this._renderedCartKey = null;
    this._dropletTemplate = null;
    this._lastCartTransform = '';
    this._boundLoop = this._loop.bind(this);

    // Virtual 1000 x 560 landscape coordinate system
    this.worldWidth = 1000;
    this.worldHeight = 560;

    this.level = 1;
    this.wateredCount = 0;
    this.targetGoal = 8;
    this.waveNumber = 1;
    this.waveCelebrating = false;

    // Stage 2 Selective Color Filter Rule
    this.targetColorObj = STAGE2_COLORS[0];

    // Bottom Water Sprinkler Cart State
    this.cartWidth = 136;
    this.cartHeight = 64;
    this.cartX = 500 - 68;
    this.cartY = 456;
    this.nozzlePulse = 0;

    // Auto-Firing Water Droplets State
    this.isSpraying = false;
    this.sprayTimerMs = 0;
    this.sprayIntervalMs = 350;
    this.droplets = [];

    // Drifting Sky Targets (Clouds / Sprouts / Bees) with independent row directions
    this.targets = [];
    this.rowDirs = [1, -1];
    this.rowSpeeds = [54, 68];

    // Keyboard state
    this.keysHeld = { left: false, right: false, spray: false };
    this.lastFrameTime = 0;
  }

  /**
   * Mounts the Sprinkler Sprout Defense stage into containerEl and starts the animation loop.
   * @param {HTMLElement} containerEl - Shell-provided stage mount element.
   * @param {Object} audioApi - Shell-injected AudioSynth instance.
   * @param {Object} speechApi - Shell-injected VoicePrompt instance.
   */
  mount(containerEl, audioApi, speechApi) {
    this.container = containerEl;
    this.audio = audioApi;
    this.speech = speechApi;

    this.level = 1;
    this.waveNumber = 1;

    this.renderStage();
    this._startWave(true);
    this._bindInputs();

    this.lastFrameTime = performance.now();
    this._loop(this.lastFrameTime);
  }

  _schedule(fn, delayMs) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, delayMs);
    this.timers.add(id);
    return id;
  }

  /**
   * Cancels any pending double-rAF medallion pulse restart and its cleanup timer.
   */
  _cancelMedallionPulse() {
    if (this.medallionPulseRafId !== null) {
      cancelAnimationFrame(this.medallionPulseRafId);
      this.medallionPulseRafId = null;
    }
    if (this.medallionPulseTimerId !== null) {
      clearTimeout(this.medallionPulseTimerId);
      this.timers.delete(this.medallionPulseTimerId);
      this.medallionPulseTimerId = null;
    }
  }

  _clearTimers() {
    this._cancelMedallionPulse();
    this.timers.forEach((id) => clearTimeout(id));
    this.timers.clear();
    this.scorePopTimerId = null;
  }

  _getStagePromptText() {
    if (this.level === 1) {
      return 'Slide the sprinkler cart to water all the thirsty clouds!';
    }
    return 'Water the ' + this.targetColorObj.label + ' ' + this.targetColorObj.shapeLabel + ' clouds!';
  }

  _getLevelButtonLabel() {
    return this.level === 1
      ? '\u2605 Stage 1: Water All Clouds'
      : '\u2605\u2605 Stage 2: Color Match';
  }

  _getActiveSprinklerPalette() {
    return this.level === 1 ? STAGE1_WATER_COLOR : this.targetColorObj;
  }

  _clearEntities() {
    this.droplets.forEach((d) => {
      if (d.el && d.el.parentNode) d.el.parentNode.removeChild(d.el);
    });
    this.droplets = [];

    this.targets.forEach((t) => {
      if (t.el && t.el.parentNode) t.el.parentNode.removeChild(t.el);
    });
    this.targets = [];

    if (this.particlesLayerEl) {
      this.particlesLayerEl.textContent = '';
    }
  }

  /**
   * Builds the SVG droplet template for the active stage, adding an inner dual-coded emblem in Stage 2
   * so upward spray streams above the child's hand reinforce the active target without hue alone.
   * @param {Object} palette - Active sprinkler target palette descriptor.
   * @returns {SVGGElement} Cloned per fired droplet.
   */
  _buildDropletTemplate(palette) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    if (this.level === 1) {
      g.innerHTML =
        '<path d="M0 16 C-10 2, -12 -10, 0 -16 C12 -10, 10 2, 0 16 Z" fill="' +
        palette.hex +
        '" stroke="#0f172a" stroke-width="3"/>' +
        '<circle cx="-3" cy="-6" r="3.5" fill="' +
        palette.tint +
        '"/>';
    } else {
      g.innerHTML =
        '<path d="M0 20 C-14 4, -16 -12, 0 -20 C16 -12, 14 4, 0 20 Z" fill="' +
        palette.hex +
        '" stroke="#0f172a" stroke-width="3.5"/>' +
        '<g transform="translate(0, -2)">' +
        ZTK_DUAL_CUES.renderEmblem(palette.id, palette.textOnFill, 0.8) +
        '</g>';
    }
    return g;
  }

  _startWave(announce) {
    this._clearEntities();
    this.wateredCount = 0;
    this.waveCelebrating = false;

    this.rowDirs = [1, -1];
    this.rowSpeeds = this.level === 1 ? [52, 64] : [60, 78];

    if (!this.targetsLayerEl) return;

    let allRows;
    let rowStartXs;
    let spacingY;

    if (this.level === 1) {
      this.targetGoal = 8;
      rowStartXs = [155, 225];
      spacingY = 98;
      const stage1Spec = { type: 'thirsty-cloud', colorObj: null, isTarget: true };
      allRows = [
        [stage1Spec, stage1Spec, stage1Spec, stage1Spec],
        [stage1Spec, stage1Spec, stage1Spec, stage1Spec]
      ];
    } else {
      this.targetColorObj = STAGE2_COLORS[(this.waveNumber - 1) % STAGE2_COLORS.length];
      const otherColors = STAGE2_COLORS.filter((c) => c.id !== this.targetColorObj.id);
      this.targetGoal = 4;
      rowStartXs = [150, 220];
      spacingY = 104;

      const topRowSpecs = [
        { type: 'cloud', colorObj: this.targetColorObj, isTarget: true },
        { type: 'cloud', colorObj: this.targetColorObj, isTarget: true },
        { type: 'cloud', colorObj: otherColors[0], isTarget: false },
        { type: 'bee', colorObj: null, isTarget: false }
      ];
      const bottomRowSpecs = [
        { type: 'cloud', colorObj: this.targetColorObj, isTarget: true },
        { type: 'cloud', colorObj: this.targetColorObj, isTarget: true },
        { type: 'cloud', colorObj: otherColors[1], isTarget: false },
        { type: 'bee', colorObj: null, isTarget: false }
      ];
      shuffleRow(topRowSpecs);
      shuffleRow(bottomRowSpecs);
      allRows = [topRowSpecs, bottomRowSpecs];
    }

    const spacingX = 185;
    const startY = 148;
    let idCounter = 0;

    for (let r = 0; r < allRows.length; r++) {
      const rowStartX = rowStartXs[r];
      const rowSpecs = allRows[r];
      for (let c = 0; c < rowSpecs.length; c++) {
        const spec = rowSpecs[c];
        const tx = rowStartX + c * spacingX;
        const ty = startY + r * spacingY;

        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        if (spec.type === 'thirsty-cloud') {
          g.innerHTML = this._buildThirstyCloudSvg();
        } else if (spec.type === 'bee') {
          g.innerHTML = this._buildSleepyBeeSvg();
        } else {
          g.innerHTML = this._buildColoredBudCloudSvg(spec.colorObj);
        }
        g.setAttribute('transform', 'translate(' + tx + ', ' + ty + ')');
        this.targetsLayerEl.appendChild(g);

        this.targets.push({
          id: idCounter++,
          row: r,
          type: spec.type === 'thirsty-cloud' ? 'cloud' : spec.type,
          colorObj: spec.colorObj,
          isTarget: spec.isTarget,
          watered: false,
          x: tx,
          y: ty,
          radius: 44,
          wobbleMs: 0,
          el: g
        });
      }
    }

    const palette = this._getActiveSprinklerPalette();
    const cartKey = this.level + ':' + palette.id;
    if (cartKey !== this._renderedCartKey) {
      this._renderedCartKey = cartKey;
      if (this.cartGroupEl) {
        this.cartGroupEl.innerHTML = this._buildSprinklerCartSvg(this.cartWidth, this.cartHeight);
      }
      this._dropletTemplate = this._buildDropletTemplate(palette);
    }

    this._updateHud();
    if (this.level === 2) {
      this._triggerMedallionPulse();
    }

    if (announce) {
      const promptMsg = this._getStagePromptText();
      this._schedule(() => this.speech.speak(promptMsg), 180);
    }
  }

  _buildThirstyCloudSvg() {
    return (
      '<path d="M0 -24 Q-12 -42 -2 -44 Q4 -34 0 -24" fill="#22c55e" stroke="#0f172a" stroke-width="3"/>' +
      '<path d="M0 -24 Q12 -42 2 -44 Q-4 -34 0 -24" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="-22" cy="4" r="20" fill="#cbd5e1" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="22" cy="4" r="20" fill="#cbd5e1" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="0" cy="-8" r="24" fill="#e2e8f0" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="-24" y="4" width="48" height="20" rx="8" fill="#e2e8f0"/>' +
      '<line x1="-22" y1="24" x2="22" y2="24" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="-9" cy="0" r="3.5" fill="#0f172a"/>' +
      '<circle cx="9" cy="0" r="3.5" fill="#0f172a"/>' +
      '<path d="M-6 9 Q0 14 6 9" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>'
    );
  }

  _buildColoredBudCloudSvg(colorObj) {
    let crownSvg = '';
    let bellySvg = '';

    if (colorObj.id === 'yellow') {
      crownSvg =
        '<polygon points="0,-52 4.4,-41.1 16.2,-40.3 7.1,-32.7 10.0,-21.2 0,-27.5 -10.0,-21.2 -7.1,-32.7 -16.2,-40.3 -4.4,-41.1" fill="' +
        colorObj.hex +
        '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<circle cx="0" cy="-35" r="3.5" fill="#0f172a"/>';
      bellySvg =
        '<polygon points="0,-14.2 5.3,-1.9 18.2,-1.3 8.3,7 11.2,19.8 0,12.9 -11.2,19.8 -8.3,7 -18.2,-1.3 -5.3,-1.9" fill="' +
        colorObj.hex +
        '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>';
    } else if (colorObj.id === 'orange') {
      crownSvg =
        '<rect x="-15" y="-48" width="30" height="28" rx="6" fill="' +
        colorObj.hex +
        '" stroke="#0f172a" stroke-width="3.5"/>' +
        '<path d="M-5 -47 Q-9 -34 -5 -21 M5 -47 Q9 -34 5 -21" fill="none" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>';
      bellySvg =
        '<rect x="-15" y="-11" width="30" height="30" rx="5.5" fill="' +
        colorObj.hex +
        '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>';
    } else {
      crownSvg =
        '<polygon points="0,-50 13.9,-42 13.9,-26 0,-18 -13.9,-26 -13.9,-42" fill="' +
        colorObj.hex +
        '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<polygon points="0,-43 7.8,-38.5 7.8,-29.5 0,-25 -7.8,-29.5 -7.8,-38.5" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.55"/>';
      bellySvg =
        '<polygon points="0,-12.5 14.9,-4.3 14.9,12.3 0,20.5 -14.9,12.3 -14.9,-4.3" fill="' +
        colorObj.hex +
        '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>';
    }

    return (
      '<circle cx="-22" cy="4" r="20" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="22" cy="4" r="20" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="0" cy="-8" r="23" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="-22" cy="4" r="18" fill="#ffffff"/>' +
      '<circle cx="22" cy="4" r="18" fill="#ffffff"/>' +
      '<circle cx="0" cy="-8" r="21" fill="#ffffff"/>' +
      '<rect x="-22" y="-6" width="44" height="28" rx="10" fill="#ffffff"/>' +
      '<line x1="-22" y1="24" x2="22" y2="24" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>' +
      crownSvg +
      bellySvg
    );
  }

  _buildTargetMedallionSvg(colorObj) {
    return (
      '<svg viewBox="-46 -54 92 84" width="100%" height="100%" aria-hidden="true">' +
      this._buildColoredBudCloudSvg(colorObj) +
      '</svg>'
    );
  }

  /**
   * Triggers the 1.1s mute-first attention pulse on the Stage 2 target medallion using double-rAF
   * so consecutive taps or wave transitions restart the CSS keyframe animation without forced reflow.
   */
  _triggerMedallionPulse() {
    if (!this.medallionEl || this.level !== 2) return;
    const medallionEl = this.medallionEl;

    this._cancelMedallionPulse();
    medallionEl.classList.remove('is-pulsing');

    this.medallionPulseRafId = requestAnimationFrame(() => {
      this.medallionPulseRafId = requestAnimationFrame(() => {
        this.medallionPulseRafId = null;
        if (!this.medallionEl || this.level !== 2) return;
        medallionEl.classList.add('is-pulsing');
        this.medallionPulseTimerId = this._schedule(() => {
          this.medallionPulseTimerId = null;
          medallionEl.classList.remove('is-pulsing');
        }, 1150);
      });
    });
  }

  _buildBloomedSunflowerSvg(petalColorHex) {
    const pColor = petalColorHex || ZTK_PALETTE.SUN_YELLOW;
    return (
      '<path d="M-34 8 A34 34 0 0 1 34 8" fill="none" stroke="' + ZTK_PALETTE.BARN_RED + '" stroke-width="5"/>' +
      '<path d="M-29 8 A29 29 0 0 1 29 8" fill="none" stroke="' + ZTK_PALETTE.SUN_YELLOW + '" stroke-width="5"/>' +
      '<path d="M-24 8 A24 24 0 0 1 24 8" fill="none" stroke="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke-width="5"/>' +
      '<circle cx="-20" cy="10" r="16" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="20" cy="10" r="16" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="0" cy="4" r="18" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<line x1="0" y1="-6" x2="0" y2="-28" stroke="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke-width="6" stroke-linecap="round"/>' +
      '<circle cx="-14" cy="-32" r="10" fill="' +
      pColor +
      '" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="14" cy="-32" r="10" fill="' +
      pColor +
      '" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="0" cy="-46" r="10" fill="' +
      pColor +
      '" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="0" cy="-18" r="10" fill="' +
      pColor +
      '" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="0" cy="-32" r="11" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="0" cy="-32" r="5" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>'
    );
  }

  _buildSleepyBeeSvg() {
    return (
      '<ellipse cx="-10" cy="-18" rx="12" ry="8" transform="rotate(-20 -10 -18)" fill="#e0f2fe" stroke="#0f172a" stroke-width="3"/>' +
      '<ellipse cx="10" cy="-18" rx="12" ry="8" transform="rotate(20 10 -18)" fill="#e0f1fe" stroke="#0f172a" stroke-width="3"/>' +
      '<ellipse cx="0" cy="0" rx="26" ry="18" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="4"/>' +
      '<path d="M-8 -16 V16 M6 -16 V16" stroke="#0f172a" stroke-width="6"/>' +
      '<circle cx="15" cy="-3" r="3.5" fill="#0f172a"/>' +
      '<path d="M12 6 Q16 10 20 6" fill="none" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>'
    );
  }

  _buildSprinklerCartSvg(w, h) {
    const cx = Math.round(w / 2);
    const palette = this._getActiveSprinklerPalette();
    const tankDetailSvg =
      this.level === 1
        ? '<rect x="14" y="10" width="' +
          (w - 28) +
          '" height="14" rx="7" fill="' +
          palette.tint +
          '"/>' +
          '<g transform="translate(' +
          cx +
          ', 26)">' +
          ZTK_DUAL_CUES.renderEmblem(palette.id, palette.textOnFill, 0.95) +
          '</g>'
        : '<g transform="translate(' +
          cx +
          ', ' +
          Math.round((h - 14) / 2) +
          ')">' +
          ZTK_DUAL_CUES.renderEmblem(palette.id, palette.textOnFill, 1.45) +
          '</g>';
    return (
      '<rect x="' +
      (cx - 12) +
      '" y="-16" width="24" height="20" rx="5" fill="' +
      palette.hex +
      '" stroke="#0f172a" stroke-width="4"/>' +
      '<polygon points="' +
      (cx - 18) +
      ',-16 ' +
      (cx + 18) +
      ',-16 ' +
      (cx + 12) +
      ',-4 ' +
      (cx - 12) +
      ',-4" fill="' +
      palette.tint +
      '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<rect x="0" y="0" width="' +
      w +
      '" height="' +
      (h - 14) +
      '" rx="18" fill="' +
      palette.hex +
      '" stroke="#0f172a" stroke-width="4.5"/>' +
      tankDetailSvg +
      '<rect x="8" y="' +
      (h - 18) +
      '" width="' +
      (w - 16) +
      '" height="12" rx="5" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="28" cy="' +
      (h - 2) +
      '" r="14" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="28" cy="' +
      (h - 2) +
      '" r="6" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>' +
      '<circle cx="' +
      (w - 28) +
      '" cy="' +
      (h - 2) +
      '" r="14" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="' +
      (w - 28) +
      '" cy="' +
      (h - 2) +
      '" r="6" fill="' + ZTK_PALETTE.SUN_YELLOW + '"/>'
    );
  }

  renderStage() {
    const levelBtnLabel = this._getLevelButtonLabel();
    const initialCartTransform =
      'translate(' + Math.round(this.cartX) + ', ' + Math.round(this.cartY) + ')';

    this.container.innerHTML =
      '<style>' +
      '.ssd-root {' +
      '  width: 100%; height: 100%; position: relative; overflow: hidden;' +
      '  touch-action: none; user-select: none; background: #22c55e;' +
      '}' +
      '.ssd-top-bar {' +
      '  position: relative; z-index: 40; display: flex; align-items: center;' +
      '  justify-content: center; gap: 14px; padding: 10px 110px 0 110px; flex-wrap: wrap;' +
      '}' +
      '.ssd-btn {' +
      '  min-height: 70px; padding: 6px 20px; border-radius: 999px;' +
      '  background: #ffffff; border: 4px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.05rem; font-weight: 800; color: #0f172a;' +
      '  display: flex; align-items: center; gap: 10px; cursor: pointer;' +
      '}' +
      '.ssd-btn:active { transform: translateY(3px); box-shadow: 0 2px 0 #0f172a; }' +
      '.ssd-level-btn { background: #fef08a; }' +
      '.ssd-swatch {' +
      '  display: inline-block; width: 20px; height: 20px; border-radius: 50%;' +
      '  border: 2.5px solid #0f172a; vertical-align: middle;' +
      '}' +
      '.ssd-score-pill {' +
      '  min-height: 70px; padding: 6px 22px; border-radius: 999px;' +
      '  background: #dcfce7; border: 4px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.4rem; font-weight: 900; color: #166534;' +
      '  display: flex; align-items: center; gap: 8px; transition: transform 0.15s ease;' +
      '}' +
      '.ssd-score-pill.pop { transform: scale(1.18); background: #fef08a; color: #92400e; }' +
      /* Omit -btn suffix on .ssd-target-medallion so index.html [class$="-btn"] pill padding never distorts the circle */
      '.ssd-target-medallion {' +
      '  display: none; width: 76px; height: 76px; padding: 4px; border-radius: 50%;' +
      '  background: #f0f9ff; border: 4px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  align-items: center; justify-content: center; flex-shrink: 0; cursor: pointer;' +
      '  position: relative;' +
      '}' +
      '.ssd-target-medallion.is-visible { display: inline-flex; }' +
      '.ssd-target-medallion:active { transform: translateY(3px); box-shadow: 0 2px 0 #0f172a; }' +
      '.ssd-target-medallion.is-pulsing { animation: ssd-medallion-pulse 1.1s cubic-bezier(0.22, 1, 0.36, 1); }' +
      '@keyframes ssd-medallion-pulse {' +
      '  0% { transform: scale(1); box-shadow: 0 5px 0 #0f172a, 0 0 0 0 rgba(15, 23, 42, 0.55); }' +
      '  30% { transform: scale(1.28); box-shadow: 0 6px 0 #0f172a, 0 0 0 18px rgba(15, 23, 42, 0); }' +
      '  58% { transform: scale(0.96); box-shadow: 0 4px 0 #0f172a, 0 0 0 0 rgba(15, 23, 42, 0.35); }' +
      '  80% { transform: scale(1.12); box-shadow: 0 5px 0 #0f172a, 0 0 0 10px rgba(15, 23, 42, 0); }' +
      '  100% { transform: scale(1); box-shadow: 0 5px 0 #0f172a, 0 0 0 0 rgba(15, 23, 42, 0); }' +
      '}' +
      /* Override index.html compact-landscape HUD rules so all 4 items stay inside 68px Parent Gate margins */
      '@media (max-height: 520px) {' +
      '  #ssd-stage .ssd-top-bar { gap: 6px !important; }' +
      '  #ssd-stage .ssd-top-bar .ssd-btn,' +
      '  #ssd-stage .ssd-top-bar .ssd-score-pill {' +
      '    padding: 4px 10px !important;' +
      '    font-size: clamp(0.7rem, 1.65vw, 0.84rem) !important;' +
      '  }' +
      '  .ssd-target-medallion {' +
      '    width: 44px; height: 44px; border-width: 3px; box-shadow: 0 3px 0 #0f172a; padding: 2px;' +
      '  }' +
      '  .ssd-swatch { width: 20px !important; height: 20px !important; }' +
      '  .ssd-swatch svg { width: 14px; height: 14px; }' +
      '}' +
      '.ssd-world-svg {' +
      '  position: absolute; inset: 0; width: 100%; height: 100%; z-index: 10;' +
      '}' +
      '</style>' +
      '<div class="ssd-root" id="ssd-stage">' +
      '  <div class="ssd-top-bar">' +
      '    <button type="button" class="ssd-btn" id="ssd-repeat-btn">' +
      '      <span style="font-size:1.4rem;">\u266B</span>' +
      '      <span id="ssd-prompt-label">Slide to Water the Clouds!</span>' +
      '    </button>' +
      '    <button type="button" class="ssd-btn ssd-level-btn" id="ssd-level-btn">' +
      levelBtnLabel +
      '    </button>' +
      '    <div class="ssd-score-pill" id="ssd-score-pill">Bloomed: 0 / 8</div>' +
      '    <button type="button" class="ssd-target-medallion" id="ssd-target-medallion" aria-label="Active target cloud"></button>' +
      '  </div>' +
      '  <svg class="ssd-world-svg" id="ssd-svg" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet">' +
      '    <defs>' +
      '      <linearGradient id="ssd-sky" x1="0" y1="0" x2="0" y2="1">' +
      '        <stop offset="0%" stop-color="#bae6fd" />' +
      '        <stop offset="100%" stop-color="#f0f9ff" />' +
      '      </linearGradient>' +
      '    </defs>' +
      /* Wide bleed sky & pasture (-500..1500) prevent side bars while keeping clouds & wheels 1:1 round */
      '    <rect x="-500" y="-300" width="2000" height="795" fill="url(#ssd-sky)" />' +
      '    <g id="ssd-wave-rainbow" opacity="0" style="transition: opacity 0.45s ease;">' +
      '      <path d="M140 495 A360 320 0 0 1 860 495" fill="none" stroke="' + ZTK_PALETTE.BARN_RED + '" stroke-width="18" opacity="0.45"/>' +
      '      <path d="M158 495 A342 302 0 0 1 842 495" fill="none" stroke="' + ZTK_PALETTE.SUN_YELLOW + '" stroke-width="18" opacity="0.45"/>' +
      '      <path d="M176 495 A324 284 0 0 1 824 495" fill="none" stroke="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke-width="18" opacity="0.45"/>' +
      '      <path d="M194 495 A306 266 0 0 1 806 495" fill="none" stroke="' + ZTK_PALETTE.SKY_BLUE + '" stroke-width="18" opacity="0.45"/>' +
      '    </g>' +
      '    <rect x="-500" y="495" width="2000" height="350" fill="#22c55e" stroke="#0f172a" stroke-width="5"/>' +
      '    <line x1="-460" y1="518" x2="1460" y2="518" stroke="' + ZTK_PALETTE.GREEN_UI + '" stroke-width="6" stroke-linecap="round"/>' +
      '    <g id="ssd-droplets-layer"></g>' +
      '    <g id="ssd-targets-layer"></g>' +
      '    <g id="ssd-particles-layer"></g>' +
      '    <g id="ssd-cart-group" transform="' +
      initialCartTransform +
      '" style="cursor: grab;"></g>' +
      '  </svg>' +
      '</div>';

    this.stageEl = this.container.querySelector('#ssd-stage');
    this.svgEl = this.container.querySelector('#ssd-svg');
    this.repeatBtnEl = this.container.querySelector('#ssd-repeat-btn');
    this.levelBtnEl = this.container.querySelector('#ssd-level-btn');
    this.promptLabelEl = this.container.querySelector('#ssd-prompt-label');
    this.scorePillEl = this.container.querySelector('#ssd-score-pill');
    this.medallionEl = this.container.querySelector('#ssd-target-medallion');
    this.rainbowEl = this.container.querySelector('#ssd-wave-rainbow');
    this.dropletsLayerEl = this.container.querySelector('#ssd-droplets-layer');
    this.targetsLayerEl = this.container.querySelector('#ssd-targets-layer');
    this.particlesLayerEl = this.container.querySelector('#ssd-particles-layer');
    this.cartGroupEl = this.container.querySelector('#ssd-cart-group');
    this._hudTargetKey = null;
    this._renderedCartKey = null;
    this._lastCartTransform = initialCartTransform;
  }

  _updateHud(popAnim) {
    const hudKey = this.level === 1 ? '1' : '2:' + this.targetColorObj.id;
    if (hudKey !== this._hudTargetKey) {
      this._hudTargetKey = hudKey;

      if (this.promptLabelEl) {
        if (this.level === 1) {
          this.promptLabelEl.textContent = 'Water All the Clouds!';
        } else {
          this.promptLabelEl.innerHTML =
            'Water <span class="ssd-swatch" style="background:' +
            this.targetColorObj.hex +
            '; display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px;">' +
            '<svg viewBox="-12 -12 24 24" width="18" height="18">' +
            ZTK_DUAL_CUES.renderEmblem(this.targetColorObj.id, this.targetColorObj.textOnFill, 0.85) +
            '</svg></span> ' +
            this.targetColorObj.label +
            ' ' +
            this.targetColorObj.shapeLabel +
            ' Clouds!';
        }
      }

      if (this.medallionEl) {
        if (this.level === 2) {
          this.medallionEl.classList.add('is-visible');
          this.medallionEl.setAttribute(
            'aria-label',
            'Active target: ' +
              this.targetColorObj.label +
              ' ' +
              this.targetColorObj.shapeLabel +
              ' clouds'
          );
          this.medallionEl.innerHTML = this._buildTargetMedallionSvg(this.targetColorObj);
        } else {
          this.medallionEl.classList.remove('is-visible');
          this.medallionEl.classList.remove('is-pulsing');
          this.medallionEl.innerHTML = '';
        }
      }
    }

    if (this.scorePillEl) {
      this.scorePillEl.textContent =
        'Bloomed: ' + this.wateredCount + ' / ' + this.targetGoal;
      if (this.scorePopTimerId !== null) {
        clearTimeout(this.scorePopTimerId);
        this.timers.delete(this.scorePopTimerId);
        this.scorePopTimerId = null;
      }
      this.scorePillEl.classList.remove('pop');
      if (popAnim) {
        this.scorePillEl.classList.add('pop');
        this.scorePopTimerId = this._schedule(() => {
          this.scorePopTimerId = null;
          if (this.scorePillEl) this.scorePillEl.classList.remove('pop');
        }, 220);
      }
    }
  }

  /**
   * Maps screen clientX directly into the 1000-unit SVG coordinate space via getScreenCTM()
   * so pointer tracking stays 1:1 locked under the child's finger on ultra-wide 20:9 phones.
   */
  _clientXToWorldX(svgEl, clientX) {
    if (!svgEl) return 500;
    try {
      const ctm = svgEl.getScreenCTM();
      if (ctm && ctm.a !== 0) {
        return (clientX - ctm.e) / ctm.a;
      }
    } catch (_) {}
    const rect = svgEl.getBoundingClientRect();
    return rect.width > 0 ? ((clientX - rect.left) / rect.width) * this.worldWidth : 500;
  }

  _replayPrompt(withMedallionPulse) {
    this.audio.playNote(523.25, 0.12);
    this.speech.speak(this._getStagePromptText());
    if (withMedallionPulse) {
      this._triggerMedallionPulse();
    }
  }

  _bindInputs() {
    let activePointerId = null;
    let topDeadzone = window.innerHeight <= 520 ? 54 : 96;

    const onResize = () => {
      topDeadzone = window.innerHeight <= 520 ? 54 : 96;
    };
    window.addEventListener('resize', onResize);
    this.cleanups.push(() => {
      window.removeEventListener('resize', onResize);
    });

    if (this.repeatBtnEl) {
      this.repeatBtnEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this._replayPrompt(false);
      });
    }

    if (this.medallionEl) {
      this.medallionEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this._replayPrompt(true);
      });
    }

    if (this.levelBtnEl) {
      this.levelBtnEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this._clearTimers();
        if (this.speech) this.speech.cancel();
        if (this.rainbowEl) this.rainbowEl.setAttribute('opacity', '0');
        activePointerId = null;
        this.isSpraying = false;
        this.keysHeld.left = false;
        this.keysHeld.right = false;
        this.keysHeld.spray = false;
        this.nozzlePulse = 0;
        this.level = this.level === 1 ? 2 : 1;
        this.waveNumber = 1;
        this.levelBtnEl.textContent = this._getLevelButtonLabel();
        this.audio.playSuccessChord();
        this._startWave(true);
      });
    }

    const moveCartToClientX = (clientX) => {
      const worldX = this._clientXToWorldX(this.svgEl, clientX);
      const minX = 40;
      const maxX = this.worldWidth - 40 - this.cartWidth;
      this.cartX = Math.max(minX, Math.min(maxX, worldX - this.cartWidth / 2));
    };

    const onPointerDown = (e) => {
      if (e.clientY < topDeadzone) return;
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      moveCartToClientX(e.clientX);
      this.isSpraying = true;
      this._fireWaterDroplet();
      this.sprayTimerMs = this.sprayIntervalMs;
    };

    const onPointerMove = (e) => {
      if (e.pointerId === activePointerId) {
        moveCartToClientX(e.clientX);
      } else if (e.pointerType === 'mouse' && e.clientY >= topDeadzone) {
        moveCartToClientX(e.clientX);
        if (e.buttons === 1) {
          this.isSpraying = true;
        }
      }
    };

    const onPointerUp = (e) => {
      if (e.pointerId === activePointerId) {
        activePointerId = null;
        this.isSpraying = false;
      }
    };

    if (this.stageEl) {
      const stageEl = this.stageEl;
      stageEl.addEventListener('pointerdown', onPointerDown);
      stageEl.addEventListener('pointermove', onPointerMove);
      stageEl.addEventListener('pointerup', onPointerUp);
      stageEl.addEventListener('pointercancel', onPointerUp);

      this.cleanups.push(() => {
        stageEl.removeEventListener('pointerdown', onPointerDown);
        stageEl.removeEventListener('pointermove', onPointerMove);
        stageEl.removeEventListener('pointerup', onPointerUp);
        stageEl.removeEventListener('pointercancel', onPointerUp);
      });
    }

    const onKeyDown = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keysHeld.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keysHeld.right = true;
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (!this.keysHeld.spray) {
          this._fireWaterDroplet();
          this.sprayTimerMs = this.sprayIntervalMs;
        }
        this.keysHeld.spray = true;
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keysHeld.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keysHeld.right = false;
      if (e.code === 'Space' || e.code === 'ArrowUp') this.keysHeld.spray = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    this.cleanups.push(() => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    });
  }

  _fireWaterDroplet() {
    if (this.waveCelebrating || !this.dropletsLayerEl || !this._dropletTemplate) return;

    const nozzleX = this.cartX + this.cartWidth / 2;
    const nozzleY = this.cartY - 18;
    const dropletRadius = this.level === 2 ? 16 : 14;

    const g = this._dropletTemplate.cloneNode(true);
    g.setAttribute('transform', 'translate(' + Math.round(nozzleX) + ', ' + Math.round(nozzleY) + ')');
    this.dropletsLayerEl.appendChild(g);

    this.droplets.push({
      x: nozzleX,
      y: nozzleY,
      vy: -470,
      radius: dropletRadius,
      el: g
    });

    this.nozzlePulse = 1.0;
    this.audio.playNote(392.0, 0.07);
  }

  _spawnSplashParticles(cx, cy, colorHex, count) {
    if (!this.particlesLayerEl) return;

    const burstGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    for (let i = 0; i < count; i++) {
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      const angle = (Math.PI * 2 * i) / count;
      const px = cx + Math.cos(angle) * 34;
      const py = cy + Math.sin(angle) * 28;
      circle.setAttribute('cx', String(Math.round(px)));
      circle.setAttribute('cy', String(Math.round(py)));
      circle.setAttribute('r', '7.5');
      circle.setAttribute('fill', colorHex);
      circle.setAttribute('stroke', '#0f172a');
      circle.setAttribute('stroke-width', '2.5');
      burstGroup.appendChild(circle);
    }
    this.particlesLayerEl.appendChild(burstGroup);

    this._schedule(() => {
      if (burstGroup.parentNode) burstGroup.parentNode.removeChild(burstGroup);
    }, 320);
  }

  _handleDropletHitTarget(target) {
    const palette = this._getActiveSprinklerPalette();
    if (target.isTarget) {
      target.watered = true;
      this.wateredCount += 1;

      const petalHex =
        target.colorObj && target.colorObj.hex ? target.colorObj.hex : ZTK_PALETTE.SUN_YELLOW;
      if (target.el) {
        target.el.innerHTML = this._buildBloomedSunflowerSvg(petalHex);
      }

      const noteHz = PENTATONIC_SCALE[this.wateredCount % PENTATONIC_SCALE.length];
      this.audio.playNote(noteHz, 0.22);
      this._spawnSplashParticles(target.x, target.y, palette.hex, 6);

      const word = NUMBER_WORDS[this.wateredCount] || String(this.wateredCount);
      this.speech.speak(word);
      this._updateHud(true);

      if (this.wateredCount >= this.targetGoal) {
        this._completeWave();
      }
    } else {
      target.wobbleMs = 360;
      this.audio.playGentleThud();
      this._spawnSplashParticles(target.x, target.y, '#fef08a', 4);
    }
  }

  _completeWave() {
    this.waveCelebrating = true;
    if (this.rainbowEl) {
      this.rainbowEl.setAttribute('opacity', '1');
    }

    this._schedule(() => {
      this.audio.playSuccessChord();
      this.speech.speak('Hooray! All the matching flowers bloomed!');
    }, 350);

    this._schedule(() => {
      if (this.rainbowEl) {
        this.rainbowEl.setAttribute('opacity', '0');
      }
      this.waveNumber += 1;
      this._startWave(true);
    }, 2600);
  }

  _loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (this.nozzlePulse > 0) {
      this.nozzlePulse = Math.max(0, this.nozzlePulse - dt * 5);
    }

    const keySpeed = 480;
    if (this.keysHeld.left) {
      this.cartX = Math.max(40, this.cartX - keySpeed * dt);
    }
    if (this.keysHeld.right) {
      this.cartX = Math.min(
        this.worldWidth - 40 - this.cartWidth,
        this.cartX + keySpeed * dt
      );
    }

    if (this.isSpraying || this.keysHeld.spray) {
      this.sprayTimerMs -= dt * 1000;
      if (this.sprayTimerMs <= 0) {
        this._fireWaterDroplet();
        this.sprayTimerMs = this.sprayIntervalMs;
      }
    }

    let row0HitWall = false;
    let row1HitWall = false;
    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i];
      const r = t.row || 0;
      t.x += this.rowDirs[r] * this.rowSpeeds[r] * dt;
      if (t.wobbleMs > 0) {
        t.wobbleMs = Math.max(0, t.wobbleMs - dt * 1000);
      }
      if ((t.x < 90 && this.rowDirs[r] < 0) || (t.x > 910 && this.rowDirs[r] > 0)) {
        if (r === 0) {
          row0HitWall = true;
        } else {
          row1HitWall = true;
        }
      }
      if (t.el) {
        const wobbleDeg = t.wobbleMs > 0 ? Math.sin(t.wobbleMs * 0.05) * 14 : 0;
        t.el.setAttribute(
          'transform',
          'translate(' +
            Math.round(t.x) +
            ', ' +
            Math.round(t.y) +
            ') rotate(' +
            wobbleDeg.toFixed(1) +
            ')'
        );
      }
    }

    if (row0HitWall) this.rowDirs[0] *= -1;
    if (row1HitWall) this.rowDirs[1] *= -1;

    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.y += d.vy * dt;

      if (d.el) {
        d.el.setAttribute(
          'transform',
          'translate(' + Math.round(d.x) + ', ' + Math.round(d.y) + ')'
        );
      }

      let consumed = false;
      for (let j = 0; j < this.targets.length; j++) {
        const t = this.targets[j];
        if (t.watered) continue;

        const dx = d.x - t.x;
        const dy = d.y - t.y;
        const rSum = d.radius + t.radius;
        if (dx * dx + dy * dy <= rSum * rSum) {
          this._handleDropletHitTarget(t);
          consumed = true;
          break;
        }
      }

      if (consumed || d.y < 60) {
        if (d.el && d.el.parentNode) {
          d.el.parentNode.removeChild(d.el);
        }
        this.droplets.splice(i, 1);
      }
    }

    if (this.cartGroupEl) {
      const recoilY = Math.round(this.nozzlePulse * 4);
      const nextTransform =
        'translate(' + Math.round(this.cartX) + ', ' + Math.round(this.cartY + recoilY) + ')';
      if (nextTransform !== this._lastCartTransform) {
        this._lastCartTransform = nextTransform;
        this.cartGroupEl.setAttribute('transform', nextTransform);
      }
    }

    this.rafId = requestAnimationFrame(this._boundLoop);
  }

  /**
   * Unmounts the stage, cancels animation frames and timers, and releases DOM references.
   */
  unmount() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    this._clearTimers();
    if (this.speech) this.speech.cancel();
    if (this.container) this.container.innerHTML = '';
    this.stageEl = null;
    this.svgEl = null;
    this.repeatBtnEl = null;
    this.levelBtnEl = null;
    this.promptLabelEl = null;
    this.scorePillEl = null;
    this.medallionEl = null;
    this.rainbowEl = null;
    this.dropletsLayerEl = null;
    this.targetsLayerEl = null;
    this.particlesLayerEl = null;
    this.cartGroupEl = null;
    this._dropletTemplate = null;
  }
}