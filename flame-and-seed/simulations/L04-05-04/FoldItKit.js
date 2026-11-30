/**
 * FoldItKit - the folded protein of L04-05-04 (Shape is the job). One shared kit
 * behind all three scenes of the folder:
 *
 *   SEQ / FOLDED / OPEN / TANGLED   one fourteen-bead protein and the three shapes
 *                                   it takes: folded into a C with a pocket, opened
 *                                   out flat, then coiled into the mat
 *   TIES                            the three weak pulls that hold the fold (oily
 *                                   beads together, a plus with a minus, a backbone
 *                                   hydrogen bond four beads along)
 *   ProteinLab                      the model: jiggle, unfold, mat, the molecule and
 *                                   the fit test. Everything is irreversible, which
 *                                   is the lesson: once the mat has formed, cooling
 *                                   does not put the fold back
 *   Flight                          one offerable piece: flies, seats, rattles or
 *                                   bounces off and settles on the floor
 *   Script                          timed actions, so a beat reads correctly even when
 *                                   it is the first beat the scene ever sees
 *   drawTank / drawThermometer      the glass tank of water and its heat readout
 *   drawFold / drawMolecule         the chain with its pocket, and the small molecule
 *   drawJaw                         a pocket close up, with the bend on show
 *   drawPan                         Ajji's hot pan and the egg that sets in it
 *   drawModelPlaque                 one model for the kitchen wall
 *   drawMark                        tick and cross, drawn as strokes
 *   drawCardLines                   the record cards
 *
 * Beads, the nimbu and the paneer pot are re-used from L04-05-01/AminoKit.js so the
 * same bead means the same thing all through Book IV L05; the two-lobe pocket follows
 * shared/WaterKit.js's hexokinase, which is how this course already draws a pocket.
 * Not a scene: nothing here extends anything.
 */
import {
  W, H, alpha, mix, darken, lighten, rr, ellipse, blob, font, pill, popAt, leader,
  mulberry32, outBack, drawWall, drawShelf, drawCard, drawFlame, drawStink, sparkle,
} from '../shared/StoryKit.js';
import { drawBead, classInfo, clsOf, chargeOf, drawNimbu, drawChargeFade, Curdle, drawPot, POT } from '../L04-05-01/AminoKit.js';
import { drawKabir } from '../shared/CastKit.js';

export * from '../shared/StoryKit.js';
export { drawBead, classInfo, clsOf, chargeOf, drawNimbu, drawChargeFade, drawKabir, Curdle, drawPot, POT };

// -- The protein ---------------------------------------------------------------

/** The sequence, one letter per bead, as L04-05-02 taught it. */
export const SEQ = 'GASKVDTGREICLV';
export const N = SEQ.length;
export const BEADS = [...SEQ].map((code, i) => ({ i, code, cls: clsOf(code), charge: chargeOf(code) }));

/** The folded shape: a C of RING_N beads, then two beads curling into the middle. */
export const RING_R = 78;
export const RING_N = 12;
export const RING_A0 = 32;
export const RING_A1 = 328;
const rad = (d) => (d * Math.PI) / 180;

export const FOLDED = [];
for (let k = 0; k < RING_N; k++) {
  const a = rad(RING_A0 + ((RING_A1 - RING_A0) * k) / (RING_N - 1));
  FOLDED.push([Math.cos(a) * RING_R, Math.sin(a) * RING_R]);
}
FOLDED.push([Math.cos(rad(282)) * 46, Math.sin(rad(282)) * 46]);
FOLDED.push([Math.cos(rad(250)) * 26, Math.sin(rad(250)) * 26]);

/**
 * Opened out: a loose globule, the way a chain with no fold lies in water. It has
 * to fit the tank beside the thermometer, and a globule is also the truer picture
 * - a chain that has lost its shape has no particular shape, and none of them.
 */
function openCoil() {
  const r = mulberry32(29);
  const pts = [];
  let a = -0.9;
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1);
    const rad = 70 - 22 * k;
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad * 0.9 + 6]);
    a += 0.52 + r() * 0.08;
  }
  return pts;
}
export const OPEN = openCoil();

/** A seeded coil, so the mat is the same tangle every run. */
function coil(seed) {
  const r = mulberry32(seed);
  const pts = [];
  let a = 0.1, rr0 = 56, dir = 1;
  for (let i = 0; i < N; i++) {
    pts.push([Math.cos(a) * rr0, Math.sin(a) * rr0 * 0.92]);
    a += dir * (0.56 + r() * 0.1);
    rr0 = 44 + r() * 12;
    if (i % 4 === 3) dir = -dir;
  }
  return pts;
}
export const TANGLED = coil(11);
export const coilFor = coil;

/** The pocket: the notch between the two arms of the C, and the two lip beads. */
export const MOUTH = [66, 0];
export const LIP_A = 0;          // lower lip
export const LIP_B = RING_N - 1; // upper lip
export const GRIP_PX = 14;       // how far each lip bends in to hold the molecule

/** One bead's place in the current shape, in coordinates local to the protein. */
export function posOf(i, fold, mat) {
  const a = FOLDED[i], b = OPEN[i], m = TANGLED[i];
  const ux = a[0] + (b[0] - a[0]) * fold;
  const uy = a[1] + (b[1] - a[1]) * fold;
  return [ux + (m[0] - ux) * mat, uy + (m[1] - uy) * mat];
}

