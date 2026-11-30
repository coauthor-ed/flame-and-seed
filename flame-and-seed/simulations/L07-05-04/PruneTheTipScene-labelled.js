/**
 * PruneTheTipScene-labelled - blk-l07-05-04-s03 (explain). The same idea in two
 * places, one paragraph at a time. The plant's tip makes a hormone that holds
 * the side buds asleep; pinch it and they wake. An animal keeps the same kind of
 * reserve scattered through its tissues, and a wound wakes one cell that divides
 * to fill the gap. Same idea, two arrangements: at the tips, or scattered. And a
 * stem cutting, which is only possible because the plant keeps its reserve in the
 * tips it kept.
 *
 * Beats (splitSteps counts 4):
 *   0 Signal - the tip, the hormone running down the stem, the buds held. Run
 *               the week, then pinch the tip and run it again: the buds wake.
 *   1 Wound  - the animal: a patch of skin with stem cells in it. Make a wound,
 *               then run the mending: the nearest cell divides and fills the gap.
 *   2 Two    - both reserves ringed: at the tips, and scattered. Plant the
 *               cutting: it roots and stands up as a plant of its own.
 *   3 Both   - the two takeaways, with the cutting still standing.
 *
 * Canvas: the signal runs, buds open, cells divide, roots grow. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, font } from '../shared/StoryKit.js';
import {
  Plant, Skin, Cutting, CUT_S, drawRoom, drawPot, drawPlant, drawBeads, drawCutting,
  drawCardAt, drawGauge, drawReserve, setSkinOrigin, drawSkin, RUN_DAYS, DAY_S,
  SLEEP_NM, TIP_NM, cm, pct, hornCol, stemCellCol, tipCol,
} from './PruneKit.js';

const S_SIGNAL = 0, S_WOUND = 1, S_TWO = 2, S_BOTH = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_SIGNAL, dwellMs: null }],
  [{ idx: S_WOUND, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
];

/** One full-width panel on the first beat, then two side by side. */
const FULL = { x: 16, y: 62, w: 648, h: 392 };
const LEFT = { x: 16, y: 62, w: 320, h: 392 };
const RIGHT = { x: 344, y: 62, w: 320, h: 392 };
const SOIL = 380;
const POT_W = { signal: { x: 340, k: 8, w: 92 }, split: { x: 132, k: 5.4, w: 68 } };
const CUT_POT = { x: 272, y: 450 };
const GRID = { x: 397, y: 132 };

