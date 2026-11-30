/**
 * LensTourScene-labelled - blk-l05-01-03-s03 (explain). The same cut-away cell,
 * played one paragraph at a time: the cell's own wall beside one room's wall,
 * with the bilayer cross-section under both; then the tour, one room at a time
 * with the chemistry that is sealed inside it; then the molecules themselves,
 * bumping at random, where a cutter takes apart what fits it and turns away what
 * does not; and finally all six names on the cell at once.
 *
 * Beats (splitSteps() counts 5):
 *   0 Same wall - the cell's own wall on the left, one room's wall on the right,
 *                  both drawn as the same bilayer, and a big cross-section under
 *                  them: two layers, heads out, tails in. A room like that is an
 *                  organelle, a little organ.
 *   1 The rooms - the six rooms, one at a time, each with its pH and what it is
 *                  full of. Next room steps the tour; a tap jumps straight to one.
 *                  Starts at the open room (rooms 1-3 of the prose).
 *   2 More rooms - the same tour, starting at the workshop floor (rooms 4-6).
 *   3 No boss   - molecules drift in from the left. One that fits the acid bag's
 *                  cutters is taken apart there; one that does not fit is turned
 *                  away and carries on. Nobody decides anything.
 *   4 Six names - all six rooms named on the cell at once, and the two sentences
 *                  that tie them together.
 *
 * Canvas: the drift, the caught molecule splitting and the drifting halves are
 * continuous motion, and the cell is never still. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, leader, mix, lighten } from '../shared/StoryKit.js';
import {
  CELL, ROOM, TOUR, roomAt, roomCol, drawCell, drawBeadRing, drawCutter, drawMolecule, Drift, CutRun,
  PH_ACID, T_POWER, rule, cardText, chipW,
} from './CellKit.js';

const S_WALL = 0, S_ROOMS = 1, S_ROOMS2 = 2, S_NOBOSS = 3, S_SUM = 4;
const TOUR_SPLIT = 3;      // beat 2 picks the tour up at the fourth room
const BEAT_STEP_MAP = [
  [{ idx: S_WALL, dwellMs: null }],
  [{ idx: S_ROOMS, dwellMs: null }],
  [{ idx: S_ROOMS2, dwellMs: null }],
  [{ idx: S_NOBOSS, dwellMs: null }],
  [{ idx: S_SUM, dwellMs: null }],
];

/** The chemistry the slide seals inside each room, as short chips. */
const CHEM = {
  open: { rows: ['pH 7.2', 'water, proteins, sugars'], note: 'most reactions run here' },
  kernel: { rows: ['the DNA tape', "not the atom's nucleus"], note: 'the room with the tape' },
  acid: { rows: [`pH ${PH_ACID.toFixed(1)}`, 'cutters, worn-out bits'], note: 'cutters work only in acid' },
  floor: { rows: ['new protein chains', 'folded, then shipped'], note: 'grains on the fold' },
  power: { rows: ['sugar in, ATP out', `${T_POWER.toFixed(1)} \u00b0C, two membranes`], note: 'the power plant' },
  green: { rows: ['light in, sugar out', 'two membranes'], note: 'in the leaf cell only' },
};

const LAY = {
  stripY: 40,
  card: { x: 416, y: 76, w: 248, h: 224 },
  below: { x: 416, y: 314, w: 248, h: 182 },
  dotsY: 348,
};

export class LensTourSceneLabelled extends StoryScene {
  static CONTINUOUS = true;    // the cell is never still, and on the third beat the bumping IS the point
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives no Lens card for this slide
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'The same plant cell as the tour, played one paragraph at a time. First the cell\u2019s own wall beside an ' +
    'inner room\u2019s wall: both are the same two-layer membrane, and a room like that is an organelle, a little ' +
    'organ. Then the six rooms one at a time, each with what is sealed inside: the open room at pH 7.2, the acid ' +
    'bag at pH 5 full of cutters, the workshop floor making protein chains, the power plant at 25.6 degrees, the ' +
    'green panel in the leaf cell, and the kernel holding the DNA tape. Then molecules bumping at random, where a ' +
    'cutter takes apart the one that fits it and turns away the one that does not. Nobody is in charge; shape ' +
    'decides what happens where.';

  static CONTROLS = [
    {
      type: 'select', id: 'inside', label: 'Inner room:', options: [
        { value: 'acid', label: 'the acid bag' },
        { value: 'power', label: 'the power plant' },
      ],
    },
    { type: 'button', id: 'next', label: 'Next room' },
    { type: 'button', id: 'send', label: 'Send one in' },
  ];

