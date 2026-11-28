/**
 * @file src/games/hay-bale-seriation.js
 * @description Montessori Sensorial Pink Tower and Brown Stair adaptation teaching bottom-up dimensional seriation.
 */

import {
  ZTK_PALETTE,
  ZTK_TINTS,
  ZTK_TEXT_ON_FILL
} from '../palette.js';

const PENTATONIC_SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
const DECK_CX = 275;
const DECK_DATUM_Y = 448;
const STAGING_CX = 730;
const DROP_MIN_X = 75;
const DROP_MAX_X = 475;
const DROP_MIN_Y = 110;
const DROP_MAX_Y = 488;

const STAGE1_DIMS = [
  { rank: 0, w: 268, h: 66, cue: 'Biggest on the bottom!' },
  { rank: 1, w: 208, h: 60, cue: 'Next biggest!' },
  { rank: 2, w: 152, h: 54, cue: 'Smaller!' },
  { rank: 3, w: 102, h: 48, cue: 'Smallest on top!' }
];

const STAGE2_DIMS = [
  { rank: 0, w: 284, h: 62, cue: 'Biggest base!' },
  { rank: 1, w: 228, h: 56, cue: 'Second biggest!' },
  { rank: 2, w: 176, h: 50, cue: 'Middle size!' },
  { rank: 3, w: 128, h: 46, cue: 'Smaller!' },
  { rank: 4, w: 86, h: 42, cue: 'Smallest on top!' }
];

const STAGE1_SLOTS_Y = [160, 268, 376, 484];
const STAGE2_SLOTS_Y = [148, 234, 320, 406, 492];
const THEMES = ['hay', 'bucket'];

/**
 * Returns a shallow Fisher-Yates shuffled copy of an array for unbiased staging layouts.
 * @param {Array<*>} arr Source array to copy and shuffle.
 * @returns {Array<*>} Shuffled copy of the input array.
 */
function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Shuffles staging pieces while rejecting already-sorted ascending or descending orderings.
 * @param {Array<{rank: number}>} items Tier descriptors to randomize.
 * @returns {Array<{rank: number}>} Non-monotonic permutation forcing active visual comparison.
 */
function shuffleNonMonotonic(items) {
  const copy = shuffle(items);
  let asc = true;
  let desc = true;
  for (let i = 1; i < copy.length; i++) {
    if (copy[i].rank <= copy[i - 1].rank) asc = false;
    if (copy[i].rank >= copy[i - 1].rank) desc = false;
  }
  if ((asc || desc) && copy.length >= 3) {
    const tmp = copy[0];
    copy[0] = copy[2];
    copy[2] = tmp;
  }
  return copy;
}

/**
 * Montessori Sensorial Hay Bale Seriation mini-game enforcing uniform round finish and bottom-up control of error.
 */
export default class HayBaleSeriationGame {
  constructor() {
    this.container = null;
    this.audio = null;
    this.speech = null;
    this.cleanups = [];
    this.timers = [];
    this.rafs = [];

    this.stage = 1;
    this.stage1Streak = 0;
    this.completedTowers = 0;
    this.themeIndex = 0;
    this.nextExpectedRank = 0;
    this.roundTransitioning = false;

    this.activePointerId = null;
    this.draggedItem = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;

    this.tiers = [];
    this.items = [];

    this.svgEl = null;
    this.rigGroupEl = null;
    this.guidesLayerEl = null;
    this.stackedLayerEl = null;
    this.stagingLayerEl = null;
    this.dragLayerEl = null;
    this.fxLayerEl = null;
    this.wheelSpokesLeftEl = null;
    this.wheelSpokesRightEl = null;
    this.scorePillEl = null;
    this.levelBtnEl = null;
    this.repeatBtnEl = null;
  }

  /**
   * Mounts the 1000x560 seriation SVG world into the host container and deals Stage 1.
   * @param {HTMLElement} containerEl Stage root element provided by the app shell.
   * @param {object} audioApi Web Audio synthesizer instance.
   * @param {object} speechApi Web Speech wrapper instance.
   */
  mount(containerEl, audioApi, speechApi) {
    this.container = containerEl;
    this.audio = audioApi;
    this.speech = speechApi;

    this.stage = 1;
    this.stage1Streak = 0;
    this.completedTowers = 0;
    this.themeIndex = 0;
    this.nextExpectedRank = 0;
    this.roundTransitioning = false;
    this.activePointerId = null;
    this.draggedItem = null;

    this._renderShell();
    this._bindEvents();
    this._dealRound(true);
  }

