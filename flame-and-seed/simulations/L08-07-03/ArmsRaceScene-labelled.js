/**
 * ArmsRaceScene-labelled - blk-l08-07-03-s03 (explain). Replay the race one beat
 * at a time: neither side ever wins; a host that stops changing, or a field of
 * clones, never gets the fit back down; and the same race is running between a
 * plant and the caterpillars that eat it, between an antibiotic and a bacterium,
 * and between the malaria parasite and the sickle lock.
 *
 * Nothing here is ever caught by head count - the kit's refuge holds five hosts
 * out of the key's reach - so every word on this canvas is about the fit, which
 * is what the model actually separates.
 *
 * Beats (splitSteps counts 4):
 *   0 No winner  - the shuffling case runs itself: the fit rises and falls, both
 *                  sides are still there, and the Red Queen runs to stay put.
 *   1 No answer  - the three cases side by side. A dish that shuffles puts about
 *                  ten locks in front of the key; a clone field puts one.
 *   2 Same race  - three other pairs that are running it right now, each with a
 *                  picture and a short tag.
 *   3 Nails      - the three takeaways, one at a time.
 *
 * Canvas: the duel from the Play slide, so the two read correctly together. The
 * one live control picks which host is in the dish, and every run is the same
 * 400 generations. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, darken, alpha, mulberry32, outBack } from '../shared/StoryKit.js';
import {
  Race, Run, drawBench, drawDish, drawLock, drawKey, drawHostCell, drawParasite,
  drawFitMeter, drawRunner, fitWord, fitCol,
  drawSprout, drawCaterpillar, drawCapsule, drawBacterium, drawBloodCell, drawRing, drawSickle,
  REFUGE_N, SEED, SPREAD, CLONE_LOCK,
} from './ArmsRaceKit.js';

const S_RACE = 0, S_CAUGHT = 1, S_SAME = 2, S_NAILS = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_RACE, dwellMs: null }],
  [{ idx: S_CAUGHT, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const READ = { x: 20, y: 52, w: 200, h: 200 };
const REC = { x: 20, y: 264, w: 200, h: 236 };
const DISH = { x: 232, y: 52, w: 428, h: 200 };
const BOTTOM = { x: 232, y: 264, w: 428, h: 236 };
const TRIAL = { x: 388, y: 140, r: 20 };
const GENS = 400, SECONDS = 5, HOLD = 1.1;

/** The three rows of the comparison. The notes describe what each case holds in
 *  the dish over a run; the row the learner is watching has its note replaced by
 *  the locks actually measured when it landed, so the card never disagrees with
 *  the readout standing next to it. */
const CASES = [
  { key: 'shuffle', label: 'shuffling', note: 'about ten', out: 'no winner', col: 'good' },
  { key: 'fixed', label: 'fixed', note: 'down to 1', out: 'the fit stays high', col: 'bad' },
  { key: 'clones', label: 'clones', note: 'one or two', out: 'one key, forever', col: 'bad' },
];
const TITLE = {
  [S_RACE]: 'neither side ever wins',
  [S_CAUGHT]: 'stop changing and the fit stays high',
  [S_SAME]: 'the same race, three other pairs',
  [S_NAILS]: 'what an arms race is',
};
const HOST_SLOTS = 18, KEY_SLOTS = 12, HOST_COLS = 12;

