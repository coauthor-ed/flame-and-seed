/**
 * DaniellCellKit - the Daniell cell (1836) that L03-09-03 runs on: two beakers on
 * Ajji's bench, a zinc strip in zinc sulphate on the left, a copper strip in copper
 * sulphate on the right, a wire over the top through a load, and a paper strip
 * soaked in salt water joining the two liquids. One model (Cell) and one drawing
 * (drawCell) serve all three scenes in the folder, so the observe run, the labelled
 * replay and the bridgeless what-if are the same apparatus.
 *
 * Model numbers are this course's own: a Daniell cell reads 1.10 V; one mole of
 * electrons is 96 500 C and dissolves half a mole of zinc (32.69 g), so 0.00034 g
 * of zinc leaves the strip per coulomb and 0.00033 g of copper plates on per
 * coulomb. The lamp load draws 100 mA. Half a mole of Cu is 31.78 g, so the two
 * strips change mass within 3 per cent of each other.
 *
 * The load is drawn as a lamp, and is labelled one, because 1.10 V is not enough
 * for a red LED: a small bulb glows dimly on it, and the scene's own Lens card
 * says so out loud. The same naming is used in the previous lesson's bench, so
 * the two cells read as the same apparatus.
 *
 * Not a scene: no scene class is exported. Colours come from StoryKit's closed
 * palette only.
 */
