/**
 * @file src/games/silo-cylinder-fit.js
 * @description M-01 Silo & Pin Cylinder Fit (Montessori Knobbed Cylinders Blocks 1-3 adaptation).
 */

import { ZTK_PALETTE, ZTK_TINTS, ZTK_TEXT_ON_FILL } from '../palette.js';

const PENTATONIC_SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
const SLOT_X = [205, 402, 598, 795];
const BENCH_DATUM_Y = 225;
const TRAY_BASELINE_Y = 510;

// Stage 1 isolates single-axis diameter discrimination with >= 25% Weber-ratio steps.
const STAGE_1_SPECS = [
  { id: 'c1', w: 44, h: 112, siloLabel: 'Skinny silo!', pinLabel: 'Skinny pin!' },
  { id: 'c2', w: 64, h: 112, siloLabel: 'Medium silo!', pinLabel: 'Medium pin!' },
  { id: 'c3', w: 88, h: 112, siloLabel: 'Wide silo!', pinLabel: 'Wide pin!' },
  { id: 'c4', w: 116, h: 112, siloLabel: 'Biggest silo!', pinLabel: 'Biggest pin!' }
];

// Stage 2 pairs inverse width-to-height dimensions (Montessori Block 3) to require 2-axis matching.
const STAGE_2_SPECS = [
  { id: 'c1', w: 44, h: 134, siloLabel: 'Tall and skinny!', pinLabel: 'Tall and skinny!' },
  { id: 'c2', w: 66, h: 108, siloLabel: 'Medium tall!', pinLabel: 'Medium tall!' },
  { id: 'c3', w: 90, h: 86, siloLabel: 'Medium wide!', pinLabel: 'Medium wide!' },
  { id: 'c4', w: 116, h: 66, siloLabel: 'Short and wide!', pinLabel: 'Short and wide!' }
];

/**
 * Returns a shallow Fisher-Yates shuffled copy of an array for unbiased round layouts.
 * @param {Array<any>} arr Source array to shuffle without mutating the caller's list.
 * @returns {Array<any>} Shuffled copy of the input array.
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
 * Montessori Sensorial Knobbed Cylinders mini-game enforcing uniform round finish and physical Control of Error.
 */
export default class SiloCylinderFitGame {
  constructor() {
    this.container = null;
    this.audio = null;
    this.speech = null;
    this.cleanups = [];
    this.timers = [];
    this.rafs = [];

    this.stage = 1;
    this.stage1Streak = 0;
    this.theme = 'silo';
    this.siloColorToggle = 0;
    this.pinColorToggle = 0;
    this.matchedCount = 0;
    this.pickedUpThisRound = false;
    this.roundTransitioning = false;

    this.activePointerId = null;
    this.draggedCyl = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;

    this.sockets = [];
    this.cylinders = [];

    this.svgEl = null;
    this.socketsLayerEl = null;
    this.seatedLayerEl = null;
    this.trayLayerEl = null;
    this.dragLayerEl = null;
    this.fxLayerEl = null;
    this.benchGlowEl = null;
    this.datumAlertEl = null;
    this.scorePillEl = null;
    this.levelBtnEl = null;
    this.repeatBtnEl = null;
  }

  /**
   * Mounts the 1000 x 560 unified SVG stage, binds single-pointer drag listeners, and deals the initial round.
   * @param {HTMLElement} containerEl Host stage container element.
   * @param {object} audioApi SoundEngine instance for tactile pentatonic feedback.
   * @param {object} speechApi SpeechEngine instance for child-friendly spoken cues.
   */
  mount(containerEl, audioApi, speechApi) {
    this.container = containerEl;
    this.audio = audioApi;
    this.speech = speechApi;

    this.stage = 1;
    this.stage1Streak = 0;
    this.theme = 'silo';
    this.siloColorToggle = 0;
    this.pinColorToggle = 0;
    this.matchedCount = 0;
    this.activePointerId = null;
    this.draggedCyl = null;

    this._renderShell();
    this._bindEvents();
    this._dealRound(true);
  }

