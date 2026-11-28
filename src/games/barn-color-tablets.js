import {
  ZTK_PALETTE,
  ZTK_TINTS,
  ZTK_TEXT_ON_FILL,
  ZTK_CORE_COLORS,
  ZTK_DUAL_CUES
} from '../palette.js';

const PENTATONIC_SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
const STAGE1_X = [175, 392, 608, 825];
const STAGE2_X = [148, 324, 500, 676, 852];
const STAGE1_TARGET_Y = 232;
const STAGE2_TARGET_Y = 238;
const TRAY_Y = 444;
const STAGE2_PIPS = ['#f1f5f9', '#cbd5e1', '#94a3b8', '#475569', '#1e293b'];
const STAGE2_RANK_WORDS = ['Lightest', 'Light', 'Medium', 'Dark', 'Darkest'];

// Four 5-step monochromatic ramps anchored on ADR-003 tokens; Yellow and Orange are excluded because darkening them shifts perceptually into olive-brown.
const STAGE2_RAMPS = [
  {
    familyId: 'blue',
    familyName: 'Blue',
    swatches: ['#e0f2fe', '#7cc4fa', '#2d93d6', ZTK_PALETTE.SKY_BLUE, '#073b63']
  },
  {
    familyId: 'red',
    familyName: 'Red',
    swatches: ['#fee2e2', '#f5989e', '#d94854', ZTK_PALETTE.BARN_RED, '#590b13']
  },
  {
    familyId: 'green',
    familyName: 'Green',
    swatches: ['#dcfce7', '#7ee8b2', ZTK_PALETTE.TRACTOR_GREEN, ZTK_PALETTE.GREEN_UI, '#0c4a26']
  },
  {
    familyId: 'purple',
    familyName: 'Purple',
    swatches: ['#f3e8ff', '#cfa6f5', '#9354c7', ZTK_PALETTE.PLUM_PURPLE, '#2b0b47']
  }
];

/**
 * Returns a shallow Fisher-Yates shuffled copy of an array for unbiased color bag draws.
 * @param {Array} arr Source array to copy and shuffle.
 * @returns {Array} Newly allocated shuffled array.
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
 * Shuffles Stage 2 swatches while rejecting already-sorted ascending or descending orderings.
 * @param {Array<{rank: number}>} items Ordered swatch specifications to permute.
 * @returns {Array<{rank: number}>} Guaranteed non-monotonic permutation.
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
 * Montessori Sensorial Color Tablets mini-game implementing Color Box 2 pairing and Color Box 3 luminance grading.
 */
export default class BarnColorTabletsGame {
  constructor() {
    this.container = null;
    this.audio = null;
    this.speech = null;
    this.cleanups = [];
    this.timers = [];
    this.rafs = [];

    this.stage = 1;
    this.stage1Streak = 0;
    this.completedRounds = 0;
    this.colorBag = [];
    this.rampIndex = 0;
    this.matchedCount = 0;
    this.roundTransitioning = false;

    this.activePointerId = null;
    this.draggedTablet = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;

    this.targets = [];
    this.tablets = [];

    this.svgEl = null;
    this.targetsLayerEl = null;
    this.seatedLayerEl = null;
    this.trayLayerEl = null;
    this.dragLayerEl = null;
    this.fxLayerEl = null;
    this.scorePillEl = null;
    this.levelBtnEl = null;
    this.repeatBtnEl = null;
  }

  /**
   * Mounts the unified 1000x560 SVG arena, binds pointer/HUD listeners, and deals the initial Stage 1 round.
   * @param {HTMLElement} containerEl Host stage container element.
   * @param {object} audioApi Web Audio synthesizer service.
   * @param {object} speechApi Web Speech voice prompt service.
   */
  mount(containerEl, audioApi, speechApi) {
    this.container = containerEl;
    this.audio = audioApi;
    this.speech = speechApi;

    this.stage = 1;
    this.stage1Streak = 0;
    this.completedRounds = 0;
    this.colorBag = [];
    this.rampIndex = 0;
    this.matchedCount = 0;
    this.roundTransitioning = false;
    this.activePointerId = null;
    this.draggedTablet = null;

    this._renderShell();
    this._bindEvents();
    this._dealRound(true);
  }