export class PruneTheTipSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'First the plant alone: its tip makes a hormone that runs down the stem and holds the side buds asleep. Run a week ' +
    'and the tip reaches about 26 centimetres; pinch the tip, run the week again, and the buds wake and the plant ' +
    'branches. Then the animal beside it: a patch of skin with a few stem cells scattered through it. Make a wound and ' +
    'run the mending; the nearest stem cell divides and its daughters slide into the gap, closing it on about the third ' +
    'day. Both reserves are then ringed: the plant keeps its reserve at its tips, which is why a stem cutting can root ' +
    'and grow into a whole plant; an animal keeps its reserve scattered, so it mends a wound but not a limb.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run the week' },
    { type: 'button', id: 'pinch', label: 'Pinch the tip' },
    { type: 'button', id: 'cut', label: 'Make a wound' },
    { type: 'button', id: 'plant', label: 'Plant the cutting' },
  ];

  constructor(container, config) {
    super(container, config);
    this._p = new Plant();
    this._sk = new Skin();
    this._cut = new Cutting();
    this._wokeAge = -1;
    this._doneAge = -1;
    this._rootAge = -1;
    this._shownAge = 0;
    this._shown = {};
  }

  enter(stage) {
    this._wokeAge = -1;
    this._doneAge = -1;
    this._rootAge = -1;
    this._shownAge = 0;
    const wide = stage === S_SIGNAL;
    const box = wide ? POT_W.signal : POT_W.split;
    this._p.reset({ x: box.x, k: box.k, soilY: SOIL });
    if (!wide) {
      this._week();
      this._wokeAge = 0;   // those buds woke before this beat began
    }
    this._sk.reset();
    if (stage === S_BOTH) this._mended();
    this._cut.reset();
    this._shown = this._read();
    this.requestUiUpdate?.();
  }

  /** A skin that has already mended, for the beat that names the result. */
  _mended() {
    this._sk.cut();
    this._sk.running = true;
    let g = 0;
    while (this._sk.running && g < 2000) {
      this._sk.step(0.02);
      g += 1;
    }
  }

  /** The plant as a prune leaves it: tip pinched, one week run. */
  _week() {
    this._p.pinch();
    this._p.run();
    let g = 0;
    while (this._p.running && g < 4000) {
      this._p.step(0.02);
      g += 1;
    }
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'run' || id === 'pinch') return st !== S_SIGNAL;
    if (id === 'cut') return st > S_TWO;
    if (id === 'plant') return st < S_TWO;
    return true;
  }

  isControlDisabled(id) {
    if (id === 'run') return this._p.running;
    if (id === 'pinch') return this._p.running || !this._p.leader();
    if (id === 'cut') return this._sk.cutCol >= 0 && (this._sk.running || this._sk.closedDay >= 0);
    if (id === 'plant') return this._cut.t >= 0;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') this._p.run();
    else if (id === 'pinch') this._p.pinch();
    else if (id === 'cut') this._skinCut();
    else if (id === 'plant') this._cut.start();
    this.requestUiUpdate?.();
  }

  /** One press makes the wound, the next runs the mending. */
  _skinCut() {
    if (this._sk.cutCol < 0) this._sk.cut();
    else if (!this._sk.running) { this._sk.running = true; this._sk.busy = true; }
  }

  // -- Model ------------------------------------------------------------------

  busy() { return this._p.running || this._sk.running || this._cut.busy; }

  update(d) {
    const wasPlant = this._p.running;
    const wasSkin = this._sk.running;
    this._p.step(d / DAY_S);
    this._sk.step(d / DAY_S);
    this._cut.step(d);
    if (this._wokeAge >= 0) this._wokeAge += d;
    if (this._doneAge >= 0) this._doneAge += d;
    if (this._rootAge >= 0) this._rootAge += d;
    if (this._p.firstAwake >= 0 && this._wokeAge < 0) {
      this._wokeAge = 0;
      this.celebrate(this._p.shoots[0].bx, SOIL - 150, 22);
    }
    if (wasPlant && !this._p.running) {
      this._doneAge = 0;
      this.celebrate(this._p.shoots[0].bx, SOIL - 150, 22);
    } else if (wasSkin && !this._sk.running) {
      this._doneAge = 0;
      this.celebrate(RIGHT.x + 160, 180, 24);
    }
    if (this._cut.t >= CUT_S && this._rootAge < 0) {
      this._rootAge = 0;
      this.celebrate(CUT_POT.x, CUT_POT.y - 90, 26);
    }
    if (this.clock - this._shownAge > 0.45) {
      this._shownAge = this.clock;
      this._shown = this._read();
    }
  }

  _read() {
    const p = this._p;
    const sk = this._sk;
    return {
      day: Math.min(RUN_DAYS, Math.floor(p.day)),
      height: cm(p.heightCm()),
      signal: pct(p.signalPct()),
      signalFrac: p.signalFrac(),
      awake: String(p.awakeBuds()),
      branches: String(p.branches()),
      dividing: String(sk.dividing),
      gap: sk.cutCol < 0 ? 'none' : `${sk.left()} cells`,
    };
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawRoom(ctx, c, t, { beamX0: 340 });
    const st = this.stage;
    if (st === S_SIGNAL) {
      this._left(ctx, c, t, true, st);
      this._signalChips(ctx, c, t);
    } else {
      this._left(ctx, c, t, false, st);
      this._right(ctx, c, t, st);
    }
  }

  _left(ctx, c, t, wide, st) {
    const p = this._p;
    const box = wide ? FULL : LEFT;
    const pot = wide ? POT_W.signal : POT_W.split;
    const dim = st === S_WOUND;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    const s = this._shown;
    drawCardAt(ctx, c, box);
    this._label(ctx, c, 'the plant', box.x + 14, box.y + 20, 'left', false, 14, c.labelMuted);
    let y = box.y + 62;
    for (const r of [['height', s.height], ['tip hormone', s.signal], ['buds awake', s.awake]]) {
      this._label(ctx, c, r[0], box.x + 16, y, 'left');
      this._label(ctx, c, r[1], box.x + 176, y, 'right', true);
      y += 30;
    }
    if (wide) {
      drawGauge(ctx, c, box.x + 16, y + 2, 152, 13, s.signalFrac, hornCol(c), { mark: SLEEP_NM / TIP_NM });
      this._label(ctx, c, 'the mark is the sleep line', box.x + 16, y + 32, 'left', false, 14, c.labelMuted);
    }
    ctx.save();
    ctx.globalAlpha *= dim ? 0.42 : 1;
    drawPot(ctx, c, pot.x, { w: pot.w, base: SOIL + 62, rim: SOIL + 2, dim });
    drawPlant(ctx, c, p, t, { dim, scale: pot.k / 11, tipPulse: pulse });
    if (!dim) drawBeads(ctx, c, p, t, { scale: pot.k / 11 });
    ctx.restore();
    if (st === S_TWO || st === S_BOTH) {
      const top = p.topShoot();
      if (top) {
        const q = p.tipOf(top);
        drawReserve(ctx, c, q.x, q.y, 22, tipCol(c), pulse);
        pill(ctx, c, 'reserve: at the tips', box.x + 132, box.y + 200, { bg: tipCol(c), size: 14 });
        leader(ctx, box.x + 132, box.y + 214, q.x + 14, q.y - 6, tipCol(c), 0.85);
      }
      ctx.save();
      ctx.translate(CUT_POT.x, CUT_POT.y);
      drawCutting(ctx, c, this._cut, t);
      ctx.restore();
      if (this._rootAge >= 0) {
        const pop = popAt(this._rootAge, 0);
        if (pop) pill(ctx, c, 'a whole plant', CUT_POT.x, 480, { bg: c.good, size: 14, ...pop });
      } else {
        pill(ctx, c, 'a cutting', CUT_POT.x, 480, { bg: c.labelMuted, size: 14 });
      }
    }
  }

  _right(ctx, c, t, st) {
    const sk = this._sk;
    const s = this._shown;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    drawCardAt(ctx, c, RIGHT);
    this._label(ctx, c, 'the animal', RIGHT.x + 14, RIGHT.y + 20, 'left', false, 14, c.labelMuted);
    setSkinOrigin(GRID.x, GRID.y);
    drawSkin(ctx, c, sk, t);
    if (sk.cutCol < 0) {
      const b = sk.cellXY(4, 3);
      pill(ctx, c, 'stem cell', RIGHT.x + 76, RIGHT.y + 56, { bg: c.s2, size: 14 });
      leader(ctx, RIGHT.x + 76, RIGHT.y + 70, b.x, b.y + 12, c.s2, 0.9);
    } else if (sk.running && sk.woken) {
      const a = sk.cellXY(sk.cutCol, 0);
      const b = sk.cellXY(sk.woken.c, sk.woken.r);
      pill(ctx, c, 'divides from here', RIGHT.x + RIGHT.w / 2, RIGHT.y + 56, { bg: c.s2, size: 14 });
      leader(ctx, RIGHT.x + RIGHT.w / 2, RIGHT.y + 70, b.x, b.y + 12, c.s2, 0.9);
      leader(ctx, b.x, b.y + 12, a.x, a.y + 10, c.s2, 0.6);
    }
    let y = RIGHT.y + 230;
    for (const r of [['cells dividing', s.dividing], ['gap left', s.gap]]) {
      this._label(ctx, c, r[0], RIGHT.x + 16, y, 'left');
      this._label(ctx, c, r[1], RIGHT.x + RIGHT.w - 16, y, 'right', true);
      y += 30;
    }
    if (st === S_TWO || st === S_BOTH) {
      for (const [col, row] of [[1, 2], [4, 3], [7, 2]]) {
        const q = sk.cellXY(col, row);
        drawReserve(ctx, c, q.x, q.y, 16, stemCellCol(c), pulse);
      }
      pill(ctx, c, 'reserve: scattered', RIGHT.x + RIGHT.w / 2, RIGHT.y + 300, { bg: c.s2, size: 14 });
    }
    if (st === S_BOTH) {
      pill(ctx, c, 'wound: mended', RIGHT.x + RIGHT.w / 2, RIGHT.y + 328, { bg: c.good, size: 14 });
      pill(ctx, c, 'limb: no', RIGHT.x + RIGHT.w / 2, RIGHT.y + 362, { bg: c.bad, size: 14 });
    }
  }

  _signalChips(ctx, c, t) {
    const p = this._p;
    if (this._doneAge >= 0) {
      const pop = popAt(this._doneAge, 0);
      if (pop) {
        const txt = p.branches() ? `${p.branches()} branches` : 'no side bud woke';
        pill(ctx, c, txt, FULL.x + FULL.w / 2, FULL.y + FULL.h - 26, { bg: c.good, size: 15, ...pop });
      }
      return;
    }
    const top = p.topShoot();
    if (top) {
      const q = p.tipOf(top);
      pill(ctx, c, 'meristem', q.x, q.y - 24, { bg: tipCol(c), size: 14 });
      leader(ctx, q.x, q.y - 11, q.x, q.y - 4, tipCol(c), 0.8);
    }
    const bud = p.highestBud();
    if (bud) {
      const bq = p.budPoint(bud);
      const left = bq.x < p.shoots[0].bx;
      pill(ctx, c, bud.awake ? 'bud: awake' : 'bud: held', bq.x + (left ? -30 : 30), bq.y - 8,
        { bg: bud.awake ? c.good : c.s5, size: 14, align: left ? 'right' : 'left' });
    }
    if (this._wokeAge >= 0 && !p.running) {
      const pop = popAt(this._wokeAge, 0);
      if (pop) pill(ctx, c, 'the signal faded', 300, FULL.y + FULL.h - 26, { bg: hornCol(c), size: 14, ...pop });
    } else {
      pill(ctx, c, p.shoots[0].pruned ? 'now run the week' : 'run the week, then pinch', 300, FULL.y + FULL.h - 26,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _label(ctx, c, text, x, y, align, big, size, col) {
    ctx.save();
    ctx.font = font(c, big ? 800 : 700, big ? 19 : (size ?? 15), !!big);
    ctx.fillStyle = col ?? c.label;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}
