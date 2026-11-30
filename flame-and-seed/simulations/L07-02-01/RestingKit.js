/**
 * RestingKit - the resting voltage of a nerve, shared by the three scenes of
 * L07-02-01 (RestingVoltageScene, -labelled, -no-pump). Not a scene: nothing
 * here extends StoryScene.
 *
 * The picture is the cell from Book V, so the wall looks the same as it did in
 * L05-02-03: a dish of outside fluid, the wall across the middle of it with
 * head beads and oily tails, ion crowds either side, the flipping sodium-
 * potassium pump, and a meter on two leads. The wall's own drawing comes from
 * L05-02-03/GatekeeperKit.js rather than being drawn twice; only the model, the
 * millivolt scale and the whole-neuron view are new.
 *
 * The model. The voltage is not a number the scene invents: it is the Goldman
 * equation over the ion levels actually on screen and the permeability the
 * placed channels give the wall,
 *
 *   V = 26.7 mV * ln( (PK*Kout + PNa*Naout + PCl*Clin) / (PK*Kin + PNa*Nain + PCl*Clout) )
 *
 * with 26.7 mV = RT/F at 37 C. A resting nerve sits near minus seventy because
 * the potassium leak dominates, and a very few sodium channels pull it back up
 * from the potassium equilibrium at about -95 mV. That is why the counts, and
 * not the pump, are what the learner tunes: 24 potassium leak channels and one
 * sodium channel give -70 mV, fifty potassium channels with one sodium channel
 * give -80, fifty with none give -95, two sodium channels give -58.
 *
 *   sodium    12 mmol/L inside, 145 outside
 *   potassium 140 mmol/L inside,   4 outside
 *   chloride  10 mmol/L inside,  110 outside, barely permeable
 *   one pump turn: 3 Na out, 2 K in, 1 ATP, and the inside ends up negative
 *   a placed pump turns 0.45 times a second; a placed leak channel passes a
 *     fixed amount a second, less the more the negative inside pulls K back
 * The numbers are the scene's own; the log says which are measured.
 */
import {
  rr, ellipse, blob, font, pill, alpha, mix, darken, lighten,
  drawCard, drawFlame, drawWall, drawShelf,
} from '../shared/StoryKit.js';
import {
  L as GL, CROWD, ION_R, drawIon, drawChannel, drawLeak, drawPump,
  drawBack, drawDish, softRR, drawCoin, drawPanel, Latch,
} from '../L05-02-03/GatekeeperKit.js';

// -- Model numbers ------------------------------------------------------------

export const NA_IN0 = 12, K_IN0 = 140, NA_OUT = 145, K_OUT = 4;
export const CL_IN = 10, CL_OUT = 110, P_CL = 0.01;
// E_K = 26.7*ln(K_OUT/K_IN0) = 26.7*ln(4/140) = -95 mV, from the levels below
export const E_K = -95, E_NA = 61, F_MV = 26.7;        // mV: K and Na reversal, RT/F at 37 C
export const BG_K = 1, BG_NA = 0.02;                    // a few always-leaky channels, off the dials,
                                                        // and named on the wall card as always open
export const LK = 0.0047, LN = 0.0047 * 3.934;         // a channel's share, mmol/L a second
export const PUMP_PER = 0.45;                           // turns a second, per placed pump
export const TAU = 0.55;                               // s: the needle and the wall settling
export const CONC = 0.4;                               // gradients are slow next to the needle
export const DRAIN_GAIN = 5;                           // the no-pump drain: minutes to hours
export const TARGET = -70, BAND = 4;                   // mV: "near minus seventy"
export const PUMP_MAX = 8, KLEAK_MAX = 50, NALEAK_MAX = 5;
export const CROWD_DOTS = CROWD.cellK.length;          // 18 fixed slots, as in Book V

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** One resting cell: the ion levels, the wall's permeability, and the voltage. */
export class Rest {
  constructor(np = 4, nk = 0, nna = 0, gain = CONC) { this.reset(np, nk, nna, gain); }

  reset(np = 4, nk = 0, nna = 0, gain = CONC) {
    this.naIn = NA_IN0; this.kIn = K_IN0;
    this.nP = np; this.nK = nk; this.nNa = nna;
    this.gain = gain;
    this.t = 0; this.jK = 0; this.jNa = 0; this.R = 0;
    this.on = false; this.settled = false;
    this.v = this.target;
    this._q = this.v; this._qt = 0; this._coins = 0; this.turn = 0;
  }

