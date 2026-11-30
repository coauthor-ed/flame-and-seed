/**
 * ArmsRaceScene - blk-l08-07-03-s02 (observe). Run the machine: a dish of hosts
 * and a swarm of parasite keys, both changing, and watch the fit of the key to
 * the commonest lock rise and fall for a thousand generations. Then take the host
 * out of the race three ways and see what each one costs.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens card - a lock is three marks; a thousand generations in eight seconds;
 *                 five hosts kept out of reach so neither side ever hits zero.
 *   1 Run it    - both sides changing, hosts shuffling. The fit tape fills as
 *                 the run writes itself, and the verdict is "neither side wins".
 *   2 Stop them - the host's locks never change. The dish is whittled down to a
 *                 single lock, the key sits in it, and the fit never comes down.
 *   3 Clones    - sexual reproduction off, so every host wears the same lock and
 *                 one key opens the lot. The fit stays high, and sooner.
 *   4 No way out- every setting is live and the record card keeps what each one
 *                 cost. There is no setting where the host wins for good.
 *
 * Canvas: two populations breathing, a key sliding into a lock, a fit meter that
 * swings, and a tape that records the whole run. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, darken, alpha, mulberry32, outBack, drawClockIcon } from '../shared/StoryKit.js';
import {
  Race, Run, drawBench, drawDish, drawLock, drawKey, drawHostCell, drawParasite,
  drawFitMeter, drawFitTape, fitWord, fitCol, REFUGE_N,
  RUN_GENS, RUN_SECONDS, HOST_CAP, SEED,
} from './ArmsRaceKit.js';

const S_LENS = 0, S_BOTH = 1, S_FROZEN = 2, S_CLONES = 3, S_SEARCH = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
  [{ idx: S_FROZEN, dwellMs: null }],
  [{ idx: S_CLONES, dwellMs: null }],
  [{ idx: S_SEARCH, dwellMs: null }],
];

const READ = { x: 20, y: 52, w: 200, h: 200 };
const REC = { x: 20, y: 264, w: 200, h: 236 };
const DISH = { x: 232, y: 52, w: 428, h: 272 };
const TAPE = { x: 232, y: 336, w: 428, h: 96 };
const FOOT = { x: 232, y: 442, w: 428, h: 58 };
const TRIAL = { x: 372, y: 200, r: 24 };

const TITLE = {
  [S_BOTH]: 'both sides changing',
  [S_FROZEN]: "the host's locks never change",
  [S_CLONES]: 'every host is a clone',
  [S_SEARCH]: 'look for a way out',
};
const HOST_SLOTS = 26, KEY_SLOTS = 18, HOST_COLS = 13;

export class ArmsRaceScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A dish of host cells and a swarm of parasite keys, with a lock and a key in the middle and a meter showing how ' +
    'well the key fits the commonest lock. Run a thousand generations with both sides changing and the host ' +
    'shuffling its genes: the fit rises and falls and both sides are still there at the end, so nobody wins. Set the ' +
    'host\'s locks to never change and the fit never comes down again, because the dish is whittled down to a single ' +
    'lock and the key sits in it. Turn host breeding off so that every host is a clone, and one key opens the lot. ' +
    'There is no setting in which the host wins for good.';

  static CONTROLS = [
    { type: 'select', id: 'locks', label: 'Host locks:', options: [
      { value: 'life', label: 'change as life does' },
      { value: 'rarely', label: 'change now and then' },
      { value: 'never', label: 'never change' },
    ] },
    { type: 'select', id: 'breed', label: 'Host breeding:', options: [
      { value: 'shuffle', label: 'shuffle every generation' },
      { value: 'clones', label: 'clones, no shuffling' },
    ] },
    { type: 'button', id: 'run', label: 'Run 1000 generations' },
    { type: 'button', id: 'start', label: 'Start over' },
  ];

  constructor(container, config) {
    super(container, config);
    this._locks = 'life';
    this._breed = 'shuffle';
    this._race = new Race({ seed: SEED, hostMut: this._locks });
    this._run = new Run(this._race, RUN_GENS, RUN_SECONDS);
    this._tried = {};              // setting key -> what that setting cost
    this._verdictAge = -1;         // seconds since the last run landed
    this._slots = new Array(HOST_SLOTS).fill(-1);
    this._keySlots = new Array(KEY_SLOTS).fill(-1);
    this._popT = 0;                // when the crowd was last re-dealt
    this._low = HOST_CAP;          // the fewest hosts the run ever showed
    this._rnd = mulberry32(SEED + 5);
    this._fan = new Array(HOST_SLOTS).fill(9);   // seconds since each slot changed lock
  }

  // -- Lens ---------------------------------------------------------------------
  lensRows(c) {
    return [
      { icon: (g, x, y) => drawLock(g, c, x, y, 10, 0),
        text: 'a lock is three marks', sub: 'a real one is a whole protein' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t),
        text: '1000 generations in 8 s', sub: 'a real race runs for years' },
      { icon: (g, x, y) => { rr(g, x - 15, y - 9, 12, 18, 4); g.fillStyle = mix(c.bgSurface, c.s1, 0.55); g.fill();
          rr(g, x + 2, y - 9, 12, 18, 4); g.fillStyle = mix(c.bgSurface, c.s1, 0.55); g.fill(); },
        text: `${REFUGE_N} hosts kept out of reach`, sub: 'so neither side ever hits zero' },
    ];
  }

  // -- Beats ----------------------------------------------------------------------
  enter(stage) {
    // Each beat sets up the experiment its own paragraph names, so the learner's
    // one job on every beat is to press Run and watch what it costs.
    if (stage === S_FROZEN) { this._locks = 'never'; this._breed = 'shuffle'; }
    if (stage === S_CLONES) { this._locks = 'life'; this._breed = 'clones'; }
    // "Look for a way out" starts from the baseline both-changes race, not from
    // whatever the previous beat left behind, so the beat looks the same however
    // the learner got to it.
    if (stage === S_SEARCH) { this._locks = 'life'; this._breed = 'shuffle'; }
    if (stage === S_LENS) this._tried = {};
    this._apply();
    this.requestUiUpdate?.();
  }

  _apply() {
    // the drawn crowd is dealt from a fresh stream on every apply, so the same
    // beat always deals the same cards however many beats came before it
    this._rnd = mulberry32(SEED + 5);
    this._race.hostMut = this._locks;
    this._race.species[0].shuffle = this._breed === 'shuffle';
    this._race.reset();
    this._run = new Run(this._race, RUN_GENS, RUN_SECONDS);
    this._low = this._race.hostPop;
    this._slots.fill(-1);
    this._keySlots.fill(-1);
    this._verdictAge = -1;
    this._deal();
  }

  settingKey() { return `${this._locks}|${this._breed}`; }

  // -- Controls ---------------------------------------------------------------------
  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    return id === 'start' && this.stage !== S_SEARCH;
  }
  isControlDisabled(id) { return id === 'run' && this._run.running; }
  getControlValue(id) {
    if (id === 'locks') return this._locks;
    if (id === 'breed') return this._breed;
    return undefined;
  }
  onControlChange(id, value) {
    if (!this._guard(id) || this._run.running) return;
    if (id === 'locks') { this._locks = value; this._apply(); }
    else if (id === 'breed') { this._breed = value; this._apply(); }
    else if (id === 'run') { this._apply(); this._run.go(); }
    else if (id === 'start') this._apply();
    this.requestUiUpdate?.();
  }

  // -- Pointer: the dish is the Run button, and a record row re-runs that setting ----
  pointerUp(p) {
    if (this.stage === S_LENS || this._run.running) return;
    if (p.x >= DISH.x && p.x <= DISH.x + DISH.w && p.y >= DISH.y && p.y <= DISH.y + DISH.h) {
      this._apply();
      this._run.go();
      this.requestUiUpdate?.();
      return;
    }
    if (p.x >= REC.x && p.x <= REC.x + REC.w && p.y > REC.y + 30 && p.y < REC.y + REC.h - 40) {
      const key = Object.keys(this._tried)[Math.floor((p.y - REC.y - 30) / 34)];
      if (!key) return;
      const [l, b] = key.split('|');
      this._locks = l; this._breed = b;
      this._apply();
      this._run.go();
      this.requestUiUpdate?.();
    }
  }

  // -- Model ----------------------------------------------------------------------------
  busy() { return this._run.running; }

  update(d) {
    if (this._run.running) {
      this._run.step(d);
      this._low = Math.min(this._low, this._race.hostPop);
      this._popT += d;
      if (this._popT > 0.5) this._deal();
      for (let i = 0; i < this._fan.length; i++) this._fan[i] += d;
      if (!this._run.running) this._land();
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  /**
   * Deal the drawn crowd from the pools. Most slots keep the lock they are
   * already wearing - the dish changes far slower than a frame - and the rest
   * take one the dish really holds, with a short pop.
   */
  _deal() {
    this._popT = 0;
    const hp = this._race.pool(0), kp = this._race.keyPool();
    for (let i = 0; i < HOST_SLOTS; i++) {
      if (this._slots[i] >= 0 && this._rnd() < 0.62) continue;
      const k = Race.dealFrom(hp, this._rnd);
      if (k >= 0 && k !== this._slots[i]) { this._slots[i] = k; this._fan[i] = 0; }
    }
    for (let i = 0; i < KEY_SLOTS; i++) {
      if (this._keySlots[i] >= 0 && this._rnd() < 0.62) continue;
      const k = Race.dealFrom(kp, this._rnd);
      if (k >= 0 && k !== this._keySlots[i]) this._keySlots[i] = k;
    }
  }

  _land() {
    const r = this._race;
    const n = Math.max(1, r.tape.length);
    const hi = r.tape.filter((f) => f > 0.62).length / n;
    const pinned = hi > 0.35;
    this._tried[this.settingKey()] = {
      hosts: r.hostPop, low: this._low, locks: r.locksIn, keys: r.keys.length,
      high: Math.round(hi * 100), pinned,
    };
    this._verdictAge = 0;
    if (!pinned) this.celebrate(DISH.x + DISH.w / 2, DISH.y + 130, 26);
    this.requestUiUpdate?.();
  }

  // -- Draw ---------------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawBench(ctx, c);
    pill(ctx, c, TITLE[this.stage] ?? 'the arms race', 24, 30, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, this._verdictAge < 0 ? 'not run yet' : 'run finished', 656, 30,
      { bg: this._verdictAge < 0 ? c.labelMuted : c.good, size: 14, align: 'right' });
    this._drawDish(ctx, c, t);
    this._drawRead(ctx, c);
    this._drawTape(ctx, c);
    this._drawRecord(ctx, c);
    this._drawFoot(ctx, c, t);
  }

  _drawDish(ctx, c, t) {
    const r = this._race;
    const body = this._breed === 'clones' ? c.s5 : c.s1;
    drawDish(ctx, c, DISH, { broth: mix(c.bgSurface, body, 0.2) });
    pill(ctx, c, 'parasite keys', DISH.x + 74, DISH.y + 22, { bg: c.s6, size: 14 });
    pill(ctx, c, 'host cells', DISH.x + 150, DISH.y + 262, { bg: body, size: 14 });
    // the refuge: a corner pocket the key never reaches
    const rx = DISH.x + 10, ry = DISH.y + 206;
    rr(ctx, rx, ry, 62, 52, 10);
    ctx.fillStyle = mix(c.bgDeep, c.s1, 0.24);
    ctx.fill();
    pill(ctx, c, 'out of reach', rx + 31, ry + 64, { bg: c.labelMuted, size: 12 });
    // the spreading keys, along the top
    const shown = Math.min(KEY_SLOTS, r.keys.length);
    const kx = DISH.x + 108, kw = DISH.w - 150;
    for (let i = 0; i < shown; i++) {
      const k = this._keySlots[i] < 0 ? 0 : this._keySlots[i];
      const x = kx + (i + 0.5) * (kw / shown);
      drawParasite(ctx, c, x, DISH.y + 52 + Math.sin(t * 1.7 + i * 0.7) * 3, 8.5, k,
        { t, rot: 0.14 * Math.sin(t * 1.3 + i) });
    }
    // the hosts, along the bottom
    const hShown = Math.min(HOST_SLOTS, r.hostPop);
    const refuge = Math.min(REFUGE_N, hShown);
    for (let i = 0; i < hShown; i++) {
      const k = this._slots[i] < 0 ? 0 : this._slots[i];
      const f = this._fan[i];
      const s = f < 0.3 ? 1 + 0.32 * outBack(f / 0.3) : 1;
      let x, y;
      if (i < refuge) { x = rx + 14 + (i % 3) * 17; y = ry + 14 + Math.floor(i / 3) * 15; }
      else {
        const j = i - refuge;
        const cols = Math.min(HOST_COLS, Math.max(1, hShown - refuge));
        x = DISH.x + 112 + (j % cols) * ((DISH.w - 148) / Math.max(1, cols - 1));
        y = DISH.y + 230 + Math.floor(j / cols) * 16;
      }
      drawHostCell(ctx, c, x, y, 7 * s, k, { t, col: body });
    }
    // the trial: the spreading key trying the commonest lock
    const lock = r.hunted().key, key = r.keyMode().key, fit = r.fit;
    drawLock(ctx, c, TRIAL.x, TRIAL.y, TRIAL.r, lock);
    pill(ctx, c, 'commonest lock', TRIAL.x, TRIAL.y + 54, { bg: c.labelMuted, size: 14 });
    drawKey(ctx, c, TRIAL.x + 40 + 88 * fit, TRIAL.y, 15, key, { rot: fit > 0.62 ? 0 : -0.4 });
    pill(ctx, c, 'spreading key', DISH.x + 310, TRIAL.y + 54, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, fitWord(fit), DISH.x + 214, TRIAL.y - 62, { bg: fitCol(c, fit), size: 17, display: true });
  }

  _drawRead(ctx, c) {
    const r = this._race;
    const { x, y, w, h } = READ;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'the readouts', x + w / 2, y + 20, { bg: c.s5, size: 14 });
    const fit = r.fit;
    pill(ctx, c, `${Math.round(fit * 100)}%`, x + w / 2, y + 56, { bg: fitCol(c, fit), size: 26, display: true });
    pill(ctx, c, 'key in lock', x + w / 2, y + 80, { bg: c.labelMuted, size: 13 });
    drawFitMeter(ctx, c, x + 20, y + 98, w - 40, 14, fit, { needle: true });
    [['hosts', `${r.hostPop}`, c.s1], ['keys', `${r.keys.length}`, c.s6], ['locks', `${r.locksIn}`, c.s2]]
      .forEach((row, i) => {
        const ry = y + 134 + i * 22;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `700 15px ${c.fontBody}`;
        ctx.fillStyle = c.labelMuted;
        ctx.fillText(row[0], x + 20, ry);
        ctx.textAlign = 'right';
        ctx.font = `800 18px ${c.fontDisplay}`;
        ctx.fillStyle = row[2];
        ctx.fillText(row[1], x + w - 20, ry);
      });
  }

  _drawTape(ctx, c) {
    const { x, y, w, h } = TAPE;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'the fit, whole run', x + 16, y + 18, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, `gen ${this._race.gens} of ${RUN_GENS}`, x + w - 16, y + 18,
      { bg: this._run.running ? c.accent : c.labelMuted, size: 14, align: 'right' });
    drawFitTape(ctx, c, { x: x + 18, y: y + 30, w: w - 36, h: 40 }, this._race.tape, RUN_GENS);
    if (this._race.tape.length && !this._run.running) {
      const rec = this._tried[this.settingKey()];
      pill(ctx, c, `high ${rec ? rec.high : 0}%`, x + 40, y + 84, { bg: c.s2, size: 13 });
      pill(ctx, c, `hosts fell to ${this._low}`, x + w / 2, y + 84, { bg: c.labelMuted, size: 13 });
      pill(ctx, c, `low: ${fitWord(this._race.lo)}`, x + w - 46, y + 84, { bg: fitCol(c, this._race.lo), size: 13 });
    } else {
      pill(ctx, c, this._run.running ? 'the race is writing itself...' : 'press Run 1000 generations',
        x + w / 2, y + 84, { bg: this._run.running ? c.accent : c.labelMuted, size: 13 });
    }
  }

  _drawRecord(ctx, c) {
    const { x, y, w, h } = REC;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'your runs', x + w / 2, y + 20, { bg: c.s5, size: 15 });
    const keys = Object.keys(this._tried);
    if (!keys.length) {
      pill(ctx, c, 'nothing run yet', x + w / 2, y + h / 2 - 10, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'every setting is a row here', x + w / 2, y + h / 2 + 12, { bg: c.labelMuted, size: 12 });
      return;
    }
    keys.slice(0, 3).forEach((k, i) => {
      const [l, b] = k.split('|');
      const rec = this._tried[k];
      const ry = y + 50 + i * 44;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `800 14px ${c.fontBody}`;
      ctx.fillStyle = c.label;
      ctx.fillText(l === 'never' ? 'fixed' : 'changing', x + 16, ry);
      ctx.font = `700 14px ${c.fontBody}`;
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(`${b === 'clones' ? 'clones' : 'shuffle'} \u00b7 ${rec.hosts} hosts`, x + 16, ry + 17);
      // The refuge floor means no host population is ever taken out by head
      // count, so the row is stamped with what the run actually showed: the fit
      // never came back down, against a fit that rose and fell.
      pill(ctx, c, rec.pinned ? 'no way out' : 'no winner', x + w - 14, ry,
        { bg: rec.pinned ? c.bad : c.good, size: 13, align: 'right' });
    });
    const last = this._tried[keys[keys.length - 1]];
    const a = popAt(this._verdictAge, 0.15);
    if (last && a) {
      pill(ctx, c, last.pinned ? 'the fit never came down' : 'the fit rose and fell', x + w / 2, y + h - 24,
        { bg: last.pinned ? c.warning : c.good, size: 15, ...a });
    }
  }

  _drawFoot(ctx, c, t) {
    const cx = FOOT.x + FOOT.w / 2;
    if (this._run.running) {
      pill(ctx, c, 'the race is running...', cx, FOOT.y + 28, { bg: c.accent, size: 16 });
      return;
    }
    if (this._verdictAge >= 0) {
      const rec = this._tried[this.settingKey()];
      if (rec && !rec.pinned) {
        const a = popAt(this._verdictAge, 0.1);
        pill(ctx, c, 'neither side wins', cx, FOOT.y + 20, { bg: c.good, size: 19, display: true, ...(a || {}) });
        const b = popAt(this._verdictAge, 0.8);
        pill(ctx, c, this.stage === S_SEARCH ? 'no setting makes the host win' : 'run it again, differently',
          cx, FOOT.y + 50, { bg: this.stage === S_SEARCH ? c.warning : c.labelMuted, size: 14, ...(b || {}) });
      } else {
        pill(ctx, c, this.stage === S_SEARCH ? 'still no winner' : 'now the next one', cx, FOOT.y + 28,
          { bg: c.warning, size: 16 });
      }
      return;
    }
    const ask = {
      [S_BOTH]: 'press Run 1000 generations',
      [S_FROZEN]: 'run it: the locks never change',
      [S_CLONES]: 'run it: every host is a clone',
      [S_SEARCH]: 'try a setting: can the host win?',
    }[this.stage] ?? 'press Run';
    pill(ctx, c, ask, cx, FOOT.y + 28, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
