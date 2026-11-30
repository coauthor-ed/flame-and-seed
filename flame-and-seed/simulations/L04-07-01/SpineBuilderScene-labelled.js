/**
 * SpineBuilderScene-labelled - blk-l04-07-01-s03 (explain). The same chain,
 * one paragraph at a time: the condensation that makes the spine, the bases
 * hanging off it like teeth, the two ends that give the chain a direction, the
 * sugar that makes it RNA, and what the two together mean.
 *
 * Beats (splitSteps() counts 5):
 *   0 Spine   - join nucleotide after nucleotide: the phosphate of one onto
 *               the hydroxyl of the next, water leaving each time, sugar and
 *               phosphate alternating. The spine is the same in every one.
 *   1 Teeth   - the bases stand off it, one per sugar, and the order can be
 *               anything. Same spine, new order, with the "new order" control.
 *   2 Ends    - one end has a free phosphate on a fifth carbon (five prime),
 *               the other a free hydroxyl on a third carbon (three prime).
 *   3 RNA     - the sugar is ribose, so the chain is RNA; and it is an acid
 *               because the phosphates give up hydrogen ions.
 *   4 Both    - the two takeaway chips: the spine is the same everywhere, the
 *               order of the bases is the information.
 *
 * Canvas: a nucleotide travelling to its slot, a water falling into the dish
 * and a hydrogen ion leaving a phosphate are all continuous motion. Labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, popAt, leader, ellipse, mix, darken } from '../shared/StoryKit.js';
import {
  LAY, drawCaught, drawChain, drawEmptySlot, drawReadArrow, drawStrip, drawUnit, drawWater,
  freePhosX, slotXp, phosXp,
} from './SpineKit.js';

const S_SPINE = 0, S_TEETH = 1, S_ENDS = 2, S_RNA = 3, S_BOTH = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_SPINE, dwellMs: null }],
  [{ idx: S_TEETH, dwellMs: null }],
  [{ idx: S_ENDS, dwellMs: null }],
  [{ idx: S_RNA, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
];

/** This slide's chain: eight nucleotides, drawn bigger and centred. */
const X0 = 150;
const PITCH = 56;
const N = 8;
const Y = 250;
const JOIN_S = 0.6;
const WATER_S = 0.85;
const ION_S = 0.95;
const POP_S = 1.1;
/** The order the chain starts in; the shuffle control permutes it. */
const ORDER = ['A', 'G', 'C', 'U', 'G', 'A', 'U', 'C'];
/** The next order the shuffle puts up. */
const ORDER2 = ['A', 'A', 'C', 'G', 'U', 'G', 'C', 'U'];