import {
  W, H, pill, alpha, mix, lighten, darken, font, rr, ellipse, blob,
  sparkle, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import { drawBalance } from '../shared/LabKit.js';
import { drawStepHill, drawMarble } from '../shared/HillKit.js';

// -- The numbers -----------------------------------------------------------------

/** Volts a meter reads across a Daniell cell at a normal load. */
export const CELL_V = 1.10;
/** Coulombs in one mole of electrons. */
export const F_PER_MOL = 96500;
/** Zinc lost (g) per coulomb: half a mole of Zn (32.69 g) per mole of electrons. */
export const ZN_PER_C = 32.69 / F_PER_MOL;
/** Copper plated (g) per coulomb: half a mole of Cu (31.78 g) per mole of electrons. */
export const CU_PER_C = 31.78 / F_PER_MOL;
export const ZN_START_G = 3.0;
export const CU_START_G = 2.0;
/** Grams of zinc lost that count as "the strip is visibly eaten" (drawing only). */
const ZN_ERODE_G = 0.9;
const CU_PLATE_G = 0.8;
/** What one mole of electrons takes off the zinc strip. */
export const ZN_PER_MOL_G = 32.69;

/** The three loads the stub names. A bare wire shorts the cell: volts collapse. */
export const LOADS = {
  lamp: { label: 'lamp', amps: 0.10, volts: CELL_V },
  motor: { label: 'motor', amps: 0.04, volts: CELL_V },
  bare: { label: 'bare wire', amps: 0.90, volts: 0.30 },
};

/** The runs the slide asks for. play = wall seconds the run takes on screen. */
export const RUN = {
  minute: { label: '1 min', cellS: 60, play: 4 },
  ten: { label: '10 min', cellS: 600, play: 7 },
  long: { label: '6 h', cellS: 21600, play: 6 },
};

/** Charge that separates before a bridgeless cell stops: about 0.0001 C. */
export const BRIDGELESS_C = 0.00011;

/** The loads and the charge tiers the labelled scene's dials offer. */
export const FALLS = {
  steep: { label: 'steep: 1.5 V', v: 1.5, drop: 150 },
  cell: { label: 'this cell: 1.1 V', v: CELL_V, drop: 110 },
  gentle: { label: 'gentle: 0.6 V', v: 0.6, drop: 60 },
};
export const ELECTRONS = {
  few: { label: 'a few: 6 C', q: 6, dots: 3 },
  some: { label: 'some: 60 C', q: 60, dots: 7 },
  many: { label: 'a great many: 600 C', q: 600, dots: 16 },
};

// -- Where everything sits (680 x 520 design space) -------------------------------

export const LAY = {
  benchY: 396,
  beakerTop: 254, beakerH: 140, beakerW: 122,
  liquidTop: 272,
  lx: 104, rx: 302,              // beaker centres
  stripOut: 26,                  // the strips sit this far out from each centre
  stripTop: 226, stripBot: 370, stripW: 15,
  wireY: 112,
  loadX: 203,
  meterY: 178, meterW: 118, meterH: 58,
  bridgeY: 300, bridgeSag: 344,
  col: { x: 396, w: 268 },
  cardY: 24, logY: 190,
};

/** Ajji's balance, standing on the right of the bench. */
export const BAL = { x: 528, y: 396, s: 0.78 };
/** Where a strip lies while it is on the balance. */
export const BAL_REST = { x: BAL.x, y: BAL.y - 14 };

export const stripX = (side) => (side === 'zn' ? LAY.lx - LAY.stripOut : LAY.rx + LAY.stripOut);

// -- Formatting ------------------------------------------------------------------

export function fmtC(q) {
  if (q <= 0) return '0 C';
  if (q < 0.01) return `${q.toFixed(4)} C`;
  if (q < 10) return `${q.toFixed(1)} C`;
  if (q < 1000) return `${Math.round(q)} C`;
  return `${Math.round(q / 10) * 10} C`;
}

export function fmtJ(e) {
  if (e <= 0) return '0 J';
  if (e < 1) return `${e.toFixed(4)} J`;
  if (e < 10) return `${e.toFixed(1)} J`;
  if (e < 1000) return `${Math.round(e)} J`;
  return `${(e / 1000).toFixed(1)} kJ`;
}

/**
 * A mass in grams, dropping to milligrams below 0.1 g. One decimal of a gram is
 * too coarse for the small end of the charge dial: 6 C takes about 2 mg off the
 * zinc and puts about 2 mg onto the copper, and "0.0 g" for both would be a dead
 * readout on a strip that is visibly thinning.
 */
export function fmtG(g) {
  if (g <= 0) return '0 g';
  if (g < 0.1) return `${Math.round(g * 1000)} mg`;
  return `${g.toFixed(1)} g`;
}

/** The strip's weight in grams, as the balance shows it. */
export const znMass = (c) => ZN_START_G - c.Q * ZN_PER_C;
export const cuMass = (c) => CU_START_G + c.Q * CU_PER_C;

// -- The model --------------------------------------------------------------------

/**
 * The cell. Q is the charge that has passed in the wire; the strip masses and the
 * energy follow from it. A bridgeless cell is a separate case: the flash of charge
 * that separates before the liquid's own voltage stops it (brQ), far too little to
 * move a strip. `shown` is the held readout - refreshed about once a second while
 * a run lasts, and once when it ends - so a live number never flickers.
 */
export class Cell {
  constructor() { this.reset(); }

  reset() {
    this.cs = 0;            // cell-seconds run so far
    this.Q = 0;             // coulombs passed in the wire
    this.bridge = true;
    this.load = 'lamp';
    this.running = false;
    this.from = 0;
    this.target = 0;
    this.play = 1;
    this.runT = 0;
    this.glow = 1;          // how bright the load is, 0..1
    this.sep = 0;           // bridgeless charge separation, 0..1
    this.flash = 0;         // the first flicker, 0..1
    this.brQ = 0;           // bridgeless charge (C)
    this.done = false;
    this.shown = { q: 0, e: 0 };
    this.shownAt = 0;
    this.held = false;
  }

  /** Run on to `cellS` cell-seconds, taking `play` wall seconds. */
  run(cellS, play) {
    this.from = this.cs;
    this.target = cellS;
    this.play = Math.max(0.2, play);
    this.runT = 0;
    this.running = true;
    this.done = false;
  }

  /** Jump straight to a charge (the labelled scene's slider). */
  setCharge(q) {
    this.Q = Math.max(0, q);
    this.cs = this.Q / Math.max(0.01, LOADS[this.load].amps);
    this.from = this.cs;
    this.target = this.cs;
    this.running = false;
    this.done = true;
    this.hold();
  }

  pullBridge() {
    this.bridge = false;
    this.running = false;
    this.flash = 1;
    this.sep = 0;
  }

  putBridge() {
    this.bridge = true;
    this.sep = 0;
    this.flash = 0;
    this.brQ = 0;
    this.glow = 1;
  }

  get amps() { return this.bridge ? LOADS[this.load].amps : 0; }
  /**
   * What the meter reads. Pulling the bridge stops the current, not the push: a
   * high-resistance meter on a bridgeless cell still reads the cell's own volts,
   * because nothing is there to short it. Only the bare wire collapses the reading.
   */
  get volts() { return this.bridge ? LOADS[this.load].volts : CELL_V; }
  get charge() { return this.Q + this.brQ; }
  get energyJ() { return this.volts * this.charge; }
  get lit() { return this.bridge ? (this.load === 'bare' ? 0 : this.glow) : this.flash; }
  /** 0..1, how much of the zinc strip is gone (drawing only). */
  get znGone() { return Math.max(0, Math.min(1, (this.Q * ZN_PER_C) / ZN_ERODE_G)); }
  /** 0..1, how much copper has plated on (drawing only). */
  get cuOn() { return Math.max(0, Math.min(1, (this.Q * CU_PER_C) / CU_PLATE_G)); }

  /** Freeze the held readout. */
  hold() {
    this.shown = { q: this.charge, e: this.energyJ };
    this.shownAt = this.runT;
    this.held = true;
  }

  /** Advance by d wall seconds. Returns 'done' on the frame a run finishes. */
  step(d) {
    let ended = null;
    if (this.running) {
      this.runT += d;
      const k = Math.min(1, this.runT / this.play);
      const cs = this.from + (this.target - this.from) * k;
      this.Q += this.amps * (cs - this.cs);
      this.cs = cs;
      if (k >= 1) { this.running = false; this.done = true; ended = 'done'; }
    }
    if (!this.bridge) {
      this.flash = Math.max(0, this.flash - d / 0.4);
      this.sep = Math.min(1, this.sep + d * 3.4);
      this.brQ = BRIDGELESS_C * (1 - Math.exp(-this.sep * 3));
      this.glow = this.flash;
    }
    if (this.running && (!this.held || this.runT - this.shownAt >= 1)) this.hold();
    else if (!this.running && this.held) this.hold();
    return ended;
  }

  /** True while the bridgeless flicker is still settling. */
  get settling() { return !this.bridge && (this.flash > 0.02 || this.sep < 1); }
}

// -- The bench and the beakers ------------------------------------------------------

export function drawBench(ctx, c) {
  drawShelf(ctx, c, 8, 672, LAY.benchY);
  rr(ctx, 8, LAY.benchY + 16, 664, H - LAY.benchY - 16, 9);
  ctx.fillStyle = darken(c.wood, 0.42);
  ctx.fill();
  ctx.strokeStyle = darken(c.wood, 0.78);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const dx of [236, 448]) { ctx.moveTo(dx, LAY.benchY + 28); ctx.lineTo(dx, H - 10); }
  ctx.moveTo(8, LAY.benchY + 50); ctx.lineTo(672, LAY.benchY + 50);
  ctx.stroke();
}

