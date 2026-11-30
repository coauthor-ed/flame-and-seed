/**
 * PullerKit - the shared world of the PullerStaircase family (V.5 L07 L03): the
 * inner wall of the mitochondrion as one drawn membrane band, the four protein
 * pullers set in it, the pull staircase that runs weak to strong from the carrier
 * to oxygen, the two mobile carriers that ride in the wall, and the hydrogen ions
 * that cross it. No scene class lives here.
 *
 * Coordinates are the shared 680 x 520 design space. The matrix is above the
 * wall (the carrier waits there, and the pull staircase is drawn in it), the gap
 * between the walls is below it (the ions pile up there), and the running record
 * is the strip along the bottom.
 *
 * Model numbers (the scene's own, logged in GENERATION-LOG.md):
 *   every puller holds its electrons at one potential, in volts, and the hop
 *   between two neighbours is the gap between them
 *     carrier NADH -0.32, block 1 -0.22, block 2 -0.05, the shuttle +0.10,
 *     block 3 +0.22, the small carrier +0.35, block 4 +0.50, oxygen +0.82
 *   so the carrier's run is 0.10, 0.32, 0.12, 0.13, 0.15, 0.32 V - 1.14 V in six
 *   steps, which is the slide's "a tenth of a volt here, three tenths there, a
 *   one-volt drop taken in six or seven steps"
 *   the other carrier holds its pair at -0.15 V, so its run is 0.97 V
 *   a block only pumps when the pair actually lands on it: block 1 pushes 4
 *   ions, block 2 pushes none, block 3 pushes 4, block 4 pushes 2 - 10 ions for
 *   one NADH and 6 for the other carrier
 *   one electron pair makes one water at the end
 */
import {
  W, H, rr, ellipse, pill, font, mix, lighten, darken, alpha, drawCard, mulberry32, leader,
} from '../shared/StoryKit.js';
import { drawElectron, drawProton, drawOxygen, drawBucket } from '../L05-06-02/ElectronKit.js';
import { drawVoltmeter, drawProbe } from '../L03-09-02/BatteryKit.js';

export { drawElectron, drawProton, drawOxygen, drawBucket, drawVoltmeter, drawProbe };

export const G = {
  times: String.fromCharCode(215),    // multiplication sign
  arrow: String.fromCharCode(8594),    // right arrow
  dot: String.fromCharCode(183),       // middle dot
  minus: String.fromCharCode(8722),    // minus sign
  tick: String.fromCharCode(10003),    // check mark
  cross: String.fromCharCode(10007),   // ballot x
  up: String.fromCharCode(8593),       // up arrow
};

// -- Layout (design space 680 x 520) --------------------------------------------

export const L = {
  hintY: 40,           // the phase chip along the top
  wall: { x: 16, y: 268, w: 648, h: 84 },
  blockW: 84, blockH: 54,
  blockY: 310,         // the middle of the wall, where a puller stands
  slotX: [152, 240, 322, 406, 490, 574],   // the six columns of the wall, left to right
  shutX: 322, smallX: 490,            // where the two mobile carriers sit
  nadhX: 44, o2X: 640,
  stairY0: 92, pxPerV: 122,           // the ladder, drawn to scale in volts
  riser0: 10, riserK: 24, riserMax: 0.32,
  meter: { x: 110, y: 376, w: 170, h: 76 },
  pileY: 424, pileX0: 420, pileDX: 24,
  rec: { x: 16, y: 454, w: 648, h: 58 },
  matrixTag: { x: 656, y: 56, side: 'right' },
  gapTag: { x: 656, y: 396, side: 'right' },
};

const RISER_BASE = L.riser0, RISER_K = L.riserK, RISER_MAX_V = L.riserMax;

/** A drawn riser for one hop: taller for a bigger fall, and upward when the hop is uphill. */
export function riserPx(dv) {
  const k = Math.min(1, Math.abs(dv) / RISER_MAX_V);
  const h = RISER_BASE + k * RISER_K;
  return dv >= 0 ? h : -h;
}

/** Volts as the voltmeter and the chips read them, with the ASCII minus sign. */
export function fmtVolts(v) {
  const s = Math.abs(v).toFixed(2);
  return v < 0 ? G.minus + s : s;
}

// -- The four pullers ----------------------------------------------------------

