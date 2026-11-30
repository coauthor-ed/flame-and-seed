/**
 * TwoCupsKit - the two-cups experiment of L03-04-01 turned on a body. Two glass
 * tanks of fluid are fed exactly the same heat: one holds your real water, the
 * other holds whatever the learner dials in (oil, sand). The fluid level in each
 * tank IS its core temperature, so the story is told by the level climbing.
 *
 * Model (the scene's own numbers; specific heat capacity in J per kg per K, power in W):
 *   body fluid      20 kg   - an 8-year-old, about two-thirds water
 *   spec. heat cap. water 4180, oil 1990, sand 900   (per kg, not per sample)
 *                    -> oil's body warms 2.1 times as fast, sand's 4.6 times
 *   heat in         muscles 70 to 650 W by activity, plus SUN_W for a hot
 *                    afternoon's sun on the skin
 *   heat out        sweat evaporation with FEEDBACK: the sweat a body aims for
 *                    rises SWEAT_GAIN W for every degree above 37 C (capped at
 *                    SWEAT_MAX, about 0.8 L an hour), and the glands take
 *                    SWEAT_LAG s to catch up with it; plus dry loss to the AIR_C
 *                    air, DRY_K W per degree of difference (48 W at 37 C)
 *   what follows    the activity's heat sets where the temperature settles
 *                    (rest 37.0, walk 37.2, cricket 37.5, the same for every
 *                    fluid); the heat capacity only sets how fast it gets there,
 *                    and how far a short burst overshoots before the sweat
 *                    catches up. A sprint makes more heat than sweat can carry,
 *                    so it climbs for as long as it lasts: water 38.8, oil 40.3.
 *   fever line      FEVER_C 39.0; a run stops hard at DANGER_C 41.5
 *   a session is compressed: `mins` of life plays in `play` seconds, and the
 *   compression is said out loud on a chip (see timeChip).
 *
 * Colour comes from the theme only: water is c.water, oil c.s2, sand c.s8.
 * Not a scene: no class export.
 */
import { mix, lighten, darken, alpha, rr, stadium, font, pill, drawFlame, drawCard, drawSunbeam } from '../shared/StoryKit.js';

export const BODY_KG = 20;            // kg of body fluid treated as the sample
export const SPEC = { water: 4180, oil: 1990, sand: 900 };
export const FLUIDS = {
  water: { id: 'water', label: 'water', key: 'water' },
  oil: { id: 'oil', label: 'oil', key: 's2' },
  sand: { id: 'sand', label: 'sand', key: 's8' },
};
export const FLUID_ORDER = ['water', 'oil', 'sand'];

export const BASE_C = 37.0;           // a child's resting core temperature
export const FEVER_C = 39.0;          // the fever line the slide names
export const DANGER_C = 41.5;         // a run stops here
export const T_LO = 36.2;             // bottom of a tank = this reading
export const T_HI = 41.8;             // top of a tank = this reading
export const SUN_W = 120;             // hot afternoon on the skin
export const AIR_C = 33;              // the air around him
export const DRY_K = 12;              // W per degree the warm air carries off (48 W at 37 C)
export const SWEAT_GAIN = 420;        // W more sweat aimed for, per degree above 37 C
export const SWEAT_MAX = 540;         // W: the most sweat a child can make, about 0.8 L an hour
export const SWEAT_LAG = 180;         // s for the sweat glands to catch up with the body
export const STEP_S = 2;              // s of life per model step (runs are sub-stepped)
export const EVAP_J_PER_L = 2440e3;   // latent heat of water, J per litre

/** Four activities, in the order the bar shows them. */
export const ACTIVITIES = [
  { id: 'rest', label: 'rest', chip: 'rest', watts: 70, mins: 30, play: 6 },
  { id: 'walk', label: 'walk to school', chip: 'walk', watts: 160, mins: 50, play: 9 },
  { id: 'cricket', label: 'cricket', chip: 'cricket', watts: 300, mins: 120, play: 16 },
  { id: 'sprint', label: 'sprint', chip: 'sprint', watts: 650, mins: 6, play: 7 },
];
export function activityById(id) { return ACTIVITIES.find((a) => a.id === id) || ACTIVITIES[0]; }

/** 0..1: how hard the heater coil glows for an activity. */
export function heatLevel(a) { return 0.25 + 0.75 * ((a.watts - 70) / 580); }

/** W of dry loss to the air at a core temperature. */
export function dryLoss(temp) { return DRY_K * (temp - AIR_C); }

/** W of sweat at rest at 37 C: exactly what balances rest, so rest stays at 37.0. */
export const SWEAT_REST = ACTIVITIES[0].watts + SUN_W - dryLoss(BASE_C);