/** The three weak pulls, found from the folded shape itself. */
function bestPair(pred, offset) {
  let best = null;
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      if (offset && Math.abs(j - i) !== offset) continue;
      if (!pred(i, j)) continue;
      const d = Math.hypot(FOLDED[i][0] - FOLDED[j][0], FOLDED[i][1] - FOLDED[j][1]);
      if (!best || d < best.d) best = { i, j, d };
    }
  }
  return best;
}
export const TIES = [
  { kind: 'oily', col: 's2', label: 'oily + oily', ...bestPair((i, j) => BEADS[i].cls === 'oily' && BEADS[j].cls === 'oily') },
  { kind: 'charge', col: 's6', label: '+ and -', ...bestPair((i, j) => BEADS[i].charge * BEADS[j].charge < 0) },
  { kind: 'hbone', col: 's7', label: 'backbone H-bond', ...bestPair(() => true, 4) },
];

// -- Layout of the observe bench ------------------------------------------------

export const TANK = { x: 18, y: 44, w: 332, h: 276 };
export const PROTEIN = { x: 166, y: 182 };      // where the folded protein sits in the tank
export const DISH = { x: 294, y: 266, r: 20 };  // the molecule's dish, bottom right of the tank
export const CARD_STATE = { x: 362, y: 48, w: 300, h: 122 };
export const CARD_LOG = { x: 362, y: 180, w: 300, h: 140 };
export const SHELF_Y = 468;
export const PAN = { x: 128, y: 418, r: 56 };
export const POT_AT = { x: 500, y: 468, s: 0.5, tx: 330, ty: 247 };  // AminoKit's pot, half size
export const NIMBU = { x: 310, y: 92, r: 13 };
export const TANK_FLOOR = TANK.y + TANK.h - 16;
export const BEAD_R = 12;

// -- Numbers -------------------------------------------------------------------

export const TEMPS = [37, 50, 70, 100];
/** How hard the chain is shaken at each temperature, 0..1. */
export const HEAT_K = { 37: 0.05, 50: 0.44, 70: 1, 100: 1 };
/** How far the thermometer's column has climbed at each temperature, 0..1. */
export const COL_K = { 37: 0.2, 50: 0.35, 70: 0.58, 100: 0.93 };
/** Pixels of tremble, so heat is seen as jiggle and not as a colour. */
export const JIG_PX = { 37: 0.5, 50: 2.2, 70: 5.4, 100: 7 };
export const UNFOLD_AT = 0.7;      // heat this hard and the fold lets go
export const FITS_UNDER = 0.25;    // the pocket still works below this much unfold
export const UNFOLD_S = 3;         // the slide's minute of heating, compressed to 3 s
export const FLY_S = 0.5;

/** Exponential approach that snaps, so every value ends at an exact target. */
function easeTo(v, target, d, rate, eps = 0.004) {
  if (Math.abs(target - v) < eps) return target;
  const nv = v + (target - v) * Math.min(1, d * rate);
  return Math.abs(target - nv) < eps ? target : nv;
}

/**
 * Pop-in for a chip that appears on an event rather than on a beat. The caller
 * keeps a 0..1 counter that stops at 1, so nothing is still moving when the loop
 * parks (a popAt(this.age) would read fine too, but this one is per-chip).
 */
export function popChip(k) {
  if (k <= 0) return null;
  return { scale: outBack(Math.min(1, k)), alpha: Math.min(1, k * 2) };
}

// -- Flight: one piece offered to a pocket --------------------------------------

/**
 * A molecule on its way somewhere. fly (half a second, arcing) -> onArrive decides;
 * then it either seats (and may rattle for a moment) or falls, bounces once and
 * stops. Nothing here moves for ever, so a scene that waits on it comes to rest.
 */
export class Flight {
  constructor(o = {}) {
    this.st = 'wait';
    this.stT = 0;
    this.x = o.x ?? 0;
    this.y = o.y ?? 0;
    this.fx = this.x; this.fy = this.y;
    this.tx = this.x; this.ty = this.y;
    this.lift = o.lift ?? 24;
    this.floor = o.floor ?? 0;
    this.vx = 0; this.vy = 0;
    this.bx = this.x; this.by = this.y;   // where it sits once seated
    this.rattleK = 0;
    this.onArrive = null;
  }

  begin(fx, fy, tx, ty) {
    this.fx = fx; this.fy = fy; this.tx = tx; this.ty = ty;
    this.st = 'fly'; this.stT = 0; this.vx = 0; this.vy = 0; this.rattleK = 0;
  }

  /** It reached the pocket: outcome 'seat' grips it, 'fall' bounces it away. */
  land(outcome) {
    this.stT = 0;
    if (outcome === 'fall') {
      this.st = 'fall';
      this.vx = this.tx === this.fx ? 0 : (this.tx > this.fx ? 130 : -130);
      this.vy = -100;
    } else {
      this.st = 'seat';
      this.bx = this.x; this.by = this.y;
    }
  }

  /** Already in the pocket, but only rattling. */
  rattle() { this.st = 'seat'; this.stT = 0; this.rattleK = 1; this.bx = this.tx; this.by = this.ty; }

  /** Put the piece where it should already be, without flying it there. */
  put(x, y, st = 'seat') {
    this.st = st; this.stT = 0; this.vx = 0; this.vy = 0; this.rattleK = 0;
    this.x = x; this.y = y; this.bx = x; this.by = y;
  }

  /** Knocked out of the pocket by something that happened. */
  eject(vx = 120, vy = -110) {
    this.st = 'fall'; this.stT = 0; this.vx = vx; this.vy = vy; this.rattleK = 0;
  }

  step(d) {
    if (this.st === 'fly') {
      this.stT += d;
      const u = Math.min(1, this.stT / FLY_S);
      const e = u * u * (3 - 2 * u);
      this.x = this.fx + (this.tx - this.fx) * e;
      this.y = this.fy + (this.ty - this.fy) * e - this.lift * Math.sin(Math.PI * u);
      if (u >= 1) { this.x = this.tx; this.y = this.ty; this.onArrive?.(this); }
    } else if (this.st === 'fall') {
      this.stT += d;
      this.vy += 900 * d;
      this.x += this.vx * d;
      this.y += this.vy * d;
      this.vx *= Math.max(0, 1 - 1.4 * d);
      if (this.y >= this.floor) {
        this.y = this.floor;
        if (Math.abs(this.vy) < 45) { this.vy = 0; this.vx = 0; this.st = 'rest'; }
        else { this.vy = -this.vy * 0.3; this.vx *= 0.45; }
      }
      if (this.stT > 4) { this.vx = 0; this.vy = 0; this.st = 'rest'; }
    } else if (this.st === 'seat') {
      this.rattleK = easeTo(this.rattleK, 0, d, 1 / 1.2, 0.01);
    }
  }