  /** Turns a second the placed pumps can make. */
  get rate() { return this.nP * PUMP_PER; }
  get awake() { return this.nP > 0 && this.rate > 0.01; }
  get pk() { return BG_K + this.nK; }
  get pna() { return BG_NA + this.nNa; }
  /** The Goldman voltage the levels and the placed channels ask for. */
  get target() {
    const num = this.pk * K_OUT + this.pna * NA_OUT + P_CL * CL_IN;
    const den = this.pk * this.kIn + this.pna * this.naIn + P_CL * CL_OUT;
    return F_MV * Math.log(num / den);
  }
  /** 0..1 through the pump's drawn turn, for the flipping protein. */
  get turnPhase() { return this.turn; }
  get coins() { return this._coins; }
  /** A flat battery: nothing left across the wall. */
  get flat() { return Math.abs(this.v) <= 5; }
  /** Close enough to the resting voltage to be the answer. */
  get onTarget() { return Math.abs(this.v - TARGET) <= BAND; }
  /** How crowded the potassium is inside, the slide's own comparison. */
  get kRatio() { return this.kIn / K_OUT; }
  get naRatio() { return NA_OUT / Math.max(1, this.naIn); }
  /** How many of a crowd's fixed slots are lit, for the drawn dots. */
  lit(species, side) {
    const v = side === 'out' ? (species === 'na' ? NA_OUT : K_OUT)
                              : (species === 'na' ? this.naIn : this.kIn);
    const ref = species === 'na' ? NA_OUT : K_IN0;
    return clamp(Math.round((CROWD_DOTS * v) / ref), 0, CROWD_DOTS);
  }

  step(d) {
    if (!this.on) return;
    const ds = d * this.gain, v = this.v;
    this.jK = LK * this.pk * Math.max(0, this.kIn - K_OUT) * clamp(1 - v / E_K, -1, 2);
    this.jNa = LN * this.pna * Math.max(0, NA_OUT - this.naIn) * clamp(1 - v / E_NA, 0, 4);
    // the pump can only turn as fast as the sodium it has to export
    this.R = Math.min(this.rate, this.naIn / 4);
    this.naIn = clamp(this.naIn + (this.jNa - 3 * this.R) * ds, 4, 150);
    this.kIn = clamp(this.kIn + (2 * this.R - this.jK) * ds, 1, 170);
    this.v += (this.target - this.v) * (1 - Math.exp(-d / TAU));
    if (this.awake) this.turn = (this.turn + d / 2.4) % 1;
    this._coins += this.R * ds;
    this._qt += d;
    if (this._qt >= 0.4) { this.settled = Math.abs(this.v - this._q) < 0.3; this._q = this.v; this._qt = 0; }
    this.t += d;
  }
}

// -- Where things sit --------------------------------------------------------

/** The three ports in the wall, and the cards down the right-hand side. */
export const WALL = {
  x: GL.wallX, naY: GL.chNaY, pumpY: GL.pumpY, kY: GL.chKY,
  glyphX: GL.wallX - 26,
  meter: { x: 478, y: 56, w: 192, h: 132 },
  card: { x: 478, y: 196, w: 192, h: 132 },
  note: { x: 478, y: 334, w: 192, h: 118 },
};

/** The whole nerve, for the explain and what-if scenes. */
export const NEU = {
  body: { x: 172, y: 338, r: 56 },
  dend: [[-72, -34], [-88, 6], [-64, 46], [-30, -66], [16, -70]],
  axonY: 338, axonX0: 222, axonX1: 606, axonW: 19,
  term: { x: 636, y: 338, r: 24 },
  inset: { x: 36, y: 56, w: 300, h: 142 },
  meter: { x: 400, y: 60, w: 176, h: 132 },
  hand: { x: 470, y: 330 },
  diya: { x: 528, y: 442 },
  shelf: 470,
};

/** The what-if's bench: the nerve higher up, the diya and the hand below it. */
export const BENCH = {
  body: { x: 178, y: 232, r: 52 },
  dend: [[-64, -30], [-78, 8], [-56, 40], [-24, -56], [14, -62]],
  axonY: 232, axonX0: 224, axonX1: 606, axonW: 18,
  term: { x: 634, y: 232, r: 21 },
  inset: { x: 36, y: 56, w: 300, h: 142 },
  meter: { x: 44, y: 314, w: 180, h: 142 },
  kabir: { x: 84, y: 152, s: 0.55 },
  hand: { x: 466, y: 386 },
  diya: { x: 560, y: 464 },
  shelf: 470,
  coins: { x: 300, y: 300 },
};