  /**
   * Cancels pending animations/timers, removes window listeners, and tears down stage DOM.
   */
  unmount() {
    this._clearAsync();
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    if (this.speech) this.speech.cancel();
    if (this.container) this.container.innerHTML = '';
    this.svgEl = null;
    this.socketsLayerEl = null;
    this.seatedLayerEl = null;
    this.trayLayerEl = null;
    this.dragLayerEl = null;
    this.fxLayerEl = null;
    this.benchGlowEl = null;
    this.datumAlertEl = null;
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
      '.scf-root {' +
      '  position: relative; width: 100%; height: 100%; overflow: hidden;' +
      '  background: #bae6fd; user-select: none; -webkit-user-select: none;' +
      '}' +
      '.scf-top-bar {' +
      '  position: absolute; top: 0; left: 0; right: 0;' +
      '  padding: 12px 108px 0 108px; display: flex;' +
      '  justify-content: space-between; align-items: center;' +
      '  z-index: 20; pointer-events: none; gap: 12px;' +
      '}' +
      '.scf-btn, .scf-level-btn {' +
      '  pointer-events: auto; min-height: 54px; min-width: 96px;' +
      '  padding: 10px 20px; border-radius: 999px;' +
      '  border: 3.5px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.08rem; font-weight: 900; cursor: pointer;' +
      '  display: inline-flex; align-items: center; justify-content: center; gap: 8px;' +
      '}' +
      '.scf-btn {' +
      '  background: ' + ZTK_PALETTE.SUN_YELLOW + ';' +
      '  color: ' + ZTK_TEXT_ON_FILL.SUN_YELLOW + ';' +
      '}' +
      '.scf-level-btn {' +
      '  background: ' + ZTK_PALETTE.SKY_BLUE + ';' +
      '  color: #ffffff;' +
      '}' +
      '.scf-score-pill {' +
      '  pointer-events: auto; min-height: 54px; padding: 10px 22px;' +
      '  border-radius: 999px; background: #ffffff; color: #0f172a;' +
      '  border: 3.5px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.12rem; font-weight: 900; display: inline-flex; align-items: center;' +
      '}' +
      '#scf-svg { width: 100%; height: 100%; display: block; touch-action: none; }' +
      '.scf-cyl { cursor: grab; touch-action: none; }' +
      '.scf-cyl:active { cursor: grabbing; }' +
      '</style>' +
      '<div class="scf-root">' +
      '<div class="scf-top-bar">' +
      '<button type="button" class="scf-btn" id="scf-repeat-btn" aria-label="Hear Hint">\u266B Hear Hint</button>' +
      '<button type="button" class="scf-level-btn" id="scf-level-btn">\u2605 Stage 1: Width Fit</button>' +
      '<div class="scf-score-pill" id="scf-score-pill">Fitted: 0 / 4</div>' +
      '</div>' +
      '<svg id="scf-svg" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet">' +
      '<rect x="-500" y="-300" width="2000" height="585" fill="#bae6fd"/>' +
      '<rect x="-500" y="195" width="2000" height="90" fill="#86efac"/>' +
      '<rect x="-500" y="285" width="2000" height="875" fill="#d6d3d1"/>' +
      '<path d="M-200 195 Q150 155 480 195 T1200 195 L1200 285 L-200 285 Z" fill="#4ade80" opacity="0.65"/>' +
      '<g transform="translate(88, 128)">' +
      '<polygon points="44,0 4,32 4,70 84,70 84,32" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<polyline points="0,34 44,0 88,34" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="30" y="40" width="28" height="30" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
      '</g>' +
      '<rect id="scf-bench-glow" x="62" y="217" width="876" height="106" rx="18" fill="' + ZTK_PALETTE.SUN_YELLOW + '" opacity="0"/>' +
      '<rect x="70" y="225" width="860" height="90" rx="12" fill="#cbd5e1" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="74" y="229" width="852" height="14" rx="4" fill="#e2e8f0"/>' +
      '<rect x="74" y="297" width="852" height="14" rx="4" fill="#94a3b8"/>' +
      '<line x1="70" y1="225" x2="930" y2="225" stroke="#0f172a" stroke-width="4"/>' +
      '<line id="scf-datum-alert" x1="78" y1="225" x2="922" y2="225" stroke="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke-width="6" stroke-dasharray="12 8" opacity="0"/>' +
      '<g id="scf-sockets-layer"></g>' +
      '<g id="scf-seated-layer"></g>' +
      '<rect x="70" y="355" width="860" height="175" rx="22" fill="#e2e8f0" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="84" y="369" width="832" height="147" rx="16" fill="#f8fafc" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="10 6"/>' +
      '<ellipse cx="205" cy="510" rx="64" ry="10" fill="#cbd5e1" stroke="#64748b" stroke-width="2.5"/>' +
      '<ellipse cx="402" cy="510" rx="64" ry="10" fill="#cbd5e1" stroke="#64748b" stroke-width="2.5"/>' +
      '<ellipse cx="598" cy="510" rx="64" ry="10" fill="#cbd5e1" stroke="#64748b" stroke-width="2.5"/>' +
      '<ellipse cx="795" cy="510" rx="64" ry="10" fill="#cbd5e1" stroke="#64748b" stroke-width="2.5"/>' +
      '<g id="scf-tray-layer"></g>' +
      '<g id="scf-drag-layer"></g>' +
      '<g id="scf-fx-layer"></g>' +
      '</svg>' +
      '</div>';

    this.svgEl = this.container.querySelector('#scf-svg');
    this.socketsLayerEl = this.container.querySelector('#scf-sockets-layer');
    this.seatedLayerEl = this.container.querySelector('#scf-seated-layer');
    this.trayLayerEl = this.container.querySelector('#scf-tray-layer');
    this.dragLayerEl = this.container.querySelector('#scf-drag-layer');
    this.fxLayerEl = this.container.querySelector('#scf-fx-layer');
    this.benchGlowEl = this.container.querySelector('#scf-bench-glow');
    this.datumAlertEl = this.container.querySelector('#scf-datum-alert');
    this.scorePillEl = this.container.querySelector('#scf-score-pill');
    this.levelBtnEl = this.container.querySelector('#scf-level-btn');
    this.repeatBtnEl = this.container.querySelector('#scf-repeat-btn');
  }

