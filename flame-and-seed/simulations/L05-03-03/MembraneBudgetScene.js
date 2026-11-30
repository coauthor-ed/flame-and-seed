/**
 * MembraneBudgetScene - blk-l05-03-03-s02 (observe). The macrophage's wall, in
 * cross-section, with the books open: bubbles go IN at one rate and come OUT at
 * another, and the surface only holds its size when the two match. Set a
 * swallow rate, leave the spit rate at nothing, and watch the cell shrink and
 * the pile of full bubbles grow. Then raise the spit rate until the size holds
 * and read the pair. Then follow one bubble each way.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - cross-section at 1000x; vesicles drawn moving; the acid bag is an
 *              old prop; wall area is a readout no cell has.
 *   1 Books   - swallow rate up, spit rate zero. Run: the size falls, and every
 *              bubble taken in joins the pile waiting inside.
 *   2 Balance - raise the spit rate until the size holds. The two readouts match,
 *              which is the discovery; the confetti is for a learner who got here
 *              before the size ran down.
 *   3 In      - follow one full bubble: it leaves the pile, goes to the acid bag,
 *              fuses, and the cutters take it apart in there.
 *   4 Out     - follow one outgoing bubble: it is made on the workshop floor,
 *              fuses with the outer wall from the inside, and its wall is back
 *              on the surface.
 *
 * Canvas: bubbles budding in, a bubble travelling to the bag, a load spilling
 * past the wall and the cell's own radius changing are all continuous motion,
 * so the scene needs a frame loop. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, mix } from '../shared/StoryKit.js';
import { drawCellFace } from '../L05-03-01/MacrophageKit.js';
import {
  Budget, LAY_OBS, CELL_R, CELL_UM, VES_R, VES_PCT, MIN_S, RATE_MAX,
  drawBody, drawCell, drawAcidBag, drawBagRing, drawFloor, drawBubble, drawBuds, drawOuts, drawLeg,
  drawBooks, drawPileCard, pileSlot, fitK, fitPt, inCol, LEG_IN_ORDER, LEG_OUT_ORDER,
} from './MembraneKit.js';

const S_LENS = 0, S_BOOKS = 1, S_BAL = 2, S_IN = 3, S_OUT = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BOOKS, dwellMs: null }],
  [{ idx: S_BAL, dwellMs: null }],
  [{ idx: S_IN, dwellMs: null }],
  [{ idx: S_OUT, dwellMs: null }],
];
const L = LAY_OBS;
// chip fills are always bright theme colours, so the dark chip ink reads in both themes
const CHIP_BAG = (c) => c.warning;
const CHIP_FLOOR = (c) => c.s5;
const CHIP_IN = (c) => c.s2;
const CHIP_OUT = (c) => c.s1;

export class MembraneBudgetScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A macrophage in cross-section with its books open. Bubbles go in at a rate you set and come out at a rate ' +
    'you set, and each one carries a slice of the cell\'s own wall. With the spit rate at nothing and the ' +
    'swallow rate at ten a minute, the cell shrinks and full bubbles pile up inside, waiting for the acid bag. ' +
    'Raise the spit rate until the two readouts match and the size holds. Follow one full bubble and it leaves ' +
    'the pile, goes to the acid bag, fuses with it, and is cut into sugars, amino acids and fatty acids that ' +
    'pass out into the cell. Follow one outgoing bubble and it is made on the workshop floor, fuses with the ' +
    'outer wall from the inside, spills its load outside, and its wall becomes part of the surface again.';

  static CONTROLS = [
    // both rates are bubbles a minute, the clock the books card reports against
    { type: 'slider', id: 'swallow', label: 'Swallow rate:', min: 0, max: RATE_MAX, step: 1, value: 10, suffix: ' /min' },
    { type: 'slider', id: 'spit', label: 'Spit rate:', min: 0, max: RATE_MAX, step: 1, value: 0, suffix: ' /min' },
    { type: 'button', id: 'run', label: 'Run the cell' },
    { type: 'button', id: 'stop', label: 'Stop' },
    { type: 'button', id: 'in', label: 'Follow one in' },
    { type: 'button', id: 'out', label: 'Follow one out' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new Budget({ layout: L });
    this._prev = -1;
    this._held = false;        // has this rate pair been found already?
    this._verdictAge = -1;
    this._done = { in: -1, out: -1 };
    this._over = -1;           // the run that stopped on the floor or the ceiling
  }

  // -- The Lens honesty card -----------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgSurface, c.s5, 0.4); g.fill();
          g.strokeStyle = c.s1; g.lineWidth = 3; g.stroke();
          g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
        },
        text: 'the cell, in cross-section',
        sub: `drawn 1000\u00d7; a macrophage is ${CELL_UM} \u00b5m across`,
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 8, y, 6, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.moveTo(x + 1, y - 8); g.lineTo(x + 9, y + 1); g.lineTo(x + 1, y + 10);
          g.closePath(); g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.accent; g.lineWidth = 2.5; g.setLineDash([3, 3]);
          g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + 9, y + 1); g.stroke();
          g.setLineDash([]);
        },
        text: 'bubbles are drawn moving',
        sub: 'real ones ride protein tracks',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgDeep, c.warning, 0.3); g.fill();
          g.strokeStyle = c.s2; g.lineWidth = 3; g.stroke();
          g.beginPath(); g.arc(x + 4, y - 2, 3, 0, Math.PI * 2);
          g.fillStyle = c.s6; g.fill();
        },
        text: 'the acid bag',
        sub: 'the same prop, drawn larger here',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.s2; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x - 12, y - 6); g.lineTo(x + 12, y - 6);
          g.moveTo(x - 12, y + 6); g.lineTo(x + 4, y + 6); g.stroke();
          g.beginPath(); g.moveTo(x + 8, y + 1); g.lineTo(x + 14, y + 6); g.lineTo(x + 8, y + 11);
          g.closePath(); g.fillStyle = c.good; g.fill();
        },
        text: 'wall in and out each minute',
        sub: 'a readout no cell has',
      },
    ];
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    const wasBooks = this._prev === S_BOOKS;
    this._prev = stage;
    this._held = false;
    this._verdictAge = -1;
    this._done = { in: -1, out: -1 };
    this._over = -1;
    if (stage === S_BAL && wasBooks && this._m.running) {
      // the learner is already running: keep the run and the shrink they watched
      this.requestUiUpdate?.();
      return;
    }
    if (stage === S_BOOKS) this._m.reset({ rIn: 10, rOut: 0, running: false });
    else if (stage === S_BAL) this._m.reset({ rIn: 10, rOut: 0, running: true, waiting: 6, nIn: 5 });
    else if (stage === S_IN) this._m.reset({ rIn: 0, rOut: 0, nIn: 4, nOut: 4, waiting: 4 });
    else if (stage === S_OUT) this._m.reset({ rIn: 0, rOut: 0, nIn: 6, nOut: 4, waiting: 2, delivered: 4 });
    else this._m.reset({ rIn: 10, rOut: 0 });
  }

  // -- Controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'in') return this.stage !== S_IN;
    if (id === 'out') return this.stage !== S_OUT;
    if (id === 'run') return this.stage > S_BAL || this._m.running;
    if (id === 'stop') return this.stage > S_BAL || !this._m.running;
    return this.stage > S_BAL;                       // the two dials
  }
  isControlDisabled() { return !!this._m.leg; }
  getControlValue(id) {
    if (id === 'swallow') return this._m.rIn;
    if (id === 'spit') return this._m.rOut;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'swallow') this._m.setRate('in', value);
    else if (id === 'spit') this._m.setRate('out', value);
    else if (id === 'run') this._m.toggle();
    else if (id === 'stop') this._m.running = false;
    else if (id === 'in') this._m.followIn();
    else if (id === 'out') this._m.followOut();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    const m = this._m;
    if (m.leg) return;
    const k = fitK(L, m.rPx);
    if (this.stage === S_IN) {
      const p0 = pileSlot(L, 1, k);
      if (Math.hypot(p.x - p0.x, p.y - p0.y) < 90) { m.followIn(); this.requestUiUpdate?.(); }
      return;
    }
    if (this.stage === S_OUT) {
      const f0 = fitPt(L, k, L.floor);
      if (Math.hypot(p.x - f0.x, p.y - f0.y) < f0.r + 46) { m.followOut(); this.requestUiUpdate?.(); }
      return;
    }
    if (this.stage === S_BOOKS || this.stage === S_BAL) {
      if (Math.hypot(p.x - L.cell.x, p.y - L.cell.y) < m.rPx) {
        m.toggle();
        this.requestUiUpdate?.();
      }
    }
  }

  // -- Frame --------------------------------------------------------------------

  update(d) {
    for (const e of this._m.step(d)) {
      if (e === 'out-of-wall' || e === 'over-ceiling') {
        this._over = 0;
        this.requestUiUpdate?.();
      } else if (e === 'leg-in:done') {
        this._done.in = 0;
        this.celebrate(L.bag.x, L.bag.y, 9);
      } else if (e === 'leg-out:done') {
        this._done.out = 0;
        const a = L.fuse;
        this.celebrate(L.cell.x + Math.cos(a) * this._m.rPx, L.cell.y + Math.sin(a) * this._m.rPx, 9);
      }
    }
    // the discovery is the two rates matching, so the pill is for that whatever
    // the size is. The burst is for a learner who balanced before running the
    // wall down: confetti over a cell at half its size reads as a success screen
    // for something that has gone wrong.
    if (this._m.holds && this._m.running && !this._held) {
      this._held = true;
      this._verdictAge = 0;
      if (this._m.sizeFrac > 0.8) {
        const k = L.cardA;
        this.celebrate(k.x + k.w / 2, k.y + k.h / 2, 30);
      }
    }
    if (!this._m.holds) this._held = false;
    for (const key of ['in', 'out']) if (this._done[key] >= 0 && this._done[key] < 1.6) this._done[key] += d;
    if (this._verdictAge >= 0 && this._verdictAge < 1.6) this._verdictAge += d;
    if (this._over >= 0 && this._over < 1.6) this._over += d;
  }

  busy() { return this._m.busy; }

  // -- Drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    const m = this._m;
    drawBody(ctx, c);
    drawCell(ctx, c, L, { t, r: m.rPx });
    if (this.stage === S_LENS) return;
    this._inside(ctx, c, t);
    const k = fitK(L, m.rPx);
    drawCellFace(ctx, c, fitPt(L, k, L.face).x, fitPt(L, k, L.face).y, L.face.s, m.mood, t);
    drawBuds(ctx, c, L, m, t);
    drawOuts(ctx, c, L, m, t);
    drawBooks(ctx, c, L.cardA, {
      wallIn: m.wallInPct, wallOut: m.wallOutPct, sizePct: m.sizePct,
    });
    drawPileCard(ctx, c, L.cardB, { waiting: m.waiting, digested: m.digested, delivered: m.delivered });
    this._chips(ctx, c, t);
  }

  /** What is inside the cell: the bag, the workshop floor, the pile, the leg. */
  _inside(ctx, c, t) {
    const m = this._m;
    const leg = m.leg;
    const k = fitK(L, m.rPx);
    const bagOpen = leg && leg.dir === 'in' && (leg.phase === 'cut' || leg.phase === 'out');
    const bag = fitPt(L, k, L.bag);
    drawAcidBag(ctx, c, bag, t, { ring: !bagOpen, cut: leg && leg.dir === 'in' ? leg.cut : 0 });
    if (leg && leg.dir === 'in') drawLeg(ctx, c, L, m, t);
    if (bagOpen) drawBagRing(ctx, c, bag);
    const bud = leg && leg.dir === 'out' && leg.phase === 'bud' ? leg.u * 0.9 : 0;
    drawFloor(ctx, c, fitPt(L, k, L.floor), t, { bud });
    if (leg && leg.dir === 'out') drawLeg(ctx, c, L, m, t);
    // the pile of full bubbles waiting for the acid bag. The card carries the
    // true count; the pile is the picture, so it is capped and never labelled
    // on top of itself.
    const hide = leg && leg.dir === 'in' ? pileSlot(L, leg.i, k) : null;
    const n = Math.min(m.waiting, L.pile.max);
    for (let i = 0; i < n; i++) {
      const p = pileSlot(L, i, k);
      if (hide && Math.abs(p.x - hide.x) < 2 && Math.abs(p.y - hide.y) < 2) continue;
      drawBubble(ctx, c, p.x, p.y, VES_R, inCol(c));
    }
  }

  /** Chips: the part names, the instruction, and the two verdicts. */
  _chips(ctx, c, t) {
    const m = this._m;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this.stage === S_BOOKS || this.stage === S_BAL) {
      pill(ctx, c, `clock: 1 min = ${MIN_S.toFixed(0)} s`, 392, 30, { bg: c.labelMuted, size: 14, align: 'right' });
      this._partChips(ctx, c);
    }
    if ((this.stage === S_BOOKS || this.stage === S_BAL) && this._verdictAge >= 0) {
      const p = popAt(this._verdictAge, 0.1);
      if (p) pill(ctx, c, 'the size holds', 222, 86, { bg: c.good, size: 18, display: true, ...p });
      const q = popAt(this._verdictAge, 0.5);
      if (q) {
        pill(ctx, c, `in ${m.wallInPct.toFixed(1)} = out ${m.wallOutPct.toFixed(1)}%/min`, 222, 124, {
          bg: c.good, size: 15, ...q,
        });
      }
    }
    if (this.stage === S_BOOKS || this.stage === S_BAL) {
      let hint = null;
      if (!m.over) {
        // before the run the chip names the state rather than repeating the
        // button: 'run the cell' left the stopped frame looking the same as an
        // idle one, and the slide has already said to press Run
        if (!m.running) hint = m.rOut === 0 ? `in ${m.rIn} a minute, out nothing` : 'run the cell';
        else if (m.holds) hint = 'try a different rate';
        else if (this.stage === S_BOOKS) hint = 'wall in, nothing out';
        else hint = 'raise the spit rate';
      }
      if (hint) pill(ctx, c, hint, 336, L.chipY, { bg: c.accent, size: 15, scale: pulse });
      if (m.over) {
        const p = popAt(this._over, 0.1);
        if (p) {
          const txt = m.over === 'wall' ? 'not much wall left' : 'more wall than it began with';
          pill(ctx, c, txt, 336, L.chipY, { bg: c.bad, size: 16, ...p });
        }
      }
    }
    if (this.stage === S_IN) this._inChips(ctx, c, t);
    if (this.stage === S_OUT) this._outChips(ctx, c, t);
  }

  /** The two organelle names, once, on the beats where they are not being used. */
  _partChips(ctx, c) {
    const bag = fitPt(L, fitK(L, this._m.rPx), L.bag);
    const chip = pill(ctx, c, 'the acid bag', bag.x, bag.y - bag.r - 22, { bg: CHIP_BAG(c), size: 14 });
    leader(ctx, chip.x0 + chip.w / 2, chip.y0 + chip.h, bag.x, bag.y - bag.r + 5, c.labelMuted, 0.7);
    const f = this._floorChip(ctx, c);
    return f;
  }

  /**
   * The workshop floor's name. It sits under the cell with a leader in, because
   * anything inside the cell moves in as the cell shrinks and the label would
   * end up sitting on the pile.
   */
  _floorChip(ctx, c) {
    const f0 = fitPt(L, fitK(L, this._m.rPx), L.floor);
    const f = pill(ctx, c, 'workshop floor', 150, 470, { bg: CHIP_FLOOR(c), size: 14, align: 'right' });
    leader(ctx, f.x0 + f.w + 2, 470, f0.x - f0.r - 6, f0.y, c.labelMuted, 0.7);
    return f;
  }

  /** Beat 3: the followed bubble, from the pile to the pieces in the cell. */
  _inChips(ctx, c, t) {
    const m = this._m, g = m.leg;
    const bag = fitPt(L, fitK(L, m.rPx), L.bag);
    const ph = pill(ctx, c, 'pH 5', bag.x, bag.y - bag.r - 22, { bg: CHIP_BAG(c), size: 14 });
    leader(ctx, ph.x0 + ph.w / 2, ph.y0 + ph.h, bag.x, bag.y - bag.r + 5, c.labelMuted, 0.7);
    // the verdict lands as the leg ends, so it is drawn whether or not a leg is
    // still playing: it used to sit behind the early return and never appeared
    if (this._done.in >= 0) {
      const p = popAt(this._done.in, 0.1);
      if (p) pill(ctx, c, 'in pieces, not whole', 222, 126, { bg: c.good, size: 15, ...p });
    }
    if (!g) {
      pill(ctx, c, 'follow one full bubble', 336, L.chipY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const words = ['leaves the pile', 'to the acid bag', 'fuses with it', 'cut into pieces', 'out into the cell'];
    pill(ctx, c, words[LEG_IN_ORDER.indexOf(g.phase)], 336, L.chipY,
      { bg: CHIP_IN(c), size: 15, ...(popAt(g.t, 0.04) || {}) });
  }

  /** Beat 4: the outgoing bubble, from the workshop floor to the outer wall. */
  _outChips(ctx, c, t) {
    const m = this._m, g = m.leg;
    this._floorChip(ctx, c);
    const a = L.fuse;
    const r = m.rPx;
    const fx = L.cell.x + Math.cos(a) * r, fy = L.cell.y + Math.sin(a) * r;
    const wc = pill(ctx, c, 'the outer wall', fx - 14, fy - 44, { bg: CHIP_OUT(c), size: 14, align: 'right' });
    leader(ctx, wc.x0 + wc.w + 2, fy - 44, fx - 10, fy - 12, c.labelMuted, 0.7);
    if (this._done.out >= 0) {
      const p = popAt(this._done.out, 0.1);
      if (p) pill(ctx, c, `wall out: ${VES_PCT.toFixed(1)}%`, 222, 62, { bg: c.good, size: 15, ...p });
    }
    if (!g) {
      pill(ctx, c, 'follow one out', 336, L.chipY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const words = ['made on the floor', 'carried to the wall', 'meets the wall', 'fuses from inside',
      'spills out', 'its wall is back'];
    pill(ctx, c, words[LEG_OUT_ORDER.indexOf(g.phase)], 336, L.chipY,
      { bg: CHIP_OUT(c), size: 15, ...(popAt(g.t, 0.04) || {}) });
  }
}