  moving() { return this.st === 'fly' || this.st === 'fall' || this.rattleK > 0; }

  /** Still on its way: a rattle in the pocket does not block the next offer. */
  inFlight() { return this.st === 'fly' || this.st === 'fall'; }

  /** Where to draw it, with the rattle tremor folded in. */
  at(t) {
    if (this.st !== 'seat') return [this.x, this.y];
    const k = this.rattleK;
    return [this.bx + Math.sin(t * 27) * 3.4 * k, this.by + Math.cos(t * 23) * 2.2 * k];
  }
}

// -- The model -------------------------------------------------------------------

/**
 * The protein on the bench. Everything the three scenes read comes from here:
 *   temp / acidOn   what the learner has done
 *   loose           the reversible wobble heat gives at 50 C
 *   fold            the irreversible unfold, 0 folded to 1 loose chain
 *   mat             the tangle with the neighbouring chains, and it stays
 *   mol             the small molecule and the last fit test
 * step(d) hands back the names of the things that just happened, so a scene can
 * write one line in its log per event instead of one per frame.
 */
export class ProteinLab {
  constructor(o = {}) {
    this.seed = o.seed ?? 11;
    this.reset();
  }

  reset() {
    this.t = 0;
    this.temp = 37;
    this.colK = COL_K[37];
    this.jig = JIG_PX[37];
    this.acidOn = false;
    this.acid = 0;
    this.loose = 0;
    this.fold = 0;
    this.mat = 0;
    this.matAllowed = true;    // a chain with no neighbours cannot tangle
    this.grip = 0;
    this.ions = [];
    this.fitsNow = null;           // what the last fit test found (fits() is the method)
    this.tries = 0;
    this.matCalled = false;
    this.pending = [];             // events raised outside the step, drained by step()
    this.mol = new Flight({ x: DISH.x, y: DISH.y, floor: TANK_FLOOR - 6 });
    this.mol.onArrive = () => this._arrive();
  }

  // -- what the learner does ---------------------------------------------------

  setTemp(deg) {
    this.temp = deg;
    this._ejectIfLost();
    return [`heat${deg}`];
  }

  cool() { return this.setTemp(37); }

  addNimbu() {
    this.acidOn = true;
    const r = mulberry32(this.seed + this.ions.length + 5);
    for (let i = 0; i < 9; i++) {
      this.ions.push({
        x: NIMBU.x - 6 + r() * 12, y: NIMBU.y + 6 + r() * 14,
        ax: 0, ay: 0, life: 0, max: 2.1 + r() * 0.5, ph: r() * 6.3,
      });
    }
    for (const n of this.ions) {
      const tgt = this._ionTarget(n);
      n.ax = (tgt[0] - n.x) / n.max;
      n.ay = (tgt[1] - n.y) / n.max;
    }
    this._ejectIfLost();
    return ['nimbu'];
  }

  /** Offer the molecule to the pocket. Returns false when one is already in flight. */
  tryFit() {
    if (this.mol.st === 'fly') return false;
    this.tries++;
    this.mol.begin(this.mol.x, this.mol.y, PROTEIN.x + MOUTH[0], PROTEIN.y + MOUTH[1]);
    return true;
  }

  _ionTarget(n) {
    // aim at the first bead that carries a charge, in its current place
    const live = Math.max(0.05, 1 - this.acid);
    for (let i = 0; i < N; i++) {
      if (!BEADS[i].charge) continue;
      const p = posOf(i, this.fold, this.mat);
      const px = PROTEIN.x + p[0], py = PROTEIN.y + p[1] - 8;
      if (live < 1 || i % 2 === (n.ph | 0) % 2) return [px, py];
    }
    return [PROTEIN.x, PROTEIN.y];
  }

  _ejectIfLost() {
    if (this.mol.st === 'seat' && !this._fits()) {
      this.mol.eject(110, -120);
      this.pending.push('eject');
    }
  }

  // -- reading the model ---------------------------------------------------------

  _fits() { return this.fold < FITS_UNDER; }
  fits() { return this._fits(); }
  chargeK() { return Math.max(0, 1 - this.acid); }
  heatK() { return HEAT_K[this.temp] ?? 0; }
  /** How badly the fold is shaken, 0..1, for the thermometer and the shimmer. */
  hot() { return this.heatK(); }
  /** The fold's name, for a chip. */
  foldWord() {
    if (this.acidOn && this.fold > FITS_UNDER) return 'gone: nimbu';
    if (this.fold > 0.85) return 'gone';
    if (this.fold > FITS_UNDER) return 'unfolding';
    if (this.loose > 0.2) return 'loose';
    return 'intact';
  }
  /** What the egg white in the pan is doing: it sets as the protein unfolds. */
  eggK() { return this.fold; }
  /** What the pot is doing: the nimbu is what curdles milk, as in L04-05-01. */
  milkK() { return this.acid; }

  // -- the tick of the clock -------------------------------------------------------