  /**
   * Cancels pending timers, animation frames, speech, and DOM listeners on exit.
   */
  unmount() {
    this._clearAsync();
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    if (this.speech) this.speech.cancel();
    if (this.container) this.container.innerHTML = '';
    this.svgEl = null;
    this.rigGroupEl = null;
    this.guidesLayerEl = null;
    this.stackedLayerEl = null;
    this.stagingLayerEl = null;
    this.dragLayerEl = null;
    this.fxLayerEl = null;
    this.wheelSpokesLeftEl = null;
    this.wheelSpokesRightEl = null;
    this.scorePillEl = null;
    this.levelBtnEl = null;
    this.repeatBtnEl = null;
  }

  _clearAsync() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
    this.rafs.forEach((state) => {
      state.cancelled = true;
      if (state.id) cancelAnimationFrame(state.id);
    });
    this.rafs = [];
  }

  _schedule(fn, delayMs) {
    const id = setTimeout(() => {
      const idx = this.timers.indexOf(id);
      if (idx !== -1) this.timers.splice(idx, 1);
      fn();
    }, delayMs);
    this.timers.push(id);
    return id;
  }

  _runTween(durationMs, onStep, onDone) {
    const state = { id: 0, cancelled: false };
    this.rafs.push(state);
    const start = performance.now();
    /**
     * Advances a single animation frame toward normalized completion while respecting unmount cancellation.
     * @param {number} now High-resolution timestamp from requestAnimationFrame.
     */
    const tick = (now) => {
      if (state.cancelled) return;
      const rawT = durationMs > 0 ? (now - start) / durationMs : 1;
      const t = rawT < 0 ? 0 : rawT > 1 ? 1 : rawT;
      onStep(t);
      if (t < 1) {
        state.id = requestAnimationFrame(tick);
      } else {
        const idx = this.rafs.indexOf(state);
        if (idx !== -1) this.rafs.splice(idx, 1);
        if (onDone) onDone();
      }
    };
    state.id = requestAnimationFrame(tick);
  }

  _renderShell() {
    this.container.innerHTML =
      '<style>' +
      '.hbs-root {' +
      '  position: relative; width: 100%; height: 100%; overflow: hidden;' +
      '  background: #bae6fd; user-select: none; -webkit-user-select: none;' +
      '}' +
      '.hbs-top-bar {' +
      '  position: absolute; top: 0; left: 0; right: 0;' +
      '  padding: 12px 108px 0 108px; display: flex;' +
      '  justify-content: space-between; align-items: center;' +
      '  z-index: 20; pointer-events: none; gap: 12px;' +
      '}' +
      '.hbs-btn, .hbs-level-btn {' +
      '  pointer-events: auto; min-height: 54px; min-width: 96px;' +
      '  padding: 10px 20px; border-radius: 999px;' +
      '  border: 3.5px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.08rem; font-weight: 900; cursor: pointer;' +
      '  display: inline-flex; align-items: center; justify-content: center; gap: 8px;' +
      '}' +
      '.hbs-btn {' +
      '  background: ' + ZTK_PALETTE.SUN_YELLOW + ';' +
      '  color: ' + ZTK_TEXT_ON_FILL.SUN_YELLOW + ';' +
      '}' +
      '.hbs-level-btn {' +
      '  background: ' + ZTK_PALETTE.SKY_BLUE + ';' +
      '  color: ' + ZTK_TEXT_ON_FILL.SKY_BLUE + ';' +
      '}' +
      '.hbs-score-pill {' +
      '  pointer-events: auto; min-height: 54px; padding: 10px 22px;' +
      '  border-radius: 999px; background: #ffffff; color: #0f172a;' +
      '  border: 3.5px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.12rem; font-weight: 900; display: inline-flex; align-items: center;' +
      '}' +
      '#hbs-svg { width: 100%; height: 100%; display: block; touch-action: none; }' +
      '.hbs-piece { cursor: grab; touch-action: none; }' +
      '.hbs-piece:active { cursor: grabbing; }' +
      '</style>' +
      '<div class="hbs-root">' +
      '<div class="hbs-top-bar">' +
      '<button type="button" class="hbs-btn" id="hbs-repeat-btn" aria-label="Hear Hint">\u266B Hear Hint</button>' +
      '<button type="button" class="hbs-level-btn" id="hbs-level-btn">\u2605 Stage 1: Guided Stack</button>' +
      '<div class="hbs-score-pill" id="hbs-score-pill">Stack: 0 / 4 \u2022 Towers: 0</div>' +
      '</div>' +
      '<svg id="hbs-svg" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet">' +
      '<rect x="-500" y="-300" width="2000" height="620" fill="#bae6fd"/>' +
      '<rect x="-500" y="210" width="2000" height="120" fill="#e0f2fe"/>' +
      '<path d="M-500 320 Q-80 265 340 315 T1500 310 L1500 430 L-500 430 Z" fill="#86efac"/>' +
      '<rect x="-500" y="340" width="2000" height="520" fill="#22c55e"/>' +
      '<rect x="-500" y="458" width="2000" height="110" fill="#d6c7b2" stroke="#78350f" stroke-width="3.5"/>' +
      '<rect x="520" y="102" width="420" height="436" rx="24" fill="#ffffff" fill-opacity="0.78" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="534" y="116" width="392" height="408" rx="18" fill="none" stroke="#64748b" stroke-width="2.5" stroke-dasharray="10 6"/>' +
      '<line x1="730" y1="124" x2="730" y2="516" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="6 6"/>' +
      '<g id="hbs-rig-group">' +
      '<g id="hbs-guides-layer"></g>' +
      '<g id="hbs-stacked-layer"></g>' +
      '<rect x="446" y="458" width="42" height="10" rx="3" fill="#334155" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="490" cy="463" r="6" fill="#475569" stroke="#0f172a" stroke-width="3"/>' +
      '<rect x="96" y="442" width="358" height="10" rx="4" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="100" y="450" width="350" height="24" rx="6" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="132" y="458" width="28" height="8" rx="2" fill="#ffffff"/>' +
      '<rect x="261" y="458" width="28" height="8" rx="2" fill="#ffffff"/>' +
      '<rect x="390" y="458" width="28" height="8" rx="2" fill="#ffffff"/>' +
      '<circle cx="165" cy="486" r="26" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<g id="hbs-wheel-spokes-left" transform="translate(165, 486)">' +
      '<line x1="-18" y1="0" x2="18" y2="0" stroke="#94a3b8" stroke-width="3.5"/>' +
      '<line x1="0" y1="-18" x2="0" y2="18" stroke="#94a3b8" stroke-width="3.5"/>' +
      '<circle cx="0" cy="0" r="12" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="0" cy="0" r="4.5" fill="#0f172a"/>' +
      '</g>' +
      '<circle cx="385" cy="486" r="26" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
      '<g id="hbs-wheel-spokes-right" transform="translate(385, 486)">' +
      '<line x1="-18" y1="0" x2="18" y2="0" stroke="#94a3b8" stroke-width="3.5"/>' +
      '<line x1="0" y1="-18" x2="0" y2="18" stroke="#94a3b8" stroke-width="3.5"/>' +
      '<circle cx="0" cy="0" r="12" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="0" cy="0" r="4.5" fill="#0f172a"/>' +
      '</g>' +
      '</g>' +
      '<g id="hbs-staging-layer"></g>' +
      '<g id="hbs-drag-layer"></g>' +
      '<g id="hbs-fx-layer"></g>' +
      '</svg>' +
      '</div>';

    this.svgEl = this.container.querySelector('#hbs-svg');
    this.rigGroupEl = this.container.querySelector('#hbs-rig-group');
    this.guidesLayerEl = this.container.querySelector('#hbs-guides-layer');
    this.stackedLayerEl = this.container.querySelector('#hbs-stacked-layer');
    this.stagingLayerEl = this.container.querySelector('#hbs-staging-layer');
    this.dragLayerEl = this.container.querySelector('#hbs-drag-layer');
    this.fxLayerEl = this.container.querySelector('#hbs-fx-layer');
    this.wheelSpokesLeftEl = this.container.querySelector('#hbs-wheel-spokes-left');
    this.wheelSpokesRightEl = this.container.querySelector('#hbs-wheel-spokes-right');
    this.scorePillEl = this.container.querySelector('#hbs-score-pill');
    this.levelBtnEl = this.container.querySelector('#hbs-level-btn');
    this.repeatBtnEl = this.container.querySelector('#hbs-repeat-btn');
  }

  _bindEvents() {
    /**
     * Replays the spoken instruction for the active stage when the Hear Hint button is tapped.
     * @param {Event} e Click event from the repeat button.
     */
    const onRepeat = (e) => {
      e.preventDefault();
      this.audio.playNote(523.25, 0.12);
      this._speakStageInstruction();
    };

    /**
     * Toggles between Stage 1 (Guided Stack) and Stage 2 (Free Seriation) and resets active drag state.
     * @param {Event} e Click event from the stage toggle button.
     */
    const onLevelToggle = (e) => {
      e.preventDefault();
      this.stage = this.stage === 1 ? 2 : 1;
      this.stage1Streak = 0;
      this.activePointerId = null;
      this.draggedItem = null;
      this.audio.playNote(659.25, 0.15);
      this._dealRound(true);
    };

    /**
     * Translates the latched pointerId into clamped 1000x560 SVG coordinates during a drag.
     * @param {PointerEvent} e Window pointermove event.
     */
    const onPointerMove = (e) => {
      if (e.pointerId !== this.activePointerId || !this.draggedItem) return;
      e.preventDefault();
      const pt = this._clientToWorld(e.clientX, e.clientY);
      const rawX = pt.x - this.dragOffsetX;
      const rawY = pt.y - this.dragOffsetY;
      const clampedX = rawX < 68 ? 68 : rawX > 932 ? 932 : rawX;
      const clampedY = rawY < 104 ? 104 : rawY > 520 ? 520 : rawY;
      this.draggedItem.x = clampedX;
      this.draggedItem.y = clampedY;
      this.draggedItem.el.setAttribute(
        'transform',
        'translate(' + clampedX.toFixed(1) + ', ' + clampedY.toFixed(1) + ') scale(1.04)'
      );
    };

    /**
     * Releases the latched pointerId on lift or cancel and evaluates flatbed column placement.
     * @param {PointerEvent} e Window pointerup or pointercancel event.
     */
    const onPointerUp = (e) => {
      if (e.pointerId !== this.activePointerId || !this.draggedItem) return;
      e.preventDefault();
      const item = this.draggedItem;
      this.activePointerId = null;
      this.draggedItem = null;
      this._evaluateDrop(item);
    };

    this.repeatBtnEl.addEventListener('click', onRepeat);
    this.levelBtnEl.addEventListener('click', onLevelToggle);
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    this.cleanups.push(() => {
      if (this.repeatBtnEl) this.repeatBtnEl.removeEventListener('click', onRepeat);
      if (this.levelBtnEl) this.levelBtnEl.removeEventListener('click', onLevelToggle);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    });
  }

  _clientToWorld(clientX, clientY) {
    if (!this.svgEl) return { x: 500, y: 280 };
    try {
      const ctm = this.svgEl.getScreenCTM();
      if (ctm) {
        const inv = ctm.inverse();
        return {
          x: clientX * inv.a + clientY * inv.c + inv.e,
          y: clientX * inv.b + clientY * inv.d + inv.f
        };
      }
    } catch (_) {}
    const rect = this.svgEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: ((clientX - rect.left) / rect.width) * 1000,
        y: ((clientY - rect.top) / rect.height) * 560
      };
    }
    return { x: 500, y: 280 };
  }

  _speakStageInstruction() {
    if (!this.speech) return;
    if (this.stage === 1) {
      this.speech.speak('Stack the biggest on the bottom and the smallest on top!');
    } else {
      this.speech.speak(
        'Build the five-piece tower from biggest on the bottom to smallest on top!'
      );
    }
  }

  _updateHud() {
    const total = this.stage === 1 ? 4 : 5;
    if (this.scorePillEl) {
      this.scorePillEl.textContent =
        'Stack: ' + this.nextExpectedRank + ' / ' + total + ' \u2022 Towers: ' + this.completedTowers;
    }
    if (this.levelBtnEl) {
      if (this.stage === 1) {
        this.levelBtnEl.textContent = '\u2605 Stage 1: Guided Stack';
        this.levelBtnEl.style.background = ZTK_PALETTE.SKY_BLUE;
        this.levelBtnEl.style.color = ZTK_TEXT_ON_FILL.SKY_BLUE;
      } else {
        this.levelBtnEl.textContent = '\u2605\u2605 Stage 2: Free Seriation';
        this.levelBtnEl.style.background = ZTK_PALETTE.PLUM_PURPLE;
        this.levelBtnEl.style.color = ZTK_TEXT_ON_FILL.PLUM_PURPLE;
      }
    }
  }

  _dealRound(announcePrompt) {
    this._clearAsync();
    this.activePointerId = null;
    this.draggedItem = null;
    this.nextExpectedRank = 0;
    this.roundTransitioning = false;

    if (this.guidesLayerEl) this.guidesLayerEl.innerHTML = '';
    if (this.stackedLayerEl) this.stackedLayerEl.innerHTML = '';
    if (this.stagingLayerEl) this.stagingLayerEl.innerHTML = '';
    if (this.dragLayerEl) this.dragLayerEl.innerHTML = '';
    if (this.fxLayerEl) this.fxLayerEl.innerHTML = '';
    if (this.rigGroupEl) this.rigGroupEl.setAttribute('transform', 'translate(0, 0)');
    if (this.wheelSpokesLeftEl) {
      this.wheelSpokesLeftEl.setAttribute('transform', 'translate(165, 486) rotate(0)');
    }
    if (this.wheelSpokesRightEl) {
      this.wheelSpokesRightEl.setAttribute('transform', 'translate(385, 486) rotate(0)');
    }

    const rawDims = this.stage === 1 ? STAGE1_DIMS : STAGE2_DIMS;
    const slotsY = this.stage === 1 ? STAGE1_SLOTS_Y : STAGE2_SLOTS_Y;
    const theme = THEMES[this.themeIndex % THEMES.length];

    this.tiers = [];
    let runningBottomY = DECK_DATUM_Y;
    for (let i = 0; i < rawDims.length; i++) {
      const d = rawDims[i];
      const seatBottomY = runningBottomY;
      const seatTopY = seatBottomY - d.h;
      const targetY = seatBottomY - d.h * 0.5;
      runningBottomY = seatTopY;
      this.tiers.push({
        rank: d.rank,
        w: d.w,
        h: d.h,
        cue: d.cue,
        seatBottomY: seatBottomY,
        seatTopY: seatTopY,
        targetX: DECK_CX,
        targetY: targetY
      });
    }

    this._updateHud();
    this._renderGuides();

    const shuffled = shuffleNonMonotonic(this.tiers);
    this.items = [];
    for (let i = 0; i < shuffled.length; i++) {
      const spec = shuffled[i];
      const homeX = STAGING_CX;
      const homeY = slotsY[i];
      const item = {
        rank: spec.rank,
        w: spec.w,
        h: spec.h,
        cue: spec.cue,
        theme: theme,
        targetX: spec.targetX,
        targetY: spec.targetY,
        seatBottomY: spec.seatBottomY,
        seatTopY: spec.seatTopY,
        homeX: homeX,
        homeY: homeY,
        x: homeX,
        y: homeY,
        locked: false,
        animating: false,
        el: null
      };

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'hbs-piece');
      g.setAttribute('transform', 'translate(' + homeX + ', ' + homeY + ')');
      g.innerHTML = this._buildPieceSvg(item);
      this.stagingLayerEl.appendChild(g);
      item.el = g;

      g.addEventListener('pointerdown', (e) => {
        this._onItemPointerDown(e, item);
      });

      this.items.push(item);
    }

    if (announcePrompt) {
      this._schedule(() => this._speakStageInstruction(), 220);
    }
  }

  _renderGuides() {
    if (!this.guidesLayerEl) return;
    if (this.stage !== 1) {
      this.guidesLayerEl.innerHTML = '';
      return;
    }

    let svg = '';
    for (let i = this.nextExpectedRank; i < this.tiers.length; i++) {
      const tier = this.tiers[i];
      const gx = DECK_CX - tier.w * 0.5;
      const gy = tier.targetY - tier.h * 0.5;
      if (i === this.nextExpectedRank) {
        const chevY = gy - 14;
        svg +=
          '<rect x="' + gx + '" y="' + gy + '" width="' + tier.w + '" height="' + tier.h + '" rx="10" fill="' + ZTK_TINTS.SUN_YELLOW + '" fill-opacity="0.55" stroke="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke-width="3.5" stroke-dasharray="9 5"/>' +
          '<polygon points="' + (DECK_CX - 12) + ',' + (chevY - 10) + ' ' + (DECK_CX + 12) + ',' + (chevY - 10) + ' ' + DECK_CX + ',' + chevY + '" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="2"/>';
      } else {
        svg +=
          '<rect x="' + gx + '" y="' + gy + '" width="' + tier.w + '" height="' + tier.h + '" rx="10" fill="none" stroke="#64748b" stroke-width="2.5" stroke-dasharray="7 6" opacity="0.65"/>';
      }
    }
    this.guidesLayerEl.innerHTML = svg;
  }

  _buildPieceSvg(item) {
    const w = item.w;
    const h = item.h;
    const hw = w * 0.5;
    const hh = h * 0.5;
    const hitW = Math.max(w + 36, 152);
    const hitH = 78;
    // Keep hitbox height below Stage 2's 86-unit pitch so adjacent rows never steal touches.
    const hitbox =
      '<rect x="' + (-hitW * 0.5) + '" y="' + (-hitH * 0.5) + '" width="' + hitW + '" height="' + hitH + '" fill="transparent"/>';

    if (item.theme === 'hay') {
      const twineOffset = w * 0.22;
      const dashW = Math.max(14, w * 0.16);
      return (
        hitbox +
        '<rect x="' + (-hw) + '" y="' + (-hh) + '" width="' + w + '" height="' + h + '" rx="10" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="4"/>' +
        '<rect x="' + (-hw + 6) + '" y="' + (-hh + 4) + '" width="' + (w - 12) + '" height="7" rx="3" fill="' + ZTK_TINTS.SUN_YELLOW + '"/>' +
        '<line x1="' + (-hw + 14) + '" y1="-5" x2="' + (-hw + 14 + dashW) + '" y2="-5" stroke="#ca8a04" stroke-width="2.5" stroke-linecap="round"/>' +
        '<line x1="' + (-dashW * 0.5) + '" y1="7" x2="' + (dashW * 0.5) + '" y2="7" stroke="#ca8a04" stroke-width="2.5" stroke-linecap="round"/>' +
        '<line x1="' + (hw - 14 - dashW) + '" y1="-3" x2="' + (hw - 14) + '" y2="-3" stroke="#ca8a04" stroke-width="2.5" stroke-linecap="round"/>' +
        '<rect x="' + (-twineOffset - 3.5) + '" y="' + (-hh + 2) + '" width="7" height="' + (h - 4) + '" rx="2" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="2"/>' +
        '<rect x="' + (twineOffset - 3.5) + '" y="' + (-hh + 2) + '" width="7" height="' + (h - 4) + '" rx="2" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="2"/>'
      );
    }

    const botHw = hw - 6;
    const trapPoints =
      (-hw) + ',' + (-hh) + ' ' +
      hw + ',' + (-hh) + ' ' +
      botHw + ',' + hh + ' ' +
      (-botHw) + ',' + hh;
    const lugW = Math.max(24, w * 0.28);
    return (
      hitbox +
      '<polygon points="' + trapPoints + '" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="' + (-hw) + '" y="' + (-hh) + '" width="' + w + '" height="12" rx="3" fill="#334155" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="' + (-hw + 12) + '" cy="' + (-hh + 6) + '" r="2.8" fill="#e2e8f0"/>' +
      '<circle cx="0" cy="' + (-hh + 6) + '" r="2.8" fill="#e2e8f0"/>' +
      '<circle cx="' + (hw - 12) + '" cy="' + (-hh + 6) + '" r="2.8" fill="#e2e8f0"/>' +
      '<rect x="' + (-lugW * 0.5) + '" y="-3" width="' + lugW + '" height="10" rx="3" fill="#475569" stroke="#0f172a" stroke-width="2.5"/>'
    );
  }

  _onItemPointerDown(e, item) {
    if (
      this.activePointerId !== null ||
      item.locked ||
      item.animating ||
      this.roundTransitioning
    ) {
      return;
    }
    e.preventDefault();
    this.activePointerId = e.pointerId;
    this.draggedItem = item;

    const pt = this._clientToWorld(e.clientX, e.clientY);
    this.dragOffsetX = pt.x - item.x;
    this.dragOffsetY = pt.y - item.y;

    if (this.dragLayerEl && item.el.parentNode !== this.dragLayerEl) {
      this.dragLayerEl.appendChild(item.el);
    }
    item.el.setAttribute(
      'transform',
      'translate(' + item.x.toFixed(1) + ', ' + item.y.toFixed(1) + ') scale(1.04)'
    );

    this.audio.playNote(440.0, 0.1);
  }

  // Accepts drops anywhere in the flatbed column so toddlers do not need pixel-exact tier alignment.
  _evaluateDrop(item) {
    const insideDropZone =
      item.x >= DROP_MIN_X &&
      item.x <= DROP_MAX_X &&
      item.y >= DROP_MIN_Y &&
      item.y <= DROP_MAX_Y;

    if (!insideDropZone) {
      this.audio.playGentleThud();
      this._glideToStaging(item, 180);
      return;
    }

    if (item.rank === this.nextExpectedRank) {
      this._handleCorrectStack(item);
      return;
    }

    this._handlePrematureSmallPiece(item);
  }

  _handleCorrectStack(item) {
    item.locked = true;
    item.animating = true;
    item.el.style.pointerEvents = 'none';

    const noteHz = PENTATONIC_SCALE[this.nextExpectedRank % PENTATONIC_SCALE.length];
    this.audio.playNote(noteHz, 0.22, 'triangle', 0.18);
    if (this.speech) {
      this.speech.speak(item.cue);
    }

    this.nextExpectedRank += 1;
    this._updateHud();
    this._renderGuides();

    const startX = item.x;
    const startY = item.y;
    const targetX = DECK_CX;
    const targetY = item.targetY;

    this._runTween(
      140,
      (t) => {
        const ease = 1 - Math.pow(1 - t, 2);
        item.x = startX + (targetX - startX) * ease;
        item.y = startY + (targetY - startY) * ease;
        const sc = 1.04 - 0.04 * ease;
        item.el.setAttribute(
          'transform',
          'translate(' + item.x.toFixed(1) + ', ' + item.y.toFixed(1) + ') scale(' + sc.toFixed(3) + ')'
        );
      },
      () => {
        item.x = targetX;
        item.y = targetY;
        item.animating = false;
        item.el.setAttribute('transform', 'translate(' + targetX + ', ' + targetY + ')');
        if (this.stackedLayerEl && item.el.parentNode !== this.stackedLayerEl) {
          this.stackedLayerEl.appendChild(item.el);
        }
        this._spawnBurst(targetX, targetY, 6);

        if (this.nextExpectedRank >= this.tiers.length) {
          this._handleRoundComplete();
        }
      }
    );
  }

  // Wobbles premature smaller pieces without collapsing prior tiers (non-punitive Control of Error).
  _handlePrematureSmallPiece(item) {
    item.animating = true;
    const currentTopY =
      this.nextExpectedRank === 0
        ? DECK_DATUM_Y
        : this.tiers[this.nextExpectedRank - 1].seatTopY;
    const wobbleY = currentTopY - item.h * 0.5;
    item.x = DECK_CX;
    item.y = wobbleY;

    this.audio.playGentleThud();
    if (this.speech) {
      this.speech.speak('Look for a wider one to put underneath first!');
    }

    this._runTween(
      260,
      (t) => {
        const angle = Math.sin(t * Math.PI * 3) * 8 * (1 - t * 0.35);
        item.el.setAttribute(
          'transform',
          'translate(' + DECK_CX + ', ' + wobbleY.toFixed(1) + ') rotate(' + angle.toFixed(2) + ')'
        );
      },
      () => {
        this._glideToStaging(item, 200);
      }
    );
  }

  _glideToStaging(item, durationMs) {
    item.animating = true;
    const startX = item.x;
    const startY = item.y;
    const targetX = item.homeX;
    const targetY = item.homeY;

    this._runTween(
      durationMs,
      (t) => {
        const ease = 1 - Math.pow(1 - t, 3);
        item.x = startX + (targetX - startX) * ease;
        item.y = startY + (targetY - startY) * ease;
        item.el.setAttribute(
          'transform',
          'translate(' + item.x.toFixed(1) + ', ' + item.y.toFixed(1) + ')'
        );
      },
      () => {
        item.x = targetX;
        item.y = targetY;
        item.animating = false;
        item.el.setAttribute('transform', 'translate(' + targetX + ', ' + targetY + ')');
        if (this.stagingLayerEl && item.el.parentNode !== this.stagingLayerEl) {
          this.stagingLayerEl.appendChild(item.el);
        }
      }
    );
  }

  _spawnBurst(cx, cy, count) {
    if (!this.fxLayerEl) return;
    const ringEl = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const dots = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '5.5');
      dot.setAttribute(
        'fill',
        i % 2 === 0 ? ZTK_PALETTE.SUN_YELLOW : ZTK_PALETTE.TRACTOR_GREEN
      );
      dot.setAttribute('stroke', '#0f172a');
      dot.setAttribute('stroke-width', '2');
      dot.setAttribute('cx', String(cx));
      dot.setAttribute('cy', String(cy));
      ringEl.appendChild(dot);
      dots.push({ el: dot, cos: Math.cos(angle), sin: Math.sin(angle) });
    }
    this.fxLayerEl.appendChild(ringEl);

    this._runTween(
      360,
      (t) => {
        const radius = 16 + t * 56;
        const opacity = 1 - t;
        ringEl.setAttribute('opacity', opacity.toFixed(2));
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          d.el.setAttribute('cx', (cx + d.cos * radius).toFixed(1));
          d.el.setAttribute('cy', (cy + d.sin * radius).toFixed(1));
        }
      },
      () => {
        if (ringEl.parentNode) ringEl.parentNode.removeChild(ringEl);
      }
    );
  }

  _handleRoundComplete() {
    this.roundTransitioning = true;
    this.completedTowers += 1;
    let promoted = false;
    if (this.stage === 1) {
      this.stage1Streak += 1;
      if (this.stage1Streak >= 3) {
        this.stage = 2;
        this.stage1Streak = 0;
        promoted = true;
      }
    }
    this._updateHud();

    this._schedule(() => {
      this.audio.playSuccessChord();
      const apexY = this.tiers[this.tiers.length - 1].seatTopY;
      this._spawnBurst(DECK_CX, apexY, 8);
      if (this.speech) {
        if (promoted) {
          this.speech.speak(
            'Awesome! Ready for Stage Two? Stack five pieces all by yourself!'
          );
        } else {
          this.speech.speak('Tower complete! Off goes the flatbed!');
        }
      }

      this._runTween(
        900,
        (t) => {
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) * 0.5;
          const dx = ease * 820;
          const angle = ease * 540;
          if (this.rigGroupEl) {
            this.rigGroupEl.setAttribute('transform', 'translate(' + dx.toFixed(1) + ', 0)');
          }
          if (this.wheelSpokesLeftEl) {
            this.wheelSpokesLeftEl.setAttribute(
              'transform',
              'translate(165, 486) rotate(' + angle.toFixed(1) + ')'
            );
          }
          if (this.wheelSpokesRightEl) {
            this.wheelSpokesRightEl.setAttribute(
              'transform',
              'translate(385, 486) rotate(' + angle.toFixed(1) + ')'
            );
          }
        }
      );
    }, 320);

    this._schedule(() => {
      this.themeIndex = (this.themeIndex + 1) % THEMES.length;
      if (this.rigGroupEl) this.rigGroupEl.setAttribute('transform', 'translate(0, 0)');
      this._dealRound(false);
    }, 2300);
  }
}