function beakerPath(ctx, cx, top, w, h) {
  const tw = w / 2, bw = (w * 0.86) / 2, r = 14;
  ctx.beginPath();
  ctx.moveTo(cx - tw, top);
  ctx.lineTo(cx + tw, top);
  ctx.lineTo(cx + bw, top + h - r);
  ctx.quadraticCurveTo(cx + bw, top + h, cx + bw - r, top + h);
  ctx.lineTo(cx - bw + r, top + h);
  ctx.quadraticCurveTo(cx - bw, top + h, cx - bw, top + h - r);
  ctx.closePath();
}

/**
 * One beaker, cut away. o: { cx, liq, top, w, h, liqTop }
 * `liq` is the opaque solution colour (zinc sulphate is nearly colourless, copper
 * sulphate is blue and pales as the copper comes off).
 */
export function drawBeaker(ctx, c, o) {
  const top = o.top ?? LAY.beakerTop, w = o.w ?? LAY.beakerW, h = o.h ?? LAY.beakerH;
  const liq = o.liqTop ?? LAY.liquidTop;
  beakerPath(ctx, o.cx, top + 5, w, h);
  ctx.fillStyle = darken(mix(c.bgSurface, c.glass, 0.3), 0.45);
  ctx.fill();
  const tw = w / 2 - 5, bw = (w * 0.86) / 2 - 5;
  ctx.beginPath();
  ctx.moveTo(o.cx - tw, liq);
  ctx.lineTo(o.cx + tw, liq);
  ctx.lineTo(o.cx + bw, top + h - 10);
  ctx.lineTo(o.cx - bw, top + h - 10);
  ctx.closePath();
  ctx.fillStyle = o.liq;
  ctx.fill();
  ellipse(ctx, o.cx, liq, tw * 0.98, 8);
  ctx.fillStyle = lighten(o.liq, 0.3);
  ctx.fill();
  beakerPath(ctx, o.cx, top, w, h);
  ctx.fillStyle = alpha(c.glass, 0.1);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.stroke();
  // Rim, hatched: this is a cut-away, so the front wall is sectioned.
  ctx.strokeStyle = alpha(c.glass, 0.8);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(o.cx, top, tw, 9, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = alpha(c.glass, 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = -2; i <= 2; i++) {
    ctx.moveTo(o.cx + i * 16 - 6, top + 7);
    ctx.lineTo(o.cx + i * 16 + 4, top - 4);
  }
  ctx.stroke();
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.7);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(o.cx - tw + 10, top + 20);
  ctx.lineTo(o.cx - tw + 15, top + h - 36);
  ctx.stroke();
}

/** A metal strip in its beaker: flat fill, cushion below, highlight up one side. */
function drawStripBody(ctx, c, x, yTop, w, h, col, gone = 0) {
  rr(ctx, x - w / 2 + 2, yTop + 4, w, h, 5);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  const bw = w / 2 - gone * (w * 0.36);
  ctx.beginPath();
  ctx.moveTo(x - bw, yTop);
  ctx.lineTo(x + bw, yTop);
  ctx.lineTo(x + bw - gone * 6, yTop + h);
  if (gone > 0.02) {
    // An eaten edge: the zinc end goes ragged as it dissolves.
    for (let i = 5; i >= -5; i--) {
      const u = (i + 5) / 10;
      ctx.lineTo(x - bw + gone * 6 + (2 * bw - gone * 6) * u,
        yTop + h - gone * 13 * (0.5 + 0.5 * Math.sin(i * 2.1)));
    }
  } else ctx.lineTo(x - bw, yTop + h);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = lighten(col, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - bw + 3, yTop + 6);
  ctx.lineTo(x - bw + 3, yTop + h - 10);
  ctx.stroke();
}

/** Copper plated on the strip: nuggets that grow with the copper gained. */
function drawPlating(ctx, c, x, yTop, h, cuOn) {
  if (cuOn <= 0.02) return;
  const n = Math.round(cuOn * 6);
  const col = c.s8;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / 6;
    const cy = yTop + 12 + u * (h - 26);
    const r = 5 + 5 * cuOn * (1 - 0.3 * u);
    const px = x + (i % 2 ? 5 : -5);
    ctx.beginPath();
    ctx.arc(px, cy + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    blob(ctx, px, cy, r, r * 0.92, 6, 0.16, i * 1.7);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, px - r * 0.3, cy - r * 0.4, r * 0.3, r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
}

/** A charge that has built up on a liquid: a hollow ring with its sign in it. */
export function ringMark(ctx, c, x, y, r, col, sign) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, col, 0.25);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.beginPath();
  const s2 = r * 0.5;
  ctx.moveTo(x - s2, y); ctx.lineTo(x + s2, y);
  if (sign > 0) { ctx.moveTo(x, y - s2); ctx.lineTo(x, y + s2); }
  ctx.stroke();
}