  _bindEvents() {
    const onRepeat = (e) => {
      e.preventDefault();
      this.audio.playNote(523.25, 0.12);
      this._speakStageInstruction();
    };

    const onLevelToggle = (e) => {
      e.preventDefault();
      this.stage = this.stage === 1 ? 2 : 1;
      this.stage1Streak = 0;
      this.activePointerId = null;
      this.draggedCyl = null;
      this.audio.playNote(659.25, 0.15);
      this._dealRound(true);
    };

    const onPointerMove = (e) => {
      if (e.pointerId !== this.activePointerId || !this.draggedCyl) return;
      e.preventDefault();
      const pt = this._clientToWorld(e.clientX, e.clientY);
      const rawX = pt.x - this.dragOffsetX;
      const rawY = pt.y - this.dragOffsetY;
      const clampedX = rawX < 60 ? 60 : rawX > 940 ? 940 : rawX;
      const clampedY = rawY < 115 ? 115 : rawY > 535 ? 535 : rawY;
      this.draggedCyl.x = clampedX;
      this.draggedCyl.y = clampedY;
      this.draggedCyl.el.setAttribute(
        'transform',
        'translate(' + clampedX.toFixed(1) + ', ' + clampedY.toFixed(1) + ') scale(1.06)'
      );
    };

    const onPointerUp = (e) => {
      if (e.pointerId !== this.activePointerId || !this.draggedCyl) return;
      e.preventDefault();
      const cyl = this.draggedCyl;
      this.activePointerId = null;
      this.draggedCyl = null;
      this._evaluateDrop(cyl);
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

  /**
   * Projects client pointer coordinates into 1000 x 560 SVG world units via getScreenCTM().
   * @param {number} clientX Viewport X coordinate in CSS pixels.
   * @param {number} clientY Viewport Y coordinate in CSS pixels.
   * @returns {{x: number, y: number}} World-space coordinates inside the SVG viewBox.
   */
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
    const noun = this.theme === 'silo' ? 'grain silos' : 'hitch pins';
    if (this.stage === 1) {
      this.speech.speak('Fit the four ' + noun + ' into the matching width sockets!');
    } else {
      this.speech.speak('Stage Two! Look at both width and height to fit each one snug!');
    }
  }

  _updateHud() {
    if (this.scorePillEl) {
      this.scorePillEl.textContent = 'Fitted: ' + this.matchedCount + ' / 4';
    }
    if (this.levelBtnEl) {
      if (this.stage === 1) {
        this.levelBtnEl.textContent = '\u2605 Stage 1: Width Fit';
        this.levelBtnEl.style.background = ZTK_PALETTE.SKY_BLUE;
      } else {
        this.levelBtnEl.textContent = '\u2605\u2605 Stage 2: Width & Height';
        this.levelBtnEl.style.background = ZTK_PALETTE.PLUM_PURPLE;
      }
    }
  }

  /**
   * Returns a single uniform ZTK_PALETTE accent and tint for all 4 cylinders in the current round.
   * Preserves Montessori Isolation of Quality so size matching cannot be bypassed via hue.
   * @returns {{accent: string, tint: string}} Uniform round finish colors.
   */
  _getRoundFinish() {
    if (this.theme === 'silo') {
      const useBlue = this.siloColorToggle % 2 === 1;
      return {
        accent: useBlue ? ZTK_PALETTE.SKY_BLUE : ZTK_PALETTE.BARN_RED,
        tint: useBlue ? ZTK_TINTS.SKY_BLUE : ZTK_TINTS.BARN_RED
      };
    }
    const useOrange = this.pinColorToggle % 2 === 1;
    return {
      accent: useOrange ? ZTK_PALETTE.PUMPKIN_ORANGE : ZTK_PALETTE.SUN_YELLOW,
      tint: useOrange ? ZTK_TINTS.PUMPKIN_ORANGE : ZTK_TINTS.SUN_YELLOW
    };
  }

  _dealRound(announcePrompt) {
    this._clearAsync();
    this.activePointerId = null;
    this.draggedCyl = null;
    this.matchedCount = 0;
    this.pickedUpThisRound = false;
    this.roundTransitioning = false;

    if (this.benchGlowEl) this.benchGlowEl.setAttribute('opacity', '0');
    if (this.datumAlertEl) this.datumAlertEl.setAttribute('opacity', '0');
    if (this.socketsLayerEl) this.socketsLayerEl.innerHTML = '';
    if (this.seatedLayerEl) this.seatedLayerEl.innerHTML = '';
    if (this.trayLayerEl) this.trayLayerEl.innerHTML = '';
    if (this.dragLayerEl) this.dragLayerEl.innerHTML = '';
    if (this.fxLayerEl) this.fxLayerEl.innerHTML = '';

    this._updateHud();

    const baseSpecs = this.stage === 1 ? STAGE_1_SPECS : STAGE_2_SPECS;
    let socketSpecs;
    if (this.stage === 1) {
      socketSpecs = Math.random() < 0.5 ? baseSpecs.slice() : baseSpecs.slice().reverse();
    } else {
      socketSpecs = shuffle(baseSpecs);
    }

    let traySpecs = shuffle(baseSpecs);
    let identical = true;
    for (let i = 0; i < 4; i++) {
      if (traySpecs[i].id !== socketSpecs[i].id) {
        identical = false;
        break;
      }
    }
    if (identical) {
      const tmp = traySpecs[0];
      traySpecs[0] = traySpecs[1];
      traySpecs[1] = tmp;
    }

    const finish = this._getRoundFinish();

    this.sockets = socketSpecs.map((spec, idx) => {
      const depth = Math.round(spec.h * 0.58);
      const apertureW = spec.w + 4;
      const cx = SLOT_X[idx];
      return {
        id: spec.id,
        cx: cx,
        w: spec.w,
        h: spec.h,
        apertureW: apertureW,
        depth: depth,
        filled: false
      };
    });

    this.socketsLayerEl.innerHTML = this.sockets
      .map((s) => this._buildSocketSvg(s))
      .join('');

    this.cylinders = [];
    for (let i = 0; i < 4; i++) {
      const spec = traySpecs[i];
      const depth = Math.round(spec.h * 0.58);
      const homeX = SLOT_X[i];
      const homeY = TRAY_BASELINE_Y;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'scf-cyl');
      g.setAttribute('transform', 'translate(' + homeX + ', ' + homeY + ')');
      g.innerHTML = this._buildCylinderSvg(spec.w, spec.h, depth, finish);
      this.trayLayerEl.appendChild(g);

      const cylObj = {
        id: spec.id,
        w: spec.w,
        h: spec.h,
        depth: depth,
        siloLabel: spec.siloLabel,
        pinLabel: spec.pinLabel,
        homeX: homeX,
        homeY: homeY,
        x: homeX,
        y: homeY,
        locked: false,
        animating: false,
        el: g
      };

      g.addEventListener('pointerdown', (e) => {
        this._onCylinderPointerDown(e, cylObj);
      });

      this.cylinders.push(cylObj);
    }

    if (announcePrompt) {
      this._schedule(() => this._speakStageInstruction(), 220);
    }
  }