/** W of sweat a body at this temperature aims for. The feedback. */
export function sweatTarget(temp) {
  return Math.max(0, Math.min(SWEAT_MAX, SWEAT_REST + SWEAT_GAIN * (temp - BASE_C)));
}

/** Litres of sweat an hour at a given evaporation rate in watts. */
export function sweatLitres(w) { return (w * 3600) / EVAP_J_PER_L; }

/** The two cups, the bench and the log, in design coordinates. */
export const CUP = {
  you: { x: 150, w: 130 },
  sab: { x: 530, w: 130 },
  y0: 196,
  y1: 352,
  plate: 19,                          // the hot plate the tank stands on
};
export const GAP_X = 340;             // the column of chips between the cups
export const BENCH_Y = 380;
export const LOG = { x: 36, y: 398, w: 608, h: 116, rows: [444, 472, 500] };

/** Where a reading sits in a tank, top to bottom. */
export function levelY(temp, y0 = CUP.y0, y1 = CUP.y1) {
  const u = Math.max(0, Math.min(1, (temp - T_LO) / (T_HI - T_LO)));
  return y1 - u * (y1 - y0 - 8);
}
export const FEVER_Y = levelY(FEVER_C);

/** A clock: 7200 s of life reads "2:00:00". */
export function mmSS(sec) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function fluidCol(c, id) { return c[FLUIDS[id]?.key || 'water']; }

/** The colour a reading deserves: safe, hot, or past the fever line. */
export function tempCol(c, temp) {
  return temp >= DANGER_C ? c.bad : temp >= FEVER_C ? c.warning : c.good;
}

// -- The model -------------------------------------------------------------------

/** One body tank: a lump of fluid of the chosen specific heat capacity, warmed by running. */
export class Body {
  constructor(fluid = 'water') { this.reset(fluid, 'rest', true); }

  reset(fluid, activity = 'rest', sweatOn = true) {
    this.fluid = fluid;
    this.activity = activity;
    this.sweatOn = sweatOn;
    this.temp = BASE_C;
    this.sweatW = sweatOn ? SWEAT_REST : 0;   // a body at rest is already sweating a little
    this.inW = 0;
    this.dryW = dryLoss(BASE_C);
    this.netW = 0;
    this.inJ = 0;                             // the session's ledger, for the evidence chips
    this.sweatJ = 0;
    this.dryJ = 0;
    this.hitFever = false;
    this.feverAt = 0;
    this.stopped = false;
    this.lifeS = 0;
    return this;
  }

  get capacity() { return BODY_KG * SPEC[this.fluid]; }
  get sweatLph() { return sweatLitres(this.sweatW); }
  /** Rises per minute at the current net power. */
  get ratePerMin() { return (this.netW * 60) / this.capacity; }

  /** Move the body on by dtReal seconds of its own life. True if it hit the cap. */
  advance(dtReal) {
    if (this.stopped || dtReal <= 0) return false;
    const a = activityById(this.activity);
    let left = dtReal;
    while (left > 1e-9) {
      const dt = Math.min(STEP_S, left);
      left -= dt;
      this.lifeS += dt;
      // Sweat chases the target the temperature sets; the glands lag behind.
      const target = this.sweatOn ? sweatTarget(this.temp) : 0;
      this.sweatW += (target - this.sweatW) * Math.min(1, dt / SWEAT_LAG);
      this.inW = a.watts + SUN_W;
      this.dryW = dryLoss(this.temp);
      this.netW = this.inW - this.sweatW - this.dryW;
      this.inJ += this.inW * dt;
      this.sweatJ += this.sweatW * dt;
      this.dryJ += this.dryW * dt;
      this.temp += (this.netW * dt) / this.capacity;
      if (this.temp >= FEVER_C && !this.hitFever) { this.hitFever = true; this.feverAt = this.lifeS; }
      if (this.temp >= DANGER_C) { this.temp = DANGER_C; this.stopped = true; return true; }
    }
    return false;
  }

  stop() { this.stopped = true; }
}

// -- The run ---------------------------------------------------------------------

/**
 * A session of `mins` minutes of life played in `play` seconds of wall clock,
 * run by several bodies at once so only the fluid differs between them.
 */
export class BodyRun {
  constructor(bodies, o) {
    this.bodies = bodies;
    this.activity = o.activity;
    this.sweatOn = o.sweatOn !== false;
    this.mins = o.mins;
    this.play = o.play;
    this.scale = (o.mins * 60) / o.play;
    this.wall = 0;              // wall seconds played
    this.real = 0;              // seconds of the session lived through
    this.active = true;
    this.ended = null;          // 'done' | 'danger'
    for (const b of bodies) b.reset(b.fluid, this.activity, this.sweatOn);
  }

