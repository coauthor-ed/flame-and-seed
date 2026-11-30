/**
 * GrowTheCellScene-preview-mango - blk-l05-01-04-s05 (what-if). Kabir wants
 * the cell grown to a mango. The dial is locked on the setup beat, so the
 * learner has to commit to a prediction first; then the dial turns, the cell
 * and a real mango grow together to the same drawn size, and the middle of the
 * cell goes out. The sim refuses to preview the rest: "held for tomorrow".
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 setup - the cell at a real cell's radius, the mango beside it, Kabir at
 *              the dial, and the "predict first" question. No controls at all;
 *              the learner taps one of three answers instead.
 *   1 run   - the dial. OFF is a real cell, ON is a mango's size; it can also
 *              be turned by dragging. The middle empties as the cell grows.
 *   2 nails - the result stays, the dial is still live, and the mango's own
 *              numbers pop in as short labels.
 *
 * Canvas: the cell growing against the mango and the front burning through it
 * is the whole scene; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Cell, RUN_S, R_MANGO, R_REAL, areaOf, volume, half, centreSupply,
  fmtR, fmtPct, fmtRatio, drawBench, drawScaleBar, drawMango, drawDial, mark,
} from './GrowCellKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** What the learner can say the middle of a mango-sized cell will do. */
const PICKS = [
  { key: 'fed', text: 'it stays fed' },
  { key: 'dark', text: 'it goes dark' },
  { key: 'burst', text: 'it bursts' },
];

const STAGE = { x: 196, y: 172, r0: 40, r1: 122 };
const MANGO = { x: 470, y: 172 };
const DIAL = { x: 588, y: 396, r: 48 };
const SHELF = 432;
const ASK_Y = 306;
const SUB_Y = 338;
const PICK_Y = 372;
const POOL = 0.8;

/** The dial turns a log radius: a real cell at one stop, a mango at the other. */
const uToR = (u) => Math.pow(10, 1 + Math.log10(R_MANGO / R_REAL) * u);
const rToU = (r) => Math.log10(r / R_REAL) / Math.log10(R_MANGO / R_REAL);
const drawnR = (u) => STAGE.r0 + (STAGE.r1 - STAGE.r0) * Math.pow(u, 0.85);