  _buildSocketSvg(socket) {
    const halfA = socket.apertureW * 0.5;
    const x0 = socket.cx - halfA;
    const y0 = BENCH_DATUM_Y;
    const y1 = BENCH_DATUM_Y + socket.depth;
    const midY = BENCH_DATUM_Y + Math.round(socket.depth * 0.5);
    return (
      '<g>' +
      '<rect x="' + (x0 - 4) + '" y="' + (y0 - 3) + '" width="' + (socket.apertureW + 8) + '" height="6" rx="2" fill="#64748b" stroke="#0f172a" stroke-width="2"/>' +
      '<rect x="' + x0 + '" y="' + y0 + '" width="' + socket.apertureW + '" height="' + socket.depth + '" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="' + (x0 + 3) + '" y="' + (y0 + 3) + '" width="' + Math.max(4, socket.apertureW - 6) + '" height="' + Math.max(6, socket.depth - 6) + '" rx="2" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 4"/>' +
      '<line x1="' + (x0 - 7) + '" y1="' + midY + '" x2="' + x0 + '" y2="' + midY + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<line x1="' + (x0 + socket.apertureW) + '" y1="' + midY + '" x2="' + (x0 + socket.apertureW + 7) + '" y2="' + midY + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<line x1="' + (x0 + 4) + '" y1="' + (y1 - 4) + '" x2="' + (x0 + socket.apertureW - 4) + '" y2="' + (y1 - 4) + '" stroke="#475569" stroke-width="3" stroke-linecap="round"/>' +
      '</g>'
    );
  }