/** A drifting ion: a small disc with its sign, cushion below. */
export function drawIon(ctx, c, x, y, r, col, sign) {
  ctx.beginPath();
  ctx.arc(x, y + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, r * 0.24);
  ctx.lineCap = 'round';
  ctx.beginPath();
  const s = r * 0.5;
  ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
  if (sign > 0) { ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); }
  ctx.stroke();
}

// -- The wire over the top -------------------------------------------------------------

const WIRE = (() => {
  const a = { x: stripX('zn'), y: LAY.stripTop };
  const b = { x: a.x, y: LAY.wireY };
  const c2 = { x: stripX('cu'), y: LAY.wireY };
  const d = { x: c2.x, y: LAY.stripTop };
  const seg = [Math.abs(b.y - a.y), Math.abs(c2.x - b.x), Math.abs(d.y - c2.y)];
  return { a, b, c: c2, d, seg, total: seg[0] + seg[1] + seg[2] };
})();

/** A point u (0 at the zinc strip, 1 at the copper strip) along the wire. */
export function wirePoint(u) {
  const { a, b, c, d, seg, total } = WIRE;
  let s = (((u % 1) + 1) % 1) * total;
  if (s < seg[0]) return { x: a.x, y: a.y - s };
  s -= seg[0];
  if (s < seg[1]) return { x: b.x + s, y: b.y };
  s -= seg[1];
  return { x: c.x, y: c.y + s };
}

function wireStroke(ctx, c) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = darken(c.labelMuted, 0.4);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(WIRE.a.x, WIRE.a.y + 3);
  ctx.lineTo(WIRE.b.x, WIRE.b.y + 3);
  ctx.lineTo(WIRE.c.x, WIRE.c.y + 3);
  ctx.lineTo(WIRE.d.x, WIRE.d.y + 3);
  ctx.stroke();
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(WIRE.a.x, WIRE.a.y);
  ctx.lineTo(WIRE.b.x, WIRE.b.y);
  ctx.lineTo(WIRE.c.x, WIRE.c.y);
  ctx.lineTo(WIRE.d.x, WIRE.d.y);
  ctx.stroke();
}

/** Electrons running along the wire, zinc end to copper end. */
function drawElectrons(ctx, c, ph, lit, n = 7) {
  if (lit <= 0.02) return;
  ctx.save();
  ctx.globalAlpha *= 0.35 + 0.65 * lit;
  for (let i = 0; i < n; i++) {
    const p = wirePoint((i / n + ph * 0.42) % 1);
    drawIon(ctx, c, p.x, p.y, 6, c.s1, -1);
  }
  ctx.restore();
}

// -- The load in the wire -----------------------------------------------------------------

/** The lamp, the motor or a bare wire, sitting in the top of the circuit. */
export function drawLoad(ctx, c, o) {
  const x = LAY.loadX, y = LAY.wireY;
  const kind = o.kind ?? 'lamp';
  const lit = Math.max(0, Math.min(1, o.lit ?? 0));
  const t = o.t ?? 0;
  if (kind === 'bare') {
    // Two bare ends touching: a spark, and no lamp to light.
    for (const s of [-1, 1]) {
      rr(ctx, x + s * 34 - 7, y - 5, 14, 10, 4);
      ctx.fillStyle = darken(c.labelMuted, 0.2);
      ctx.fill();
    }
    if (lit > 0.02) {
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.flame, 0.22 * lit);
      ctx.fill();
      sparkle(ctx, x, y, 14 + 3 * Math.sin(t * 22), c.flame);
    }
    pill(ctx, c, 'bare wire', x, y - 46, { bg: lit > 0.02 ? c.warning : c.labelMuted, size: 14 });
    return;
  }
  if (kind === 'motor') {
    const steel = mix(c.labelMuted, c.bgSurface, 0.2);
    rr(ctx, x - 30, y - 24, 60, 44, 9);
    ctx.fillStyle = darken(steel, 0.35);
    ctx.fill();
    rr(ctx, x - 30, y - 28, 60, 44, 9);
    ctx.fillStyle = steel;
    ctx.fill();
    ctx.fillStyle = darken(steel, 0.25);
    ctx.fillRect(x - 20, y - 22, 40, 5);
    ctx.save();
    ctx.translate(x, y - 6);
    ctx.rotate(t * (2 + 26 * lit));
    ctx.strokeStyle = lit > 0.5 ? c.s2 : c.stroke;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.restore();
    pill(ctx, c, 'motor', x, y - 52, { bg: lit > 0.5 ? c.s2 : c.labelMuted, size: 14 });
    return;
  }
  // The lamp: a dome with a face, standing on the wire; cross-eyed when it dies.
  // 1.10 V will not bring up a red LED, so the Lens card calls this a stand-in.
  const dome = lit > 0.02;
  const R = 24;
  const body = dome ? mix(c.warning, c.s2, 0.3) : mix(c.raised, c.labelMuted, 0.4);
  const ink = darken(body, 0.62);
  if (dome) {
    ctx.beginPath();
    ctx.arc(x, y - 18, R + 16, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.16 * lit);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 18, R + 34, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.07 * lit);
    ctx.fill();
  }
  // Legs down to the wire.
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 8); ctx.lineTo(x - 9, y + 1);
  ctx.moveTo(x + 9, y - 8); ctx.lineTo(x + 9, y + 1);
  ctx.stroke();
  // The dome: a cushion shade, then the body, then a highlight.
  ctx.beginPath();
  ctx.arc(x, y - 13, R, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = darken(body, 0.38);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 16, R, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  rr(ctx, x - 15, y - 19, 30, 8, 3);
  ctx.fillStyle = darken(body, 0.18);
  ctx.fill();
  ellipse(ctx, x - 9, y - 32, 9, 5, -0.5);
  ctx.fillStyle = lighten(body, 0.5);
  ctx.fill();
  // Face.
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  if (dome) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * 8, y - 28, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y - 23, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * 8 - 4, y - 31); ctx.lineTo(x + s * 8 + 4, y - 24);
      ctx.moveTo(x + s * 8 + 4, y - 31); ctx.lineTo(x + s * 8 - 4, y - 24);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 21);
    ctx.quadraticCurveTo(x, y - 26, x + 5, y - 21);
    ctx.stroke();
  }
}