  step(d) {
    this.t += d;
    const ev = this.pending;
    this.pending = [];
    const drive = this.heatK();
    this.loose = easeTo(this.loose, Math.max(0, (drive - 0.1) / 0.9), d, 1.5);
    const hard = (drive >= UNFOLD_AT ? 1 : 0) || (this.acidOn ? 1 : 0);
    if (hard) {
      const was = this.fold;
      this.fold = Math.min(1, this.fold + d / UNFOLD_S);
      if (was < FITS_UNDER && this.fold >= FITS_UNDER) ev.push('unfold');
    }
    this.mat = easeTo(this.mat, this.matAllowed && this.fold > 0.35 ? 1 : 0, d, 0.9);
    if (this.mat > 0.9 && !this.matCalled) { this.matCalled = true; ev.push('mat'); }
    this.acid = easeTo(this.acid, this.acidOn ? 1 : 0, d, 1 / 1.2, 0.006);
    this.colK = easeTo(this.colK, COL_K[this.temp] ?? COL_K[37], d, 2.2);
    this.jig = easeTo(this.jig, JIG_PX[this.temp] ?? 0, d, 2.2);
    this.grip = easeTo(this.grip, this.mol.st === 'seat' && this._fits() ? 1 : 0, d, 3, 0.01);

    for (const n of this.ions) {
      n.life += d;
      n.x += n.ax * d;
      n.y += n.ay * d;
    }
    this.ions = this.ions.filter((n) => n.life < n.max);

    this.mol.step(d);
    this._ejectIfLost();
    return ev;
  }

  _arrive() {
    if (this._fits()) {
      this.fitsNow = true;
      this.mol.land('seat');
      this.mol.rattleK = this.loose > 0.2 ? 0.55 : 0.2;
      this.pending.push('grip');
    } else {
      this.fitsNow = false;
      this.mol.land('fall');
      this.pending.push('reject');
    }
  }

  moving() {
    return this.mol.moving() || this.ions.length > 0
      || Math.abs(this.loose - Math.max(0, (this.heatK() - 0.1) / 0.9)) > 0.004
      || (this.heatK() >= UNFOLD_AT || this.acidOn) && this.fold < 1
      || Math.abs(this.mat - (this.matAllowed && this.fold > 0.35 ? 1 : 0)) > 0.004
      || Math.abs(this.acid - (this.acidOn ? 1 : 0)) > 0.006
      || Math.abs(this.colK - (COL_K[this.temp] ?? COL_K[37])) > 0.004
      || Math.abs(this.jig - (JIG_PX[this.temp] ?? 0)) > 0.004
      || Math.abs(this.grip - (this.mol.st === 'seat' && this._fits() ? 1 : 0)) > 0.01;
  }
}

// -- Script: the timed actions a beat runs -----------------------------------------

/** A list of { at, do } actions run against this.age, so a beat reads from any start. */
export class Script {
  constructor(acts, startAt = 0) { this.set(acts || [], startAt); }
  set(acts, startAt = 0) {
    this.acts = acts.map((a) => ({ at: a.at, do: a.do }));
    this.startAt = startAt;
    this.done = this.acts.length === 0;
  }
  step(age) {
    const t = age - this.startAt;
    for (const a of this.acts) if (!a.ran && t >= a.at) { a.ran = true; a.do(); }
    this.done = this.acts.every((a) => a.ran);
    return this.done;
  }
}

/**
 * A protein that is simply folded and holding still - the left-hand panel of a
 * comparison, where only the molecule moves. Reads everything drawFold asks for.
 */
export function restLab() {
  return { fold: 0, mat: 0, loose: 0, jig: 0.5, grip: 1, chargeK: () => 1, acid: 0 };
}

/** The same chain, opened out: fold 1, no mat. */
export function looseLab() {
  return { fold: 1, mat: 0, loose: 0, jig: 0.5, grip: 0, chargeK: () => 1, acid: 0 };
}

// -- The tank, the water and the heat -----------------------------------------------

/** The glass tank of water. hot 0..1 warms the water and starts a shimmer. */
export function drawTank(ctx, c, box, hot = 0, t = 0) {
  const { x, y, w, h } = box;
  rr(ctx, x + 4, y + 6, w, h, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.32);
  ctx.fill();
  // the water, warm-shifted when it is hot
  const water = mix(mix(c.bgSurface, c.s1, 0.34), c.warning, 0.1 * hot);
  ctx.save();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 10);
  ctx.clip();
  ctx.fillStyle = water;
  ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
  // the water's surface
  ctx.beginPath();
  ctx.moveTo(x + 5, y + 22);
  for (let i = 0; i <= 8; i++) {
    ctx.lineTo(x + 5 + ((w - 10) * i) / 8, y + 22 + Math.sin(t * 1.7 + i * 1.1) * 2.2);
  }
  ctx.lineTo(x + w - 5, y + 40);
  ctx.lineTo(x + 5, y + 40);
  ctx.closePath();
  ctx.fillStyle = lighten(water, 0.16);
  ctx.fill();
  // three lazy air bubbles
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.12 + i * 0.37) % 1);
    const bx = x + 40 + i * 118 + Math.sin(t + i) * 5;
    const by = y + h - 20 - u * (h - 70);
    ellipse(ctx, bx, by, 4.2, 4.2);
    ctx.fillStyle = alpha(lighten(water, 0.5), 0.75);
    ctx.fill();
  }
  // the shimmer over hot water
  if (hot > 0.35) {
    ctx.strokeStyle = alpha(lighten(mix(c.glass, c.label, 0.3), 0.3), (hot - 0.35) * 0.9);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const bx = x + 96 + i * 128;
      ctx.beginPath();
      ctx.moveTo(bx, y + h - 60);
      ctx.quadraticCurveTo(bx + 6, y + h - 96, bx, y + h - 132);
      ctx.quadraticCurveTo(bx - 6, y + h - 164, bx, y + h - 190);
      ctx.stroke();
    }
  }
  ctx.restore();
  // the glass: highlight down the left wall, then the rim
  rr(ctx, x + 14, y + 20, 10, h - 52, 5);
  ctx.fillStyle = alpha(mix(c.glass, c.label, 0.55), 0.5);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 4;
  ctx.stroke();
}