  _buildCylinderSvg(w, h, depth, finish) {
    const halfW = w * 0.5;
    // Invisible 120 x 155 world-unit hitbox guarantees >= 96x96 CSS px touch targets even for w=44.
    const hitbox = '<rect x="-60" y="-145" width="120" height="155" fill="transparent"/>';

    if (this.theme === 'silo') {
      const roofPeakY = -h - 22;
      const knobY = roofPeakY - 7;
      const rib1Y = -Math.round(h * 0.25);
      const rib2Y = -Math.round(h * 0.5);
      const rib3Y = -Math.round(h * 0.75);
      const sheenW = Math.max(6, Math.round(w * 0.22));
      return (
        hitbox +
        '<rect x="' + (-halfW) + '" y="' + (-h) + '" width="' + w + '" height="' + h + '" rx="6" fill="#cbd5e1" stroke="#0f172a" stroke-width="4"/>' +
        '<rect x="' + (-halfW + 5) + '" y="' + (-h + 4) + '" width="' + sheenW + '" height="' + (h - 8) + '" rx="3" fill="#f8fafc" opacity="0.75"/>' +
        '<line x1="' + (-halfW + 3) + '" y1="' + rib1Y + '" x2="' + (halfW - 3) + '" y2="' + rib1Y + '" stroke="#64748b" stroke-width="2.5"/>' +
        '<line x1="' + (-halfW + 3) + '" y1="' + rib2Y + '" x2="' + (halfW - 3) + '" y2="' + rib2Y + '" stroke="#64748b" stroke-width="2.5"/>' +
        '<line x1="' + (-halfW + 3) + '" y1="' + rib3Y + '" x2="' + (halfW - 3) + '" y2="' + rib3Y + '" stroke="#64748b" stroke-width="2.5"/>' +
        '<rect x="' + (-halfW - 3) + '" y="' + (-depth - 4) + '" width="' + (w + 6) + '" height="8" rx="3" fill="' + finish.accent + '" stroke="#0f172a" stroke-width="3"/>' +
        '<polygon points="' + (-halfW - 4) + ',' + (-h) + ' 0,' + roofPeakY + ' ' + (halfW + 4) + ',' + (-h) + '" fill="' + finish.accent + '" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>' +
        '<polygon points="' + (-halfW * 0.45) + ',' + (-h - 3) + ' 0,' + (roofPeakY + 4) + ' ' + (-halfW * 0.1) + ',' + (-h - 3) + '" fill="' + finish.tint + '" opacity="0.85"/>' +
        '<circle cx="0" cy="' + knobY + '" r="8" fill="' + finish.tint + '" stroke="#0f172a" stroke-width="3.5"/>'
      );
    }

    const headTopY = -h - 16;
    const sheenW = Math.max(6, Math.round(w * 0.24));
    const handleW = Math.min(40, Math.max(24, w * 0.56));
    const halfHandle = handleW * 0.5;
    return (
      hitbox +
      '<rect x="' + (-halfW) + '" y="' + (-h) + '" width="' + w + '" height="' + h + '" rx="8" fill="#94a3b8" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="' + (-halfW + 5) + '" y="' + (-h + 5) + '" width="' + sheenW + '" height="' + (h - 10) + '" rx="3" fill="#e2e8f0" opacity="0.75"/>' +
      '<rect x="' + (-halfW - 5) + '" y="' + (-depth - 5) + '" width="' + (w + 10) + '" height="10" rx="4" fill="' + finish.accent + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<rect x="' + (-halfW - 4) + '" y="' + headTopY + '" width="' + (w + 8) + '" height="16" rx="5" fill="' + finish.accent + '" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="' + (-halfW) + '" y="' + (headTopY + 3) + '" width="' + Math.max(8, w * 0.45) + '" height="5" rx="2" fill="' + finish.tint + '"/>' +
      '<path d="M ' + (-halfHandle) + ' ' + headTopY + ' A ' + halfHandle + ' 13 0 0 1 ' + halfHandle + ' ' + headTopY + '" fill="none" stroke="#0f172a" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M ' + (-halfHandle) + ' ' + headTopY + ' A ' + halfHandle + ' 13 0 0 1 ' + halfHandle + ' ' + headTopY + '" fill="none" stroke="' + finish.tint + '" stroke-width="3.5" stroke-linecap="round"/>'
    );
  }