export const BLOCKS = [
  { id: 'b1', v: -0.22, pumps: 4, key: 's5', face: 'work', name: 'puller 1' },
  { id: 'b2', v: -0.05, pumps: 0, key: 's2', face: 'calm', name: 'puller 2' },
  { id: 'b3', v: 0.22, pumps: 4, key: 's3', face: 'work', name: 'puller 3' },
  { id: 'b4', v: 0.50, pumps: 2, key: 's8', face: 'work', name: 'puller 4' },
];
export const BLOCK_BY_ID = {};
for (const b of BLOCKS) BLOCK_BY_ID[b.id] = b;

export const NADH_V = -0.32;
export const OTHER_V = -0.15;            // the other kind of full carrier
export const SHUTTLE_V = 0.10;
export const SMALL_V = 0.35;
export const O2_V = 0.82;
export const NADH_TO_O2 = O2_V - NADH_V; // 1.14 V
export const OTHER_TO_O2 = O2_V - OTHER_V; // 0.97 V
export const IONS_NADH = 10;
export const IONS_OTHER = 6;

export const ORDER_RIGHT = ['b1', 'b2', 'b3', 'b4'];    // weakest to strongest
export const ORDER_WRONG = ['b4', 'b3', 'b2', 'b1'];    // Kabir's reversal
export const ORDER_SCRAMBLE = ['b3', 'b1', 'b4', 'b2']; // how the wall starts

/** The carrier that feeds the wall: what the learner puts on the weak end. */
export const CARRIERS = {
  nadh: { id: 'nadh', v: NADH_V, key: 's4', label: 'NADH', col: c => c.s4, other: false },
  other: { id: 'other', v: OTHER_V, key: 's7', label: 'a second carrier', col: c => c.s7, other: true },
};

// -- The wall --------------------------------------------------------------------

const WALL_TOP = L.wall.y;

/**
 * The membrane band across the canvas: the matrix above it, the gap below it,
 * and a bilayer of lipid heads and tails with the pullers standing in it.
 * o: { seats, t, matrix, gap }
 */
export function drawWall(ctx, c, t, o = {}) {
  const w = L.wall;
  ctx.fillStyle = alpha(mix(c.bgDeep, c.warning, 0.5), 0.4);   // the matrix, over the wall texture
  ctx.fillRect(0, 0, W, WALL_TOP);
  ctx.fillStyle = alpha(mix(c.bgDeep, c.s1, 0.5), 0.34);       // the gap between the walls
  ctx.fillRect(0, w.y + w.h, W, H - w.y - w.h);
  rr(ctx, w.x - 2, w.y + w.h + 3, w.w + 4, 12, 6);
  ctx.fillStyle = alpha(darken(c.bgDeep, 0.4), 0.5);
  ctx.fill();
  rr(ctx, w.x, w.y - 3, w.w, w.h + 6, 10);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s4, 0.4), 0.3);
  ctx.fill();
  rr(ctx, w.x, w.y, w.w, w.h, 10);
  ctx.fillStyle = mix(c.bgSurface, c.s4, 0.4);
  ctx.fill();
  // the tails, between the two rows of heads
  ctx.strokeStyle = alpha(c.labelMuted, 0.4);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = w.x + 14; x < w.x + w.w - 10; x += 22) {
    if (o.seats?.some((sx) => Math.abs(x - sx) < 52)) continue;
    ctx.moveTo(x - 4, w.y + 12); ctx.lineTo(x - 6, w.y + w.h - 12);
    ctx.moveTo(x + 4, w.y + 12); ctx.lineTo(x + 6, w.y + w.h - 12);
  }
  ctx.stroke();
  for (const y of [w.y + 8, w.y + w.h - 8]) {
    for (let x = w.x + 12; x < w.x + w.w - 8; x += 22) {
      if (o.seats?.some((sx) => Math.abs(x - sx) < 52)) continue;
      ctx.beginPath(); ctx.arc(x, y + 2, 8, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s4, 0.4); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.s4, 0.12); ctx.fill();
      ellipse(ctx, x - 2.6, y - 2.6, 2.6, 1.5, -0.5);
      ctx.fillStyle = lighten(c.s4, 0.5); ctx.fill();
    }
  }
  if (o.matrix !== false) {
    pill(ctx, c, 'the matrix', L.matrixTag.x, L.matrixTag.y, { bg: c.warning, size: 14, align: L.matrixTag.side });
  }
  if (o.gap !== false) {
    pill(ctx, c, 'the gap', L.gapTag.x, L.gapTag.y, { bg: c.s1, size: 14, align: L.gapTag.side });
  }
}