/** A thermometer standing in the tank. The number is on its own plate. */
export function drawThermometer(ctx, c, x, top, bot, deg, colK, o = {}) {
  const w = 18, bulb = 13;
  const ty = (v) => bot - bulb - ((v - 20) / 85) * (bot - top - 24);
  const col = c.flame;
  // the tube
  rr(ctx, x - w / 2 + 3, top + 3, w, bot - top - bulb + 8, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, top, w, bot - top - bulb + 8, 9);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.45);
  ctx.fill();
  // the mercury, from the bulb up to the reading
  const hy = top + ((bot - bulb - top) * (1 - Math.max(0, Math.min(1, colK))));
  ctx.fillStyle = col;
  ctx.fillRect(x - 4, hy, 8, bot - bulb - hy);
  ellipse(ctx, x, bot - bulb + 2, bulb, bulb);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 4, bot - bulb - 3, 4, 3);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  rr(ctx, x - w / 2, top, w, bot - top - bulb + 8, 9);
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the two ends of the scale, and the ticks between
  ctx.strokeStyle = alpha(c.stroke, 0.95);
  ctx.lineWidth = 2;
  for (const v of [37, 50, 70, 100]) {
    const y = ty(v);
    ctx.beginPath();
    ctx.moveTo(x + w / 2 + 1, y);
    ctx.lineTo(x + w / 2 + (v === 37 || v === 100 ? 9 : 6), y);
    ctx.stroke();
  }
  // the reading, on its own plate so the number never sits on the water
  rr(ctx, x - 25, top - 48, 50, 40, 8);
  ctx.fillStyle = c.raised;
  ctx.fill();
  ctx.font = font(c, 800, 18, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText(`${Math.round(deg)}\u00b0`, x, top - 28);
  void o;
}

// -- The protein, its ties and the pocket -------------------------------------------

/** The three weak pulls, drawn as links between the two beads that make each one. */
function drawTies(ctx, c, pts, lab, scale) {
  const k = Math.max(0, 1 - lab.fold * 1.5);
  if (k <= 0.02) return;
  ctx.save();
  ctx.globalAlpha *= k;
  for (const tie of TIES) {
    const a = pts[tie.i], b = pts[tie.j];
    const col = c[tie.col];
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const p of [a, b]) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
    // the clasp in the middle, so the card's swatch has something to match
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    ctx.beginPath();
    ctx.arc(mx, my + 3, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx, my, 8, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx - 2.5, my - 2.5, 3, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  ctx.restore();
  void scale;
}

/**
 * The chain, in its current shape, in coordinates local to (x, y). o:
 *   lab, t, ties, neighbours, alpha, beadR, gripK (the lips bending in)
 */
export function drawFold(ctx, c, o) {
  const lab = o.lab;
  const t = o.t ?? 0;
  const s = o.beadR ?? BEAD_R;
  const k = o.s ?? 1;
  const ox = o.x ?? 0;
  const oy = o.y ?? 0;
  const pts = foldPts(lab, o);
  const jig = lab.jig * (0.35 + 0.65 * lab.loose + 0.5 * lab.fold);
  const ax = (i) => (Math.sin(t * 8.1 + i * 1.9) * jig * 0.8) * (0.2 + lab.fold);
  const ay = (i) => (Math.cos(t * 7.3 + i * 2.3) * jig) * (0.2 + lab.fold);

  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;

  // the neighbouring chains, squeezed in once the mat forms
  if (o.neighbours && lab.mat > 0.03) {
    const nb = [coilFor(31), coilFor(47)];
    const off = [[0, -48], [0, 46]];
    nb.forEach((chain, ci) => {
      ctx.save();
      ctx.globalAlpha *= 0.75 * lab.mat;
      const kk = 0.78 * k;
      const np = chain.map((p, i) => [
        p[0] * kk + ox + off[ci][0] * k + Math.sin(t * 6 + i) * 0.9 * lab.jig,
        p[1] * kk + oy + off[ci][1] * k + Math.cos(t * 5.4 + i * 1.4) * 0.9 * lab.jig,
      ]);
      drawChain(ctx, c, np, s * 0.86, t, lab, true, o, null);
      ctx.restore();
    });
  }

  drawChain(ctx, c, pts.map((p, i) => [p[0] + ax(i), p[1] + ay(i)]), s, t, lab, false, o,
    [ox + MOUTH[0] * k, oy + MOUTH[1] * k]);
  if (o.ties) drawTies(ctx, c, pts, lab, s);
  ctx.restore();
}

/** Where every bead is right now, in canvas coordinates. */
export function foldPts(lab, o = {}) {
  const k = o.s ?? 1;
  const ox = o.x ?? 0;
  const oy = o.y ?? 0;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const p = posOf(i, lab.fold, lab.mat);
    pts.push([p[0] * k + ox, p[1] * k + oy]);
  }
  // the two lips bend in on the molecule
  const g = (o.gripK ?? lab.grip) * (1 - lab.fold);
  if (g > 0.002) {
    pts[LIP_A][1] -= GRIP_PX * g * k;
    pts[LIP_B][1] += GRIP_PX * g * k;
  }
  return pts;
}

