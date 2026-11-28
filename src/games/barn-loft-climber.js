/**
 * @file src/games/barn-loft-climber.js
 * @description K-06 Barn Loft Climber non-punitive vertical platformer in a unified 1000x560 inline SVG world.
 */

import { ZTK_PALETTE, ZTK_TINTS, ZTK_TEXT_ON_FILL } from '../palette.js';

const WORLD_W = 1000;
const WORLD_H = 560;
const SHAFT_LEFT = 110;
const SHAFT_RIGHT = 890;
const SHAFT_W = 780;
const FLOOR_WORLD_Y = 470;
const SAFETY_NET_SCREEN_Y = 514;
const SAFETY_NET_TRIGGER_OFFSET = 506;
const GRAVITY = 1180;
const JUMP_VY = -620;
const SAFETY_BOUNCE_VY = -590;
const CAT_MAX_VX = 340;
const STEP_DY_MIN = 78;
const STEP_DY_MAX = 108;
const MAX_DX_STAGE1 = 255;
const MAX_DX_STAGE2 = 235;
const PLAT_W_STAGE1_MIN = 190;
const PLAT_W_STAGE1_MAX = 230;
const PLAT_W_STAGE2_MIN = 124;
const PLAT_W_STAGE2_MAX = 156;
const CUPOLA_INTERVAL = 15;
const CUPOLA_W = 740;
const CUPOLA_X = 500;
const JUMP_BUFFER_MS = 150;
const COYOTE_TIME_MS = 120;
const INVULN_MS = 750;
const PENTATONIC_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const CRITTER_KINDS = ['chicken', 'mouse', 'owl'];

const NUMBER_WORDS = [
  'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty',
  'Twenty-one', 'Twenty-two', 'Twenty-three', 'Twenty-four', 'Twenty-five',
  'Twenty-six', 'Twenty-seven', 'Twenty-eight', 'Twenty-nine', 'Thirty',
  'Thirty-five', 'Forty', 'Forty-five', 'Fifty'
];

/**
 * Constrains a numeric value to an inclusive [min, max] range for shaft and input bounds.
 * @param {number} val Input value to clamp.
 * @param {number} min Lower bound.
 * @param {number} max Upper bound.
 * @returns {number} Clamped value.
 */
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Converts a platform or cupola count into a toddler-friendly spoken word string.
 * @param {number} n Non-negative integer count.
 * @returns {string} Spoken number word or numeral fallback.
 */
function numberToSpoken(n) {
  if (n >= 0 && n <= 30) {
    return NUMBER_WORDS[n];
  }
  return String(n);
}

/**
 * Action & Physics vertical barn-loft platformer with Stage 1 auto-bounce and Stage 2 bilateral jump controls.
 */
export default class BarnLoftClimberGame {
  constructor() {
    this.containerEl = null;
    this.audio = null;
    this.speech = null;
    this.stage = 1;
    this.score = 0;
    this.bestScore = 0;
    this.highestPlatformIndex = 0;
    this.cameraY = 0;
    this.targetCameraY = 0;
    this.renderedBiome = -1;
    this.cat = null;
    this.platforms = [];
    this.stars = [];
    this.critters = [];
    this.particles = [];
    this.nextPlatformIndex = 0;
    this.highestGeneratedY = FLOOR_WORLD_Y;
    this.movePointerId = null;
    this.slidePointerId = null;
    this.jumpPointerId = null;
    this.moveDir = 0;
    this.slideTargetX = null;
    this.keys = { left: false, right: false };
    this.rafId = null;
    this.lastTime = 0;
    this.lastSpokenAt = 0;
    this.netSquashMs = 0;
    this.unmounted = false;
    this._cleanupFns = [];
  }

