/**
 * MissingCardsGame - flagship game shell for "The Missing Cards" (L01-05-06,
 * Book I finale). Extends StoryScene with FlagshipKit.fitLogical responsive
 * rendering (1280x720 land, 390x844 port, 844x390 short), sessionStorage save,
 * deep-link ?lvl=1|2|3|4, Pause & Level/Story menu, 3-tier Ajji hint system,
 * frosted touch pad (live play ONLY), dynamic import loader for Acts 2/3 &
 * Finale, and window.mcRun test/autopilot hooks.
 *
 * Spec: MissingCardsGame.design.md (Sections 0, 1, 2, 5, 6, 9.4-9.5).
 * Rules: MissingCardsRules.js (pure). Drawing: MissingCardsKit.js.
 * Act 1: MissingCardsAct1.js (statically imported).
 * Story/Acts 2-3/Finale: dynamically imported with graceful Wave-1 fallbacks.
 *
 * Hygiene: CONTINUOUS = false, BEAT_STEP_MAP = [[{ idx: 0 }]], DRAGGABLE = true,
 * ALL instance fields prefixed _mc* (zero reserved StoryScene/CanvasSimulation
 * names), ASCII-only, zero hex literals, deterministic PRNG, zero sister imports.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { alpha, font, rr } from '../shared/StoryKit.js';
import {
  fitLogical, Keys, Feel, Particles, Popups, loadImages,
  seeded, reducedMotion, setReduced, chip,
} from '../shared/FlagshipKit.js';
import * as AdventureKit from '../shared/AdventureKit.js';
import * as M from './MissingCardsRules.js';
import * as K from './MissingCardsKit.js';
import { createAct1 } from './MissingCardsAct1.js';

const KEYMAP = {
  left: ['ArrowLeft', 'a', 'A'],
  right: ['ArrowRight', 'd', 'D'],
  up: ['ArrowUp', 'w', 'W'],
  down: ['ArrowDown', 's', 'S'],
  jump: [' ', 'Spacebar'],
  act: ['e', 'E', 'Enter'],
  hint: ['h', 'H'],
  pause: ['p', 'P', 'Escape'],
  restart: ['r', 'R'],
  one: ['1'],
  two: ['2'],
  three: ['3'],
  four: ['4'],
  five: ['5'],
  six: ['6'],
};

function loadSaved() {
  try {
    const raw = globalThis.sessionStorage?.getItem(M.STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.v === 1 ? parsed : null;
  } catch (_) {
    return null;
  }
}

function writeSaved(st) {
  try {
    globalThis.sessionStorage?.setItem(M.STORAGE_KEY, JSON.stringify(st));
  } catch (_) {
    /* quota or blocked: continue cleanly */
  }
}