/**
 * One puller in the wall: a chunky block with a cushion, a highlight, a face and
 * a pair of grip arms. o: { measured, volts, pumps, hot, dim, t, face }
 */
export function drawBlock(ctx, c, x, y, o = {}) {
  const w = L.blockW, h = L.blockH;
  const col = o.dim ? mix(o.key ? c[o.key] : c.s5, c.bgSurface, 0.55) : c[o.key] || c.s5;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the arms that grip: they reach down toward the treads below the wall
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * (w / 2 - 12), y + h / 2 - 4);
    ctx.quadraticCurveTo(x + s * (w / 2 + 8), y + h / 2 + 12, x + s * (w / 2 - 4), y + h / 2 + 20);
    ctx.stroke();
  }
  rr(ctx, x - w / 2, y - h / 2 + 4, w, h, 11);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 11);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - w / 2 + 5, y - h / 2 + 5, w - 10, 9, 4);
  ctx.fillStyle = lighten(col, 0.42);
  ctx.fill();
  // the face
  const ink = darken(col, 0.72);
  const fx = x, fy = y - 2;
  for (const s of [-1, 1]) {
    ellipse(ctx, fx + s * 13, fy - 2, 5, 6);
    ctx.fillStyle = ink;
    ctx.fill();
    ellipse(ctx, fx + s * 13 - 1.6, fy - 3.6, 1.9, 2.2);
    ctx.fillStyle = lighten(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  if (o.face === 'calm') ctx.arc(fx, fy + 8, 8, 0.12 * Math.PI, 0.88 * Math.PI);
  else if (o.face === 'strain') { ctx.moveTo(fx - 8, fy + 12); ctx.lineTo(fx + 8, fy + 12); }
  else ctx.arc(fx, fy + 7, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.pumps) {
    // a little pump badge: this one moves ions across the wall
    ctx.beginPath();
    ctx.arc(x + w / 2 - 12, y - h / 2 - 6, 11, 0, Math.PI * 2);
    ctx.fillStyle = o.pumped ? c.s1 : darken(c.bgSurface, 0.2);
    ctx.fill();
    ctx.strokeStyle = c.s1;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 17, y - h / 2 - 6);
    ctx.lineTo(x + w / 2 - 7, y - h / 2 - 6);
    ctx.moveTo(x + w / 2 - 12, y - h / 2 - 11);
    ctx.lineTo(x + w / 2 - 12, y - h / 2 - 1);
    ctx.stroke();
  }
  if (o.measured) {
    pill(ctx, c, fmtVolts(o.volts), x, y + h / 2 - 15, { bg: c.bgSurface, ink: c.label, size: 14 });
  } else {
    // hidden until measured: a plate with no number on it
    rr(ctx, x - 34, y + h / 2 - 24, 68, 19, 9);
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/** The six columns of the inner wall, left to right. */
export const COL_X = L.slotX;
export const O2_X = 644;
export const OTHER_X = 74;            // where the second full carrier waits, in the matrix

/** The volts of every station, and what it is. */
export function stationOf(id) {
  if (id === 'shut') return { id, v: SHUTTLE_V, kind: 'mobile', key: 's6', pumps: 0, name: 'the shuttle', tag: 'a ring' };
  if (id === 'small') return { id, v: SMALL_V, kind: 'mobile', key: 'glass', pumps: 0, name: 'the small carrier', tag: 'a ring' };
  const b = BLOCK_BY_ID[id];
  return { ...b, kind: 'block', name: b.name, tag: b.name };
}

export const BLOCK_NAMES = { b1: 'the violet one', b2: 'the yellow one', b3: 'the green one', b4: 'the orange one' };

/** y of a station's rung on the pull ladder, drawn to scale in volts. */
export function rungY(v) { return L.stairY0 + (v + 0.32) * L.pxPerV; }

/**
 * The stations a carrier's pair travels through. In the real world the four
 * pullers and the two mobile carriers share one wall, and the pair from NADH
 * passes the second puller without stopping; in the reversed world there are
 * only the four pullers, strongest first, and the carriers are gone.
 * o: { world: 'real'|'wrong', order, carrier: 'nadh'|'other' }
 */
export function buildStations(o) {
  const order = o.order, wrong = o.world === 'wrong', other = o.carrier === 'other';
  const put = wrong
    ? [order[0], order[1], order[2], order[3], null, null]
    : [order[0], order[1], 'shut', order[2], 'small', order[3], null];
  const at = (col) => ({ ...stationOf(put[col]), x: COL_X[col] });
  const out = [];
  if (!wrong) {
    if (other) out.push({ id: 'start', v: OTHER_V, kind: 'start', x: OTHER_X, key: 's7', pumps: 0, name: 'a second carrier', tag: 'a second carrier' });
    else out.push({ id: 'start', v: NADH_V, kind: 'start', x: L.nadhX, key: 's4', pumps: 0, name: 'NADH', tag: 'NADH' });
  } else {
    out.push({ id: 'start', v: NADH_V, kind: 'start', x: L.nadhX, key: 's4', pumps: 0, name: 'NADH', tag: 'NADH' });
  }
  // the pair skips the second puller and the carriers' first home, in the real world
  const cols = wrong ? [0, 1, 2, 3] : (other ? [1, 2, 3, 4, 5] : [0, 2, 3, 4, 5]);
  for (const c of cols) out.push(at(c));
  out.push({ id: 'o2', v: O2_V, kind: 'o2', x: O2_X, key: 's6', pumps: 0, name: 'oxygen', tag: 'oxygen' });
  return out;
}

/** Where each puller stands, by its column, for the block-drawing pass. */
export function blockPlaces(o) {
  const wrong = o.world === 'wrong';
  const put = wrong
    ? [o.order[0], o.order[1], o.order[2], o.order[3], null, null]
    : [o.order[0], o.order[1], 'shut', o.order[2], 'small', o.order[3], null];
  const out = [];
  put.forEach((id, i) => { if (id && BLOCK_BY_ID[id]) out.push({ id, x: COL_X[i] }); });
  return out;
}

/** How many pullers push ions, and which, in this wall. */
export function pumpers(order) {
  return order.map((id) => BLOCK_BY_ID[id]).filter((b) => b.pumps > 0);
}

// -- The run ----------------------------------------------------------------------

const HOP_S = 0.9, PUSH_S = 0.75, GIVE_S = 0.6, WATER_S = 1.1;
const EASE = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * u));