/** The two ions, and the pump, in the course's series colours. */
export const NA_COL = 's1', K_COL = 's3', PUMP_COL = 's4';
export const naCol = (c) => c[NA_COL];
export const kCol = (c) => c[K_COL];

// -- The wall close-up --------------------------------------------------------

/** The whole close-up: bath, cell, wall, ports, crowds, pump. */
export function paintWall(ctx, c, o) {
  const r = o.rest, t = o.t;
  drawDish(ctx, c);
  const ci = GL.cellIn;
  const fill = mix(c.bgSurface, lighten(c.warning, 0.35), 0.3);
  softRR(ctx, ci.x, ci.y + 5, ci.w, ci.h, 12, 0, t * 0.9);
  ctx.fillStyle = darken(fill, 0.34); ctx.fill();
  softRR(ctx, ci.x, ci.y, ci.w, ci.h, 12, 0, t * 0.9);
  ctx.fillStyle = fill; ctx.fill();
  softRR(ctx, ci.x + 6, ci.y + 5, ci.w - 12, 8, 4, 0, t * 0.9);
  ctx.fillStyle = alpha(lighten(fill, 0.5), 0.5); ctx.fill();
  // the stored fall: the inside edge of the wall warms as the charge builds
  const ch = clamp(-r.v / 90, 0, 1);
  if (ch > 0.02) {
    softRR(ctx, ci.x + 1, ci.y + 1, ci.w - 2, ci.h - 2, 12, 0, t * 0.9);
    ctx.strokeStyle = alpha(c.accent, 0.1 + 0.45 * ch);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  paintCrowd(ctx, c, r);
  drawWallBand(ctx, c);
  drawChannel(ctx, c, WALL.naY, naCol(c), { open: r.on && r.jNa > 0.4 });
  drawChannel(ctx, c, WALL.kY, kCol(c), { open: r.on && r.jK > 0.4 });
  if (r.on) {
    drawLeak(ctx, c, WALL.naY, naCol(c), r.jNa, t, 1);
    drawLeak(ctx, c, WALL.kY, kCol(c), r.jK, t, -1);
  }
  drawPump(ctx, c, { q: r.turn, phase: Math.floor(r.turn * 9), awake: r.awake && r.on, t });
}

/**
 * The wall as a band of head beads with oily tails meeting in the middle, the
 * same picture Book V draws, sampled every BEAD px of the ring instead of every
 * one: the beads touch at that step, so it looks the same and costs a third as
 * much a frame. The ports are left clear for the channels and the pump.
 */
export const BEAD = 5;
export function drawWallBand(ctx, c) {
  const b = GL.cell, band = GL.band;
  const oily = mix(c.bgSurface, c.stroke, 0.5);
  const head = lighten(oily, 0.5), tail = darken(oily, 0.28);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = 14;
  softRR(ctx, b.x + band / 2, b.y + band / 2, b.w - band, b.h - band, r, 0, 0);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = darken(oily, 0.4); ctx.lineWidth = band; ctx.stroke();
  ctx.strokeStyle = oily; ctx.lineWidth = band - 7; ctx.stroke();
  ctx.lineCap = 'round';
  let n = 0;
  for (const [px, py, ux, uy] of ring(b, r, BEAD)) {
    if (Math.abs(px - WALL.x) < 26) continue;      // the channels and the pump live here
    if (n++ % 2 === 0) {                            // a tail every other bead
      ctx.strokeStyle = tail; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - ux * 4, py - uy * 4);
      ctx.lineTo(px + ux * 4, py + uy * 4);
      ctx.stroke();
    }
    for (const sgn of [-1, 1]) {
      const bx = px + ux * 5.5 * sgn, by = py + uy * 5.5 * sgn;
      ctx.beginPath(); ctx.arc(bx, by, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = head; ctx.fill();
    }
  }
}

/** Points every `step` px around a rounded rect, each with its outward normal. */
function ring(b, r, step) {
  const x = b.x, y = b.y, w = b.w, h = b.h;
  const out = [];
  const edge = (x0, y0, x1, y1, nx, ny) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 0; d < len; d += step) {
      const u = Math.min(1, d / len);
      out.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, nx, ny]);
    }
  };
  const corner = (cx, cy, a0, a1) => {
    for (let a = a0; a < a1; a += step / r) out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
  };
  edge(x + r, y, x + w - r, y, 0, -1);
  corner(x + w - r, y + r, -Math.PI / 2, 0);
  edge(x + w, y + r, x + w, y + h - r, 1, 0);
  corner(x + w - r, y + h - r, 0, Math.PI / 2);
  edge(x + w - r, y + h, x + r, y + h, 0, 1);
  corner(x + r, y + h - r, Math.PI / 2, Math.PI);
  edge(x, y + h - r, x, y + r, -1, 0);
  corner(x + r, y + r, Math.PI, Math.PI * 1.5);
  return out;
}