  /**
   * Cancels active timers, animations, speech, and listeners cleanly on Parent Gate exit.
   */
  unmount() {
    this._clearAsync();
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    if (this.speech) this.speech.cancel();
    if (this.container) this.container.innerHTML = '';
    this.svgEl = null;
    this.targetsLayerEl = null;
    this.seatedLayerEl = null;
    this.trayLayerEl = null;
    this.dragLayerEl = null;
    this.fxLayerEl = null;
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
      '.bct-root {' +
      '  position: relative; width: 100%; height: 100%; overflow: hidden;' +
      '  background: #bae6fd; user-select: none; -webkit-user-select: none;' +
      '}' +
      '.bct-top-bar {' +
      '  position: absolute; top: 0; left: 0; right: 0;' +
      '  padding: 12px 108px 0 108px; display: flex;' +
      '  justify-content: space-between; align-items: center;' +
      '  z-index: 20; pointer-events: none; gap: 12px;' +
      '}' +
      '.bct-btn, .bct-level-btn {' +
      '  pointer-events: auto; min-height: 54px; min-width: 96px;' +
      '  padding: 10px 20px; border-radius: 999px;' +
      '  border: 3.5px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.08rem; font-weight: 900; cursor: pointer;' +
      '  display: inline-flex; align-items: center; justify-content: center; gap: 8px;' +
      '}' +
      '.bct-btn {' +
      '  background: ' + ZTK_PALETTE.SUN_YELLOW + ';' +
      '  color: ' + ZTK_TEXT_ON_FILL.SUN_YELLOW + ';' +
      '}' +
      '.bct-level-btn {' +
      '  background: ' + ZTK_PALETTE.SKY_BLUE + ';' +
      '  color: #ffffff;' +
      '}' +
      '.bct-score-pill {' +
      '  pointer-events: auto; min-height: 54px; padding: 10px 22px;' +
      '  border-radius: 999px; background: #ffffff; color: #0f172a;' +
      '  border: 3.5px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.12rem; font-weight: 900; display: inline-flex; align-items: center;' +
      '}' +
      '#bct-svg { width: 100%; height: 100%; display: block; touch-action: none; }' +
      '.bct-tablet { cursor: grab; touch-action: none; }' +
      '.bct-tablet:active { cursor: grabbing; }' +
      '</style>' +
      '<div class="bct-root">' +
      '<div class="bct-top-bar">' +
      '<button type="button" class="bct-btn" id="bct-repeat-btn" aria-label="Hear Hint">\u266B Hear Hint</button>' +
      '<button type="button" class="bct-level-btn" id="bct-level-btn">\u2605 Stage 1: Color Pairs</button>' +
      '<div class="bct-score-pill" id="bct-score-pill">Matched: 0 / 4</div>' +
      '</div>' +
      '<svg id="bct-svg" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet">' +
      '<rect x="-500" y="-300" width="2000" height="600" fill="#bae6fd"/>' +
      '<rect x="-500" y="235" width="2000" height="80" fill="#86efac"/>' +
      '<path d="M-200 235 Q180 195 520 235 T1200 235 L1200 315 L-200 315 Z" fill="#4ade80" opacity="0.65"/>' +
      '<rect x="-500" y="310" width="2000" height="850" fill="#e7d5b8"/>' +
      '<line x1="-500" y1="310" x2="1500" y2="310" stroke="#78350f" stroke-width="4"/>' +
      '<rect x="64" y="358" width="872" height="170" rx="22" fill="#fef3c7" stroke="#78350f" stroke-width="4"/>' +
      '<rect x="78" y="372" width="844" height="142" rx="16" fill="#fffbeb" stroke="#b45309" stroke-width="2.5" stroke-dasharray="10 6"/>' +
      '<g id="bct-targets-layer"></g>' +
      '<g id="bct-seated-layer"></g>' +
      '<g id="bct-tray-layer"></g>' +
      '<g id="bct-drag-layer"></g>' +
      '<g id="bct-fx-layer"></g>' +
      '</svg>' +
      '</div>';

    this.svgEl = this.container.querySelector('#bct-svg');
    this.targetsLayerEl = this.container.querySelector('#bct-targets-layer');
    this.seatedLayerEl = this.container.querySelector('#bct-seated-layer');
    this.trayLayerEl = this.container.querySelector('#bct-tray-layer');
    this.dragLayerEl = this.container.querySelector('#bct-drag-layer');
    this.fxLayerEl = this.container.querySelector('#bct-fx-layer');
    this.scorePillEl = this.container.querySelector('#bct-score-pill');
    this.levelBtnEl = this.container.querySelector('#bct-level-btn');
    this.repeatBtnEl = this.container.querySelector('#bct-repeat-btn');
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
     * Toggles between Stage 1 (Color Pairs) and Stage 2 (Light to Dark) and resets active drag state.
     * @param {Event} e Click event from the stage toggle button.
     */
    const onLevelToggle = (e) => {
      e.preventDefault();
      this.stage = this.stage === 1 ? 2 : 1;
      this.stage1Streak = 0;
      this.activePointerId = null;
      this.draggedTablet = null;
      this.audio.playNote(659.25, 0.15);
      this._dealRound(true);
    };

    /**
     * Translates the latched pointerId into clamped 1000x560 SVG coordinates during a drag.
     * @param {PointerEvent} e Window pointermove event.
     */
    const onPointerMove = (e) => {
      if (e.pointerId !== this.activePointerId || !this.draggedTablet) return;
      e.preventDefault();
      const pt = this._clientToWorld(e.clientX, e.clientY);
      const rawX = pt.x - this.dragOffsetX;
      const rawY = pt.y - this.dragOffsetY;
      const clampedX = rawX < 64 ? 64 : rawX > 936 ? 936 : rawX;
      const clampedY = rawY < 112 ? 112 : rawY > 520 ? 520 : rawY;
      this.draggedTablet.x = clampedX;
      this.draggedTablet.y = clampedY;
      this.draggedTablet.el.setAttribute(
        'transform',
        'translate(' + clampedX.toFixed(1) + ', ' + clampedY.toFixed(1) + ') scale(1.07)'
      );
    };

    /**
     * Releases the latched pointerId on lift or cancel and evaluates drop target alignment.
     * @param {PointerEvent} e Window pointerup or pointercancel event.
     */
    const onPointerUp = (e) => {
      if (e.pointerId !== this.activePointerId || !this.draggedTablet) return;
      e.preventDefault();
      const tablet = this.draggedTablet;
      this.activePointerId = null;
      this.draggedTablet = null;
      this._evaluateDrop(tablet);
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
      this.speech.speak('Match each color tablet to its matching painted barn stall!');
    } else {
      const ramp = STAGE2_RAMPS[(this.rampIndex > 0 ? this.rampIndex - 1 : 0) % STAGE2_RAMPS.length];
      this.speech.speak(
        'Line up the ' + ramp.familyName + ' tablets from lightest by the sun to darkest by the moon!'
      );
    }
  }

