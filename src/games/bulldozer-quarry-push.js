/**
 * @file src/games/bulldozer-quarry-push.js
 * @description K-05 Quarry Dozer Push: top-down earthworks bulldozer mini-game with fixed virtual joystick steering,
 *              concave moldboard blade physics, anti-pinning perimeter berms, and ADR-003 dual-coded sorting.
 */

import { ZTK_PALETTE, ZTK_TINTS, ZTK_TEXT_ON_FILL, ZTK_DUAL_CUES } from '../palette.js';

const PENTATONIC_SCALE = [
  261.63,
  293.66,
  329.63,
  392.00,
  440.00,
  523.25,
  587.33,
  659.25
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
  'Eight'
];

// Deterministic safe coordinates used only if 120 random scatter attempts saturate on 8-boulder Stage 3 waves.
const SAFE_FALLBACK_POINTS = [
  { x: 340, y: 195 },
  { x: 615, y: 185 },
  { x: 390, y: 450 },
  { x: 660, y: 285 },
  { x: 310, y: 265 },
  { x: 660, y: 445 },
  { x: 530, y: 270 },
  { x: 235, y: 210 },
  { x: 655, y: 175 },
  { x: 500, y: 455 }
];

const STAGE3_COLORS = {
  RED: {
    id: 'red',
    label: 'Red',
    hex: ZTK_PALETTE.BARN_RED,
    tint: ZTK_TINTS.BARN_RED,
    textOnFill: ZTK_TEXT_ON_FILL.BARN_RED
  },
  BLUE: {
    id: 'blue',
    label: 'Blue',
    hex: ZTK_PALETTE.SKY_BLUE,
    tint: ZTK_TINTS.SKY_BLUE,
    textOnFill: ZTK_TEXT_ON_FILL.SKY_BLUE
  }
};

/**
 * Top-down quarry bulldozer mini-game with fixed virtual joystick steering and ADR-003 dual-coded sorting.
 */
export default class BulldozerQuarryPushGame {
  constructor() {
    this.container = null;
    this.audio = null;
    this.speech = null;
    this.cleanups = [];
    this.timers = [];
    this.rafId = null;
    this.lastFrameTime = 0;

    this.worldWidth = 1000;
    this.worldHeight = 560;
    this.bounds = { minX: 68, maxX: 932, minY: 118, maxY: 512 };
    this.controlPadRect = { x: 0, y: 304, width: 252, height: 260 };
    this.bermWidth = 52;

    this.level = 1;
    this.waveNumber = 1;
    this.clearedCount = 0;
    this.targetGoal = 5;
    this.waveCelebrating = false;

    this.dozerX = 320;
    this.dozerY = 380;
    this.dozerHeading = 0;
    this.dozerSpeed = 0;
    this.dozerMaxSpeed = 215;
    this.dozerTurnRate = 6.0;
    this.isReversing = false;
    this.treadOffset = 0;
    this.lastThudTime = 0;
    this.lastHintTime = 0;

    this.joyOriginX = 135;
    this.joyOriginY = 425;
    this.joyMaxRadius = 84;
    this.joyDeadzone = 0.14;
    this.joyPointerId = null;
    this.joyActive = false;
    this.joyKnobX = 135;
    this.joyKnobY = 425;
    this.joyNormX = 0;
    this.joyNormY = 0;
    this.joyMag = 0;

    this.keysHeld = { up: false, down: false, left: false, right: false };

    this.pits = [];
    this.obstacles = [];
    this.boulders = [];

    this.dozerEl = null;
    this.treadLeftEl = null;
    this.treadRightEl = null;
    this.joyKnobEl = null;
    this.joyStemEl = null;
    this.scorePillEl = null;
    this.bouldersLayerEl = null;
    this.particlesLayerEl = null;

    this._boundLoop = (t) => this._loop(t);
  }

  /**
   * Mounts the quarry arena DOM, spawns the initial boulder wave, and starts the animation loop.
   * @param {HTMLElement} containerEl Target stage container provided by the app shell.
   * @param {object} audioApi Web Audio synthesizer instance for tactile chimes and gentle thuds.
   * @param {object} speechApi Web Speech wrapper for child-paced spoken prompts.
   */
  mount(containerEl, audioApi, speechApi) {
    this.container = containerEl;
    this.audio = audioApi;
    this.speech = speechApi;

    this.level = 1;
    this.waveNumber = 1;

    this._configureStageLayout();
    this.renderStage();
    this._spawnWave(true);
    this._bindInputs();

    this.lastFrameTime = performance.now();
    this._loop(this.lastFrameTime);
  }

  /**
   * Tears down animation frames, timers, event listeners, and speech synthesis on exit.
   */
  unmount() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
    if (this.speech) this.speech.cancel();
    if (this.container) this.container.innerHTML = '';
    this.dozerEl = null;
    this.treadLeftEl = null;
    this.treadRightEl = null;
    this.joyKnobEl = null;
    this.joyStemEl = null;
    this.scorePillEl = null;
    this.bouldersLayerEl = null;
    this.particlesLayerEl = null;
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

  _configureStageLayout() {
    if (this.level === 1) {
      this.pits = [
        {
          id: 'pit-main',
          x: 785,
          y: 315,
          r: 66,
          captureR: 84,
          colorObj: null,
          label: 'QUARRY PIT'
        }
      ];
      this.obstacles = [];
    } else if (this.level === 2) {
      this.pits = [
        {
          id: 'pit-main',
          x: 790,
          y: 315,
          r: 66,
          captureR: 84,
          colorObj: null,
          label: 'QUARRY PIT'
        }
      ];
      // Slim 34x96 barriers leave >= 106px top/bottom perimeter lanes so the 68px dozer never wedges.
      this.obstacles = [
        { id: 'bar-1', x: 390, y: 224, width: 34, height: 96 },
        { id: 'bar-2', x: 590, y: 310, width: 34, height: 96 }
      ];
    } else {
      this.pits = [
        {
          id: 'pit-red',
          x: 795,
          y: 208,
          r: 58,
          captureR: 76,
          colorObj: STAGE3_COLORS.RED,
          label: 'RED PIT'
        },
        {
          id: 'pit-blue',
          x: 795,
          y: 422,
          r: 58,
          captureR: 76,
          colorObj: STAGE3_COLORS.BLUE,
          label: 'BLUE PIT'
        }
      ];
      // Staggered barriers preserve >= 118px clearance from both Stage 3 pits and open perimeter lanes.
      this.obstacles = [
        { id: 'bar-1', x: 405, y: 224, width: 34, height: 96 },
        { id: 'bar-2', x: 585, y: 310, width: 34, height: 96 }
      ];
    }
  }

