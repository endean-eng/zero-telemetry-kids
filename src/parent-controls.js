/**
 * @file src/parent-controls.js
 * @description Zero-dependency Parent Controls subsystem: 1000ms launcher long-press
 *              trigger, compound arithmetic Math Gate, Master Audio Mute, and
 *              per-game visibility persistence (ADR-006). 100% pure ASCII.
 */

import { ZTK_PROFICIENCIES } from './registry.js';

export const PREFS_STORAGE_KEY = 'ztk_parent_prefs_v1';
const PARENT_BTN_HOLD_MS = 1000;
const SCROLL_CANCEL_PX = 26;
const PARENT_SCROLL_DELTA_GUARD_PX = 8;
const PARENT_RING_CIRCUMFERENCE = 87.96;

/**
 * Loads and sanitizes opt-out parent preferences from localStorage with a 1-game safety floor.
 *
 * @param {string[]} validGameIds - Canonical game IDs from GAME_REGISTRY to filter stale entries.
 * @returns {{ disabledGames: string[], audioMuted: boolean }}
 */
export function loadParentPrefs(validGameIds) {
  const valid = Array.isArray(validGameIds) ? validGameIds : [];
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return { disabledGames: [], audioMuted: false };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { disabledGames: [], audioMuted: false };
    }
    const rawDisabled = Array.isArray(parsed.disabledGames) ? parsed.disabledGames : [];
    const seen = [];
    const filtered = [];
    for (let i = 0; i < rawDisabled.length; i++) {
      const id = rawDisabled[i];
      if (typeof id === 'string' && valid.indexOf(id) !== -1 && seen.indexOf(id) === -1) {
        seen.push(id);
        filtered.push(id);
      }
    }
    // Opt-out safety floor: never allow corrupted storage to hide 100% of games.
    const safeDisabled = valid.length > 0 && filtered.length >= valid.length ? [] : filtered;
    return {
      disabledGames: safeDisabled,
      audioMuted: parsed.audioMuted === true
    };
  } catch (_) {
    return { disabledGames: [], audioMuted: false };
  }
}

/**
 * Persists opt-out parent preferences to localStorage without touching CacheStorage.
 *
 * @param {{ disabledGames?: string[], audioMuted?: boolean }} prefs - Preferences payload to store.
 */
export function saveParentPrefs(prefs) {
  try {
    const payload = {
      disabledGames: prefs && Array.isArray(prefs.disabledGames) ? prefs.disabledGames : [],
      audioMuted: Boolean(prefs && prefs.audioMuted)
    };
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload));
  } catch (_) {}
}

/**
 * Generates a compound arithmetic gate challenge of the form (a +/- b) * c with positive integer answers in [6, 162].
 *
 * @returns {{ expression: string, answer: number }}
 */
export function generateMathChallenge() {
  const c = 3 + Math.floor(Math.random() * 7);
  const isAdd = Math.random() < 0.5;
  let a = 0;
  let b = 0;
  let inner = 0;
  let opGlyph = '+';

  if (isAdd) {
    a = 2 + Math.floor(Math.random() * 8);
    b = 2 + Math.floor(Math.random() * 8);
    inner = a + b;
    opGlyph = '+';
  } else {
    // Constrain subtraction so (a - b) >= 2 and never yields zero or negative results.
    a = 4 + Math.floor(Math.random() * 6);
    b = 1 + Math.floor(Math.random() * (a - 2));
    inner = a - b;
    opGlyph = '\u2212';
  }

  return {
    expression: '(' + a + ' ' + opGlyph + ' ' + b + ') \u00D7 ' + c + ' =',
    answer: inner * c
  };
}

/**
 * Coordinates the launcher 1000ms parent trigger, custom-keypad Math Gate, and Parent Menu modal.
 */