  _updateHud() {
    if (this.scorePillEl) {
      if (this.stage === 1) {
        this.scorePillEl.textContent =
          'Matched: ' + this.matchedCount + ' / 4 \u2022 Rounds: ' + this.completedRounds;
      } else {
        this.scorePillEl.textContent =
          'Ordered: ' + this.matchedCount + ' / 5 \u2022 Rounds: ' + this.completedRounds;
      }
    }
    if (this.levelBtnEl) {
      if (this.stage === 1) {
        this.levelBtnEl.textContent = '\u2605 Stage 1: Color Pairs';
        this.levelBtnEl.style.background = ZTK_PALETTE.SKY_BLUE;
      } else {
        this.levelBtnEl.textContent = '\u2605\u2605 Stage 2: Light to Dark';
        this.levelBtnEl.style.background = ZTK_PALETTE.PLUM_PURPLE;
      }
    }
  }

  _drawStage1Colors() {
    const picked = [];
    const seen = {};
    while (picked.length < 4) {
      if (this.colorBag.length === 0) {
        this.colorBag = shuffle(ZTK_CORE_COLORS);
      }
      let idx = -1;
      for (let i = 0; i < this.colorBag.length; i++) {
        if (!seen[this.colorBag[i].id]) {
          idx = i;
          break;
        }
      }
      if (idx === -1) {
        const refill = shuffle(ZTK_CORE_COLORS);
        for (let i = 0; i < refill.length; i++) {
          this.colorBag.push(refill[i]);
        }
        continue;
      }
      const color = this.colorBag.splice(idx, 1)[0];
      seen[color.id] = true;
      picked.push(color);
    }
    return picked;
  }