/**
 * One carrier's pair of electrons walking the wall. It hops from station to
 * station, drops down the ladder by the volts between them, and every puller it
 * lands on that pushes ions throws that many hydrogen ions across the wall into
 * the gap. At oxygen the pair and two ions from the pile make one water.
 * step(d) returns the name of the hop or event that just ended.
 */
export class Run {
  constructor(o = {}) { this.reset(o); }

  reset(o = {}) {
    this.world = o.world || 'real';
    this.carrier = o.carrier || 'nadh';
    this.order = (o.order || ORDER_RIGHT).slice();
    this.stations = buildStations(this);
    this.ph = 'idle';
    this.leg = 0;              // index of the station the pair is at
    this.t = 0;
    this.uv = 0;               // progress along the current hop, 0..1
    this.ions = [];            // ions crossing the wall right now
    this.pile = 0;             // ions already heaped in the gap
    this.used = 0;             // volts given away so far
    this.hops = [];            // one entry per completed hop
    this.pushes = 0;            // pump events so far
    this.crossed = 0;           // hydrogen ions that have crossed the wall
    this.water = 0;
    this.stuck = false;
    this.landed = null;
    this.mood = 'ok';
  }

  get busy() { return this.ph !== 'idle' && this.ph !== 'done'; }
  get done() { return this.ph === 'done'; }
  get at() { return this.stations[this.leg]; }
  get next() { return this.stations[this.leg + 1] || null; }
  /** The volts still to run, from where the pair is now. */
  get toGo() { return Math.max(0, O2_V - this.at.v); }
  /** The last volts dropped, held so the chip does not change every frame. */
  get lastHop() { return this.hops.length ? this.hops[this.hops.length - 1] : null; }

  start() {
    if (this.busy) return false;
    this.reset({ world: this.world, carrier: this.carrier, order: this.order });
    this.ph = 'give';
    this.t = 0;
    return true;
  }

