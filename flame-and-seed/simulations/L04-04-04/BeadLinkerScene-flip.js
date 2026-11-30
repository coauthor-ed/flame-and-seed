/**
 * BeadLinkerScene-flip - blk-l04-04-04-s02 (observe) and blk-l04-04-04-s03
 * (what-if). Ajji flips every link in a plate of rice from alpha to beta, and
 * the scene puts the same plate through the same tests twice: the burn (1,100
 * kJ both ways), the gut (a cutter that grips, then a cutter that slides off),
 * and a month of three plates a day on an empty store.
 *
 * One file serves both slides, so it declares BEAT_MAPS: the host passes the
 * beat count and the right map is used. The two maps use different stage ids.
 *
 * Beats on s02 (splitSteps() counts 4):
 *   0 Lens    - the card. The apparatus stands behind it, unlabelled, so the
 *               card owns the whole frame.
 *   1 Burn    - a gram of ordinary rice burns, every link flips, a gram burns
 *               again, and both readings are 5.5 kJ.
 *   2 Eat     - the learner taps the plate; four hours run by; eight links are
 *               cut free, 50 g of glucose, the meter peaks at 7.6 and comes
 *               back to 5.3.
 *   3 Flipped - the learner taps the plate again; the cutter slides off all
 *               eight times, the meter never leaves 5.0, all 55 g of the
 *               plate's starch goes past as fibre, and the kid stands there
 *               with a full belly and a flat mouth. This is the resolve:
 *               confetti.
 *
 * Beats on s03 (splitSteps() counts 3, the STEP sentinels):
 *   0 setup - Kabir's world, the flipped plate going straight through, and the
 *             prediction forced: "predict: does it feed you?"
 *   1 run   - the dial. OFF is the ordinary plate, ON is every link flipped;
 *             turning it runs the four hours. "Run a month" then runs thirty
 *             days of three plates, with the store visibly falling through
 *             day 1, hour by hour, and empty well before the day ends.
 *   2 nails - the result from the run beat stays on screen, and the two
 *             takeaway chips pop.
 *
 * Canvas: the chain crawls, the cutter's jaws close and open, the meter climbs
 * and the kid's face changes; all of that is continuous motion, and none of it
 * is a sentence. Labels are chips only. CONTINUOUS = false: every run ends, and
 * the loop parks 1.5 s after busy() goes false. Helpers in BeadLinkerKit.js.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, rr, mix, alpha, darken, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  L, GUT, belt, scroll, BurnRig, GutPass, MonthRun,
  drawBench, drawPanel, drawTube, drawBowl, drawCutter, drawSlip, drawBurner,
  drawDish, drawMeter, drawKid, drawChain, drawRing, drawLogRow, drawTick,
  drawCross, fibreCol, pill, popAt, kjText,
  PLATE_G, PLATE_KJ, KJ_PER_G, STARCH_G, GLUCOSE_G, FIBRE_G, STORE_KJ, BASE_MMOL,
  CUT_T0, CUT_DT, FLIP_S, TIMES,
} from './BeadLinkerKit.js';

const S_LENS = 0, S_BURN = 1, S_EAT = 2, S_EAT_FLIP = 3;
const S_SETUP = 4, S_RUN = 5, S_NAILS = 6;

const MAP_OBSERVE = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BURN, dwellMs: null }],
  [{ idx: S_EAT, dwellMs: null }],
  [{ idx: S_EAT_FLIP, dwellMs: null }],
];

const MAP_WHATIF = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const SHOW_HOLD = 0.55;    // seconds a held reading may sit before it changes
const SETUP_PASS_S = 2.6;  // the one pass the setup beat shows before it rests
const CHIP = 15;

export class BeadLinkerSceneFlip extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: every run ends. See busy()
  // The observe map is the default (s02, four beats); the what-if's three STEP
  // beats come through BEAT_MAPS, keyed by the count the host passes. Both
  // counts are listed, so neither slide falls back on the other's map.
  static BEAT_STEP_MAP = MAP_OBSERVE;
  static BEAT_MAPS = { 4: MAP_OBSERVE, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'The same plate of rice twice: 200 grams of cooked rice, about 1,100 kilojoules, most of it water, with 55 ' +
    'grams of starch inside it. Burn a gram of it: 5.5 kilojoules. Flip every link from alpha to beta and burn a ' +
    'gram again: still 5.5 kilojoules. Eat the ordinary plate and run four hours: the cutter grips, 50 grams of ' +
    'glucose go into the blood, the meter rises from 5.0 to 7.6 and comes back, and 5 grams go past. Eat the ' +
    'flipped plate: the cutter slides off every link, no glucose is released, the meter stays at 5.0, and all 55 ' +
    'grams of the starch pass through as fibre, so the child is hungry with a full stomach. On three plates a day ' +
    'of flipped rice the glycogen store, about 2,000 kilojoules against the 7,000 a child uses in a day, is empty ' +
    'well before the end of the first day and never comes back; this model has no fat in it, so that is a store ' +
    'running out, not a body.';

  static CONTROLS = [
    { type: 'button', id: 'eat', label: 'Eat the plate' },
    { type: 'button', id: 'off', label: 'Every link flipped: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Every link flipped: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'month', label: 'Run a month' },
  ];

  constructor(container, config) {
    super(container, config);
    this._burn = new BurnRig();
    this._gut = new GutPass();
    this._month = new MonthRun();
    this.mode = 'off';
    this._dialled = false;
    this._lastRun = 'gut';      // which run the numbers on screen belong to
    this._flip = 0;
    this._flipTo = 0;
    this._pop = 0;
    this._readT = 0;
    this._won = false;
    this._found = -1;
    this._shown = this._blank();
  }

  _blank() {
    return {
      kj: 0, cut: 0, out: 0, store: STORE_KJ, blood: BASE_MMOL,
      day: 1, hour: null, clock: 'four hours', links: 'no links yet', plates: 0,
    };
  }

  // -- beats: the model is reset for the stage, and every reading is released
  //    so the first frame of a beat is always the same, whatever came before.

  enter(stage) {
    const b = this._burn, g = this._gut, m = this._month;
    b.reset(); g.reset(this.mode === 'on'); m.reset(this.mode === 'on');
    this._won = false;
    this._found = -1;
    this._pop = 0;
    this._readT = SHOW_HOLD;
    this._shown = this._blank();
    this._flipTo = 0;
    this._flip = 0;
    switch (stage) {
      case S_LENS:
        break;
      case S_BURN:
        b.start();
        break;
      case S_EAT:
      case S_EAT_FLIP:
        // nothing moves until the learner taps the plate: that is the beat's job
        this._flip = this._flipTo = stage === S_EAT_FLIP ? 1 : 0;
        g.reset(stage === S_EAT_FLIP);
        break;
      case S_SETUP:
        // Kabir watches a plate go straight through him, once, and then it rests
        this._flip = this._flipTo = 1;
        g.reset(true).start(true);
        break;
      case S_RUN:
        this._flip = this._flipTo = this.mode === 'on' ? 1 : 0;
        g.reset(this.mode === 'on');
        break;
      case S_NAILS:
        // the run beat's result stays on screen; only the world settles here
        this._flip = this._flipTo = this.mode === 'on' ? 1 : 0;
        if (g.done || m.done) this._resolve();
        break;
      default:
        break;
    }
  }

  // -- controls: the observe map gets the tap, the what-if map gets the dial

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS || st === S_SETUP) return true;   // the guess comes first
    if (st >= S_SETUP) return id === 'eat';
    return id !== 'eat' || (st !== S_EAT && st !== S_EAT_FLIP);
  }

  isControlDisabled() { return this._moving(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'eat') this._eat(this.stage === S_EAT_FLIP);
    else if (id === 'off' || id === 'on') this._dial(id);
    else if (id === 'month') this._runMonth();
    this.requestUiUpdate?.();
  }

  _eat(flipped) {
    this._month.reset(flipped);
    this._gut.start(flipped);
    this._lastRun = 'gut';
    this._release();
  }

  _dial(id) {
    const flipped = id === 'on';
    this.mode = id;
    this._dialled = true;
    this._flipTo = flipped ? 1 : 0;
    this._month.reset(flipped);
    this._gut.start(flipped);
    this._lastRun = 'gut';
    this._release();
  }

  _runMonth() {
    this._month.start(this.mode === 'on');
    this._lastRun = 'month';
    this._release();
  }

  /** Let every held reading move at once, so nothing on screen is stale. */
  _release() {
    this._readT = SHOW_HOLD;
    this._pop = 0;
    this._won = false;
    this._found = -1;
  }

  _resolve(x = 566, y = 250) {
    if (this._won) return;
    this._won = true;
    this._found = 0;
    this.celebrate(x, y, 26);
  }

  // -- the frame -----------------------------------------------------------------

  update(d) {
    const b = this._burn, g = this._gut, m = this._month;
    b.step(d);
    g.step(d);
    m.step(d);
    if (this.stage === S_SETUP && g.running && g.t >= SETUP_PASS_S) {
      g.running = false;
      g.mood = 'flat';
    }
    // the flip eases to where this stage wants it, and lands exactly on it
    if (this.stage === S_BURN) this._flip = b.flip;
    else {
      const gap = this._flipTo - this._flip;
      const step = gap / FLIP_S;
      this._flip = Math.abs(gap) <= Math.abs(step) ? this._flipTo : this._flip + step;
    }
    this._pop = Math.max(0, this._pop - d * 2.8);
    this._sync(d);
    // the pop-in clock for the verdict chips, which stops once the pop is over
    if (this._found >= 0 && this._found < 1) this._found = Math.min(1, this._found + d);
    // the resolve, once: a run finishes and the scene says what it found
    if (m.done && this.mode === 'on') this._resolve(300, 396);
    else if (g.done && (this.stage === S_EAT_FLIP || (this.stage >= S_SETUP && this.mode === 'on'))) {
      this._resolve(566, 250);
    }
  }

  busy() { return this._moving(); }

  _moving() {
    return this._burn.running || this._gut.running || this._month.running
      || this._pop > 0 || (this.stage !== S_BURN && this._flip !== this._flipTo);
  }

  _flipped() {
    if (this.stage === S_EAT_FLIP) return true;
    if (this.stage >= S_SETUP) return this.mode === 'on';
    return false;
  }

  /** The run whose numbers are on screen right now. */
  get _live() {
    const m = this._month, g = this._gut, b = this._burn;
    const top = this._lastRun === 'month' ? m : g;
    if (top.running || top.done) return top;
    if (g.running || g.done) return g;
    if (m.running || m.done) return m;
    if (b.running || b.done) return b;
    return null;
  }

  /** Held readings. A number that changed every frame reads as noise, and the
   *  headless legibility check calls that an overlap; half a second is quick
   *  enough to watch and slow enough to hold. Every string on screen that
   *  depends on the model goes through here, including the gut clock. */
  _sync(d) {
    this._readT += d;
    if (this._readT < SHOW_HOLD) return;
    this._readT = 0;
    const run = this._live;
    if (!run) return;
    const s = this._shown;
    if (run === this._burn) { s.kj = run.kj; return; }
    if (Math.abs(run.blood - s.blood) > 0.05) this._pop = 1;
    s.cut = run.cutG; s.out = run.outG; s.store = run.store; s.blood = run.blood;
    if (run === this._month) { s.day = run.day; s.hour = run.hour; s.plates = run.plates; s.links = 'a month of plates'; }
    else { s.clock = this._clockText(run); s.links = run.cuts > 0 ? `${run.cuts} links tried` : 'no links yet'; }
  }

  /** The burn reading on screen. While the rig runs it is the held value; once
   *  the rig is idle it is the standing result, which is the same either way -
   *  that is the whole point of the beat, so the card keeps saying so. */
  get _kj() {
    const b = this._burn;
    if (b.running || (b.done && this.stage === S_BURN)) return this._shown.kj;
    return this.stage === S_BURN ? 0 : KJ_PER_G;
  }

  _clockText(g) {
    const hours = g.u * 4;
    const h = Math.floor(hours + 1e-6);
    const mnt = Math.round((hours - h) * 60);
    return h === 0 ? `${mnt} min` : `${h} h ${String(mnt).padStart(2, '0')} m`;
  }

  // -- the picture ---------------------------------------------------------------

  draw(ctx, c, t) {
    const quiet = this.stage === S_LENS;   // the Lens card owns that frame
    drawWall(ctx, c);
    drawBench(ctx, c);
    if (!quiet) this._topStrip(ctx, c, t);
    this._burnCard(ctx, c, t, quiet);
    this._bloodCard(ctx, c, t, quiet);
    this._gutBand(ctx, c, t);
    this._logCard(ctx, c, quiet);
    if (!quiet) this._beatChips(ctx, c, t);
  }

  _topStrip(ctx, c, t) {
    const st = this.stage;
    const b = this._burn, g = this._gut, m = this._month;
    let what = 'ready', bg = c.s3;
    if (st === S_BURN) { what = b.phase === 'same' ? 'the same reading' : b.phase; bg = c.s8; }
    else if (st === S_EAT || st === S_EAT_FLIP) { what = g.done ? 'four hours done' : 'four hours'; bg = c.s3; }
    else if (st === S_SETUP) { what = "Kabir's world"; bg = c.bad; }
    else if (m.running || m.done) { what = m.phase; bg = c.s5; }
    else if (g.running || g.done) { what = g.phase; bg = c.s3; }
    pill(ctx, c, what, 16, L.top, { bg, size: CHIP, align: 'left' });

    const flipped = this._flip > 0.5;
    const q = popAt(this.age, 0.25);
    pill(ctx, c, flipped ? 'beta \u00b7 every link flipped' : 'alpha \u00b7 ordinary rice', 348, L.top,
      { bg: flipped ? c.s5 : c.s1, size: CHIP, ...(q ?? {}) });

    let right = `${PLATE_G} g plate`;
    if (m.running || m.done) {
      const hr = this._shown.hour;
      right = hr == null ? `day ${this._shown.day}` : `day ${this._shown.day} \u00b7 ${hr} h`;
    }
    else if (g.running || g.done) right = this._shown.clock;
    pill(ctx, c, right, 664, L.top, { bg: c.labelMuted, size: CHIP, align: 'right' });
  }

  _burnCard(ctx, c, t, quiet) {
    const B = L.burn, b = this._burn, s = this._shown;
    drawPanel(ctx, c, B.x, B.y, B.w, B.h, quiet ? null : 'burn test', { tint: c.s8 });
    drawBurner(ctx, c, 92, B.y + B.h - 12, 0.95, t, b.lit);
    drawDish(ctx, c, 88, B.y + 84, 23, { fill: 1 });
    if (quiet) return;
    const flipped = this._flip > 0.5;
    const p0 = popAt(this.age, 0.3);
    pill(ctx, c, flipped ? 'beta links' : 'alpha links', B.x + B.w - 14, B.y,
      { bg: flipped ? c.s5 : c.s1, size: 14, align: 'right', ...(p0 ?? {}) });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1 g burnt', 240, 88);
    // the reading and its sum sit low in the card: the Lens card is four rows
    // tall, and its title lands at y = 116, right where the reading used to be
    ctx.fillStyle = c.warning;
    ctx.font = font(c, 700, Math.round(28 * (1 + this._pop * 0.1)), true);
    ctx.textAlign = 'right';
    ctx.fillText(`${this._kj.toFixed(1)} kJ`, B.x + B.w - 16, 150);
    const p1 = popAt(this.age, 0.5);
    pill(ctx, c, `${TIMES} 200 = ${kjText(PLATE_KJ)} kJ`, 222, 190, { bg: c.s8, size: 14, ...(p1 ?? {}) });
    if (this.stage === S_BURN && b.same) {
      const p2 = popAt(this.age - 5.5, 0);
      if (p2) drawTick(ctx, 132, 190, 9, c.good);
    }
  }

  _bloodCard(ctx, c, t, quiet) {
    const B = L.blood, g = this._gut, m = this._month, s = this._shown;
    drawPanel(ctx, c, B.x, B.y, B.w, B.h, quiet ? null : 'blood sugar', { tint: c.s3 });
    if (quiet) return;
    const d = s.blood - BASE_MMOL;
    drawMeter(ctx, c, {
      box: { x: B.x + 14, y: B.y + 24, w: 178, h: 116 },
      value: s.blood.toFixed(1), delta: d, rise: d > 0.4, pop: this._pop,
    });
    const month = m.running || m.done;
    if (this.stage === S_SETUP) return;
    pill(ctx, c, d > 0.4 ? 'rising' : d < -0.2 ? 'drifting down' : 'no rise', 600, 108,
      { bg: d > 0.4 ? c.warning : c.labelMuted, size: 14 });
    pill(ctx, c, month ? `${s.plates} plates` : s.links, 600, 156,
      { bg: month ? c.s5 : c.labelMuted, size: 14 });
  }

  _gutBand(ctx, c, t) {
    const g = this._gut, m = this._month, s = this._shown;
    drawTube(ctx, c);
    const month = m.running || m.done;
    const phase = month ? scroll(m.t) : belt(g.t);
    ctx.save();
    rr(ctx, L.tube.x + 3, L.tube.y + 3, L.tube.w - 6, L.tube.h - 6, (L.tube.h - 6) / 2);
    ctx.clip();
    // the phase is shifted half a chain to the left, so the tube is full of
    // chain for the whole run instead of emptying out from the left
    drawChain(ctx, c, {
      x0: GUT.x0, y: GUT.y, w: (GUT.n - 1) * GUT.dx, n: GUT.n, flip: this._flip,
      phase: phase - 12 * GUT.dx, cullX: [L.tube.x, L.tube.x + L.tube.w],
    });
    // each link the cutter frees, on its way up to the meter
    if (!g.flipped) {
      for (let i = 0; i < g.cuts; i++) {
        const age = g.t - (CUT_T0 + i * CUT_DT);
        if (age < 0 || age > 0.45) continue;
        const u = age / 0.45;
        drawRing(ctx, c, GUT.cutX + u * 150, GUT.y - 10 - u * 118, 9, 0,
          { s: 0.85 - u * 0.2, dim: u > 0.75 });
      }
    }
    ctx.restore();
    drawCutter(ctx, c, GUT.cutX, 280, 1, { grip: g.gripping ? 1 : 0, slip: g.slipping ? 1 : 0 });
    if (g.slipping) drawSlip(ctx, c, GUT.cutX + 30, GUT.y);
    // the spout out of the tube, into the bowl at the far end
    rr(ctx, L.tube.x + L.tube.w - 8, 268, 44, 30, 8);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.2);
    ctx.fill();
    drawBowl(ctx, c, { fill: s.out / STARCH_G, tint: this._flipped() ? fibreCol(c) : c.broth });
    // the kid, and the plate in their hands
    const mood = month ? m.mood : g.done ? g.mood : 'wait';
    const belly = month ? 1 : g.belly;
    drawKid(ctx, c, L.kid.x, L.kid.y, 1.25, { belly, mood, chew: g.running ? 1 : 0, t });
    drawDish(ctx, c, L.plate.x, L.plate.y, L.plate.r, { fill: 1 - belly });
    if (this._canEat()) this._plateHint(ctx, c, t);
  }

  _canEat() {
    const st = this.stage;
    if (st !== S_EAT && st !== S_EAT_FLIP) return false;
    return !this._gut.running && !this._gut.done;
  }

  /** A tap on the plate is the same act as the control-bar button. */
  pointerUp(p) {
    if (!this._canEat()) return;
    const pl = L.plate;
    const dx = p.x - pl.x, dy = p.y - pl.y;
    if (dx * dx + dy * dy <= (pl.r + 24) ** 2) this._eat(this.stage === S_EAT_FLIP);
  }

  _plateHint(ctx, c, t) {
    const p = L.plate;
    ctx.save();
    ctx.strokeStyle = alpha(c.accent, 0.85);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 8 + Math.sin(t * 4) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _logCard(ctx, c, quiet) {
    const G = L.log, s = this._shown;
    drawPanel(ctx, c, G.x, G.y, G.w, G.h, quiet ? null : 'your numbers', { tint: c.s5 });
    if (quiet) return;
    const flipped = this._flip > 0.5;
    drawLogRow(ctx, c, {
      y: L.rows[0], label: 'cut free', v: s.cut, max: GLUCOSE_G,
      tint: c.broth, text: `${Math.round(s.cut)} g`,
    });
    drawLogRow(ctx, c, {
      y: L.rows[1], label: 'out the far end', v: s.out, max: STARCH_G,
      tint: flipped ? c.s3 : c.labelMuted, text: `${Math.round(s.out)} g`,
    });
    drawLogRow(ctx, c, {
      y: L.rows[2], label: 'glycogen store', v: s.store, max: STORE_KJ,
      tint: c.s5, text: `${s.store} kJ`,
    });
  }

  _beatChips(ctx, c, t) {
    const st = this.stage;
    const g = this._gut, m = this._month, s = this._shown;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (st === S_BURN) {
      if (!this._burn.same) return;
      const p = popAt(this.age - 5.5, 0.1);
      if (!p) return;
      pill(ctx, c, `burn: ${kjText(PLATE_KJ)} kJ either way`, 240, L.chip1, { bg: c.warning, size: CHIP, ...p });
      pill(ctx, c, 'only the links changed', 440, L.chip2, { bg: c.labelMuted, size: 14, ...p });
      return;
    }
    if (st === S_EAT || st === S_EAT_FLIP) {
      const flipped = st === S_EAT_FLIP;
      if (this._canEat()) {
        pill(ctx, c, 'tap the plate', 340, L.chip1, { bg: c.accent, size: CHIP, scale: pulse });
        pill(ctx, c, flipped ? 'every link is flipped' : 'ordinary rice, alpha links', 340, L.chip2,
          { bg: flipped ? c.s5 : c.s1, size: 14 });
        return;
      }
      if (g.running) {
        pill(ctx, c, flipped ? 'the cutter slides off' : 'the cutter grips', 340, L.chip1,
          { bg: flipped ? c.bad : c.good, size: CHIP });
        return;
      }
      const p = this._found >= 0 ? popAt(this._found, 0) : null;
      if (flipped) {
        pill(ctx, c, 'full, and still hungry', 218, L.chip1, { bg: c.bad, size: CHIP, ...(p ?? {}) });
        drawCross(ctx, 348, L.chip1, 9, c.bad);
        pill(ctx, c, `0 g cut \u00b7 ${STARCH_G} g past`, 490, L.chip1, { bg: c.s5, size: CHIP, ...(p ?? {}) });
      } else {
        pill(ctx, c, 'the meter came back down', 226, L.chip1, { bg: c.good, size: CHIP, ...(p ?? {}) });
        drawTick(ctx, 370, L.chip1, 9, c.good);
        pill(ctx, c, `${GLUCOSE_G} g cut \u00b7 ${FIBRE_G} g past`, 496, L.chip1, { bg: c.s1, size: CHIP, ...(p ?? {}) });
      }
      pill(ctx, c, `the same ${kjText(PLATE_KJ)} kJ in the burner either way`, 340, L.chip2,
        { bg: c.warning, size: 14, ...(p ?? {}) });
      return;
    }
    if (st === S_SETUP) {
      const p = popAt(this.age, 0.4);
      pill(ctx, c, 'predict: does it feed you?', 300, L.chip1, { bg: c.warning, size: CHIP, ...(p ?? {}), scale: pulse });
      pill(ctx, c, `same atoms \u00b7 same ${kjText(PLATE_KJ)} kJ`, 300, L.chip2, { bg: c.s5, size: 14, ...(p ?? {}) });
      drawKabir(ctx, c, 600, 138, 0.72, 'proud', t);
      pill(ctx, c, 'I starve', 600, 196, { bg: c.bad, size: 14 });
      return;
    }
    if (st === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 340, L.chip1, { bg: c.accent, size: CHIP, scale: pulse });
        return;
      }
      if (m.running || g.running) {
        pill(ctx, c, m.running ? 'a month of three plates a day' : 'four hours', 340, L.chip1,
          { bg: c.s5, size: CHIP });
        return;
      }
      this._resultChips(ctx, c, this._found >= 0 ? popAt(this._found, 0) : null);
      return;
    }
    // nails: the result from the run beat, and the two takeaway chips
    const p = this._found >= 0 ? popAt(this._found, 0.2) : popAt(this.age, 0.2);
    this._resultChips(ctx, c, p);
    pill(ctx, c, 'energy is not food', 250, L.chip2, { bg: c.warning, size: CHIP, ...(p ?? {}) });
    pill(ctx, c, 'shape is the difference', 470, L.chip2, { bg: c.good, size: CHIP, ...(p ?? {}) });
  }

  /** The finished result, and the mark against what really happens. */
  _resultChips(ctx, c, p) {
    const m = this._month, s = this._shown;
    const on = this.mode === 'on';
    if (m.done || (m.running && !on)) {
      pill(ctx, c, on ? 'store empty within day 1' : `day ${s.day} \u00b7 still fed`, 244, L.chip1,
        { bg: on ? c.bad : c.good, size: CHIP, ...(p ?? {}) });
      if (on) drawCross(ctx, 372, L.chip1, 9, c.bad);
      else drawTick(ctx, 372, L.chip1, 9, c.good);
      pill(ctx, c, on ? 'starves on three plates a day' : `store ${s.store} kJ, full`, 512, L.chip1,
        { bg: on ? c.s5 : c.s1, size: CHIP, ...(p ?? {}) });
      return;
    }
    const cut = on ? `0 g cut \u00b7 ${STARCH_G} g past` : `${GLUCOSE_G} g cut \u00b7 ${FIBRE_G} g past`;
    pill(ctx, c, cut, 244, L.chip1, { bg: on ? c.s5 : c.s1, size: CHIP, ...(p ?? {}) });
    if (on) drawCross(ctx, 372, L.chip1, 9, c.bad);
    else drawTick(ctx, 372, L.chip1, 9, c.good);
    pill(ctx, c, on ? 'the cutter never gripped' : 'the cutter gripped every link', 508, L.chip1,
      { bg: on ? c.bad : c.good, size: CHIP, ...(p ?? {}) });
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.ellipse(x, y + 4, 17, 11, 0, 0, Math.PI * 2);
        g.fillStyle = darken(c.labelMuted, 0.2); g.fill();
        g.beginPath(); g.ellipse(x, y, 17, 11, 0, 0, Math.PI * 2);
        g.fillStyle = c.labelMuted; g.fill();
      }, text: 'the plate is real', sub: 'cooked rice, and mostly water' },
      { icon: (g, x, y) => {
        rr(g, x - 16, y - 9, 32, 18, 9);
        g.fillStyle = mix(c.bgSurface, c.labelMuted, 0.4); g.fill();
        g.beginPath(); g.arc(x - 5, y, 3, 0, Math.PI * 2);
        g.arc(x + 5, y, 3, 0, Math.PI * 2);
        g.fillStyle = darken(c.bgSurface, 0.4); g.fill();
      }, text: 'the gut is a cartoon tube', sub: 'rings ten million times too big' },
      { icon: (g, x, y) => {
        rr(g, x - 18, y - 11, 36, 22, 5);
        g.fillStyle = mix(c.bgDeep, c.good, 0.16); g.fill();
      }, text: 'a real meter', sub: 'blood glucose, mmol per litre' },
      { icon: (g, x, y) => {
        // a battery, half run down: the store this card is about
        rr(g, x - 16, y - 10, 28, 20, 4);
        g.fillStyle = mix(c.bgSurface, c.labelMuted, 0.4); g.fill();
        g.fillStyle = c.labelMuted;
        g.fillRect(x + 12, y - 4, 4, 8);
        g.fillStyle = c.s5;
        rr(g, x - 14, y - 8, 11, 16, 2); g.fill();
      }, text: 'the store is glycogen only', sub: 'this model has no fat' },
    ];
  }
}