  /**
   * Mounts the game SVG stage, binds bilateral multi-touch handlers, and starts the physics loop.
   * @param {HTMLElement} containerEl Host stage container element.
   * @param {object} audioApi Shared Web Audio synthesizer instance.
   * @param {object} speechApi Shared Web Speech synthesis wrapper.
   */
  mount(containerEl, audioApi, speechApi) {
    this.containerEl = containerEl;
    this.audio = audioApi;
    this.speech = speechApi;
    this.unmounted = false;

    this._renderDom();
    this._bindEvents();
    this._syncStageUi();
    this._resetWorld();
    this._speakStagePrompt(false);

    this.lastTime = performance.now();
    /**
     * Advances one clamped physics and SVG render frame while respecting unmount cancellation.
     * @param {number} now High-resolution timestamp in milliseconds.
     */
    const tick = (now) => {
      if (this.unmounted) return;
      const dt = Math.min(0.04, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this._stepPhysics(dt, now);
      this._render(now);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  /**
   * Cancels animation frames, detaches listeners, stops speech, and clears stage DOM on exit.
   */
  unmount() {
    this.unmounted = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (let i = 0; i < this._cleanupFns.length; i++) {
      this._cleanupFns[i]();
    }
    this._cleanupFns = [];
    if (this.speech) {
      this.speech.cancel();
    }
    if (this.containerEl) {
      this.containerEl.innerHTML = '';
    }
  }

  _renderDom() {
    this.containerEl.innerHTML =
      '<style>' +
      '#blc-root {' +
      '  position: relative;' +
      '  width: 100%;' +
      '  height: 100%;' +
      '  overflow: hidden;' +
      '  background: #78350f;' +
      '  user-select: none;' +
      '  -webkit-user-select: none;' +
      '  touch-action: none;' +
      '  font-family: system-ui, -apple-system, sans-serif;' +
      '}' +
      '.blc-top-bar {' +
      '  position: absolute;' +
      '  top: 0;' +
      '  left: 0;' +
      '  right: 0;' +
      '  padding: 12px 108px 0 108px;' +
      '  display: flex;' +
      '  justify-content: space-between;' +
      '  align-items: center;' +
      '  gap: 10px;' +
      '  z-index: 25;' +
      '  pointer-events: none;' +
      '}' +
      '.blc-hud-group {' +
      '  display: flex;' +
      '  align-items: center;' +
      '  gap: 10px;' +
      '  pointer-events: auto;' +
      '}' +
      '.blc-btn, .blc-level-btn {' +
      '  min-height: 54px;' +
      '  padding: 8px 18px;' +
      '  border-radius: 16px;' +
      '  border: 3.5px solid ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '  font-size: 1.05rem;' +
      '  font-weight: 900;' +
      '  cursor: pointer;' +
      '  box-shadow: 0 4px 0 ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '  display: inline-flex;' +
      '  align-items: center;' +
      '  justify-content: center;' +
      '}' +
      '.blc-btn {' +
      '  background: ' + ZTK_PALETTE.SUN_YELLOW + ';' +
      '  color: ' + ZTK_TEXT_ON_FILL.SUN_YELLOW + ';' +
      '}' +
      '.blc-btn:active, .blc-level-btn:active {' +
      '  transform: translateY(2px);' +
      '  box-shadow: 0 2px 0 ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '}' +
      '.blc-score-pill, .blc-best-pill {' +
      '  min-height: 48px;' +
      '  padding: 6px 16px;' +
      '  border-radius: 999px;' +
      '  border: 3.5px solid ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '  font-size: 1.08rem;' +
      '  font-weight: 900;' +
      '  color: ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '  display: inline-flex;' +
      '  align-items: center;' +
      '  box-shadow: 0 3px 0 rgba(15, 23, 42, 0.25);' +
      '}' +
      '.blc-score-pill {' +
      '  background: ' + ZTK_PALETTE.SURFACE + ';' +
      '}' +
      '.blc-best-pill {' +
      '  background: ' + ZTK_TINTS.SUN_YELLOW + ';' +
      '}' +
      '#blc-svg {' +
      '  width: 100%;' +
      '  height: 100%;' +
      '  display: block;' +
      '}' +
      '.blc-rocker {' +
      '  position: absolute;' +
      '  left: 18px;' +
      '  bottom: 16px;' +
      '  width: 220px;' +
      '  height: 110px;' +
      '  border-radius: 24px;' +
      '  border: 4px solid ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '  background: ' + ZTK_PALETTE.SURFACE + ';' +
      '  box-shadow: 0 6px 0 ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '  display: flex;' +
      '  overflow: hidden;' +
      '  z-index: 30;' +
      '  touch-action: none;' +
      '}' +
      '.blc-rocker-half {' +
      '  flex: 1;' +
      '  display: flex;' +
      '  align-items: center;' +
      '  justify-content: center;' +
      '  font-size: 2.3rem;' +
      '  font-weight: 900;' +
      '  color: ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '  background: ' + ZTK_PALETTE.SURFACE + ';' +
      '  pointer-events: none;' +
      '}' +
      '.blc-rocker-half + .blc-rocker-half {' +
      '  border-left: 3.5px solid ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '}' +
      '.blc-rocker-half.is-active {' +
      '  background: ' + ZTK_PALETTE.SUN_YELLOW + ';' +
      '}' +
      '.blc-jump-btn {' +
      '  position: absolute;' +
      '  right: 18px;' +
      '  bottom: 16px;' +
      '  width: 134px;' +
      '  height: 124px;' +
      '  border-radius: 26px;' +
      '  border: 4px solid ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '  background: ' + ZTK_PALETTE.TRACTOR_GREEN + ';' +
      '  color: ' + ZTK_TEXT_ON_FILL.TRACTOR_GREEN + ';' +
      '  box-shadow: 0 6px 0 ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '  display: none;' +
      '  flex-direction: column;' +
      '  align-items: center;' +
      '  justify-content: center;' +
      '  font-size: 1.35rem;' +
      '  font-weight: 900;' +
      '  line-height: 1.15;' +
      '  z-index: 30;' +
      '  cursor: pointer;' +
      '  touch-action: none;' +
      '}' +
      '.blc-jump-btn.is-active {' +
      '  transform: translateY(3px);' +
      '  box-shadow: 0 3px 0 ' + ZTK_PALETTE.INK_OUTLINE + ';' +
      '  background: ' + ZTK_PALETTE.SUN_YELLOW + ';' +
      '}' +
      '@media (max-height: 520px) {' +
      '  .blc-rocker {' +
      '    width: 184px;' +
      '    height: 96px;' +
      '    left: 14px;' +
      '    bottom: 12px;' +
      '  }' +
      '  .blc-rocker-half {' +
      '    font-size: 1.95rem;' +
      '  }' +
      '  .blc-jump-btn {' +
      '    width: 112px;' +
      '    height: 96px;' +
      '    right: 14px;' +
      '    bottom: 12px;' +
      '    font-size: 1.15rem;' +
      '  }' +
      '}' +
      '</style>' +
      '<div id="blc-root">' +
      '  <div class="blc-top-bar">' +
      '    <div class="blc-hud-group">' +
      '      <button type="button" id="blc-repeat-btn" class="blc-btn">\u266B Hear Hint</button>' +
      '      <button type="button" id="blc-level-btn" class="blc-level-btn"></button>' +
      '    </div>' +
      '    <div class="blc-hud-group">' +
      '      <div id="blc-score-pill" class="blc-score-pill">Rafters: 0</div>' +
      '      <div id="blc-best-pill" class="blc-best-pill">Best: 0</div>' +
      '    </div>' +
      '  </div>' +
      '  <svg id="blc-svg" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet">' +
      '    <g id="blc-backdrop-layer"></g>' +
      '    <g id="blc-walls-layer"></g>' +
      '    <g id="blc-platforms-layer"></g>' +
      '    <g id="blc-items-layer"></g>' +
      '    <g id="blc-safety-net-layer"></g>' +
      '    <g id="blc-cat-layer"></g>' +
      '    <g id="blc-fx-layer"></g>' +
      '  </svg>' +
      '  <div id="blc-rocker" class="blc-rocker" role="group" aria-label="Move Left or Right">' +
      '    <div id="blc-rocker-left" class="blc-rocker-half">\u25C0</div>' +
      '    <div id="blc-rocker-right" class="blc-rocker-half">\u25B6</div>' +
      '  </div>' +
      '  <button type="button" id="blc-jump-btn" class="blc-jump-btn">\u25B2<br/>JUMP</button>' +
      '</div>';

    this.svgEl = this.containerEl.querySelector('#blc-svg');
    this.backdropLayer = this.containerEl.querySelector('#blc-backdrop-layer');
    this.wallsLayer = this.containerEl.querySelector('#blc-walls-layer');
    this.platformsLayer = this.containerEl.querySelector('#blc-platforms-layer');
    this.itemsLayer = this.containerEl.querySelector('#blc-items-layer');
    this.safetyNetLayer = this.containerEl.querySelector('#blc-safety-net-layer');
    this.catLayer = this.containerEl.querySelector('#blc-cat-layer');
    this.fxLayer = this.containerEl.querySelector('#blc-fx-layer');
    this.repeatBtn = this.containerEl.querySelector('#blc-repeat-btn');
    this.levelBtn = this.containerEl.querySelector('#blc-level-btn');
    this.scorePill = this.containerEl.querySelector('#blc-score-pill');
    this.bestPill = this.containerEl.querySelector('#blc-best-pill');
    this.rockerEl = this.containerEl.querySelector('#blc-rocker');
    this.rockerLeftEl = this.containerEl.querySelector('#blc-rocker-left');
    this.rockerRightEl = this.containerEl.querySelector('#blc-rocker-right');
    this.jumpBtn = this.containerEl.querySelector('#blc-jump-btn');
  }

  _bindEvents() {
    /**
     * Replays the spoken instruction for the active stage when the Hear Hint button is tapped.
     */
    const onRepeat = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.audio.unlock();
      this._speakStagePrompt(true);
    };

    /**
     * Toggles between Stage 1 (Auto-Bounce) and Stage 2 (Jump & Critters) and clears active pointer latches.
     */
    const onLevelToggle = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.audio.unlock();
      this.stage = this.stage === 1 ? 2 : 1;
      this.movePointerId = null;
      this.slidePointerId = null;
      this.jumpPointerId = null;
      this.moveDir = 0;
      this.slideTargetX = null;
      this._syncRockerVisuals();
      this.jumpBtn.classList.remove('is-active');
      this._syncStageUi();
      this._resetWorld();
      this.audio.playSuccessChord();
      this._speakStagePrompt(true);
    };