  constructor(container, config) {
    super(container, config);
    this._drift = new Drift({ seed: 4242 });
    this._cut = new CutRun({ gate: ROOM.acid.at, gap: 0.9, avoid: [ROOM.kernel, ROOM.floor, ROOM.power] });
    this._drift.reset();
    this._cut.reset();
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._drift.reset();
    this._cut.reset();
    this._inside = 'acid';
    this._step = stage === S_ROOMS2 ? TOUR_SPLIT : 0;
    this._sumAge = -1;
    this._cheered = false;
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'inside') return this.stage !== S_WALL;
    if (id === 'next') return !this._tour();
    if (id === 'send') return this.stage !== S_NOBOSS;
    return false;
  }

  isControlDisabled() { return false; }

  getControlValue(id) { return id === 'inside' ? this._inside : undefined; }

  onControlChange(id, value) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'inside') this._inside = value;
    else if (id === 'next') this._step = (this._step + 1) % TOUR.length;
    else if (id === 'send') this._cut.send(this._cut.rnd() < 0.5);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._tour()) {
      const r = roomAt(p.x, p.y, this._cellHere());
      if (r && r.kind !== 'space') this._step = TOUR.indexOf(r.id);
      return;
    }
    if (this.stage === S_NOBOSS) this._cut.send(this._cut.rnd() < 0.5);
  }

  /** True on either tour beat. */
  _tour() { return this.stage === S_ROOMS || this.stage === S_ROOMS2; }

  /** The cell the tour is looking at: the leaf cell has the green panel in it. */
  _cellHere() {
    return this._step === TOUR.indexOf('green') ? 'leaf' : 'root';
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    this._drift.step(d);
    if (this.stage === S_NOBOSS) this._cut.step(d);
    if (this.stage === S_SUM && this._sumAge < 0) this._sumAge = 0;
    if (this._sumAge >= 0) this._sumAge = Math.min(6, this._sumAge + d);
    if (!this._cheered && this._sumAge > 1.3) {
      this._cheered = true;
      this.celebrate(CELL.x + CELL.w / 2, 300, 26);
    }
  }

  busy() { return false; }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_WALL) { this._sameWall(ctx, c, t); this._strip(ctx, c, t); return; }
    const id = TOUR[this._step];
    drawCell(ctx, c, {
      cell: this.stage === S_SUM ? 'leaf' : this._cellHere(), t,
      hi: this.stage === S_SUM ? null : id, drift: this._drift,
    });
    if (this.stage === S_NOBOSS) {
      this._cut.draw(ctx, c);
      this._outcome(ctx, c, t);
    } else if (this.stage === S_SUM) {
      TOUR.forEach((rid, i) => this._nameChip(ctx, c, ROOM[rid], 0.25 + i * 0.22));
    } else {
      this._nameChip(ctx, c, ROOM[id], 0.15);
    }
    this._card(ctx, c, t);
    this._below(ctx, c, t);
    this._strip(ctx, c, t);
  }

  _strip(ctx, c, t) {
    const topic = {
      [S_WALL]: 'a room is a bubble',
      [S_ROOMS]: 'six rooms',
      [S_ROOMS2]: 'six rooms',
      [S_NOBOSS]: 'they bump at random',
      [S_SUM]: 'shape decides where',
    }[this.stage];
    pill(ctx, c, topic, 18, LAY.stripY, { bg: c.s5, size: 15, align: 'left' });
    if (this._tour()) {
      pill(ctx, c, 'tap a room', 404, LAY.stripY, { bg: c.accent, size: 15, align: 'right' });
    }
  }

  // -- Beat 0: the same wall, twice ----------------------------------------------

  _sameWall(ctx, c, t) {
    const r = ROOM[this._inside];
    // the cell's own wall on the left, one inner room on the right, and the very
    // same beads around both: that is the whole paragraph
    const cell = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      cell.push({ x: 170 + Math.cos(a) * 150, y: 250 + Math.sin(a) * 150 });
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(170, 250, 146, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.2);
    ctx.fill();
    ctx.restore();
    drawBeadRing(ctx, c, cell, { gap: 12, th: 5, hr: 2.8 });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      drawMolecule(ctx, c, {
        x: 170 + Math.cos(a + t * 0.06) * (34 + (i % 3) * 30),
        y: 250 + Math.sin(a * 1.7 + t * 0.05) * (28 + (i % 4) * 22),
        r: 4 + (i % 3), fits: i % 2 === 0, col: i % 3 ? 's2' : 's4', ph: i,
      }, { alpha: 0.95 });
    }
    pill(ctx, c, "the cell's own wall", 170, 152, { bg: c.accent, size: 15 });
    pill(ctx, c, 'pH 7.2 water inside', 170, 216, { bg: c.s1, size: 14 });

    const wall = [];
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      wall.push({ x: 540 + Math.cos(a) * 84, y: 236 + Math.sin(a) * 84 });
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(540, 236, 79, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c[r.col], 0.4);
    ctx.fill();
    ctx.restore();
    drawBeadRing(ctx, c, wall, { gap: 11, th: 4.6, hr: 2.6 });
    if (r.id === 'acid') {
      for (let i = 0; i < 3; i++) {
        const a = t * (0.4 + i * 0.15) + i * 2.1;
        drawCutter(ctx, c, 540 + Math.cos(a) * 46, 270 + Math.sin(a * 1.2) * 17, 9, t, { ph: i, col: c.warning });
      }
    } else {
      // the power plant's folds, so the two rooms differ inside as well as out
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        for (let k = 0; k <= 12; k++) {
          const ang = (k / 12) * Math.PI - Math.PI / 2;
          const px = 540 + Math.cos(ang) * 52;
          const py = 236 + Math.sin(ang) * 40 + i * 20;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = lighten(c.flame, 0.4);
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.restore();
    }
    pill(ctx, c, r.name, 540, 112, { bg: roomCol(c, r), size: 15 });
    const chem = this._inside === 'acid' ? `pH ${PH_ACID.toFixed(1)} sealed in` : `${T_POWER.toFixed(1)} \u00b0C sealed in`;
    pill(ctx, c, chem, 540, 236, { bg: c.s5, size: 14 });

    // the claim between them, and the proof under them
    pill(ctx, c, 'same bilayer', 400, 100, { bg: c.warning, size: 15 });
    leader(ctx, 332, 112, 262, 132, c.warning, 0.6);
    leader(ctx, 468, 112, 480, 176, c.warning, 0.6);
    ctx.save();
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.16);
    rr2(ctx, 350, 386, 300, 68, 10);
    ctx.fill();
    ctx.restore();
    drawBeadRing(ctx, c, linePts(378, 420, 622, 420, 12), { gap: 10, th: 13, hr: 4 });
    cardText(ctx, c, 500, 374, 'heads out, tails in', { size: 14, align: 'center', col: c.labelMuted });
    pill(ctx, c, 'two layers, one wall', 500, 478, { bg: c.warning, size: 15 });
    pill(ctx, c, 'organelle: a little organ', 170, 478, { bg: c.good, size: 15 });
  }

  // -- The room's name, in the open water ----------------------------------------

  _nameChip(ctx, c, r, at = 0.15) {
    const p = popAt(this.age, at);
    if (!p) return;
    const g = r.chip;
    if (g.to) leader(ctx, g.x + chipW(c, r.name, 15) / 2 - 22, g.y, g.to.x, g.to.y, c.accent, 0.7);
    pill(ctx, c, r.name, g.x, g.y, { bg: roomCol(c, r), size: 15, ...p });
  }

  // -- Beat 2: what the cutters do ------------------------------------------------

  _outcome(ctx, c, t) {
    const bag = ROOM.acid;
    pill(ctx, c, 'cut here', bag.at.x, bag.at.y - 58, { bg: c.s6, size: 14 });
    pill(ctx, c, 'passes by', bag.at.x + 44, bag.at.y + 94, { bg: c.good, size: 14 });
  }

  // -- The right-hand card -------------------------------------------------------

  _card(ctx, c, t) {
    const k = LAY.card;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    const x0 = k.x + 14, x1 = k.x + k.w - 14;
    let title = 'the rooms';
    let id = TOUR[this._step];
    if (this.stage === S_WALL) { title = 'a room inside'; id = this._inside; }
    if (this.stage === S_NOBOSS) { title = 'no boss'; id = 'noboss'; }
    pill(ctx, c, title, x0, k.y + 22, { bg: c.accent, size: 15, align: 'left' });
    rule(ctx, c, x0, x1, k.y + 44);
    if (id === 'noboss') {
      cardText(ctx, c, k.x + k.w / 2, k.y + 86, 'they bump at random', { size: 16, align: 'center' });
      cardText(ctx, c, k.x + k.w / 2, k.y + 116, 'shape decides what sticks', { size: 15, align: 'center', col: c.labelMuted });
      cardText(ctx, c, k.x + k.w / 2, k.y + 146, 'nothing tells them where to go', { size: 14, align: 'center', col: c.labelMuted });
      return;
    }
    if (this.stage === S_SUM) {
      // the whole tour as an index, one name per row, in its own room colour
      TOUR.forEach((rid, i) => {
        const r = ROOM[rid];
        const y = k.y + 68 + i * 28;
        ctx.beginPath();
        ctx.arc(x0 + 5, y, 5, 0, Math.PI * 2);
        ctx.fillStyle = roomCol(c, r);
        ctx.fill();
        cardText(ctx, c, x0 + 17, y, r.name, { size: 14, weight: 800 });
      });
      return;
    }
    const r = ROOM[id];
    const chem = CHEM[id];
    pill(ctx, c, r.name, k.x + k.w / 2, k.y + 72, { bg: roomCol(c, r), size: 16 });
    chem.rows.forEach((row, i) => {
      pill(ctx, c, row, k.x + k.w / 2, k.y + 112 + i * 34, { bg: i ? c[r.col] : c.s5, size: 15 });
    });
    cardText(ctx, c, k.x + k.w / 2, k.y + 196, chem.note, { size: 14, align: 'center', col: c.labelMuted });
  }

  /** Under the card: the tour's position, and the two sentences that close it. */
  _below(ctx, c, t) {
    const k = LAY.below;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    const x0 = k.x + 14;
    if (this._tour()) {
      TOUR.forEach((id, i) => {
        const r = ROOM[id];
        const on = i === this._step;
        const x = x0 + 18 + i * 36;
        ctx.beginPath();
        ctx.arc(x, LAY.dotsY, on ? 8 : 5, 0, Math.PI * 2);
        ctx.fillStyle = roomCol(c, r);
        ctx.fill();
        if (on) {
          ctx.beginPath();
          ctx.arc(x, LAY.dotsY, 12, 0, Math.PI * 2);
          ctx.strokeStyle = c[r.col];
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      });
      cardText(ctx, c, k.x + k.w / 2, LAY.dotsY + 44, 'six rooms, one wall each', { size: 14, align: 'center', col: c.labelMuted });
      cardText(ctx, c, k.x + k.w / 2, LAY.dotsY + 72, 'different chemistry inside', { size: 15, align: 'center' });
      return;
    }
    if (this.stage === S_NOBOSS) {
      // A tally of what the cutters have done, as dots: no number pile-up. But
      // five dots is a cap, and a row of five that never changes reads as
      // "nothing more is happening", which is the opposite of this beat. So the
      // dots stay the dots and the true count is printed beside them.
      cardText(ctx, c, x0, LAY.dotsY + 4, 'taken apart', { size: 14 });
      tally(ctx, c, x0 + 122, LAY.dotsY + 4, this._cut.cut, c.bad);
      count(ctx, c, k.x + k.w - 14, LAY.dotsY + 4, this._cut.cut);
      cardText(ctx, c, x0, LAY.dotsY + 44, 'passed by', { size: 14, col: c.labelMuted });
      tally(ctx, c, x0 + 122, LAY.dotsY + 44, this._cut.passed, c.good);
      count(ctx, c, k.x + k.w - 14, LAY.dotsY + 44, this._cut.passed);
      return;
    }
    if (this.stage === S_WALL) {
      cardText(ctx, c, k.x + k.w / 2, LAY.dotsY + 8, 'a room is a bubble', { size: 15, align: 'center' });
      cardText(ctx, c, k.x + k.w / 2, LAY.dotsY + 34, 'of the same wall', { size: 15, align: 'center' });
      cardText(ctx, c, k.x + k.w / 2, LAY.dotsY + 60, 'an organelle:', { size: 15, align: 'center', col: c.labelMuted });
      cardText(ctx, c, k.x + k.w / 2, LAY.dotsY + 86, 'a little organ', { size: 15, align: 'center', col: c.labelMuted });
      return;
    }
    // the closing beat
    cardText(ctx, c, k.x + k.w / 2, LAY.dotsY + 8, 'six rooms,', { size: 16, align: 'center' });
    cardText(ctx, c, k.x + k.w / 2, LAY.dotsY + 36, 'one wall each', { size: 16, align: 'center' });
    cardText(ctx, c, k.x + k.w / 2, LAY.dotsY + 68, 'nobody is in charge', { size: 15, align: 'center', col: c.labelMuted });
    cardText(ctx, c, k.x + k.w / 2, LAY.dotsY + 94, 'shape decides where', { size: 15, align: 'center', col: c.labelMuted });
  }
}

/** Five dots, and a cap: the count beside them is the number that keeps rising. */
function tally(ctx, c, x, y, n, col) {
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 13, y, 4.5, 0, Math.PI * 2);
    if (i < Math.min(5, n)) {
      ctx.fillStyle = col;
      ctx.fill();
    } else {
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

/** How many have really happened, so the five dots are read as a cap. */
function count(ctx, c, x, y, n) {
  cardText(ctx, c, x, y, String(n), { size: 15, align: 'right', weight: 800 });
}

function rr2(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function linePts(x0, y0, x1, y1, n) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push({ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n });
  return out;
}