  /**
   * Latches the primary pointerId on cylinder touch while ignoring secondary palm/thumb contacts.
   * @param {PointerEvent} e Triggering pointerdown event.
   * @param {object} cyl Draggable cylinder state object.
   */
  _onCylinderPointerDown(e, cyl) {
    if (this.activePointerId !== null || cyl.locked || cyl.animating || this.roundTransitioning) {
      return;
    }
    e.preventDefault();
    this.activePointerId = e.pointerId;
    this.draggedCyl = cyl;

    const pt = this._clientToWorld(e.clientX, e.clientY);
    this.dragOffsetX = pt.x - cyl.x;
    this.dragOffsetY = pt.y - cyl.y;

    if (this.dragLayerEl && cyl.el.parentNode !== this.dragLayerEl) {
      this.dragLayerEl.appendChild(cyl.el);
    }
    cyl.el.setAttribute(
      'transform',
      'translate(' + cyl.x.toFixed(1) + ', ' + cyl.y.toFixed(1) + ') scale(1.06)'
    );

    this.audio.playNote(523.25, 0.12);
    if (!this.pickedUpThisRound) {
      this.pickedUpThisRound = true;
      if (this.speech && !this.speech.isSpeaking) {
        this.speech.speak('Find the socket that fits just right!');
      }
    }
  }