  _resolveCircleAABB(cx, cy, r, box) {
    const closestX = Math.max(box.x, Math.min(cx, box.x + box.width));
    const closestY = Math.max(box.y, Math.min(cy, box.y + box.height));
    const dx = cx - closestX;
    const dy = cy - closestY;
    const dist = Math.hypot(dx, dy);
    if (dist >= r) return null;
    if (dist > 0.0001) {
      return {
        nx: dx / dist,
        ny: dy / dist,
        overlap: r - dist
      };
    }
    const leftPen = cx - box.x;
    const rightPen = box.x + box.width - cx;
    const topPen = cy - box.y;
    const bottomPen = box.y + box.height - cy;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
    if (minPen === leftPen) return { nx: -1, ny: 0, overlap: r + leftPen };
    if (minPen === rightPen) return { nx: 1, ny: 0, overlap: r + rightPen };
    if (minPen === topPen) return { nx: 0, ny: -1, overlap: r + topPen };
    return { nx: 0, ny: 1, overlap: r + bottomPen };
  }

  _hasStaticClearance(cx, cy, r, pitPad, obsClearance) {
    for (let i = 0; i < this.pits.length; i++) {
      const pit = this.pits[i];
      if (Math.hypot(cx - pit.x, cy - pit.y) < pit.r + r + pitPad) return false;
    }
    for (let i = 0; i < this.obstacles.length; i++) {
      if (this._resolveCircleAABB(cx, cy, obsClearance, this.obstacles[i]) !== null) return false;
    }
    return true;
  }

  _isValidBoulderSpawn(cx, cy, r, placedBoulders) {
    if ((cx < 285 && cy > 295) || cy < 130) return false;
    if (Math.hypot(cx - 320, cy - 380) < 140) return false;
    if (!this._hasStaticClearance(cx, cy, r, 50, 48)) return false;
    for (let i = 0; i < placedBoulders.length; i++) {
      const other = placedBoulders[i];
      if (Math.hypot(cx - other.x, cy - other.y) < 78) return false;
    }
    return true;
  }

  _pickFallbackSpawn(r, placedBoulders) {
    let bestPt = SAFE_FALLBACK_POINTS[0];
    let bestScore = -1;
    for (let i = 0; i < SAFE_FALLBACK_POINTS.length; i++) {
      const pt = SAFE_FALLBACK_POINTS[i];
      if (!this._hasStaticClearance(pt.x, pt.y, r, 24, 36)) continue;

      let minDist = 9999;
      for (let b = 0; b < placedBoulders.length; b++) {
        const d = Math.hypot(pt.x - placedBoulders[b].x, pt.y - placedBoulders[b].y);
        if (d < minDist) minDist = d;
      }
      if (minDist > bestScore) {
        bestScore = minDist;
        bestPt = pt;
      }
    }
    return { x: bestPt.x, y: bestPt.y };
  }

  _getStageInstruction() {
    if (this.level === 1) {
      return 'Push the boulders into the quarry pit!';
    }
    if (this.level === 2) {
      return 'Stage Two! Steer around the yellow barriers to push boulders into the pit!';
    }
    return 'Stage Three! Push red heart boulders into the red pit, and blue drop boulders into the blue pit!';
  }

  _spawnWave(announce) {
    this.dozerX = 320;
    this.dozerY = 380;
    this.dozerHeading = 0;
    this.dozerSpeed = 0;
    this.isReversing = false;
    this.clearedCount = 0;
    this.waveCelebrating = false;

    const count = Math.floor(Math.random() * 6) + 3;
    this.targetGoal = count;

    const colorList = [];
    if (this.level < 3) {
      for (let i = 0; i < count; i++) {
        colorList.push(null);
      }
    } else {
      const redCount = 1 + Math.floor(Math.random() * (count - 1));
      for (let i = 0; i < count; i++) {
        colorList.push(i < redCount ? STAGE3_COLORS.RED : STAGE3_COLORS.BLUE);
      }
      for (let i = colorList.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = colorList[i];
        colorList[i] = colorList[j];
        colorList[j] = tmp;
      }
    }

    const bouldersLayer = this.bouldersLayerEl;
    if (bouldersLayer) {
      bouldersLayer.innerHTML = '';
    }
    this.boulders = [];

    const r = 22;
    for (let i = 0; i < count; i++) {
      let bx = 0;
      let by = 0;
      let found = false;
      for (let attempt = 0; attempt < 120; attempt++) {
        const cx = 105 + Math.random() * 790;
        const cy = 145 + Math.random() * 330;
        if (this._isValidBoulderSpawn(cx, cy, r, this.boulders)) {
          bx = cx;
          by = cy;
          found = true;
          break;
        }
      }
      if (!found) {
        const fb = this._pickFallbackSpawn(r, this.boulders);
        bx = fb.x;
        by = fb.y;
      }

      const colorObj = colorList[i];
      let g = null;
      if (bouldersLayer) {
        g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.innerHTML = this._buildBoulderSvg(colorObj);
        g.setAttribute('transform', 'translate(' + Math.round(bx) + ', ' + Math.round(by) + ')');
        bouldersLayer.appendChild(g);
      }

      this.boulders.push({
        id: 'boulder-' + i,
        x: bx,
        y: by,
        vx: 0,
        vy: 0,
        r: r,
        colorObj: colorObj,
        captured: false,
        el: g
      });
    }

    this._syncDozerDom();
    this._updateHud(false);

    if (announce && this.speech) {
      const msg = this._getStageInstruction();
      this._schedule(() => this.speech.speak(msg), 160);
    }
  }