    /**
     * Latches movePointerId on the bottom-left rocker pad so bilateral thumb input stays isolated from jump taps.
     */
    const onRockerDown = (e) => {
      if (this.movePointerId !== null) return;
      e.preventDefault();
      e.stopPropagation();
      this.audio.unlock();
      this.movePointerId = e.pointerId;
      this.slideTargetX = null;
      try {
        this.rockerEl.setPointerCapture(e.pointerId);
      } catch (_) {}
      this._updateRockerDir(e.clientX);
    };

    /**
     * Updates horizontal rocker direction continuously as the latched thumb slides across the pad centerline.
     */
    const onRockerMove = (e) => {
      if (e.pointerId !== this.movePointerId) return;
      e.preventDefault();
      this._updateRockerDir(e.clientX);
    };

    /**
     * Releases movePointerId and centers horizontal steering when the rocker thumb lifts or cancels.
     */
    const onRockerUp = (e) => {
      if (e.pointerId !== this.movePointerId) return;
      this.movePointerId = null;
      this.moveDir = 0;
      this._syncRockerVisuals();
    };

    /**
     * Latches jumpPointerId independently on the Stage 2 JUMP button and arms the 150ms jump buffer.
     */
    const onJumpDown = (e) => {
      if (this.stage !== 2 || this.jumpPointerId !== null) return;
      e.preventDefault();
      e.stopPropagation();
      this.audio.unlock();
      this.jumpPointerId = e.pointerId;
      this.jumpBtn.classList.add('is-active');
      if (this.cat) {
        this.cat.jumpBufferMs = JUMP_BUFFER_MS;
      }
      try {
        this.jumpBtn.setPointerCapture(e.pointerId);
      } catch (_) {}
    };

    /**
     * Releases jumpPointerId when the right-thumb jump contact lifts or cancels.
     */
    const onJumpUp = (e) => {
      if (e.pointerId !== this.jumpPointerId) return;
      this.jumpPointerId = null;
      this.jumpBtn.classList.remove('is-active');
    };

    /**
     * Latches slidePointerId on the Stage 1 SVG stage for direct-touch horizontal steering.
     */
    const onSvgDown = (e) => {
      if (this.stage !== 1 || this.slidePointerId !== null || this.movePointerId !== null) return;
      this.audio.unlock();
      this.slidePointerId = e.pointerId;
      this.slideTargetX = this._clientXToWorldX(e.clientX);
    };

    /**
     * Tracks the Stage 1 slide pointer in SVG world coordinates while ignoring secondary palm touches.
     */
    const onSvgMove = (e) => {
      if (this.stage !== 1 || e.pointerId !== this.slidePointerId) return;
      this.slideTargetX = this._clientXToWorldX(e.clientX);
    };

    /**
     * Clears Stage 1 slide steering when the latched stage pointer lifts or cancels.
     */
    const onSvgUp = (e) => {
      if (e.pointerId !== this.slidePointerId) return;
      this.slidePointerId = null;
      this.slideTargetX = null;
    };

