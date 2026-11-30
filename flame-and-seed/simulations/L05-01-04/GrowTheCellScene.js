/**
 * GrowTheCellScene - blk-l05-01-04-s02 (observe). Grow one cell from a radius
 * of 1 um to 200 um and read four numbers off it: surface, volume, how much
 * inside there is per bit of skin, and how much supply is left standing at the
 * very middle. Run the burn and watch the front walk in from the skin: every
 * dot it reaches flashes out, and the dots it cannot reach never light at all.
 * The hunt on the fourth beat is the whole lesson - there is a largest radius
 * at which the middle stays fed, and it is a tenth of a millimetre.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lens    - a sphere; supply walks in from the skin; burning is dots going
 *               out everywhere; the numbers are exact for a sphere.
 *   1 One     - radius 1 um. Only the middle's own reading is on the cards.
 *               Run the burn; read what reaches the centre.
 *   2 Two     - radius 2 um. Surface, volume and the middle all lit up.
 *   3 Ten     - radius 10 um. All four cards; the middle is still fed, on a
 *               tenth of the skin it started with.
 *   4 Find    - hunt with the radius slider for the largest fed radius. The
 *               discovery is the finding, not the pressing.
 *   5 Shape   - radius 100 um, flattened to a disc of the SAME volume, then
 *               folded into ridges. The volume card does not move; the middle
 *               card does.
 *
 * Canvas: the supply dots walking in and going out is the whole point, and a
 * rotating dial of a hundred shapes will not read on a phone; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawCard, rr, mix, pill, popAt, font, darken } from '../shared/StoryKit.js';
import {
  Cell, R_MAX, R_REAL, R_STAR, SHAPES,
  areaOf, volume, half, unsupplied, shapeOptions,
  fmtR, fmtArea, fmtVol, fmtPct, fmtMult, fmtRatio,
  drawBench, drawScaleBar,
} from './GrowCellKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_LENS = 0, S_ONE = 1, S_TWO = 2, S_TEN = 3, S_FIND = 4, S_SHAPE = 5;

/** The radius each beat lands on, so every beat reads right when reached cold. */
const BEAT_R = { 0: 1, 1: 1, 2: 2, 3: 10, 4: 10, 5: R_STAR };
/** Which readouts the beat's own paragraph names: those cards get lit. */
const BEAT_HOT = { 1: [3], 2: [0, 1, 3], 3: [0, 1, 2, 3], 4: [3], 5: [0, 1, 3] };

const CELL = { x: 176, y: 204, maxFoot: 150 };
const FIELD = { x: 176, y: 204, r: 162 };
const COL = { x: 366, w: 300 };
const CARD_Y = [44, 124, 204, 284];
const CARD_H = 74;
const SHELF = 424;
const LOGBOX = { x: 14, y: 440, w: 396, h: 76 };
const POOL = 0.7;              // s: a discovery chip's pop, then it settles