  /** A puller that has just taken the pair throws its hydrogen ions across. */
  _push(b) {
    if (b.kind !== 'block' || !b.pumps) return;
    for (let i = 0; i < b.pumps; i++) {
      this.ions.push({ x: b.x + (i - (b.pumps - 1) / 2) * 15, u: -i * 0.12, y: WALL_TOP - 16 });
    }
    this.pushes += 1;
    this.pile += b.pumps;
    this.crossed += b.pumps;
  }

  /** Where the pair is now, in design coordinates. */
  pos() {
    const a = this.at, b = this.next;
    if (this.ph === 'hop' && b) {
      const e = EASE(this.uv);
      return { x: a.x + (b.x - a.x) * e, y: rungY(a.v + (b.v - a.v) * e), hop: true };
    }
    return { x: a.x, y: rungY(a.v) };
  }

  step(d) {
    if (!this.busy) return '';
    this.t += d;
    for (const p of this.ions) p.u = Math.min(1, p.u + d / 0.85);
    this.ions = this.ions.filter((p) => p.u < 1);
    const end = (dur, next) => {
      if (this.t < dur) return false;
      this.t -= dur;
      this.ph = next;
      return true;
    };
    switch (this.ph) {
      case 'give':
        if (end(GIVE_S, 'hop')) return 'give';
        break;
      case 'hop': {
        this.uv = Math.min(1, this.t / HOP_S);
        const b = this.next;
        if (b.v <= this.at.v) {                 // the next puller is not stronger: stuck
          if (end(HOP_S * 0.45, 'stuck')) { this.stuck = true; this.mood = 'stuck'; return 'stuck'; }
          break;
        }
        if (end(HOP_S, 'land')) {
          this.landed = b;
          this.used += b.v - this.at.v;
          this.hops.push({ from: this.at, to: b, dv: b.v - this.at.v });
          this.leg += 1;
          this.uv = 0;
          this._push(b);            // the puller's pump, once, on the landing
          return 'hop';
        }
        break;
      }
      case 'land': {
        const b = this.at;
        this.mood = b.kind === 'block' ? 'work' : 'ok';
        if (end(PUSH_S, this.next ? 'hop' : 'water')) {
          this.mood = 'ok';
          return b.kind === 'o2' ? 'o2' : 'land';
        }
        break;
      }
      case 'water':
        if (end(WATER_S, 'done')) { this.water = 1; this.pile = Math.max(0, this.pile - 2); return 'water'; }
        break;
      case 'stuck':
        if (end(0.9, 'done')) return 'stuck';
        break;
      default:
        break;
    }
    return '';
  }

  /** The record the learner can compare: one row per hop. */
  rows() {
    return this.hops.map((h) => `${h.from.kind === 'start' ? (this.carrier === 'other' ? 'carrier' : 'NADH') : h.from.name}`
      + ` ${G.arrow} ${h.to.kind === 'o2' ? 'oxygen' : h.to.name}: ${fmtVolts(h.dv)} V`);
  }
}

// -- Drawing the ladder, the carriers and the results --------------------------------

/**
 * The pull staircase: one tread per hop, each drop drawn taller for a bigger
 * fall in volts, with the volts of the hop written on it. o: { run, on, upTo }
 * The pair rides the treads; `upTo` is how many hops are already walked.
 */
export function drawLadder(ctx, c, o = {}) {
  const st = o.stations;
  const upTo = o.upTo ?? st.length - 1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the wall of the staircase: a filled band under the treads, so it reads as land
  ctx.beginPath();
  let y = rungY(st[0].v);
  ctx.moveTo(st[0].x - 16, y);
  for (let i = 1; i < st.length; i++) {
    const prev = st[i - 1], cur = st[i];
    const y0 = rungY(prev.v), y1 = rungY(cur.v);
    ctx.lineTo(cur.x, y0);
    ctx.lineTo(cur.x, y1);
  }
  ctx.lineTo(st[st.length - 1].x + 16, y);
  ctx.lineTo(st[0].x - 16, y);
  ctx.closePath();
  ctx.fillStyle = alpha(c.s3, 0.14);
  ctx.fill();
  // the treads, as a thick line
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    ctx.beginPath();
    ctx.moveTo(st[0].x, rungY(st[0].v));
    for (let i = 1; i < st.length; i++) {
      ctx.lineTo(st[i].x, rungY(st[i - 1].v));
      ctx.lineTo(st[i].x, rungY(st[i].v));
    }
    ctx.strokeStyle = pass ? (o.col || c.s3) : darken(o.col || c.s3, 0.4);
    ctx.lineWidth = pass ? 4 : 6;
    ctx.stroke();
  }
  ctx.restore();
}