  /**
   * Evaluates a released cylinder against the nearest open socket and branches physical Control of Error feedback.
   * @param {object} cyl Released cylinder state object.
   */
  _evaluateDrop(cyl) {
    let bestSocket = null;
    let bestDist = 999999;

    for (let i = 0; i < this.sockets.length; i++) {
      const s = this.sockets[i];
      if (s.filled) continue;
      const targetX = s.cx;
      const targetY = BENCH_DATUM_Y + s.depth * 0.5;
      const dBase = Math.hypot(cyl.x - targetX, cyl.y - targetY);
      const dCenter = Math.hypot(cyl.x - targetX, cyl.y - cyl.depth * 0.5 - targetY);
      const d = dBase < dCenter ? dBase : dCenter;
      const rSnap = Math.max(s.w * 0.5, 52) + 28;
      if (d <= rSnap && d < bestDist) {
        bestDist = d;
        bestSocket = s;
      }
    }

    if (!bestSocket) {
      this.audio.playGentleThud();
      this._glideHome(cyl, 180);
      return;
    }

    if (cyl.id === bestSocket.id) {
      this._handleExactMatch(cyl, bestSocket);
      return;
    }

    if (cyl.w > bestSocket.w) {
      this._handleTooWide(cyl, bestSocket);
      return;
    }

    if (cyl.w < bestSocket.w) {
      this._handleTooNarrow(cyl, bestSocket);
      return;
    }

    this._handleHeightMismatch(cyl, bestSocket);
  }

  _handleExactMatch(cyl, socket) {
    cyl.locked = true;
    cyl.animating = true;
    socket.filled = true;
    cyl.el.style.pointerEvents = 'none';

    const startX = cyl.x;
    const startY = cyl.y;
    const targetX = socket.cx;
    const targetY = BENCH_DATUM_Y + socket.depth;

    const noteHz = PENTATONIC_SCALE[this.matchedCount % PENTATONIC_SCALE.length];
    this.audio.playNote(noteHz, 0.22, 'triangle', 0.18);
    this.matchedCount += 1;
    this._updateHud();

    const label = this.theme === 'silo' ? cyl.siloLabel : cyl.pinLabel;
    if (this.speech) this.speech.speak(label);

    this._runTween(
      140,
      (t) => {
        const ease = 1 - Math.pow(1 - t, 2);
        cyl.x = startX + (targetX - startX) * ease;
        cyl.y = startY + (targetY - startY) * ease;
        const sc = 1.06 - 0.06 * ease;
        cyl.el.setAttribute(
          'transform',
          'translate(' + cyl.x.toFixed(1) + ', ' + cyl.y.toFixed(1) + ') scale(' + sc.toFixed(3) + ')'
        );
      },
      () => {
        cyl.x = targetX;
        cyl.y = targetY;
        cyl.animating = false;
        cyl.el.setAttribute('transform', 'translate(' + targetX + ', ' + targetY + ')');
        if (this.seatedLayerEl && cyl.el.parentNode !== this.seatedLayerEl) {
          this.seatedLayerEl.appendChild(cyl.el);
        }
        this._emitSparkleRing(socket.cx, BENCH_DATUM_Y);

        if (this.matchedCount === 4) {
          this._handleRoundComplete();
        }
      }
    );
  }

  _handleTooWide(cyl, socket) {
    cyl.animating = true;
    const rimX = socket.cx;
    const rimY = BENCH_DATUM_Y;
    cyl.x = rimX;
    cyl.y = rimY;

    this.audio.playGentleThud();
    if (this.speech) this.speech.speak('Too wide for that spot!');

    this._runTween(
      260,
      (t) => {
        const offset = Math.sin(t * Math.PI * 4) * 7 * (1 - t * 0.4);
        cyl.x = rimX + offset;
        cyl.y = rimY;
        cyl.el.setAttribute(
          'transform',
          'translate(' + cyl.x.toFixed(1) + ', ' + rimY + ')'
        );
      },
      () => {
        this._glideHome(cyl, 200);
      }
    );
  }

  _handleTooNarrow(cyl, socket) {
    cyl.animating = true;
    const baseX = socket.cx;
    const sinkDepth = Math.min(cyl.depth, socket.depth) * 0.75;
    const baseY = BENCH_DATUM_Y + sinkDepth;
    cyl.x = baseX;
    cyl.y = baseY;

    this.audio.playGentleThud();
    if (this.speech) this.speech.speak('Too loose! Try a smaller spot!');

    this._runTween(
      260,
      (t) => {
        const deg = Math.sin(t * Math.PI * 4) * 7 * (1 - t * 0.35);
        cyl.el.setAttribute(
          'transform',
          'translate(' + baseX.toFixed(1) + ', ' + baseY.toFixed(1) + ') rotate(' + deg.toFixed(2) + ')'
        );
      },
      () => {
        this._glideHome(cyl, 200);
      }
    );
  }

