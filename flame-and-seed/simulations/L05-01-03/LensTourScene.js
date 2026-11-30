/**
 * LensTourScene - blk-l05-01-03-s02 (observe). The brass Lens is inside one
 * root cell: a cellulose fence, the cell's own bilayer, and the rooms inside.
 * The learner probes each room the paragraph names and reads its pH, its
 * temperature, its light and what it is full of; the leaf cell has one room the
 * root cell does not.
 *
 * Beats (splitSteps() counts 7):
 *   0 Lens      - the cell is drawn 1000x too big, the rooms are false-coloured
 *                 (only the green one is really green), the probes stand in for
 *                 measurements, and the drift is real but slowed.
 *   1 Open room - probe the big open room the others float in: pH 7.2, water thick
 *                 with proteins and sugars.
 *   2 Acid bag  - probe the small round bag: pH 5, cutters and worn-out bits.
 *   3 Workshop  - probe the folded floor with grains on it and count the protein
 *                 chains it makes (eight, one every 0.6 s).
 *   4 Power     - probe the bean with folds: 25.6 C, against 25.0 C everywhere
 *                 else, and ATP recharging inside it.
 *   5 Leaf cell - switch to the leaf cell, then probe the green panel with a
 *                 light meter: full light, sugar out.
 *   6 Kernel    - probe the kernel, the round room with the DNA tape coiled inside.
 *
 * Canvas: molecules drift and bump, the workshop floor's chains grow and fold,
 * ATP coins drift out of the power plant and light falls on the green panel are
 * all continuous motion, and the cell is never still - which is the truth the
 * Lens card promises. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawClockIcon, drawCard, pill, popAt } from '../shared/StoryKit.js';
import {
  CELL, ROOM, TOUR, roomAt, roomCol, drawCell, Drift, FloorRun,
  PH_ACID, CHAINS, CHAIN_S,
  rule, cardText, chipW, leader,
} from './CellKit.js';

const S_LENS = 0, S_OPEN = 1, S_ACID = 2, S_FLOOR = 3, S_POWER = 4, S_GREEN = 5, S_KERNEL = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_OPEN, dwellMs: null }],
  [{ idx: S_ACID, dwellMs: null }],
  [{ idx: S_FLOOR, dwellMs: null }],
  [{ idx: S_POWER, dwellMs: null }],
  [{ idx: S_GREEN, dwellMs: null }],
  [{ idx: S_KERNEL, dwellMs: null }],
];

/** The room each beat is about, and the meter that beat needs first. */
const BEAT = {
  [S_OPEN]: { id: 'open', meter: 'ph' },
  [S_ACID]: { id: 'acid', meter: 'ph' },
  [S_FLOOR]: { id: 'floor', meter: 'count' },
  [S_POWER]: { id: 'power', meter: 'temp' },
  [S_GREEN]: { id: 'green', meter: 'light' },
  [S_KERNEL]: { id: 'kernel', meter: 'ph' },
};

/**
 * What the hint chip asks for, per beat. It names the meter the beat wants as
 * well as the room, because the control bar cannot be trusted to show a select
 * the scene has moved itself: the words here match the meter pill the read card
 * puts in its own top right, so the two always agree even if the bar does not.
 */
const HINT = {
  [S_OPEN]: 'pH: tap the water',
  [S_ACID]: 'pH: tap the acid bag',
  [S_FLOOR]: 'count: tap the floor',
  [S_POWER]: 'temp: tap the power plant',
  [S_KERNEL]: 'pH: tap the kernel',
  [S_GREEN]: 'switch to the leaf cell',
};

const METERS = [
  { id: 'ph', label: 'pH meter', short: 'pH', caption: 'pH' },
  { id: 'temp', label: 'thermometer', short: 'temp', caption: 'temperature' },
  { id: 'light', label: 'light meter', short: 'light', caption: 'light meter' },
  { id: 'count', label: 'protein count', short: 'count', caption: 'chains made' },
];
const METER = Object.fromEntries(METERS.map((m) => [m.id, m]));

const LAY = {
  stripY: 40,
  cell: { x: 18, y: 76, w: 386, h: 420 },
  read: { x: 416, y: 76, w: 248, h: 230 },
  log: { x: 416, y: 318, w: 248, h: 178 },
  logCol: [428, 546],
  logRow: [388, 420, 452],
};

export class LensTourScene extends StoryScene {
  static CONTINUOUS = true;    // the cell is never still: molecules drift and bump on every beat
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A cut-away plant cell under the Lens, with a cellulose fence outside its own bilayer and five rooms ' +
    'inside. Probe each room to read it: the open room is pH 7.2 and full of water, proteins and sugars; ' +
    'the acid bag is pH 5 and full of cutters; the workshop floor makes eight protein chains, one every ' +
    '0.6 seconds; the power plant is 25.6 degrees against 25 everywhere else and recharges ATP; the leaf ' +
    'cell has a green panel that reads full light and makes sugar; and the kernel holds the DNA tape.';