export class GrowTheCellScene extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'One cell, drawn as a sphere, with food and oxygen drawn as dots walking in from the skin and burning away ' +
    'everywhere. At a radius of 1 micrometre the surface is 12.6 square micrometres, the volume 4.2 cubic ' +
    'micrometres and the middle holds 100 percent of the supply outside. At 2 micrometres the surface is four ' +
    'times as big and the volume eight times, so there is twice as much inside per bit of skin, and the middle ' +
    'still holds 100 percent. At 10 micrometres the skin per bit of inside is a tenth of what it was and the ' +
    'middle still holds 97 percent. Past a radius of 100 micrometres, a tenth of a millimetre, the middle cannot ' +
    'be fed at all: at 200 micrometres it holds 0.6 percent. That is the largest radius at which the centre stays ' +
    'fed. Flatten the same volume into a disc and the middle holds 49 percent; fold its skin into ridges and it ' +
    'holds 75 percent, with the volume unchanged.';

  static CONTROLS = [
    { type: 'slider', id: 'r', label: 'Radius', min: 1, max: R_MAX, step: 1, value: 1, suffix: ' µm' },
    { type: 'button', id: 'grow', label: 'Grow it' },
    { type: 'button', id: 'run', label: 'Run the burn' },
    { type: 'select', id: 'shape', label: 'Shape:', options: shapeOptions() },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new Cell();
    this._log = [];
    this._pop = -1;          // < 0 no discovery pop; else 0..POOL, then still
    this._found = false;
    this._folded = false;
    this._ranOnce = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = mix(c.bgSurface, c.s5, 0.4); g.fill();
          g.strokeStyle = c.s5; g.lineWidth = 2.5; g.stroke();
          for (const [dx, dy] of [[-6, -5], [1, 6], [6, -1]]) {
            g.beginPath(); g.arc(x + dx, y + dy, 2.6, 0, Math.PI * 2); g.fillStyle = c.water; g.fill();
          }
        },
        text: 'supply walks in from the skin', sub: 'the random walk',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 3, 10, 0, Math.PI * 2); g.fillStyle = darken(c.s1, 0.4); g.fill();
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke();
        },
        text: 'burning: dots vanish', sub: 'wherever the dots are',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 17, y - 10, 34, 20, 6);
          g.fillStyle = c.labelMuted; g.fill();
          g.fillStyle = c.bgDeep;
          g.font = font(c, 800, 12);
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('r2', x, y);
        },
        text: 'the numbers are exact for a sphere', sub: 'the walk is sped up; sizes compressed',
      },
    ];
  }

  enter(stage) {
    const r = BEAT_R[stage] ?? R_REAL;
    this._cell = new Cell();
    this._cell.r = r;
    this._cell.runT = -1;
    if (stage === S_SHAPE) {
      this._cell.shape = 'disc';
      this._cell.flat = 1;
      this._cell.wantFlat = 1;
    }
    this._pop = -1;
    this._found = false;
    this._folded = false;
    this._ranOnce = false;
    this._log = [`${fmtR(r)}: the middle ${fmtPct(this._cell.centre())}`];
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'shape') return this.stage !== S_SHAPE;
    if (this.stage === S_ONE) return id !== 'run';
    if (id === 'grow' && this.stage === S_FIND) return true;
    return false;
  }

  isControlDisabled(id) {
    const f = this._cell.front;
    return id === 'run' && f >= 0 && f < 1;
  }

  getControlValue(id) {
    if (id === 'r') return this._cell.r;
    if (id === 'shape') return this._cell.shape;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'r') this._cell.setR(Number(value));
    else if (id === 'grow') this._cell.grow();
    else if (id === 'run') { this._cell.startRun(); this._ranOnce = true; }
    else if (id === 'shape') this._cell.setShape(value);
    this.requestUiUpdate?.();
  }

  /** A tap on the cell itself runs the burn, like the button does. */
  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const dx = p.x - CELL.x, dy = p.y - CELL.y;
    const box = this._cell.box(CELL.maxFoot);
    if ((dx * dx) / (box.hw * box.hw) + (dy * dy) / (box.hh * box.hh) > 1) return;
    this._cell.startRun();
    this._ranOnce = true;
  }

  // -- Frame ------------------------------------------------------------------

  update(d) {
    if (this._pop >= 0 && this._pop < POOL) this._pop = Math.min(POOL, this._pop + d);
    if (this._cell.step(d)) {
      const line = `${fmtR(this._cell.r)}: the middle ${fmtPct(this._cell.centre())}`;
      if (this._log[0] !== line) {
        this._log.unshift(line);
        if (this._log.length > 2) this._log.pop();
      }
      this.requestUiUpdate?.();
    }
    // The two discoveries, and only those: finding the limit, and fixing it.
    if (this.stage === S_FIND && !this._found && !this._cell.fed()) {
      this._found = true;
      this._pop = 0;
      this.celebrate(CELL.x, CELL.y, 32);
    }
    if (this.stage === S_SHAPE && !this._folded && this._cell.shape === 'folded' && this._cell.fed()) {
      this._folded = true;
      this._pop = 0;
      this.celebrate(CELL.x, CELL.y, 30);
    }
  }

  busy() {
    return this._cell.busy || (this._pop >= 0 && this._pop < POOL);
  }

  // -- Draw -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t, SHELF, FIELD);
    this._cell.draw(ctx, c, t, CELL);
    if (this.stage === S_LENS) return;
    this._states(ctx, c);
    drawScaleBar(ctx, c, 30, 384, this._cell.box(CELL.maxFoot).s, this._cell.r);
    this._cards(ctx, c);
    const un = unsupplied(this._cell.shape, this._cell.r);
    pill(ctx, c, `${fmtPct(un)} of the inside unsupplied`, 516, 388,
      { bg: un < 0.005 ? c.good : un < 0.5 ? c.warning : c.bad, size: 14 });
    this._verdict(ctx, c, t);
    this._logCard(ctx, c);
  }

  _states(ctx, c) {
    const k = this._cell, f = k.front;
    const fed = k.fed();
    pill(ctx, c, `r = ${fmtR(k.r)}`, 16, 30, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, fed ? 'the middle: fed' : 'the middle: starving', 170, 30,
      { bg: fed ? c.good : c.bad, size: 14, align: 'left' });
    const phase = f < 0 ? 'supply stored' : f < 1 ? 'burning' : 'supply spent';
    pill(ctx, c, phase, 664, 30, { bg: f >= 0 && f < 1 ? c.warning : c.labelMuted, size: 14, align: 'right' });
  }

  /** The four cards; the beat's own paragraph lights the ones it names. */
  _cards(ctx, c) {
    const hot = BEAT_HOT[this.stage] || [];
    const rows = this._readouts();
    rows.forEach((r, i) => {
      const y = CARD_Y[i];
      if (hot.includes(i)) {
        rr(ctx, COL.x - 5, y - 5, COL.w + 10, CARD_H + 10, 14);
        ctx.fillStyle = mix(c.bgDeep, c.accent, 0.32);
        ctx.fill();
      }
      drawCard(ctx, c, COL.x, y, COL.w, CARD_H);
      pill(ctx, c, r.label, COL.x + 12, y + 18, { bg: hot.includes(i) ? c.accent : c.s5, size: 14, align: 'left' });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 24, true);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.big, COL.x + COL.w - 12, y + 30);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.fillText(r.small, COL.x + 12, y + 56);
    });
  }

  _readouts() {
    const k = this._cell, r = k.r;
    const area = areaOf(k.shape, r), vol = volume(r);
    return [
      { label: 'surface', big: fmtMult(area / (4 * Math.PI)), small: fmtArea(area) },
      { label: 'volume', big: fmtMult(vol / ((4 / 3) * Math.PI)), small: fmtVol(vol) },
      { label: 'inside per skin', big: fmtMult((3 * vol) / area), small: `${fmtRatio(vol / area)} by volume` },
      { label: 'centre supply', big: fmtPct(k.centre()), small: `walk ${fmtR(half(k.shape, r))}` },
    ];
  }

  /** Two chips under the bench: what the beat has to say, and what to do. */
  _verdict(ctx, c, t) {
    const k = this._cell;
    let say = null, doIt = null;
    if (this.stage === S_ONE) {
      say = ['outside: full of supply', c.s1];
      doIt = this._ranOnce ? null : ['run the burn', c.accent];
    } else if (this.stage === S_TWO) {
      say = ['the middle is still fed', c.good];
      doIt = ['grow it yourself', c.accent];
    } else if (this.stage === S_TEN) {
      say = ['a tenth of the skin', c.warning];
      doIt = ['watch the middle', c.accent];
    } else if (this.stage === S_FIND) {
      if (this._found) {
        const p = popAt(this._pop, 0);
        say = [`largest fed: ${fmtR(R_STAR)}`, c.good, p];
        doIt = ['walk: 100x further', c.s5];
      } else {
        say = ['is there a limit?', c.warning];
        doIt = ['find the largest fed radius', c.accent];
      }
    } else {
      say = ['same volume', c.s5];
      doIt = k.shape === 'folded' ? [`the middle: ${fmtPct(k.centre())}`, c.good] : ['try the folded ridges', c.accent];
    }
    if (say) pill(ctx, c, say[0], 536, 458, { bg: say[1], size: 15, ...(say[2] || {}) });
    if (doIt) pill(ctx, c, doIt[0], 536, 496, { bg: doIt[1], size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _logCard(ctx, c) {
    const b = LOGBOX;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'your runs', b.x + 12, b.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(this._log[0] || '', b.x + 14, b.y + 44);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(`shape: ${SHAPES[this._cell.shape].label}, same volume`, b.x + 14, b.y + 66);
  }
}