/** The four crowds, lit to the levels on screen. */
export function paintCrowd(ctx, c, r) {
  const set = (slots, n, col) => {
    for (let i = 0; i < n; i++) drawIon(ctx, c, slots[i].x, slots[i].y, ION_R, c[col], true);
  };
  set(CROWD.bathNa, r.lit('na', 'out'), NA_COL);
  set(CROWD.bathK, r.lit('k', 'out'), K_COL);
  set(CROWD.cellK, r.lit('k', 'in'), K_COL);
  set(CROWD.cellNa, r.lit('na', 'in'), NA_COL);
}

/** A pore drawn at any x, for the explain scene's magnified patch. The width
 *  is the channel count in the drawing: the sodium pore is a third of the
 *  potassium one, so "few" is something the eye reads off the wall. */
export function drawPore(ctx, c, x, y, col, open, w = 17) {
  const h = 30, r = Math.min(8, w / 2 - 0.5), inset = Math.max(2, w * 0.18);
  rr(ctx, x - w / 2, y - h / 2 + 3, w, h, r);
  ctx.fillStyle = darken(mix(c.bgSurface, c.stroke, 0.3), 0.3); ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, r);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.3); ctx.fill();
  rr(ctx, x - w / 2 + inset, y - h / 2 + 4, w - 2 * inset, h - 8, Math.max(2, r - 3));
  ctx.fillStyle = mix(c.bgDeep, col, open ? 0.55 : 0.2); ctx.fill();
  ctx.strokeStyle = open ? col : darken(col, 0.3); ctx.lineWidth = 2.5; ctx.stroke();
}

// -- The millivolt meter ------------------------------------------------------

const MV_LO = -100, MV_HI = 40;

/** The voltmeter on its two leads, with the reading on a screen. */
export function drawMV(ctx, c, box, mv, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const cx = box.x + box.w / 2, cy = box.y + 72, rad = 44;
  ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, rad, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i <= 4; i++) {
    const u = i / 4, a = Math.PI * (1 + u), long = i % 2 === 0;
    ctx.strokeStyle = alpha(c.stroke, long ? 0.95 : 0.6);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (rad - (long ? 7 : 4)), cy + Math.sin(a) * (rad - (long ? 7 : 4)));
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    ctx.stroke();
    if (!long) continue;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(`${Math.round(MV_LO + (MV_HI - MV_LO) * u)}`, cx + Math.cos(a) * (rad + 14), cy + Math.sin(a) * (rad + 14));
  }
  // the needle
  const u = clamp((mv - MV_LO) / (MV_HI - MV_LO), 0, 1);
  const a = Math.PI * (1 + u);
  ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a) * (rad - 5), cy + Math.sin(a) * (rad - 5));
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy + 1, 5, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fillStyle = c.warning; ctx.fill();
  // the two leads, ending in probes; the bath lead runs higher so they never cross
  if (o.leads !== false) {
    const wires = [[GL.wireY[0], GL.probeBath, box.y + 50], [GL.wireY[1], GL.probeCell, box.y + 36]];
    ctx.strokeStyle = c.stroke; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    for (const [wy, pr, sy] of wires) {
      ctx.beginPath();
      ctx.moveTo(box.x, sy);
      ctx.lineTo(pr.x + 16, sy);
      ctx.lineTo(pr.x + 16, wy);
      ctx.lineTo(pr.x, wy);
      ctx.lineTo(pr.x, pr.y - 6);
      ctx.stroke();
    }
    for (const pr of [GL.probeBath, GL.probeCell]) {
      ctx.beginPath(); ctx.arc(pr.x, pr.y + 3, 9, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.accent, 0.35); ctx.fill();
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = c.accent; ctx.fill();
      ellipse(ctx, pr.x - 3, pr.y - 3, 3, 2, -0.5);
      ctx.fillStyle = lighten(c.accent, 0.6); ctx.fill();
    }
  }
  // the reading
  rr(ctx, box.x + 8, box.y + box.h - 40, box.w - 16, 32, 8);
  ctx.fillStyle = c.raised; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.7); ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = o.flat ? c.warning : c.accent;
  ctx.font = font(c, 800, Math.round(21 * (o.pop ?? 1)), true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(o.text ?? `${mv.toFixed(0)} mV`, cx, box.y + box.h - 23);
}