function drawChain(ctx, c, pts, s, t, lab, faded, o = {}, mouth = null) {
  const backbone = faded ? mix(c.stroke, c.labelMuted, 0.4) : c.stroke;
  ctx.lineCap = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.beginPath();
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
    ctx.strokeStyle = alpha(darken(backbone, 0.35), 0.95);
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = mix(backbone, c.label, faded ? 0.15 : 0.42);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // the pocket's shadow, in the notch between the two arms
  if (!faded && mouth) {
    const k = 1 - lab.fold;
    if (k > 0.02) {
      ellipse(ctx, mouth[0], mouth[1], 21 * k + 3, 24 * k + 3);
      ctx.fillStyle = alpha(c.bgDeep, 0.22 * k);
      ctx.fill();
    }
  }
  for (let i = 0; i < pts.length; i++) {
    const b = BEADS[i];
    drawBead(ctx, c, pts[i][0], pts[i][1], s, {
      t, ph: i * 1.7, col: c[classInfo(b.cls).col],
      face: o.face ?? (lab.fold > 0.6 ? 'squint' : 'happy'),
      alpha: faded ? 0.9 : undefined,
    });
    if (b.charge) {
      drawChargeFade(ctx, c, pts[i][0], pts[i][1] - s - 7, Math.max(3.5, s * 0.26),
        lab.chargeK(), b.charge);
    }
  }
}

/**
 * The small molecule. lobes 3 is the one the pocket fits, lobes 4 is the other
 * shape, and r scales it for the slightly-too-small one. It has a face, because
 * the whole lesson is about whether it is held or turned away.
 */
export function drawMolecule(ctx, c, x, y, r, o = {}) {
  const lobes = o.lobes ?? 3;
  const col = o.col ?? (lobes === 3 ? c.broth : c.s5);
  const mood = o.mood ?? 'happy';
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const petal = (dx, dy) => {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  };
  const off = r * 0.62;
  const spots = lobes === 3
    ? [[-off * 0.9, off * 0.5], [off * 0.9, off * 0.5], [0, -off * 0.95]]
    : [[-off * 0.9, 0], [0, -off * 0.95], [off * 0.9, 0], [0, off * 0.95]];
  // cushion under everything
  ctx.fillStyle = darken(col, 0.32);
  for (const [dx, dy] of spots) { ctx.beginPath(); ctx.arc(x + dx, y + dy + 4, r * 0.62, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath();
  ctx.arc(x, y + 4, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy] of spots) petal(dx, dy);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  // highlight
  ellipse(ctx, x - r * 0.3, y - r * 0.42, r * 0.26, r * 0.14, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  // face
  const ink = darken(col, 0.68);
  for (const s2 of [-1, 1]) {
    if (mood === 'squint') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + s2 * r * 0.3 - r * 0.09, y - r * 0.02 + r * 0.07);
      ctx.lineTo(x + s2 * r * 0.3 + r * 0.09, y - r * 0.02 - r * 0.07);
      ctx.stroke();
    } else {
      ellipse(ctx, x + s2 * r * 0.3, y - r * 0.04, r * 0.11, r * 0.13);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'oh') ctx.arc(x, y + r * 0.26, r * 0.13, 0, Math.PI * 2);
  else if (mood === 'flat') { ctx.moveTo(x - r * 0.16, y + r * 0.3); ctx.lineTo(x + r * 0.16, y + r * 0.3); }
  else ctx.arc(x, y + r * 0.2, r * 0.18, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** A shallow tray, for a molecule waiting to be offered. */
export function drawTray(ctx, c, x, y, r, o = {}) {
  ellipse(ctx, x, y + 5, r + 4, (r + 4) * 0.4);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, r + 4, (r + 4) * 0.4);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.4);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
  ctx.fill();
  if (o.mol !== false) {
    drawMolecule(ctx, c, x, y - (o.r ?? 11) * 0.35, o.r ?? 11, { lobes: o.lobes ?? 3, col: o.col, mood: 'flat' });
  }
}

/** The molecule waiting in its dish, with the dish itself. */
export function drawDish(ctx, c, o = {}) {
  drawTray(ctx, c, DISH.x, DISH.y, DISH.r, o);
}

/**
 * A pocket close up. The flexible kind is two lobes that bend in on the molecule
 * (bend 0 is the rest shape, drawn as a dashed outline too, so the bending is
 * visible); the rigid kind is a fixed keyhole of two flat plates that never move.
 * o: { bend, rigid, slot (the radius the pocket is being asked to hold), col }
 */
export function drawJaw(ctx, c, x, y, o = {}) {
  const bend = o.bend ?? 0;
  const col = o.col ?? c.s4;
  const slot = o.slot ?? 18;
  const rest = 26;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.rigid) {
    // two flat plates and a snug round hole: the same hole whatever is offered
    const half = 20;
    for (const s2 of [-1, 1]) {
      const py = y + s2 * (half + 13);
      rr(ctx, x - 46, py - 12, 92, 24, 5);
      ctx.fillStyle = darken(col, 0.34);
      ctx.fill();
      rr(ctx, x - 46, py - 16, 92, 24, 5);
      ctx.fillStyle = col;
      ctx.fill();
      rr(ctx, x - 38, py - 14, 22, 6, 3);
      ctx.fillStyle = lighten(col, 0.4);
      ctx.fill();
      for (const dx of [-34, 34]) {
        ctx.beginPath();
        ctx.arc(x + dx, py - 4, 4, 0, Math.PI * 2);
        ctx.fillStyle = darken(col, 0.45);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + dx - 1, py - 5, 1.6, 0, Math.PI * 2);
        ctx.fillStyle = lighten(col, 0.5);
        ctx.fill();
      }
      // the lip that pinches the hole
      ctx.beginPath();
      ctx.moveTo(x - 14, py - s2 * 12);
      ctx.quadraticCurveTo(x, y + s2 * half, x + 14, py - s2 * 12);
      ctx.lineTo(x + 14, py - s2 * 6);
      ctx.quadraticCurveTo(x, y + s2 * (half + 6), x - 14, py - s2 * 6);
      ctx.closePath();
      ctx.fillStyle = darken(col, 0.2);
      ctx.fill();
    }
    ellipse(ctx, x, y, half - 1, half - 3);
    ctx.fillStyle = alpha(c.bgDeep, 0.35);
    ctx.fill();
    ctx.restore();
    return;
  }
  // the rest outline, so the bend is something you can see
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.6);
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 6]);
  for (const s2 of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - 40, y + s2 * (rest + 22));
    ctx.quadraticCurveTo(x + 6, y + s2 * (rest + 30), x + 44, y + s2 * (rest + 6));
    ctx.stroke();
  }
  ctx.restore();
  const half = rest - Math.max(0, rest - (slot + 2)) * bend;
  const lobe = (s2) => {
    const cy = y + s2 * (half + 19);
    const rot = s2 * 0.12 * bend;
    ctx.save();
    ctx.translate(x, cy);
    ctx.rotate(rot);
    blob(ctx, 0, 0, 42, 20, 8, 0.05, s2 * 1.4);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    blob(ctx, 0, -4, 42, 20, 8, 0.05, s2 * 1.4);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -14, -12, 15, 6, -0.2);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
    // three beads on the outer face, so the lobe reads as part of the chain
    for (let i = 0; i < 3; i++) {
      const bx = -20 + i * 20;
      ctx.beginPath();
      ctx.arc(bx, s2 * 4, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = mix(col, c.bgSurface, 0.25);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx - 2, s2 * 4 - 2, 3, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.35);
      ctx.fill();
    }
    ctx.restore();
  };
  lobe(-1);
  lobe(1);
  if (bend < 0.9) {
    ellipse(ctx, x, y, 34, 12 + (1 - bend) * 14);
    ctx.fillStyle = alpha(c.bgDeep, 0.3);
    ctx.fill();
  }
  ctx.restore();
}