/** A short chip with the volts of one hop, beside the riser it belongs to. */
export function drawHopTag(ctx, c, a, b, x, y, text, o = {}) {
  const up = b.v <= a.v;
  const bg = up ? c.bad : (o.bg ?? c.warning);
  return pill(ctx, c, text, x, y, { bg, size: 14, ...(o.pop ? { ...o.pop } : {}) });
}

/** The two mobile carriers in the wall: a shuttle ring and a small carrier pair. */
export function drawMobile(ctx, c, x, y, kind, t, o = {}) {
  const col = kind === 'shut' ? c.s6 : c.glass;
  const r = 15;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = lighten(col, 0.35);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (let i = 0; i < (o.n ?? 0); i++) drawElectron(ctx, c, x - 6 + i * 12, y - 1, 4.4, t, { mark: false });
  if (!o.n) {
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * 4.6, y - 1.5, 1.9, 2.2);
      ctx.fillStyle = darken(col, 0.7);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Oxygen waiting at the strong end: two balls with a face on the near one. */
export function drawOxygenAt(ctx, c, x, y, t, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawOxygen(ctx, c, x - 11, y, 15);
  drawOxygen(ctx, c, x + 13, y - 13, 10);
  const ink = darken(c.s6, 0.72);
  for (const s of [-1, 1]) {
    ellipse(ctx, x - 11 + s * 5.4, y - 1, 2.6, 3);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x - 11, y + 5, 6, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** One water: a small oxygen with two pale hydrogens. */
export function drawWater(ctx, c, x, y, k, t) {
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.beginPath();
  ctx.arc(x, y + 3, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s6, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ellipse(ctx, x - 4, y - 4.5, 4, 2.2, -0.5);
  ctx.fillStyle = lighten(c.s6, 0.5);
  ctx.fill();
  for (const a of [-2.5, -0.65]) {
    const hx = x + Math.cos(a) * 22, hy = y + Math.sin(a) * 22;
    ctx.strokeStyle = alpha(c.label, 0.6);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, hy + 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.glass, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, hy, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.glass;
    ctx.fill();
  }
  ctx.restore();
}

/** The ions heaped in the gap, and the ones still crossing the wall. */
export function drawIons(ctx, c, run, t, pile = true) {
  for (const p of run.ions) {
    if (p.u < 0) continue;
    const e = EASE(p.u);
    drawProton(ctx, c, p.x, p.y + (L.pileY - 26 - p.y) * e, 7);
  }
  if (!pile) return;
  for (let i = 0; i < run.pile; i++) {
    const x = L.pileX0 + i * L.pileDX;
    drawProton(ctx, c, x, L.pileY + Math.sin(t * 2.2 + i) * 1.4, 7);
  }
}

/** The record strip along the bottom: up to four read-outs. */
export function drawRec(ctx, c, cols) {
  const s = L.rec;
  drawCard(ctx, c, s.x, s.y, s.w, s.h);
  const cw = s.w / cols.length;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  cols.forEach((col, i) => {
    const cx = s.x + cw * (i + 0.5);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.55);
    ctx.font = font(c, 700, 14);
    ctx.fillText(col.label, cx, s.y + 20);
    ctx.fillStyle = col.col || c.label;
    ctx.font = font(c, 800, 24, true);
    ctx.fillText(String(col.value), cx, s.y + 45);
  });
}

/** A row of chips, chained by measured width so they never overlap. */
export function chipRow(ctx, c, x, y, items, o = {}) {
  let px = x;
  for (const it of items) {
    const r = pill(ctx, c, it.text, px, y, {
      bg: it.bg ?? c.raised, size: it.size ?? o.size ?? 14, align: 'left', ...(it.pop ? { ...it.pop } : {}),
    });
    px = r.x0 + r.w + (o.gap ?? 9);
  }
  return px;
}