  get progress() { return Math.max(0, Math.min(1, this.wall / this.play)); }
  get busy() { return this.active; }

  step(d) {
    if (!this.active) return;
    const dt = Math.min(Math.max(0, d), this.play - this.wall) * this.scale;
    this.wall = Math.min(this.play, this.wall + d);
    this.real += dt;
    for (const b of this.bodies) if (b.advance(dt)) this.ended = 'danger';
    // Test the wall clock too: dt is clamped at the end of the session, so the
    // lived-through seconds can land a hair short of mins*60 and never finish.
    if (this.wall >= this.play || this.real >= this.mins * 60 - 0.5) this.ended = 'done';
    if (this.ended) { this.active = false; for (const b of this.bodies) b.stop(); }
  }

  /** Every body that stopped because it hit the cap, and when it did. */
  hottest() {
    let top = this.bodies[0];
    for (const b of this.bodies) if (b.temp > top.temp) top = b;
    return top;
  }
}

/** Run a session to its end without drawing, to get honest numbers for a card. */
export function simulate(fluid, o, stepS = 0.5) {
  const b = new Body(fluid);
  const run = new BodyRun([b], o);
  let guard = 0;
  while (run.active && guard++ < 4000) run.step(stepS);
  return b;
}

// -- Drawing ---------------------------------------------------------------------

/**
 * One glass tank. The fluid level is the temperature; a heater coil sits at the
 * bottom, sweat wisps rise off the rim, and the fever line is cut across it.
 * o: { x, fluid, temp, heat (0..1), sweat (0..1), running, t, showScale }
 */
