/**
 * @file src/games/grain-cart-spindles.js
 * @description M-04 Montessori Spindle Box mini-game teaching Zero (empty set) and exact-pool multi-bin Control of Error.
 */

import {
  ZTK_PALETTE,
  ZTK_TINTS,
  ZTK_TEXT_ON_FILL
} from '../palette.js';

const PENTATONIC_SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
const STAGE1_CART_X = [175, 392, 608, 825];
const STAGE2_CART_X = [132, 316, 500, 684, 868];
const STAGE1_SETS = [
  [0, 1, 2, 3],
  [0, 1, 2, 4],
  [0, 1, 3, 4]
];
const STAGE2_SETS = [
  [0, 1, 2, 3, 4],
  [0, 1, 1, 2, 4],
  [0, 1, 2, 2, 4],
  [0, 1, 2, 3, 3]
];
const HOPPER_COLORS = [ZTK_PALETTE.BARN_RED, ZTK_PALETTE.TRACTOR_GREEN];
const CROPS = ['corn', 'pumpkin'];
const MAX_CART_ITEMS = 6;
const NUMBER_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten'
];
const COUNT_SHOUTS = ['Zero!', 'One!', 'Two!', 'Three!', 'Four!', 'Five!', 'Six!'];

/**
 * Returns a shallow Fisher-Yates shuffled copy of an array for unbiased round deck and Stage 2 cart draws.
 * @param {Array<*>} arr Source array to shuffle without mutating the caller's reference.
 * @returns {Array<*>} New shuffled array copy.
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
 * Montessori Numeracy Spindle Box mini-game teaching Zero and exact-pool multi-bin Control of Error.
 * Renders 4-5 coupled grain carts in a unified 1000x560 SVG rail yard with bi-directional dragging.
 */
export default class GrainCartSpindlesGame {
  constructor() {
    this.container = null;
    this.audio = null;
    this.speech = null;
    this.cleanups = [];
    this.timers = [];
    this.rafs = [];

    this.stage = 1;
    this.stage1Streak = 0;
    this.completedTrains = 0;
    this.cropIndex = 0;
    this.finishIndex = 0;
    this.stage1Bag = [];
    this.stage2Bag = [];
    this.carts = [];
    this.items = [];
    this.roundTransitioning = false;

    this.activePointerId = null;
    this.draggedItem = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.pointerMoved = false;
    this.downClientX = 0;
    this.downClientY = 0;

    this.svgEl = null;
    this.trainGroupEl = null;
    this.cartsLayerEl = null;
    this.cargoLayerEl = null;
    this.troughItemsLayerEl = null;
    this.dragLayerEl = null;
    this.fxLayerEl = null;
    this.troughLabelEl = null;
    this.scorePillEl = null;
    this.levelBtnEl = null;
    this.repeatBtnEl = null;
  }

  /**
   * Mounts the Spindle Box rail yard SVG, binds single-pointer drag handlers, and deals Stage 1.
   * @param {HTMLElement} containerEl Stage root element provided by the PWA shell.
   * @param {object} audioApi Web Audio synthesizer instance for tactile chimes and gentle thuds.
   * @param {object} speechApi Speech synthesis wrapper for preschool voice prompts.
   */
  mount(containerEl, audioApi, speechApi) {
    this.container = containerEl;
    this.audio = audioApi;
    this.speech = speechApi;

    this.stage = 1;
    this.stage1Streak = 0;
    this.completedTrains = 0;
    this.cropIndex = 0;
    this.finishIndex = 0;
    this.stage1Bag = [];
    this.stage2Bag = [];
    this.carts = [];
    this.items = [];
    this.roundTransitioning = false;

    this.activePointerId = null;
    this.draggedItem = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.pointerMoved = false;

    this._renderShell();
    this._bindEvents();
    this._dealRound(true);
  }