/**
 * The four ion levels, as a card of rows: a dot in the ion's colour, the name,
 * and the number in card ink. o: { na, k } are the two numbers to show, already
 * held by the scene's Latch, because a number that changes every frame reads as
 * two labels in one place.
 */
export function drawLevels(ctx, c, box, title, o) {
  const rows = [
    [naCol(c), 'sodium in', o.na],
    [naCol(c), 'sodium out', o.naOut],
    [kCol(c), 'potassium in', o.k],
    [kCol(c), 'potassium out', o.kOut],
  ];
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, title, box.x + 12, box.y + 16, { bg: c.labelMuted, size: 14, align: 'left' });
  rows.forEach((r, i) => {
    const ry = box.y + 46 + i * 22;
    ctx.beginPath(); ctx.arc(box.x + 18, ry, 5, 0, Math.PI * 2);
    ctx.fillStyle = darken(r[0], 0.3); ctx.fill();
    ctx.beginPath(); ctx.arc(box.x + 18, ry - 1, 5, 0, Math.PI * 2);
    ctx.fillStyle = r[0]; ctx.fill();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(r[1], box.x + 30, ry);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r[2], box.x + box.w - 12, ry);
  });
}

/** The dials as chips, one per line, in the ion's own colour, plus whatever
 *  else the wall carries. The rows share the card's height, so a fourth line
 *  still clears the shelf drawn under it. */
export function drawWallChips(ctx, c, box, chips) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const top = box.y + 16, gap = (box.h - 32) / Math.max(1, chips.length - 1);
  chips.forEach((ch, i) => {
    pill(ctx, c, ch[0], box.x + box.w / 2, top + i * gap, { bg: ch[2], size: 14, ...(ch[3] || {}) });
  });
}

// -- The whole nerve ----------------------------------------------------------

/**
 * The neuron: a cell body with branches that receive on the left, one long
 * cable that carries on the right. o: { t, lit (0..1 stored charge),
 * wave (0..1: how much of the cable is bright), }
 */