export class ArmsRaceSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The duel from the play slide, with a dial for what the host does. With both sides changing and the host ' +
    'shuffling its genes, the fit of the key to the lock rises and falls for ever and neither population wins. A ' +
    'host whose locks never change is whittled down to a single lock, and the fit then stays high for the rest of ' +
    'the run; a field of clones is the same, and sooner, because one key opens every host. No host population is ' +
    'taken out by numbers here: five hosts sit out of the key\'s reach in every run. The same race is running ' +
    'between plants and the caterpillars that eat them, between antibiotics and bacteria, and between the malaria ' +
    'parasite and the human sickle lock.';

  static CONTROLS = [
    { type: 'select', id: 'host', label: 'The host is:', options: [
      { value: 'shuffle', label: 'shuffling every generation' },
      { value: 'fixed', label: 'locks that never change' },
      { value: 'clones', label: 'a field of clones' },
    ] },
    { type: 'button', id: 'again', label: 'Race again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._case = 'shuffle';
    this._race = new Race({ seed: SEED, hostMut: 'life' });
    this._run = new Run(this._race, GENS, SECONDS);
    this._slots = new Array(HOST_SLOTS).fill(-1);
    this._keySlots = new Array(KEY_SLOTS).fill(-1);
    this._popT = 0;
    this._fan = new Array(HOST_SLOTS).fill(9);
    this._rnd = mulberry32(SEED + 11);
    this._shown = {};
    this._lastSnap = -9;
    this._result = null;         // what the last run of this beat found
  }

  // -- Beats -----------------------------------------------------------------------
  enter(stage) {
    if (stage === S_RACE) this._case = 'shuffle';
    if (stage === S_CAUGHT) this._case = 'shuffle';
    this._apply();
    // Every beat opens on a race that has already finished, so the picture
    // matches the paragraph beside it. "Race again" (or a tap) plays the same
    // race out in front of the learner, from the same seed, step for step.
    this._playToEnd();
    this.requestUiUpdate?.();
  }

  /** Run the model out of sight, so the beat has its result on screen. */
  _playToEnd() {
    for (let i = 0; i < GENS; i++) this._race.step();
    this._result = null;
    this._land();
    this._deal();
  }

  _apply() {
    // the drawn crowd is dealt from a fresh stream on every apply, so the same
    // beat always deals the same cards however many beats came before it
    this._rnd = mulberry32(SEED + 11);
    this._race.hostMut = this._case === 'fixed' ? 'never' : 'life';
    this._race.species[0].shuffle = this._case !== 'clones';
    this._race.reset();
    this._run = new Run(this._race, GENS, SECONDS);
    this._slots.fill(-1);
    this._keySlots.fill(-1);
    this._deal();
    this._lastSnap = -9;
    this._snapshot();
  }

  // -- Controls ------------------------------------------------------------------------
  isControlHidden() { return this.stage === S_NAILS; }
  isControlDisabled() { return this._run.running; }
  getControlValue(id) { return id === 'host' ? this._case : undefined; }
  onControlChange(id, value) {
    if (!this._guard(id) || this._run.running) return;
    if (id === 'host') { this._case = value; this._apply(); this._playToEnd(); this._run.go(); }
    else if (id === 'again') { this._apply(); this._run.go(); }
    this.requestUiUpdate?.();
  }

  // -- Pointer: a case row races that case; the dish races the current one --------------
  pointerUp(p) {
    if (this._run.running) return;
    const inDish = p.x >= DISH.x && p.x <= DISH.x + DISH.w && p.y >= DISH.y && p.y <= DISH.y + DISH.h;
    if (inDish) { this._apply(); this._playToEnd(); this._run.go(); this.requestUiUpdate?.(); return; }
    if (p.x >= REC.x && p.x <= REC.x + REC.w && p.y > REC.y + 30 && p.y < REC.y + REC.h - 30) {
      const i = Math.floor((p.y - REC.y - 40) / 48);
      if (i >= 0 && i < CASES.length) {
        this._case = CASES[i].key;
        this._apply();
        this._playToEnd();
        this._run.go();
        this.requestUiUpdate?.();
      }
    }
  }

  // -- Model ------------------------------------------------------------------------------
  busy() { return this._run.running; }

  update(d) {
    if (this._run.running) {
      this._run.step(d);
      this._popT += d;
      if (this._popT > 0.5) this._deal();
      for (let i = 0; i < this._fan.length; i++) this._fan[i] += d;
      if (!this._run.running) this._land();
    }
    // The readouts are held for a second at a time so a number on screen is one
    // the learner can read, and they are only re-read while the model is moving.
    if (this._run.running && this._run.t - this._lastSnap > 1) { this._snapshot(); this._lastSnap = this._run.t; }
  }

  /** The readouts are held for a second at a time, so a number on screen is a
   *  number the learner can read rather than one that flickers past. */
  _snapshot() {
    const r = this._race;
    this._shown = {
      fit: r.fit, hosts: r.hostPop, keys: r.keys.length, locks: r.locksIn, gens: r.gens,
      low: r.lo, word: fitWord(r.fit),
    };
  }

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
    this._result = { hi: Math.round(hi * 100), hosts: r.hostPop, locks: r.locksIn };
    this._snapshot();
  }

  // -- Draw ---------------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawBench(ctx, c);
    pill(ctx, c, TITLE[this.stage] ?? 'the arms race', 24, 30, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, this._run.running ? 'racing' : 'at rest', 656, 30,
      { bg: this._run.running ? c.accent : c.labelMuted, size: 14, align: 'right' });
    this._drawDish(ctx, c, t);
    this._drawRead(ctx, c);
    this._drawCases(ctx, c, t);
    this._drawBottom(ctx, c, t);
  }

  _drawDish(ctx, c, t) {
    const r = this._race;
    const body = this._case === 'clones' ? c.s5 : c.s1;
    drawDish(ctx, c, DISH, { broth: mix(c.bgSurface, body, 0.2) });
    pill(ctx, c, 'parasite keys', DISH.x + 66, DISH.y + 18, { bg: c.s6, size: 13 });
    pill(ctx, c, 'host cells', DISH.x + 64, DISH.y + 186, { bg: body, size: 13 });
    pill(ctx, c, this._shown.word ?? 'no fit', DISH.x + 56, DISH.y + 120, { bg: fitCol(c, this._shown.fit ?? 0), size: 16, display: true });
    // the refuge: a corner pocket the key never reaches
    const rx = DISH.x + 8, ry = DISH.y + 32;
    rr(ctx, rx, ry, 56, 46, 9);
    ctx.fillStyle = mix(c.bgDeep, c.s1, 0.24);
    ctx.fill();
    pill(ctx, c, 'out of reach', rx + 28, ry + 56, { bg: c.labelMuted, size: 11 });
    // the spreading keys, along the top
    const shown = Math.min(KEY_SLOTS, r.keys.length);
    for (let i = 0; i < shown; i++) {
      const k = this._keySlots[i] < 0 ? 0 : this._keySlots[i];
      const x = DISH.x + 120 + (i + 0.5) * ((DISH.w - 130) / shown);
      drawParasite(ctx, c, x, DISH.y + 40 + Math.sin(t * 1.7 + i * 0.7) * 2.5, 7.5, k,
        { t, rot: 0.14 * Math.sin(t * 1.3 + i) });
    }
    // the hosts, along the bottom
    const hShown = Math.min(HOST_SLOTS, r.hostPop);
    const refuge = Math.min(REFUGE_N, hShown);
    for (let i = 0; i < hShown; i++) {
      const k = this._slots[i] < 0 ? 0 : this._slots[i];
      const f = this._fan[i];
      const sc = f < 0.3 ? 1 + 0.32 * outBack(f / 0.3) : 1;
      let x, y;
      if (i < refuge) { x = rx + 12 + (i % 3) * 15; y = ry + 12 + Math.floor(i / 3) * 13; }
      else {
        const j = i - refuge;
        const cols = Math.min(HOST_COLS, Math.max(1, hShown - refuge));
        x = DISH.x + 112 + (j % cols) * ((DISH.w - 152) / Math.max(1, cols - 1));
        y = DISH.y + 186 + Math.floor(j / cols) * 14;
      }
      drawHostCell(ctx, c, x, y, 6.5 * sc, k, { t, col: body });
    }
    // the trial: the spreading key trying the commonest lock
    const lock = r.hunted().key, key = r.keyMode().key, fit = this._shown.fit ?? 0;
    drawLock(ctx, c, TRIAL.x, TRIAL.y, TRIAL.r, lock);
    pill(ctx, c, 'commonest lock', TRIAL.x, TRIAL.y + 44, { bg: c.labelMuted, size: 13 });
    drawKey(ctx, c, TRIAL.x + 36 + 76 * fit, TRIAL.y, 14, key, { rot: fit > 0.62 ? 0 : -0.4 });
    pill(ctx, c, 'spreading key', DISH.x + 306, TRIAL.y + 44, { bg: c.labelMuted, size: 13 });
  }

  _drawRead(ctx, c) {
    const s = this._shown;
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
    const fit = s.fit ?? 0;
    pill(ctx, c, `${Math.round(fit * 100)}%`, x + w / 2, y + 56, { bg: fitCol(c, fit), size: 26, display: true });
    pill(ctx, c, 'key in lock', x + w / 2, y + 80, { bg: c.labelMuted, size: 13 });
    drawFitMeter(ctx, c, x + 20, y + 98, w - 40, 14, fit, { needle: true });
    [['hosts', `${s.hosts ?? 0}`, c.s1], ['keys', `${s.keys ?? 0}`, c.s6], ['locks', `${s.locks ?? 0}`, c.s2]]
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

  _drawCases(ctx, c, t) {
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
    pill(ctx, c, 'three ways to run it', x + w / 2, y + 20, { bg: c.s5, size: 14 });
    CASES.forEach((cs, i) => {
      const ry = y + 56 + i * 54;
      const live = cs.key === this._case;
      rr(ctx, x + 12, ry - 18, w - 24, 48, 9);
      ctx.fillStyle = live ? mix(c.bgSurface, c.accent, 0.22) : mix(c.bgSurface, c.stroke, 0.14);
      ctx.fill();
      drawLock(ctx, c, x + 30, ry - 6, 11, cs.key === 'clones' ? CLONE_LOCK : SPREAD[i * 3]);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `800 13px ${c.fontBody}`;
      ctx.fillStyle = c.label;
      ctx.fillText(cs.label, x + 50, ry - 7);
      ctx.textAlign = 'right';
      ctx.font = `700 11px ${c.fontBody}`;
      ctx.fillStyle = c.labelMuted;
      // The row the learner just watched reports the locks it finished with, the
      // same number the readout panel is showing; the other two keep the
      // descriptor for their case.
      const note = live && this._result
        ? `${this._result.locks} lock${this._result.locks === 1 ? '' : 's'}`
        : cs.note;
      ctx.fillText(note, x + w - 14, ry - 7);
      pill(ctx, c, cs.out, x + 18, ry + 14, { bg: c[cs.col], size: 12, align: 'left' });
    });
    if (this._result) {
      pill(ctx, c, this._result.hi > 35 ? `fit high ${this._result.hi}%` : 'the fit keeps falling',
        x + w / 2, y + h - 28, { bg: this._result.hi > 35 ? c.warning : c.good, size: 14 });
    } else {
      pill(ctx, c, 'tap a row to race it', x + w / 2, y + h - 28, { bg: c.accent, size: 13 });
    }
  }

  _drawBottom(ctx, c, t) {
    if (this.stage === S_SAME) return this._drawSame(ctx, c, t);
    if (this.stage === S_NAILS) return this._drawNails(ctx, c);
    if (this.stage === S_CAUGHT) return this._drawCaught(ctx, c, t);
    return this._drawQueen(ctx, c, t);
  }

  /** Beat 0: the Red Queen, running to stay in the same place. */
  _drawQueen(ctx, c, t) {
    const { x, y, w, h } = BOTTOM;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    drawRunner(ctx, c, x + w / 2, y + 116, 1.05, t);
    pill(ctx, c, 'the Red Queen', x + w / 2, y + 30, { bg: c.s5, size: 15 });
    pill(ctx, c, 'run to stay in place', x + w / 2, y + 208, { bg: c.warning, size: 16, ...(popAt(this.age, 0.4) || {}) });
    const swung = this._result && this._result.hi < 35;
    pill(ctx, c, swung ? 'the fit rose and fell' : 'the fit never came down', x + w / 2, y + 176,
      { bg: swung ? c.good : c.warning, size: 14 });
  }

  /** Beat 1: the two dishes, side by side - about ten locks, or one. */
  _drawCaught(ctx, c, t) {
    const { x, y, w, h } = BOTTOM;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    const half = (w - 30) / 2;
    pill(ctx, c, 'a dish that shuffles', x + 20 + half / 2, y + 24, { bg: c.s1, size: 14 });
    pill(ctx, c, 'a field of clones', x + w - 20 - half / 2, y + 24, { bg: c.s5, size: 14 });
    for (let i = 0; i < SPREAD.length; i++) {
      const col = i % 4, row = (i / 4) | 0;
      drawLock(ctx, c, x + 34 + col * ((half - 40) / 3), y + 62 + row * 48, 13, SPREAD[i]);
    }
    pill(ctx, c, 'the key misses', x + 20 + half / 2, y + 172, { bg: c.good, size: 15 });
    const lx = x + w - 20 - half / 2;
    drawLock(ctx, c, lx, y + 84, 26, CLONE_LOCK);
    drawKey(ctx, c, lx + 6, y + 84, 15, CLONE_LOCK, {});
    pill(ctx, c, 'one key opens all', lx, y + 172, { bg: c.bad, size: 15 });
    pill(ctx, c, 'stop changing: the fit never comes down', x + w / 2, y + 210, { bg: c.warning, size: 15, ...(popAt(this.age, 0.3) || {}) });
  }

  /** Beat 2: three other pairs running the same race. */
  _drawSame(ctx, c, t) {
    const { x, y, w, h } = BOTTOM;
    const cw = (w - 36) / 3;
    const cards = [
      { title: 'plants', sub: 'caterpillars', draw: (bx, by) => { drawSprout(ctx, c, bx - 30, by + 10, 2.1, t); drawCaterpillar(ctx, c, bx + 26, by - 2, 2, t); }, tag: 'leaves change' },
      { title: 'antibiotics', sub: 'bacteria', draw: (bx, by) => { drawCapsule(ctx, c, bx - 30, by, 1.5); drawBacterium(ctx, c, bx + 30, by + 2, 1.5, t); }, tag: 'resistance' },
      { title: 'malaria', sub: 'sickle lock', draw: (bx, by) => { drawBloodCell(ctx, c, bx - 30, by, 23); drawRing(ctx, c, bx - 30, by, 11, t); drawSickle(ctx, c, bx + 28, by, 24); }, tag: 'one allele' },
    ];
    cards.forEach((card, i) => {
      const bx = x + 12 + cw * (i + 0.5);
      rr(ctx, x + 6 + cw * i, y + 4, cw - 6, h - 8, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x + 6 + cw * i, y, cw - 6, h - 8, 11);
      ctx.fillStyle = mix(c.bgSurface, c.s2, 0.1);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      pill(ctx, c, card.title, bx, y + 24, { bg: c.s5, size: 14 });
      pill(ctx, c, card.sub, bx, y + 46, { bg: c.labelMuted, size: 13 });
      card.draw(bx, y + 126);
      pill(ctx, c, card.tag, bx, y + h - 26, { bg: c.s2, size: 13, ...(popAt(this.age, 0.3 + i * 0.25) || {}) });
      if (i < 2) {
        ctx.save();
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x + 6 + cw * (i + 1) - 12, y + 96);
        ctx.lineTo(x + 6 + cw * (i + 1) - 4, y + 108);
        ctx.lineTo(x + 6 + cw * (i + 1) - 12, y + 120);
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  /** Beat 3: the three nails, one after another. */
  _drawNails(ctx, c) {
    const { x, y, w, h } = BOTTOM;
    rr(ctx, x, y + 4, w, h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, x, y, w, h, 11);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'an arms race, in three marks', x + w / 2, y + 28, { bg: c.s5, size: 15 });
    const rows = [
      { text: 'two species, each answering the other', col: c.s1 },
      { text: 'stop changing: the fit stays high', col: c.bad },
      { text: 'shuffle: the fit keeps falling', col: c.good },
    ];
    rows.forEach((row, i) => {
      const a = popAt(this.age, 0.3 + i * 0.4);
      if (!a) return;
      pill(ctx, c, row.text, x + w / 2, y + 82 + i * 46, { bg: row.col, size: 16, ...a });
    });
  }
}