export function drawTank(ctx, c, o) {
  const { x } = o;
  const w = o.w ?? CUP.you.w;
  const y0 = o.y0 ?? CUP.y0;
  const y1 = o.y1 ?? CUP.y1;
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const h = y1 - y0;
  const col = fluidCol(c, o.fluid);
  const lvl = levelY(o.temp, y0, y1);
  const t = o.t || 0;

  // Back glass: opaque, and deep enough that the fluid reads on top of it.
  rr(ctx, x0 + 3, y0 + 6, w, h, 11);
  ctx.fillStyle = darken(mix(c.bgDeep, c.glass, 0.22), 0.3);
  ctx.fill();
  rr(ctx, x0, y0, w, h, 11);
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.22);
  ctx.fill();

  // The fluid, with a wobbling surface.
  const top = lvl;
  if (top < y1 - 4) {
    ctx.save();
    rr(ctx, x0, y0, w, h, 11);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(x0, y1);
    ctx.lineTo(x0, top);
    for (let px = x0; px <= x1 + 8; px += 8) {
      const py = top + Math.sin((px - x0) * 0.06 + t * (o.running ? 2.4 : 1.2)) * 2.2;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x1, y1);
    ctx.closePath();
    ctx.fillStyle = mix(col, c.bgDeep, 0.28);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.fill();
    // cushion at the bottom, highlight along the surface
    ctx.fillStyle = darken(col, 0.22);
    ctx.fillRect(x0, y1 - 11, w, 11);
    ctx.beginPath();
    for (let px = x0; px <= x1 + 8; px += 8) {
      const py = top + Math.sin((px - x0) * 0.06 + t * (o.running ? 2.4 : 1.2)) * 2.2;
      if (px === x0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = lighten(col, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // Bubbles off the coil while the heat is on.
  const heat = o.heat ?? 0;
  if (heat > 0.35 && lvl < y1 - 24) {
    ctx.save();
    rr(ctx, x0, y0, w, h, 11);
    ctx.clip();
    for (let i = 0; i < 5; i++) {
      const u = ((t * (0.28 + 0.2 * heat) + i * 0.21) % 1);
      const bx = x - 34 + i * 17;
      const by = y1 - 8 - u * (y1 - 8 - lvl);
      ctx.beginPath();
      ctx.arc(bx, by, 1.6 + 1.6 * u, 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(col, 0.55), 0.8 * (1 - u * 0.6));
      ctx.fill();
    }
    ctx.restore();
  }

  // The hot plate under the tank, with a coil glowing inside it and two
  // flames licking up the sides: this is the heater the Lens calls a cartoon.
  if (heat > 0.02) {
    const pw = w + 44, ph = CUP.plate;
    const py = y1 + 6;
    rr(ctx, x - pw / 2 + 3, py + 4, pw, ph, 8);
    ctx.fillStyle = darken(mix(c.waste, c.bgDeep, 0.4), 0.35);
    ctx.fill();
    rr(ctx, x - pw / 2, py, pw, ph, 8);
    ctx.fillStyle = mix(c.waste, c.bgDeep, 0.55);
    ctx.fill();
    rr(ctx, x - pw / 2 + 6, py + 2, pw - 12, 4, 2);
    ctx.fillStyle = lighten(mix(c.waste, c.bgDeep, 0.55), 0.35);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 2; i++) {
      const yy = py + ph - 5 - i * 6;
      ctx.moveTo(x - pw / 2 + 16, yy);
      ctx.quadraticCurveTo(x, yy + 5, x + pw / 2 - 16, yy);
    }
    ctx.strokeStyle = mix(c.waste, c.flame, 0.3 + 0.45 * heat);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    drawFlame(ctx, c, x0 - 6, y1 + 5, 0.85 + 0.55 * heat, t + 1);
    drawFlame(ctx, c, x1 + 6, y1 + 9, 0.72 + 0.48 * heat, t + 2.3);
  }

  // Sweat coming off the rim.
  if ((o.sweat ?? 0) > 0.02) {
    ctx.save();
    ctx.globalAlpha *= 0.35 + 0.65 * (o.sweat ?? 0);
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.45 + i / 3 + (o.fluid === 'oil' ? 0.2 : 0)) % 1;
      const bx = x - 16 + i * 16;
      const by = y0 - 6 - u * 30;
      ctx.globalAlpha *= 1;
      ctx.beginPath();
      ctx.ellipse(bx, by, 3.4, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = alpha(col, 0.9 * (1 - u));
      ctx.fill();
    }
    ctx.restore();
  }

  // Front glass: a rim, a highlight arc, and a base.
  rr(ctx, x0, y0, w, h, 11);
  ctx.strokeStyle = alpha(c.glass, 0.8);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x0 + w * 0.3, y0 + w * 0.3, w * 0.28, Math.PI * 1.05, Math.PI * 1.4);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.65), 0.75);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  rr(ctx, x0 - 4, y1 - 7, w + 8, 9, 4);
  ctx.fillStyle = alpha(c.glass, 0.85);
  ctx.fill();

  // A sheen across the empty upper half, so the glass is not a flat panel.
  ctx.save();
  rr(ctx, x0, y0, w, h, 11);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(x0 + 14, y0);
  ctx.lineTo(x0 + 40, y0);
  ctx.lineTo(x0 - 6, y1);
  ctx.lineTo(x0 - 32, y1);
  ctx.closePath();
  ctx.fillStyle = alpha(c.label, 0.07);
  ctx.fill();
  ctx.restore();

  // A numbered scale on the glass, so the level reads as a reading.
  ctx.save();
  ctx.strokeStyle = alpha(c.label, 0.45);
  ctx.lineWidth = 2.5;
  ctx.fillStyle = c.label;
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const v of [37, 39, 41]) {
    const yy = levelY(v, y0, y1);
    // An opaque label plate in the surface colour, so the reading keeps its
    // contrast over the glass and over the fluid alike.
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.15);
    rr(ctx, x0 + 1, yy - 12, 30, 24, 6);
    ctx.fill();
    ctx.fillStyle = c.label;
    ctx.fillText(String(v), x0 + 16, yy);
    ctx.beginPath();
    ctx.moveTo(x0 + 31, yy);
    ctx.lineTo(x0 + 44, yy);
    ctx.stroke();
  }
  ctx.restore();
}