/**
 * The meter on the wire: a dial, a needle and a digital reading. Labelled
 * VOLTMETER so the number on the card and the number here are the same number.
 */
export function drawMeter(ctx, c, x, y, volts, o = {}) {
  const w = o.w ?? LAY.meterW, h = o.h ?? LAY.meterH;
  const col = mix(c.labelMuted, c.bgSurface, 0.15);
  // Leads up to the wire, so it reads as connected across the cell. A scene that
  // draws its own wire to the meter passes leads: false.
  if (o.leads !== false) {
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 12, y - h / 2);
    ctx.lineTo(LAY.loadX - 56, LAY.wireY);
    ctx.moveTo(x + w / 2 - 12, y - h / 2);
    ctx.lineTo(LAY.loadX + 56, LAY.wireY);
    ctx.stroke();
  }
  rr(ctx, x - w / 2, y - h / 2 + 5, w, h, 10);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 10);
  ctx.fillStyle = col;
  ctx.fill();
  pill(ctx, c, 'voltmeter', x, y - h / 2 - 15, { bg: c.labelMuted, size: 14 });
  // Dial face.
  const cx = x, cy = y - h / 2 + 20, r = 19;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.22);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.7);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  const k = Math.max(0, Math.min(1, volts / 1.6));
  const a = Math.PI * 1.12 + k * Math.PI * 0.76;
  ctx.strokeStyle = volts > 0.05 ? c.warning : c.bad;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  // Digital reading.
  rr(ctx, x - w / 2 + 12, y + 2, w - 24, 22, 6);
  ctx.fillStyle = mix(c.bgDeep, c.good, 0.14);
  ctx.fill();
  ctx.fillStyle = volts > 0.05 ? c.good : c.bad;
  ctx.font = font(c, 800, 16, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${volts.toFixed(2)} V`, x, y + 14);
}

// -- The salt bridge ---------------------------------------------------------------------

/** A point u (0 = zinc beaker, 1 = copper beaker) along the bridge strip. */
export function bridgePoint(u) {
  const x0 = LAY.lx + LAY.beakerW / 2 - 6, x1 = LAY.rx - LAY.beakerW / 2 + 6;
  return {
    x: x0 + (x1 - x0) * u,
    y: LAY.bridgeY + (LAY.bridgeSag - LAY.bridgeY) * Math.sin(Math.PI * u),
  };
}

/** The paper strip, lifted out of the two liquids and turned aside as out -> 1. */
export function drawBridgeStrip(ctx, c, o = {}) {
  const out = Math.max(0, Math.min(1, o.out ?? 0));
  const k = out * out * (3 - 2 * out);            // smoothstep, so it lifts and settles
  const paper = mix(c.bgSurface, c.s2, 0.3);
  const steps = 18;
  const trace = (wid, style, dy) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = wid;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const p = bridgePoint(i / steps);
      if (i === 0) ctx.moveTo(p.x, p.y + dy); else ctx.lineTo(p.x, p.y + dy);
    }
    ctx.stroke();
  };
  const paint = () => {
    trace(16, darken(paper, 0.4), 4);
    trace(13, paper, 0);
    trace(7, alpha(c.water, 0.5), 0);
    trace(3, alpha(lighten(paper, 0.45), 0.8), -3);
  };
  if (out > 0.01) {
    // Turned about its own middle, so it comes out the way a hand would lift it.
    ctx.save();
    ctx.globalAlpha *= out * 0.85;
    ctx.translate(LAY.loadX, LAY.bridgeSag);
    ctx.rotate(0.14 * k);
    ctx.translate(-LAY.loadX, -LAY.bridgeSag);
    ctx.translate(6 * k, -66 * k);
    paint();
    ctx.restore();
  }
  if (out < 0.99) {
    ctx.save();
    ctx.globalAlpha *= Math.max(0, 1 - out * 1.7);
    paint();
    ctx.restore();
  }
}

/**
 * Ions crossing the bridge: anions drift to the zinc side, cations to the copper
 * side. They stop dead when there is no bridge to cross.
 */
export function drawBridgeIons(ctx, c, o = {}) {
  const ph = o.ph ?? 0;
  for (let i = 0; i < 4; i++) {
    const p1 = bridgePoint(1 - (((i / 4 + ph * 0.5) % 1)) * 0.9);
    drawIon(ctx, c, p1.x, p1.y - 2, 6, c.s1, -1);
    const p2 = bridgePoint(0.05 + (((i / 4 + ph * 0.5 + 0.5) % 1)) * 0.9);
    drawIon(ctx, c, p2.x, p2.y - 2, 6, c.s2, 1);
  }
}

// -- One electrode strip ------------------------------------------------------------------

/**
 * A strip standing in its beaker, or lying on the balance. o: {
 *   cell, side ('zn' | 'cu'), t, on ('beaker' | 'balance'), k 0..1 (travel), rest
 * }
 */
export function drawStrip(ctx, c, o) {
  const { cell, side, t = 0 } = o;
  const x = stripX(side);
  const yTop = LAY.stripTop, h = LAY.stripBot - LAY.stripTop;
  const col = side === 'zn' ? mix(c.labelMuted, c.bgSurface, 0.6) : c.s8;
  const k = Math.max(0, Math.min(1, o.k ?? 0));
  const lift = k * 30;                      // k = 0 home in the beaker, 1 on the balance
  if (o.on === 'balance' && k >= 1) {
    // On the balance platform, with a dashed guide back to its own beaker.
    const rest = o.rest ?? BAL_REST;
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = alpha(c.accent, 0.75);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, LAY.stripBot);
    ctx.quadraticCurveTo((x + rest.x) / 2, Math.min(LAY.stripBot, rest.y) - 70, rest.x, rest.y - 10);
    ctx.stroke();
    ctx.restore();
    rr(ctx, rest.x - 36, rest.y - 7, 72, 14, 5);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, rest.x - 36, rest.y - 11, 72, 14, 5);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = lighten(col, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rest.x - 28, rest.y - 8);
    ctx.lineTo(rest.x + 28, rest.y - 8);
    ctx.stroke();
    if (side === 'cu') drawPlating(ctx, c, rest.x, rest.y - 11, 14, cell.cuOn);
    return;
  }
  drawStripBody(ctx, c, x, yTop - lift, LAY.stripW, h, col, side === 'zn' ? cell.znGone : 0);
  if (side === 'cu') drawPlating(ctx, c, x, yTop - lift, h, cell.cuOn);
  if (lift > 6) {
    pill(ctx, c, side === 'zn' ? 'zinc' : 'copper', x, yTop - lift - 18, {
      bg: side === 'zn' ? c.s3 : c.s8, size: 14,
    });
  }
}

// -- The whole rig ---------------------------------------------------------------------------

/**
 * The apparatus. o: {
 *   cell        the model,
 *   t           scene clock,
 *   ph          electron/ion phase (advanced only while the cell runs),
 *   out         0..1  the bridge lifted out
 *   znK, cuK    0..1  a strip's travel to the balance
 *   onBalance   'zn' | 'cu' | null
 *   labels      draw the part-name chips (default true)
 *   meter       draw the voltmeter (default true)
 * }
 */
export function drawCell(ctx, c, o) {
  const cell = o.cell;
  const t = o.t ?? 0;
  const ph = o.ph ?? 0;
  const lit = Math.max(0, Math.min(1, o.lit ?? cell.lit));
  drawBench(ctx, c);
  drawBeaker(ctx, c, { cx: LAY.lx, liq: mix(c.glass, c.bgSurface, 0.74 - 0.14 * cell.znGone) });
  drawBeaker(ctx, c, { cx: LAY.rx, liq: mix(c.s1, c.bgSurface, 0.32 + 0.44 * cell.cuOn) });
  // Zinc ions drift up off the zinc strip; copper ions are eaten up at the other.
  for (let i = 0; i < 8; i++) {
    const u = ((i / 8 + ph * 0.12) % 1);
    const y = LAY.stripBot - 10 - u * 84 + Math.sin(t * 1.6 + i) * 3;
    if (y < LAY.liquidTop + 8) continue;
    drawIon(ctx, c, stripX('zn') - 6 + ((i * 37) % 58), y, 6, c.s3, 1);
  }
  for (let i = 0; i < 8; i++) {
    const u = ((i / 8 + ph * 0.1) % 1);
    const y = LAY.stripBot - 12 - u * 100;
    if (y < LAY.liquidTop + 8) continue;
    ctx.save();
    ctx.globalAlpha = 1 - 0.8 * cell.cuOn * (1 - u);
    drawIon(ctx, c, stripX('cu') - 8 - ((i * 31) % 44), y, 6, c.s2, 1);
    ctx.restore();
  }
  // With no bridge, the left beaker goes slightly positive and the right negative.
  if (cell.sep > 0.02) {
    const n = Math.round(cell.sep * 5);
    for (let i = 0; i < n; i++) {
      ringMark(ctx, c, LAY.lx - 30 + ((i * 41) % 60), LAY.liquidTop + 22 + ((i * 29) % 64), 9, c.warning, 1);
      ringMark(ctx, c, LAY.rx - 30 + ((i * 37) % 60), LAY.liquidTop + 22 + ((i * 31) % 64), 9, c.s6, -1);
    }
  }
  drawStrip(ctx, c, { cell, side: 'zn', t, on: o.onBalance === 'zn' ? 'balance' : 'beaker', k: o.znK ?? 0 });
  drawStrip(ctx, c, { cell, side: 'cu', t, on: o.onBalance === 'cu' ? 'balance' : 'beaker', k: o.cuK ?? 0 });
  drawBridgeStrip(ctx, c, { out: o.out ?? 0 });
  if (cell.bridge) drawBridgeIons(ctx, c, { ph });
  wireStroke(ctx, c);
  drawElectrons(ctx, c, ph, lit);
  drawLoad(ctx, c, { kind: o.load ?? cell.load, lit, t });
  if (o.meter !== false) drawMeter(ctx, c, LAY.loadX, LAY.meterY, o.volts ?? cell.volts);
  if (o.labels !== false) {
    pill(ctx, c, 'Zn \u00b7 ZnSO4', LAY.lx, 424, { bg: c.s3, size: 15 });
    pill(ctx, c, 'Cu \u00b7 CuSO4', LAY.rx, 424, { bg: c.s8, size: 15 });
  }
  pill(ctx, c, (o.out ?? 0) < 0.5 ? 'salt bridge' : 'bridge: out', LAY.loadX, 372,
    { bg: (o.out ?? 0) < 0.5 ? c.water : c.bad, size: 14 });
  if (cell.sep > 0.4) {
    pill(ctx, c, 'left +', LAY.lx, 462, { bg: c.warning, size: 14 });
    pill(ctx, c, 'right \u2212', LAY.rx, 462, { bg: c.s6, size: 14 });
  }
}

// -- Cards and chips ---------------------------------------------------------------------------

/**
 * The readouts card. rows: [{ label, value, col }] - each value is set large and
 * right-aligned, so the number is the thing you read.
 */
export function drawCellCard(ctx, c, x, y, w, rows, o = {}) {
  const rh = 38, h = 30 + rows.length * rh;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.title ?? 'the cell', x + 14, y + 17);
  rows.forEach((r, i) => {
    const ry = y + 30 + i * rh + rh / 2;
    if (i > 0) {
      ctx.strokeStyle = alpha(c.stroke, 0.45);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 12, ry - rh / 2);
      ctx.lineTo(x + w - 12, ry - rh / 2);
      ctx.stroke();
    }
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.fillText(r.label, x + 14, ry);
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 22, true);
    ctx.textAlign = 'right';
    ctx.fillText(r.value, x + w - 14, ry + 1);
  });
  return h;
}

/** The three standard readout rows for a cell (held values while it runs). */
export function cellRows(cell, c, o = {}) {
  const v = o.volts ?? cell.volts;
  return [
    { label: 'volts', value: v > 0.05 ? `${v.toFixed(1)} V` : '0 V', col: v > 0.05 ? c.s2 : c.bad },
    { label: 'charge', value: fmtC(cell.shown.q), col: c.s1 },
    { label: 'energy', value: fmtJ(cell.shown.e), col: c.s3 },
  ];
}

/** A pill with a tick or a cross on its right, for a marked prediction. */
export function drawMark(ctx, c, x, y, ok) {
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) { ctx.moveTo(x - 6, y); ctx.lineTo(x - 1.5, y + 5); ctx.lineTo(x + 6, y - 5); }
  else { ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5); ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5); }
  ctx.stroke();
}

// -- The free-energy Hill (volts as steepness) ------------------------------------------------

/**
 * A step Hill whose drop is the volts, with the ball on it. k = 0..1 is how far
 * down the Hill the ball has rolled. Returns the surface y for placing a ball.
 */
export function drawVoltsHill(ctx, c, x0, x1, yBase, drop, k, o = {}) {
  const y = drawStepHill(ctx, c, x0, x1, yBase, drop, { bottom: o.bottom ?? H, col: o.col ?? c.s3 });
  const bx = x0 + (x1 - x0) * (0.16 + 0.68 * k);
  drawMarble(ctx, c, bx, y(bx) - 18, 17, c.s4, { face: true, spin: k * 9 });
  return y;
}

// -- The telegraph (the cell ran the first wires) ------------------------------------------------

/**
 * A key, a wire with a pulse on it and a sounder. k = 0..1 is the pulse's travel.
 */
export function drawTelegraph(ctx, c, o) {
  const x0 = o.x0 ?? 96, x1 = o.x1 ?? 604, y = o.y ?? 300;
  const k = o.k ?? 0;
  const steel = mix(c.labelMuted, c.bgSurface, 0.15);
  // The wire, on insulators.
  ctx.strokeStyle = darken(c.labelMuted, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0 + 44, y);
  ctx.lineTo(x1 - 40, y);
  ctx.stroke();
  for (const px of [x0 + 120, x0 + 300, x1 - 120]) {
    rr(ctx, px - 5, y - 2, 10, 26, 3);
    ctx.fillStyle = darken(c.wood, 0.2);
    ctx.fill();
    rr(ctx, px - 5, y + 2, 10, 26, 3);
    ctx.fillStyle = c.wood;
    ctx.fill();
  }
  // The key: a lever on a pivot, tapping.
  rr(ctx, x0 - 34, y + 14, 68, 26, 8);
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  rr(ctx, x0 - 34, y + 10, 68, 26, 8);
  ctx.fillStyle = steel;
  ctx.fill();
  const tap = 0.5 + 0.5 * Math.sin(k * Math.PI * 8);
  ctx.save();
  ctx.translate(x0, y + 10);
  ctx.rotate(-0.5 + 0.16 * tap);
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(44, -8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(44, -9, 9, 0, Math.PI * 2);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(44, -9, 9, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  ctx.restore();
  // The sounder at the far end: a box with a flag that flicks on arrival.
  rr(ctx, x1 - 30, y - 26, 60, 30, 8);
  ctx.fillStyle = darken(steel, 0.35);
  ctx.fill();
  rr(ctx, x1 - 30, y - 30, 60, 30, 8);
  ctx.fillStyle = steel;
  ctx.fill();
  const got = k > 0.92;
  ctx.save();
  ctx.translate(x1, y - 30);
  ctx.rotate(got ? -0.5 + 0.12 * Math.sin(k * 30) : 0);
  ctx.fillStyle = got ? c.good : c.labelMuted;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(34, -20);
  ctx.lineTo(34, -12);
  ctx.lineTo(0, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // The pulse running down the wire, and the dots and dashes it leaves.
  const pu = Math.max(0, Math.min(1, k));
  for (let i = 0; i < 3; i++) {
    const u = 0.28 + i * 0.2;
    if (u > pu) break;
    const px = x0 + 44 + (x1 - 40 - x0 - 44) * u;
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.arc(px, y - 17, 7, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s1, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, y - 19, 6, 0, Math.PI * 2);
      ctx.fillStyle = c.s1;
      ctx.fill();
    } else {
      rr(ctx, px - 15, y - 22, 30, 10, 5);
      ctx.fillStyle = darken(c.s2, 0.3);
      ctx.fill();
      rr(ctx, px - 15, y - 24, 30, 10, 5);
      ctx.fillStyle = c.s2;
      ctx.fill();
    }
  }
  if (k > 0 && k < 1) {
    const px = x0 + 44 + (x1 - 40 - x0 - 44) * pu;
    ctx.beginPath();
    ctx.arc(px, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  pill(ctx, c, 'key', x0, y + 66, { bg: c.labelMuted, size: 14 });
  pill(ctx, c, 'sounder', x1, y + 66, { bg: got ? c.good : c.labelMuted, size: 14 });
}

// -- A tray of electrons, for volts x charge -------------------------------------------------------

/** A tray of n electron dots: the charge term, drawn. */
export function drawElectronTray(ctx, c, x, y, w, n, o = {}) {
  const h = 54, per = Math.max(1, Math.floor((w - 20) / 22));
  const rows = Math.ceil(Math.min(n, per * 2) / per);
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  const shown = Math.min(n, per * rows);
  for (let i = 0; i < shown; i++) {
    const r = Math.floor(i / per), col = i % per;
    const inRow = Math.min(per, shown - r * per);
    const px = x + w / 2 + (col - (inRow - 1) / 2) * 22;
    const py = y + 20 + r * 22;
    ctx.beginPath();
    ctx.arc(px, py + 1.5, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s1, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - 4, py); ctx.lineTo(px + 4, py);
    ctx.stroke();
  }
  return h;
}

// -- A term of the sum --------------------------------------------------------------------

/** One term of volts x charge: a card with a big number and what it is. */
export function drawTerm(ctx, c, x, y, w, h, o) {
  rr(ctx, x, y + 5, w, h, 12);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = o.glow ? mix(c.bgSurface, o.col, 0.16) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(o.col, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 26, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.value, x + w / 2, y + h / 2 - 12);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.fillText(o.label, x + w / 2, y + h - 20);
}

/** The operator between two terms. */
export function drawOp(ctx, c, x, y, glyph) {
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 30, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, x, y);
}

// -- A jar cell, for the telegraph beat ---------------------------------------------------

/** A squat glass jar cell with two terminals, the way a 19th-century tray was wired. */
export function drawJarCell(ctx, c, x, y, s, o = {}) {
  const glass = alpha(c.glass, 0.3);
  const zinc = mix(c.labelMuted, c.bgSurface, 0.45);
  const cop = c.s8;
  rr(ctx, x - 26 * s, y - 46 * s, 52 * s, 50 * s, 9);
  ctx.fillStyle = darken(c.glass, 0.55);
  ctx.fill();
  rr(ctx, x - 26 * s, y - 51 * s, 52 * s, 50 * s, 9);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.8);
  ctx.lineWidth = 3;
  ctx.stroke();
  // The two plates inside, and the dark working liquid.
  rr(ctx, x - 19 * s, y - 30 * s, 12 * s, 26 * s, 3);
  ctx.fillStyle = cop;
  ctx.fill();
  rr(ctx, x + 7 * s, y - 30 * s, 12 * s, 26 * s, 3);
  ctx.fillStyle = zinc;
  ctx.fill();
  rr(ctx, x - 20 * s, y - 16 * s, 40 * s, 12 * s, 3);
  ctx.fillStyle = alpha(c.waste, 0.75);
  ctx.fill();
  // Terminals.
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y - 46 * s); ctx.lineTo(x - 13 * s, y - 58 * s);
  ctx.moveTo(x + 13 * s, y - 46 * s); ctx.lineTo(x + 13 * s, y - 58 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - 13 * s, y - 60 * s, 4 * s, 0, Math.PI * 2);
  ctx.fillStyle = o.leftHot ? c.warning : c.s6;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 13 * s, y - 60 * s, 4 * s, 0, Math.PI * 2);
  ctx.fillStyle = o.rightHot ? c.warning : c.s1;
  ctx.fill();
}