export function drawNeuron(ctx, c, o) {
  const G = o.L || NEU;
  const b = G.body, t = o.t, lit = clamp(o.lit ?? 0, 0, 1);
  const cyto = mix(c.bgSurface, lighten(c.s5, 0.3), 0.34);
  const x0 = G.axonX0, x1 = G.axonX1, ay = G.axonY, aw = G.axonW;

  // the cable, behind the body: a tapered tube, thick at the body and thin at
  // the far end, with the stored charge drawn as a lit core inside it
  const NSEG = 18;
  const mid = (x0 + x1) / 2;
  const pt = (u) => {
    const x = x0 + (x1 - x0) * u;
    const y = ay + Math.sin(t * 1.1) * 2.5 * Math.sin(u * Math.PI);
    return [x, y];
  };
  const halfW = (u) => (aw / 2) * (1 - 0.42 * u);
  const tube = (col, grow) => {
    ctx.beginPath();
    for (let i = 0; i <= NSEG; i++) {
      const u = i / NSEG, [x, y] = pt(u), w = halfW(u) + grow;
      if (i === 0) ctx.moveTo(x, y - w); else ctx.lineTo(x, y - w);
    }
    for (let i = NSEG; i >= 0; i--) {
      const u = i / NSEG, [x, y] = pt(u), w = halfW(u) + grow;
      ctx.lineTo(x, y + w);
    }
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };
  tube(darken(cyto, 0.4), 4);
  tube(cyto, 0);
  // the highlight along the top of the tube
  ctx.strokeStyle = alpha(lighten(cyto, 0.5), 0.55); ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= NSEG; i++) {
    const u = i / NSEG, [x, y] = pt(u);
    if (i === 0) ctx.moveTo(x, y - halfW(u) + 3); else ctx.lineTo(x, y - halfW(u) + 3);
  }
  ctx.stroke();
  if (lit > 0.04) {
    tube(alpha(c.accent, 0.12 + 0.4 * lit), -6);
    // the charge itself: a few positive ions held in the cable
    if (lit > 0.3) {
      for (let i = 0; i < 7; i++) {
        const u = 0.1 + i * 0.12, [x, y] = pt(u);
        drawIon(ctx, c, x, y, 4.2, c.accent, false);
      }
    }
  }
  // a wave, when a message is on the cable: a bright band running to the right
  if (o.wave > 0.02) {
    const u = (t * 0.42) % 1;
    const [wx, wy] = pt(u);
    const w = halfW(u) - 1;
    rr(ctx, wx - 26, wy - w, 52, w * 2, w);
    ctx.fillStyle = alpha(c.s2, 0.85);
    ctx.fill();
  }

  // the branches that receive: tapering strokes, each with twigs of its own
  for (const [dx, dy] of G.dend) {
    const ex = b.x + dx, ey = b.y + dy;
    ctx.strokeStyle = darken(cyto, 0.4); ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x + dx * 0.3, b.y + dy * 0.3);
    ctx.quadraticCurveTo(b.x + dx * 0.74, b.y + dy * 0.8, ex, ey);
    ctx.stroke();
    ctx.strokeStyle = cyto; ctx.lineWidth = 10; ctx.stroke();
    for (let i = 1; i <= 3; i++) {
      const u = 0.45 + i * 0.19;
      const tx = b.x + dx * u, ty = b.y + dy * u;
      const len = 15 + i * 2, out = i % 2 ? -1 : 1;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + out * len * 0.7, ty + (dy > 0 ? len * 0.4 : -len * 0.4), tx + out * len, ty + (dy > 0 ? len * 0.7 : -len * 0.7));
      ctx.stroke();
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(tx + out * len * 0.75, ty + (dy > 0 ? len * 0.45 : -len * 0.45));
      ctx.lineTo(tx + out * (len + 11), ty + (dy > 0 ? len * 0.2 : -len * 0.2));
      ctx.stroke();
    }
  }

  // the cell body: a blob with a cushion, a highlight, a nucleus and organelles
  blob(ctx, b.x, b.y + 4, b.r, b.r * 0.92, 8, 0.045, t * 0.9);
  ctx.fillStyle = darken(cyto, 0.34); ctx.fill();
  blob(ctx, b.x, b.y, b.r, b.r * 0.92, 8, 0.045, t * 0.9);
  ctx.fillStyle = cyto; ctx.fill();
  ellipse(ctx, b.x - b.r * 0.36, b.y - b.r * 0.44, b.r * 0.3, b.r * 0.17, -0.5);
  ctx.fillStyle = alpha(lighten(cyto, 0.6), 0.8); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 4, b.y + 2, b.r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c.s5, 0.45); ctx.fill();
  ctx.strokeStyle = alpha(darken(c.s5, 0.3), 0.8); ctx.lineWidth = 2.5; ctx.stroke();
  for (const [ox, oy, r] of [[-0.5, 0.44, 7], [0.54, 0.3, 5.5], [-0.1, -0.56, 5]]) {
    ellipse(ctx, b.x + ox * b.r, b.y + oy * b.r, r, r * 0.62, ox);
    ctx.fillStyle = alpha(c.warning, 0.75); ctx.fill();
  }
  // the hillock, where the cable leaves the body
  ctx.beginPath();
  ctx.moveTo(b.x + b.r * 0.55, b.y - 15);
  ctx.quadraticCurveTo(b.x + b.r * 1.2, b.y - 7, x0 - 12, ay - aw / 2);
  ctx.lineTo(x0 - 12, ay + aw / 2);
  ctx.quadraticCurveTo(b.x + b.r * 1.15, b.y + 13, b.x + b.r * 0.55, b.y + 15);
  ctx.closePath();
  ctx.fillStyle = cyto; ctx.fill();

  // the far end: a terminal knob with its vesicles waiting
  const tm = G.term;
  ctx.beginPath(); ctx.arc(tm.x, tm.y + 4, tm.r + 2, 0, Math.PI * 2);
  ctx.fillStyle = darken(cyto, 0.34); ctx.fill();
  ctx.beginPath(); ctx.arc(tm.x, tm.y, tm.r, 0, Math.PI * 2);
  ctx.fillStyle = cyto; ctx.fill();
  ellipse(ctx, tm.x - 7, tm.y - 8, 7, 4, -0.5);
  ctx.fillStyle = alpha(lighten(cyto, 0.6), 0.8); ctx.fill();
  for (let i = 0; i < 4; i++) {
    const a = -0.9 + i * 0.6;
    ctx.beginPath();
    ctx.arc(tm.x + Math.cos(a) * 11, tm.y + Math.sin(a) * 11, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s4, 0.85); ctx.fill();
  }
}

/**
 * A magnified patch of the wall for the explain scene: outside on the left,
 * inside on the right, one potassium leak and one sodium leak in the band.
 */