/** The dashed fever line, broken in the middle for its chip. */
export function drawFeverLine(ctx, c, t, label = 'fever line 39 \u00b0C') {
  const y = FEVER_Y;
  ctx.save();
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(CUP.you.x - CUP.you.w / 2, y);
  ctx.lineTo(GAP_X - 96, y);
  ctx.moveTo(GAP_X + 96, y);
  ctx.lineTo(CUP.sab.x + CUP.sab.w / 2, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  pill(ctx, c, label, GAP_X, y, { bg: c.warning, size: 14 });
}

/** The column of chips between the cups: what the heat does, and when it bites. */
export function drawHeatChips(ctx, c, o) {
  pill(ctx, c, `heat in: ${Math.round(o.inW)} W each`, GAP_X, 200, { bg: c.warning, size: 14 });
  // Sweat follows each body's own temperature, so two different fluids can sweat
  // differently at the same moment: show both numbers when they can differ.
  const sw = o.sabSweatW == null ? `${Math.round(o.sweatW)} W`
    : `${Math.round(o.sweatW)} / ${Math.round(o.sabSweatW)} W`;
  pill(ctx, c, `sweat away: ${sw}`, GAP_X, 232, { bg: c.glass, size: 14 });
  pill(ctx, c, `you: ${when(o.youFever)}`, GAP_X, 320, { bg: o.youFever == null ? c.good : c.warning, size: 14 });
  pill(ctx, c, `${o.sabName}: ${when(o.sabFever)}`, GAP_X, 350, {
    bg: o.sabFever == null ? (o.same ? c.s3 : c.good) : c.bad, size: 14,
  });
}

/** "fever in 28 min", or "no fever" if the line was never reached. */
export function when(sec) {
  if (sec == null) return 'no fever';
  const m = Math.max(1, Math.round(sec / 60));
  return m >= 60 ? `fever in ${Math.round(m / 60)} h` : `fever in ${m} min`;
}

/** A small filled progress bar for a run in progress. */
export function drawProgress(ctx, c, x, y, w, u, col) {
  const h = 9;
  stadium(ctx, x, y - h / 2, w, h);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.5);
  ctx.fill();
  if (u > 0.005) {
    stadium(ctx, x, y - h / 2, Math.max(h, w * u), h);
    ctx.fillStyle = col || c.accent;
    ctx.fill();
  }
}

// -- Drawers used by the explain scene -------------------------------------------

