/**
 * TwoRoomsScene (preset: push) - blk-l03-06-05-s02 (observe). The two rooms with
 * a door, standing at dynamic equilibrium. The learner holds the product room above
 * the target line for two minutes while the sim keeps taking product away, then
 * tries the six pushes the slide names and reads the shift off the cards.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens   - heat is a red glow on the side that takes it in; squeeze narrows the
 *              whole building; the counts are the sim's, real molecules cannot be counted.
 *   1 Job    - the target line, the clock, and the one honest hint: a push starts it.
 *   2 Burst  - a burst of reactant plays itself; the split moves to 14, not to 28.
 *   3 Tries  - remove product, heat, cool, squeeze: each one lands in the log with the
 *              split it settles at. All four done, the chip pops.
 *
 * Canvas: people walk through the door for ever, so the motion IS the model. Chips
 * only; every why stays in the slide's markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall } from '../shared/StoryKit.js';
import {
  Rooms, L, TARGET, T_ROOM, JOB_S, LEAK, ADD, TAKE, cLabel, clockChip, roomBox, drawBuilding,
  drawPile, drawTraffic, drawPanel, panelRow, drawJob,
} from './TwoRoomsKit.js';

const S_LENS = 0, S_JOB = 1, S_BURST = 2, S_TRIES = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_JOB, dwellMs: null }],
  [{ idx: S_BURST, dwellMs: null }],
  [{ idx: S_TRIES, dwellMs: null }],
];

const BURST_AT = 0.8;        // the scripted burst, this many seconds into beat 2
const BURST_DONE = 5.4;      // and the chip that says what it settled at
const TRY_SET = ['take', 'hot', 'cold', 'sq'];
const TRY_WORD = { take: 'remove', hot: 'heat', cold: 'cool', sq: 'squeeze' };

export class TwoRoomsScenePush extends StoryScene {
  static CONTINUOUS = true;   // people keep crossing the door: at rest the rooms look still, the traffic does not
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Two rooms with a door between them, holding a gas on the left and what has dissolved on the right. People ' +
    'cross the door both ways at equal rates, so the counts stand still while nobody stops walking. Your job is ' +
    'to keep the product room above the target line for two minutes, which plays as twenty seconds, while the ' +
    'sim keeps taking product away. Adding reactant lifts the split, cooling lifts it, squeezing lifts it, and ' +
    'removing product only puts some back. A burst of eight reactants settles the split at fourteen, not at ' +
    'twenty-eight, because the equilibrium only partly undoes the push. Heating drops the split to six, because ' +
    'warming a gas that dissolves exothermically pushes the gas back out of the water.';

  static CONTROLS = [
    { type: 'button', id: 'start', label: 'Start the 2 minutes' },
    { type: 'button', id: 'add', label: 'Add reactant' },
    { type: 'button', id: 'take', label: 'Remove product' },
    { type: 'button', id: 'hot', label: 'Heat' },
    { type: 'button', id: 'cold', label: 'Cool' },
    { type: 'button', id: 'sq', label: 'Squeeze' },
    { type: 'button', id: 'rel', label: 'Release' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rm = new Rooms({ nL: 10, nR: 10 });
    this._job = { on: false, t: 0, done: false };
    this._log = [];
    this._tried = new Set();
    this._burstFired = false;
    this._cheer = -1;
    this._miss = -1;
    this._shown = { nL: -1, nR: -1, f: -1, r: -1, s: -1, at: -99, t: -99 };
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.flame; g.fill(); },
        text: 'the side that takes heat glows', sub: 'a real reaction has no glow' },
      { icon: (g, x, y) => { g.beginPath(); g.moveTo(x - 11, y); g.lineTo(x - 3, y); g.moveTo(x + 3, y); g.lineTo(x + 11, y);
          g.lineWidth = 3; g.strokeStyle = c.s1; g.lineCap = 'round'; g.stroke(); }, text: 'squeeze narrows the building', sub: 'only the gas side is really squeezed' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x - 6, y, 5, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x + 6, y, 5, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); },
        text: 'people are molecules', sub: 'the door is the reaction' },
    ];
  }

  enter(stage) {
    this._burstFired = false;
    this._cheer = -1;
    this._miss = -1;
    if (stage === S_LENS) {
      this._rm.reset(10, 10);
      this._job = { on: false, t: 0, done: false };
      this._log = [];
      this._tried = new Set();
    } else if (!this._job.on && this._job.t <= 0) this._rm.reset(10, 10);
    this._refresh(true);
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this.stage === S_BURST && this.age < BURST_AT + 1.2; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    const rm = this._rm;
    const before = rm.pushSplit();
    if (id === 'start') {
      rm.reset(10, 10);
      this._job = { on: true, t: 0, done: false };
      rm.drainOn(LEAK);            // the clock and the push-back start together
      this._log = [];
      this._tried = new Set();
    } else {
      if (this.stage === S_JOB) this._startJob();
      if (id === 'add') { if (rm.add(ADD)) this._note('add reactant', before); }
      else if (id === 'take') { this._tried.add('take'); if (rm.take(TAKE)) this._note('remove product', before); }
      else if (id === 'hot') { rm.heat(); this._tried.add('hot'); this._note('heat', before); }
      else if (id === 'cold') { rm.cool(); this._tried.add('cold'); this._note('cool', before); }
      else if (id === 'sq') { rm.squeeze(true); this._tried.add('sq'); this._note('squeeze', before); }
      else if (id === 'rel') { rm.squeeze(false); this._note('release', before); }
    }
    this._refresh(true);
    this.requestUiUpdate?.();
  }

  /** The clock starts on the first push of an attempt: the slide asks for a job, not a button. */
  _startJob() {
    if (this._job.done || this._job.t > 0) return;
    this._job.on = true;
    this._rm.drainOn(LEAK);
  }

  /** One row of the log: the push, the split it settles at, and which way it went. */
  _note(name, before) {
    const after = this._rm.pushSplit();
    const col = after > before + 0.2 ? this.colors.s2 : after < before - 0.2 ? this.colors.s1 : this.colors.labelMuted;
    this._log.unshift({ name, val: `${Math.round(after)}/${Math.round(this._rm.nBar)}`, col });
    if (this._log.length > 3) this._log.pop();
  }

  update(d) {
    const rm = this._rm;
    if (this.stage === S_BURST && !this._burstFired && this.age >= BURST_AT) {
      this._burstFired = true;
      const before = rm.pushSplit();
      if (rm.add(ADD)) this._note('add reactant', before);
    }
    rm.step(d);
    if (this._job.on && !this._job.done) {
      this._job.t = Math.min(JOB_S, this._job.t + d);
      if (this._job.t >= JOB_S) {
        this._job.done = true;
        this._job.on = false;
        rm.drainOn(0);
        if (rm.standingSplit() > TARGET) { this._cheer = 0; this.celebrate(W / 2, 200); }
        else this._miss = 0;
        this.requestUiUpdate?.();
      }
    }
    if (this._cheer >= 0) this._cheer += d;
    if (this._miss >= 0) this._miss += d;
  }

  /** True exactly while the bar is disabled or the job clock is running: StoryScene
   *  latches a control-bar refresh on this edge going false, so the bar cannot go
   *  stale and leave the buttons disabled after the scripted burst is over. */
  busy() { return this._job.on || this.isControlDisabled(); }

  /** The numbers on the cards are held for 0.8 s so they can be read, not watched. */
  _refresh(force = false) {
    const rm = this._rm, s = this._shown;
    if (force || this.clock - s.at > 0.8) {
      s.nL = rm.inL; s.nR = rm.inR;
      s.f = Math.round(rm.flowF * 10) / 10;
      s.r = Math.round(rm.flowR * 10) / 10;
      s.s = Math.round(rm.standingSplit());
      s.at = this.clock;
    }
  }

  draw(ctx, c, t) {
    this._refresh();
    const rm = this._rm, s = this._shown;
    const jobBeat = this.stage === S_JOB;
    const lens = this.stage === S_LENS;

    drawWall(ctx, c);
    drawBuilding(ctx, c, { sq: rm.sq, T: rm.T, t, target: jobBeat || this._job.t > 0, fwd: rm.fwd(), rev: rm.rev() });
    drawPile(ctx, c, rm.nL, 0, c.s1, rm.sq, t, { jitter: rm.jitter, age: this.age });
    drawPile(ctx, c, rm.nR, 1, c.s2, rm.sq, t, { jitter: rm.jitter, age: this.age });
    drawTraffic(ctx, c, rm, t);
    if (lens) return;

    // -- the top strip: what the two rates are doing, and where the split is going
    let st, bg;
    if (rm.drain > 0.02 && Math.abs(rm.fwd() - rm.rev() - rm.drain) < 0.12) { st = 'standing'; bg = c.good; }
    else if (rm.balanced) { st = 'rates match'; bg = c.good; }
    else if (rm.fwd() > rm.rev()) { st = 'more going right'; bg = c.s2; }
    else { st = 'more going left'; bg = c.s1; }
    pill(ctx, c, st, 16, 28, { bg, size: 15, align: 'left' });

    let right = `splits to ${s.s}`;
    let rbg = c.accent;
    if (this._job.done && rm.standingSplit() > TARGET) { right = 'held for two minutes'; rbg = c.good; }
    else if (this._miss >= 0) { right = 'missed: try again'; rbg = c.warning; }
    else if (this._job.t > 0) { right = `${clockChip(this._job.t)} of ${clockChip(JOB_S)}`; rbg = c.accent; }
    pill(ctx, c, right, W - 16, 28, { bg: rbg, size: 15, align: 'right' });

    pill(ctx, c, 'gas, not dissolved', 64, 58, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, 'dissolved in the water', 356, 58, { bg: c.s2, size: 15, align: 'left' });

    // -- left card: the two counts and the two rates
    drawPanel(ctx, c, L.cardLX, L.cardY, L.cardW, L.cardH, rm.Tgo === T_ROOM ? 'the rooms' : `the rooms \u00b7 ${cLabel(rm.Tgo)}`);
    panelRow(ctx, c, L.cardLX, L.cardY + 46, L.cardW, 'reactants', `${s.nL}`, c.s1);
    panelRow(ctx, c, L.cardLX, L.cardY + 74, L.cardW, 'products', `${s.nR}`, s.nR > TARGET ? c.good : c.s2);
    panelRow(ctx, c, L.cardLX, L.cardY + 108, L.cardW, 'gas to water', `${s.f.toFixed(1)} a second`, c.s2);
    panelRow(ctx, c, L.cardLX, L.cardY + 134, L.cardW, 'water to gas', `${s.r.toFixed(1)} a second`, c.s1);

    // -- right card: the job on beat 1, the log of pushes after that
    const rx = L.cardRX, ry = L.cardY;
    if (jobBeat) {
      drawJob(ctx, c, rx, ry, L.cardW, L.cardH, {
        k: this._job.t / JOB_S, held: this._job.t, level: s.s, done: this._job.done && rm.standingSplit() > TARGET,
      });
    } else {
      drawPanel(ctx, c, rx, ry, L.cardW, L.cardH, 'your pushes');
      if (!this._log.length) {
        pill(ctx, c, 'pushes appear here', rx + L.cardW / 2, ry + 66, { bg: c.labelMuted, size: 14 });
      }
      this._log.forEach((e, i) => {
        panelRow(ctx, c, rx, ry + 46 + i * 28, L.cardW, e.name, e.val, e.col);
      });
      if (this.stage === S_TRIES && TRY_SET.every((k) => this._tried.has(k))) {
        const q = popAt(this._cheer >= 0 ? this._cheer : this.age, 0);
        if (q) pill(ctx, c, 'four pushes, four shifts', rx + L.cardW / 2, ry + 138, { bg: c.good, size: 15, ...q });
      }
    }

    // -- the one callout, in the strip between the building and the cards
    let call = null;
    if (jobBeat) {
      if (this._job.done && rm.standingSplit() > TARGET) call = ['held for two minutes', c.good];
      else if (this._miss >= 0) call = this._miss < 2.6 ? null : ['the line got past you', c.warning];
      else if (!this._job.on && this._job.t <= 0) call = ['any push starts the clock', c.accent];
      else if (rm.standingSplit() > TARGET) call = ['above the line: keep it there', c.good];
      else if (rm.standingSplit() > TARGET - 0.8) call = ['right on the line', c.warning];
      else call = ['below the line: add reactant', c.warning];
    } else if (this.stage === S_BURST) {
      if (this.age < BURST_AT) call = ['a burst of reactant', c.s1];
      else if (this.age < BURST_DONE) call = ['more cross right', c.s2];
      else call = [`splits to ${s.s}, not to ${s.s + ADD}`, c.accent];
    } else if (this._job.on || this._job.t > 0) {
      call = rm.standingSplit() > TARGET ? ['above the line: keep it there', c.good] : ['below the line: add reactant', c.warning];
    } else {
      // Whatever is left of the slide's four pushes, named one at a time - unless
      // the job is running and the line is about to beat them, which is more urgent.
      const left = TRY_SET.filter((k) => !this._tried.has(k)).map((k) => TRY_WORD[k]);
      const low = (this._job.on || this._job.t > 0) && rm.standingSplit() <= TARGET;
      if (low) call = ['below the line: add reactant', c.warning];
      else if (left.length) call = [left.join(', '), c.accent];
    }
    if (call) {
      const pop = this.stage === S_BURST && this.age >= BURST_DONE ? popAt(this.age, BURST_DONE) : null;
      const pulse = call[1] === c.accent && this.stage !== S_BURST ? 1 + 0.05 * Math.sin(t * 5) : 1;
      pill(ctx, c, call[0], 310, 330, { bg: call[1], size: 15, ...(pop || {}), scale: pop ? pop.scale : pulse });
    }
    if (jobBeat || this._job.t > 0) {
      pill(ctx, c, `target: ${TARGET}`, W - 16, 330, { bg: c.warning, size: 15, align: 'right' });
    }

    // -- the resolve, once, over the building
    if (this._cheer >= 0 && this._cheer < 2.6) {
      const q = popAt(this._cheer, 0.1);
      if (q) pill(ctx, c, 'you held it with reactant', W / 2, 176, { bg: c.good, size: 16, ...q });
    }
    if (this._miss >= 0 && this._miss < 2.6) {
      const q = popAt(this._miss, 0.1);
      if (q) pill(ctx, c, 'the line got past you', W / 2, 176, { bg: c.warning, size: 16, ...q });
    }
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const sq = this._rm.sq;
    const lb = roomBox(0, sq), rb = roomBox(1, sq);
    const inY = p.y > L.ceilY && p.y < L.floorY;
    if (inY && p.x >= lb.x0 && p.x <= lb.x1) this.onControlChange('add');
    else if (inY && p.x >= rb.x0 && p.x <= rb.x1) this.onControlChange('take');
    else if (inY && p.x > lb.x1 && p.x < rb.x0) this.onControlChange(this._rm.sqGo ? 'rel' : 'sq');
  }
}
