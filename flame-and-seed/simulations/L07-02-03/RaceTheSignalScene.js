/**
 * RaceTheSignalScene - blk-l07-02-03-s02 (observe). Race the lesson's four
 * cables on Ajji's bench: set the lockout to nothing and poke the middle, set it
 * back and watch the wave keep going one way, then race a thin cable against a
 * thick one, add the sleeve with gaps, and finally build the fastest cable that
 * costs the fewest coins per metre.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens     - the wall drawn as before; the sleeve is a wrapping cell's own
 *                wall; each cable is watched at its own slow speed, and the
 *                speeds in the readouts are the real ones.
 *   1 No lock  - lockout 0. Poke the middle: two waves, one each way.
 *   2 Lockout  - lockout 1.5 ms. Poke the middle again: one way, and it does
 *                not turn back at the end.
 *   3 Race     - thin against thick on one shared clock, read both speeds.
 *   4 Sleeve   - the thin cable gets the sleeve with gaps and races the bare
 *                thick one; watch where the wave appears.
 *   5 Build    - four cables, speed and coins per metre; the trade, not a
 *                free win.
 *
 * Canvas: a wave running a cable is continuous motion and drawn apparatus;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, rr, darken } from '../shared/StoryKit.js';
import {
  Wave, CABLES, BUILD_ORDER, drawBench, drawLane, drawReadout, drawSpeedBar, cushion,
  hintPulse, speedText, coinsText, thickText, lapseOf, raceRate,
  RACE_MS, LOCKOUT_MS, VERDICT_S, CABLE_MM, LANE_X0, LANE_X1, DOT, TIMES,
} from './SignalKit.js';

const S_LENS = 0, S_NOLOCK = 1, S_LOCK = 2, S_RACE = 3, S_SLEEVE = 4, S_BUILD = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_NOLOCK, dwellMs: null }],
  [{ idx: S_LOCK, dwellMs: null }],
  [{ idx: S_RACE, dwellMs: null }],
  [{ idx: S_SLEEVE, dwellMs: null }],
  [{ idx: S_BUILD, dwellMs: null }],
];

const LOCKS = { none: 0, some: LOCKOUT_MS };
const LANE_A = 168, LANE_B = 296;
const CARDS = { x: 40, w: 600, h: 78 };
const GRID = { x: 40, y: 222, w: 600, h: 84, gap: 14 };

export class RaceTheSignalScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Two nerve cables on a bench. With the lockout at zero, a poke in the middle sends a wave each way and the cable ' +
    'rings. With the lockout back at 1.5 milliseconds, the same poke sends one wave one way and it never turns back. ' +
    'In a race on one clock a thin bare cable covers 6.3 millimetres of the 10 drawn, a thick bare cable covers all 10, ' +
    'and a sleeved cable covers all 10 by jumping from gap to gap. The speeds are 5, 25 and 50 metres per second, ' +
    'costing 1, 100 and 6 coins per metre, so the sleeved thin cable is the fastest and costs six coins a metre ' +
    'against the thin bare cable\'s one.';

  static CONTROLS = [
    { type: 'select', id: 'lock', label: 'Gate lockout:', options: [
      { value: 'none', label: '0 ms (none)' },
      { value: 'some', label: `1.5 ms` },
    ] },
    { type: 'button', id: 'poke', label: 'Poke the middle' },
    { type: 'button', id: 'race', label: 'Race them' },
    { type: 'select', id: 'build', label: 'Cable to build:', options: BUILD_ORDER.map((k) => ({ value: k, label: `${CABLES[k].label} ${DOT} ${thickText(CABLES[k])}` })) },
  ];

  constructor(container, config) {
    super(container, config);
    this._lock = 'some';
    this._build = 'thin';
    this._a = null;
    this._b = null;
    this._won = -1;          // when the learner found the best build
    this._verdictAge = -1;   // drives the verdict chips
    this._verdict = null;
    this._tried = {};
    this._ran = false; // the learner has actually set a wave off
  }

  lensRows(c) {
    const w = new Wave({ spec: 'sleeved' });
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); },
        text: 'insulation: a sleeve with gaps', sub: 'another cell\'s own wall, wound on' },
      { icon: (g, x, y) => { g.fillStyle = c.s1; g.fillRect(x - 12, y - 1.5, 24, 3); g.fillStyle = c.labelMuted; g.fillRect(x - 12, y + 6, 24, 2.5); },
        text: 'each cable watched at its own speed', sub: `up to ${lapseOf(50).toLocaleString('en-US')}x slower than life` },
      { icon: (g, x, y) => { g.fillStyle = c.label; g.font = font(c, 800, 14, true); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('m/s', x, y); },
        text: 'the speeds are the real ones', sub: 'and the coins per metre are ours' },
    ];
  }

  enter(stage) {
    this._a = null;
    this._b = null;
    this._verdict = null;
    this._verdictAge = -1;
    this._ran = false;
    this._lock = stage === S_NOLOCK ? 'none' : 'some';
    this._build = stage === S_SLEEVE ? 'sleeved' : 'thin';
    this._make();
  }

  // -- the two lanes ----------------------------------------------------------

  _make() {
    const st = this.stage;
    const rate = st === S_RACE || st === S_SLEEVE ? raceRate() : undefined;
    const limit = st === S_RACE || st === S_SLEEVE ? RACE_MS : 0;
    if (st === S_RACE) {
      this._a = new Wave({ spec: 'thin', rate, limit });
      this._b = new Wave({ spec: 'thick', rate, limit });
    } else if (st === S_SLEEVE) {
      this._a = new Wave({ spec: 'sleeved', rate, limit });
      this._b = new Wave({ spec: 'thick', rate, limit });
    } else if (st === S_BUILD) {
      this._a = new Wave({ spec: this._build });
      this._b = null;
    } else {
      this._a = new Wave({ spec: 'thin', lock: LOCKS[this._lock] });
      this._b = null;
    }
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'lock') return !(st === S_NOLOCK || st === S_LOCK);
    if (id === 'poke') return !(st === S_NOLOCK || st === S_LOCK);
    if (id === 'race') return !(st === S_RACE || st === S_SLEEVE);
    if (id === 'build') return st !== S_BUILD;
    return false;
  }

  isControlDisabled() { return this._goes(); }

  getControlValue(id) {
    if (id === 'lock') return this._lock;
    if (id === 'build') return this._build;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'lock') {
      this._lock = value;
      this._a = new Wave({ spec: 'thin', lock: LOCKS[value] });
    } else if (id === 'build') {
      this._pick(value);
      return;
    } else if (id === 'poke') {
      this._a.poke(CABLE_MM / 2);
      this._b?.poke(CABLE_MM / 2);
      this._ran = true;
      this._verdict = null;
      this._verdictAge = -1;
    } else if (id === 'race') {
      this._a.send(0.3, 1);
      this._b.send(0.3, 1);
      this._ran = true;
      this._verdict = null;
      this._verdictAge = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._goes()) return;
    if (this.stage === S_NOLOCK || this.stage === S_LOCK) {
      if (p.y > LANE_A - 40 && p.y < LANE_A + 60) {
        this._a.poke(CABLE_MM / 2);
        this._ran = true;
        this._verdict = null;
        this._verdictAge = -1;
      }
    } else if (this.stage === S_BUILD) {
      const i = Math.floor((p.y - GRID.y) / (GRID.h + GRID.gap));
      const col = p.x > GRID.x + GRID.w / 2 ? 1 : 0;
      const k = i * 2 + col;
      if (i >= 0 && i < 2 && k < BUILD_ORDER.length) this._pick(BUILD_ORDER[k]);
    }
  }

  _pick(key) {
    this._build = key;
    this._a = new Wave({ spec: key });
    this._tried[key] = true;
    // The resolve is a trade, not a free win, and the four cards above are
    // what teaches it: 1 / 6 / 100 / 130 coins a metre. The sleeved cable wins
    // on speed and pays six times the thin bare cable's price for it, so its
    // chip names the price. The thin bare cable is the other end of the same
    // trade, and its chip says what the one coin a metre buys.
    if (key === 'sleeved') {
      if (this._won < 0) { this._won = 0; this.celebrate(340, 180); }
      this._verdict = 'fastest, for six coins a metre';
    } else if (key === 'thin') {
      this._verdict = 'cheapest, and far too slow';
    } else {
      this._verdict = null;
    }
    this._verdictAge = this._verdict ? 0 : -1;
    this.requestUiUpdate?.();
  }

  _goes() {
    return !!(this._a?.settling || this._b?.settling);
  }

  // -- the run ----------------------------------------------------------------

  update(d) {
    this._a.step(d);
    this._b?.step(d);
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._goes() || !this._ran) return;
    // the run is over: read it out once
    if (this._verdict) return;
    if (this.stage === S_NOLOCK || this.stage === S_LOCK) {
      this._verdict = this.stage === S_NOLOCK ? 'both ways' : 'one way only';
      this._verdictAge = 0;
    } else if (this.stage === S_RACE || this.stage === S_SLEEVE) {
      // the real ratio between the two lanes, not the speed of one of them
      const a = this._a.spec.v, b = this._b.spec.v;
      const k = Math.round(Math.max(a, b) / Math.min(a, b));
      this._verdict = `${k} ${TIMES} faster`;
      this._verdictAge = 0;
    }
  }

  busy() { return this._goes() || (this._verdictAge >= 0 && this._verdictAge < VERDICT_S); }

  // -- the frame --------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    if (this.stage === S_LENS) return;
    const st = this.stage;

    if (st === S_NOLOCK || st === S_LOCK) this._drawDirection(ctx, c, t);
    else if (st === S_RACE || st === S_SLEEVE) this._drawRace(ctx, c, t);
    else this._drawBuild(ctx, c, t);
  }

  _drawDirection(ctx, c, t) {
    const w = this._a;
    const locked = this.stage === S_LOCK;
    drawLane(ctx, c, LANE_A, w.spec, w, t, { showName: true });
    const sp = CABLES[w.spec.id];
    pill(ctx, c, 'a wave, and where it goes', 16, 30, { bg: c.labelMuted, size: 15, align: 'left' });

    const x = CARDS.x, y = 286;
    drawReadout(ctx, c, x, y, 292, CARDS.h, {
      label: 'gate lockout', value: locked ? '1.5 ms' : 'none', col: locked ? c.s1 : c.s6, big: 30,
      sub: locked ? 'after it fires' : 'spots can refire',
    });
    drawReadout(ctx, c, x + 308, y, 292, CARDS.h, {
      label: 'the wave', value: this._verdict ?? '?', col: this._verdict ? c.good : c.accent, big: 24,
      sub: 'after the poke',
    });

    if (!this._goes() && !this._verdict) {
      pill(ctx, c, 'poke the middle', LANE_X0 + 260, LANE_A + 66, { bg: c.accent, size: 15, scale: hintPulse(t) });
    }
    if (this._verdict) {
      const q = popAt(this._verdictAge, 0.1);
      if (q) {
        pill(ctx, c, this._verdict, 340, 412, { bg: c.good, size: 16, ...q });
        if (locked) pill(ctx, c, 'cannot turn back', 340, 448, { bg: c.labelMuted, size: 14, ...popAt(this._verdictAge, 0.5) });
        else pill(ctx, c, 'and back again', 340, 448, { bg: c.warning, size: 14, ...popAt(this._verdictAge, 0.5) });
      }
    }
    // the locked spot, named, once the wave has run
    if (locked && w.lit.some((v, i) => v > 0.05 && w.lockT[i] > 0.2)) {
      pill(ctx, c, 'locked: 1.5 ms', LANE_X0 + 120, LANE_A - 50, { bg: c.s6, size: 14 });
    }
  }

  _drawRace(ctx, c, t) {
    pill(ctx, c, 'one clock, both cables', 16, 30, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, `${RACE_MS} ms of nerve time`, LANE_X1, 30, { bg: c.labelMuted, size: 14, align: 'right' });
    const A = this._a, B = this._b;
    drawLane(ctx, c, LANE_A, A.spec, A, t, { showSpeed: false });
    drawLane(ctx, c, LANE_B, B.spec, B, t, { showSpeed: false });

    // speed bars: the ratio is the shape, not just the number. The label sits
    // to the left of its own bar, never over it.
    const bx = CARDS.x, bw = CARDS.w - 168;
    for (const [i, w] of [A, B].entries()) {
      const y = LANE_A + 46 + i * (LANE_B - LANE_A + 30);
      drawSpeedBar(ctx, c, bx + 112, y, bw, 12, w.spec.v, { col: i ? c.s2 : c.s1 });
      pill(ctx, c, speedText(w.spec), bx + 100, y + 6, { bg: i ? c.s2 : c.s1, size: 14, align: 'right' });
    }
    // how far each got. The figure is the lane's high-water mark, not its lit
    // trail: it climbs while the lane runs and is frozen the moment the window
    // closes, so the two cards settle on the ratio the race was about instead
    // of both reading 0.0 mm once the trail has faded.
    const reached = (w) => w.peak;
    drawReadout(ctx, c, CARDS.x, 398, 292, CARDS.h, {
      label: A.spec.label, value: `${reached(A).toFixed(1)} mm`, col: c.s1, big: 26, sub: 'of 10 mm',
    });
    drawReadout(ctx, c, CARDS.x + 308, 398, 292, CARDS.h, {
      label: B.spec.label, value: `${reached(B).toFixed(1)} mm`, col: c.s2, big: 26, sub: 'of 10 mm',
    });

    if (!this._goes() && !this._verdict) {
      pill(ctx, c, 'race them', 340, 350, { bg: c.accent, size: 15, scale: hintPulse(t) });
    }
    if (this._verdict) {
      const q = popAt(this._verdictAge, 0.1);
      if (q) {
        pill(ctx, c, this._verdict, 340, 482, { bg: c.good, size: 16, ...q });
        if (this.stage === S_SLEEVE) {
          pill(ctx, c, 'it appears at the gaps', 340, 440, { bg: c.warning, size: 14, ...popAt(this._verdictAge, 0.5) });
        }
      }
    }
  }

  _drawBuild(ctx, c, t) {
    const spec = CABLES[this._build];
    pill(ctx, c, 'speed against coins', 16, 30, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'tap a card to build it', LANE_X1, 30, { bg: c.accent, size: 14, align: 'right' });
    drawLane(ctx, c, 132, spec, this._a, t, { showName: true, showSpeed: true });

    for (let i = 0; i < BUILD_ORDER.length; i++) {
      const key = BUILD_ORDER[i];
      const s = CABLES[key];
      const col = i % 2, row = Math.floor(i / 2);
      const x = GRID.x + col * (GRID.w / 2 + GRID.gap / 2);
      const y = GRID.y + row * (GRID.h + GRID.gap);
      const w = GRID.w / 2 - GRID.gap / 2;
      const on = key === this._build;
      // Every card gets its own panel, so its numbers are read against the
      // card and not against the wall behind it; the chosen one is the bright
      // one, with dark ink.
      const fill = on ? c.s3 : c.bgSurface;
      cushion(ctx, x, y + 4, w, GRID.h, 11, darken(fill, on ? 0.4 : 0.3));
      rr(ctx, x, y, w, GRID.h, 11);
      ctx.fillStyle = fill;
      ctx.fill();
      // name and thickness on the top line, the coins on the number's own line,
      // so the four cards never run their text into each other
      drawReadout(ctx, c, x, y, w, GRID.h, {
        label: s.label, value: speedText(s), sub: thickText(s),
        col: on ? c.bgDeep : c.s1, big: 24, flat: true,
        ink: on ? c.bgDeep : c.label,
        right: coinsText(s), rightCol: on ? c.bgDeep : c.label,
      });
    }

    // the resolve: the trade, in the cable the learner has just built. The chip
    // names the side of the trade this pick is on, not a free win.
    if (this._verdict) {
      const q = popAt(this._verdictAge, 0.05);
      if (q) pill(ctx, c, this._verdict, 340, 468, { bg: c.good, size: 16, ...q });
    } else {
      pill(ctx, c, 'which is fastest for the fewest coins?', 340, 468, { bg: c.accent, size: 15, scale: hintPulse(t) });
    }
  }
}