export function drawInset(ctx, c, box, o) {
  const r = o.rest, t = o.t;
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const pad = 10;
  const mx = box.x + box.w / 2 - 10, my = box.y + box.h / 2 + 8, h = box.h - 42;
  const oily = mix(c.bgSurface, c.stroke, 0.5);
  const head = lighten(oily, 0.5), tail = darken(oily, 0.28);
  const band = 26;
  const outX = box.x + pad, inX = mx + band / 2, inW = box.x + box.w - pad - inX;
  // the two fluids
  rr(ctx, outX, my - h / 2, mx - band / 2 - outX, h, 7);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.24); ctx.fill();
  rr(ctx, inX, my - h / 2, inW, h, 7);
  ctx.fillStyle = mix(c.bgSurface, lighten(c.warning, 0.35), 0.3); ctx.fill();
  // the crowds: sodium outside, potassium inside, at the levels on screen
  const dots = (x0, w, col, n) => {
    for (let i = 0; i < n; i++) {
      const px = x0 + 13 + ((i * 37) % Math.max(1, w - 26));
      const py = my - h / 2 + 13 + ((i * 53) % Math.max(1, h - 26));
      const bob = Math.sin(t * 1.6 + i * 2.4) * 1.2;
      drawIon(ctx, c, px, py + bob, 4.4, col, false);
    }
  };
  dots(outX, mx - band / 2 - outX, naCol(c), 7);
  dots(inX, inW, kCol(c), 7);
  // the bilayer: a band of heads with oily tails meeting in the middle
  rr(ctx, mx - band / 2, my - h / 2, band, h, 4);
  ctx.fillStyle = darken(oily, 0.4); ctx.fill();
  rr(ctx, mx - band / 2 + 2, my - h / 2 + 2, band - 4, h - 4, 3);
  ctx.fillStyle = oily; ctx.fill();
  for (let y = my - h / 2 + 7; y < my + h / 2 - 6; y += 8) {
    ctx.strokeStyle = tail; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx - 4, y); ctx.lineTo(mx - 4, y + 4);
    ctx.moveTo(mx + 4, y); ctx.lineTo(mx + 4, y + 4);
    ctx.stroke();
    for (const sgn of [-1, 1]) {
      ctx.beginPath(); ctx.arc(mx + sgn * (band / 2 - 3), y + 2.4, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = darken(head, 0.55); ctx.fill();
      ctx.beginPath(); ctx.arc(mx + sgn * (band / 2 - 3), y, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = lighten(head, 0.25); ctx.fill();
    }
  }
  // The two ports, and the ions going the wrong way through them. The sodium
  // pore is a third as wide and stays shut unless sodium is leaking twenty
  // times harder than potassium is, which at rest it very far from (the two
  // flows sit within about 30% of each other). That ratio is what the -95 to
  // -70 move rests on, so the drawing has to carry it too.
  const kOpen = r.on && r.jK > 0.4;
  const naOpen = r.on && r.jNa > 20 * r.jK;
  drawPore(ctx, c, mx, my - h / 4, kCol(c), kOpen, 17);
  drawPore(ctx, c, mx, my + h / 4, naCol(c), naOpen, 10);
  if (r.on) {
    const n = clamp(Math.round(r.jK / 1.6), 0, 6);
    for (let i = 0; i < n; i++) {
      const u = (t * 0.8 + i / 6) % 1;
      drawIon(ctx, c, mx + 14 - 28 * u, my - h / 4, 4.6, kCol(c), false);
    }
    const m = naOpen ? clamp(Math.round(r.jNa / 3.2), 0, 6) : 0;
    for (let i = 0; i < m; i++) {
      const u = (t * 0.8 + i / 6) % 1;
      drawIon(ctx, c, mx - 8 + 16 * u, my + h / 4, 3.2, naCol(c), false);
    }
  }
}

// -- The diya, and the hand that does not flinch --------------------------------