  _clientToWorld(svgEl, clientX, clientY) {
    if (!svgEl) return { x: 500, y: 280 };
    try {
      const ctm = svgEl.getScreenCTM();
      if (ctm && ctm.a !== 0 && ctm.d !== 0) {
        return {
          x: (clientX - ctm.e) / ctm.a,
          y: (clientY - ctm.f) / ctm.d
        };
      }
    } catch (_) {}
    const rect = svgEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: ((clientX - rect.left) / rect.width) * this.worldWidth,
        y: ((clientY - rect.top) / rect.height) * this.worldHeight
      };
    }
    return { x: 500, y: 280 };
  }

  _updateJoystickFromWorld(worldX, worldY) {
    const dx = worldX - this.joyOriginX;
    const dy = worldY - this.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, this.joyMaxRadius);
    const angle = dist > 0.0001 ? Math.atan2(dy, dx) : 0;

    this.joyKnobX = this.joyOriginX + Math.cos(angle) * clamped;
    this.joyKnobY = this.joyOriginY + Math.sin(angle) * clamped;
    this.joyMag = clamped / this.joyMaxRadius;
    this.joyNormX = dist > 0.0001 ? dx / dist : 0;
    this.joyNormY = dist > 0.0001 ? dy / dist : 0;
    this._syncJoystickDom();
  }

  _syncJoystickDom() {
    if (this.joyKnobEl) {
      this.joyKnobEl.setAttribute(
        'transform',
        'translate(' + Math.round(this.joyKnobX) + ', ' + Math.round(this.joyKnobY) + ')'
      );
    }
    if (this.joyStemEl) {
      this.joyStemEl.setAttribute('x2', String(Math.round(this.joyKnobX)));
      this.joyStemEl.setAttribute('y2', String(Math.round(this.joyKnobY)));
    }
  }

  _bindInputs() {
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];

    const repeatBtn = this.container.querySelector('#bqp-repeat-btn');
    const levelBtn = this.container.querySelector('#bqp-level-btn');
    const stageEl = this.container.querySelector('#bqp-stage');
    const svgEl = this.container.querySelector('#bqp-svg');

    if (repeatBtn) {
      /** Replays the current stage instruction voiceover on tap. */
      const onRepeat = (e) => {
        e.stopPropagation();
        this.audio.playNote(523.25, 0.12);
        this.speech.speak(this._getStageInstruction());
      };
      repeatBtn.addEventListener('pointerdown', onRepeat);
      this.cleanups.push(() => repeatBtn.removeEventListener('pointerdown', onRepeat));
    }

    if (levelBtn) {
      /** Cycles between Stage 1, Stage 2, and Stage 3 and resets the joystick state. */
      const onLevel = (e) => {
        e.stopPropagation();
        this.level = (this.level % 3) + 1;
        this.waveNumber = 1;
        this.joyPointerId = null;
        this.joyActive = false;
        this.joyKnobX = this.joyOriginX;
        this.joyKnobY = this.joyOriginY;
        this.joyNormX = 0;
        this.joyNormY = 0;
        this.joyMag = 0;
        this.isReversing = false;
        this.audio.playSuccessChord();
        this._configureStageLayout();
        this.renderStage();
        this._spawnWave(true);
        this._bindInputs();
      };
      levelBtn.addEventListener('pointerdown', onLevel);
      this.cleanups.push(() => levelBtn.removeEventListener('pointerdown', onLevel));
    }

    /** Captures the primary pointerId inside the bottom-left joystick zone while ignoring palm rests. */
    const onPointerDown = (e) => {
      const topDeadzone = window.innerHeight <= 520 ? 54 : 96;
      if (e.clientY < topDeadzone) return;
      if (this.joyPointerId !== null) return;
      const pt = this._clientToWorld(svgEl, e.clientX, e.clientY);
      if (pt.x <= 260 && pt.y >= 295) {
        this.joyPointerId = e.pointerId;
        this.joyActive = true;
        this._updateJoystickFromWorld(pt.x, pt.y);
      }
    };

    /** Updates virtual joystick deflection exclusively for the latched pointerId. */
    const onPointerMove = (e) => {
      if (this.joyPointerId === null || e.pointerId !== this.joyPointerId) return;
      const pt = this._clientToWorld(svgEl, e.clientX, e.clientY);
      this._updateJoystickFromWorld(pt.x, pt.y);
    };

    /** Releases the latched joystick pointerId and recenters the thumb knob on lift or cancel. */
    const onPointerUp = (e) => {
      if (this.joyPointerId === null || e.pointerId !== this.joyPointerId) return;
      this.joyPointerId = null;
      this.joyActive = false;
      this.joyKnobX = this.joyOriginX;
      this.joyKnobY = this.joyOriginY;
      this.joyNormX = 0;
      this.joyNormY = 0;
      this.joyMag = 0;
      this._syncJoystickDom();
    };

    if (stageEl) {
      stageEl.addEventListener('pointerdown', onPointerDown);
      this.cleanups.push(() => stageEl.removeEventListener('pointerdown', onPointerDown));
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    this.cleanups.push(() => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    });

    /** Tracks arrow and WASD key presses for desktop keyboard steering parity. */
    const onKeyDown = (e) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        this.keysHeld.up = true;
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        this.keysHeld.down = true;
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this.keysHeld.left = true;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this.keysHeld.right = true;
      }
    };

    /** Clears arrow and WASD key flags on release so keyboard steering decays smoothly. */
    const onKeyUp = (e) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') this.keysHeld.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.keysHeld.down = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keysHeld.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keysHeld.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    this.cleanups.push(() => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    });
  }

  _playThrottledThud() {
    const now = performance.now();
    if (now - this.lastThudTime > 280) {
      this.lastThudTime = now;
      this.audio.playGentleThud();
    }
  }

  _wrapAngle(angle) {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  // Projects a point onto segment AB in local space for continuous moldboard collision.
  _closestPointOnSegment(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq <= 0.0001) {
      return { x: ax, y: ay };
    }
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
    return { x: ax + t * abx, y: ay + t * aby };
  }

  _updateDozerKinematics(dt) {
    let dx = 0;
    let dy = 0;
    let mag = 0;

    if (this.joyActive) {
      dx = this.joyNormX;
      dy = this.joyNormY;
      mag = this.joyMag;
    } else {
      const kx = (this.keysHeld.right ? 1 : 0) - (this.keysHeld.left ? 1 : 0);
      const ky = (this.keysHeld.down ? 1 : 0) - (this.keysHeld.up ? 1 : 0);
      const kLen = Math.hypot(kx, ky);
      if (kLen > 0) {
        dx = kx / kLen;
        dy = ky / kLen;
        mag = 1.0;
      }
    }

    // 10-deg hysteresis deadband around the +/-50 deg rear cone prevents gear chatter when backing out.
    const REV_ENTER_RAD = (130 * Math.PI) / 180;
    const REV_EXIT_RAD = (120 * Math.PI) / 180;
    const V_MAX = 215;
    const OMEGA_FWD = 6.0;
    const OMEGA_REV = 3.8;

    if (mag > 0.14) {
      const throttle = Math.max(0, Math.min(1, (mag - 0.14) / 0.86));
      const desiredHeading = Math.atan2(dy, dx);
      const deltaTheta = this._wrapAngle(desiredHeading - this.dozerHeading);
      const absDelta = Math.abs(deltaTheta);

      if (!this.isReversing && absDelta > REV_ENTER_RAD) {
        this.isReversing = true;
      } else if (this.isReversing && absDelta < REV_EXIT_RAD) {
        this.isReversing = false;
      }

      let vTarget = 0;
      if (this.isReversing) {
        const rearDelta = this._wrapAngle(desiredHeading + Math.PI - this.dozerHeading);
        const maxStep = OMEGA_REV * dt;
        const step = Math.max(-maxStep, Math.min(maxStep, rearDelta));
        this.dozerHeading = this._wrapAngle(this.dozerHeading + step);
        vTarget = -throttle * (V_MAX * 0.68) * Math.max(0.35, Math.cos(rearDelta));
      } else {
        const maxStep = OMEGA_FWD * dt;
        const step = Math.max(-maxStep, Math.min(maxStep, deltaTheta));
        this.dozerHeading = this._wrapAngle(this.dozerHeading + step);
        vTarget = throttle * V_MAX * Math.max(0.25, Math.cos(deltaTheta));
      }

      const blend = 1 - Math.exp(-12.0 * dt);
      this.dozerSpeed += (vTarget - this.dozerSpeed) * blend;
    } else {
      this.dozerSpeed *= Math.exp(-9.5 * dt);
      if (Math.abs(this.dozerSpeed) < 4) {
        this.dozerSpeed = 0;
        this.isReversing = false;
      }
    }

    this.dozerX += Math.cos(this.dozerHeading) * this.dozerSpeed * dt;
    this.dozerY += Math.sin(this.dozerHeading) * this.dozerSpeed * dt;
    this.treadOffset = (this.treadOffset + this.dozerSpeed * dt * 0.45) % 24;

    const dozerR = 34;
    this.dozerX = Math.max(this.bounds.minX + dozerR, Math.min(this.bounds.maxX - dozerR, this.dozerX));
    this.dozerY = Math.max(this.bounds.minY + dozerR, Math.min(this.bounds.maxY - dozerR, this.dozerY));

    // Enforce 1:1 collision against the notched bottom-left Operator Control Pad so no phantom wall exists.
    const padMtv = this._resolveCircleAABB(this.dozerX, this.dozerY, dozerR, this.controlPadRect);
    if (padMtv) {
      this.dozerX += padMtv.nx * padMtv.overlap;
      this.dozerY += padMtv.ny * padMtv.overlap;
    }

    for (let i = 0; i < this.pits.length; i++) {
      const pit = this.pits[i];
      const pdx = this.dozerX - pit.x;
      const pdy = this.dozerY - pit.y;
      const pDist = Math.hypot(pdx, pdy);
      const minPitDist = pit.r + 30;
      if (pDist < minPitDist) {
        const nx = pDist > 0.001 ? pdx / pDist : -1;
        const ny = pDist > 0.001 ? pdy / pDist : 0;
        this.dozerX = pit.x + nx * minPitDist;
        this.dozerY = pit.y + ny * minPitDist;
      }
    }

    for (let i = 0; i < this.obstacles.length; i++) {
      const mtv = this._resolveCircleAABB(this.dozerX, this.dozerY, dozerR, this.obstacles[i]);
      if (mtv) {
        this.dozerX += mtv.nx * mtv.overlap;
        this.dozerY += mtv.ny * mtv.overlap;
      }
    }
  }

  _resolveBladeAndBoulderPhysics(dt) {
    const fx = Math.cos(this.dozerHeading);
    const fy = Math.sin(this.dozerHeading);
    const nx = -fy;
    const ny = fx;

    // 3 continuous local-space segments match the rendered SVG U-cup moldboard to prevent sideways kickout.
    const bladeSegments = [
      { ax: 40, ay: -34, bx: 40, by: 34 },
      { ax: 64, ay: -56, bx: 40, by: -34 },
      { ax: 40, ay: 34, bx: 64, by: 56 }
    ];
    const bladeHalfThick = 5;

    // Heavy gravel rolling friction ensures boulders settle promptly when released.
    const decay = Math.exp(-8.5 * dt);
    for (let i = 0; i < this.boulders.length; i++) {
      const b = this.boulders[i];
      if (b.captured) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= decay;
      b.vy *= decay;
      if (Math.hypot(b.vx, b.vy) < 2) {
        b.vx = 0;
        b.vy = 0;
      }
    }

    const subDt = dt / 3;
    const leftBerm = this.bounds.minX + this.bermWidth;
    const rightBerm = this.bounds.maxX - this.bermWidth;
    const topBerm = this.bounds.minY + this.bermWidth;
    const bottomBerm = this.bounds.maxY - this.bermWidth;

    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < this.boulders.length; i++) {
        const b = this.boulders[i];
        if (b.captured) continue;

        const relX = b.x - this.dozerX;
        const relY = b.y - this.dozerY;
        let lx = relX * fx + relY * fy;
        let ly = relX * nx + relY * ny;
        let hitBlade = false;
        const minDist = b.r + bladeHalfThick;

        for (let s = 0; s < bladeSegments.length; s++) {
          const seg = bladeSegments[s];
          const cp = this._closestPointOnSegment(lx, ly, seg.ax, seg.ay, seg.bx, seg.by);
          const sdx = lx - cp.x;
          const sdy = ly - cp.y;
          const dist = Math.hypot(sdx, sdy);
          if (dist < minDist) {
            const lnx = dist > 0.0001 ? sdx / dist : 1;
            const lny = dist > 0.0001 ? sdy / dist : 0;
            const overlap = minDist - dist;
            lx += lnx * overlap;
            ly += lny * overlap;
            hitBlade = true;
          }
        }

        if (hitBlade) {
          b.x = this.dozerX + lx * fx + ly * nx;
          b.y = this.dozerY + lx * fy + ly * ny;
        }

        // Pocket grip damps lateral slip and gently centers boulders during turns so clusters stay cradled.
        const inPocket = hitBlade || (lx >= 36 && lx <= 74 && Math.abs(ly) <= 52);
        if (inPocket && this.dozerSpeed > 8) {
          let vlx = b.vx * fx + b.vy * fy;
          let vly = b.vx * nx + b.vy * ny;
          const pushSpeed = Math.max(88, this.dozerSpeed * 1.06);
          vlx = Math.max(vlx, pushSpeed);
          vly = vly * 0.22 - ly * 1.4;
          b.vx = vlx * fx + vly * nx;
          b.vy = vlx * fy + vly * ny;
        } else if (hitBlade) {
          const pushBack = Math.max(50, Math.abs(this.dozerSpeed) * 0.7);
          b.vx = fx * pushBack;
          b.vy = fy * pushBack;
        }

        const cdx = b.x - this.dozerX;
        const cdy = b.y - this.dozerY;
        const cDist = Math.hypot(cdx, cdy);
        const cMin = b.r + 34;
        if (cDist < cMin) {
          const cnx = cDist > 0.0001 ? cdx / cDist : -fx;
          const cny = cDist > 0.0001 ? cdy / cDist : -fy;
          const cOverlap = cMin - cDist;
          b.x += cnx * cOverlap;
          b.y += cny * cOverlap;
          const bumpSpeed = Math.max(60, Math.abs(this.dozerSpeed) * 0.75);
          b.vx = cnx * bumpSpeed;
          b.vy = cny * bumpSpeed;
        }
      }

      for (let i = 0; i < this.boulders.length; i++) {
        const bi = this.boulders[i];
        if (bi.captured) continue;
        for (let j = i + 1; j < this.boulders.length; j++) {
          const bj = this.boulders[j];
          if (bj.captured) continue;
          const dx = bj.x - bi.x;
          const dy = bj.y - bi.y;
          const dist = Math.hypot(dx, dy);
          const minDist = bi.r + bj.r;
          if (dist < minDist) {
            const pnx = dist > 0.001 ? dx / dist : 1;
            const pny = dist > 0.001 ? dy / dist : 0;
            const halfOverlap = 0.5 * (minDist - dist);
            bi.x -= pnx * halfOverlap;
            bi.y -= pny * halfOverlap;
            bj.x += pnx * halfOverlap;
            bj.y += pny * halfOverlap;

            const rvx = bj.vx - bi.vx;
            const rvy = bj.vy - bi.vy;
            const velAlongNormal = rvx * pnx + rvy * pny;
            if (velAlongNormal < 0) {
              const impulse = -0.82 * velAlongNormal * 0.5;
              bi.vx -= pnx * impulse;
              bi.vy -= pny * impulse;
              bj.vx += pnx * impulse;
              bj.vy += pny * impulse;
            }
          }
        }
      }

      for (let i = 0; i < this.boulders.length; i++) {
        const b = this.boulders[i];
        if (b.captured) continue;

        for (let o = 0; o < this.obstacles.length; o++) {
          const mtv = this._resolveCircleAABB(b.x, b.y, b.r, this.obstacles[o]);
          if (mtv) {
            b.x += mtv.nx * mtv.overlap;
            b.y += mtv.ny * mtv.overlap;
            const vn = b.vx * mtv.nx + b.vy * mtv.ny;
            if (vn < 0) {
              b.vx -= 1.45 * vn * mtv.nx;
              b.vy -= 1.45 * vn * mtv.ny;
            }
            this._playThrottledThud();
          }
        }

        if (b.x < leftBerm) {
          b.vx += (leftBerm - b.x) * 14 * subDt;
        }
        if (b.x > rightBerm) {
          b.vx -= (b.x - rightBerm) * 14 * subDt;
        }
        if (b.y < topBerm) {
          b.vy += (topBerm - b.y) * 14 * subDt;
        }
        if (b.y > bottomBerm) {
          b.vy -= (b.y - bottomBerm) * 14 * subDt;
        }

        // Match notched Operator Control Pad AABB and apply 52px soft repulsion so boulders never pin on the curb.
        const padMtv = this._resolveCircleAABB(b.x, b.y, b.r, this.controlPadRect);
        if (padMtv) {
          b.x += padMtv.nx * padMtv.overlap;
          b.y += padMtv.ny * padMtv.overlap;
        }
        const padRight = this.controlPadRect.x + this.controlPadRect.width;
        const padTop = this.controlPadRect.y;
        if (b.x < padRight + this.bermWidth && b.y > padTop - this.bermWidth) {
          const distRight = Math.max(0, b.x - padRight);
          const distTop = Math.max(0, padTop - b.y);
          if (distRight < this.bermWidth && b.y >= padTop - 6) {
            const push = ((this.bermWidth - distRight) / this.bermWidth) * 190 * subDt;
            b.vx += push;
          }
          if (distTop < this.bermWidth && b.x <= padRight + 6) {
            const push = ((this.bermWidth - distTop) / this.bermWidth) * 190 * subDt;
            b.vy -= push;
          }
        }

        if (b.x < this.bounds.minX + b.r) {
          b.x = this.bounds.minX + b.r;
          if (b.vx < 0) b.vx = -b.vx * 0.5;
        }
        if (b.x > this.bounds.maxX - b.r) {
          b.x = this.bounds.maxX - b.r;
          if (b.vx > 0) b.vx = -b.vx * 0.5;
        }
        if (b.y < this.bounds.minY + b.r) {
          b.y = this.bounds.minY + b.r;
          if (b.vy < 0) b.vy = -b.vy * 0.5;
        }
        if (b.y > this.bounds.maxY - b.r) {
          b.y = this.bounds.maxY - b.r;
          if (b.vy > 0) b.vy = -b.vy * 0.5;
        }
      }
    }
  }

  _spawnPitBurst(cx, cy, colorHex, count) {
    const pLayer = this.particlesLayerEl;
    if (!pLayer) return;

    for (let i = 0; i < count; i++) {
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      const angle = (Math.PI * 2 * i) / count;
      const rad = count > 8 ? 46 : 32;
      const px = cx + Math.cos(angle) * rad;
      const py = cy + Math.sin(angle) * rad;
      circle.setAttribute('cx', String(Math.round(px)));
      circle.setAttribute('cy', String(Math.round(py)));
      circle.setAttribute('r', count > 8 ? '9' : '7');
      circle.setAttribute('fill', colorHex);
      circle.setAttribute('stroke', '#0f172a');
      circle.setAttribute('stroke-width', '2.5');
      pLayer.appendChild(circle);

      this._schedule(() => {
        if (circle.parentNode) circle.parentNode.removeChild(circle);
      }, 360);
    }
  }

  _evaluatePitCaptures() {
    for (let i = 0; i < this.boulders.length; i++) {
      const b = this.boulders[i];
      if (b.captured) continue;

      for (let p = 0; p < this.pits.length; p++) {
        const pit = this.pits[p];
        const dist = Math.hypot(b.x - pit.x, b.y - pit.y);
        if (dist <= pit.captureR) {
          const isMatch =
            this.level < 3 ||
            (b.colorObj && pit.colorObj && b.colorObj.id === pit.colorObj.id);

          if (isMatch) {
            b.captured = true;
            if (b.el && b.el.parentNode) {
              b.el.parentNode.removeChild(b.el);
            }
            const burstColor = pit.colorObj ? pit.colorObj.hex : ZTK_PALETTE.SUN_YELLOW;
            this._spawnPitBurst(pit.x, pit.y, burstColor, 8);

            this.clearedCount += 1;
            const noteHz = PENTATONIC_SCALE[(this.clearedCount - 1) % PENTATONIC_SCALE.length];
            this.audio.playNote(noteHz, 0.18);

            if (this.clearedCount < this.targetGoal) {
              const word = NUMBER_WORDS[this.clearedCount] || String(this.clearedCount);
              this.speech.speak(word + '!');
            }

            this._updateHud(true);

            if (this.clearedCount >= this.targetGoal && !this.waveCelebrating) {
              this.waveCelebrating = true;
              this.waveNumber += 1;
              this.audio.playSuccessChord();
              this._spawnPitBurst(pit.x, pit.y, ZTK_PALETTE.SUN_YELLOW, 12);
              this.speech.speak('Beep-Beep! New load!');
              this._schedule(() => this._spawnWave(false), 1350);
            }
          } else {
            const angle = Math.atan2(315 - pit.y, 480 - pit.x);
            b.x = pit.x + Math.cos(angle) * (pit.captureR + 14);
            b.y = pit.y + Math.sin(angle) * (pit.captureR + 14);
            b.vx = Math.cos(angle) * 110;
            b.vy = Math.sin(angle) * 110;
            this.audio.playGentleThud();

            const now = performance.now();
            if (now - this.lastHintTime > 1600) {
              this.lastHintTime = now;
              this.speech.speak('That one goes in the ' + b.colorObj.label + ' pit!');
            }
          }
          break;
        }
      }
    }
  }

  _buildPitSvg(pit) {
    const rimFill = pit.colorObj ? pit.colorObj.hex : '#78350f';
    const rimTint = pit.colorObj ? pit.colorObj.tint : '#fef9c3';
    const emblemMarkup = pit.colorObj
      ? '<g transform="translate(0, 0)">' +
        ZTK_DUAL_CUES.renderEmblem(pit.colorObj.id, pit.colorObj.textOnFill, 1.35) +
        '</g>'
      : '<circle cx="0" cy="0" r="16" fill="#0f172a" opacity="0.45"/>';

    return (
      '<g transform="translate(' + pit.x + ', ' + pit.y + ')">' +
      '<circle cx="0" cy="0" r="' + pit.captureR + '" fill="none" stroke="' + rimFill + '" stroke-width="4" stroke-dasharray="10 8" opacity="0.75"/>' +
      '<circle cx="0" cy="0" r="' + (pit.r + 10) + '" fill="' + rimFill + '" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="0" cy="0" r="' + pit.r + '" fill="#334155" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="0" cy="0" r="' + Math.round(pit.r * 0.72) + '" fill="#1e293b"/>' +
      '<circle cx="0" cy="0" r="' + Math.round(pit.r * 0.44) + '" fill="' + (pit.colorObj ? pit.colorObj.hex : '#0f172a') + '"/>' +
      emblemMarkup +
      '<rect x="-54" y="' + (pit.r + 14) + '" width="108" height="24" rx="12" fill="' + rimTint + '" stroke="#0f172a" stroke-width="3"/>' +
      '<text x="0" y="' + (pit.r + 31) + '" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a" font-family="system-ui, sans-serif">' +
      pit.label +
      '</text>' +
      '</g>'
    );
  }

  _buildObstacleSvg(obs) {
    const cx = obs.x + obs.width / 2;
    const s1 = obs.y + 18;
    const s2 = obs.y + 42;
    const s3 = obs.y + 66;
    return (
      '<g>' +
      '<rect x="' + obs.x + '" y="' + obs.y + '" width="' + obs.width + '" height="' + obs.height + '" rx="12" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="4"/>' +
      '<line x1="' + (obs.x + 6) + '" y1="' + s1 + '" x2="' + (obs.x + obs.width - 6) + '" y2="' + (s1 + 14) + '" stroke="#0f172a" stroke-width="7" stroke-linecap="round"/>' +
      '<line x1="' + (obs.x + 6) + '" y1="' + s2 + '" x2="' + (obs.x + obs.width - 6) + '" y2="' + (s2 + 14) + '" stroke="#0f172a" stroke-width="7" stroke-linecap="round"/>' +
      '<line x1="' + (obs.x + 6) + '" y1="' + s3 + '" x2="' + (obs.x + obs.width - 6) + '" y2="' + (s3 + 14) + '" stroke="#0f172a" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="' + cx + '" cy="' + (obs.y + 12) + '" r="4" fill="#0f172a"/>' +
      '<circle cx="' + cx + '" cy="' + (obs.y + obs.height - 12) + '" r="4" fill="#0f172a"/>' +
      '</g>'
    );
  }

  _buildBoulderSvg(colorObj) {
    const mainFill = colorObj ? colorObj.hex : '#94a3b8';
    const hiFill = colorObj ? colorObj.tint : '#cbd5e1';
    const emblem = colorObj
      ? ZTK_DUAL_CUES.renderEmblem(colorObj.id, colorObj.textOnFill, 0.85)
      : '<polygon points="-7,-8 4,-11 10,-3 5,7 -8,6" fill="' + hiFill + '" opacity="0.65"/>';

    return (
      '<circle cx="0" cy="0" r="22" fill="' + mainFill + '" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="-5" cy="-6" r="15" fill="none" stroke="' + hiFill + '" stroke-width="2.5" opacity="0.55"/>' +
      emblem
    );
  }

  _buildDozerSvg() {
    return (
      '<rect x="-34" y="-36" width="66" height="14" rx="5" fill="#1e293b" stroke="#0f172a" stroke-width="3.5"/>' +
      '<line id="bqp-tread-left" x1="-28" y1="-29" x2="26" y2="-29" stroke="#64748b" stroke-width="8" stroke-dasharray="6 6" stroke-dashoffset="0"/>' +
      '<rect x="-34" y="22" width="66" height="14" rx="5" fill="#1e293b" stroke="#0f172a" stroke-width="3.5"/>' +
      '<line id="bqp-tread-right" x1="-28" y1="29" x2="26" y2="29" stroke="#64748b" stroke-width="8" stroke-dasharray="6 6" stroke-dashoffset="0"/>' +
      '<line x1="18" y1="-22" x2="44" y2="-28" stroke="#475569" stroke-width="7" stroke-linecap="round"/>' +
      '<line x1="18" y1="22" x2="44" y2="28" stroke="#475569" stroke-width="7" stroke-linecap="round"/>' +
      '<rect x="-30" y="-24" width="60" height="48" rx="10" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="4"/>' +
      '<rect x="-6" y="-16" width="28" height="32" rx="5" fill="#eab308" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="14" cy="-8" r="4" fill="#1e293b"/>' +
      '<rect x="-24" y="-18" width="24" height="36" rx="7" fill="' + ZTK_TINTS.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<circle cx="-12" cy="0" r="9" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="2.5"/>' +
      '<path d="M64 -56 L40 -34 V34 L64 56" fill="none" stroke="#0f172a" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M64 -56 L40 -34 V34 L64 56" fill="none" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
    );
  }

  _buildJoystickSvg() {
    const ox = this.joyOriginX;
    const oy = this.joyOriginY;
    return (
      '<circle cx="' + ox + '" cy="' + oy + '" r="' + this.joyMaxRadius + '" fill="#0f172a" opacity="0.32" stroke="#0f172a" stroke-width="4"/>' +
      '<circle cx="' + ox + '" cy="' + oy + '" r="64" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-dasharray="8 8" opacity="0.55"/>' +
      '<polygon points="' + ox + ',' + (oy - 72) + ' ' + (ox - 10) + ',' + (oy - 58) + ' ' + (ox + 10) + ',' + (oy - 58) + '" fill="#ffffff" opacity="0.75"/>' +
      '<polygon points="' + ox + ',' + (oy + 72) + ' ' + (ox - 10) + ',' + (oy + 58) + ' ' + (ox + 10) + ',' + (oy + 58) + '" fill="#ffffff" opacity="0.75"/>' +
      '<polygon points="' + (ox - 72) + ',' + oy + ' ' + (ox - 58) + ',' + (oy - 10) + ' ' + (ox - 58) + ',' + (oy + 10) + '" fill="#ffffff" opacity="0.75"/>' +
      '<polygon points="' + (ox + 72) + ',' + oy + ' ' + (ox + 58) + ',' + (oy - 10) + ' ' + (ox + 58) + ',' + (oy + 10) + '" fill="#ffffff" opacity="0.75"/>' +
      '<circle cx="' + ox + '" cy="' + oy + '" r="14" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<line id="bqp-joy-stem" x1="' + ox + '" y1="' + oy + '" x2="' + ox + '" y2="' + oy + '" stroke="#334155" stroke-width="14" stroke-linecap="round"/>' +
      '<g id="bqp-joy-knob" transform="translate(' + ox + ', ' + oy + ')">' +
      '<circle cx="0" cy="0" r="39" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="4.5"/>' +
      '<circle cx="0" cy="0" r="24" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>' +
      '<circle cx="-7" cy="-8" r="5" fill="#fef9c3"/>' +
      '</g>'
    );
  }

  /**
   * Renders the notched L-shaped quarry arena, raised Operator Control Pad, pits, obstacles, and dozer DOM.
   */
  renderStage() {
    let levelBtnLabel = '\u2605 Stage 1: Clear Lot';
    if (this.level === 2) {
      levelBtnLabel = '\u2605\u2605 Stage 2: Obstacles';
    } else if (this.level === 3) {
      levelBtnLabel = '\u2605\u2605\u2605 Stage 3: Color Sort';
    }

    let pitsHtml = '';
    for (let i = 0; i < this.pits.length; i++) {
      pitsHtml += this._buildPitSvg(this.pits[i]);
    }

    let obstaclesHtml = '';
    for (let i = 0; i < this.obstacles.length; i++) {
      obstaclesHtml += this._buildObstacleSvg(this.obstacles[i]);
    }

    this.container.innerHTML =
      '<style>' +
      '.bqp-root {' +
      '  width: 100%; height: 100%; position: relative; overflow: hidden;' +
      '  touch-action: none; user-select: none; background: #b48a5a;' +
      '}' +
      '.bqp-top-bar {' +
      '  position: relative; z-index: 40; display: flex; align-items: center;' +
      '  justify-content: center; gap: 14px; padding: 10px 110px 0 110px; flex-wrap: wrap;' +
      '}' +
      '.bqp-btn {' +
      '  min-height: 70px; padding: 6px 20px; border-radius: 999px;' +
      '  background: #ffffff; border: 4px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.05rem; font-weight: 800; color: #0f172a;' +
      '  display: flex; align-items: center; gap: 10px; cursor: pointer;' +
      '}' +
      '.bqp-btn:active { transform: translateY(3px); box-shadow: 0 2px 0 #0f172a; }' +
      '.bqp-level-btn { background: ' + ZTK_TINTS.SUN_YELLOW + '; }' +
      '.bqp-score-pill {' +
      '  min-height: 70px; padding: 6px 22px; border-radius: 999px;' +
      '  background: ' + ZTK_TINTS.TRACTOR_GREEN + '; border: 4px solid #0f172a; box-shadow: 0 5px 0 #0f172a;' +
      '  font-size: 1.25rem; font-weight: 900; color: ' + ZTK_PALETTE.GREEN_TEXT + ';' +
      '  display: flex; align-items: center; gap: 8px; transition: transform 0.15s ease;' +
      '}' +
      '.bqp-score-pill.pop { transform: scale(1.14); background: ' + ZTK_TINTS.SUN_YELLOW + '; color: ' + ZTK_PALETTE.AMBER_TEXT + '; }' +
      '.bqp-world-svg {' +
      '  position: absolute; inset: 0; width: 100%; height: 100%; z-index: 10;' +
      '}' +
      '</style>' +
      '<div class="bqp-root" id="bqp-stage">' +
      '  <div class="bqp-top-bar">' +
      '    <button type="button" class="bqp-btn" id="bqp-repeat-btn">' +
      '      <span style="font-size:1.4rem;">\u266B</span>' +
      '      <span id="bqp-prompt-label">Push Boulders to the Pit!</span>' +
      '    </button>' +
      '    <button type="button" class="bqp-btn bqp-level-btn" id="bqp-level-btn">' +
      levelBtnLabel +
      '    </button>' +
      '    <div class="bqp-score-pill" id="bqp-score-pill">Cleared: ' +
      this.clearedCount +
      ' / ' +
      this.targetGoal +
      ' (\u2605 Wave ' +
      this.waveNumber +
      ')</div>' +
      '  </div>' +
      '  <svg class="bqp-world-svg" id="bqp-svg" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet">' +
      '    <rect x="-500" y="-300" width="2000" height="1160" fill="#b48a5a" />' +
      '    <path d="M 56 88 H 944 Q 964 88 964 108 V 522 Q 964 542 944 542 H 264 Q 244 542 244 522 V 324 Q 244 304 224 304 H 56 Q 36 304 36 284 V 108 Q 36 88 56 88 Z" fill="#78350f" stroke="#0f172a" stroke-width="5" />' +
      '    <path d="M 68 102 H 932 Q 948 102 948 118 V 510 Q 948 526 932 526 H 266 Q 250 526 250 510 V 320 Q 250 303 232 303 H 68 Q 52 303 52 287 V 118 Q 52 102 68 102 Z" fill="#92400e" />' +
      '    <path d="M 82 118 H 918 Q 932 118 932 132 V 498 Q 932 512 918 512 H 268 Q 254 512 254 498 V 318 Q 254 302 238 302 H 82 Q 68 302 68 288 V 132 Q 68 118 82 118 Z" fill="#d6b384" stroke="#0f172a" stroke-width="4" />' +
      '    <line x1="140" y1="210" x2="680" y2="210" stroke="#c29b68" stroke-width="4" stroke-linecap="round" />' +
      '    <line x1="295" y1="315" x2="660" y2="315" stroke="#c29b68" stroke-width="4" stroke-linecap="round" />' +
      '    <line x1="295" y1="420" x2="680" y2="420" stroke="#c29b68" stroke-width="4" stroke-linecap="round" />' +
      '    <path d="M 128 168 H 872 Q 884 168 884 180 V 450 Q 884 462 872 462 H 316 Q 304 462 304 450 V 266 Q 304 252 290 252 H 128 Q 116 252 116 240 V 180 Q 116 168 128 168 Z" fill="none" stroke="#b48a5a" stroke-width="3" stroke-dasharray="10 8" />' +
      '    <g id="bqp-pits-layer">' +
      pitsHtml +
      '    </g>' +
      '    <g id="bqp-obstacles-layer">' +
      obstaclesHtml +
      '    </g>' +
      '    <g id="bqp-boulders-layer"></g>' +
      '    <g id="bqp-dozer-group" transform="translate(' +
      Math.round(this.dozerX) +
      ', ' +
      Math.round(this.dozerY) +
      ') rotate(0)">' +
      this._buildDozerSvg() +
      '    </g>' +
      '    <g id="bqp-particles-layer"></g>' +
      '    <g id="bqp-control-pad-layer">' +
      '      <rect x="24" y="318" width="212" height="224" rx="26" fill="#334155" stroke="#0f172a" stroke-width="5" />' +
      '      <rect x="34" y="328" width="192" height="204" rx="20" fill="#1e293b" stroke="#475569" stroke-width="2.5" />' +
      '      <circle cx="48" cy="342" r="5" fill="#64748b" />' +
      '      <circle cx="212" cy="342" r="5" fill="#64748b" />' +
      '      <circle cx="48" cy="518" r="5" fill="#64748b" />' +
      '      <circle cx="212" cy="518" r="5" fill="#64748b" />' +
      '    </g>' +
      '    <g id="bqp-joystick-layer">' +
      this._buildJoystickSvg() +
      '    </g>' +
      '  </svg>' +
      '</div>';

    this.dozerEl = this.container.querySelector('#bqp-dozer-group');
    this.treadLeftEl = this.container.querySelector('#bqp-tread-left');
    this.treadRightEl = this.container.querySelector('#bqp-tread-right');
    this.joyKnobEl = this.container.querySelector('#bqp-joy-knob');
    this.joyStemEl = this.container.querySelector('#bqp-joy-stem');
    this.scorePillEl = this.container.querySelector('#bqp-score-pill');
    this.bouldersLayerEl = this.container.querySelector('#bqp-boulders-layer');
    this.particlesLayerEl = this.container.querySelector('#bqp-particles-layer');
  }

  _updateHud(popAnim) {
    const scorePill = this.scorePillEl;
    if (scorePill) {
      scorePill.textContent =
        'Cleared: ' +
        this.clearedCount +
        ' / ' +
        this.targetGoal +
        ' (\u2605 Wave ' +
        this.waveNumber +
        ')';
      scorePill.classList.remove('pop');
      if (popAnim) {
        scorePill.classList.add('pop');
        this._schedule(() => scorePill.classList.remove('pop'), 220);
      }
    }
  }

  _syncDozerDom() {
    if (this.dozerEl) {
      const deg = (this.dozerHeading * 180) / Math.PI;
      this.dozerEl.setAttribute(
        'transform',
        'translate(' +
          this.dozerX.toFixed(1) +
          ', ' +
          this.dozerY.toFixed(1) +
          ') rotate(' +
          deg.toFixed(1) +
          ')'
      );
    }
    const offsetStr = String((-this.treadOffset).toFixed(1));
    if (this.treadLeftEl) this.treadLeftEl.setAttribute('stroke-dashoffset', offsetStr);
    if (this.treadRightEl) this.treadRightEl.setAttribute('stroke-dashoffset', offsetStr);
  }

  _syncBouldersDom() {
    for (let i = 0; i < this.boulders.length; i++) {
      const b = this.boulders[i];
      if (!b.captured && b.el) {
        b.el.setAttribute(
          'transform',
          'translate(' + b.x.toFixed(1) + ', ' + b.y.toFixed(1) + ')'
        );
      }
    }
  }

  _loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this._updateDozerKinematics(dt);
    this._resolveBladeAndBoulderPhysics(dt);
    this._evaluatePitCaptures();

    this._syncDozerDom();
    this._syncBouldersDom();

    this.rafId = requestAnimationFrame(this._boundLoop);
  }
}
