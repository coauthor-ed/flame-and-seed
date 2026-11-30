/**
 * CarbonTrackerScene-fat-labelled - blk-l05-07-06-s04 (explain). The same month
 * of burning, replayed one paragraph at a time with the labels switched on: the
 * fat is carbon and hydrogen with a little oxygen; ten kilos of it need
 * twenty-nine kilos of oxygen and give back twenty-eight of carbon dioxide and
 * eleven of water; most of the mass goes out through the lungs; and the oxygen
 * the man breathes in ends up in the water, not in the gas.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 What fat is   - C51H98O6, and the two places its atoms go: carbons round
 *                     the wheel and out as gas, hydrogens down the chain onto
 *                     oxygen as water.
 *   1 The ledger    - 10.0 + 29.0 in, 28.0 + 11.0 out, the balance level.
 *   2 Most of it    - the split bar, gas against water, and the answers the
 *                     slide names, two of them right and three wrong.
 *   3 The takeaway  - the bold line: mass is conserved, the atoms are breathed
 *                     out, energy is what fell.
 *   4 The label     - labelled oxygen rides to the last puller and lands in the
 *                     water, not in the carbon dioxide.
 *
 * Canvas: the same apparatus as the observe scene, with the run replaying under
 * a highlighted part and the balance settling to level; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, lighten, darken, alpha, leader, rr, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  FAT_KG, O2_KG, CO2_KG, H2O_KG, IN_KG, OUT_KG, C_KG, H_KG, O_KG, FAT_FORMULA, kg,
  N_C, N_H, SCALE, CARD, ROOM, JAR, JAR_CX, WHEEL, LUNGS, FAT,
  FatRun, drawRig, drawPartNames, drawLedgerScale, drawPacket, drawBuffer, drawCarbon, o2Pos, mark,
} from './CarbonTrackerKit.js';

const S_WHAT = 0, S_LEDGER = 1, S_MOST = 2, S_TAKE = 3, S_LABEL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_WHAT, dwellMs: null }],
  [{ idx: S_LEDGER, dwellMs: null }],
  [{ idx: S_MOST, dwellMs: null }],
  [{ idx: S_TAKE, dwellMs: null }],
  [{ idx: S_LABEL, dwellMs: null }],
];

/** One replay of the month, shortened for the explain beats. */
const RUN_S = 6.4;
const O2_S = 3.4;
const BAR_S = 1.5;      // the split bar filling
const CLOSE_S = 1.7;    // the balance coming level

/** The bench panel each beat owns, under the cell. */
const PANEL = { x: 40, w: 600 };
const ROW1 = 414;    // the parts / takeaway row
const ROW2 = 462;    // the routes / verdict row
const ROW_ANSWERS = 490;   // the answer row, below the bar and its two names
const BAR = { x: 132, y: 412, w: 416, h: 24 };
/** The answers to "where does fat go", and which of them are right. The commonest
 *  one is first, because that is the one the slide names. "Nothing" is Kabir's
 *  own answer, and this is the beat that crosses it out. */
const ANSWERS = [
  ['energy', false], ['carbon dioxide', true], ['water', true], ['sweat', false], ['nothing', false],
];