/** A water molecule with its bonds, drawn loose when the grips are loosened. */
export function drawMolecule(ctx, c, x, y, s, loose, t) {
  const spread = 1 + loose * 0.5 + 0.03 * Math.sin(t * 3 + x);
  const o = { x, y, r: 9 * s };
  const h1 = { x: x - 17 * s * spread, y: y - 11 * s };
  const h2 = { x: x - 17 * s * spread, y: y + 11 * s };
  ctx.save();
  ctx.strokeStyle = loose > 0.05 ? alpha(c.label, 0.35) : c.label;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.setLineDash(loose > 0.05 ? [5, 5] : []);
  for (const h of [h1, h2]) {
    ctx.beginPath();
    ctx.moveTo(o.x - o.r, o.y);
    ctx.lineTo(h.x + 3, h.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const h of [h1, h2]) {
    ctx.beginPath();
    ctx.arc(h.x, h.y, 6 * s, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.label, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(h.x - 1.5 * s, h.y - 1.5 * s, 2 * s, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(o.x + o.r * 0.1, o.y + o.r * 0.16, o.r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s6, 0.32);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(o.x - o.r * 0.3, o.y - o.r * 0.35, o.r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.s6, 0.55);
  ctx.fill();
  ctx.restore();
}

/** One bin of the ledger: a labelled cup that tokens fall into. */
export function drawBin(ctx, c, x, y, w, h, label, fill) {
  rr(ctx, x + 3, y + 5, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
  ctx.fill();
  if (fill > 0) {
    ctx.save();
    rr(ctx, x, y, w, h, 10);
    ctx.clip();
    rr(ctx, x, y + h - h * fill, w, h * fill, 10);
    ctx.fillStyle = alpha(c.s2, 0.55);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 10);
  ctx.stroke();
  pill(ctx, c, label, x + w / 2, y + h + 20, { bg: c.labelMuted, size: 14 });
}

/** An energy token on its way into a bin. */
export function drawToken(ctx, c, x, y, r, col, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  rr(ctx, -r, -r, r * 2, r * 2, r * 0.5);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, -r, -r - 2, r * 2, r * 2, r * 0.5);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

/** A coastal skyline: sea, a row of buildings, a lighthouse. */
export function drawCoast(ctx, c, x, y, w, t) {
  const sea = mix(c.water, c.bgSurface, 0.25);
  rr(ctx, x, y + 18, w, 36, 8);
  ctx.fillStyle = sea;
  ctx.fill();
  rr(ctx, x, y + 14, w, 10, 5);
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.5);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = alpha(lighten(c.glass, 0.4), 0.7);
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const yy = y + 12 + i * 11;
    ctx.moveTo(x + 4, yy + Math.sin(t * 1.4 + i) * 2);
    ctx.quadraticCurveTo(x + w / 2, yy - 3 + Math.sin(t * 1.4 + i) * 2, x + w - 4, yy + Math.sin(t * 1.4 + i + 1) * 2);
  }
  ctx.stroke();
  ctx.restore();
  // a row of buildings along the beach
  const base = y + 18;
  let bx = x + 8;
  const heights = [46, 62, 38, 54, 44, 58];
  heights.forEach((hh, i) => {
    const bw = 16 + (i % 3) * 4;
    rr(ctx, bx + 2, base - hh + 4, bw, hh, 4);
    ctx.fillStyle = darken(c.raised, 0.3);
    ctx.fill();
    rr(ctx, bx, base - hh, bw, hh, 4);
    ctx.fillStyle = mix(c.raised, c.glass, 0.22 + (i % 2) * 0.12);
    ctx.fill();
    for (let r0 = 0; r0 < Math.floor(hh / 16); r0++) {
      for (let cIdx = 0; cIdx < 2; cIdx++) {
        if ((i + r0 + cIdx) % 3 === 0) continue;
        ctx.fillStyle = alpha(c.s2, 0.75);
        ctx.fillRect(bx + 4 + cIdx * 7, base - hh + 8 + r0 * 15, 4, 6);
      }
    }
    bx += bw + 5;
  });
  // a lighthouse on the end
  rr(ctx, x + w - 26, base - 76, 16, 76, 5);
  ctx.fillStyle = mix(c.raised, c.glass, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w - 18, base - 80, 7, 0, Math.PI * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
  drawSunbeam(ctx, c, x + w - 34, x + w - 2, x + w - 52, x + w - 20, base - 80, base - 8, 0.6);
}

/** A desert: dunes, a sun-bleached rock and a thorn bush. */
export function drawDesert(ctx, c, x, y, w, t) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + 54);
  ctx.quadraticCurveTo(x + w * 0.3, y + 18, x + w * 0.58, y + 40);
  ctx.quadraticCurveTo(x + w * 0.82, y + 58, x + w, y + 24);
  ctx.lineTo(x + w, y + 54);
  ctx.closePath();
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.35);
  ctx.fill();
  ctx.strokeStyle = darken(c.wood, 0.25);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y + 54);
  ctx.quadraticCurveTo(x + w * 0.3, y + 26, x + w * 0.58, y + 46);
  ctx.strokeStyle = alpha(lighten(c.wood, 0.3), 0.5);
  ctx.stroke();
  ctx.restore();
  // a rock and a thorn bush
  const base = y + 46;
  ctx.beginPath();
  ctx.moveTo(x + 26, base);
  ctx.lineTo(x + 38, base - 26);
  ctx.lineTo(x + 56, base - 30);
  ctx.lineTo(x + 66, base);
  ctx.closePath();
  ctx.fillStyle = mix(c.waste, c.wood, 0.4);
  ctx.fill();
  ctx.strokeStyle = darken(c.waste, 0.2);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + w - 46, base);
  ctx.lineTo(x + w - 44, base - 18);
  ctx.moveTo(x + w - 44, base - 12);
  ctx.lineTo(x + w - 54, base - 20);
  ctx.moveTo(x + w - 44, base - 9);
  ctx.lineTo(x + w - 34, base - 17);
  ctx.strokeStyle = c.mold;
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A simple outdoor thermometer, column and all, for the world beat. */
export function drawThermometer(ctx, c, x, y, h, temp, t, lo, hi, o = {}) {
  const w = o.w ?? 22;
  const frac = Math.max(0, Math.min(1, (temp - lo) / (hi - lo)));
  rr(ctx, x - w / 2 + 2, y + 4, w, h, w / 2);
  ctx.fillStyle = darken(mix(c.bgSurface, c.label, 0.25), 0.3);
  ctx.fill();
  rr(ctx, x - w / 2, y, w, h, w / 2);
  ctx.fillStyle = mix(c.bgSurface, c.label, 0.14);
  ctx.fill();
  rr(ctx, x - w / 2 - 6, y + h - 2, w + 12, 10, 5);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
  ctx.fill();
  const top = y + h - 10 - frac * (h - 20);
  ctx.save();
  rr(ctx, x - w / 2, y, w, h, w / 2);
  ctx.clip();
  rr(ctx, x - 5, top, 10, y + h - top + 6, 5);
  ctx.fillStyle = tempCol(c, temp);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y + h - 4, 11, 0, Math.PI * 2);
  ctx.fillStyle = tempCol(c, temp);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 3, y + h - 7, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = lighten(tempCol(c, temp), 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 12, w * 0.22, Math.PI * 1.1, Math.PI * 1.5);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.6);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.nums) {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const v of o.nums) {
      const f = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
      ctx.fillText(String(v), x + w / 2 + 6, y + h - 10 - f * (h - 20));
    }
  }
}