  /**
   * Cancels active animations, removes window listeners, and clears DOM references on exit.
   */
  unmount() {
    this._clearAsync();
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    if (this.speech) this.speech.cancel();
    if (this.container) this.container.innerHTML = '';
    this.svgEl = null;
    this.trainGroupEl = null;
    this.cartsLayerEl = null;
    this.cargoLayerEl = null;
    this.troughItemsLayerEl = null;
    this.dragLayerEl = null;
    this.fxLayerEl = null;
    this.troughLabelEl = null;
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
      '.gcs-root {' +
      '  position: relative; width: 100%; height: 100%; overflow: hidden;' +
      '  background: #bae6fd; user-select: none; -webkit-user-select: none;' +
      '}' +
      '.gcs-top-bar {' +
      '  position: absolute; top: 0; left: 0; right: 0;' +
      '  padding: 12px 108px 0 108px; display: flex;' +
      '  justify-content: space-between; align-items: center;' +
      '  z-index: 20; pointer-events: none; gap: 12px;' +
      '}' +
      '.gcs-btn, .gcs-level-btn {' +
      '  pointer-events: auto; min-height: 54px; min-width: 96px;' +
      '  padding: 10px 20px; border-radius: 999px;' +
      '  border: 3.5px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.08rem; font-weight: 900; cursor: pointer;' +
      '  display: inline-flex; align-items: center; justify-content: center; gap: 8px;' +
      '}' +
      '.gcs-btn {' +
      '  background: ' + ZTK_PALETTE.SUN_YELLOW + ';' +
      '  color: ' + ZTK_TEXT_ON_FILL.SUN_YELLOW + ';' +
      '}' +
      '.gcs-level-btn {' +
      '  background: ' + ZTK_PALETTE.SKY_BLUE + ';' +
      '  color: ' + ZTK_TEXT_ON_FILL.SKY_BLUE + ';' +
      '}' +
      '.gcs-score-pill {' +
      '  pointer-events: auto; min-height: 54px; padding: 10px 22px;' +
      '  border-radius: 999px; background: #ffffff; color: #0f172a;' +
      '  border: 3.5px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.12rem; font-weight: 900; display: inline-flex; align-items: center;' +
      '}' +
      '#gcs-svg { width: 100%; height: 100%; display: block; touch-action: none; }' +
      '.gcs-item { cursor: grab; touch-action: none; }' +
      '.gcs-item:active { cursor: grabbing; }' +
      '.gcs-placard-hit { cursor: pointer; touch-action: none; }' +
      '</style>' +
      '<div class="gcs-root">' +
      '<div class="gcs-top-bar">' +
      '<button type="button" class="gcs-btn" id="gcs-repeat-btn" aria-label="Hear Hint">\u266B Hear Hint</button>' +
      '<button type="button" class="gcs-level-btn" id="gcs-level-btn">\u2605 Stage 1: Meet Zero</button>' +
      '<div class="gcs-score-pill" id="gcs-score-pill">Trough: 6 \u2022 Trains: 0</div>' +
      '</div>' +
      '<svg id="gcs-svg" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet">' +
      '<rect x="-500" y="-300" width="2000" height="580" fill="#bae6fd"/>' +
      '<rect x="-500" y="190" width="2000" height="120" fill="#e0f2fe"/>' +
      '<path d="M-500 295 Q-120 245 320 290 T1500 285 L1500 410 L-500 410 Z" fill="#86efac"/>' +
      '<rect x="-500" y="315" width="2000" height="540" fill="#22c55e"/>' +
      '<rect x="-500" y="334" width="2000" height="20" fill="#94a3b8" stroke="#0f172a" stroke-width="3"/>' +
      '<line x1="-500" y1="334" x2="1500" y2="334" stroke="#334155" stroke-width="5"/>' +
      '<rect x="52" y="362" width="896" height="178" rx="22" fill="#d6b384" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="68" y="382" width="864" height="144" rx="16" fill="#f5e6d0" stroke="#78350f" stroke-width="3"/>' +
      '<rect x="370" y="348" width="260" height="32" rx="16" fill="#ffffff" stroke="#0f172a" stroke-width="3.5"/>' +
      '<text id="gcs-trough-label" x="500" y="370" text-anchor="middle" font-size="16" font-weight="900" fill="#0f172a" font-family="system-ui, sans-serif">HARVEST TROUGH: 6 LEFT</text>' +
      '<g id="gcs-train-group">' +
      '<g id="gcs-carts-layer"></g>' +
      '<g id="gcs-cargo-layer"></g>' +
      '</g>' +
      '<g id="gcs-trough-items-layer"></g>' +
      '<g id="gcs-drag-layer"></g>' +
      '<g id="gcs-fx-layer"></g>' +
      '</svg>' +
      '</div>';

    this.svgEl = this.container.querySelector('#gcs-svg');
    this.trainGroupEl = this.container.querySelector('#gcs-train-group');
    this.cartsLayerEl = this.container.querySelector('#gcs-carts-layer');
    this.cargoLayerEl = this.container.querySelector('#gcs-cargo-layer');
    this.troughItemsLayerEl = this.container.querySelector('#gcs-trough-items-layer');
    this.dragLayerEl = this.container.querySelector('#gcs-drag-layer');
    this.fxLayerEl = this.container.querySelector('#gcs-fx-layer');
    this.troughLabelEl = this.container.querySelector('#gcs-trough-label');
    this.scorePillEl = this.container.querySelector('#gcs-score-pill');
    this.levelBtnEl = this.container.querySelector('#gcs-level-btn');
    this.repeatBtnEl = this.container.querySelector('#gcs-repeat-btn');
  }