function parseQueryLevel() {
  try {
    const q = new URLSearchParams(globalThis.location?.search || '').get('lvl');
    if (!q) return { level: 1, deep: false };
    const n = Math.floor(Number(q));
    if (n >= 1 && n <= 4) return { level: n, deep: true };
  } catch (_) {
    /* non-browser or no location */
  }
  return { level: 1, deep: false };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function hitBox(b, x, y, pad = 4) {
  return !!b && x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
}

function hitCircle(btn, x, y, pad = 6) {
  if (!btn) return false;
  const cx = btn.cx ?? btn.x;
  const cy = btn.cy ?? btn.y;
  const r = btn.r ?? 22;
  return Math.hypot(x - cx, y - cy) <= r + pad;
}

function cutForFallback(act, side) {
  return act >= 4 ? 'fin-' + side : 'a' + act + '-' + side;
}

export class MissingCardsGame extends StoryScene {
  static BEAT_STEP_MAP = [[{ idx: 0 }]];
  static WIDTH = 960;
  static HEIGHT = 540;
  static PORTRAIT_WIDTH = 390;
  static PORTRAIT_HEIGHT = 740;
  static CONTINUOUS = false;
  static DRAGGABLE = true;
  static CONTROLS = [];
  static ARIA_LABEL =
    'The Missing Cards: Book I chemistry detective and Lens dive game. Explore Ajji house rooms, ' +
    'dive into water, flames, and nuclei, and prove all nine missing periodic table cards with real tests. ' +
    'Arrow keys or WASD move, Space jumps, E or Enter acts, H asks Ajji for a hint, P or Esc pauses.';

  constructor(container, config) {
    super(container, config);
    if (config && !this.config) this.config = config;
    const q = parseQueryLevel();
    this._mcQueryLv = q.level;
    this._mcDeepLink = q.deep;

    // Responsive logical dimensions (fitLogical)
    this._mcW = 960;
    this._mcH = 540;
    this._mcK = 1;
    this._mcMode = 'land';
    this._mcCss = 1;
    this._mcForce = null;
    this._mcLayout = K.computeLayout(960, 540, 'land');

    // Input & feel
    this._mcKeys = new Keys(KEYMAP);
    this._mcFeel = new Feel();
    this._mcRnd = seeded(51);
    this._mcParts = new Particles(() => this._mcRnd.next());
    this._mcPops = new Popups();
    this._mcReduced = reducedMotion();
    this._mcFeel.reduced = this._mcReduced;

    // Touch pad tracking (multi-touch pointerId -> button id)
    this._mcTouchSeen = false;
    this._mcPadForce = null;
    this._mcCoarseForce = null;
    this._mcMqC = null;
    this._mcPid = new Map();
    this._mcPadHeld = {};
    this._mcPadEdges = new Set();
    this._mcPadDrawList = [];

    // Virtual input for autopilot & test harness
    this._mcVirt = { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, actPressed: false, pointerDown: false };
    this._mcAuto = null; // { route, sync }

    // Persistent save state
    this._mcSave = M.defaultSave();
    this._mcActId = 1;
    this._mcActMode = 'room';
    this._mcPhase = 'play'; // 'story'|'honesty'|'predict-pre'|'predict'|'goal'|'play'|'cause'|'isotope'|'end'|'pause'|'finale'
    this._mcPrevPhase = 'play';
    this._mcIntroQueue = [];
    this._mcCard = null;
    this._mcCardBoxes = {};
    this._mcPauseStoryBoxes = [];
    this._mcToast = null;

    // Loaded modules (dynamic imports populated in setup)
    this._mcMod = {
      storyCls: null,
      storyData: null,
      actFactories: { 1: createAct1, 2: null, 3: null },
      finaleCls: null,
    };
    this._mcStory = null;
    this._mcStoryOnDone = null;
    this._mcStoryLastId = null;
    this._mcFinale = null;
    this._mcFinaleOnDone = null;

    // Active act controller & cached frame telemetry
    this._mcAct = null;
    this._mcActState = null;
    this._mcObjective = '';
    this._mcCauseData = {};
    this._mcOffscreen = [];
    this._mcFlyCards = [];

    // Camera state (y-down in KH)
    this._mcCam = { x: 2.0, y: 2.7, viewW: 9.5, viewH: 5.4, look: 0, zoomK: 1 };
    this._mcCamView = null;

    // Ajji hints (P-131)
    this._mcPlayT = 0;
    this._mcHintMem = {};
    this._mcActiveHint = null; // { id, tier, text, mood, until, age }
    this._mcAjjiImg = () => null;

    // Listeners & observers
    this._mcRO = null;
    this._mcVis = null;
    this._mcMql = null;
    this._mcOrient = null;
    this._mcRawKey = null;
    this._mcInitialized = false;

    this.mcRun = null;
    this._mcInstallHooks();
  }

  // -- Lifecycle --------------------------------------------------------------

  async setup() {
    await super.setup();
    const cv = this.canvas || this._canvas;
    this._mcFit();

    // Restore sessionStorage save
    const saved = loadSaved();
    if (saved) this._mcApplySave(saved);

    // Load Ajji HUD portraits
    this._mcAjjiImg = loadImages(K.AJJI_HUD_ART, () => this.refreshTheme());

    // Keyboard & observers
    // One handler per key press: the raw handler runs first and, when it uses the key,
    // stops it before Keys sees it (no second advance, no leaked act edge).
    this._mcRawKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (this._mcPhase === 'story' && this._mcStory?.active) {
        if (this._mcStory.onKey(e.key)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.animateFor(1500);
        }
        return;
      }
      if (this._mcPhase === 'finale' && this._mcFinale?.active) {
        if (this._mcFinale.onKey?.(e.key)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.animateFor(1500);
        }
        return;
      }
      if (this._mcPhase === 'play' && this._mcAct?.onKey) {
        if (this._mcAct.onKey(e.key)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.animateFor(1500);
        }
      }
    };
    cv?.addEventListener('keydown', this._mcRawKey);
    this._mcKeys.attach(cv, () => this.colors?.accent || 'currentColor', (name, down) => this._mcOnKey(name, down));

    this._mcVis = () => {
      if (typeof document !== 'undefined' && document.hidden && this._mcPhase === 'play') {
        this._mcSetPaused(true);
      }
    };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this._mcVis);

    if (typeof ResizeObserver !== 'undefined' && this.container) {
      this._mcRO = new ResizeObserver(() => {
        if (this._mcFit()) this.refreshTheme();
      });
      this._mcRO.observe(this.container);
    }

    try {
      this._mcMql = globalThis.matchMedia?.('(orientation: portrait)') || null;
      this._mcOrient = () => {
        if (this.config) this.config.isPortrait = !!this._mcMql?.matches;
        if (this._mcFit()) this.refreshTheme();
      };
      this._mcMql?.addEventListener?.('change', this._mcOrient);
      this._mcMqC = globalThis.matchMedia?.('(pointer: coarse)') || null;
    } catch (_) {
      this._mcMql = null;
      this._mcMqC = null;
    }

    // Dynamic imports for Story, Act 2, Act 3, and Finale (graceful Wave-1 fallbacks)
    await this._mcLoadDynamicModules();

    // Start target level from ?lvl=1|2|3|4 or saved level
    const startLv = this._mcDeepLink ? this._mcQueryLv : (this._mcSave.level || 1);
    this._mcInitialized = true;
    this._mcStartLevel(startLv, { forceIn: this._mcDeepLink || startLv === 1 });
    this.animateFor(3000);
  }

  async _mcLoadDynamicModules() {
    const load = async (rel) => {
      try {
        return await import(rel);
      } catch (_) {
        return null;
      }
    };
    const [storyMod, storyDataMod, act2Mod, act3Mod, finaleMod] = await Promise.all([
      load('./MissingCardsStory.js'),
      load('./MissingCardsStoryData.js'),
      load('./MissingCardsAct2.js'),
      load('./MissingCardsAct3.js'),
      load('./MissingCardsFinale.js'),
    ]);
    if (storyMod?.MissingCardsStory) {
      this._mcMod.storyCls = storyMod.MissingCardsStory;
      this._mcStory = new storyMod.MissingCardsStory({
        repaint: () => this.refreshTheme(),
        reduced: this._mcReduced,
      });
    }
    if (storyDataMod) this._mcMod.storyData = storyDataMod;
    if (act2Mod?.createAct2) this._mcMod.actFactories[2] = act2Mod.createAct2;
    if (act3Mod?.createAct3) this._mcMod.actFactories[3] = act3Mod.createAct3;
    if (finaleMod?.MissingCardsFinale) {
      this._mcMod.finaleCls = finaleMod.MissingCardsFinale;
      this._mcFinale = new finaleMod.MissingCardsFinale({
        repaint: () => this.refreshTheme(),
        reduced: this._mcReduced,
      });
    }
  }

  destroy() {
    this._mcPersist();
    this._mcKeys.detach();
    const cv = this.canvas || this._canvas;
    if (cv && this._mcRawKey) cv.removeEventListener('keydown', this._mcRawKey);
    if (typeof document !== 'undefined' && this._mcVis) document.removeEventListener('visibilitychange', this._mcVis);
    this._mcRO?.disconnect();
    this._mcMql?.removeEventListener?.('change', this._mcOrient);
    if (globalThis.mcRun === this.mcRun) {
      try { delete globalThis.mcRun; } catch (_) { globalThis.mcRun = undefined; }
    }
    super.destroy();
  }

  enter() {
    this._mcFit();
    if (!this._mcAct) {
      this._mcMountAct(1);
    }
  }

  // -- Fit & Responsive Layout ------------------------------------------------

  _mcFit() {
    const cv = this.canvas || this._canvas;
    if (!cv) return false;
    const f = fitLogical(this, {
      portW: 390,
      shortH: 360,
      landH: 540,
      minA: 16 / 9,
      footer: 90,
      force: this._mcForce,
      // Phones are fill-rate bound at dpr 2 (P-139 perf): cap the backing store.
      maxK: (globalThis.innerWidth || 1280) < 1000 ? (globalThis.__mcMaxK || 1.5) : 2,
    });
    const r = cv.getBoundingClientRect?.();
    const css = r && r.width ? r.width / f.W : f.k / (globalThis.devicePixelRatio || 1);
    const changed = f.W !== this._mcW || f.H !== this._mcH || f.mode !== this._mcMode || Math.abs(css - this._mcCss) > 0.01;
    this._mcW = f.W;
    this._mcH = f.H;
    this._mcK = f.k;
    this._mcMode = f.mode;
    this._mcCss = Math.max(0.3, css);
    this._mcLayout = K.computeLayout(f.W, f.H, f.mode, this._mcCss);
    return changed;
  }

  _mcIsTouchUI() {
    if (this._mcPadForce != null) return !!this._mcPadForce;
    const coarse = this._mcCoarseForce != null ? this._mcCoarseForce : !!(this._mcMqC && this._mcMqC.matches);
    return this._mcTouchSeen || this._mcMode === 'port' || coarse;
  }

  /** Frosted phone pad ONLY in live play, hidden on ALL cards/comics/pause/dialogue/dialSheet. */
  _mcPadOn() {
    if (this._mcPhase !== 'play') return false;
    if (this._mcCard || this._mcStory?.active || this._mcFinale?.active) return false;
    if (this._mcActState?.hintState?.modalOpen) return false;
    return this._mcIsTouchUI();
  }

  // -- Save / State Helpers ---------------------------------------------------

  _mcApplySave(s) {
    const def = M.defaultSave();
    this._mcSave = {
      ...def,
      ...s,
      v: 1,
      unlocked: Math.max(1, Math.min(4, Number(s.unlocked) || 1)),
      seen: Array.isArray(s.seen) ? [...new Set(s.seen)] : [],
      guesses: { ...def.guesses, ...(s.guesses || {}) },
      stamped: Array.isArray(s.stamped) ? [...new Set(s.stamped)] : [],
      best: { ...def.best, ...(s.best || {}) },
      level: Math.max(1, Math.min(4, Number(s.level) || 1)),
    };
  }

  _mcPersist() {
    this._mcSave.level = this._mcActId;
    writeSaved(this._mcSave);
  }

  _mcMarkSeen(id) {
    if (id && !this._mcSave.seen.includes(id)) {
      this._mcSave.seen.push(id);
      this._mcPersist();
    }
  }

  _mcStampedSet() {
    const set = new Set(this._mcSave.stamped || []);
    const pre = M.PRESETS[this._mcActId]?.preStamped || [];
    for (const sym of pre) set.add(sym);
    return set;
  }

  _mcStoryFills() {
    const base = this._mcMod.storyData?.FILLS || { N: 6, H: 12, O: 6, uMass: 68, uMetal: 'metal', uOxide: 'X2O3', testsTotal: 14 };
    const snap = this._mcAct?.getSnapshot?.() || {};
    const tally = snap.dive?.tally || {};
    const d = this._mcSave.userDials || {};
    const b = this._mcSave.best || {};
    const total = [1, 2, 3].reduce((acc, k) => acc + (b[k]?.testsUsed ?? 0), 0);
    return {
      ...base,
      N: tally.nWater ?? base.N,
      H: tally.expectedH ?? base.H,
      O: tally.expectedO ?? base.O,
      uMass: d.mass ?? base.uMass,
      uMetal: d.metal === false || d.metal === 'non-metal' ? 'non-metal' : base.uMetal,
      uOxide: d.oxide ?? base.uOxide,
      testsTotal: total > 0 ? total : base.testsTotal,
    };
  }

  _mcToastSay(text, dur = 2.6) {
    this._mcToast = { text, life: dur, max: dur };
    this.animateFor(dur * 1000 + 300);
  }

  // -- Act Mounting & Level Flow ----------------------------------------------

  _mcBuildActDeps() {
    return {
      rules: M,
      kit: K,
      adventure: AdventureKit,
      getStamped: () => this._mcStampedSet(),
      onCause: ({ id, title, text, rewindFn, penalize = true }) => {
        this._mcActiveHint = null;
        this._mcCard = {
          kind: 'cause',
          id,
          title: title || 'Check the science',
          text,
          age: 0,
          penalize,
          rewindFn: typeof rewindFn === 'function' ? rewindFn : null,
        };
        this._mcPhase = 'cause';
        this._mcFeel.kick(5);
        this.animateFor(2000);
      },
      onIsotopeCard: ({ title, text }) => {
        this._mcActiveHint = null;
        this._mcSave.isotopeSeen = true;
        this._mcPersist();
        this._mcCard = {
          kind: 'isotope',
          title: title || 'Same protons, extra neutrons',
          text,
          age: 0,
        };
        this._mcPhase = 'isotope';
        this.animateFor(2000);
      },
      onStamp: ({ sym, stampKind, testNote }) => {
        if (sym && !this._mcSave.stamped.includes(sym)) {
          this._mcSave.stamped.push(sym);
          this._mcPersist();
        }
        const L = this._mcLayout;
        this._mcFlyCards.push({
          sym,
          stampKind,
          testNote,
          x0: L.W * 0.52,
          y0: L.H * 0.48,
          x1: L.heroGaugeRect.x + L.heroGaugeRect.w * 0.5,
          y1: L.heroGaugeRect.y + L.heroGaugeRect.h * 0.5,
          t: 0,
          dur: this._mcReduced ? 0.25 : 0.75,
        });
        this.celebrate(L.heroGaugeRect.x + L.heroGaugeRect.w * 0.5, L.heroGaugeRect.y + L.heroGaugeRect.h * 0.5, 22);
        this._mcPops.add((testNote || sym) + ' - TESTED!', L.W * 0.5, L.H * 0.36, {
          bg: this.colors?.good,
          life: 1.5,
          size: 16,
        });
        this.animateFor(2500);
      },
      onObjective: (text) => {
        this._mcObjective = text;
      },
      onComplete: ({ actId, testsUsed, mistakes, summary }) => {
        this._mcOpenEndCard(actId, testsUsed, mistakes, summary);
      },
      onSound: () => {
        /* Audio-optional canvas scene; visual feedback always accompanies every event */
      },
      onPopup: (text) => {
        if (!text) return;
        this._mcPops.add(text, this._mcW * 0.5, this._mcH * 0.34, {
          bg: this.colors?.accent,
          life: 1.6,
          size: 14,
        });
        this.animateFor(2000);
      },
    };
  }

  _mcMountAct(actId) {
    const factory = this._mcMod.actFactories[actId];
    if (!factory) return false;
    this._mcActId = actId;
    this._mcAct = factory(this._mcBuildActDeps());
    this._mcAct.reset(M.PRESETS[actId]);
    this._mcActMode = 'room';
    this._mcHintMem = {};
    this._mcActiveHint = null;
    this._mcPlayT = 0;
    this._mcAuto = null;
    this._mcCard = null;
    this._mcFlyCards = [];
    const preset = M.PRESETS[actId];
    this._mcCam = { x: preset.kabirX || 2.0, y: 2.7, viewW: 9.5, viewH: 5.4, look: 0, zoomK: 1 };
    // Run one zero-dt update to populate causeGaugeData, objectiveText, cameraTarget
    this._mcActState = this._mcAct.update(0, this._mcZeroInput(), this._mcCtxInfo());
    this._mcObjective = this._mcActState.objectiveText || '';
    this._mcCauseData = this._mcActState.causeGaugeData || {};
    return true;
  }

  _mcStartLevel(n, opts = {}) {
    const lv = clamp(Math.floor(Number(n) || 1), 1, 4);
    this._mcClearPad();

    if (lv === 4) {
      this._mcPlayFinale();
      return true;
    }

    const ok = this._mcMountAct(lv);
    if (!ok) {
      // Graceful fallback when Act 2 or Act 3 is not yet built (Wave 1)
      this._mcActId = lv;
      const inId = (this._mcMod.storyData?.cutFor || cutForFallback)(lv, 'in');
      const finishPlaceholder = () => {
        if (!this._mcAct) this._mcMountAct(1);
        this._mcToastSay('Act ' + lv + ' is still being built. Playing Act 1.', 3.2);
        this._mcPhase = 'play';
        this.animateFor(2000);
      };
      if (!opts.skipStory && this._mcStory) {
        this._mcPlayStory(inId, finishPlaceholder);
      } else {
        finishPlaceholder();
      }
      return false;
    }

    this._mcSave.level = lv;
    this._mcPersist();

    if (opts.skipCards) {
      this._mcIntroQueue = [];
      this._mcPhase = 'play';
      this._mcCard = null;
      this.animateFor(2500);
      return true;
    }

    // Build intro card sequence (Section 1.2):
    // Honesty (first visit) -> Pre-Act-1 Predict (Act 1) -> Act Predict -> Goal Card (4 pictures) -> Play
    const queue = [];
    if (!this._mcSave.seen.includes('honesty')) queue.push('honesty');
    if (lv === 1 && !this._mcSave.guesses.pre) queue.push('predict-pre');
    queue.push('predict');
    queue.push('goal');
    this._mcIntroQueue = queue;

    const inId = (this._mcMod.storyData?.cutFor || cutForFallback)(lv, 'in');
    const shouldPlayStory = !opts.skipStory && this._mcStory && (opts.forceIn || !this._mcSave.seen.includes(inId));

    if (shouldPlayStory) {
      this._mcPlayStory(inId, () => this._mcNextIntroCard());
    } else {
      this._mcNextIntroCard();
    }
    this.animateFor(3000);
    return true;
  }

  _mcNextIntroCard() {
    if (!this._mcIntroQueue.length) {
      this._mcCard = null;
      this._mcPhase = 'play';
      this._mcPlayT = 0;
      this.animateFor(2500);
      return;
    }
    const next = this._mcIntroQueue.shift();
    const meta = M.ACT_META[this._mcActId] || M.ACT_META[1];
    if (next === 'honesty') {
      this._mcPhase = 'honesty';
      this._mcCard = {
        kind: 'honesty',
        title: 'Through Ajji\'s Lens',
        rows: M.HONESTY_ROWS,
        cta: 'Got it',
        age: 0,
      };
    } else if (next === 'predict-pre') {
      this._mcPhase = 'predict-pre';
      this._mcCard = {
        kind: 'predict',
        key: 'pre',
        title: M.PRE_PREDICT.title,
        question: M.PRE_PREDICT.question,
        options: M.PRE_PREDICT.options,
        selected: this._mcSave.guesses.pre,
        age: 0,
      };
    } else if (next === 'predict') {
      this._mcPhase = 'predict';
      this._mcCard = {
        kind: 'predict',
        key: String(this._mcActId),
        title: meta.title + ' - Predict first',
        question: meta.predict.question,
        options: meta.predict.options,
        selected: this._mcSave.guesses[this._mcActId],
        age: 0,
      };
    } else if (next === 'goal') {
      this._mcPhase = 'goal';
      this._mcCard = {
        kind: 'goal',
        title: meta.title + ': ' + meta.subtitle,
        panels: meta.goalPanels,
        cta: 'Start Act ' + this._mcActId,
        age: 0,
      };
    }
    this.animateFor(2500);
  }

  _mcPlayStory(id, onDone = null) {
    if (!this._mcStory) {
      onDone?.({ id, skipped: false });
      return false;
    }
    this._mcClearPad();
    this._mcActiveHint = null;
    this._mcPhase = 'story';
    this._mcStoryLastId = id;
    this._mcStoryOnDone = onDone;
    this._mcMarkSeen(id);
    const ok = this._mcStory.start(id, this._mcStoryFills(), (res) => {
      const cb = this._mcStoryOnDone;
      this._mcStoryOnDone = null;
      if (cb) cb(res);
      else {
        this._mcPhase = this._mcPrevPhase || 'play';
      }
      this.animateFor(2000);
    });
    if (!ok) {
      this._mcStoryOnDone = null;
      return false;
    }
    this.animateFor(3000);
    return true;
  }

  _mcPlayFinale(opts = {}) {
    this._mcClearPad();
    this._mcActiveHint = null;
    const afterFinOut = () => {
      this._mcSave.unlocked = 4;
      this._mcPersist();
      if (!this._mcAct) this._mcMountAct(1);
      this._mcSetPaused(true);
    };
    const playFinOut = () => {
      if (this._mcStory) this._mcPlayStory('fin-out', afterFinOut);
      else afterFinOut();
    };
    const doneCb = typeof opts.onDone === 'function' ? opts.onDone : playFinOut;
    if (this._mcFinale && typeof this._mcFinale.start === 'function') {
      this._mcPhase = 'finale';
      this._mcMarkSeen('fin-in');
      this._mcFinaleOnDone = doneCb;
      this._mcFinale.start(this._mcSave, () => {
        const cb = this._mcFinaleOnDone;
        this._mcFinaleOnDone = null;
        cb?.();
      });
      this.animateFor(3000);
    } else {
      this._mcToastSay('Finale ghost replay is still being built; playing ending comic.', 2.8);
      doneCb();
    }
  }

  _mcOpenEndCard(actId, testsUsed, mistakes = [], summary = {}) {
    const req = M.MISSING_BY_ACT[actId] || [];
    for (const sym of req) {
      if (!this._mcSave.stamped.includes(sym)) this._mcSave.stamped.push(sym);
    }
    const stampedSet = this._mcStampedSet();
    const stampedAll = req.every((s) => stampedSet.has(s));
    const scored = M.scoreAct(actId, { stampedAll, testsUsed, summary });
    const tryDiff = M.tryDifferentlyFor(actId, mistakes);

    // Record best run & unlock next act
    const prev = this._mcSave.best[actId];
    if (!prev || scored.stars > prev.stars || (scored.stars === prev.stars && testsUsed < prev.testsUsed)) {
      this._mcSave.best[actId] = { stars: scored.stars, testsUsed };
    }
    if (stampedAll && this._mcSave.unlocked < Math.min(4, actId + 1)) {
      this._mcSave.unlocked = Math.min(4, actId + 1);
    }
    this._mcPersist();

    const meta = M.ACT_META[actId] || M.ACT_META[1];
    const guessId = this._mcSave?.guesses?.[actId];
    const guessOpt = meta.predict?.options?.find((o) => o.id === guessId);
    const prediction = guessOpt ? guessOpt.label : null;
    this._mcActiveHint = null;
    this._mcCard = {
      kind: 'end',
      actId,
      title: meta.title + ' - Complete!',
      stars: scored.stars,
      testsUsed,
      prediction,
      compareLine: scored.compareLine,
      tryDifferently: tryDiff,
      stamped: req,
      replayLabel: 'Replay Act ' + actId,
      nextLabel: actId < 3 ? 'Continue' : 'Finale',
      age: 0,
    };
    this._mcPhase = 'end';
    this._mcAuto = null;
    this.celebrate(this._mcW * 0.5, this._mcH * 0.25, 34);
    this.animateFor(3000);
  }

  _mcContinueFromEnd() {
    const actId = this._mcCard?.actId || this._mcActId;
    const nextAct = actId + 1;
    const outId = (this._mcMod.storyData?.cutFor || cutForFallback)(actId, 'out');
    this._mcCard = null;
    const proceed = () => {
      if (nextAct <= 3 && this._mcMod.actFactories[nextAct]) {
        this._mcStartLevel(nextAct, { forceIn: true });
      } else if (nextAct === 4 && this._mcFinale) {
        this._mcPlayFinale();
      } else {
        this._mcToastSay(nextAct <= 3 ? ('Act ' + nextAct + ' unlocks next! Replay Act 1 or open Levels.') : 'All built acts complete!', 3.2);
        this._mcSetPaused(true);
      }
    };
    if (this._mcStory) this._mcPlayStory(outId, proceed);
    else proceed();
  }

  _mcSetPaused(on) {
    if (on) {
      if (this._mcPhase === 'pause') return;
      this._mcPrevPhase = this._mcPhase === 'story' || this._mcPhase === 'finale' ? 'play' : this._mcPhase;
      this._mcPhase = 'pause';
      this._mcClearPad();
      this._mcActiveHint = null;
      this._mcBuildPauseCard();
    } else {
      if (this._mcPhase !== 'pause') return;
      this._mcPhase = this._mcPrevPhase || 'play';
      if (this._mcPhase === 'play') this._mcCard = null;
    }
    this.animateFor(1500);
  }

  _mcBuildPauseCard() {
    const items = [
      { id: 'act-1', label: 'Act 1: The Kitchen Bowl (H, O)', active: this._mcActId === 1, locked: false },
      {
        id: 'act-2',
        label: 'Act 2: The Flame (Na, K, Ca, Cu)' + (this._mcMod.actFactories[2] ? '' : ' [soon]'),
        active: this._mcActId === 2,
        locked: this._mcSave.unlocked < 2,
      },
      {
        id: 'act-3',
        label: 'Act 3: The Loft (Te, I, Ga)' + (this._mcMod.actFactories[3] ? '' : ' [soon]'),
        active: this._mcActId === 3,
        locked: this._mcSave.unlocked < 3,
      },
      {
        id: 'act-4',
        label: 'Finale: The Whole Deck' + (this._mcFinale ? '' : ' [soon]'),
        active: false,
        locked: this._mcSave.unlocked < 4,
      },
    ];
    this._mcCard = { kind: 'pause', items, age: 1 };
  }

  // -- Input Helpers ----------------------------------------------------------

  _mcZeroInput() {
    return { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, actPressed: false, pointerDown: false };
  }

  _mcClearPad() {
    this._mcPid.clear();
    this._mcPadHeld = {};
    this._mcPadEdges.clear();
  }

  _mcCtxInfo() {
    return {
      W: this._mcW,
      H: this._mcH,
      shape: this._mcMode,
      layout: this._mcLayout,
      isLight: this.colors ? K.isLight(this.colors) : false,
      reducedMotion: this._mcReduced,
      nowSec: this._mcPlayT,
    };
  }

  _mcGatherInput(dt) {
    if (this._mcAuto && this._mcAct?.stepAutopilot) {
      const inp = this._mcAct.stepAutopilot(this._mcAuto.route, dt);
      return { ...this._mcZeroInput(), ...(inp || {}) };
    }
    const keys = this._mcKeys;
    const ph = this._mcPadHeld;
    const pe = this._mcPadEdges;
    const v = this._mcVirt;
    const jumpPressed = keys.took('jump') || pe.has('jump') || v.jumpPressed;
    const actPressed = keys.took('act') || pe.has('hand') || v.actPressed;
    pe.clear();
    v.jumpPressed = false;
    v.actPressed = false;
    return {
      left: keys.held('left') || !!ph.left || v.left,
      right: keys.held('right') || !!ph.right || v.right,
      up: keys.held('up') || !!ph.up || v.up,
      down: keys.held('down') || !!ph.down || v.down,
      jump: keys.held('jump') || !!ph.jump || v.jump,
      jumpPressed,
      actPressed,
      pointerDown: v.pointerDown,
    };
  }

  _mcAskHint() {
    if (this._mcPhase !== 'play' || !this._mcActState?.hintState) return null;
    const hs = { ...this._mcActState.hintState, modalOpen: !!this._mcActState.hintState.modalOpen };
    const hint = M.nextHint(hs, this._mcHintMem, this._mcPlayT, true);
    if (hint) {
      this._mcActiveHint = { ...hint, until: this._mcPlayT + 7.5, age: 0 };
      this.animateFor(2500);
    }
    return hint;
  }

  _mcOnKey(name, down) {
    if (!down) return;
    const phase0 = this._mcPhase;
    this._mcOnKeyDown(name);
    // A key that closed a card, a comic or a pause must not also act in the room next frame.
    if (phase0 !== 'play') this._mcKeys.edges.delete(name);
  }

  _mcOnKeyDown(name) {
    this.animateFor(2000);

    if (this._mcPhase === 'story' && this._mcStory?.active) {
      if (name === 'pause') this._mcStory.skip();
      else if (name === 'jump' || name === 'act' || name === 'right') this._mcStory.next();
      return;
    }
    if (this._mcPhase === 'finale' && this._mcFinale?.active) {
      if (name === 'pause') this._mcFinale.skip?.();
      else if (name === 'jump' || name === 'act') this._mcFinale.next?.();
      return;
    }

    if (name === 'pause') {
      if (this._mcPhase === 'pause') this._mcSetPaused(false);
      else if (this._mcPhase === 'play') this._mcSetPaused(true);
      else if (this._mcPhase === 'cause' || this._mcPhase === 'isotope') this._mcDismissModal();
      return;
    }

    if (this._mcPhase === 'honesty' || this._mcPhase === 'goal' || this._mcPhase === 'cause' || this._mcPhase === 'isotope') {
      if (name === 'jump' || name === 'act') this._mcDismissModal();
      return;
    }

    if (this._mcPhase === 'predict-pre' || this._mcPhase === 'predict') {
      const idx = name === 'one' ? 0 : name === 'two' ? 1 : name === 'three' ? 2 : -1;
      if (idx >= 0 && this._mcCard?.options?.[idx]) {
        this._mcPickPredict(this._mcCard.options[idx].id);
      }
      return;
    }

    if (this._mcPhase === 'end') {
      if (name === 'act' || name === 'jump') this._mcContinueFromEnd();
      else if (name === 'restart') this._mcStartLevel(this._mcActId, { skipStory: true });
      return;
    }

    if (this._mcPhase === 'play') {
      if (name === 'hint') {
        this._mcAskHint();
      } else if (name === 'restart') {
        this._mcStartLevel(this._mcActId, { skipStory: true, skipCards: true });
      }
    }
  }

  _mcPickPredict(optId) {
    if (!this._mcCard || this._mcCard.kind !== 'predict') return;
    if (this._mcCard.key === 'pre') this._mcSave.guesses.pre = optId;
    else this._mcSave.guesses[this._mcActId] = optId;
    this._mcPersist();
    this._mcNextIntroCard();
  }

  _mcDismissModal() {
    const p = this._mcPhase;
    if (p === 'honesty') {
      this._mcMarkSeen('honesty');
      this._mcNextIntroCard();
    } else if (p === 'goal') {
      this._mcNextIntroCard();
    } else if (p === 'cause') {
      const fn = this._mcCard?.rewindFn;
      this._mcCard = null;
      this._mcPhase = 'play';
      if (fn) fn();
      this.animateFor(2000);
    } else if (p === 'isotope') {
      this._mcCard = null;
      this._mcPhase = 'play';
      this.animateFor(2000);
    }
  }

  // -- Camera Transform -------------------------------------------------------

  _mcUpdateCamera(dt, target) {
    if (!target) return;
    const L = this._mcLayout;
    const isDive = target.mode === 'dive';
    const worldW = target.worldW || 11.5;
    const worldH = target.worldH || 5.4;

    // View height in KH: ~5.0-5.2 KH in dive; whole room height in room
    let viewH = isDive ? L.viewKH.h : worldH;
    const hudTop = L.shape === 'port' ? L.hudRect.h : L.hudRect.h;
    const botReserve = isDive
      ? (this._mcPadOn() && L.shape === 'port' ? 110 : 8)
      : (L.shape === 'port' ? Math.max(66, L.H - L.trayRectRoom.y + 4) : 56);
    const playH = Math.max(120, L.H - hudTop - botReserve);
    let S = playH / viewH;
    let viewW = L.W / S;
    // Opt-in (target.fitW): a dive arena whose key objects sit at both walls is framed
    // whole on wide screens, so no pad or label is ever half cut at an edge.
    const fitOn = isDive && target.fitW > 0 && L.shape !== 'port';
    if (fitOn && viewW < target.fitW) {
      S = L.W / target.fitW;
      viewW = target.fitW;
      viewH = playH / S;
    }

    // Short establishing zoom on dive entry (1.2 s, 0.4 s reduced)
    if (isDive) {
      const estDur = this._mcReduced ? 0.4 : 1.2;
      const u = clamp((target.establishT ?? estDur) / estDur, 0, 1);
      const ease = u * u * (3 - 2 * u);
      const wideS = Math.min(L.W / worldW, playH / worldH);
      S = wideS + (S - wideS) * ease;
      viewW = L.W / S;
      viewH = playH / S;
    } else {
      // Room: ensure full room fits on desktop or pans smoothly on portrait phone
      if (viewW > worldW) {
        viewW = worldW;
        S = Math.min(L.W / worldW, playH / worldH);
        viewH = playH / S;
      }
    }

    const fitHold = fitOn && viewW >= target.fitW - 1e-6;
    const lookAhead = fitHold ? 0 : isDive ? Math.min(1.1, viewW * 0.14) : 0.35;
    const desiredLook = (target.facing || 1) * lookAhead;
    this._mcCam.look += (desiredLook - this._mcCam.look) * Math.min(1, dt * 6);

    const focusX = fitHold ? (target.fitCX ?? worldW / 2) : (target.focusX ?? worldW / 2);
    // Dive edge padding: let the camera run a little past the world edges so
    // edge labels, tubes and pads are never cut by the screen edge (P-139).
    const edgePad = isDive && viewW < worldW ? Math.min(0.9, viewW * 0.1) : 0;
    const desiredX = clamp(focusX + this._mcCam.look - viewW / 2, -edgePad, Math.max(0, worldW - viewW) + edgePad);
    let desiredY = this._mcCam.y;
    if (isDive) {
      const cy = this._mcCam.y + viewH / 2;
      const dy = (target.focusY ?? worldH / 2) - cy;
      // Soft vertical deadzone 0.6 KH
      if (Math.abs(dy) > 0.6) {
        desiredY = (target.focusY ?? worldH / 2) - Math.sign(dy) * 0.6 - viewH / 2;
      }
      desiredY = clamp(desiredY, 0, Math.max(0, worldH - viewH));
    } else {
      desiredY = 0;
    }

    const lerp = dt <= 0 ? 1 : Math.min(1, dt * 8);
    this._mcCam.x += (desiredX - this._mcCam.x) * lerp;
    this._mcCam.y += (desiredY - this._mcCam.y) * lerp;
    this._mcCam.viewW = viewW;
    this._mcCam.viewH = viewH;

    const x0 = viewW >= worldW ? (L.W - worldW * S) / 2 : 0;
    const y0 = hudTop + Math.max(0, (playH - Math.min(worldH, viewH) * S) / 2);

    this._mcCamView = {
      S,
      x0,
      y0,
      camX: this._mcCam.x,
      camY: this._mcCam.y,
      viewW,
      viewH,
      X: (wx) => (wx - this._mcCam.x) * S + x0,
      Y: (wy) => (wy - this._mcCam.y) * S + y0,
      toWorld: (sx, sy) => ({
        x: (sx - x0) / S + this._mcCam.x,
        y: (sy - y0) / S + this._mcCam.y,
      }),
    };
  }

  // -- Frame Update -----------------------------------------------------------

  update(dt) {
    this._mcFeel.update(dt);
    this._mcParts.update(dt);
    this._mcPops.update(dt);

    if (this._mcToast) {
      this._mcToast.life -= dt;
      if (this._mcToast.life <= 0) this._mcToast = null;
    }

    for (let i = this._mcFlyCards.length - 1; i >= 0; i--) {
      this._mcFlyCards[i].t += dt;
      if (this._mcFlyCards[i].t >= this._mcFlyCards[i].dur) this._mcFlyCards.splice(i, 1);
    }

    if (this._mcCard && typeof this._mcCard.age === 'number') {
      this._mcCard.age = Math.min(10, this._mcCard.age + dt);
    }

    if (this._mcPhase === 'story' && this._mcStory?.active) {
      this._mcStory.update(dt);
      return;
    }

    if (this._mcPhase === 'finale' && this._mcFinale?.active) {
      this._mcFinale.update(dt);
      return;
    }

    if (this._mcPhase === 'play' && this._mcAct) {
      const wDt = this._mcFeel.scale(dt);
      this._mcPlayT += wDt;
      const input = this._mcGatherInput(wDt);
      const res = this._mcAct.update(wDt, input, this._mcCtxInfo());
      this._mcActState = res;
      if (res) {
        this._mcActMode = res.mode || 'room';
        if (res.objectiveText) this._mcObjective = res.objectiveText;
        if (res.causeGaugeData) this._mcCauseData = res.causeGaugeData;
        this._mcOffscreen = res.offscreenTargets || [];
        this._mcUpdateCamera(wDt, res.cameraTarget);

        // Unasked 3-tier Ajji hint check (never over modals, cooldown 15 s)
        if (res.hintState && !res.hintState.modalOpen) {
          const hint = M.nextHint(res.hintState, this._mcHintMem, this._mcPlayT, false);
          if (hint) {
            this._mcActiveHint = { ...hint, until: this._mcPlayT + 7.0, age: 0 };
          }
        } else if (res.hintState?.modalOpen) {
          this._mcActiveHint = null;
        }
      }

      if (this._mcActiveHint) {
        this._mcActiveHint.age += dt;
        if (this._mcPlayT >= this._mcActiveHint.until) this._mcActiveHint = null;
      }
    } else if (this._mcAct && !this._mcCamView && this._mcActState?.cameraTarget) {
      this._mcUpdateCamera(0, this._mcActState.cameraTarget);
    }
  }

  busy() {
    if (this._mcPhase === 'story' && this._mcStory?.active) return true;
    if (this._mcPhase === 'finale' && this._mcFinale?.active) return true;
    if (this._mcAuto) return true;
    if (this._mcCard && this._mcCard.age < 0.45) return true;
    if (this._mcFlyCards.length > 0 || this._mcParts.count > 0 || this._mcPops.count > 0 || this._mcToast) return true;
    if (this._mcFeel.busy()) return true;
    if (this._mcPhase === 'play' && this._mcActState?.busy) return true;
    if (this._mcActiveHint) return true;
    return false;
  }

  // -- Drawing (overrides StoryScene._draw for fitLogical) --------------------

  _draw(ctx) {
    if (!this.colors) return;
    this._mcFit();
    const c = this.colors;
    const W = this._mcW;
    const H = this._mcH;
    const t = this._clock;

    ctx.save();
    ctx.setTransform(this._mcK, 0, 0, this._mcK, 0, 0);
    ctx.clearRect(0, 0, W, H);

    if (this._mcPhase === 'story' && this._mcStory?.active) {
      this._mcStory.draw(ctx, c, W, H, K.isLight(c), { shape: this._mcMode });
    } else if (this._mcPhase === 'finale' && this._mcFinale?.active) {
      this._mcFinale.draw(ctx, c, W, H, K.isLight(c));
    } else {
      this._mcDrawWorldAndHud(ctx, c, t);
    }

    this._burst.draw(ctx);
    if (this._fade < 1) {
      ctx.fillStyle = alpha(c.bgDeep, 1 - this._fade);
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  _mcDrawWorldAndHud(ctx, c, t) {
    const L = this._mcLayout;
    const W = this._mcW;
    const H = this._mcH;

    if (!this._mcCamView && this._mcActState?.cameraTarget) {
      this._mcUpdateCamera(0, this._mcActState.cameraTarget);
    }
    const cam = this._mcCamView || {
      S: 60, x0: 0, y0: 54, camX: 0, camY: 0, viewW: 11.5, viewH: 5.4,
      X: (wx) => wx * 60, Y: (wy) => wy * 60 + 54,
      toWorld: (sx, sy) => ({ x: sx / 60, y: (sy - 54) / 60 }),
    };

    // 1. World (Act room or dive)
    ctx.save();
    this._mcFeel.apply(ctx);
    if (this._mcAct) {
      this._mcAct.draw(ctx, c, L, cam, t);
    }
    ctx.restore();

    // 2. Off-screen target edge arrows in dive
    if (this._mcActMode === 'dive' && this._mcOffscreen.length) {
      const arrows = this._mcOffscreen.map((tg) => ({
        sx: cam.X(tg.x),
        sy: cam.Y(tg.y),
        label: tg.label,
      }));
      K.drawEdgeArrows(ctx, c, W, H, arrows);
    }

    // 3. Top HUD bar
    this._mcDrawHud(ctx, c, L, t);

    // 4. Flying card animations into 9-gap table frame
    for (const fc of this._mcFlyCards) {
      const u = clamp(fc.t / fc.dur, 0, 1);
      const e = 1 - Math.pow(1 - u, 3);
      const fx = fc.x0 + (fc.x1 - fc.x0) * e;
      const fy = fc.y0 + (fc.y1 - fc.y0) * e - Math.sin(u * Math.PI) * 38;
      const sc = 1 - 0.45 * e;
      K.drawMiniCard(ctx, c, fx - 20 * sc, fy - 24 * sc, 40 * sc, 48 * sc, { sym: fc.sym, col: c.good }, { tested: true });
    }

    // 5. Ajji 3-tier hint glass bubble (ONLY in live play, never over cards/modals)
    if (this._mcPhase === 'play' && this._mcActiveHint && !this._mcActState?.hintState?.modalOpen) {
      K.drawGlassBubble(ctx, c, L.mentorRect, this._mcActiveHint.text, {
        speaker: 'Ajji (Hint ' + this._mcActiveHint.tier + '/3)',
        speakerCol: c.good,
        alpha: 0.78,
        rim: c.accent,
        size: L.shape === 'short' ? 12 : 13,
      });
    }

    // 6. Frosted phone touch pad (ONLY when padOn is true!)
    const padOn = this._mcPadOn();
    this._mcPadDrawList = padOn
      ? K.drawTouchPad(ctx, c, L, {
          padOn: true,
          pressed: this._mcPadHeld,
          showJump: this._mcActMode === 'dive',
          showVertical: this._mcActMode === 'dive' && this._mcActId === 1,
          showDown: this._mcActMode === 'dive' && this._mcActId !== 1,
        })
      : [];

    // 7. Particles & popups (suppressed when an act modal such as 3-Dial Sheet is open)
    if (this._mcPhase === 'play' && !this._mcActState?.hintState?.modalOpen) {
      this._mcParts.draw(ctx);
      this._mcPops.draw(ctx, c);
    }

    // 8. Toast notification
    if (this._mcToast) {
      const a = clamp(this._mcToast.life / 0.4, 0, 1);
      chip(ctx, c, this._mcToast.text, W / 2, L.hudRect.h + 26, { bg: c.bgSurface, ink: c.label, size: 13, alpha: a });
    }

    // 9. Modal cards (Honesty, Predict, Goal, Cause, Isotope, End, Pause)
    this._mcCardBoxes = {};
    this._mcPauseStoryBoxes = [];
    if (this._mcCard && this._mcPhase !== 'play') {
      this._mcCardBoxes = K.drawModalCard(ctx, c, W, H, this._mcCard);
      if (this._mcPhase === 'pause') {
        this._mcDrawPauseStoryChips(ctx, c, W, H);
      }
    }
  }

  _mcDrawHud(ctx, c, L, t) {
    ctx.save();
    // Subtle top bar backdrop
    ctx.fillStyle = alpha(c.bgDeep, 0.72);
    ctx.fillRect(0, 0, L.W, L.hudRect.h);
    ctx.strokeStyle = alpha(c.stroke, 0.5);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, L.hudRect.h);
    ctx.lineTo(L.W, L.hudRect.h);
    ctx.stroke();

    // Act badge
    const ar = L.actChipRect;
    rr(ctx, ar.x, ar.y, ar.w, ar.h, 10);
    ctx.fillStyle = alpha(c.bgSurface, 0.9);
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = c.label;
    const actFs = K.minFont(L.shape === 'short' ? 11 : 12.5);
    const actTag = K.fitLabel(ctx, c, 800, actFs, ['Act ' + this._mcActId + (this._mcActMode === 'dive' ? ' Dive' : ''), 'Act ' + this._mcActId, 'A' + this._mcActId], ar.w - 8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(actTag, ar.x + ar.w / 2, ar.y + ar.h / 2 + 1);

    // Hero gauge: 9-gap periodic table frame
    K.drawTableFrame(ctx, c, L.heroGaugeRect, this._mcStampedSet(), this._mcActId, t);

    // Cause gauge
    K.drawCauseGauge(ctx, c, L.causeGaugeRect, this._mcActId, this._mcCauseData);

    // Objective bar
    K.drawObjectiveBar(ctx, c, L.objectiveRect, this._mcObjective);

    // Ajji "?" portrait button
    const mood = this._mcActiveHint ? this._mcActiveHint.mood : 'default';
    K.drawHudPortrait(ctx, c, L.ajjiBtn, this._mcAjjiImg(mood), { active: !!this._mcActiveHint });

    // Pause button
    K.drawPauseChip(ctx, c, L.pauseBtn);
    ctx.restore();
  }

  _mcDrawPauseStoryChips(ctx, c, W, H) {
    const order = this._mcMod.storyData?.STORY_ORDER || ['a1-in', 'a1-out', 'a2-in', 'a2-out', 'a3-in', 'a3-out', 'fin-in', 'fin-out'];
    const labels = this._mcMod.storyData?.STORY_CHIP || {};
    const seen = order.filter((id) => this._mcSave.seen.includes(id));
    if (!seen.length) return;

    const port = W < 500;
    const short = !port && H <= 400;
    const cw = Math.min(W - 24, port ? 360 : 520);
    const ch = Math.min(H - 16, port ? 456 : short ? 336 : 404);
    const cy = Math.max(8, (H - ch) / 2);
    const leftX = (W - cw) / 2 + 20;
    const maxRight = (W + cw) / 2 - 16;
    let y = cy + (short ? 218 : 254);
    const rowStep = short ? 24 : 28;
    const chipSize = K.minFont(short ? 10 : 11);

    ctx.save();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, K.minFont(11), true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Story:', leftX, y);
    const storyW = ctx.measureText('Story:').width + 8;
    let x = leftX + storyW;
    const wrapX = leftX + storyW;
    ctx.font = font(c, 800, chipSize, true);
    for (const id of seen) {
      const txt = labels[id] || id;
      const estW = ctx.measureText(txt).width + 20;
      if (x + estW > maxRight && x > wrapX) {
        x = wrapX;
        y += rowStep;
      }
      if (y > cy + ch - 52) break;
      const b = chip(ctx, c, txt, x, y, { bg: c.raised, ink: c.label, size: chipSize, align: 'left' });
      this._mcPauseStoryBoxes.push({ id, x: b.x0, y: b.y0, w: b.w, h: b.h });
      x += b.w + 6;
    }
    ctx.restore();
  }

  // -- Pointer Routing (overrides StoryScene._pointer for fitLogical) ---------

  _pointer(kind, e) {
    const cv = this.canvas || this._canvas;
    if (!cv || !this.colors) return;
    this.animateFor(2500);
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const sx = ((e.clientX - r.left) / r.width) * this._mcW;
    const sy = ((e.clientY - r.top) / r.height) * this._mcH;
    const pid = e.pointerId ?? 0;

    if (e.pointerType === 'touch') this._mcTouchSeen = true;

    if (kind === 'down') {
      try { cv.setPointerCapture?.(pid); } catch (_) { /* synthetic events */ }
      this._mcOnPointerDown(sx, sy, pid);
    } else if (kind === 'move') {
      this._mcOnPointerMove(sx, sy, pid);
    } else {
      this._mcOnPointerUp(sx, sy, pid);
    }
  }

  _mcOnPointerDown(sx, sy, pid) {
    // 1. Cutscene story
    if (this._mcPhase === 'story' && this._mcStory?.active) {
      this._mcStory.pointerDown(sx, sy);
      return;
    }

    // 2. Finale
    if (this._mcPhase === 'finale' && this._mcFinale?.active) {
      this._mcFinale.pointerDown?.(sx, sy);
      return;
    }

    // 3. Modal cards
    if (this._mcPhase !== 'play') {
      this._mcHandleModalClick(sx, sy);
      return;
    }

    // 4. HUD Ajji portrait & Pause buttons
    const L = this._mcLayout;
    if (hitCircle(L.pauseBtn, sx, sy, 6)) {
      this._mcSetPaused(true);
      return;
    }
    if (hitCircle(L.ajjiBtn, sx, sy, 6)) {
      this._mcAskHint();
      return;
    }

    // 5. Frosted phone touch pad (when padOn)
    if (this._mcPadOn() && this._mcPadDrawList.length) {
      for (const b of this._mcPadDrawList) {
        if (Math.hypot(sx - b.cx, sy - b.cy) <= b.r + 8) {
          this._mcPid.set(pid, b.id);
          this._mcPadHeld[b.id] = true;
          this._mcPadEdges.add(b.id);
          return;
        }
      }
    }

    // 6. Active Act world pointer
    if (this._mcAct && this._mcCamView) {
      const w = this._mcCamView.toWorld(sx, sy);
      this._mcAct.pointerDown(w.x, w.y, sx, sy, L);
    }
  }

  _mcOnPointerMove(sx, sy, pid) {
    if (this._mcPid.has(pid)) return;
    if (this._mcPhase === 'play' && this._mcAct && this._mcCamView) {
      const w = this._mcCamView.toWorld(sx, sy);
      this._mcAct.pointerMove(w.x, w.y, sx, sy, this._mcLayout);
    }
  }

  _mcOnPointerUp(sx, sy, pid) {
    if (this._mcPid.has(pid)) {
      const id = this._mcPid.get(pid);
      this._mcPid.delete(pid);
      // Release only if no other pointer still holds this button
      let still = false;
      for (const v of this._mcPid.values()) if (v === id) still = true;
      if (!still) this._mcPadHeld[id] = false;
      return;
    }
    if (this._mcPhase === 'play' && this._mcAct && this._mcCamView) {
      const w = this._mcCamView.toWorld(sx, sy);
      this._mcAct.pointerUp(w.x, w.y, sx, sy, this._mcLayout);
    }
  }

  _mcHandleModalClick(sx, sy) {
    const b = this._mcCardBoxes || {};
    const p = this._mcPhase;

    if (p === 'honesty' || p === 'goal' || p === 'cause' || p === 'isotope') {
      if (hitBox(b.primary, sx, sy, 12) || (this._mcCard && this._mcCard.age > 0.25)) {
        this._mcDismissModal();
      }
      return;
    }

    if (p === 'predict-pre' || p === 'predict') {
      for (const opt of (b.opts || [])) {
        if (hitBox(opt, sx, sy, 4)) {
          this._mcPickPredict(opt.id);
          return;
        }
      }
      return;
    }

    if (p === 'end') {
      if (hitBox(b.secondary, sx, sy, 10)) {
        this._mcStartLevel(this._mcActId, { skipStory: true });
        return;
      }
      if (hitBox(b.primary, sx, sy, 10)) {
        this._mcContinueFromEnd();
        return;
      }
      return;
    }

    if (p === 'pause') {
      if (hitBox(b.primary, sx, sy, 10)) {
        this._mcSetPaused(false);
        return;
      }
      if (hitBox(b.secondary, sx, sy, 10)) {
        this._mcSetPaused(false);
        this._mcStartLevel(this._mcActId, { skipStory: true, skipCards: true });
        return;
      }
      for (const st of this._mcPauseStoryBoxes) {
        if (hitBox(st, sx, sy, 6)) {
          this._mcPrevPhase = 'pause';
          if (st.id === 'fin-in') {
            this._mcPlayFinale({ onDone: () => this._mcSetPaused(true) });
          } else {
            this._mcPlayStory(st.id, () => this._mcSetPaused(true));
          }
          return;
        }
      }
      for (const it of (b.items || [])) {
        if (hitBox(it, sx, sy, 4)) {
          if (it.locked) {
            this._mcToastSay('Finish the earlier act first to unlock this level.', 2.2);
            return;
          }
          const num = Number(String(it.id).replace('act-', ''));
          if (num >= 1 && num <= 4) {
            this._mcCard = null;
            this._mcStartLevel(num, { forceIn: true });
          }
          return;
        }
      }
    }
  }

  // -- Test & Autopilot Hooks (this.mcRun and window.mcRun) -------------------

  _mcInstallHooks() {
    const scene = this;
    const tick = (n = 1) => {
      for (let i = 0; i < n; i++) {
        const d = 1 / 60;
        scene._clock += d;
        scene._age += d;
        scene._fade = 1;
        scene._burst.update(d);
        scene.update(d);
      }
    };
    const redraw = () => {
      if (scene._ctx) scene._draw(scene._ctx);
    };

    const api = {
      get act() { return scene._mcActId; },
      get mode() { return scene._mcActMode; },
      get phase() { return scene._mcPhase; },
      get storyAt() { return api.storyState(); },

      storyState() {
        const st = scene._mcStory ? scene._mcStory.state : { id: null, index: -1, total: 0, panelId: null, active: false };
        return {
          ...st,
          last: scene._mcStoryLastId,
          phase: scene._mcPhase,
          act: scene._mcActId,
          mode: scene._mcActMode,
          unlocked: scene._mcSave.unlocked,
          seen: [...scene._mcSave.seen],
        };
      },

      story(id) {
        if (id === 'fin-in') {
          scene._mcPlayFinale();
          tick(1);
          redraw();
          return api.storyState();
        }
        const ok = scene._mcPlayStory(id);
        tick(1);
        redraw();
        return { played: ok, ...api.storyState() };
      },

      nextStory() {
        if (scene._mcStory?.active) scene._mcStory.next();
        else if (scene._mcFinale?.active) scene._mcFinale.next?.();
        tick(1);
        redraw();
        return api.storyState();
      },

      skipStory() {
        if (scene._mcStory?.active) scene._mcStory.skip();
        else if (scene._mcFinale?.active) scene._mcFinale.skip?.();
        tick(1);
        redraw();
        return api.storyState();
      },

      loadLevel(n, opts = {}) {
        const ok = scene._mcStartLevel(n, opts);
        tick(1);
        redraw();
        return { ok, ...api.storyState() };
      },

      jumpTo(target, opts = {}) {
        if (scene._mcStory?.active) scene._mcStory.skip();
        if (target === 'play' || target === 'room') {
          scene._mcIntroQueue = [];
          scene._mcCard = null;
          scene._mcPhase = 'play';
          if (target === 'room' && scene._mcAct?.exitDive) scene._mcAct.exitDive();
        } else if (target === 'dive') {
          scene._mcIntroQueue = [];
          scene._mcCard = null;
          scene._mcPhase = 'play';
          if (scene._mcAct?.enterDive) scene._mcAct.enterDive();
        } else if (target === 'end') {
          return api.toEnd();
        } else if (target === 'pause') {
          scene._mcSetPaused(true);
        } else if (target === 'honesty' || target === 'predict-pre' || target === 'predict' || target === 'goal') {
          scene._mcIntroQueue = [target];
          scene._mcNextIntroCard();
        } else if (typeof target === 'string' && /^(a[1-3]-(in|out)|fin-(in|out))$/.test(target)) {
          return api.story(target);
        } else if (typeof target === 'number') {
          return api.loadLevel(target, opts);
        }
        tick(1);
        redraw();
        return api.getState();
      },

      pick(optId) {
        scene._mcPickPredict(optId);
        tick(1);
        redraw();
        return api.getState();
      },

      toEnd() {
        if (scene._mcStory?.active) scene._mcStory.skip();
        scene._mcIntroQueue = [];
        scene._mcCard = null;
        scene._mcPhase = 'play';
        if (scene._mcAct?.finishFast) {
          const done = scene._mcAct.finishFast();
          scene._mcOpenEndCard(done.actId, done.testsUsed, done.mistakes, done.summary);
        } else {
          scene._mcOpenEndCard(scene._mcActId, 3, [], {});
        }
        tick(2);
        redraw();
        return api.getState();
      },

      step(ms = 16.67) {
        const frames = Math.max(1, Math.round(ms / (1000 / 60)));
        tick(frames);
        redraw();
        return api.getState();
      },

      demo(routeName = 'main') {
        if (scene._mcStory?.active) scene._mcStory.skip();
        scene._mcIntroQueue = [];
        scene._mcCard = null;
        scene._mcPhase = 'play';
        scene._mcAuto = { route: routeName, sync: false };
        scene.animateFor(3000);
        return true;
      },

      route(routeName = 'main', maxSec = 90) {
        if (scene._mcStory?.active) scene._mcStory.skip();
        scene._mcIntroQueue = [];
        scene._mcCard = null;
        scene._mcPhase = 'play';
        scene._mcAuto = { route: routeName, sync: true };
        const maxFrames = Math.round(maxSec * 60);
        const causesSeen = [];
        for (let i = 0; i < maxFrames; i++) {
          tick(1);
          if (scene._mcPhase === 'cause') {
            causesSeen.push(scene._mcCard?.id || 'cause');
            if (routeName === 'fail') break;
            scene._mcDismissModal();
          }
          if (scene._mcPhase === 'end') break;
        }
        scene._mcAuto = null;
        redraw();
        return {
          ...api.getState(),
          route: routeName,
          causesSeen,
          stars: scene._mcCard?.kind === 'end' ? scene._mcCard.stars : 0,
        };
      },

      getState() {
        return {
          v: 1,
          act: scene._mcActId,
          mode: scene._mcActMode,
          phase: scene._mcPhase,
          card: scene._mcCard ? { kind: scene._mcCard.kind, id: scene._mcCard.id || null, title: scene._mcCard.title || null, stars: scene._mcCard.stars ?? null, compareLine: scene._mcCard.compareLine ?? null, tryDifferently: scene._mcCard.tryDifferently ?? null } : null,
          objective: scene._mcObjective,
          causeGauge: scene._mcCauseData,
          padOn: scene._mcPadOn(),
          layout: { W: scene._mcW, H: scene._mcH, mode: scene._mcMode, css: scene._mcCss },
          save: JSON.parse(JSON.stringify(scene._mcSave)),
          actState: scene._mcAct?.getSnapshot ? scene._mcAct.getSnapshot() : null,
        };
      },

      setState(s) {
        if (!s || typeof s !== 'object') return api.getState();
        if (s.save) scene._mcApplySave(s.save);
        else if (s.v === 1 && 'unlocked' in s) scene._mcApplySave(s);
        if (s.act && s.act !== scene._mcActId) scene._mcMountAct(s.act);
        if (s.actState && scene._mcAct?.setSnapshot) scene._mcAct.setSnapshot(s.actState);
        if (s.phase) scene._mcPhase = s.phase;
        scene._mcPersist();
        tick(1);
        redraw();
        return api.getState();
      },

      hints() {
        return {
          active: scene._mcActiveHint ? { ...scene._mcActiveHint } : null,
          mem: JSON.parse(JSON.stringify(scene._mcHintMem)),
          hintState: scene._mcActState?.hintState ? JSON.parse(JSON.stringify(scene._mcActState.hintState)) : null,
          ask: () => { const h = scene._mcAskHint(); redraw(); return h; },
        };
      },

      room() {
        const r = scene._mcAct?.getRoom?.();
        return r ? r.getSnapshot() : null;
      },

      dive() {
        return scene._mcAct?.getSnapshot?.()?.dive || null;
      },

      /** Client (CSS px) point of a world point, for real-mouse tests. */
      screenOf(wx, wy) {
        const v = scene._mcCamView;
        const cv = scene.canvas || scene._canvas;
        if (!v || !cv) return null;
        const r = cv.getBoundingClientRect();
        return { x: r.left + (v.X(wx) / scene._mcW) * r.width, y: r.top + (v.Y(wy) / scene._mcH) * r.height };
      },

      menuBoxes() {
        return {
          card: scene._mcCardBoxes,
          story: scene._mcPauseStoryBoxes,
          ajjiBtn: scene._mcLayout.ajjiBtn,
          pauseBtn: scene._mcLayout.pauseBtn,
        };
      },

      padBoxes() {
        return {
          padOn: scene._mcPadOn(),
          buttons: scene._mcPadDrawList,
          layout: scene._mcLayout.padBoxes,
          trayRect: scene._mcLayout.trayRectRoom,
          trayBoxes: scene._mcAct?.getTrayBoxes ? scene._mcAct.getTrayBoxes() : [],
          css: scene._mcCss,
        };
      },

      layout(m) {
        scene._mcForce = m || null;
        scene._mcFit();
        redraw();
        return { mode: scene._mcMode, W: scene._mcW, H: scene._mcH };
      },

      touch(v = true) {
        scene._mcPadForce = v == null ? null : !!v;
        scene._mcTouchSeen = !!v;
        redraw();
        return scene._mcPadOn();
      },

      setReduced(b) {
        setReduced(b);
        scene._mcReduced = reducedMotion();
        scene._mcFeel.reduced = scene._mcReduced;
        return scene._mcReduced;
      },

      pause(v = true) {
        scene._mcSetPaused(!!v);
        redraw();
        return scene._mcPhase === 'pause';
      },

      tap(sx, sy) {
        scene._mcOnPointerDown(sx, sy, 1);
        scene._mcOnPointerUp(sx, sy, 1);
        tick(1);
        redraw();
        return api.getState();
      },
    };

    this.mcRun = api;
    try {
      globalThis.mcRun = api;
    } catch (_) {
      /* read-only globalThis */
    }
  }
}