export class SpineBuilderSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only a join, a fall or a turn moves
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // this slide has no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'One chain of eight nucleotides, drawn as a comb: a flat base ring hanging above every ribose sugar, ' +
    'and phosphate and sugar alternating down the spine. Joining one nucleotide to the next takes a water ' +
    'every time, and the water is caught in a dish. That is the join as written on paper: in a cell the same ' +
    'join is made by a different road, and what leaves is not a water. The spine is the same in every nucleotide. The bases ' +
    'vary, and it is their order that carries the information. One end of the chain has a free phosphate, ' +
    'the five prime end; the other has a free hydroxyl, the three prime end; a chain is read from the first ' +
    'to the second. The sugar here is ribose, so the chain is RNA, and it is an acid because the phosphates ' +
    'give up hydrogen ions.';

  static CONTROLS = [
    { type: 'button', id: 'join', label: 'Join the next one' },
    { type: 'button', id: 'shuffle', label: 'Same spine, new order' },
    { type: 'slider', id: 'turn', label: 'Turn the chain:', min: 0, max: 90, step: 1, value: 0, suffix: '\u00b0' },
    { type: 'button', id: 'acid', label: 'Let go a hydrogen ion' },
  ];

  constructor(container, config) {
    super(container, config);
    this._seq = ORDER.slice(0, 2);
    this._fly = null;          // { letter, x, t }
    this._water = [];
    this._waters = 0;
    this._ion = null;          // { x, y, x0, y0, t } a hydrogen ion on its way out
    this._ions = 0;
    this._turn = 0;
    this._turnTo = 0;
    this._shuffles = 0;
    this._popAt = -1;
    this._acidAt = -1;
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    if (stage === S_SPINE) {
      // The paragraph builds the spine. Two joins are already done, so the
      // alternation is on screen, and the learner adds the rest.
      this._seq = ORDER.slice(0, 3);
      this._fly = null;
      this._water = [];
      this._waters = this._seq.length - 1;
    } else if (this._seq.length < 2) {
      // A lesson resumed past the first paragraph: there is still a chain.
      this._seq = ORDER.slice(0, 4);
    }
    // The turn belongs to the paragraph about the two ends: every other beat
    // gets the chain back face on.
    this._turn = 0;
    this._turnTo = 0;
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_SPINE) return id !== 'join';
    if (st === S_TEETH || st === S_BOTH) return id !== 'shuffle';
    if (st === S_ENDS) return id !== 'turn';
    if (st === S_RNA) return id !== 'acid';
    return true;
  }

  isControlDisabled(id) {
    if (id === 'join') return this._seq.length >= N || !!this._fly;
    if (id === 'shuffle') return this._shuffles > 0;
    if (id === 'acid') return !!this._ion;
    return false;
  }

  getControlValue(id) { return id === 'turn' ? Math.round(this._turnTo) : undefined; }

  onControlChange(id, value) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'join') this._join();
    else if (id === 'shuffle') this._shuffle();
    else if (id === 'turn') { this._turnTo = Math.max(0, Math.min(90, value)); }
    else if (id === 'acid') this._ion = { t: 0, from: this._ionFrom() };
    this.requestUiUpdate?.();
  }

  _join() {
    if (this._seq.length >= N || this._fly) return;
    const pool = ['A', 'G', 'C', 'U'];
    this._fly = { letter: pool[this._seq.length % 4], t: 0, x: 604 };
    this.requestUiUpdate?.();
  }

  /** The backbone does not move at all: only the letters swap places. */
  _shuffle() {
    if (this._shuffles > 0) return;
    this._shuffles = 1;
    this._seq = ORDER2.slice(0, this._seq.length);
    this._popAt = 0;
    this.celebrate(X0 + (this._seq.length - 1) * PITCH / 2 + 20, Y - 60, 26);
    this.requestUiUpdate?.();
  }

  _ionFrom() {
    const i = Math.min(this._seq.length - 1, 2);
    return { x: phosXp(X0, PITCH, i) + 14, y: Y - 12 };
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    if (this._fly) {
      this._fly.t += d;
      if (this._fly.t >= JOIN_S) {
        this._seq.push(this._fly.letter);
        this._fly = null;
        this._water.push({ t: 0 });
      }
    }
    for (const w of this._water) w.t += d;
    const landed = this._water.filter((w) => w.t >= WATER_S).length;
    if (landed) {
      this._water = this._water.filter((w) => w.t < WATER_S);
      this._waters += landed;
    }
    if (this._ion) {
      this._ion.t += d;
      if (this._ion.t >= ION_S) { this._ion = null; this._ions++; this._acidAt = 0; }
    }
    if (this._popAt >= 0 && this._popAt < POP_S) this._popAt += d;
    if (this._acidAt >= 0 && this._acidAt < POP_S) this._acidAt += d;
    const step = 240 * d;
    if (Math.abs(this._turnTo - this._turn) <= step) this._turn = this._turnTo;
    else this._turn += Math.sign(this._turnTo - this._turn) * step;
  }

  busy() {
    return !!this._fly || this._water.length > 0 || !!this._ion || this._turn !== this._turnTo;
  }

  // -- Pointer: a tap on the free slot joins the next nucleotide -----------------

  pointerUp(p) {
    if (this.stage !== S_SPINE || this._fly || this._seq.length >= N) return;
    const sx = slotXp(X0, PITCH, this._seq.length) + PITCH / 2;
    if (Math.abs(p.x - sx) < 30 && Math.abs(p.y - Y) < 40) this._join();
  }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 498);
    this._chain(ctx, c, t);
    drawStrip(ctx, c, { seq: this._seq, x0: X0, pitch: PITCH, y: 372, card: STRIP });
    drawCaught(ctx, c, this._waters, 5);
    for (const w of this._water) this._falling(ctx, c, w);
    this._label(ctx, c, t);
  }

  _chain(ctx, c, t) {
    const st = this.stage;
    const sx = Math.max(0.16, Math.cos((this._turn * Math.PI) / 180));
    ctx.save();
    ctx.translate(340, Y);
    ctx.scale(sx, 1);
    ctx.translate(-340, -Y);
    drawChain(ctx, c, {
      seq: this._seq, x0: X0, pitch: PITCH, y: Y, lw: 2.5 / sx,
      freePhos: this._seq.length > 0, freeHy: st === S_ENDS || st === S_BOTH,
    });
    if (this._fly) {
      const u = Math.min(1, this._fly.t / JOIN_S);
      const x = slotXp(X0, PITCH, this._seq.length) + (this._fly.x - slotXp(X0, PITCH, this._seq.length)) * (1 - outBack(u));
      drawUnit(ctx, c, this._fly.letter, this._seq.length, { x, x0: X0, pitch: PITCH, y: Y, linked: false });
    }
    ctx.restore();
    if (st === S_SPINE && !this._fly && this._seq.length < N) {
      drawEmptySlot(ctx, c, slotXp(X0, PITCH, this._seq.length) + PITCH / 2, Y, t, PITCH);
    }
    if (this._ion) this._ionBall(ctx, c);
  }

  /** Chips, the read arrow and the two end marks, one paragraph at a time. */
  _label(ctx, c, t) {
    const st = this.stage;
    const n = this._seq.length;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const sx = Math.max(0.16, Math.cos((this._turn * Math.PI) / 180));
    const px = (v) => 340 + (v - 340) * sx;

    if (st === S_SPINE) {
      if (n < 2) {
        pill(ctx, c, 'join them', 340, 120, { bg: c.accent, size: 15, scale: pulse });
        tagAt(ctx, c, 'the first phosphate is free', 340, 306, px(phosXp(X0, PITCH, 0)), Y, c.accent, -1);
        return;
      }
      tagAt(ctx, c, 'water leaves', 150, 306, phosXp(X0, PITCH, 0) + 20, Y + 22, c.s7, 1, this._waters ? 1 : 0.4);
      tagAt(ctx, c, 'the same in every one', 512, 306, px(phosXp(X0, PITCH, 0)), Y, c.accent, -1);
      if (n < N) pill(ctx, c, 'and again', 340, 120, { bg: c.accent, size: 15, scale: pulse });
      return;
    }

    if (st === S_TEETH) {
      tagAt(ctx, c, 'one base per sugar', 200, 120, X0 + 8, Y - 44, c.accent, -1);
      pill(ctx, c, 'A G C U, any order', 340, 306, { bg: c.s1, size: 15 });
      if (this._shuffles === 0) pill(ctx, c, 'new order, same spine', 500, 120, { bg: c.accent, size: 15, scale: pulse });
      else {
        const q = popAt(this._popAt, 0);
        if (q) pill(ctx, c, 'spine did not move', 500, 120, { bg: c.good, size: 15, ...q });
      }
      return;
    }

    if (st === S_ENDS) {
      if (this._turn < 24) {
        pill(ctx, c, 'turn it edge-on', 340, 120, { bg: c.accent, size: 15, scale: pulse });
        drawReadArrow(ctx, c, 158, 96, 584, { col: c.labelMuted, alpha: 0.45 });
        return;
      }
      drawReadArrow(ctx, c, 158, px(freePhosX(X0, PITCH)) - 12, px(slotXp(X0, PITCH, Math.max(0, n - 1)) + 30), { col: c.accent });
      tagAt(ctx, c, "5' end: free phosphate", 190, 120, px(phosXp(X0, PITCH, 0)), Y, c.accent, -1);
      tagAt(ctx, c, "3' end: free hydroxyl", 520, 120, px(slotXp(X0, PITCH, Math.max(0, n - 1)) + 30), Y + 12, c.accent, 1);
      pill(ctx, c, 'read 5\' to 3\'', 340, 306, { bg: c.good, size: 15 });
      return;
    }

    if (st === S_RNA) {
      tagAt(ctx, c, 'ribose', 230, 120, X0, Y - 14, c.accent, -1);
      tagAt(ctx, c, 'gives up H+', 490, 120, px(phosXp(X0, PITCH, 2)) + 16, Y - 16, c.accent, 1);
      pill(ctx, c, 'this chain is RNA', 300, 306, { bg: c.s4, size: 15 });
      if (this._ions > 0) {
        pill(ctx, c, `hydrogen ions: ${this._ions}`, 656, 306, { bg: c.s7, size: 15, align: 'right' });
      } else {
        pill(ctx, c, 'give one up', 340, 120, { bg: c.accent, size: 15, scale: pulse });
      }
      return;
    }

    // beat 4: the two takeaways
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, 'the spine is the same everywhere', 340, 120, { bg: c.s1, size: 16, ...q });
    const q2 = popAt(this.age, 0.9);
    if (q2) pill(ctx, c, 'the order of the bases is the information', 340, 306, { bg: c.good, size: 16, ...q2 });
    if (this._shuffles === 0) pill(ctx, c, 'try a new order', 340, 442, { bg: c.accent, size: 15, scale: pulse });
  }

  /** A hydrogen ion leaving a phosphate for the dish. */
  _ionBall(ctx, c) {
    const ion = this._ion;
    const u = Math.min(1, ion.t / ION_S);
    const x = ion.from.x + (LAY.tray.cx - ion.from.x) * u;
    const y = ion.from.y + (LAY.tray.cy - 8 - ion.from.y) * u;
    ctx.beginPath();
    ctx.arc(x, y + 3, 7, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s7, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.s7, c.label, 0.25);
    ctx.fill();
    ellipse(ctx, x - 2, y - 2.5, 2.4, 1.6, -0.5);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 4);
    ctx.lineTo(x + 4, y + 4);
    ctx.moveTo(x + 4, y - 4);
    ctx.lineTo(x - 4, y + 4);
    ctx.stroke();
  }

  /** The water molecule on its way down to the dish. */
  _falling(ctx, c, w) {
    const u = Math.min(1, w.t / WATER_S);
    const x = (1 - u) * (1 - u) * (phosXp(X0, PITCH, 0) + 20) + 2 * (1 - u) * u * 6 + u * u * LAY.tray.cx;
    const y = (1 - u) * (1 - u) * (Y + 20) + 2 * (1 - u) * u * 396 + u * u * (LAY.tray.cy - 10);
    drawWater(ctx, c, x, y, 0.9 - 0.2 * u);
  }
}

/** The printer card under this scene's chain. */
const STRIP = { x: 100, y: 350, w: 480, h: 66 };

function outBack(t) {
  const u = Math.max(0, Math.min(1, t));
  const s = 1.70158, x = u - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
}

function tagAt(ctx, c, text, x, y, tx, ty, col, dir, a = 1) {
  const p = pill(ctx, c, text, x, y, { bg: col, size: 14, alpha: a });
  leader(ctx, dir > 0 ? p.x0 + p.w + 4 : p.x0 - 4, y, tx, ty, col, 0.9 * a);
}
