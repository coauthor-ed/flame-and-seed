/**
 * BuildABatteryScene (labelled) - blk-l03-09-01-s03 (explain). The same cell from
 * the Play slide, running by itself with the words of the paragraph laid on it:
 * the electron's road, the two half-reactions and their electrodes, the lamp doing
 * work on the way, and copper on both sides giving nothing.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Road   - zinc gives electrons more easily; the wire is the only road.
 *   1 Halves - one reaction cut in two; two electrodes; the whole thing is a cell.
 *   2 Wire   - the lamp lit because electrons were flowing through it.
 *   3 Nail   - a battery is a redox reaction cut in half, with a wire between.
 *   4 Same   - copper on both sides: no difference, no push, no current.
 *
 * Canvas: the same continuous motion as the Play slide (electrons on the wire, ions
 * to each strip, bubbles off the copper), so a StoryScene canvas scene. One live
 * control runs the current again; the labels are chips only, the why is on the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, mix } from '../shared/StoryKit.js';
import { Cell, L, drawCell, drawChipRow, metalSym, liquidShort, liquidCol } from './BatteryKit.js';

const S_ROAD = 0, S_HALVES = 1, S_WIRE = 2, S_NAIL = 3, S_SAME = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_ROAD, dwellMs: null }],
  [{ idx: S_HALVES, dwellMs: null }],
  [{ idx: S_WIRE, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
  [{ idx: S_SAME, dwellMs: null }],
];

export class BuildABatterySceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The cell runs by itself with its parts named. Zinc atoms give up electrons and dissolve as zinc ions; the ' +
    'electrons cannot cross the water, so they go the only way they can, along the wire through the lamp to the ' +
    'copper strip, where something takes them. Each end is a half-reaction, each strip an electrode, and a wire ' +
    'plus a liquid joining two half-reactions is an electrochemical cell: a battery. The lamp is a stand-in: a real ' +
    'LED would need about twice this cell\'s push to light, so these two strips alone would leave it dark, but the ' +
    'current is real, and the electrons flowing through the lamp did work on the way. Copper on both sides gives no ' +
    'difference, no push and no current: the two halves must be different.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run the current again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new Cell();
    this._hold = 0;
    this._pop = 0;
  }

  enter(stage) {
    this._cell.reset({ open: true });
    if (stage === S_SAME) { this._cell.left = 'copper'; this._cell.right = 'copper'; }
    this._hold = 0.6;
    this._pop = 0;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') { this._cell.trial(); this._pop = 0; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SAME) return;
    if (p.y > L.card.y || Math.hypot(p.x - L.ledX, p.y - (L.ledY - 8)) < 44) {
      this._cell.trial();
      this._pop = 0;
    }
  }

  update(d) {
    if (this._hold > 0) {
      this._hold -= d;
      if (this._hold <= 0) { this._hold = 0; this._cell.trial(); }
    }
    this._cell.step(d);
    if (this._pop < 4) this._pop += d;   // the pop clock stops once every chip is in
  }

  busy() {
    const o = this._cell.openT;
    return this._cell.running || this._hold > 0 || (o > 0 && o < 1);
  }

  draw(ctx, c, t) {
    const cell = this._cell;
    const st = this.stage;
    drawCell(ctx, c, cell, t);

    // the paragraph, in chips
    const items = [];
    const say = (text, bg, at) => {
      const q = popAt(this._pop, at);
      if (q) items.push({ text, bg, pop: q });
    };
    if (st === S_ROAD) {
      say('zinc gives electrons first', c.s1, 0.3);
      say('the wire is the only road', c.accent, 1.5);
    } else if (st === S_HALVES) {
      say('half 1: zinc lets go', c.s1, 0.3);
      say('half 2: copper takes', c.s8, 1.2);
      say('two electrodes, one cell', c.accent, 2.6);
    } else if (st === S_WIRE) {
      say('electrons flowing through', c.warning, 0.3);
    } else if (st === S_NAIL) {
      say('a reaction cut in half', c.s5, 0.3);
      say('the wire between', c.accent, 1.4);
    } else {
      say('copper on both sides', c.waste, 0.3);
      say('no difference: no current', c.bad, 1.4);
    }
    drawChipRow(ctx, c, items, L.row1, { text: liquidShort(cell.liquid), bg: liquidCol(c, cell.liquid) }, t);

    // and the part this beat is about, named on the apparatus itself
    if (st === S_HALVES) {
      this._electrode(ctx, c, cell.anode === cell.left ? L.leftX : L.rightX, cell.anode, 'loses 2');
      this._electrode(ctx, c, cell.anode === cell.left ? L.rightX : L.leftX, cell.cathode, 'takes 2');
    } else if (st === S_WIRE) {
      pill(ctx, c, 'the wire', 340, 200, { bg: c.accent, size: 14 });
      leader(ctx, 340, 186, 340, L.topY - 4, c.accent, 0.8);
      pill(ctx, c, 'work on the way', 340, 252, { bg: c.good, size: 14 });
    } else if (st === S_NAIL) {
      pill(ctx, c, 'half 1', 150, 250, { bg: c.s1, size: 15 });
      leader(ctx, 190, 250, 244, 250, c.s1, 0.8);
      pill(ctx, c, 'half 2', 530, 250, { bg: c.s8, size: 15 });
      leader(ctx, 490, 250, 436, 250, c.s8, 0.8);
    } else if (st === S_SAME) {
      ctx.beginPath();
      ctx.arc(300, L.topY, 20, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, c.bad, 0.25);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(288, L.topY - 12); ctx.lineTo(312, L.topY + 12);
      ctx.moveTo(312, L.topY - 12); ctx.lineTo(288, L.topY + 12);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    if (st !== S_SAME && !cell.running) {
      pill(ctx, c, 'run it again', 340, 288, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
  }

  /** A strip named as an electrode, with a leader up to the metal. */
  _electrode(ctx, c, x, metal, text) {
    pill(ctx, c, 'electrode', x, 216, { bg: c.s5, size: 14 });
    pill(ctx, c, text, x, 248, { bg: c.labelMuted, size: 14 });
    leader(ctx, x, 234, x, L.stripTop + 30, c.s5, 0.7);
  }
}