  _dealRound(announcePrompt) {
    this._clearAsync();
    this.activePointerId = null;
    this.draggedTablet = null;
    this.matchedCount = 0;
    this.roundTransitioning = false;

    if (this.targetsLayerEl) this.targetsLayerEl.innerHTML = '';
    if (this.seatedLayerEl) this.seatedLayerEl.innerHTML = '';
    if (this.trayLayerEl) this.trayLayerEl.innerHTML = '';
    if (this.dragLayerEl) this.dragLayerEl.innerHTML = '';
    if (this.fxLayerEl) this.fxLayerEl.innerHTML = '';

    this._updateHud();

    if (this.stage === 1) {
      this._dealStage1Round();
    } else {
      this._dealStage2Round();
    }

    if (announcePrompt) {
      this._schedule(() => this._speakStageInstruction(), 220);
    }
  }

  _dealStage1Round() {
    const stallColors = this._drawStage1Colors();
    let trayColors = shuffle(stallColors);
    let identical = true;
    for (let i = 0; i < 4; i++) {
      if (trayColors[i].id !== stallColors[i].id) {
        identical = false;
        break;
      }
    }
    if (identical) {
      const tmp = trayColors[0];
      trayColors[0] = trayColors[1];
      trayColors[1] = tmp;
    }

    this.targets = stallColors.map((color, idx) => {
      const cx = STAGE1_X[idx];
      return {
        id: color.id,
        name: color.name,
        hex: color.hex,
        tint: color.tint,
        textOnFill: color.textOnFill,
        cx: cx,
        cy: STAGE1_TARGET_Y,
        slotW: 124,
        filled: false
      };
    });

    this.targetsLayerEl.innerHTML = this.targets
      .map((t) => this._buildStage1StallSvg(t))
      .join('');

    this.tablets = [];
    for (let i = 0; i < 4; i++) {
      const color = trayColors[i];
      const homeX = STAGE1_X[i];
      const homeY = TRAY_Y;
      const item = {
        stage: 1,
        id: color.id,
        name: color.name,
        hex: color.hex,
        textOnFill: color.textOnFill,
        homeX: homeX,
        homeY: homeY,
        x: homeX,
        y: homeY,
        locked: false,
        animating: false,
        el: null
      };
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'bct-tablet');
      g.setAttribute('transform', 'translate(' + homeX + ', ' + homeY + ')');
      g.innerHTML = this._buildTabletSvg(item);
      this.trayLayerEl.appendChild(g);
      item.el = g;

      g.addEventListener('pointerdown', (e) => {
        this._onTabletPointerDown(e, item);
      });

      this.tablets.push(item);
    }
  }

  _dealStage2Round() {
    const ramp = STAGE2_RAMPS[this.rampIndex % STAGE2_RAMPS.length];
    this.rampIndex += 1;

    this.targets = [];
    const baseItems = [];
    for (let rank = 0; rank < 5; rank++) {
      const cx = STAGE2_X[rank];
      const hex = ramp.swatches[rank];
      const rankWord = STAGE2_RANK_WORDS[rank];
      this.targets.push({
        rank: rank,
        rankWord: rankWord,
        familyId: ramp.familyId,
        familyName: ramp.familyName,
        hex: hex,
        pipHex: STAGE2_PIPS[rank],
        cx: cx,
        cy: STAGE2_TARGET_Y,
        slotW: 116,
        filled: false
      });
      baseItems.push({
        stage: 2,
        rank: rank,
        rankWord: rankWord,
        familyId: ramp.familyId,
        familyName: ramp.familyName,
        hex: hex
      });
    }

    this.targetsLayerEl.innerHTML =
      this._buildStage2LedgeBackdropSvg() +
      this.targets.map((t) => this._buildStage2SlotSvg(t)).join('');

    const trayOrder = shuffleNonMonotonic(baseItems);
    this.tablets = [];
    for (let i = 0; i < 5; i++) {
      const spec = trayOrder[i];
      const homeX = STAGE2_X[i];
      const homeY = TRAY_Y;
      const item = {
        stage: 2,
        rank: spec.rank,
        rankWord: spec.rankWord,
        familyId: spec.familyId,
        familyName: spec.familyName,
        hex: spec.hex,
        homeX: homeX,
        homeY: homeY,
        x: homeX,
        y: homeY,
        locked: false,
        animating: false,
        el: null
      };
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'bct-tablet');
      g.setAttribute('transform', 'translate(' + homeX + ', ' + homeY + ')');
      g.innerHTML = this._buildTabletSvg(item);
      this.trayLayerEl.appendChild(g);
      item.el = g;

      g.addEventListener('pointerdown', (e) => {
        this._onTabletPointerDown(e, item);
      });

      this.tablets.push(item);
    }
  }

  _buildStage1StallSvg(stall) {
    const cx = stall.cx;
    const cy = stall.cy;
    const roofPoints =
      (cx - 88) + ',162 ' +
      cx + ',115 ' +
      (cx + 88) + ',162 ' +
      (cx + 84) + ',308 ' +
      (cx - 84) + ',308';
    const eavePoints = (cx - 94) + ',165 ' + cx + ',112 ' + (cx + 94) + ',165';
    const doorX = cx - 73;
    const doorY = cy - 64;
    const guideX = cx - 62;
    const guideY = cy - 56;
    const bx0 = cx - 48;
    const bx1 = cx + 48;
    const by0 = cy - 48;
    const by1 = cy + 48;
    return (
      '<g>' +
      '<polygon points="' + roofPoints + '" fill="' + stall.hex + '" stroke="#0f172a" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<polyline points="' + eavePoints + '" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g transform="translate(' + cx + ', 145)">' +
      ZTK_DUAL_CUES.renderEmblem(stall.id, stall.textOnFill, 1.05) +
      '</g>' +
      // White inner stall door preserves contrast for dark PLUM_PURPLE (#4e1877) and bright SUN_YELLOW (#fde02e) slots.
      '<rect x="' + doorX + '" y="' + doorY + '" width="146" height="128" rx="10" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="' + guideX + '" y="' + guideY + '" width="124" height="112" rx="7" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="8 6"/>' +
      '<path d="M ' + bx0 + ' ' + (by0 + 16) + ' L ' + bx0 + ' ' + by0 + ' L ' + (bx0 + 16) + ' ' + by0 + '" fill="none" stroke="' + stall.hex + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M ' + (bx1 - 16) + ' ' + by0 + ' L ' + bx1 + ' ' + by0 + ' L ' + bx1 + ' ' + (by0 + 16) + '" fill="none" stroke="' + stall.hex + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M ' + bx0 + ' ' + (by1 - 16) + ' L ' + bx0 + ' ' + by1 + ' L ' + (bx0 + 16) + ' ' + by1 + '" fill="none" stroke="' + stall.hex + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M ' + (bx1 - 16) + ' ' + by1 + ' L ' + bx1 + ' ' + by1 + ' L ' + bx1 + ' ' + (by1 - 16) + '" fill="none" stroke="' + stall.hex + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g transform="translate(' + cx + ', ' + cy + ')" opacity="0.32">' +
      ZTK_DUAL_CUES.renderEmblem(stall.id, '#64748b', 1.2) +
      '</g>' +
      '</g>'
    );
  }

  _buildStage2LedgeBackdropSvg() {
    return (
      '<g>' +
      '<rect x="64" y="114" width="872" height="198" rx="20" fill="#fef3c7" stroke="#78350f" stroke-width="4"/>' +
      '<rect x="78" y="122" width="844" height="36" rx="12" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="118" cy="140" r="11" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<text x="138" y="146" font-size="15" font-weight="900" fill="#0f172a" font-family="system-ui, sans-serif">LIGHT</text>' +
      '<rect x="215" y="132" width="108" height="16" rx="4" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>' +
      '<rect x="327" y="132" width="108" height="16" rx="4" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>' +
      '<rect x="439" y="132" width="108" height="16" rx="4" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>' +
      '<rect x="551" y="132" width="108" height="16" rx="4" fill="#475569" stroke="#0f172a" stroke-width="2"/>' +
      '<rect x="663" y="132" width="108" height="16" rx="4" fill="#0f172a" stroke="#0f172a" stroke-width="2"/>' +
      '<polygon points="777,128 795,140 777,152" fill="#0f172a"/>' +
      '<text x="860" y="146" text-anchor="end" font-size="15" font-weight="900" fill="#0f172a" font-family="system-ui, sans-serif">DARK</text>' +
      '<path d="M 886 129 A 11 11 0 1 0 886 151 A 8 8 0 1 1 886 129 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>' +
      '</g>'
    );
  }

  _buildStage2SlotSvg(slot) {
    const cx = slot.cx;
    const cy = slot.cy;
    const outerX = cx - 62;
    const outerY = cy - 57;
    const innerX = cx - 58;
    const innerY = cy - 53;
    return (
      '<g>' +
      '<circle cx="' + cx + '" cy="169" r="7.5" fill="' + slot.pipHex + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<rect x="' + outerX + '" y="' + outerY + '" width="124" height="114" rx="10" fill="#e2e8f0" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="' + innerX + '" y="' + innerY + '" width="116" height="106" rx="7" fill="#ffffff" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="7 5"/>' +
      '</g>'
    );
  }

  _buildTabletSvg(item) {
    // Invisible 148x136 hit-rect keeps touch targets >= 96x96 CSS px on compact mobile landscape viewports.
    const hitbox = '<rect x="-74" y="-68" width="148" height="136" fill="transparent"/>';
    if (item.stage === 1) {
      return (
        hitbox +
        '<rect x="-48" y="-51" width="96" height="102" rx="6" fill="' + item.hex + '" stroke="#0f172a" stroke-width="3.5"/>' +
        '<rect x="-62" y="-56" width="14" height="112" rx="5" fill="#d6b384" stroke="#0f172a" stroke-width="3.5"/>' +
        '<rect x="-58" y="-48" width="5" height="96" rx="2" fill="#b88d58"/>' +
        '<rect x="48" y="-56" width="14" height="112" rx="5" fill="#d6b384" stroke="#0f172a" stroke-width="3.5"/>' +
        '<rect x="53" y="-48" width="5" height="96" rx="2" fill="#b88d58"/>' +
        ZTK_DUAL_CUES.renderEmblem(item.id, item.textOnFill, 1.35)
      );
    }
    // Stage 2 omits geometric emblems under ADR-003's Montessori Isolation-of-Difficulty exception because single-hue lightness grading is CVD-invariant.
    return (
      hitbox +
      '<rect x="-44" y="-48" width="88" height="96" rx="6" fill="' + item.hex + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="-58" y="-53" width="14" height="106" rx="5" fill="#d6b384" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="-54" y="-45" width="5" height="90" rx="2" fill="#b88d58"/>' +
      '<rect x="44" y="-53" width="14" height="106" rx="5" fill="#d6b384" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="49" y="-45" width="5" height="90" rx="2" fill="#b88d58"/>'
    );
  }

  _onTabletPointerDown(e, tablet) {
    if (
      this.activePointerId !== null ||
      tablet.locked ||
      tablet.animating ||
      this.roundTransitioning
    ) {
      return;
    }
    e.preventDefault();
    this.activePointerId = e.pointerId;
    this.draggedTablet = tablet;

    const pt = this._clientToWorld(e.clientX, e.clientY);
    this.dragOffsetX = pt.x - tablet.x;
    this.dragOffsetY = pt.y - tablet.y;

    if (this.dragLayerEl && tablet.el.parentNode !== this.dragLayerEl) {
      this.dragLayerEl.appendChild(tablet.el);
    }
    tablet.el.setAttribute(
      'transform',
      'translate(' + tablet.x.toFixed(1) + ', ' + tablet.y.toFixed(1) + ') scale(1.07)'
    );

    this.audio.playNote(523.25, 0.12);
    if (this.speech) {
      if (tablet.stage === 1) {
        this.speech.speak(tablet.name + '!');
      } else {
        this.speech.speak(tablet.rankWord + ' ' + tablet.familyName);
      }
    }
  }

  _evaluateDrop(tablet) {
    let bestTarget = null;
    let bestDist = 999999;

    for (let i = 0; i < this.targets.length; i++) {
      const target = this.targets[i];
      if (target.filled) continue;
      const d = Math.hypot(tablet.x - target.cx, tablet.y - target.cy);
      const rSnap = Math.max(target.slotW * 0.5, 58) + 26;
      if (d <= rSnap && d < bestDist) {
        bestDist = d;
        bestTarget = target;
      }
    }

    if (!bestTarget) {
      this.audio.playGentleThud();
      this._glideHome(tablet, 180);
      return;
    }

    if (this.stage === 1) {
      if (tablet.id === bestTarget.id) {
        this._handleStage1Match(tablet, bestTarget);
      } else {
        this._handleMismatchBounce(
          tablet,
          bestTarget,
          'That one is ' + tablet.name + '! Find the ' + tablet.name + ' barn!'
        );
      }
      return;
    }

    if (tablet.rank === bestTarget.rank) {
      this._handleStage2Match(tablet, bestTarget);
    } else if (tablet.rank < bestTarget.rank) {
      this._handleMismatchBounce(
        tablet,
        bestTarget,
        'That one is lighter! Try closer to the sun!'
      );
    } else {
      this._handleMismatchBounce(
        tablet,
        bestTarget,
        'That one is darker! Try closer to the moon!'
      );
    }
  }

  _handleStage1Match(tablet, stall) {
    tablet.locked = true;
    tablet.animating = true;
    stall.filled = true;
    tablet.el.style.pointerEvents = 'none';

    const noteHz = PENTATONIC_SCALE[this.matchedCount % PENTATONIC_SCALE.length];
    this.audio.playNote(noteHz, 0.22, 'triangle', 0.18);
    this.matchedCount += 1;
    this._updateHud();

    if (this.speech) {
      this.speech.speak(tablet.name + ' matches ' + tablet.name + '!');
    }

    this._seatTabletInTarget(tablet, stall);
  }

  _handleStage2Match(tablet, slot) {
    tablet.locked = true;
    tablet.animating = true;
    slot.filled = true;
    tablet.el.style.pointerEvents = 'none';

    const noteHz = PENTATONIC_SCALE[slot.rank % PENTATONIC_SCALE.length];
    this.audio.playNote(noteHz, 0.22, 'triangle', 0.18);
    this.matchedCount += 1;
    this._updateHud();

    if (this.speech) {
      this.speech.speak(tablet.rankWord + '!');
    }

    this._seatTabletInTarget(tablet, slot);
  }

  _seatTabletInTarget(tablet, target) {
    const startX = tablet.x;
    const startY = tablet.y;
    const targetX = target.cx;
    const targetY = target.cy;

    this._runTween(
      140,
      (t) => {
        const ease = 1 - Math.pow(1 - t, 2);
        tablet.x = startX + (targetX - startX) * ease;
        tablet.y = startY + (targetY - startY) * ease;
        const sc = 1.07 - 0.07 * ease;
        tablet.el.setAttribute(
          'transform',
          'translate(' + tablet.x.toFixed(1) + ', ' + tablet.y.toFixed(1) + ') scale(' + sc.toFixed(3) + ')'
        );
      },
      () => {
        tablet.x = targetX;
        tablet.y = targetY;
        tablet.animating = false;
        tablet.el.setAttribute('transform', 'translate(' + targetX + ', ' + targetY + ')');
        if (this.seatedLayerEl && tablet.el.parentNode !== this.seatedLayerEl) {
          this.seatedLayerEl.appendChild(tablet.el);
        }
        this._emitSparkleBurst(targetX, targetY);

        if (this.matchedCount === this.targets.length) {
          this._handleRoundComplete();
        }
      }
    );
  }

  _handleMismatchBounce(tablet, target, spokenHint) {
    tablet.animating = true;
    const baseX = target.cx;
    const baseY = target.cy;
    tablet.x = baseX;
    tablet.y = baseY;

    this.audio.playGentleThud();
    if (this.speech) {
      this.speech.speak(spokenHint);
    }

    this._runTween(
      240,
      (t) => {
        const offset = Math.sin(t * Math.PI * 4) * 7 * (1 - t * 0.35);
        tablet.x = baseX + offset;
        tablet.y = baseY;
        tablet.el.setAttribute(
          'transform',
          'translate(' + tablet.x.toFixed(1) + ', ' + baseY.toFixed(1) + ')'
        );
      },
      () => {
        this._glideHome(tablet, 200);
      }
    );
  }

  _glideHome(tablet, durationMs) {
    tablet.animating = true;
    const startX = tablet.x;
    const startY = tablet.y;
    const targetX = tablet.homeX;
    const targetY = tablet.homeY;

    this._runTween(
      durationMs,
      (t) => {
        const ease = 1 - Math.pow(1 - t, 3);
        tablet.x = startX + (targetX - startX) * ease;
        tablet.y = startY + (targetY - startY) * ease;
        tablet.el.setAttribute(
          'transform',
          'translate(' + tablet.x.toFixed(1) + ', ' + tablet.y.toFixed(1) + ')'
        );
      },
      () => {
        tablet.x = targetX;
        tablet.y = targetY;
        tablet.animating = false;
        tablet.el.setAttribute('transform', 'translate(' + targetX + ', ' + targetY + ')');
        if (this.trayLayerEl && tablet.el.parentNode !== this.trayLayerEl) {
          this.trayLayerEl.appendChild(tablet.el);
        }
      }
    );
  }

  _emitSparkleBurst(cx, cy) {
    if (!this.fxLayerEl) return;
    const ringEl = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const dots = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '5.5');
      dot.setAttribute('fill', i % 2 === 0 ? ZTK_PALETTE.SUN_YELLOW : ZTK_PALETTE.TRACTOR_GREEN);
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

  _animateShimmerWave() {
    const ordered = this.tablets.slice().sort((a, b) => a.x - b.x);
    for (let i = 0; i < ordered.length; i++) {
      const tab = ordered[i];
      this._schedule(() => {
        this._runTween(
          300,
          (t) => {
            const sc = 1 + Math.sin(t * Math.PI) * 0.12;
            tab.el.setAttribute(
              'transform',
              'translate(' + tab.x.toFixed(1) + ', ' + tab.y.toFixed(1) + ') scale(' + sc.toFixed(3) + ')'
            );
          },
          () => {
            tab.el.setAttribute('transform', 'translate(' + tab.x + ', ' + tab.y + ')');
          }
        );
      }, i * 95);
    }
  }

  _handleRoundComplete() {
    this.roundTransitioning = true;
    this.completedRounds += 1;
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
      this._animateShimmerWave();
      if (this.speech) {
        if (promoted) {
          this.speech.speak(
            'Awesome! Ready for Stage Two? Line up the colors from lightest to darkest!'
          );
        } else {
          this.speech.speak('Great job! Every color is in its spot!');
        }
      }
    }, 350);

    this._schedule(() => {
      this._dealRound(false);
    }, 2200);
  }
}