export class ParentControlsController {
  constructor(options = {}) {
    this.games = Array.isArray(options.games) ? options.games : [];
    this.getPrefs =
      typeof options.getPrefs === 'function'
        ? options.getPrefs
        : () => ({ disabledGames: [], audioMuted: false });
    this.onUpdatePrefs =
      typeof options.onUpdatePrefs === 'function' ? options.onUpdatePrefs : () => {};
    this.audioApi = options.audioApi || null;
    this.onPrematureHold =
      typeof options.onPrematureHold === 'function' ? options.onPrematureHold : () => {};
    this.onHoldStart =
      typeof options.onHoldStart === 'function' ? options.onHoldStart : () => {};
    this.onModalOpen =
      typeof options.onModalOpen === 'function' ? options.onModalOpen : () => {};
    this.scrollCancelPx =
      typeof options.scrollCancelPx === 'number' && options.scrollCancelPx > 0
        ? options.scrollCancelPx
        : SCROLL_CANCEL_PX;

    this.currentChallenge = null;
    this.inputBuffer = '';
    this.isAnimatingFeedback = false;
    this.feedbackTimer = null;

    this.triggerBtn = null;
    this.holdProgressEl = null;
    this.muteIndicatorEl = null;
    this.mathModalEl = null;
    this.mathProblemEl = null;
    this.mathAnswerEl = null;
    this.mathCloseBtn = null;
    this.menuModalEl = null;
    this.masterMuteBtn = null;
    this.masterMuteStatusEl = null;
    this.gamesListEl = null;
    this.floorHintEl = null;
    this.menuDoneBtn = null;
    this.menuCloseBtn = null;
  }

  init() {
    this.triggerBtn = document.getElementById('btn-parent-menu');
    this.holdProgressEl = document.getElementById('parent-hold-progress');
    this.muteIndicatorEl = document.getElementById('parent-mute-indicator');
    this.mathModalEl = document.getElementById('parent-math-modal');
    this.mathProblemEl = document.getElementById('math-problem-text');
    this.mathAnswerEl = document.getElementById('math-answer-display');
    this.mathCloseBtn = document.getElementById('btn-math-close');
    this.menuModalEl = document.getElementById('parent-menu-modal');
    this.masterMuteBtn = document.getElementById('parent-master-mute-btn');
    this.masterMuteStatusEl = document.getElementById('parent-master-mute-status');
    this.gamesListEl = document.getElementById('parent-games-list');
    this.floorHintEl = document.getElementById('parent-floor-hint');
    this.menuDoneBtn = document.getElementById('btn-parent-menu-done');
    this.menuCloseBtn = document.getElementById('btn-parent-menu-close');

    this._bindTriggerLongPress();
    this._bindMathModal();
    this._bindMenuModal();
    this.syncMuteIndicator();
  }

  syncMuteIndicator() {
    const prefs = this.getPrefs();
    const isMuted = Boolean(prefs && prefs.audioMuted);
    if (this.muteIndicatorEl) {
      this.muteIndicatorEl.style.display = isMuted ? 'inline-flex' : 'none';
    }
  }