/** A soft cloud, for the world beat's sky. */
export function drawCloud(ctx, c, x, y, s, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  for (const [dx, dy, r] of [[-18, 4, 15], [0, -4, 20], [18, 4, 14], [6, 8, 16]]) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
    ctx.fillStyle = darken(mix(c.label, c.bgSurface, 0.45), 0.3);
    ctx.fill();
  }
  for (const [dx, dy, r] of [[-18, 2, 15], [0, -6, 20], [18, 2, 14], [6, 6, 16]]) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.label, c.bgSurface, 0.4);
    ctx.fill();
  }
  ctx.restore();
}

/** The arc the sun travels, drawn under it. */
export function drawSunPath(ctx, c, x0, x1, y, lift, col) {
  ctx.save();
  ctx.strokeStyle = alpha(col, 0.5);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.quadraticCurveTo((x0 + x1) / 2, y - lift * 2, x1, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** The sun on its arc, for the world beat. */
export function drawSun(ctx, c, x, y, r, t) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r * 1.7, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.warning, 0.14);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.12;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25);
    ctx.lineTo(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6);
    ctx.strokeStyle = c.s2;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** A small moon, so midnight is not an empty sky. */
export function drawMoon(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r * 1.5, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.label, 0.12);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.label, c.bgSurface, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.2, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.4);
  ctx.fill();
}

/** The run log card: a head, a progress bar while running, and the last three runs. */
export function drawLog(ctx, c, rows, progress) {
  const L = LOG;
  drawCard(ctx, c, L.x, L.y, L.w, L.h);
  pill(ctx, c, 'your runs', L.x + 14, L.y + 20, { bg: c.accent, size: 14, align: 'left' });
  if (progress > 0) drawProgress(ctx, c, L.x + 116, L.y + 20, L.w - 132, progress, c.s2);
  if (!rows.length) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('no runs yet', L.x + 16, L.rows[1]);
  }
  rows.forEach((r, i) => {
    const y = L.rows[i];
    if (y == null) return;
    ctx.fillStyle = i === 0 ? c.label : c.labelMuted;
    ctx.font = font(c, i === 0 ? 800 : 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.text, L.x + 16, y);
    pill(ctx, c, r.word, L.x + L.w - 16, y, {
      bg: r.word === 'stop' ? c.bad : r.word === 'fever' ? c.warning : c.good, size: 14, align: 'right',
    });
  });
}

/**
 * The body itself: a wide glass vessel two-thirds full of water, with the 2/3
 * line marked on it. Used by the explain beat that says "you are about
 * two-thirds water".
 */
export function drawBodyJar(ctx, c, o) {
  const { x, w } = o;
  const y0 = o.y0;
  const y1 = o.y1;
  const x0 = x - w / 2;
  const h = y1 - y0;
  const col = c.water;
  const top = y0 + h * 0.33;
  const t = o.t || 0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + w * 0.16, y0);
  ctx.lineTo(x0 + w * 0.84, y0);
  ctx.quadraticCurveTo(x0 + w, y0 + h * 0.16, x0 + w, y0 + h * 0.3);
  ctx.lineTo(x0 + w, y1 - w * 0.18);
  ctx.quadraticCurveTo(x0 + w, y1, x0 + w * 0.8, y1);
  ctx.lineTo(x0 + w * 0.2, y1);
  ctx.quadraticCurveTo(x0, y1, x0, y1 - w * 0.18);
  ctx.lineTo(x0, y0 + h * 0.3);
  ctx.quadraticCurveTo(x0, y0 + h * 0.16, x0 + w * 0.16, y0);
  ctx.closePath();
  ctx.save();
  ctx.translate(x0, y0 + 5);
  ctx.fillStyle = darken(mix(c.bgDeep, c.glass, 0.22), 0.3);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = mix(c.bgDeep, c.glass, 0.22);
  ctx.fill();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(x0, y1);
  ctx.lineTo(x0, top);
  for (let px = x0; px <= x0 + w + 8; px += 8) {
    ctx.lineTo(px, top + Math.sin((px - x0) * 0.045 + t * 1.1) * 2.6);
  }
  ctx.lineTo(x0 + w, y1);
  ctx.closePath();
  ctx.fillStyle = mix(col, c.bgDeep, 0.2);
  ctx.fill();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = darken(col, 0.22);
  ctx.fillRect(x0, y1 - 22, w, 22);
  ctx.beginPath();
  for (let px = x0; px <= x0 + w + 8; px += 8) {
    const py = top + Math.sin((px - x0) * 0.045 + t * 1.1) * 2.6;
    if (px === x0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = lighten(col, 0.45);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x0 + w * 0.16, y0);
  ctx.lineTo(x0 + w * 0.84, y0);
  ctx.quadraticCurveTo(x0 + w, y0 + h * 0.16, x0 + w, y0 + h * 0.3);
  ctx.lineTo(x0 + w, y1 - w * 0.18);
  ctx.quadraticCurveTo(x0 + w, y1, x0 + w * 0.8, y1);
  ctx.lineTo(x0 + w * 0.2, y1);
  ctx.quadraticCurveTo(x0, y1, x0, y1 - w * 0.18);
  ctx.lineTo(x0, y0 + h * 0.3);
  ctx.quadraticCurveTo(x0, y0 + h * 0.16, x0 + w * 0.16, y0);
  ctx.closePath();
  ctx.stroke();
  // the 2/3 line and its tick
  ctx.strokeStyle = alpha(c.label, 0.55);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x0 + w, top);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(x0 + 6, top, 5, 0, Math.PI * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
}