    /**
     * Maps desktop arrow, WASD, and Space keys to horizontal movement and Stage 2 jump buffering.
     */
    const onKeyDown = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.keys.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.keys.right = true;
      } else if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && this.stage === 2 && this.cat) {
        this.cat.jumpBufferMs = JUMP_BUFFER_MS;
      }
    };

    /**
     * Clears desktop directional key flags on release so keyboard steering stops cleanly.
     */
    const onKeyUp = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.keys.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.keys.right = false;
      }
    };

    this.repeatBtn.addEventListener('click', onRepeat);
    this.levelBtn.addEventListener('click', onLevelToggle);
    this.rockerEl.addEventListener('pointerdown', onRockerDown);
    this.rockerEl.addEventListener('pointermove', onRockerMove);
    this.rockerEl.addEventListener('pointerup', onRockerUp);
    this.rockerEl.addEventListener('pointercancel', onRockerUp);
    this.jumpBtn.addEventListener('pointerdown', onJumpDown);
    this.jumpBtn.addEventListener('pointerup', onJumpUp);
    this.jumpBtn.addEventListener('pointercancel', onJumpUp);
    this.svgEl.addEventListener('pointerdown', onSvgDown);
    this.svgEl.addEventListener('pointermove', onSvgMove);
    this.svgEl.addEventListener('pointerup', onSvgUp);
    this.svgEl.addEventListener('pointercancel', onSvgUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    this._cleanupFns.push(() => {
      this.repeatBtn.removeEventListener('click', onRepeat);
      this.levelBtn.removeEventListener('click', onLevelToggle);
      this.rockerEl.removeEventListener('pointerdown', onRockerDown);
      this.rockerEl.removeEventListener('pointermove', onRockerMove);
      this.rockerEl.removeEventListener('pointerup', onRockerUp);
      this.rockerEl.removeEventListener('pointercancel', onRockerUp);
      this.jumpBtn.removeEventListener('pointerdown', onJumpDown);
      this.jumpBtn.removeEventListener('pointerup', onJumpUp);
      this.jumpBtn.removeEventListener('pointercancel', onJumpUp);
      this.svgEl.removeEventListener('pointerdown', onSvgDown);
      this.svgEl.removeEventListener('pointermove', onSvgMove);
      this.svgEl.removeEventListener('pointerup', onSvgUp);
      this.svgEl.removeEventListener('pointercancel', onSvgUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    });
  }

  _updateRockerDir(clientX) {
    const rect = this.rockerEl.getBoundingClientRect();
    const midX = rect.left + rect.width * 0.5;
    this.moveDir = clientX < midX ? -1 : 1;
    this._syncRockerVisuals();
  }

  _syncRockerVisuals() {
    this.rockerLeftEl.classList.toggle('is-active', this.moveDir < 0);
    this.rockerRightEl.classList.toggle('is-active', this.moveDir > 0);
  }

  _clientXToWorldX(clientX) {
    try {
      const ctm = this.svgEl.getScreenCTM();
      if (ctm) {
        const pt = this.svgEl.createSVGPoint();
        pt.x = clientX;
        pt.y = 280;
        const worldPt = pt.matrixTransform(ctm.inverse());
        return clamp(worldPt.x, 145, 855);
      }
    } catch (_) {}
    const rect = this.svgEl.getBoundingClientRect();
    if (!rect.width) return 500;
    const norm = (clientX - rect.left) / rect.width;
    return clamp(norm * WORLD_W, 145, 855);
  }

  _syncStageUi() {
    if (this.stage === 1) {
      this.levelBtn.textContent = '\u2605 Stage 1: Auto-Bounce';
      this.levelBtn.style.background = ZTK_PALETTE.SKY_BLUE;
      this.levelBtn.style.color = ZTK_TEXT_ON_FILL.SKY_BLUE;
      this.jumpBtn.style.display = 'none';
    } else {
      this.levelBtn.textContent = '\u2605\u2605 Stage 2: Jump & Critters';
      this.levelBtn.style.background = ZTK_PALETTE.PLUM_PURPLE;
      this.levelBtn.style.color = ZTK_TEXT_ON_FILL.PLUM_PURPLE;
      this.jumpBtn.style.display = 'flex';
    }
  }

  _speakStagePrompt(force) {
    if (!this.speech) return;
    if (force) {
      this.speech.cancel();
    }
    if (this.stage === 1) {
      this.speech.speak('Help the barn cat bounce up to the cupola loft! Slide or tap the arrows to steer onto the hay bales.');
    } else {
      this.speech.speak('Stage Two! Use the arrows to move and tap the green Jump button to leap past the barn critters and catch golden stars!');
    }
  }

  _updateScoreHud() {
    this.scorePill.textContent = 'Rafters: ' + this.score;
    this.bestPill.textContent = 'Best: ' + this.bestScore;
  }

  _resetWorld() {
    this.score = 0;
    this.highestPlatformIndex = 0;
    this.cameraY = 0;
    this.targetCameraY = 0;
    this.renderedBiome = -1;
    this.platforms = [];
    this.stars = [];
    this.critters = [];
    this.particles = [];
    this.nextPlatformIndex = 1;
    this.highestGeneratedY = FLOOR_WORLD_Y;
    this.netSquashMs = 0;

    const baseFloor = {
      index: 0,
      x: CUPOLA_X,
      worldY: FLOOR_WORLD_Y,
      w: CUPOLA_W,
      type: 'floor',
      vx: 0,
      cupolaNum: 0,
      celebrated: true
    };
    this.platforms.push(baseFloor);

    this.cat = {
      x: CUPOLA_X,
      worldY: FLOOR_WORLD_Y,
      vx: 0,
      vy: this.stage === 1 ? JUMP_VY : 0,
      facing: 1,
      isGrounded: this.stage === 2,
      groundedPlatform: this.stage === 2 ? baseFloor : null,
      jumpBufferMs: 0,
      coyoteMs: this.stage === 2 ? COYOTE_TIME_MS : 0,
      invulnMs: 0,
      squashMode: 'none',
      squashMs: 0
    };

    while (this.platforms.length < 16) {
      this._generateNextPlatform();
    }
    this._updateScoreHud();
  }

  // Bound vertical step <= 0.66 * H_max and clamp horizontal span so every generated rafter is reachable.
  _generateNextPlatform() {
    const k = this.nextPlatformIndex++;
    const dy = STEP_DY_MIN + Math.random() * (STEP_DY_MAX - STEP_DY_MIN);
    const worldY = this.highestGeneratedY - dy;
    this.highestGeneratedY = worldY;

    if (k % CUPOLA_INTERVAL === 0) {
      this.platforms.push({
        index: k,
        x: CUPOLA_X,
        worldY: worldY,
        w: CUPOLA_W,
        type: 'cupola',
        vx: 0,
        cupolaNum: Math.floor(k / CUPOLA_INTERVAL),
        celebrated: false
      });
      return;
    }

    const minW = this.stage === 1 ? PLAT_W_STAGE1_MIN : PLAT_W_STAGE2_MIN;
    const maxW = this.stage === 1 ? PLAT_W_STAGE1_MAX : PLAT_W_STAGE2_MAX;
    const w = Math.round(minW + Math.random() * (maxW - minW));
    const maxDx = this.stage === 1 ? MAX_DX_STAGE1 : MAX_DX_STAGE2;
    const prevPlat = this.platforms[this.platforms.length - 1];
    const prevX = prevPlat ? prevPlat.x : CUPOLA_X;

    const minX = SHAFT_LEFT + w * 0.5 + 14;
    const maxX = SHAFT_RIGHT - w * 0.5 - 14;
    let dir = (k % 2 === 1) ? -1 : 1;
    if (prevX - minX < 130) dir = 1;
    if (maxX - prevX < 130) dir = -1;
    const stepMag = 85 + Math.random() * (maxDx - 85);
    const x = clamp(Math.round(prevX + dir * stepMag), minX, maxX);

    let type = (k % 2 === 0) ? 'hay' : 'rafter';
    let vx = 0;
    if (this.stage === 2 && k % 4 === 2) {
      type = 'pulley';
      vx = (Math.random() < 0.5 ? -1 : 1) * (54 + Math.random() * 22);
    }

    const plat = {
      index: k,
      x: x,
      worldY: worldY,
      w: w,
      type: type,
      vx: vx,
      cupolaNum: 0,
      celebrated: false
    };
    this.platforms.push(plat);

    if (this.stage === 2 && k % 3 === 0) {
      this.stars.push({
        plat: plat,
        offsetX: 0,
        worldY: worldY - 58,
        collected: false
      });
    }

    if (this.stage === 2 && k >= 5 && k % 4 === 1 && type !== 'pulley') {
      const kind = CRITTER_KINDS[k % CRITTER_KINDS.length];
      this.critters.push({
        plat: plat,
        kind: kind,
        localX: 0,
        vx: (Math.random() < 0.5 ? -1 : 1) * (46 + Math.random() * 26),
        facing: 1
      });
    }
  }

  // Check previous-to-current foot crossing (vy >= 0) for one-way landings and carry cat.x on moving pulley beams.
  _stepPhysics(dt, now) {
    const cat = this.cat;
    const dtMs = dt * 1000;

    if (cat.jumpBufferMs > 0) cat.jumpBufferMs = Math.max(0, cat.jumpBufferMs - dtMs);
    if (cat.coyoteMs > 0) cat.coyoteMs = Math.max(0, cat.coyoteMs - dtMs);
    if (cat.invulnMs > 0) cat.invulnMs = Math.max(0, cat.invulnMs - dtMs);
    if (cat.squashMs > 0) cat.squashMs = Math.max(0, cat.squashMs - dtMs);
    if (this.netSquashMs > 0) this.netSquashMs = Math.max(0, this.netSquashMs - dtMs);

    for (let i = 0; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      if (p.vx !== 0) {
        const minX = SHAFT_LEFT + p.w * 0.5 + 16;
        const maxX = SHAFT_RIGHT - p.w * 0.5 - 16;
        p.x += p.vx * dt;
        if (p.x <= minX) {
          p.x = minX;
          p.vx = Math.abs(p.vx);
        } else if (p.x >= maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx);
        }
      }
    }

    for (let i = 0; i < this.critters.length; i++) {
      const c = this.critters[i];
      const maxLocal = Math.max(18, c.plat.w * 0.5 - 22);
      c.localX += c.vx * dt;
      if (c.localX <= -maxLocal) {
        c.localX = -maxLocal;
        c.vx = Math.abs(c.vx);
      } else if (c.localX >= maxLocal) {
        c.localX = maxLocal;
        c.vx = -Math.abs(c.vx);
      }
      c.facing = c.vx >= 0 ? 1 : -1;
    }

    let inputDir = this.moveDir;
    if (inputDir === 0) {
      if (this.keys.left && !this.keys.right) inputDir = -1;
      else if (this.keys.right && !this.keys.left) inputDir = 1;
    }

    if (inputDir !== 0) {
      cat.vx = inputDir * CAT_MAX_VX;
      cat.facing = inputDir;
    } else if (this.stage === 1 && this.slideTargetX !== null) {
      const diff = this.slideTargetX - cat.x;
      cat.vx = clamp(diff * 7.5, -CAT_MAX_VX, CAT_MAX_VX);
      if (Math.abs(diff) > 6) {
        cat.facing = diff > 0 ? 1 : -1;
      }
    } else {
      cat.vx *= Math.exp(-14 * dt);
    }

    cat.x = clamp(cat.x + cat.vx * dt, SHAFT_LEFT + 28, SHAFT_RIGHT - 28);

    if (this.stage === 2 && cat.isGrounded && cat.groundedPlatform) {
      const gp = cat.groundedPlatform;
      if (gp.vx !== 0) {
        cat.x = clamp(cat.x + gp.vx * dt, SHAFT_LEFT + 28, SHAFT_RIGHT - 28);
      }
      if (cat.x + 22 < gp.x - gp.w * 0.5 || cat.x - 22 > gp.x + gp.w * 0.5) {
        cat.isGrounded = false;
        cat.groundedPlatform = null;
        cat.coyoteMs = COYOTE_TIME_MS;
      } else {
        cat.worldY = gp.worldY;
      }
    }

    if (this.stage === 2 && cat.jumpBufferMs > 0 && (cat.isGrounded || cat.coyoteMs > 0)) {
      cat.vy = JUMP_VY;
      cat.isGrounded = false;
      cat.groundedPlatform = null;
      cat.jumpBufferMs = 0;
      cat.coyoteMs = 0;
      cat.squashMode = 'stretch';
      cat.squashMs = 110;
      this.audio.playNote(440.0, 0.11, 'triangle', 0.14);
    }

    if (!cat.isGrounded) {
      const prevFootY = cat.worldY;
      cat.vy = Math.min(820, cat.vy + GRAVITY * dt);
      cat.worldY += cat.vy * dt;
      const nextFootY = cat.worldY;

      if (cat.vy >= 0) {
        for (let i = 0; i < this.platforms.length; i++) {
          const p = this.platforms[i];
          if (
            prevFootY <= p.worldY + 12 &&
            nextFootY >= p.worldY - 6 &&
            cat.x + 22 >= p.x - p.w * 0.5 &&
            cat.x - 22 <= p.x + p.w * 0.5
          ) {
            cat.worldY = p.worldY;
            cat.squashMode = 'squash';
            cat.squashMs = 110;
            this._onPlatformLanded(p, now);

            if (this.stage === 1) {
              cat.vy = JUMP_VY;
              cat.isGrounded = false;
              cat.groundedPlatform = null;
            } else if (cat.jumpBufferMs > 0) {
              cat.vy = JUMP_VY;
              cat.isGrounded = false;
              cat.groundedPlatform = null;
              cat.jumpBufferMs = 0;
              cat.coyoteMs = 0;
              cat.squashMode = 'stretch';
              this.audio.playNote(440.0, 0.11, 'triangle', 0.14);
            } else {
              cat.vy = 0;
              cat.isGrounded = true;
              cat.groundedPlatform = p;
              cat.coyoteMs = COYOTE_TIME_MS;
            }
            break;
          }
        }
      }
    }

    // Trailing Hay Wagon Safety Net eliminates fall-to-death pits while preserving Best score.
    const netWorldY = this.cameraY + SAFETY_NET_TRIGGER_OFFSET;
    if (cat.worldY >= netWorldY && cat.vy >= 0) {
      cat.worldY = netWorldY;
      if (this.stage === 1) {
        cat.vy = SAFETY_BOUNCE_VY;
        cat.isGrounded = false;
        cat.groundedPlatform = null;
        cat.squashMode = 'squash';
        cat.squashMs = 130;
        this.netSquashMs = 180;
        this._spawnBurst(cat.x, netWorldY, 6, ZTK_PALETTE.SUN_YELLOW);
        this.audio.playGentleThud();
      } else {
        if (!cat.isGrounded || cat.groundedPlatform !== null) {
          this.netSquashMs = 180;
          cat.squashMode = 'squash';
          cat.squashMs = 120;
          this._spawnBurst(cat.x, netWorldY, 6, ZTK_PALETTE.SUN_YELLOW);
          this.audio.playGentleThud();
        }
        cat.vy = 0;
        cat.isGrounded = true;
        cat.groundedPlatform = null;
        cat.coyoteMs = COYOTE_TIME_MS;
      }
    }

    if (this.stage === 2) {
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        if (s.collected) continue;
        const sx = s.plat.x + s.offsetX;
        const sy = s.worldY;
        if (Math.hypot(cat.x - sx, (cat.worldY - 26) - sy) <= 44) {
          s.collected = true;
          this.score += 2;
          this.bestScore = Math.max(this.bestScore, this.score);
          this._updateScoreHud();
          this._spawnBurst(sx, sy, 8, ZTK_PALETTE.SUN_YELLOW);
          this.audio.playNote(880.0, 0.16, 'triangle', 0.16);
        }
      }

      if (cat.invulnMs <= 0) {
        for (let i = 0; i < this.critters.length; i++) {
          const c = this.critters[i];
          const cx = c.plat.x + c.localX;
          const cy = c.plat.worldY - 18;
          if (Math.abs(cat.x - cx) <= 36 && Math.abs((cat.worldY - 22) - cy) <= 32) {
            this.audio.playGentleThud();
            this.audio.playNote(587.33, 0.14, 'sine', 0.12);
            this._spawnBurst(cx, cy, 6, ZTK_PALETTE.PUMPKIN_ORANGE);
            cat.vy = 120;
            cat.vx = (cat.x < cx ? -1 : 1) * 140;
            cat.isGrounded = false;
            cat.groundedPlatform = null;
            cat.invulnMs = INVULN_MS;
            break;
          }
        }
      }
    }

    this.targetCameraY = Math.min(this.targetCameraY, cat.worldY - 225);
    this.cameraY += (this.targetCameraY - this.cameraY) * Math.min(1, dt * 6.5);

    while (this.highestGeneratedY > this.cameraY - 420 || this.platforms.length < 14) {
      this._generateNextPlatform();
    }

    const pruneY = this.cameraY + 640;
    while (this.platforms.length > 6 && this.platforms[0].worldY > pruneY && this.platforms[1].worldY > this.cameraY + 380) {
      const removed = this.platforms.shift();
      if (cat.groundedPlatform === removed) {
        cat.groundedPlatform = null;
      }
    }
    this.stars = this.stars.filter((s) => !s.collected && s.worldY <= pruneY);
    this.critters = this.critters.filter((c) => c.plat.worldY <= pruneY);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.worldY += pt.vy * dt;
      pt.vy += 460 * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  // Throttle spoken count cues so rapid hops never queue stale utterances.
  _onPlatformLanded(plat, now) {
    if (plat.index > this.highestPlatformIndex) {
      const delta = plat.index - this.highestPlatformIndex;
      this.highestPlatformIndex = plat.index;
      this.score += delta;
      this.bestScore = Math.max(this.bestScore, this.score);
      this._updateScoreHud();

      const note = PENTATONIC_SCALE[plat.index % PENTATONIC_SCALE.length];
      this.audio.playNote(note, 0.14, 'triangle', 0.15);
      this._spawnBurst(this.cat.x, plat.worldY, 5, ZTK_PALETTE.SUN_YELLOW);

      if (plat.type === 'cupola' && !plat.celebrated) {
        plat.celebrated = true;
        this.audio.playSuccessChord();
        this._spawnBurst(CUPOLA_X, plat.worldY - 24, 14, ZTK_PALETTE.SUN_YELLOW);
        if (this.speech) {
          this.speech.speak('Cupola ' + numberToSpoken(plat.cupolaNum) + '! Purr-fect climb!');
        }
        this.lastSpokenAt = now;
      } else if (plat.index % 5 === 0 && now - this.lastSpokenAt > 1800) {
        if (this.speech) {
          this.speech.speak(numberToSpoken(this.score) + '!');
        }
        this.lastSpokenAt = now;
      }
    } else if (this.stage === 1) {
      this.audio.playNote(329.63, 0.08, 'sine', 0.09);
    }
  }

  _spawnBurst(x, worldY, count, color) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI + Math.random() * Math.PI;
      const speed = 70 + Math.random() * 140;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        worldY: worldY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        r: 4 + Math.random() * 4,
        color: color,
        life: 0.38 + Math.random() * 0.22
      });
    }
  }

  _render(now) {
    const biomeIndex = Math.floor(this.highestPlatformIndex / CUPOLA_INTERVAL) % 3;
    if (this.renderedBiome !== biomeIndex) {
      this.renderedBiome = biomeIndex;
      this._renderBackdrop(biomeIndex);
    }
    this._renderWalls();
    this._renderPlatforms();
    this._renderItems(now);
    this._renderSafetyNet();
    this._renderCat(now);
    this._renderParticles();
  }

  // Tier 2 Open Biome backdrops transition every 15 rafters while keeping Tier 1 sprites locked to ZTK_PALETTE.
  _renderBackdrop(biomeIndex) {
    if (biomeIndex === 0) {
      this.backdropLayer.innerHTML =
        '<rect x="-500" y="-300" width="2000" height="1160" fill="#fef3c7"/>' +
        '<line x1="110" y1="110" x2="890" y2="110" stroke="#fde68a" stroke-width="6"/>' +
        '<line x1="110" y1="230" x2="890" y2="230" stroke="#fde68a" stroke-width="6"/>' +
        '<line x1="110" y1="350" x2="890" y2="350" stroke="#fde68a" stroke-width="6"/>' +
        '<line x1="110" y1="470" x2="890" y2="470" stroke="#fde68a" stroke-width="6"/>' +
        '<line x1="140" y1="40" x2="860" y2="520" stroke="#fde68a" stroke-width="14" opacity="0.55"/>' +
        '<line x1="860" y1="40" x2="140" y2="520" stroke="#fde68a" stroke-width="14" opacity="0.55"/>';
    } else if (biomeIndex === 1) {
      this.backdropLayer.innerHTML =
        '<rect x="-500" y="-300" width="2000" height="1160" fill="#ffedd5"/>' +
        '<polygon points="150,0 380,0 640,560 390,560" fill="#fef3c7" opacity="0.65"/>' +
        '<polygon points="540,0 760,0 890,560 690,560" fill="#fef3c7" opacity="0.5"/>' +
        '<line x1="270" y1="0" x2="270" y2="560" stroke="#fed7aa" stroke-width="6" stroke-dasharray="14 10"/>' +
        '<line x1="730" y1="0" x2="730" y2="560" stroke="#fed7aa" stroke-width="6" stroke-dasharray="14 10"/>';
    } else {
      this.backdropLayer.innerHTML =
        '<rect x="-500" y="-300" width="2000" height="1160" fill="#e0f2fe"/>' +
        '<circle cx="250" cy="140" r="38" fill="#ffffff" opacity="0.9"/>' +
        '<circle cx="290" cy="132" r="46" fill="#ffffff" opacity="0.9"/>' +
        '<circle cx="332" cy="142" r="34" fill="#ffffff" opacity="0.9"/>' +
        '<circle cx="690" cy="210" r="36" fill="#ffffff" opacity="0.9"/>' +
        '<circle cx="730" cy="200" r="44" fill="#ffffff" opacity="0.9"/>' +
        '<circle cx="770" cy="212" r="32" fill="#ffffff" opacity="0.9"/>';
    }
  }

  _renderWalls() {
    const offset = ((this.cameraY % 140) + 140) % 140;
    let joints = '';
    for (let y = -140 - offset; y <= 700; y += 140) {
      const sy = Math.round(y);
      joints +=
        '<rect x="0" y="' + sy + '" width="110" height="16" fill="#92400e" stroke="#0f172a" stroke-width="3"/>' +
        '<rect x="890" y="' + sy + '" width="110" height="16" fill="#92400e" stroke="#0f172a" stroke-width="3"/>';
    }
    this.wallsLayer.innerHTML =
      '<rect x="-500" y="-300" width="610" height="1160" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="5"/>' +
      '<rect x="890" y="-300" width="610" height="1160" fill="' + ZTK_PALETTE.SOIL_BROWN + '" stroke="#0f172a" stroke-width="5"/>' +
      joints;
  }

  _renderPlatforms() {
    let html = '';
    for (let i = 0; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      const sy = Math.round(p.worldY - this.cameraY);
      if (sy < -120 || sy > 660) continue;
      const left = Math.round(p.x - p.w * 0.5);

      if (p.type === 'cupola') {
        html +=
          '<g>' +
          '<path d="M 410 ' + sy + ' L 410 ' + (sy - 72) + ' A 90 60 0 0 1 590 ' + (sy - 72) + ' L 590 ' + sy + ' Z" fill="#bae6fd" stroke="#0f172a" stroke-width="4"/>' +
          '<line x1="500" y1="' + (sy - 122) + '" x2="500" y2="' + sy + '" stroke="#0f172a" stroke-width="3.5"/>' +
          '<line x1="410" y1="' + (sy - 62) + '" x2="590" y2="' + (sy - 62) + '" stroke="#0f172a" stroke-width="3.5"/>' +
          '<rect x="' + left + '" y="' + sy + '" width="' + p.w + '" height="26" rx="8" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="4"/>' +
          '<ellipse cx="320" cy="' + (sy - 6) + '" rx="38" ry="12" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="3.5"/>' +
          '<ellipse cx="320" cy="' + (sy - 8) + '" rx="26" ry="7" fill="' + ZTK_TINTS.SUN_YELLOW + '"/>' +
          '<path d="M 650 ' + sy + ' L 658 ' + (sy - 14) + ' L 694 ' + (sy - 14) + ' L 702 ' + sy + ' Z" fill="' + ZTK_PALETTE.SKY_BLUE + '" stroke="#0f172a" stroke-width="3"/>' +
          '<ellipse cx="676" cy="' + (sy - 14) + '" rx="18" ry="4" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>' +
          '<rect x="444" y="' + (sy + 4) + '" width="112" height="18" rx="5" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
          '<text x="500" y="' + (sy + 18) + '" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a">CUPOLA ' + p.cupolaNum + '</text>' +
          '</g>';
      } else if (p.type === 'floor') {
        html +=
          '<g>' +
          '<rect x="' + left + '" y="' + sy + '" width="' + p.w + '" height="26" rx="8" fill="#92400e" stroke="#0f172a" stroke-width="4"/>' +
          '<rect x="' + (left + 14) + '" y="' + (sy + 6) + '" width="' + (p.w - 28) + '" height="8" rx="3" fill="#b45309"/>' +
          '</g>';
      } else if (p.type === 'pulley') {
        const ropeTop = Math.max(-80, sy - 160);
        html +=
          '<g>' +
          '<line x1="' + Math.round(p.x - p.w * 0.34) + '" y1="' + ropeTop + '" x2="' + Math.round(p.x - p.w * 0.34) + '" y2="' + sy + '" stroke="#475569" stroke-width="3.5" stroke-dasharray="6 4"/>' +
          '<line x1="' + Math.round(p.x + p.w * 0.34) + '" y1="' + ropeTop + '" x2="' + Math.round(p.x + p.w * 0.34) + '" y2="' + sy + '" stroke="#475569" stroke-width="3.5" stroke-dasharray="6 4"/>' +
          '<rect x="' + left + '" y="' + sy + '" width="' + p.w + '" height="22" rx="7" fill="' + ZTK_PALETTE.SKY_BLUE + '" stroke="#0f172a" stroke-width="3.5"/>' +
          '<circle cx="' + Math.round(p.x - p.w * 0.34) + '" cy="' + (sy + 11) + '" r="5" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
          '<circle cx="' + Math.round(p.x + p.w * 0.34) + '" cy="' + (sy + 11) + '" r="5" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2.5"/>' +
          '</g>';
      } else if (p.type === 'hay') {
        const tie1 = Math.round(left + p.w * 0.3);
        const tie2 = Math.round(left + p.w * 0.7);
        html +=
          '<g>' +
          '<rect x="' + left + '" y="' + sy + '" width="' + p.w + '" height="24" rx="8" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5"/>' +
          '<line x1="' + tie1 + '" y1="' + sy + '" x2="' + tie1 + '" y2="' + (sy + 24) + '" stroke="' + ZTK_PALETTE.SOIL_BROWN + '" stroke-width="3.5"/>' +
          '<line x1="' + tie2 + '" y1="' + sy + '" x2="' + tie2 + '" y2="' + (sy + 24) + '" stroke="' + ZTK_PALETTE.SOIL_BROWN + '" stroke-width="3.5"/>' +
          '</g>';
      } else {
        html +=
          '<g>' +
          '<rect x="' + left + '" y="' + sy + '" width="' + p.w + '" height="22" rx="6" fill="#b45309" stroke="#0f172a" stroke-width="3.5"/>' +
          '<line x1="' + (left + 12) + '" y1="' + (sy + 11) + '" x2="' + (left + p.w - 12) + '" y2="' + (sy + 11) + '" stroke="#78350f" stroke-width="2.5"/>' +
          '</g>';
      }
    }
    this.platformsLayer.innerHTML = html;
  }

  _renderItems(now) {
    if (this.stage !== 2) {
      if (this.itemsLayer.innerHTML !== '') {
        this.itemsLayer.innerHTML = '';
      }
      return;
    }

    const bob = Math.sin(now * 0.005) * 4;
    let html = '';

    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      if (s.collected) continue;
      const sx = Math.round(s.plat.x + s.offsetX);
      const sy = Math.round(s.worldY - this.cameraY + bob);
      if (sy < -60 || sy > 620) continue;
      html +=
        '<g transform="translate(' + sx + ',' + sy + ')">' +
        '<polygon points="0,-24 7,-8 24,-6 11,6 15,22 0,13 -15,22 -11,6 -24,-6 -7,-8" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<text x="0" y="6" text-anchor="middle" font-size="14" font-weight="900" fill="#0f172a">+2</text>' +
        '</g>';
    }

    for (let i = 0; i < this.critters.length; i++) {
      const c = this.critters[i];
      const cx = Math.round(c.plat.x + c.localX);
      const cy = Math.round(c.plat.worldY - this.cameraY);
      if (cy < -60 || cy > 620) continue;

      if (c.kind === 'chicken') {
        html +=
          '<g transform="translate(' + cx + ',' + cy + ') scale(' + c.facing + ',1)">' +
          '<ellipse cx="0" cy="-16" rx="16" ry="13" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
          '<circle cx="10" cy="-24" r="9" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
          '<path d="M 7 -33 Q 10 -40 14 -33" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="2.5"/>' +
          '<polygon points="18,-25 26,-22 18,-19" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="12" cy="-25" r="2" fill="#0f172a"/>' +
          '</g>';
      } else if (c.kind === 'mouse') {
        html +=
          '<g transform="translate(' + cx + ',' + cy + ') scale(' + c.facing + ',1)">' +
          '<path d="M -14 -10 Q -26 -18 -22 -24" fill="none" stroke="#f472b6" stroke-width="3.5" stroke-linecap="round"/>' +
          '<ellipse cx="0" cy="-11" rx="15" ry="10" fill="#94a3b8" stroke="#0f172a" stroke-width="3"/>' +
          '<circle cx="8" cy="-19" r="6" fill="#cbd5e1" stroke="#0f172a" stroke-width="2.5"/>' +
          '<circle cx="11" cy="-13" r="2" fill="#0f172a"/>' +
          '<circle cx="16" cy="-10" r="2.5" fill="' + ZTK_PALETTE.BARN_RED + '"/>' +
          '</g>';
      } else {
        html +=
          '<g transform="translate(' + cx + ',' + cy + ')">' +
          '<ellipse cx="0" cy="-18" rx="15" ry="16" fill="#92400e" stroke="#0f172a" stroke-width="3"/>' +
          '<ellipse cx="0" cy="-14" rx="9" ry="10" fill="#fef3c7"/>' +
          '<circle cx="-5" cy="-23" r="4.5" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="5" cy="-23" r="4.5" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>' +
          '<circle cx="-5" cy="-23" r="2" fill="#0f172a"/>' +
          '<circle cx="5" cy="-23" r="2" fill="#0f172a"/>' +
          '<polygon points="-3,-19 3,-19 0,-14" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="1.5"/>' +
          '</g>';
      }
    }

    this.itemsLayer.innerHTML = html;
  }

  _renderSafetyNet() {
    const dip = this.netSquashMs > 0 ? Math.round(Math.sin((this.netSquashMs / 180) * Math.PI) * 10) : 0;
    const ny = SAFETY_NET_SCREEN_Y + dip;
    let puffs = '';
    for (let x = 150; x <= 850; x += 70) {
      puffs +=
        '<ellipse cx="' + x + '" cy="' + (ny - 4) + '" rx="42" ry="14" fill="' + ZTK_PALETTE.SUN_YELLOW + '" stroke="#0f172a" stroke-width="3"/>';
    }
    this.safetyNetLayer.innerHTML =
      '<g>' +
      puffs +
      '<rect x="114" y="' + ny + '" width="772" height="28" rx="8" fill="' + ZTK_PALETTE.BARN_RED + '" stroke="#0f172a" stroke-width="4"/>' +
      '<line x1="140" y1="' + (ny + 14) + '" x2="860" y2="' + (ny + 14) + '" stroke="' + ZTK_PALETTE.SUN_YELLOW + '" stroke-width="4" stroke-dasharray="18 12"/>' +
      '</g>';
  }

  _renderCat(now) {
    const cat = this.cat;
    const cx = Math.round(cat.x);
    const cy = Math.round(cat.worldY - this.cameraY);
    let sx = 1;
    let sy = 1;
    if (cat.squashMs > 0) {
      const t = cat.squashMs / 110;
      if (cat.squashMode === 'squash') {
        sx = 1 + 0.18 * t;
        sy = 1 - 0.18 * t;
      } else if (cat.squashMode === 'stretch') {
        sx = 1 - 0.14 * t;
        sy = 1 + 0.16 * t;
      }
    }
    const opacity = cat.invulnMs > 0 && Math.floor(now / 65) % 2 === 0 ? '0.62' : '1';
    const tailWag = Math.round(Math.sin(now * 0.009) * 8);

    this.catLayer.innerHTML =
      '<g transform="translate(' + cx + ',' + cy + ') scale(' + (cat.facing * sx).toFixed(2) + ',' + sy.toFixed(2) + ')" opacity="' + opacity + '">' +
      '<path d="M -16 -16 Q -34 ' + (-28 + tailWag) + ' -28 ' + (-42 + tailWag) + '" fill="none" stroke="#0f172a" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M -16 -16 Q -34 ' + (-28 + tailWag) + ' -28 ' + (-42 + tailWag) + '" fill="none" stroke="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse cx="0" cy="-18" rx="20" ry="15" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<path d="M -6 -31 L -2 -22 M 2 -32 L 5 -22" stroke="#9a3412" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="6" cy="-16" rx="9" ry="8" fill="#ffffff"/>' +
      '<ellipse cx="-11" cy="-4" rx="6.5" ry="4.5" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
      '<ellipse cx="11" cy="-4" rx="6.5" ry="4.5" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>' +
      '<polygon points="-6,-36 -14,-52 2,-43" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<polygon points="18,-36 24,-52 8,-43" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="6" cy="-34" r="14" fill="' + ZTK_PALETTE.PUMPKIN_ORANGE + '" stroke="#0f172a" stroke-width="3.5"/>' +
      '<ellipse cx="10" cy="-30" rx="7" ry="5" fill="#ffffff"/>' +
      '<circle cx="4" cy="-37" r="2.4" fill="#0f172a"/>' +
      '<circle cx="13" cy="-37" r="2.4" fill="#0f172a"/>' +
      '<polygon points="8,-32 12,-32 10,-29" fill="' + ZTK_PALETTE.BARN_RED + '"/>' +
      '</g>';
  }

  _renderParticles() {
    if (this.particles.length === 0) {
      if (this.fxLayer.innerHTML !== '') {
        this.fxLayer.innerHTML = '';
      }
      return;
    }
    let html = '';
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      const sy = Math.round(pt.worldY - this.cameraY);
      html +=
        '<circle cx="' + Math.round(pt.x) + '" cy="' + sy + '" r="' + pt.r.toFixed(1) + '" fill="' + pt.color + '" stroke="#0f172a" stroke-width="2"/>';
    }
    this.fxLayer.innerHTML = html;
  }
}