  /**
   * Binds the 1000ms stationary long-press listener on #btn-parent-menu without setPointerCapture so pan-y scroll stays fluid.
   */
  _bindTriggerLongPress() {
    if (!this.triggerBtn) return;

    const launcherEl = document.getElementById('launcher-view');
    let holdPointerId = null;
    let startX = 0;
    let startY = 0;
    let startScrollTop = 0;
    let holdStartMs = 0;
    let rafId = null;

    /**
     * Aborts the active parent-button hold timer and resets the SVG progress ring.
     */
    const cancelHold = () => {
      holdPointerId = null;
      this.triggerBtn.classList.remove('is-holding');
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (this.holdProgressEl) {
        this.holdProgressEl.style.strokeDashoffset = String(PARENT_RING_CIRCUMFERENCE);
      }
    };

    /**
     * Advances the parent-button hold ring each frame until PARENT_BTN_HOLD_MS (1000ms) elapses.
     */
    const tickHold = () => {
      if (holdPointerId === null) return;
      const elapsed = performance.now() - holdStartMs;
      const ratio = Math.min(1, elapsed / PARENT_BTN_HOLD_MS);
      if (this.holdProgressEl) {
        this.holdProgressEl.style.strokeDashoffset = String(
          PARENT_RING_CIRCUMFERENCE * (1 - ratio)
        );
      }
      if (ratio >= 1) {
        cancelHold();
        this.openMathGate();
        return;
      }
      rafId = requestAnimationFrame(tickHold);
    };

    this.triggerBtn.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      holdPointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      startScrollTop = launcherEl ? launcherEl.scrollTop : 0;
      holdStartMs = performance.now();
      this.onHoldStart();
      this.triggerBtn.classList.add('is-holding');
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tickHold);
    });

    this.triggerBtn.addEventListener('pointermove', (e) => {
      if (e.pointerId !== holdPointerId) return;
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (dist > this.scrollCancelPx) {
        cancelHold();
      }
    });

    this.triggerBtn.addEventListener('pointerup', (e) => {
      if (e.pointerId !== holdPointerId) return;
      const elapsed = performance.now() - holdStartMs;
      const moveDist = Math.hypot(e.clientX - startX, e.clientY - startY);
      const scrollDelta = launcherEl
        ? Math.abs(launcherEl.scrollTop - startScrollTop)
        : 0;
      cancelHold();
      if (
        elapsed < PARENT_BTN_HOLD_MS &&
        moveDist <= this.scrollCancelPx &&
        scrollDelta < PARENT_SCROLL_DELTA_GUARD_PX
      ) {
        this.onPrematureHold('Press and hold Parents for 1 second');
      }
    });

    this.triggerBtn.addEventListener('pointercancel', (e) => {
      if (e.pointerId === holdPointerId) {
        cancelHold();
      }
    });

    this.triggerBtn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    this.triggerBtn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cancelHold();
        this.openMathGate();
      }
    });
  }

  _bindMathModal() {
    if (!this.mathModalEl) return;

    this.mathModalEl.addEventListener('click', (e) => {
      if (e.target === this.mathModalEl) {
        this.closeMathGate();
        return;
      }
      const keyBtn =
        e.target && e.target.closest ? e.target.closest('[data-math-key]') : null;
      if (keyBtn) {
        e.preventDefault();
        this._handleKeypadInput(keyBtn.getAttribute('data-math-key'));
      }
    });

    if (this.mathCloseBtn) {
      this.mathCloseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.closeMathGate();
      });
    }
  }

  _bindMenuModal() {
    if (this.menuDoneBtn) {
      this.menuDoneBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.closeParentMenu();
      });
    }

    if (this.menuCloseBtn) {
      this.menuCloseBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.closeParentMenu();
      });
    }

    if (this.masterMuteBtn) {
      this.masterMuteBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleMasterMute();
      });
    }

    if (this.menuModalEl) {
      this.menuModalEl.addEventListener('click', (e) => {
        if (e.target === this.menuModalEl) {
          this.closeParentMenu();
          return;
        }
        const toggleBtn =
          e.target && e.target.closest ? e.target.closest('[data-toggle-game-id]') : null;
        if (toggleBtn) {
          e.preventDefault();
          if (toggleBtn.disabled) return;
          this.toggleGameEnabled(toggleBtn.getAttribute('data-toggle-game-id'));
        }
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.mathModalEl && this.mathModalEl.classList.contains('open')) {
          this.closeMathGate();
        } else if (this.menuModalEl && this.menuModalEl.classList.contains('open')) {
          this.closeParentMenu();
        }
      }
    });
  }

  openMathGate() {
    this.onModalOpen();
    if (this.feedbackTimer) {
      clearTimeout(this.feedbackTimer);
      this.feedbackTimer = null;
    }
    this.currentChallenge = generateMathChallenge();
    this.inputBuffer = '';
    this.isAnimatingFeedback = false;
    if (this.mathAnswerEl) {
      this.mathAnswerEl.classList.remove('is-wrong', 'is-correct');
    }
    this._updateMathDisplay();
    if (this.mathModalEl) {
      this.mathModalEl.classList.add('open');
      this.mathModalEl.setAttribute('aria-hidden', 'false');
    }
  }

  closeMathGate() {
    if (this.feedbackTimer) {
      clearTimeout(this.feedbackTimer);
      this.feedbackTimer = null;
    }
    this.isAnimatingFeedback = false;
    this.inputBuffer = '';
    if (this.mathAnswerEl) {
      this.mathAnswerEl.classList.remove('is-wrong', 'is-correct');
    }
    if (this.mathModalEl) {
      this.mathModalEl.classList.remove('open');
      this.mathModalEl.setAttribute('aria-hidden', 'true');
    }
  }

  _updateMathDisplay() {
    if (this.mathProblemEl && this.currentChallenge) {
      this.mathProblemEl.textContent = this.currentChallenge.expression;
    }
    if (this.mathAnswerEl) {
      const hasInput = this.inputBuffer.length > 0;
      this.mathAnswerEl.textContent = hasInput ? this.inputBuffer : '?';
      this.mathAnswerEl.classList.toggle('is-placeholder', !hasInput);
    }
  }

  /**
   * Processes custom-keypad input and drives non-punitive wobble or green expand unlock feedback.
   *
   * @param {string} action - Digit ('0'-'9'), 'clear', 'back', or 'submit'.
   */
  _handleKeypadInput(action) {
    if (!action || this.isAnimatingFeedback) return;

    if (/^[0-9]$/.test(action)) {
      if (this.inputBuffer === '0') {
        this.inputBuffer = action;
      } else if (this.inputBuffer.length < 3) {
        this.inputBuffer += action;
      }
      this._updateMathDisplay();
      return;
    }

    if (action === 'clear') {
      this.inputBuffer = '';
      this._updateMathDisplay();
      return;
    }

    if (action === 'back') {
      this.inputBuffer = this.inputBuffer.slice(0, -1);
      this._updateMathDisplay();
      return;
    }

    if (action === 'submit') {
      if (this.inputBuffer.length === 0 || !this.currentChallenge) return;
      const entered = Number(this.inputBuffer);

      if (entered !== this.currentChallenge.answer) {
        this.isAnimatingFeedback = true;
        if (this.mathAnswerEl) {
          this.mathAnswerEl.classList.remove('is-correct');
          this.mathAnswerEl.classList.add('is-wrong');
        }
        this.feedbackTimer = setTimeout(() => {
          this.feedbackTimer = null;
          if (this.mathAnswerEl) {
            this.mathAnswerEl.classList.remove('is-wrong');
          }
          this.inputBuffer = '';
          this.currentChallenge = generateMathChallenge();
          this._updateMathDisplay();
          this.isAnimatingFeedback = false;
        }, 420);
        return;
      }

      this.isAnimatingFeedback = true;
      if (this.mathAnswerEl) {
        this.mathAnswerEl.classList.remove('is-wrong');
        this.mathAnswerEl.classList.add('is-correct');
      }
      if (this.audioApi && typeof this.audioApi.playNote === 'function') {
        this.audioApi.playNote(659.25, 0.14);
      }
      this.feedbackTimer = setTimeout(() => {
        this.feedbackTimer = null;
        this.closeMathGate();
        this.openParentMenu();
      }, 320);
    }
  }

  toggleMasterMute() {
    const prefs = this.getPrefs();
    const nextPrefs = {
      disabledGames: Array.isArray(prefs.disabledGames) ? prefs.disabledGames.slice() : [],
      audioMuted: !Boolean(prefs && prefs.audioMuted)
    };
    this.onUpdatePrefs(nextPrefs);
    this.renderParentMenu();
  }

  /**
   * Toggles a mini-game's visibility while enforcing a minimum floor of 1 enabled game.
   *
   * @param {string} gameId - Registry ID of the game to enable or hide.
   */
  toggleGameEnabled(gameId) {
    if (!gameId) return;
    const prefs = this.getPrefs();
    const disabled = Array.isArray(prefs.disabledGames) ? prefs.disabledGames.slice() : [];
    const idx = disabled.indexOf(gameId);

    if (idx !== -1) {
      disabled.splice(idx, 1);
    } else {
      const enabledCount = this.games.length - disabled.length;
      if (enabledCount <= 1) return;
      disabled.push(gameId);
    }

    this.onUpdatePrefs({
      disabledGames: disabled,
      audioMuted: Boolean(prefs && prefs.audioMuted)
    });
    this.renderParentMenu();
  }

  openParentMenu() {
    this.onModalOpen();
    this.renderParentMenu();
    if (this.menuModalEl) {
      this.menuModalEl.classList.add('open');
      this.menuModalEl.setAttribute('aria-hidden', 'false');
    }
  }

  closeParentMenu() {
    if (this.menuModalEl) {
      this.menuModalEl.classList.remove('open');
      this.menuModalEl.setAttribute('aria-hidden', 'true');
    }
  }

  renderParentMenu() {
    const prefs = this.getPrefs();
    const isMuted = Boolean(prefs && prefs.audioMuted);
    const disabled =
      prefs && Array.isArray(prefs.disabledGames) ? prefs.disabledGames : [];
    const enabledCount = this.games.length - disabled.length;

    if (this.masterMuteBtn) {
      this.masterMuteBtn.setAttribute('aria-checked', isMuted ? 'true' : 'false');
      this.masterMuteBtn.classList.toggle('is-active', isMuted);
    }

    if (this.masterMuteStatusEl) {
      this.masterMuteStatusEl.textContent = isMuted
        ? 'Muted (Silent Play)'
        : 'Sound & Voice On';
    }

    if (this.floorHintEl) {
      this.floorHintEl.textContent =
        enabledCount <= 1
          ? 'At least 1 game must stay on (' + enabledCount + ' of ' + this.games.length + ' enabled).'
          : enabledCount + ' of ' + this.games.length + ' games enabled on the launcher.';
      this.floorHintEl.classList.toggle('is-floor-active', enabledCount <= 1);
    }

    if (!this.gamesListEl) return;

    let html = '';
    for (let i = 0; i < this.games.length; i++) {
      const game = this.games[i];
      const isEnabled = disabled.indexOf(game.id) === -1;
      const isLockedLast = isEnabled && enabledCount <= 1;
      const skills = Array.isArray(game.skills) ? game.skills : [];
      const requires = Array.isArray(game.requires) ? game.requires : [];

      let chipsHtml = '';
      for (let s = 0; s < skills.length; s++) {
        chipsHtml +=
          '<span class="ztk-chip ztk-chip-skill">' + skills[s] + '</span>';
      }

      for (let r = 0; r < requires.length; r++) {
        const req = requires[r];
        const isSymbolicOrAudio =
          ZTK_PROFICIENCIES.SYMBOLIC.indexOf(req) !== -1 ||
          ZTK_PROFICIENCIES.AUDIO.indexOf(req) !== -1;
        const chipClass = isSymbolicOrAudio ? 'ztk-chip-symbolic' : 'ztk-chip-motor';
        chipsHtml += '<span class="ztk-chip ' + chipClass + '">' + req + '</span>';
      }

      if (isMuted && requires.indexOf('Audio Needed') !== -1) {
        chipsHtml +=
          '<span class="ztk-chip ztk-chip-advisory">Audio is currently muted</span>';
      }

      const lockNoteHtml = isLockedLast
        ? '<span class="parent-game-lock-note">At least 1 game must stay on</span>'
        : '';

      html +=
        '<div class="parent-game-row ' +
        (isEnabled ? 'is-enabled' : 'is-disabled') +
        '" data-parent-game-row="' +
        game.id +
        '">' +
        '<div class="parent-game-icon">' +
        game.iconSvg +
        '</div>' +
        '<div class="parent-game-body">' +
        '<div class="parent-game-top">' +
        '<span class="parent-game-title">' +
        game.title +
        '</span>' +
        '<span class="parent-game-tier">Tier ' +
        game.difficultyTier +
        ' \u2022 ' +
        game.category +
        '</span>' +
        '</div>' +
        '<p class="parent-game-desc">' +
        (game.description || '') +
        '</p>' +
        '<div class="parent-game-chips">' +
        chipsHtml +
        '</div>' +
        '</div>' +
        '<div class="parent-game-control">' +
        '<button type="button" role="switch" class="parent-switch-btn ' +
        (isEnabled ? 'is-on' : 'is-off') +
        (isLockedLast ? ' is-locked' : '') +
        '" aria-checked="' +
        (isEnabled ? 'true' : 'false') +
        '" aria-label="Toggle ' +
        game.title +
        '" data-toggle-game-id="' +
        game.id +
        '"' +
        (isLockedLast ? ' disabled' : '') +
        '>' +
        '<span class="parent-switch-track"><span class="parent-switch-thumb"></span></span>' +
        '<span class="parent-switch-label">' +
        (isEnabled ? 'On' : 'Off') +
        '</span>' +
        '</button>' +
        lockNoteHtml +
        '</div>' +
        '</div>';
    }

    this.gamesListEl.innerHTML = html;
  }
}