/** A chunky arrow of heat coming in from the side. */
export function drawHeatArrow(ctx, c, x, y, len, a = 1) {
  const head = 26;
  const half = 13;
  const shaft = 6;
  ctx.save();
  ctx.globalAlpha *= a;
  const path = (dy) => {
    ctx.beginPath();
    ctx.moveTo(x - len, y - shaft + dy);
    ctx.lineTo(x - head, y - shaft + dy);
    ctx.lineTo(x - head, y - half + dy);
    ctx.lineTo(x, y + dy);
    ctx.lineTo(x - head, y + half + dy);
    ctx.lineTo(x - head, y + shaft + dy);
    ctx.lineTo(x - len, y + shaft + dy);
    ctx.closePath();
  };
  path(4);
  ctx.fillStyle = darken(c.warning, 0.3);
  ctx.fill();
  path(0);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - len + 4, y - shaft + 1);
  ctx.lineTo(x - head, y - shaft + 1);
  ctx.lineTo(x - head, y - half + 1);
  ctx.lineTo(x - 6, y + 1);
  ctx.lineTo(x - head, y + half + 1);
  ctx.lineTo(x - head, y + shaft + 1);
  ctx.lineTo(x - len + 4, y + shaft + 1);
  ctx.closePath();
  ctx.fillStyle = lighten(c.warning, 0.35);
  ctx.fill();
  ctx.restore();
}

/** A sweat droplet, rising and shrinking. */
export function drawDroplet(ctx, c, x, y, s, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.beginPath();
  ctx.moveTo(x, y - 9 * s);
  ctx.quadraticCurveTo(x + 7 * s, y + 1 * s, x, y + 7 * s);
  ctx.quadraticCurveTo(x - 7 * s, y + 1 * s, x, y - 9 * s);
  ctx.closePath();
  ctx.fillStyle = darken(c.water, 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - 1.5 * s, y - 1 * s, 1.8 * s, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(c.water, 0.6), 0.9);
  ctx.fill();
  ctx.restore();
}

/** A drop of water with a face: the character of the takeaway beat. */
export function drawDrop(ctx, c, x, y, s, t, mood = 'happy') {
  const r = 34 * s;
  const squish = 1 + 0.04 * Math.sin(t * 2.2);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(squish, 2 - squish);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.45);
  ctx.quadraticCurveTo(r * 0.92, r * 0.1, r * 0.8, r * 0.34);
  ctx.arc(0, r * 0.34, r * 0.8, Math.PI * 0.05, Math.PI * 0.95);
  ctx.quadraticCurveTo(-r * 0.92, r * 0.1, 0, -r * 1.45);
  ctx.closePath();
  ctx.fillStyle = darken(c.water, 0.24);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.38);
  ctx.quadraticCurveTo(r * 0.86, r * 0.08, r * 0.74, r * 0.3);
  ctx.arc(0, r * 0.3, r * 0.74, Math.PI * 0.05, Math.PI * 0.95);
  ctx.quadraticCurveTo(-r * 0.86, r * 0.08, 0, -r * 1.38);
  ctx.closePath();
  ctx.fillStyle = c.water;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-r * 0.3, -r * 0.5, r * 0.2, r * 0.42, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(c.water, 0.7), 0.85);
  ctx.fill();
  // face
  const ey = -r * 0.18;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sgn * r * 0.26, ey, r * 0.13, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sgn * r * 0.22, ey - r * 0.08, r * 0.05, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(0, r * 0.12, r * 0.26, 0.12 * Math.PI, 0.88 * Math.PI);
  else { ctx.moveTo(-r * 0.2, r * 0.26); ctx.lineTo(r * 0.2, r * 0.26); }
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sgn * r * 0.5, r * 0.06, r * 0.15, r * 0.09, 0, 0, Math.PI * 2);
    ctx.fillStyle = alpha(lighten(c.s4, 0.2), 0.5);
    ctx.fill();
  }
  ctx.restore();
}