  static CONTROLS = [
    {
      type: 'select', id: 'cell', label: 'Cell:', options: [
        { value: 'root', label: 'root cell' },
        { value: 'leaf', label: 'leaf cell' },
      ],
    },
    {
      type: 'select', id: 'meter', label: 'Probe with:', options: [
        { value: 'ph', label: 'pH meter' },
        { value: 'temp', label: 'thermometer' },
        { value: 'light', label: 'light meter' },
        { value: 'count', label: 'protein count' },
      ],
    },
    { type: 'button', id: 'probe', label: 'Probe this room' },
    { type: 'button', id: 'again', label: 'Run the floor again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._drift = new Drift({ seed: 4242 });
    this._floor = new FloorRun();
    this._reset();
  }

  _reset() {
    this._cell = 'root';
    this._meter = 'ph';
    this._read = null;
    this._readAge = -1;
    this._shownCount = 0;
    this._countAt = 0;
    this._probed = [];
    this._cheered = false;
    this._hover = null;
    this._drift.reset();
    this._floor.reset();
  }

  // -- The Lens honesty card -----------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rrBox(g, x - 15, y - 12, 30, 24, 8, c.s1);
          g.beginPath();
          g.arc(x - 4, y + 1, 5, 0, Math.PI * 2);
          g.fillStyle = c.s5;
          g.fill();
        },
        text: 'cell drawn 1000\u00d7 too big', sub: '0.1 mm across in life',
      },
      {
        icon: (g, x, y) => {
          rrBox(g, x - 16, y - 11, 15, 22, 5, c.s6);
          rrBox(g, x + 2, y - 11, 15, 22, 5, c.s3);
        },
        text: 'rooms false-coloured', sub: 'only the green one is green',
      },
      {
        icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: 'probes stand in for readings', sub: 'drift is real, and slowed',
      },
    ];
  }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    this._drift.reset();
    this._floor.reset();
    this._read = null;
    this._readAge = -1;
    this._shownCount = 0;
    this._probed = [];
    this._cheered = false;
    this._hover = null;
    this._cell = 'root';
    if (stage === S_GREEN) this._cell = 'leaf';
    this._meter = BEAT[stage]?.meter ?? 'ph';
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'again') return this.stage !== S_FLOOR;
    return false;
  }

  isControlDisabled() { return false; }

  getControlValue(id) {
    if (id === 'cell') return this._cell;
    if (id === 'meter') return this._meter;
    return undefined;
  }

  onControlChange(id, value) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'cell') {
      this._cell = value;
      if (this._read && ROOM[this._read.id]?.cell === value) { this._read = null; this._readAge = -1; }
    } else if (id === 'meter') this._meter = value;
    else if (id === 'probe') this._probe(this._focus());
    else if (id === 'again') this._floor.start();
    this.requestUiUpdate?.();
  }

  /** What the Probe button reads: the last room probed, else this beat's room. */
  _focus() {
    if (this._read) return this._read;
    const b = BEAT[this.stage];
    if (!b) return null;
    const r = ROOM[b.id];
    if (r.cell && r.cell !== this._cell) return null;
    return r;
  }

  _probe(r) {
    if (!r) return;
    if (r.cell && r.cell !== this._cell) return;
    this._read = r;
    this._readAge = 0;
    if (!this._probed.includes(r.id)) {
      this._probed.push(r.id);
      if (r.id === 'floor') {
        this._floor.start();
        this._meter = 'count';
      }
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: a tap on a room probes it ----------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const r = roomAt(p.x, p.y, this._cell);
    if (r) this._probe(r);
  }

  // -- Frame ---------------------------------------------------------------------

  update(d) {
    this._drift.step(d);
    this._floor.step(d);
    if (this._readAge >= 0) this._readAge = Math.min(1.4, this._readAge + d);
    // Hold the shown count between changes, so a live number is not a pile of
    // overlapping labels.
    if (this.clock - this._countAt > CHAIN_S * 0.8) {
      this._countAt = this.clock;
      this._shownCount = this._floor.made;
    }
    if (!this._cheered && this._probed.length >= TOUR.length) {
      this._cheered = true;
      this.celebrate(CELL.x + CELL.w / 2, 300, 30);
    }
  }

  busy() {
    return this._floor.running || (this._readAge >= 0 && this._readAge < 1.4);
  }

  // -- Drawing -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const hi = this._hover ?? this._focus()?.id;
    drawCell(ctx, c, {
      cell: this._cell, t, hi, drift: this._drift, floor: this._floor,
    });
    if (this.stage === S_LENS) return;          // the Lens card covers the rest
    this._tags(ctx, c, t);
    this._strip(ctx, c, t);
    this._readCard(ctx, c, t);
    this._logCard(ctx, c, t);
  }

  /** The probed room's name, in the open water, with a leader into the room. */
  _tags(ctx, c, t) {
    const r = this._read;
    if (!r) return;
    const p = popAt(this._readAge, 0.1);
    if (!p) return;
    const g = r.chip;
    if (g.to) leader(ctx, g.x + chipW(c, r.name, 15) / 2 - 22, g.y, g.to.x, g.to.y, c.accent, 0.75);
    pill(ctx, c, r.name, g.x, g.y, { bg: roomCol(c, r), size: 15, ...p });
  }

  _strip(ctx, c, t) {
    pill(ctx, c, this._cell === 'leaf' ? 'leaf cell' : 'root cell', 18, LAY.stripY, {
      bg: this._cell === 'leaf' ? c.s3 : c.s1, size: 15, align: 'left',
    });
    if (this._probed.length >= TOUR.length) {
      pill(ctx, c, `all ${TOUR.length} rooms read`, 404, LAY.stripY, { bg: c.good, size: 15, align: 'right' });
      return;
    }
    const beat = BEAT[this.stage];
    let hint = HINT[this.stage];
    if (this.stage === S_GREEN && this._cell === 'leaf') hint = 'light: tap the panel';
    if (beat && this._probed.includes(beat.id)) hint = null;
    if (!hint) return;
    pill(ctx, c, hint, 404, LAY.stripY, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _readCard(ctx, c, t) {
    const k = LAY.read;
    const x0 = k.x + 14, x1 = k.x + k.w - 14;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    const r = this._read;
    pill(ctx, c, 'the probe', x0, k.y + 22, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, METER[this._meter].short, x1, k.y + 22, { bg: c.s5, size: 14, align: 'right' });
    rule(ctx, c, x0, x1, k.y + 44);
    if (!r) {
      cardText(ctx, c, k.x + k.w / 2, k.y + 100, 'nothing read yet', { size: 16, align: 'center', col: c.labelMuted });
      cardText(ctx, c, k.x + k.w / 2, k.y + 130, 'tap a room in the cell', { size: 15, align: 'center', col: c.labelMuted });
      return;
    }
    const a = popAt(this._readAge, 0.05);
    if (a) pill(ctx, c, r.name, k.x + k.w / 2, k.y + 68, { bg: roomCol(c, r), size: 16, ...a });
    // the big reading, which is whatever meter the learner has plugged in
    const { big, cap, numeric } = this._reading(r);
    if (a) {
      const size = numeric ? 30 : 24;
      cardText(ctx, c, k.x + k.w / 2, k.y + 122, cap, { size: 14, align: 'center', col: c.labelMuted });
      cardText(ctx, c, k.x + k.w / 2, k.y + 100, big, { size, display: true, align: 'center', weight: 800 });
    }
    rule(ctx, c, x0, x1, k.y + 158);
    const rows = [
      ['pH', r.ph.toFixed(1)],
      ['temp', `${r.temp.toFixed(1)} \u00b0C`],
      ['light', r.light],
    ];
    rows.forEach(([label, val], i) => {
      const y = k.y + 180 + i * 24;
      const on = METER[this._meter].caption.startsWith(label);
      cardText(ctx, c, x0, y, label, { size: 15, col: on ? c.accent : c.labelMuted });
      cardText(ctx, c, x1, y, val, { size: 15, align: 'right', col: on ? c.label : c.labelMuted });
    });
  }

  /** The big number, from whichever meter is plugged in. */
  _reading(r) {
    if (this._meter === 'temp') {
      return { big: `${r.temp.toFixed(1)} \u00b0C`, cap: r.id === 'power' ? '0.6 \u00b0C above the rest' : 'temperature', numeric: false };
    }
    if (this._meter === 'light') {
      return { big: r.light, cap: r.id === 'green' ? 'red and blue in' : 'light meter', numeric: false };
    }
    if (this._meter === 'count') {
      const n = r.id === 'floor' ? this._shownCount : 0;
      return { big: String(n), cap: r.id === 'floor' ? `of ${CHAINS} this run` : 'chains made here', numeric: true };
    }
    return { big: r.ph.toFixed(1), cap: r.ph <= PH_ACID ? 'acid: cutters work' : 'pH of the water', numeric: true };
  }

  _logCard(ctx, c, t) {
    const k = LAY.log;
    const x0 = k.x + 14, x1 = k.x + k.w - 14;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, 'your probes', x0, k.y + 22, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, `${this._probed.length} of ${TOUR.length}`, x1, k.y + 22, {
      bg: this._probed.length >= TOUR.length ? c.good : c.labelMuted, size: 15, align: 'right',
    });
    rule(ctx, c, x0, x1, k.y + 44);
    // one line per room, in tour order: a filled dot and its name once it has
    // been read, an empty one and a muted name until then
    TOUR.forEach((id, i) => {
      const r = ROOM[id];
      const done = this._probed.includes(id);
      const x = LAY.logCol[i % 2];
      const y = k.y + 72 + Math.floor(i / 2) * 32;
      ctx.beginPath();
      ctx.arc(x + 5, y, 5, 0, Math.PI * 2);
      if (done) {
        ctx.fillStyle = roomCol(c, r);
        ctx.fill();
      } else {
        ctx.strokeStyle = c.labelMuted;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      cardText(ctx, c, x + 17, y, r.tag, {
        size: 14, weight: done ? 800 : 700, col: done ? c.label : c.labelMuted,
      });
    });
  }
}

function rrBox(g, x, y, w, h, r, col) {
  g.beginPath();
  if (typeof g.roundRect === 'function') g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
  g.fillStyle = col;
  g.fill();
}