// -- Marks, cards and the wall ------------------------------------------------------

/** A verdict disc with a tick or a cross inside, both drawn as strokes. */
export function drawMark(ctx, c, x, y, r, ok, o = {}) {
  const col = ok ? c.good : c.bad;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y + r * 0.04);
    ctx.lineTo(x - r * 0.12, y + r * 0.38);
    ctx.lineTo(x + r * 0.5, y - r * 0.4);
  } else {
    ctx.moveTo(x - r * 0.36, y - r * 0.36);
    ctx.lineTo(x + r * 0.36, y + r * 0.36);
    ctx.moveTo(x + r * 0.36, y - r * 0.36);
    ctx.lineTo(x - r * 0.36, y + r * 0.36);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * A record card: a panel card, a title chip on its top edge and rows of short text
 * with a ruled line between them. rows: [{ text, col }].
 */
export function drawCardLines(ctx, c, box, title, rows, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h, o.alpha);
  if (title) pill(ctx, c, title, box.x + 8, box.y, { bg: o.titleBg ?? c.accent, size: 14, align: 'left' });
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  rows.slice(0, o.max ?? 5).forEach((row, i) => {
    const y = box.y + 40 + i * 23;
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = row.col ?? c.label;
    if (row.swatch) {
      ctx.beginPath();
      ctx.arc(box.x + 14, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = c[row.swatch];
      ctx.fill();
      ctx.beginPath();
      ctx.arc(box.x + 12, y - 2, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c[row.swatch], 0.55);
      ctx.fill();
    }
    ctx.fillText(row.text, box.x + (row.swatch ? 28 : 16), y);
    if (row.mark != null) drawMark(ctx, c, box.x + box.w - 22, y, 9, row.mark);
    if (i < Math.min(rows.length, o.max ?? 5) - 1) {
      ctx.beginPath();
      ctx.moveTo(box.x + 14, y + 12);
      ctx.lineTo(box.x + box.w - 14, y + 12);
      ctx.strokeStyle = alpha(c.stroke, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
  ctx.restore();
}

/**
 * One model on the kitchen wall. kind: hill, tug, crowd or lock. pop 0..1 brings
 * it in with an outBack, the way the new plaque arrives on the Lock and Shape beat.
 */
export function drawModelPlaque(ctx, c, x, y, w, h, kind, name, pop = 1, col = null) {
  ctx.save();
  const s = outBack(pop);
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(s, s);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  drawCard(ctx, c, x, y, w, h);
  const cx = x + w / 2, cy = y + h / 2 - 4;
  if (kind === 'hill') {
    ctx.beginPath();
    ctx.moveTo(x + 12, y + h - 14);
    ctx.quadraticCurveTo(cx, y + 4, x + w - 12, y + h - 14);
    ctx.closePath();
    ctx.fillStyle = mix(c.raised, c.stroke, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 6, cy - 2, 7, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 4, cy - 4, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.s2, 0.55);
    ctx.fill();
  } else if (kind === 'tug') {
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + 2);
    ctx.lineTo(cx + 26, cy - 2);
    ctx.strokeStyle = c.wood;
    ctx.lineWidth = 4;
    ctx.stroke();
    for (const s2 of [-1, 1]) {
      const bx = cx + s2 * 26;
      ctx.beginPath();
      ctx.arc(bx, cy, 12, 0, Math.PI * 2);
      ctx.fillStyle = s2 < 0 ? c.s1 : c.s6;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx - 3, cy - 4, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = lighten(s2 < 0 ? c.s1 : c.s6, 0.6);
      ctx.fill();
    }
  } else if (kind === 'crowd') {
    rr(ctx, x + 14, y + 16, w - 28, h - 32, 7);
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
    const r = mulberry32(5);
    for (let i = 0; i < 11; i++) {
      ctx.beginPath();
      ctx.arc(x + 22 + r() * (w - 44), y + 22 + r() * (h - 44), 4, 0, Math.PI * 2);
      ctx.fillStyle = c.s3;
      ctx.fill();
    }
  } else {
    drawJaw(ctx, c, cx, cy + 4, { bend: 1, col: col ?? c.s4 });
    drawMolecule(ctx, c, cx, cy + 4, 7, { lobes: 3 });
  }
  ctx.restore();
  pill(ctx, c, name, x + w / 2, y + h + 14, { bg: kind === 'lock' ? c.accent : c.labelMuted, size: 14, scale: s });
}

// -- Ajji's pan and egg ---------------------------------------------------------------

/**
 * The hot pan, with the egg white setting in it. set 0..1 is the unfold reading:
 * a clear, spreading white at 0 and a firm, lumpy white at 1. hot 0..1 is the flame.
 */
export function drawPan(ctx, c, x, y, r, o = {}) {
  const set = Math.max(0, Math.min(1, o.set ?? 0));
  const hot = Math.max(0, Math.min(1, o.hot ?? 0));
  const t = o.t ?? 0;
  // the hob plate the pan stands on
  ellipse(ctx, x, y + r * 0.42, r * 1.36, r * 0.4);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  ellipse(ctx, x, y + r * 0.42, r * 1.36, r * 0.4);
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the flame in front of the pan, and one at each side of it
  if (hot > 0.04) {
    drawFlame(ctx, c, x, y + r * 0.5, 0.3 * hot, t);
  }
  // the handle, behind the pan
  const hx = x - r - 44;
  rr(ctx, hx, y - 8, 52, 17, 8);
  ctx.fillStyle = darken(c.raised, 0.35);
  ctx.fill();
  rr(ctx, hx, y - 12, 52, 17, 8);
  ctx.fillStyle = c.raised;
  ctx.fill();
  ellipse(ctx, hx + 12, y - 3, 5, 6);
  ctx.fillStyle = darken(c.bgSurface, 0.2);
  ctx.fill();
  // the pan: dark metal, so the white egg reads on it in both themes
  ellipse(ctx, x, y + 5, r, r * 0.38);
  ctx.fillStyle = darken(c.raised, 0.4);
  ctx.fill();
  ellipse(ctx, x, y, r, r * 0.38);
  ctx.fillStyle = mix(c.stroke, c.bgDeep, 0.34);
  ctx.fill();
  ellipse(ctx, x, y - 2, r * 0.9, r * 0.32);
  ctx.fillStyle = mix(c.stroke, c.bgDeep, 0.1);
  ctx.fill();
  ellipse(ctx, x - r * 0.4, y - 4, r * 0.3, r * 0.08, -0.2);
  ctx.fillStyle = alpha(lighten(c.stroke, 0.4), 0.5);
  ctx.fill();
  // the egg
  const ex = x + r * 0.06, ey = y - r * 0.02;
  const clear = mix(c.glass, c.label, 0.3);
  const solid = mix(c.bgSurface, c.label, 0.94);
  const white = mix(clear, solid, set);
  blob(ctx, ex, ey + 4, r * 0.6, r * 0.27, 9, 0.1, 1.1);
  ctx.fillStyle = darken(white, 0.22);
  ctx.fill();
  blob(ctx, ex, ey, r * 0.6, r * 0.27, 9, 0.1, 1.1);
  ctx.fillStyle = white;
  ctx.fill();
  if (set > 0.05) {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7;
      blob(ctx, ex + Math.cos(a) * r * 0.3, ey + Math.sin(a) * r * 0.13, r * 0.17, r * 0.08, 6, 0.2, a);
      ctx.fillStyle = alpha(lighten(white, 0.5), 0.5 * set);
      ctx.fill();
    }
  }
  // the yolk
  const yx = ex + r * 0.1, yy = ey - r * 0.02;
  ctx.beginPath();
  ctx.arc(yx, yy + 4, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(yx, yy, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.warning, c.flame, 0.25 * set);
  ctx.fill();
  ellipse(ctx, yx - r * 0.07, yy - r * 0.08, r * 0.07, r * 0.04, -0.5);
  ctx.fillStyle = lighten(c.warning, 0.55);
  ctx.fill();
  // a face on the white: content while it runs, squinting once it has set
  const ink = darken(white, 0.6);
  for (const s2 of [-1, 1]) {
    const gx = ex - r * 0.1 + s2 * r * 0.15, gy = ey - r * 0.05;
    if (set > 0.55) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx - r * 0.06, gy + r * 0.03);
      ctx.lineTo(gx + r * 0.06, gy - r * 0.03);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(gx, gy, r * 0.045, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (set > 0.55) ctx.arc(ex - r * 0.1, ey + r * 0.12, r * 0.08, 0.2 * Math.PI, 0.8 * Math.PI);
  else ctx.arc(ex - r * 0.1, ey + r * 0.04, r * 0.09, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // the flames licking up the sides of the pan, and the steam
  if (hot > 0.04) {
    drawFlame(ctx, c, x - r - 4, y - r * 0.06, 0.3 * hot, t);
    drawFlame(ctx, c, x + r + 4, y - r * 0.06, 0.3 * hot, t + 2);
  }
  if (hot > 0.3) {
    drawStink(ctx, x, y - r * 0.3, t, alpha(mix(c.glass, c.label, 0.4), 0.8), (hot - 0.3) * 1.3);
  }
}

/** The tank floor, a place for a molecule that was turned away to land. */
export function drawFloorPool(ctx, c, box) {
  ellipse(ctx, box.x + box.w / 2, box.y + box.h - 14, box.w * 0.36, 9);
  ctx.fillStyle = alpha(c.glass, 0.16);
  ctx.fill();
}

/**
 * AminoKit's pot, at the size this bench uses it. Its chains are left out: at half
 * size they are four-pixel beads, and the real point of the pot here is the milk
 * going white and the paneer block rising, which drawPot still draws.
 */
export function milkIn(curdle) {
  return {
    allOily: false,
    chains: [],
    curdle,
    curdleDone: false,
    curdleStarted: true,
    curdK: () => curdle.curdK(),
    chargeK: () => curdle.chargeK(),
    riseK: () => 0,
    clumpK: () => curdle.clumpK(),
  };
}

export { sparkle };