  _handleHeightMismatch(cyl, socket) {
    cyl.animating = true;
    const seatX = socket.cx;
    const seatY = BENCH_DATUM_Y + socket.depth;
    cyl.x = seatX;
    cyl.y = seatY;
    cyl.el.setAttribute('transform', 'translate(' + seatX + ', ' + seatY + ')');

    this.audio.playGentleThud();
    if (this.speech) this.speech.speak('Not quite the right height!');

    this._runTween(
      260,
      (t) => {
        if (this.datumAlertEl) {
          const op = Math.sin(t * Math.PI * 2) > 0 ? 0.95 : 0.25;
          this.datumAlertEl.setAttribute('opacity', String(op));
        }
      },
      () => {
        if (this.datumAlertEl) this.datumAlertEl.setAttribute('opacity', '0');
        this._glideHome(cyl, 200);
      }
    );
  }

  _glideHome(cyl, durationMs) {
    cyl.animating = true;
    const startX = cyl.x;
    const startY = cyl.y;
    const targetX = cyl.homeX;
    const targetY = cyl.homeY;

    this._runTween(
      durationMs,
      (t) => {
        const ease = 1 - Math.pow(1 - t, 3);
        cyl.x = startX + (targetX - startX) * ease;
        cyl.y = startY + (targetY - startY) * ease;
        cyl.el.setAttribute(
          'transform',
          'translate(' + cyl.x.toFixed(1) + ', ' + cyl.y.toFixed(1) + ')'
        );
      },
      () => {
        cyl.x = targetX;
        cyl.y = targetY;
        cyl.animating = false;
        cyl.el.setAttribute('transform', 'translate(' + targetX + ', ' + targetY + ')');
        if (this.trayLayerEl && cyl.el.parentNode !== this.trayLayerEl) {
          this.trayLayerEl.appendChild(cyl.el);
        }
      }
    );
  }

  _emitSparkleRing(cx, cy) {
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
      ringEl.appendChild(dot);
      dots.push({ el: dot, cos: Math.cos(angle), sin: Math.sin(angle) });
    }
    this.fxLayerEl.appendChild(ringEl);

    this._runTween(
      340,
      (t) => {
        const dist = 12 + t * 38;
        const op = 1 - t;
        ringEl.setAttribute('opacity', op.toFixed(2));
        for (let i = 0; i < dots.length; i++) {
          const d = dots[i];
          d.el.setAttribute('cx', (cx + d.cos * dist).toFixed(1));
          d.el.setAttribute('cy', (cy + d.sin * dist).toFixed(1));
        }
      },
      () => {
        if (ringEl.parentNode) ringEl.parentNode.removeChild(ringEl);
      }
    );
  }

  _handleRoundComplete() {
    this.roundTransitioning = true;

    this._schedule(() => {
      this.audio.playSuccessChord();
      if (this.benchGlowEl) {
        this._runTween(
          650,
          (t) => {
            const pulse = Math.sin(t * Math.PI) * 0.85;
            if (this.benchGlowEl) this.benchGlowEl.setAttribute('opacity', pulse.toFixed(2));
          },
          () => {
            if (this.benchGlowEl) this.benchGlowEl.setAttribute('opacity', '0');
          }
        );
      }

      let promoted = false;
      if (this.stage === 1) {
        this.stage1Streak += 1;
        if (this.stage1Streak >= 3) {
          this.stage = 2;
          this.stage1Streak = 0;
          promoted = true;
        }
      }

      if (this.speech) {
        if (promoted) {
          this.speech.speak('Awesome! Ready for Stage Two? Look at both width and height!');
        } else {
          this.speech.speak('All four fit snug! Let us build another set!');
        }
      }
    }, 350);

    if (this.theme === 'silo') {
      this.siloColorToggle += 1;
      this.theme = 'pin';
    } else {
      this.pinColorToggle += 1;
      this.theme = 'silo';
    }

    this._schedule(() => {
      this._dealRound(false);
    }, 2200);
  }
}