export class GrowTheCellScenePreviewMango extends StoryScene {
  static CONTINUOUS = false;        // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = true;          // the learner turns the dial with a finger
  static ARIA_LABEL =
    'A cell drawn beside a real mango, both growing to the same size as the dial turns. A cell of radius 10 ' +
    'micrometres has 1,257 square micrometres of skin and 4,189 cubic micrometres inside, and its middle keeps 97 ' +
    'percent of the supply outside. Turned to a mango, the cell has a radius of 4 centimetres: 201 square ' +
    'centimetres of skin around 268 cubic centimetres of inside, which is 1 bit of skin for every 13,333 bits of ' +
    'inside, and the middle of it holds nothing at all. The sim holds the rest of the preview for tomorrow, ' +
    'because the lesson only gets this far.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Mango size: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Mango size: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._cell = new Cell();
    this._u = 0;
    this._pick = null;
    this._pickedAt = 0;
    this._drag = null;
    this._pop = -1;
    this._seen = false;
  }

  enter(stage) {
    this._cell = new Cell();
    this._cell.r = R_REAL;
    this._cell.runT = -1;
    this._u = 0;
    this._pick = null;
    this._seen = false;
    this._pop = -1;
    // The nails beat has to open on the result, not on an untouched dial.
    if (stage === S_NAILS) {
      this._turnTo(1);
      this._cell.runT = RUN_S;
      this._pop = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  getControlValue(id) { return id === 'on' ? this._u : undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') this._turnTo(id === 'on' ? 1 : 0);
    this.requestUiUpdate?.();
  }

  // -- The dial ----------------------------------------------------------------

  _turnTo(u) {
    this._u = Math.max(0, Math.min(1, u));
    this.mode = this._u > 0.5 ? 'on' : 'off';
    this._cell.setR(uToR(this._u), R_MANGO);
  }

  /** A tap on the dial's two stops, or on one of the prediction chips. */
  pointerDown(p) {
    if (this.stage === S_SETUP) {
      const hit = this._pickAt(p);
      if (hit) { this._pick = hit; this._pickedAt = this.clock; }
      return;
    }
    const dx = p.x - DIAL.x, dy = p.y - DIAL.y;
    if (dx * dx + dy * dy <= (DIAL.r + 14) * (DIAL.r + 14)) {
      this._drag = { x: p.x - DIAL.x, y: p.y - DIAL.y };
      this._turnFromDrag(p);
    }
  }

  pointerMove(p) {
    if (this._drag) this._turnFromDrag(p);
    return false;
  }

  pointerUp() { this._drag = null; }

  _turnFromDrag(p) {
    const a = Math.atan2(p.y - DIAL.y, p.x - DIAL.x);          // -pi..pi
    const lo = -Math.PI * 0.22, hi = Math.PI * 0.22;          // the dial's gap
    const span = (Math.PI * 1.56);
    const wrapped = a > hi ? a - Math.PI * 2 : a;              // into -pi..pi
    const u = Math.max(0, Math.min(1, (wrapped - lo) / span));
    if (Math.abs(u - this._u) > 0.002) this._turnTo(u);
  }

  _pickAt(p) {
    if (p.y < PICK_Y - 22 || p.y > PICK_Y + 22) return null;
    let x = 0;
    for (const pick of PICKS) {
      const w = 24 + pick.text.length * 15 * 0.55;
      if (p.x >= x - 6 && p.x <= x + w + 6) return pick.key;
      x += w + 12;
    }
    return null;
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._pop >= 0 && this._pop < POOL) this._pop = Math.min(POOL, this._pop + d);
    this._cell.step(d);
    // The one celebratory moment: the learner turned the dial to a mango AND
    // had already said the middle would go out.
    if (!this._seen && this._u > 0.97 && this._pick) {
      this._seen = true;
      if (this._pick === 'dark') { this._pop = 0; this.celebrate(STAGE.x, 64, 40); }
    }
  }

  busy() { return this._cell.busy || (this._pop >= 0 && this._pop < POOL); }

  // -- Draw --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t, SHELF, null, { sprout: 0, book: 0 });
    const R = drawnR(this._u);
    this._cell.draw(ctx, c, t, { x: STAGE.x, y: STAGE.y, forceR: R });
    drawMango(ctx, c, MANGO.x, MANGO.y, R, t);
    drawKabir(ctx, c, 62, SHELF + 4, 0.5, this._mood(t), t);
    drawScaleBar(ctx, c, 112, 404, this._cell.box(0, 1, R).s, this._cell.r);
    this._states(ctx, c);
    if (this.stage === S_SETUP) this._setup(ctx, c, t);
    else { this._result(ctx, c, t); this._dial(ctx, c, t); }
    this._take(ctx, c, t);
  }

  _mood(t) {
    if (this.stage === S_SETUP) return 'think';
    if (this._u < 0.15) return 'proud';
    if (this._seen) return this._pick === 'dark' ? 'think' : 'oops';
    return this._cell.fed() ? 'proud' : 'oops';
  }

  _states(ctx, c) {
    const r = this._cell.r;
    pill(ctx, c, this._u < 0.02 ? 'a real cell' : this._u > 0.97 ? 'a mango' : 'growing it', 16, 30,
      { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, `r = ${fmtR(r)}`, 172, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'same volume, drawn to one size', 664, 30, { bg: c.s2, size: 14, align: 'right' });
  }

  _setup(ctx, c, t) {
    pill(ctx, c, 'predict: the middle of a mango-sized cell', 340, ASK_Y, { bg: c.warning, size: 16 });
    if (this._pick) {
      const pick = PICKS.find((p) => p.key === this._pick);
      const p2 = popAt(this.clock - this._pickedAt, 0);
      pill(ctx, c, `Kabir says: ${pick.text}`, 340, SUB_Y, { bg: c.accent, size: 14, ...(p2 || {}) });
    } else {
      pill(ctx, c, 'tap one to commit', 340, SUB_Y, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    this._pickRow(ctx, c, false);
    drawDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, 0, { locked: true });
    pill(ctx, c, 'the dial is locked', DIAL.x, DIAL.y + DIAL.r + 20, { bg: c.labelMuted, size: 14 });
  }

  _pickRow(ctx, c, marked) {
    let x = 0;
    for (const pick of PICKS) {
      const w = 24 + pick.text.length * 15 * 0.55;
      if (x === 0) x = 20 + (660 - (3 * w + 24)) / 2;        // centre the row
      const mine = this._pick === pick.key;
      pill(ctx, c, pick.text, x, PICK_Y, {
        bg: mine ? c.accent : c.labelMuted, size: 15, align: 'left',
      });
      if (mine) mark(ctx, c, x + w - 11, PICK_Y, marked && pick.key === 'dark', 10);
      x += w + 12;
    }
  }

  _result(ctx, c, t) {
    const fed = this._cell.fed();
    if (this._u < 0.02) {
      pill(ctx, c, 'turn the dial', 340, ASK_Y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, 'it grows to a mango on the other stop', 340, SUB_Y, { bg: c.labelMuted, size: 14 });
      this._pickRow(ctx, c, false);
      return;
    }
    const r = this._cell.r;
    pill(ctx, c, `the middle: ${fed ? `${fmtPct(centreSupply('ball', r))} left` : 'nothing'}`, 340, ASK_Y,
      { bg: fed ? c.good : c.bad, size: 16 });
    if (this._u > 0.9) {
      pill(ctx, c, 'held for tomorrow', 340, SUB_Y, { bg: c.labelMuted, size: 15 });
    } else {
      pill(ctx, c, 'the mango is still catching up', 340, SUB_Y, { bg: c.labelMuted, size: 14 });
    }
    this._pickRow(ctx, c, this._seen);
  }

  _dial(ctx, c, t) {
    drawDial(ctx, c, DIAL.x, DIAL.y, DIAL.r, this._u, { markAt: 1 });
  }

  /** The mango's own numbers, once the dial has been turned. */
  _take(ctx, c, t) {
    const rows = [];
    if (this._u > 0.9) {
      const r = this._cell.r;
      const v = volume(r), a = areaOf('ball', r);
      rows.push([`walk: ${fmtR(half('ball', r))}`, c.labelMuted]);
      rows.push([`${fmtRatio(v / a)} inside per skin`, c.warning]);
      rows.push(['held for tomorrow', c.s5]);
    } else {
      rows.push(['the dial is the whole what-if', c.accent]);
    }
    let x = 20, y = 500;
    for (const [txt, bg] of rows) {
      const w = 24 + txt.length * 15 * 0.55;
      if (x + w > 664) { x = 20; y = 502; }
      const p = popAt(this._u > 0.9 ? (this._pop >= 0 ? this._pop : this.age) : this.age, 0.15);
      x += pill(ctx, c, txt, x, y, { bg, size: 15, align: 'left', ...(p || {}) }).w + 12;
    }
  }
}
