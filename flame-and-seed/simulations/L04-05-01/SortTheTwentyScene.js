/**
 * SortTheTwentyScene - blk-l04-05-01-s02 (observe). Twenty amino acid beads,
 * every side chain hidden under a flap. Test each bead in a water bath, against
 * a charged plate and in an oil drop, then sort all twenty into the fewest bins
 * the tests ask for. The flaps come up last.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens    - twenty real amino acids, side chains hidden; charges marked + and -.
 *   1 Twenty  - one tray of twenty identical beads, each flap shut; the core on the right.
 *   2 Tests   - pick a bead, run it through the water bath, the charged plate, the oil drop.
 *   3 Sort    - four bins named by the evidence; send each bead to one; then lift the flaps.
 *
 * Canvas: beads bob, float in the bath, drift to a plate, and fly into a bin;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, rr, drawCard, drawWall, drawShelf, mix, darken, alpha,
  AMINO, CLASSES, TESTS, BINS, TRAY, TRAY_SORT, trayPosOf, classInfo, clsOf, outcome, drawBead, drawBin,
  drawSideChain, BeadBench,
} from './AminoKit.js';

const S_LENS = 0, S_TWENTY = 1, S_TEST = 2, S_SORT = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TWENTY, dwellMs: null }],
  [{ idx: S_TEST, dwellMs: null }],
  [{ idx: S_SORT, dwellMs: null }],
];

// Panels. The testing beats use the tall cards; the sorting beat shortens them
// so the four bins get the lower half of the bench.
const TRAYC = { x: 22, y: 76, w: 300, h: 300 };
const TRAYC_SORT = { x: 22, y: 76, w: 300, h: 250 };
const RIGHTC = { x: 332, y: 76, w: 326, h: 300 };
const RIGHTC_SORT = { x: 332, y: 76, w: 326, h: 250 };
const SHELF_Y = 456;                                    // the plank the bins stand on
const BIN_LIP = { oily: 'squeezed out', polar: 'neither plate', plus: 'sticks to -', minus: 'sticks to +' };
const SHORT_SUB = { oily: 'oil only', polar: 'in water', plus: 'amine', minus: 'carboxyl' };
const ROWS = [162, 242, 322];
const RIG_X = 348, RIG_W = 96, RESULT_X = 556;

function outBackLocal(t) {
  const u = Math.max(0, Math.min(1, t));
  const s = 1.70158, xv = u - 1;
  return 1 + (s + 1) * xv * xv * xv + s * xv * xv;
}

function wrongHint(code) {
  const cl = clsOf(code);
  if (cl === 'oily') return 'it leaves the water';
  if (cl === 'polar') return 'it stays in the water';
  return cl === 'plus' ? 'the - plate holds it' : 'the + plate holds it';
}

export class SortTheTwentyScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Twenty identical-looking beads, each an amino acid with its side chain hidden under a flap. Test any bead ' +
    'three ways: in a water bath an oily side chain is squeezed out while polar and charged ones sink; against a ' +
    'charged plate a plus side chain sticks to the minus plate and a minus side chain sticks to the plus plate; ' +
    'in an oil drop only the oily ones go in. The twenty sort into four bins: eight oily, seven polar, three ' +
    'plus and two minus. Lifting the flaps shows the side chain behind each one.';

  static CONTROLS = [
    {
      type: 'select', id: 'bead', label: 'Bead:',
      options: AMINO.map((a, i) => ({ value: String(i), label: String(i + 1) })),
    },
    { type: 'button', id: 'water', label: 'Water bath' },
    { type: 'button', id: 'plate', label: 'Charged plate' },
    { type: 'button', id: 'oil', label: 'Oil drop' },
    { type: 'button', id: 'next', label: 'Next bead' },
    { type: 'button', id: 'reveal', label: 'Lift the flaps' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new BeadBench();
    this._panel = 0;          // 0 shows the core diagram, 1 the three tests
    this._tested = 0;
    this._rigK = 0;
    this._rigFor = '';
    this._fly = null;
    this._solvedAt = -1;
    this._wrongAt = -1;
    this._wrongText = '';
    this._shown = 0;
  }

  async setup() {
    await super.setup();
    this._bench.reset();
    this._panel = 0;
    this._tested = 0;
    this._rigK = 0;
    this._rigFor = '';
    this._fly = null;
    this._solvedAt = -1;
    this._wrongAt = -1;
    this._shown = 0;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 13, y - 13, 26, 26, 8);
          g.fillStyle = mix(c.raised, c.label, 0.18);
          g.fill();
          rr(g, x - 9, y + 8, 18, 11, 4);
          g.fillStyle = mix(c.raised, c.stroke, 0.5);
          g.fill();
        },
        text: 'twenty real amino acids',
        sub: 'side chains hidden under flaps',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y - 5, 9, 0, Math.PI * 2);
          g.fillStyle = c.s6;
          g.fill();
          g.fillStyle = c.bgDeep;
          g.fillRect(x - 5, y - 6.5, 10, 3);
          g.fillRect(x - 1.5, y - 10, 3, 10);
        },
        text: 'the tests are drawn',
        sub: 'a bath, two plates, an oil drop',
      },
      {
        icon: (g, x, y) => {
          g.fillStyle = c.s1;
          g.fillRect(x - 11, y - 2, 22, 4);
          g.fillStyle = c.s6;
          g.fillRect(x - 2, y - 11, 4, 22);
        },
        text: 'charges marked + and -',
        sub: 'real ones carry no marks',
      },
    ];
  }

  /** A beat change only chooses which panel the right card shows; the bench is kept. */
  enter(stage) {
    // The panel is a function of the beat alone: the core diagram only on the
    // Lens and the twenty-bead beats, the three tests from the testing beat on.
    // Deciding it from the stage (rather than letting it stand from an earlier
    // beat) means a lesson resumed straight onto the sorting beat shows the same
    // card as one that walked there.
    this._panel = stage >= S_TEST ? 1 : 0;
  }

  // -- controls ------------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'reveal') return st !== S_SORT;
    // The test buttons appear as soon as the tests are on screen, which is the
    // moment a bead is picked - before that the right card still shows the core.
    if (id === 'water' || id === 'plate' || id === 'oil') return this._panel === 0 || st === S_SORT;
    if (id === 'next') {
      if (st === S_SORT) return this._bench.solved ? false : this._bench.nextSort() < 0;
      return this._bench.nextTest < 0;
    }
    return false;
  }

  isControlDisabled(id) {
    if (id === 'reveal') return !this._bench.solved;
    return this._fly != null;
  }

  getControlValue(id) {
    if (id === 'bead') return String(this._bench.sel);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'bead') this._pick(Number(value));
    else if (id === 'next') this._next();
    else if (id === 'reveal' || id === 'water' || id === 'plate' || id === 'oil') {
      if (id === 'reveal') this._advanceReveal();
      else this._test(id);
    }
    this.requestUiUpdate?.();
  }

  _pick(i) {
    if (!(i >= 0 && i < AMINO.length)) return;
    this._bench.sel = i;
    this._rigK = 0;
    this._rigFor = '';
    this._panel = 1;
  }

  _next() {
    const b = this._bench;
    if (this._bench.solved) { this._advanceReveal(); return; }
    if (this.stage === S_SORT && b.nextSort() >= 0) this._pick(b.nextSort());
    else if (b.nextTest >= 0) this._pick(b.nextTest);
  }

  _advanceReveal() {
    this._shown = (this._shown + 1) % AMINO.length;
  }

  _test(testId) {
    const b = this._bench;
    if (this._fly) return;
    const got = b.applyTest(b.sel, testId);
    if (!got) return;
    this._rigFor = testId;
    this._rigK = 0;
    this._tested = b.testedCount();
    this.requestUiUpdate?.();
  }

  // -- pointer -------------------------------------------------------------------

  pointerUp(p) {
    const st = this.stage;
    if (st === S_LENS) return;
    if (this._bench.solved) {
      if (p.x > TRAYC.x && p.x < TRAYC.x + TRAYC.w && p.y > TRAYC.y && p.y < TRAYC.y + TRAYC.h) this._advanceReveal();
      return;
    }
    if (st === S_TEST && this._panel === 1) {
      const row = ROWS.findIndex((y) => Math.abs(p.y - y) < 30);
      if (row >= 0 && p.x > RIG_X - 14 && p.x < RIG_X + RIG_W + 14) {
        this._test(TESTS[row].id);
        this.requestUiUpdate?.();
        return;
      }
    }
    if (st === S_SORT) {
      const bn = BINS.find((z) => p.x > z.x - 8 && p.x < z.x + z.w + 8 && p.y > z.y - 16 && p.y < z.y + z.h + 8);
      if (bn) { this._place(bn.id); return; }
    }
    for (let i = 0; i < AMINO.length; i++) {
      const q = trayPosOf(this._trayCfg(), i);
      if (Math.hypot(p.x - q.x, p.y - q.y) < 22) {
        this._pick(i);
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  _place(binId) {
    const b = this._bench;
    if (this._fly) return;
    const i = b.sel;
    const r = b.place(i, binId);
    if (r === 'full') return;
    if (r === 'wrong') {
      this._wrongAt = 0;
      this._wrongText = wrongHint(AMINO[i].code);
      this.requestUiUpdate?.();
      return;
    }
    const from = trayPosOf(this._trayCfg(), i);
    const bin = BINS.find((x) => x.id === binId);
    this._fly = { code: AMINO[i].code, x0: from.x, y0: from.y, x1: bin.x + bin.w / 2, y1: bin.y + 44, t: 0 };
    const nx = b.nextSort();
    if (nx >= 0) this._bench.sel = nx;
    if (b.solved && this._solvedAt < 0) {
      this._solvedAt = 0;
      this.celebrate(W / 2, 320, 40);
    }
    this.requestUiUpdate?.();
  }

  // -- model ---------------------------------------------------------------------

  update(d) {
    this._bench.step(d);
    this._rigK = Math.min(1, this._rigK + d * 1.6);
    if (this._fly) {
      this._fly.t = Math.min(1, this._fly.t + d * 1.5);
      if (this._fly.t >= 1) this._fly = null;
    }
    if (this._solvedAt >= 0) this._solvedAt += d;
    if (this._wrongAt >= 0) this._wrongAt += d;
  }

  busy() {
    return this._fly != null || this._bench.busy() || (this._solvedAt >= 0 && this._solvedAt < 2.4);
  }

  // -- paint ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, SHELF_Y);
    // On the Lens beat the card owns the middle of the frame, so the scene behind
    // it is just the wall and one low row of beads - the card is dimming it anyway.
    if (this.stage === S_LENS) {
      for (let i = 0; i < AMINO.length; i++) {
        drawBead(ctx, c, 40 + i * 32, 462, 12, { t, ph: i * 0.8, flap: 0, bob: false, face: 'happy' });
      }
      return;
    }
    this._drawTray(ctx, c, t);
    this._drawRight(ctx, c, t);
    if (this.stage === S_SORT) this._drawBins(ctx, c, t);
    this._drawFlight(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  _trayCfg() { return this.stage === S_SORT ? TRAY_SORT : TRAY; }

  _drawTray(ctx, c, t) {
    const b = this._bench;
    const solved = this.stage === S_SORT && b.solved;
    const box = this.stage === S_SORT ? TRAYC_SORT : TRAYC;
    const cfg = this._trayCfg();
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    pill(ctx, c, solved ? 'flaps up' : 'twenty beads', box.x + 18, box.y + 24, {
      bg: c.accent, size: 15, align: 'left',
    });
    if (solved) { this._drawReveal(ctx, c, t, box); return; }
    for (let i = 0; i < AMINO.length; i++) {
      const q = trayPosOf(cfg, i);
      const a = AMINO[i];
      if (b.placed.has(a.code)) {
        ctx.save();
        ctx.strokeStyle = c.good;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(q.x - 9, q.y);
        ctx.lineTo(q.x - 1, q.y + 9);
        ctx.lineTo(q.x + 10, q.y - 10);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      const sel = i === b.sel && this._panel === 1;
      if (sel) {
        ctx.beginPath();
        ctx.arc(q.x, q.y, cfg.r + 8, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgDeep, c.accent, 0.24);
        ctx.fill();
      }
      drawBead(ctx, c, q.x, q.y, cfg.r, {
        t, ph: i * 0.8, lift: sel ? 1 : 0, flap: 0, marks: b.testOf(i), face: 'happy',
      });
    }
  }

  _drawReveal(ctx, c, t, box) {
    const a = AMINO[this._shown];
    const info = classInfo(a.cls);
    const x = box.x + box.w / 2, y = box.y + 92, r = 30;
    const open = Math.min(1, Math.max(0, (this._solvedAt - 0.4) / 0.5));
    drawBead(ctx, c, x, y, r, { t, ph: 1, core: false, flap: open, bob: false, col: c[info.col] });
    // the side chain standing where the flap used to be, growing in
    const g = open < 1 ? outBackLocal(open) : 1;
    if (g > 0.02) drawSideChain(ctx, c, x, y + r + 6 + 26 * g, 27 * g, a.code, { letters: g > 0.5, t });
    pill(ctx, c, `${a.code}: ${a.name}`, x, box.y + box.h - 50, { bg: c[info.col], size: 15 });
    pill(ctx, c, `${info.label} side chain`, x, box.y + box.h - 22, { bg: c.raised, size: 15, ink: c.label });
  }

  _drawRight(ctx, c, t) {
    const b = this._bench;
    const box = this.stage === S_SORT ? RIGHTC_SORT : RIGHTC;
    drawCard(ctx, c, box.x, box.y, box.w, box.h);
    if (this.stage === S_SORT && b.solved) { this._drawClasses(ctx, c, t, box); return; }
    if (this.stage === S_SORT) { this._drawEvidence(ctx, c, t, box); return; }
    if (this._panel === 0) { this._drawCore(ctx, c, t, box); return; }
    this._drawTests(ctx, c, t, box);
  }

  _drawCore(ctx, c, t, box) {
    const x = box.x + box.w / 2 + 14, y = box.y + 150, r = 40;
    pill(ctx, c, 'the same core on all twenty', box.x + box.w / 2, box.y + 24, { bg: c.accent, size: 15 });
    drawBead(ctx, c, x, y, r, { t, ph: 2, core: true, flap: 0, code: 'V', bob: false });
    pill(ctx, c, 'sour end', x - r - 56, y, { bg: c.warning, size: 14 });
    pill(ctx, c, 'base end', x + r + 56, y, { bg: c.s7, size: 14 });
    const q = popAt(this.age, 0.8);
    if (q) pill(ctx, c, 'the fourth group hides under the flap', box.x + box.w / 2, box.y + box.h - 24, {
      bg: c.labelMuted, size: 14, ...q,
    });
  }

  _drawTests(ctx, c, t, box) {
    const b = this._bench;
    const a = AMINO[b.sel];
    pill(ctx, c, 'the three tests', box.x + box.w / 2, box.y + 24, { bg: c.accent, size: 15 });
    TESTS.forEach((test, k) => {
      const y = ROWS[k];
      const done = !!b.testOf(b.sel)[k];
      pill(ctx, c, test.short, RIG_X + RIG_W / 2, y - 26, { bg: c.raised, size: 14, ink: c.labelMuted });
      this._drawRig(ctx, c, test.id, RIG_X, y - 14, a, t, done);
      const res = outcome(a.code, test.id);
      pill(ctx, c, res.text, RESULT_X, y, {
        bg: done ? c[res.col] : c.raised, size: 15, ink: done ? c.bgDeep : c.labelMuted,
      });
    });
  }

  _drawRig(ctx, c, id, x, y, a, t, done) {
    const cl = a.cls;
    const k = this._rigFor === id ? this._rigK : 1;
    const cx = x + RIG_W / 2;
    if (id === 'water') {
      drawRigWaterLocal(ctx, c, x, y, RIG_W, 46);
      drawBead(ctx, c, cx, y + 38 - (cl === 'oily' ? 24 * k : 0), 10, {
        t, ph: 3, flap: 0, bob: false, dim: !done,
      });
    } else if (id === 'plate') {
      drawRigPlateLocal(ctx, c, x, y, RIG_W, 40);
      const to = cl === 'plus' ? 76 : cl === 'minus' ? 20 : 48;
      drawBead(ctx, c, x + 8 + (to - 8) * k, y + 20, 10, { t, ph: 4, flap: 0, bob: false, dim: !done });
    } else {
      drawRigWaterLocal(ctx, c, x, y + 20, RIG_W, 26);
      drawRigOilLocal(ctx, c, cx, y + 22, 14);
      drawBead(ctx, c, cx, y + (cl === 'oily' ? 22 : 42), 10, {
        t, ph: 5, flap: 0, bob: false, dim: !done,
      });
    }
  }

  _drawEvidence(ctx, c, t, box) {
    const b = this._bench;
    const a = AMINO[b.sel];
    pill(ctx, c, 'where does it go?', box.x + box.w / 2, box.y + 24, { bg: c.accent, size: 15 });
    TESTS.forEach((test, k) => {
      const mark = b.testOf(b.sel)[k];
      const res = outcome(a.code, test.id);
      pill(ctx, c, mark ? res.text : 'not tested', box.x + box.w / 2, box.y + 78 + k * 48, {
        bg: mark ? c[res.col] : c.raised, size: 15, ink: mark ? c.bgDeep : c.labelMuted,
      });
    });
    pill(ctx, c, `bead ${b.sel + 1} is in hand`, box.x + box.w / 2, box.y + box.h - 26, {
      bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4),
    });
  }

  _drawClasses(ctx, c, t, box) {
    const b = this._bench;
    pill(ctx, c, 'four bins hold all twenty', box.x + box.w / 2, box.y + 24, { bg: c.good, size: 15 });
    CLASSES.forEach((k, i) => {
      const cy = box.y + 58 + i * 46;
      drawCard(ctx, c, box.x + 14, cy, box.w - 28, 42, 0.98);
      const info = classInfo(k.id);
      const items = b.inBin(k.id);
      drawBead(ctx, c, box.x + 42, cy + 21, 15, { t, ph: i, flap: 1, col: c[info.col], face: 'happy' });
      pill(ctx, c, `${info.label}: ${items.length}`, box.x + 148, cy + 21, { bg: c[info.col], size: 15 });
      pill(ctx, c, SHORT_SUB[k.id], box.x + 264, cy + 21, { bg: c.raised, size: 14, ink: c.labelMuted });
    });
  }

  _drawBins(ctx, c, t) {
    const b = this._bench;
    const solved = b.solved;
    for (const bn of BINS) {
      const hot = b.wrongBin === bn.id && b.wrongT > 0;
      const shake = hot ? Math.sin(b.wrongT * 42) * 4 : 0;
      const x = bn.x + shake;
      drawBin(ctx, c, x, bn.y, bn.w, bn.h, { col: bn.col, hot });
      const items = b.inBin(bn.id);
      items.slice(0, 6).forEach((a, i) => {
        drawBead(ctx, c, x + 28 + (i % 3) * 46, bn.y + 42 + Math.floor(i / 3) * 32, 13, {
          t, ph: i * 0.7, flap: solved ? 1 : 0, col: solved ? c[bn.col] : null, face: 'happy',
        });
      });
      if (!items.length && !solved) {
        pill(ctx, c, 'empty', x + bn.w / 2, bn.y + bn.h / 2, { bg: c.raised, size: 14, ink: c.labelMuted });
      }
      pill(ctx, c, solved ? `${bn.label}: ${items.length}` : BIN_LIP[bn.id], x + bn.w / 2, bn.y - 16, {
        bg: solved ? c[bn.col] : c.bgSurface, size: 15, ink: solved ? c.bgDeep : c.label,
      });
      if (hot) {
        ctx.save();
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x + bn.w - 30, bn.y + 18);
        ctx.lineTo(x + bn.w - 14, bn.y + 34);
        ctx.moveTo(x + bn.w - 14, bn.y + 18);
        ctx.lineTo(x + bn.w - 30, bn.y + 34);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawFlight(ctx, c, t) {
    const f = this._fly;
    if (!f) return;
    const u = f.t * f.t * (3 - 2 * f.t);
    const x = f.x0 + (f.x1 - f.x0) * u;
    const y = f.y0 + (f.y1 - f.y0) * u - Math.sin(f.t * Math.PI) * 70;
    drawBead(ctx, c, x, y, TRAY.r * (1 - f.t * 0.3), {
      t, ph: 6, flap: 0, alpha: 1 - f.t * f.t, face: 'wow',
    });
  }

  _drawFoot(ctx, c, t) {
    if (this.stage === S_LENS) return;
    if (this.stage === S_SORT) {
      const b = this._bench;
      const n = b.placedCount();
      pill(ctx, c, `sorted ${n} of 20`, 96, 490, { bg: n === 20 ? c.good : c.labelMuted, size: 15 });
      if (b.wrongT > 0) {
        const p = popAt(this._wrongAt, 0);
        pill(ctx, c, this._wrongText, 372, 490, { bg: c.warning, size: 15, ...(p || {}) });
      } else if (b.solved) {
        pill(ctx, c, 'tap the tray for the next side chain', 372, 490, {
          bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4),
        });
      } else {
        pill(ctx, c, 'tap a bin for the bead in hand', 372, 490, {
          bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4),
        });
      }
      return;
    }
    if (this._panel === 0) {
      pill(ctx, c, 'twenty beads, one core each', 196, 490, { bg: c.accent, size: 15 });
      pill(ctx, c, 'tap any bead to start testing it', 496, 490, {
        bg: c.labelMuted, size: 15, scale: 1 + 0.04 * Math.sin(t * 4),
      });
      return;
    }
    const untested = AMINO.length - this._tested;
    pill(ctx, c, `tested ${this._tested} of 20`, 96, 490, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, untested > 0 ? 'tap a rig, then three tests' : 'every bead is tested', 372, 490, {
      bg: untested > 0 ? c.accent : c.good, size: 15, scale: untested > 0 ? 1 + 0.04 * Math.sin(t * 4) : 1,
    });
  }
}

// Local rigs: the small bench versions, sized to the row they sit in. Each is a
// real vessel - a glass bath, two plates on a stand, a drop on a puddle - with
// a cushion shade and a rim, not a flat swatch.
function drawRigWaterLocal(ctx, c, x, y, w, h) {
  rr(ctx, x, y + 4, w, h, 12);
  ctx.fillStyle = darken(c.glass, 0.45);
  ctx.fill();
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.16);
  ctx.fill();
  ctx.strokeStyle = mix(c.glass, c.bgDeep, 0.25);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the water, inset, with a lit top edge
  rr(ctx, x + 7, y + 8, w - 14, h - 15, 7);
  ctx.fillStyle = c.water;
  ctx.fill();
  rr(ctx, x + 12, y + 12, w - 24, 5, 3);
  ctx.fillStyle = mix(c.water, c.label, 0.55);
  ctx.fill();
}

function drawRigPlateLocal(ctx, c, x, y, w, h) {
  // the bench line the two plates stand on
  rr(ctx, x + 4, y + h - 4, w - 8, 6, 3);
  ctx.fillStyle = darken(c.wood, 0.35);
  ctx.fill();
  const gap = w * 0.4;
  const px = x + (w - gap) / 2 - 5;
  for (const [i, col] of [[0, c.s6], [1, c.s1]]) {
    const gx = px + i * (gap + 10);
    rr(ctx, gx, y + 3, 11, h, 5);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    rr(ctx, gx, y, 11, h, 5);
    ctx.fillStyle = col;
    ctx.fill();
    // the sign on the plate, drawn as a shape, not text
    ctx.fillStyle = c.bgDeep;
    ctx.fillRect(gx + 2, y - 16, 7, 3);
    if (i === 0) ctx.fillRect(gx + 4, y - 18, 3, 7);
    // the lead
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx + 5.5, y);
    ctx.lineTo(gx + 5.5, y - 10);
    ctx.stroke();
  }
}

function drawRigOilLocal(ctx, c, x, y, r) {
  // the puddle it floats on, then the drop itself
  ctx.beginPath();
  ctx.ellipse(x, y + 14, r * 1.7, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s2, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.18, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s2, c.label, 0.6);
  ctx.fill();
}