  _bindEvents() {
    /**
     * Replays the spoken instruction for the active stage when the Hear Hint button is tapped.
     * @param {MouseEvent} e Click event from the Hear Hint button.
     */
    const onRepeat = (e) => {
      e.preventDefault();
      this.audio.playNote(523.25, 0.12);
      this._speakStageInstruction();
    };

    /**
     * Toggles between Stage 1 (Meet Zero) and Stage 2 (Shuffled Zero) and resets active drag state.
     * @param {MouseEvent} e Click event from the stage toggle button.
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
     * @param {PointerEvent} e Pointer move event filtered by activePointerId.
     */
    const onPointerMove = (e) => {
      if (e.pointerId !== this.activePointerId || !this.draggedItem) return;
      e.preventDefault();
      if (
        !this.pointerMoved &&
        Math.hypot(e.clientX - this.downClientX, e.clientY - this.downClientY) > 4
      ) {
        this.pointerMoved = true;
      }
      const pt = this._clientToWorld(e.clientX, e.clientY);
      const rawX = pt.x - this.dragOffsetX;
      const rawY = pt.y - this.dragOffsetY;
      const clampedX = rawX < 54 ? 54 : rawX > 946 ? 946 : rawX;
      const clampedY = rawY < 96 ? 96 : rawY > 524 ? 524 : rawY;
      this.draggedItem.x = clampedX;
      this.draggedItem.y = clampedY;
      this.draggedItem.el.setAttribute(
        'transform',
        'translate(' + clampedX.toFixed(1) + ', ' + clampedY.toFixed(1) + ') scale(1.12)'
      );
    };

    /**
     * Releases the latched pointerId on lift or cancel and evaluates cart or trough placement.
     * @param {PointerEvent} e Pointer up or cancel event.
     */
    const onPointerUp = (e) => {
      if (e.pointerId !== this.activePointerId || !this.draggedItem) return;
      e.preventDefault();
      const item = this.draggedItem;
      this.activePointerId = null;
      this.draggedItem = null;
      this._evaluateDrop(item, { x: item.x, y: item.y });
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

  _getTroughRemaining() {
    let count = 0;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].location === 'trough') {
        count += 1;
      }
    }
    return count;
  }

  _speakStageInstruction() {
    if (!this.speech) return;
    const cropWord = CROPS[this.cropIndex % CROPS.length] === 'corn' ? 'corn' : 'pumpkins';
    if (this.stage === 1) {
      this.speech.speak(
        'Load each grain cart to match its number! Remember, zero means leave that cart empty!'
      );
    } else {
      this.speech.speak(
        'Find the zero cart and leave it empty! Count the ' + cropWord + ' into every other cart!'
      );
    }
  }

  _updateHud() {
    const rem = this._getTroughRemaining();
    if (this.scorePillEl) {
      this.scorePillEl.textContent = 'Trough: ' + rem + ' \u2022 Trains: ' + this.completedTrains;
    }
    if (this.troughLabelEl) {
      this.troughLabelEl.textContent =
        rem === 0 ? 'HARVEST TROUGH: EMPTY!' : 'HARVEST TROUGH: ' + rem + ' LEFT';
    }
    if (this.levelBtnEl) {
      if (this.stage === 1) {
        this.levelBtnEl.textContent = '\u2605 Stage 1: Meet Zero';
        this.levelBtnEl.style.background = ZTK_PALETTE.SKY_BLUE;
        this.levelBtnEl.style.color = ZTK_TEXT_ON_FILL.SKY_BLUE;
      } else {
        this.levelBtnEl.textContent = '\u2605\u2605 Stage 2: Shuffled Zero';
        this.levelBtnEl.style.background = ZTK_PALETTE.PLUM_PURPLE;
        this.levelBtnEl.style.color = ZTK_TEXT_ON_FILL.PLUM_PURPLE;
      }
    }
  }

  _drawTargets() {
    if (this.stage === 1) {
      if (this.stage1Bag.length === 0) {
        this.stage1Bag = shuffle(STAGE1_SETS);
      }
      return this.stage1Bag.pop().slice();
    }
    if (this.stage2Bag.length === 0) {
      this.stage2Bag = shuffle(STAGE2_SETS);
    }
    return shuffle(this.stage2Bag.pop());
  }

  _dealRound(isInitial) {
    this._clearAsync();
    this.activePointerId = null;
    this.draggedItem = null;
    this.roundTransitioning = false;

    if (this.cartsLayerEl) this.cartsLayerEl.innerHTML = '';
    if (this.cargoLayerEl) this.cargoLayerEl.innerHTML = '';
    if (this.troughItemsLayerEl) this.troughItemsLayerEl.innerHTML = '';
    if (this.dragLayerEl) this.dragLayerEl.innerHTML = '';
    if (this.fxLayerEl) this.fxLayerEl.innerHTML = '';
    if (this.trainGroupEl) this.trainGroupEl.setAttribute('transform', 'translate(0, 0)');

    const targets = this._drawTargets();
    const cartXs = this.stage === 1 ? STAGE1_CART_X : STAGE2_CART_X;
    const hopperW = this.stage === 1 ? 168 : 148;
    // Uniform hopper color per round prevents hue-based shortcuts for identifying the 0 cart.
    const hopperColor = HOPPER_COLORS[this.finishIndex % HOPPER_COLORS.length];
    const cropType = CROPS[this.cropIndex % CROPS.length];

    this.carts = [];
    let totalPool = 0;
    for (let i = 0; i < targets.length; i++) {
      totalPool += targets[i];
      this.carts.push({
        id: 'cart-' + i,
        index: i,
        cx: cartXs[i],
        hopperW: hopperW,
        hopperColor: hopperColor,
        target: targets[i],
        items: [],
        groupEl: null,
        highlightEl: null,
        statusBadgeEl: null,
        statusTextEl: null,
        zeroBadgeEl: null
      });
    }

    this._renderTrain();

    const slots = this._computeTroughSlots(totalPool);
    this.items = [];
    for (let i = 0; i < totalPool; i++) {
      const slot = slots[i];
      const item = {
        id: 'item-' + i,
        cropType: cropType,
        homeX: slot.x,
        homeY: slot.y,
        x: slot.x,
        y: slot.y,
        location: 'trough',
        prevLocation: 'trough',
        animating: false,
        el: null
      };

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'gcs-item');
      g.setAttribute('transform', 'translate(' + slot.x.toFixed(1) + ', ' + slot.y.toFixed(1) + ')');
      g.innerHTML = this._renderCropGraphic(cropType);
      this.troughItemsLayerEl.appendChild(g);
      item.el = g;

      g.addEventListener('pointerdown', (e) => {
        this._onItemPointerDown(e, item);
      });

      this.items.push(item);
    }

    this._updateHud();

    if (isInitial) {
      this._schedule(() => this._speakStageInstruction(), 220);
    } else {
      this._schedule(() => this._speakStageInstruction(), 180);
    }
  }

  _renderTrain() {
    if (!this.cartsLayerEl) return;
    this.cartsLayerEl.innerHTML = '';

    for (let i = 0; i < this.carts.length - 1; i++) {
      const leftCart = this.carts[i];
      const rightCart = this.carts[i + 1];
      const x1 = leftCart.cx + leftCart.hopperW * 0.5 - 8;
      const x2 = rightCart.cx - rightCart.hopperW * 0.5 + 8;
      const bar = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      bar.setAttribute('x1', String(x1));
      bar.setAttribute('y1', '286');
      bar.setAttribute('x2', String(x2));
      bar.setAttribute('y2', '286');
      bar.setAttribute('stroke', '#1e293b');
      bar.setAttribute('stroke-width', '10');
      bar.setAttribute('stroke-linecap', 'round');
      this.cartsLayerEl.appendChild(bar);
    }

    for (let i = 0; i < this.carts.length; i++) {
      const cart = this.carts[i];
      const hw = cart.hopperW * 0.5;
      const botHw = hw - 12;
      const wheelOffset = hw - 28;

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('transform', 'translate(' + cart.cx + ', 0)');

      const trapPoints =
        (-hw) + ',198 ' +
        hw + ',198 ' +
        botHw + ',304 ' +
        (-botHw) + ',304';

      // Stage 1 scaffolds Zero with a subtle watermark; Stage 2 removes it so placement relies on the numeral.
      let watermarkSvg = '';
      if (this.stage === 1 && cart.target === 0) {
        watermarkSvg =
          '<rect x="-56" y="144" width="112" height="36" rx="10" fill="#ffffff" fill-opacity="0.72" stroke="#475569" stroke-width="2.5" stroke-dasharray="6 4"/>' +
          '<text x="0" y="168" text-anchor="middle" font-size="16" font-weight="900" fill="#334155" font-family="system-ui, sans-serif">0 = EMPTY</text>';
      }

      const zeroBadgeSvg =
        '<g class="gcs-zero-badge" opacity="0">' +
        '<rect x="-64" y="140" width="128" height="38" rx="19" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3.5"/>' +
        '<text x="0" y="165" text-anchor="middle" font-size="17" font-weight="900" fill="' + ZTK_TEXT_ON_FILL.TRACTOR_GREEN + '" font-family="system-ui, sans-serif">\u2713 0 = Empty!</text>' +
        '</g>';

      const statusBadgeSvg =
        '<g class="gcs-status-badge" opacity="0">' +
        '<rect class="gcs-status-rect" x="-58" y="140" width="116" height="32" rx="16" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3"/>' +
        '<text class="gcs-status-text" x="0" y="161" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a" font-family="system-ui, sans-serif">TOO MANY</text>' +
        '</g>';

      g.innerHTML =
        watermarkSvg +
        zeroBadgeSvg +
        statusBadgeSvg +
        '<polygon points="' + trapPoints + '" fill="' + cart.hopperColor + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>' +
        '<rect x="' + (-hw - 4) + '" y="192" width="' + (cart.hopperW + 8) + '" height="12" rx="5" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
        '<rect x="' + (-botHw - 4) + '" y="296" width="' + (botHw * 2 + 8) + '" height="12" rx="4" fill="#334155" stroke="#0f172a" stroke-width="3"/>' +
        '<circle cx="' + (-wheelOffset) + '" cy="312" r="22" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
        '<circle cx="' + (-wheelOffset) + '" cy="312" r="9" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
        '<circle cx="' + wheelOffset + '" cy="312" r="22" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>' +
        '<circle cx="' + wheelOffset + '" cy="312" r="9" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
        '<g class="gcs-placard-hit">' +
        '<rect x="-52" y="200" width="104" height="104" fill="transparent"/>' +
        '<rect class="gcs-placard-ring" x="-35" y="219" width="70" height="66" rx="14" fill="none" stroke="none" stroke-width="6"/>' +
        '<rect x="-29" y="225" width="58" height="54" rx="10" fill="#ffffff" stroke="#0f172a" stroke-width="4"/>' +
        '<text x="0" y="266" text-anchor="middle" font-size="38" font-weight="900" fill="#0f172a" font-family="system-ui, sans-serif">' + cart.target + '</text>' +
        '</g>';

      this.cartsLayerEl.appendChild(g);
      cart.groupEl = g;
      cart.highlightEl = g.querySelector('.gcs-placard-ring');
      cart.statusBadgeEl = g.querySelector('.gcs-status-badge');
      cart.statusRectEl = g.querySelector('.gcs-status-rect');
      cart.statusTextEl = g.querySelector('.gcs-status-text');
      cart.zeroBadgeEl = g.querySelector('.gcs-zero-badge');

      const placardHitEl = g.querySelector('.gcs-placard-hit');
      placardHitEl.addEventListener('pointerdown', (e) => {
        this._onPlacardTap(e, cart);
      });
    }
  }

  _computeTroughSlots(totalCount) {
    const slots = [];
    if (totalCount <= 6) {
      const pitch = 130;
      for (let i = 0; i < totalCount; i++) {
        slots.push({
          x: 500 + (i - (totalCount - 1) * 0.5) * pitch,
          y: 448
        });
      }
      return slots;
    }

    const topCount = Math.ceil(totalCount / 2);
    const botCount = Math.floor(totalCount / 2);
    const pitch = 148;
    for (let i = 0; i < topCount; i++) {
      slots.push({
        x: 500 + (i - (topCount - 1) * 0.5) * pitch,
        y: 414
      });
    }
    for (let i = 0; i < botCount; i++) {
      slots.push({
        x: 500 + (i - (botCount - 1) * 0.5) * pitch,
        y: 484
      });
    }
    return slots;
  }

  _renderCropGraphic(cropType) {
    const hitbox = '<rect x="-42" y="-35" width="84" height="70" fill="transparent"/>';
    if (cropType === 'corn') {
      return (
        hitbox +
        '<path d="M-14 14 Q-26 -4 -18 -24 Q-8 -6 -6 16 Z" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M14 14 Q26 -4 18 -24 Q8 -6 6 16 Z" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>' +
        '<ellipse cx="0" cy="-2" rx="13" ry="24" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5"/>' +
        '<line x1="-8" y1="-12" x2="8" y2="-12" stroke="#ca8a04" stroke-width="2.5" stroke-linecap="round"/>' +
        '<line x1="-10" y1="-2" x2="10" y2="-2" stroke="#ca8a04" stroke-width="2.5" stroke-linecap="round"/>' +
        '<line x1="-8" y1="8" x2="8" y2="8" stroke="#ca8a04" stroke-width="2.5" stroke-linecap="round"/>' +
        '<line x1="0" y1="-20" x2="0" y2="14" stroke="#ca8a04" stroke-width="2.5" stroke-linecap="round"/>' +
        '<path d="M-12 12 Q0 24 12 12 L8 22 Q0 28 -8 22 Z" fill="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke="#0f172a" stroke-width="3" stroke-linejoin="round"/>'
      );
    }

    return (
      hitbox +
      '<path d="M-2 -20 Q-6 -31 5 -33" fill="none" stroke="' + ZTK_PALETTE.TRACTOR_GREEN + '" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M-2 -20 Q-6 -31 5 -33" fill="none" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>' +
      '<ellipse cx="-12" cy="2" rx="14" ry="19" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<ellipse cx="12" cy="2" rx="14" ry="19" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<ellipse cx="0" cy="2" rx="13" ry="21" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<ellipse cx="-4" cy="-6" rx="4" ry="7" fill="' + ZTK_TINTS.PUMPKIN_ORANGE + '" opacity="0.55"/>'
    );
  }

  _onPlacardTap(e, cart) {
    if (this.activePointerId !== null || this.roundTransitioning) return;
    e.preventDefault();
    e.stopPropagation();
    this.audio.playNote(523.25, 0.12);
    if (!this.speech) return;
    if (cart.target === 0) {
      this.speech.speak('Cart zero! Zero means empty!');
    } else if (cart.items.length === 0) {
      this.speech.speak(
        'Cart ' + NUMBER_WORDS[cart.target] + '! Put ' + NUMBER_WORDS[cart.target] + ' in here!'
      );
    } else {
      this.speech.speak(
        'Cart ' + NUMBER_WORDS[cart.target] + ' has ' + NUMBER_WORDS[cart.items.length] + '!'
      );
    }
  }

  _clearCartHighlights() {
    for (let i = 0; i < this.carts.length; i++) {
      this._setCartHighlight(this.carts[i], 'none');
    }
  }

  _setCartHighlight(cart, mode) {
    if (!cart.highlightEl || !cart.statusBadgeEl) return;
    if (mode === 'over') {
      cart.highlightEl.setAttribute('stroke', ZTK_PALETTE.PUMPKIN_ORANGE);
      cart.highlightEl.removeAttribute('stroke-dasharray');
      cart.statusRectEl.setAttribute('fill', ZTK_PALETTE.PUMPKIN_ORANGE);
      cart.statusTextEl.setAttribute('fill', ZTK_TEXT_ON_FILL.PUMPKIN_ORANGE);
      cart.statusTextEl.textContent = 'TOO MANY';
      cart.statusBadgeEl.setAttribute('opacity', '1');
    } else if (mode === 'under') {
      cart.highlightEl.setAttribute('stroke', ZTK_PALETTE.SKY_BLUE);
      cart.highlightEl.setAttribute('stroke-dasharray', '8 4');
      cart.statusRectEl.setAttribute('fill', ZTK_PALETTE.SKY_BLUE);
      cart.statusTextEl.setAttribute('fill', ZTK_TEXT_ON_FILL.SKY_BLUE);
      cart.statusTextEl.textContent = 'NEEDS MORE';
      cart.statusBadgeEl.setAttribute('opacity', '1');
    } else {
      cart.highlightEl.setAttribute('stroke', 'none');
      cart.highlightEl.removeAttribute('stroke-dasharray');
      cart.statusBadgeEl.setAttribute('opacity', '0');
    }
  }

  _onItemPointerDown(e, item) {
    if (this.activePointerId !== null || item.animating || this.roundTransitioning) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    this._clearCartHighlights();

    // Latch a single pointerId for palm-rest immunity and detach seated cargo for bi-directional transfers.
    this.activePointerId = e.pointerId;
    this.draggedItem = item;
    this.pointerMoved = false;
    this.downClientX = e.clientX;
    this.downClientY = e.clientY;
    item.prevLocation = item.location;

    if (item.location !== 'trough') {
      for (let i = 0; i < this.carts.length; i++) {
        const c = this.carts[i];
        const idx = c.items.indexOf(item);
        if (idx !== -1) {
          c.items.splice(idx, 1);
          this._layoutCartCargo(c);
          break;
        }
      }
    }
    item.location = 'dragging';
    this._updateHud();

    const pt = this._clientToWorld(e.clientX, e.clientY);
    this.dragOffsetX = pt.x - item.x;
    this.dragOffsetY = pt.y - item.y;

    if (this.dragLayerEl && item.el.parentNode !== this.dragLayerEl) {
      this.dragLayerEl.appendChild(item.el);
    }
    item.el.setAttribute(
      'transform',
      'translate(' + item.x.toFixed(1) + ', ' + item.y.toFixed(1) + ') scale(1.12)'
    );

    this.audio.playNote(440.0, 0.08);
  }

  _layoutCartCargo(cart) {
    const count = cart.items.length;
    if (count === 0) return;
    const pitch = Math.min(26, (cart.hopperW - 36) / Math.max(1, count - 1));
    for (let i = 0; i < count; i++) {
      const item = cart.items[i];
      const offset = (i - (count - 1) * 0.5) * pitch;
      const targetX = cart.cx + offset;
      const targetY = 176 + (i % 2) * 4;
      const angle = (i - (count - 1) * 0.5) * 6;
      item.x = targetX;
      item.y = targetY;
      if (this.cargoLayerEl && item.el.parentNode !== this.cargoLayerEl) {
        this.cargoLayerEl.appendChild(item.el);
      }
      item.el.setAttribute(
        'transform',
        'translate(' + targetX.toFixed(1) + ', ' + targetY.toFixed(1) + ') rotate(' + angle.toFixed(1) + ')'
      );
    }
  }

  _wobbleZeroCart(cart) {
    if (!cart || !cart.groupEl) return;
    this._runTween(
      240,
      (t) => {
        const dx = Math.sin(t * Math.PI * 3) * 12 * (1 - t);
        cart.groupEl.setAttribute(
          'transform',
          'translate(' + (cart.cx + dx).toFixed(1) + ', 0)'
        );
      },
      () => {
        if (cart.groupEl) {
          cart.groupEl.setAttribute('transform', 'translate(' + cart.cx + ', 0)');
        }
      }
    );
  }

  _glideToTrough(item, durationMs, onComplete) {
    item.animating = true;
    item.location = 'trough';
    this._updateHud();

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
        item.el.setAttribute(
          'transform',
          'translate(' + targetX.toFixed(1) + ', ' + targetY.toFixed(1) + ')'
        );
        if (this.troughItemsLayerEl && item.el.parentNode !== this.troughItemsLayerEl) {
          this.troughItemsLayerEl.appendChild(item.el);
        }
        if (onComplete) onComplete();
      }
    );
  }

  _evaluateDrop(item, pt) {
    let targetCart = null;
    let bestDx = Infinity;
    if (pt.y >= 115 && pt.y <= 338) {
      for (let i = 0; i < this.carts.length; i++) {
        const c = this.carts[i];
        const dx = Math.abs(pt.x - c.cx);
        if (dx <= c.hopperW * 0.5 + 22 && dx < bestDx) {
          bestDx = dx;
          targetCart = c;
        }
      }
    }

    // Never lock items into the 0 cart; bounce gently so children internalize empty-set boundaries.
    if (targetCart && targetCart.target === 0) {
      this.audio.playGentleThud();
      if (this.speech) {
        this.speech.speak('Zero means empty! Leave zero empty!');
      }
      this._wobbleZeroCart(targetCart);
      this._glideToTrough(item, 220);
      return;
    }

    // Permit overfilling non-zero carts up to MAX_CART_ITEMS to preserve exact-pool remainder Control of Error.
    if (targetCart && targetCart.target > 0 && targetCart.items.length < MAX_CART_ITEMS) {
      targetCart.items.push(item);
      item.location = targetCart.id;
      this._layoutCartCargo(targetCart);
      this._updateHud();

      const count = targetCart.items.length;
      const noteHz = PENTATONIC_SCALE[(count - 1) % PENTATONIC_SCALE.length];
      this.audio.playNote(noteHz, 0.14);

      const rem = this._getTroughRemaining();
      if (rem > 0) {
        if (this.speech) {
          this.speech.speak(COUNT_SHOUTS[count]);
        }
      } else {
        this._evaluatePoolEmpty();
      }
      return;
    }

    if (targetCart && targetCart.items.length >= MAX_CART_ITEMS) {
      this.audio.playGentleThud();
      if (this.speech) {
        this.speech.speak('That cart is full! Try another cart!');
      }
    } else if (item.prevLocation && item.prevLocation !== 'trough') {
      this.audio.playNote(329.63, 0.06);
    } else {
      this.audio.playGentleThud();
    }

    this._glideToTrough(item, 180, () => {
      if (this._getTroughRemaining() === 0) {
        this._evaluatePoolEmpty();
      }
    });
  }

  // Auto-evaluate when the trough empties rather than requiring a submit button preschoolers forget to tap.
  _evaluatePoolEmpty() {
    const allMatch = this.carts.every((c) => c.items.length === c.target);
    if (allMatch) {
      this.roundTransitioning = true;
      this._clearCartHighlights();
      this.completedTrains += 1;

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

      for (let i = 0; i < this.carts.length; i++) {
        const c = this.carts[i];
        if (c.target === 0 && c.zeroBadgeEl) {
          c.zeroBadgeEl.setAttribute('opacity', '1');
        }
        this._spawnBurst(c.cx, 184, 6);
      }

      this._schedule(() => {
        this.audio.playSuccessChord();
      }, 280);

      if (this.speech) {
        if (promoted) {
          this.speech.speak(
            'All carts match! Zero is empty! Now try Stage Two with five mixed carts!'
          );
        } else {
          this.speech.speak('All carts match! Zero is empty! Here comes the next train!');
        }
      }

      this._schedule(() => {
        this._runTween(1050, (t) => {
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const dx = ease * 1080;
          if (this.trainGroupEl) {
            this.trainGroupEl.setAttribute('transform', 'translate(' + dx.toFixed(1) + ', 0)');
          }
        });
      }, 750);

      this._schedule(() => {
        this.cropIndex = (this.cropIndex + 1) % CROPS.length;
        this.finishIndex = (this.finishIndex + 1) % HOPPER_COLORS.length;
        this._dealRound(false);
      }, 2400);
      return;
    }

    let overCart = null;
    let underCart = null;
    for (let i = 0; i < this.carts.length; i++) {
      const c = this.carts[i];
      if (c.items.length > c.target) {
        if (!overCart) overCart = c;
        this._setCartHighlight(c, 'over');
      } else if (c.items.length < c.target) {
        if (!underCart) underCart = c;
        this._setCartHighlight(c, 'under');
      } else {
        this._setCartHighlight(c, 'none');
      }
    }

    this.audio.playGentleThud();
    if (overCart && underCart && this.speech) {
      this.speech.speak(
        'Cart ' +
          NUMBER_WORDS[overCart.target] +
          ' has too many, and Cart ' +
          NUMBER_WORDS[underCart.target] +
          ' needs more! Move one over!'
      );
    }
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
}