export class CarbonTrackerSceneFatLabelled extends StoryScene {
  static CONTINUOUS = false;      // every move is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Replay the month of burning with the labels on. Ten kilograms of fat are carbon and hydrogen with a little ' +
    'oxygen, and every carbon leaves as carbon dioxide through the lungs while every hydrogen ends up as water on ' +
    'the oxygen. Burning them needs twenty-nine kilograms of oxygen and gives back exactly that: twenty-eight ' +
    'kilograms of carbon dioxide and eleven of water, so the balance closes level. Most of the mass goes out through ' +
    'the lungs. The oxygen the man breathes in is not in that carbon dioxide: it rides down the chain to the last ' +
    'puller and ends up in the water.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Replay the month' },
    { type: 'button', id: 'o2', label: 'Label the oxygen in' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new FatRun();
    this._o2T = -1;
    this._o2Tagged = false;
    this._barT = -1;
    this._closeT = -1;
    this._cheered = false;
  }

  enter(stage) {
    this._run.reset();
    this._o2T = -1;
    this._o2Tagged = false;
    this._barT = -1;
    this._closeT = -1;
    this._cheered = false;
    // Every beat here is about reading a result, so the month arrives already
    // run and the ledger already closing: a beat can be the first the scene
    // ever sees. The learner presses "Replay the month" to watch it again.
    if (stage !== S_WHAT) this._settle();
  }

  /** The finished month, with the ledger and the bar already at their marks. */
  _settle() {
    this._run.start(false);
    this._run.finish();
    this._barT = BAR_S;
    this._closeT = CLOSE_S;
  }

  isControlHidden(id) {
    if (id === 'again') return this.stage === S_LABEL;
    if (id === 'o2') return this.stage !== S_LABEL || this._o2T >= 0;
    return true;
  }
  isControlDisabled() { return this._run.busy; }
  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._run.start(false); this._barT = 0; this._closeT = 0; this._cheered = false; }
    else if (id === 'o2') { this._o2T = 0; this._o2Tagged = true; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LABEL) {
      if (this._guard('o2')) { this._o2T = 0; this._o2Tagged = true; this.requestUiUpdate?.(); }
      return;
    }
    if (this._guard('again')) { this._run.start(false); this._barT = 0; this._closeT = 0; this.requestUiUpdate?.(); }
  }

  update(d) {
    if (this._o2T >= 0) this._o2T = Math.min(O2_S, this._o2T + d);
    if (this._barT >= 0) this._barT = Math.min(BAR_S, this._barT + d);
    if (this._closeT >= 0) this._closeT = Math.min(CLOSE_S, this._closeT + d);
    this._run.step(d);
    // The resolve is the ledger coming level as the month runs out.
    if (this._run.co2 >= 1 && this._run.water >= 1 && this._closeT >= CLOSE_S && !this._cheered) {
      this._cheered = true;
      this.celebrate(SCALE.cx, SCALE.beamY - 30, 28);
    }
  }

  busy() {
    return this._run.busy
      || (this._o2T >= 0 && this._o2T < O2_S)
      || (this._barT >= 0 && this._barT < BAR_S)
      || (this._closeT >= 0 && this._closeT < CLOSE_S);
  }

  // -- draw -----------------------------------------------------------------

  draw(ctx, c, t) {
    const r = this._run;
    const st = this.stage;
    const done = r.co2 >= 1 && r.water >= 1;
    drawRig(ctx, c, t, {
      tag: 1,
      mood: r.mood,
      vent: r.vent,
      wheelAng: r.wheelAng,
      turbineAng: r.turbineAng,
      bucketFill: r.bucketFill,
      jarFill: r.jarFill,
      coaSwing: r.coaSwing,
      oxyTagged: this._o2Tagged && this._o2T > O2_S * 0.68,
    });
    this._packets(ctx, c);
    this._partFocus(ctx, c, t);
    // Each beat owns the bench outright: 0 what the fat is made of, 1 the
    // balance closing, 2 the split of the outgoing mass, 3 the bold line,
    // 4 the label's ride home.
    if (st === S_WHAT) { this._whatItIs(ctx, c); this._formula(ctx, c); }
    else if (st === S_MOST) this._split(ctx, c, t);
    else if (st === S_TAKE) this._takeaway(ctx, c, t);
    else this._balance(ctx, c, done);
    this._chips(ctx, c, t, done);
  }

  /** The labelled packets, where each one is right now. */
  _packets(ctx, c) {
    const r = this._run;
    for (let i = 0; i < N_C; i++) {
      const p = r.carbonPos(i);
      if (p && !p.out && p.fading == null) drawPacket(ctx, c, p.x, p.y, c.s6, 7, !p.onWheel);
    }
    for (let i = 0; i < N_H; i++) {
      const p = r.hydrogenPos(i);
      if (p && !p.inJar && p.fading == null) drawPacket(ctx, c, p.x, p.y, c.s1, 6, true);
    }
    if (this._o2T >= 0 && this._o2T < O2_S * 0.78) {
      const p = o2Pos(this._o2T / (O2_S * 0.78));
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.fillStyle = c.s3;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
      ctx.strokeStyle = c.s3;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  /** Each beat names one part and lights it, instead of labelling everything. */
  _partFocus(ctx, c, t) {
    // Once the label has landed, the reveal chips take over the names of the
    // parts they answer for, rather than sitting on top of them.
    const landed = this.stage === S_LABEL && this._o2T > O2_S * 0.72;
    drawPartNames(ctx, c, landed ? ['water', 'oxygen', 'breathed out'] : []);
  }

  /** Beat 0: what the ten kilograms are made of, and where each part goes. */
  _whatItIs(ctx, c) {
    const p = popAt(this.age, 0.5);
    if (!p) return;
    // Row 1: the three parts of the fat. Row 2: the formula, then the two
    // routes the atoms take, chained by measured width.
    let x = PANEL.x;
    for (const part of [
      [`carbon ${kg(C_KG)}`, c.s6],
      [`hydrogen ${kg(H_KG)}`, c.s1],
      [`oxygen ${kg(O_KG)}`, c.s5],
    ]) {
      const b = pill(ctx, c, part[0], x, ROW1, { bg: part[1], size: 15, align: 'left', ...p });
      x += b.w + 14;
    }
    const q = popAt(this.age, 1.2);
    const s = popAt(this.age, 1.8);
    if (q) pill(ctx, c, 'carbons: out as gas', 250, ROW2, { bg: c.glass, size: 15, ...q });
    if (s) pill(ctx, c, 'hydrogens: out as water', 476, ROW2, { bg: c.water, size: 15, ...s });
  }

  /** The formula, shown on beat 0 only, under the parts it describes. */
  _formula(ctx, c) {
    const s = popAt(this.age, 1.8);
    if (s) pill(ctx, c, `ten kilos of ${FAT_FORMULA}`, PANEL.x + PANEL.w / 2, 500, { bg: c.s2, size: 15, ...s });
  }

  /** Beat 2: the split of the outgoing mass, gas against water, and the survey. */
  _split(ctx, c, t) {
    const k = this._barT < 0 ? 1 : Math.min(1, this._barT / BAR_S);
    const r = this._run;
    const frac = r.co2 > 0 ? CO2_KG * r.co2 / (CO2_KG * r.co2 + H2O_KG * r.water) : CO2_KG / OUT_KG;
    const gasW = BAR.w * frac * k;
    const watW = BAR.w * (1 - frac) * k;
    if (watW > 1) {
      rr(ctx, BAR.x + gasW, BAR.y, watW, BAR.h, BAR.h / 2);
      ctx.fillStyle = c.water;
      ctx.fill();
    }
    if (gasW > 1) {
      rr(ctx, BAR.x, BAR.y, gasW, BAR.h, BAR.h / 2);
      ctx.fillStyle = c.glass;
      ctx.fill();
    }
    // the two names, below the bar they measure
    const p = popAt(this.age, 0.4);
    if (p) pill(ctx, c, `${kg(CO2_KG)} through the lungs`, 190, BAR.y + BAR.h + 16, { bg: c.glass, size: 15, ...p });
    if (p) pill(ctx, c, `${kg(H2O_KG)} as water`, 490, BAR.y + BAR.h + 16, { bg: c.water, size: 15, ...p });
    // the answers the slide names, the commonest first, chained by measured
    // width so nothing can overlap. Two of the five are right, and they are the
    // two the bar above is measuring.
    let cx = PANEL.x;
    ANSWERS.forEach(([a, right], i) => {
      const q = popAt(this.age, 1.0 + i * 0.18);
      const col = right ? (a === 'water' ? c.water : c.glass) : c.bad;
      const b = pill(ctx, c, a, cx, ROW_ANSWERS, { bg: col, size: 14, align: 'left', ...(q || {}) });
      if (q) mark(ctx, c, b.x0 + b.w + 13, ROW_ANSWERS, 7, right);
      cx += b.w + (q ? 32 : 10);
    });
  }

  /** Beat 3: the bold line, as three short chips on the bench. */
  _takeaway(ctx, c, t) {
    const p = popAt(this.age, 0.4);
    const q = popAt(this.age, 1.0);
    const s = popAt(this.age, 1.6);
    if (p) pill(ctx, c, 'the atoms: out as gas', 180, ROW1, { bg: c.glass, size: 15, ...p });
    if (q) pill(ctx, c, 'the energy: fell', 500, ROW1, { bg: c.s2, size: 15, ...q });
    if (s) pill(ctx, c, 'mass is conserved', 340, ROW2, { bg: c.good, size: 15, ...s });
    drawKabir(ctx, c, 56, ROW2 + 10, 0.5, 'proud', t);
  }

  /** The two-pan ledger balance, coming level as the replay runs. */
  _balance(ctx, c, done) {
    const r = this._run;
    const started = r.co2 > 0 || r.water > 0;
    const inKg = (started ? FAT_KG : 0) + O2_KG * r.co2;
    const outKg = CO2_KG * r.co2 + H2O_KG * r.water;
    const k = this._closeT < 0 ? 0 : Math.min(1, this._closeT / CLOSE_S);
    const g = drawLedgerScale(ctx, c, {
      inRows: [{ v: started ? FAT_KG : 0, col: c.s2 }, { v: O2_KG * r.co2, col: c.s1 }],
      outRows: [{ v: CO2_KG * r.co2 * k, col: c.glass }, { v: H2O_KG * r.water * k, col: c.water }],
      diff: inKg - outKg * k,
    });
    const gy = g.footY + 24;
    if (k < 1) {
      pill(ctx, c, started ? 'the ledger is opening' : 'replay the month', SCALE.cx, gy, { bg: c.labelMuted, size: 14 });
      return;
    }
    // popAt counts from 0, and a beat entered already closed has no run time
    // behind it, so the chips pop off the beat's own age instead.
    const p = popAt(Math.max(this._closeT - CLOSE_S * 0.7, this.age), 0);
    if (!p) return;
    mark(ctx, c, 30, gy, 11, true);
    pill(ctx, c, `in ${kg(IN_KG)}`, 116, gy, { bg: c.labelMuted, size: 15, ...p });
    pill(ctx, c, `out ${kg(OUT_KG)}`, 236, gy, { bg: c.labelMuted, size: 15, ...p });
    pill(ctx, c, 'closes', 344, gy, { bg: c.good, size: 15, ...p });
  }

  /** The state chip, the hints, and the labels of the things just named. */
  _chips(ctx, c, t, done) {
    const st = this.stage;
    const r = this._run;
    if (st === S_WHAT) {
      if (r.co2 <= 0) {
        pill(ctx, c, 'where do its atoms go?', 400, 40, { bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      const day = Math.max(1, Math.min(30, Math.round((r.co2 * 0.6 + r.water * 0.4) * 30)));
      pill(ctx, c, `day ${day} of 30`, 400, 40, { bg: c.s5, size: 15 });
      return;
    }
    if (st === S_LEDGER) {
      pill(ctx, c, done ? 'nothing left over' : 'read the two sides', 400, 40, { bg: done ? c.good : c.accent, size: 15 });
      return;
    }
    if (st === S_MOST) {
      pill(ctx, c, 'where does fat go?', 400, 40, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (st === S_TAKE) {
      const p = popAt(this.age, 2.2);
      if (p) pill(ctx, c, 'energy is not stuff', 400, 40, { bg: c.s2, size: 15, ...p });
      else pill(ctx, c, 'energy is not stuff', 400, 40, { bg: c.s2, size: 15 });
      return;
    }
    // S_LABEL
    if (this._o2T < 0) {
      pill(ctx, c, 'label the oxygen in', 400, 40, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const u = this._o2T / O2_S;
    if (u < 0.3) {
      const p = popAt(this._o2T, 0);
      if (p) pill(ctx, c, 'where does it come out?', 400, 40, { bg: c.warning, size: 15, ...p });
      return;
    }
    if (u < 0.72) {
      pill(ctx, c, 'the label rides down the chain', 400, 40, { bg: c.s3, size: 15 });
      return;
    }
    const p = popAt(this._o2T, O2_S * 0.72);
    if (!p) return;
    pill(ctx, c, 'the label lands in the water', 400, 40, { bg: c.good, size: 15, ...p });
    const a = pill(ctx, c, 'into the water', 568, 246, { bg: c.water, size: 14, ...p });
    leader(ctx, a.x0 + a.w / 2, a.y0 + a.h + 2, JAR_CX, 280, c.labelMuted, 0.8);
    // "not in the gas" means not in the carbon dioxide breathed out, so its
    // leader ends in the lungs, not on the oxygen the label came from.
    const b = pill(ctx, c, 'not in the gas', 540, 180, { bg: c.bad, size: 14, ...p });
    leader(ctx, b.x0 + b.w / 2, b.y0 - 2, LUNGS.x, LUNGS.y - 40, c.labelMuted, 0.8);
  }
}