/** Ajji's diya: a clay lamp on a stand with a live flame. */
export function drawDiya(ctx, c, x, y, t) {
  drawFlame(ctx, c, x, y - 48, 1.05, t);
  rr(ctx, x - 26, y - 18, 52, 10, 5);
  ctx.fillStyle = darken(c.wood, 0.4); ctx.fill();
  rr(ctx, x - 20, y - 27, 40, 10, 5);
  ctx.fillStyle = c.wood; ctx.fill();
  rr(ctx, x - 6, y - 8, 12, 14, 5);
  ctx.fillStyle = darken(c.wood, 0.3); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 42, y - 38);
  ctx.quadraticCurveTo(x - 36, y - 19, x, y - 17);
  ctx.quadraticCurveTo(x + 36, y - 19, x + 42, y - 38);
  ctx.closePath();
  ctx.fillStyle = darken(c.s8, 0.4); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 37, y - 40);
  ctx.quadraticCurveTo(x - 32, y - 22, x, y - 20);
  ctx.quadraticCurveTo(x + 32, y - 22, x + 37, y - 40);
  ctx.closePath();
  ctx.fillStyle = c.s8; ctx.fill();
  ellipse(ctx, x, y - 40, 37, 9);
  ctx.fillStyle = darken(c.s8, 0.3); ctx.fill();
  ellipse(ctx, x, y - 40, 32, 6.5);
  ctx.fillStyle = mix(c.s8, c.warning, 0.5); ctx.fill();
  ellipse(ctx, x - 12, y - 41, 10, 3, -0.2);
  ctx.fillStyle = alpha(lighten(c.s2, 0.4), 0.7); ctx.fill();
}

/**
 * A hand held out over the diya, fingers towards the flame. It does not flinch,
 * so it never moves: o.flinch lifts it away, and nothing else does.
 */
export function drawHand(ctx, c, x, y, o = {}) {
  const sk = lighten(mix(c.flame, c.warning, 0.45), 0.3);
  const ink = darken(mix(c.flame, c.waste, 0.5), 0.62);
  ctx.save();
  if (o.flinch) ctx.translate(0, -18);
  // a short wrist in a sleeve, rather than an arm that stops in mid air
  const wrist = (w, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 44, y + 22);
    ctx.quadraticCurveTo(x - 32, y + 16, x - 14, y + 8);
    ctx.stroke();
  };
  wrist(24, ink); wrist(18, sk);
  ctx.save();
  ctx.translate(x - 46, y + 24);
  ctx.rotate(-0.62);
  rr(ctx, -13, -12, 26, 24, 8);
  ctx.fillStyle = ink; ctx.fill();
  rr(ctx, -15, -14, 26, 24, 8);
  ctx.fillStyle = mix(c.s5, c.bgSurface, 0.25); ctx.fill();
  ctx.restore();
  // the palm
  const palm = (dx, dy, w, col) => {
    ctx.beginPath(); ctx.ellipse(x + dx, y + dy, w, w * 0.72, -0.24, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
  };
  palm(1, 3, 24, ink);
  palm(0, 0, 24, sk);
  ellipse(ctx, x - 9, y - 9, 9, 4, -0.3);
  ctx.fillStyle = alpha(lighten(sk, 0.5), 0.7); ctx.fill();
  // four fingers, spread so each one reads on its own
  for (let i = 0; i < 4; i++) {
    const a = -1.16 + i * 0.42;
    const len = 25 - Math.abs(i - 1.2) * 3;
    const fx = x + 16 + Math.cos(a) * len, fy = y - 2 + Math.sin(a) * len;
    ctx.strokeStyle = ink; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 6, y + 1); ctx.quadraticCurveTo(x + 14, y - 8, fx, fy); ctx.stroke();
    ctx.strokeStyle = sk; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x + 6, y + 1); ctx.quadraticCurveTo(x + 14, y - 8, fx, fy); ctx.stroke();
  }
  // the thumb, tucked under
  ctx.strokeStyle = ink; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 10);
  ctx.quadraticCurveTo(x - 28, y + 2, x - 33, y - 13);
  ctx.stroke();
  ctx.strokeStyle = sk; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 10);
  ctx.quadraticCurveTo(x - 28, y + 2, x - 33, y - 13);
  ctx.stroke();
  // two knuckle lines, so the hand is not a mitten
  ctx.strokeStyle = alpha(ink, 0.45); ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 9); ctx.quadraticCurveTo(x - 1, y - 2, x - 5, y + 4);
  ctx.moveTo(x + 5, y - 7); ctx.quadraticCurveTo(x + 9, y - 1, x + 5, y + 5);
  ctx.stroke();
  ctx.restore();
}

/** A round verdict badge: a tick or a cross, in the state colour. */
export function drawBadge(ctx, c, x, y, kind, r = 15) {
  const col = kind === 'cross' ? c.bad : c.good;
  ctx.beginPath(); ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  if (kind === 'cross') {
    ctx.moveTo(x - r * 0.4, y - r * 0.4); ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4); ctx.lineTo(x - r * 0.4, y + r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.45, y + r * 0.05); ctx.lineTo(x - r * 0.12, y + r * 0.4);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
  }
  ctx.stroke();
}

export { drawBack, drawDish, drawCard, drawIon, drawCoin, drawPanel, Latch, GL, CROWD };
