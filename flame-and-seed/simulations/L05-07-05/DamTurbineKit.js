/**
 * DamTurbineKit - the shared model and the read-out furniture for the
 * DamTurbine sabotage family (V.7 L05-07-05, the sabotage round). Not a scene:
 * no class export of a simulation, only the rig model and the cards.
 *
 * The apparatus itself is drawn in DamParts.js, which this file shares the
 * geometry with. Both are plain kit modules: the scenes extend StoryScene.
 *
 * THE MODEL. The inner wall is drawn flat as a dam, exactly as the L05-07-04
 * Lens line describes it: the gap is the reservoir above the dam, the matrix
 * below it, the chain's pullers sit in the dam and pump ions up into the gap,
 * and the turbine (ATP synthase) spans the dam with its rotor in the gap and
 * its head in the matrix. Four numbers move; the five read-outs are five
 * different views of them, which is the whole point of the lesson.
 *
 *   electrons  the rate at which electrons fall along the chain, 0..1
 *   o2left     the cell's oxygen supply still unused, 1 = a full cell
 *   ions       how full the dam is, 1 = brim
 *   atp        coins per second made by the turbine
 *   heat       units per second leaving as heat
 *
 * Four states of the same real machinery:
 *
 *   none   the healthy cell. Electrons fall at 0.85, the dam settles at 0.55,
 *          the turbine makes 5.5 coins a second and the rest leaves as heat.
 *   block  the last puller's pocket is plugged, so no electron ever reaches
 *          oxygen. Nothing is pumped, so the dam drains once through the
 *          turbine and stays empty. A cell full of oxygen, dying.
 *   holes  a leak protein in the dam. The chain now feels no back-pressure, so
 *          it runs at its top speed and oxygen is used faster than ever; but the
 *          ions take the short way back to the matrix and miss the turbine. The
 *          whole fall lands as heat, and what the turbine does still catch is a
 *          tenth of the healthy take. This is brown fat.
 *   jam    a wedge in the turbine. The dam fills to the brim, the chain cannot
 *          push against a full dam, and everything upstream stops with it.
 *
 * Model numbers (the sim's own; the slides give none of them):
 *   PUMP      0.22 ions per second into the gap, at full electron flow
 *   TURB      0.40 ions per second out through the turbine, per unit of level
 *   LEAK      4.00 the holes' extra drain, per unit of level. Big on purpose:
 *             a leak protein passes far more ions than the turbine does, which
 *             is what leaves the dam too empty to turn anything. At 1.00 the
 *             leak still let a third of the healthy coins through, and the two
 *             chips beside the read-out say the opposite.
 *   IONS_PER_COIN  0.04, so a healthy dam turns about 4.7 coins a second
 *   COIN_E    0.16 heat units carried off by one coin. With FALL below this
 *             makes a healthy cell convert about 30% of its electron fall into
 *             coins, which is the real figure for oxidative phosphorylation;
 *             everything else leaves as heat.
 *   FALL      3.00 heat units released per second by a full-rate electron fall
 *   O2_DRAIN  0.09 of the cell's oxygen per second at full flow, so a healthy
 *             cell spends most of its supply over the 9 s run and a leaking one
 *             spends it faster
 *   RUN_S     9 s on screen, stepped at a fixed 1/60 s so the run is
 *             reproducible and settles on the same numbers every time
 *
 * The three sabotages settle where the slides say they do:
 *   block  electrons 0, oxygen barely touched, dam drains to 0, no coins, no heat
 *   holes  electrons at the top of their range, oxygen spent fastest, the dam
 *          cannot hold any level, coins collapse to about a tenth of healthy
 *          and heat takes the whole fall
 *   jam    the dam at the brim, and with it the chain: electrons 0, no coins
 */
import { rr, stadium, ellipse, font, pill, drawCard, mix, lighten, darken, alpha, mulberry32 } from '../shared/StoryKit.js';

// -- Layout ---------------------------------------------------------------------

/** The big rig, the run log beside it, and the five read-outs under both. */
export const RIG = { x: 16, y: 42, w: 432, h: 300 };
export const LOG = { x: 458, y: 42, w: 206, h: 300 };
export const STRIP = { x: 16, y: 354, w: 648, h: 86 };
export const VERDICT_Y = 470;
export const HINT_Y = 502;

/** Fractions of the rig box, so the same drawing serves the full-size rig and
 *  the three small rigs of the explain scene. */
export function rigGeo(box, blocks = 4) {
  const x0 = box.x, x1 = box.x + box.w, w = box.w;
  const g = {
    box, x0, x1, w,
    yOuter: box.y + 2,
    yGap: box.y + box.h * 0.067,
    yDam: box.y + box.h * 0.447,
    yDamBot: box.y + box.h * 0.587,
    yBot: box.y + box.h * 0.86,
    yShelf: box.y + box.h * 0.925,
    o2: x0 + w * 0.66,
    turb: x0 + w * 0.74,
    turbHw: w * 0.085,
    thermo: x0 + w * 0.90,
    gapH: box.h * 0.38,
    damH: box.h * 0.14,
    big: w > 300,
  };
  g.chain = [];
  const cx0 = x0 + w * 0.115, cx1 = x0 + w * 0.40;
  const step = (cx1 - cx0) / (blocks - 1 || 1);
  for (let i = 0; i < blocks; i++) g.chain.push(cx0 + i * step);
  g.blockHw = w * 0.040;
  g.lastX = g.chain[blocks - 1];
  return g;
}

// -- The three sabotages ---------------------------------------------------------

export const SABOTAGE = ['block', 'holes', 'jam'];
export const MODE_NONE = 'none';

/** What the learner sees named, and what the real sabotage is called. */
export const SAB = {
  none: { label: 'nothing wrong', real: 'a working cell' },
  block: { label: 'last puller blocked', real: 'cyanide in the pocket' },
  holes: { label: 'holes in the dam', real: 'a leak protein' },
  jam: { label: 'turbine jammed', real: 'oligomycin' },
};

/** One line per finished run: what the world did. Labels, not sentences. */
export const FINDING = {
  block: 'nothing falls',
  holes: 'all heat, no coins',
  jam: 'the dam backs up',
};

export const READOUTS = [
  { key: 'o2left', label: 'oxygen left' },
  { key: 'electrons', label: 'electrons' },
  { key: 'ions', label: 'ions in the dam' },
  { key: 'atp', label: 'ATP' },
  { key: 'heat', label: 'heat' },
];

// -- The model ---------------------------------------------------------------------

const PUMP = 0.22;
const TURB = 0.40;
const LEAK = 4.00;
const IONS_PER_COIN = 0.04;
const COIN_E = 0.16;
const FALL = 3.00;
const O2_DRAIN = 0.09;
const FLOW_NORMAL = 0.85;
const FLOW_TOP = 1.00;

export const RUN_S = 9;
const DT = 1 / 60;
const N_STEPS = Math.round(RUN_S / DT);
const BRIM = 0.95;              // the line the jam has to reach to read as full

/** The exact state each world comes to rest in, so a run always ends on the
 *  same numbers and the loop can park. These are the analytic fixed points of
 *  _integrate(), not guesses: ions = PUMP*flow / (TURB + leak). ATP and heat
 *  are then derived from the level, so the three can never disagree. */
const REST = {
  none: { electrons: FLOW_NORMAL, ions: (PUMP * FLOW_NORMAL) / TURB, carriers: 0.15, o2left: 0.311 },
  block: { electrons: 0, ions: 0, carriers: 1, o2left: 0.932 },
  holes: { electrons: FLOW_TOP, ions: (PUMP * FLOW_TOP) / (TURB + LEAK), carriers: 0.15, o2left: 0.202 },
  jam: { electrons: 0, ions: 1, carriers: 1, o2left: 0.734 },
};

/** The coins and the heat that go with a level and a flow. A jammed turbine
 *  passes no ions whatever the level says, so it catches nothing. */
function yieldsOf(electrons, ions, jammed = false) {
  const atp = jammed ? 0 : (TURB * ions) / IONS_PER_COIN;
  return { atp, heat: Math.max(0, electrons * FALL - atp * COIN_E) };
}

export function restOf(kind) {
  const k = REST[kind] ? kind : 'none';
  const r = REST[k];
  return { ...r, ...yieldsOf(r.electrons, r.ions, k === 'jam') };
}
export { BRIM };

/**
 * One mitochondrion's dam, turbine and chain in one of the four states.
 * step(d) integrates on a fixed 1/60 s tick and returns 'done' on the last tick.
 */
export class SabotageRig {
  constructor(kind = MODE_NONE) {
    this.rnd = mulberry32(11);
    this.kind = kind;
    this.reset(kind);
  }

  /** Put the world in the state it is in the moment the sabotage lands, and
   *  arm it to run. */
  reset(kind = this.kind) {
    this.kind = kind;
    // every sabotage lands on a cell that was working a moment before
    const y0 = yieldsOf(FLOW_NORMAL, kind === 'jam' ? 0.30 : 0.62);
    this.electrons = FLOW_NORMAL;
    this.usedO2 = 0;
    this.o2left = 1;
    this.ions = kind === 'jam' ? 0.30 : 0.62;
    this.atp = y0.atp;
    this.heat = y0.heat;
    this.carriers = 0.2;
    this.spin = 0;
    this.t = 0;
    this.acc = 0;
    this.n = 0;
    this.running = true;
    this.peakAtp = this.atp;
    this.markAge = 0;             // how long the sabotage mark has been on
  }

  /** The mark is in place, but the run waits for the learner. This is the
   *  state a beat opens in: the slide says "predict, run, read", so nothing
   *  may move before the prediction is made. */
  arm(kind = this.kind) {
    this.reset(kind);
    this.running = false;
    this.markAge = 1;             // the mark is already down
    this.t = 0;
    this.spin = 0;
  }

  /** A fresh, not-yet-run world: the healthy cell at rest. */
  rest() {
    const r = restOf(this.kind);
    this.electrons = r.electrons; this.ions = r.ions; this.carriers = r.carriers;
    this.atp = r.atp; this.heat = r.heat;
    // the oxygen the run really spent, so a settled cell still shows its bill
    this.o2left = r.o2left;
    this.usedO2 = 1 - r.o2left;
    this.t = RUN_S; this.acc = 0; this.n = N_STEPS; this.running = false;
    this.spin = 0; this.markAge = 0;
  }

  get busy() { return this.running; }
  get brim() { return this.ions >= BRIM; }
  get plugged() { return this.kind === 'block'; }
  get leaking() { return this.kind === 'holes'; }
  get jammed() { return this.kind === 'jam'; }

  step(d) {
    if (!this.running) return '';
    this.markAge += d;
    this.acc = Math.min(this.acc + d, DT * 2);
    while (this.acc >= DT && this.n < N_STEPS) {
      this._integrate(DT);
      this.acc -= DT;
      this.n++;
    }
    if (this.n >= N_STEPS) { this.running = false; this._settle(); return 'done'; }
    return '';
  }

  _integrate(dt) {
    this.t += dt;
    const jam = this.jammed, block = this.plugged, holes = this.leaking;

    // How fast electrons fall. A jammed turbine fills the dam, and a full dam
    // is exactly what stops the chain; a leak takes the back-pressure away.
    const target = block ? 0 : jam ? Math.max(0, 1 - this.ions) : holes ? FLOW_TOP : FLOW_NORMAL;
    this.electrons += (target - this.electrons) * Math.min(1, dt / 0.9);
    if (this.electrons < 1e-4) this.electrons = 0;

    // Oxygen: the supply is spent only while electrons are actually arriving.
    this.usedO2 += this.electrons * O2_DRAIN * dt;
    this.o2left = Math.max(0, 1 - this.usedO2);

    // The dam: in through the chain, out through the turbine and the holes.
    const out = jam ? 0 : TURB * this.ions + (holes ? LEAK * this.ions : 0);
    this.ions = Math.max(0, Math.min(1, this.ions + (PUMP * this.electrons - out) * dt));

    // The turbine's catch, and everything the fall does not catch.
    this.atp = jam ? 0 : (TURB * this.ions) / IONS_PER_COIN;
    this.heat = Math.max(0, this.electrons * FALL - this.atp * COIN_E);
    if (this.peakAtp < this.atp) this.peakAtp = this.atp;

    // Carriers: they fill whenever the chain is not emptying them, and the
    // chain only empties them while electrons are actually moving.
    const cTarget = this.electrons > 0.02 ? 0.15 : 1;
    this.carriers += (cTarget - this.carriers) * Math.min(1, dt / (block ? 1.2 : 0.7));

    this.spin += this.atp * dt * 2.2;
  }

  /** Hard-assign the end state, so the run always finishes on the same
   *  numbers no matter which frames it was given. Oxygen is left alone: it is
   *  a running total, so the cell's bill for the run is what was really spent. */
  _settle() {
    const r = REST[this.kind] || REST.none;
    this.electrons = r.electrons;
    this.ions = r.ions;
    this.carriers = r.carriers;
    const y = yieldsOf(r.electrons, r.ions, this.jammed);
    this.atp = y.atp;
    this.heat = y.heat;
  }

  /** The five read-outs, each already on its own 0..1 scale. */
  readouts() {
    return [
      { key: 'o2left', v: this.o2left },
      { key: 'electrons', v: this.electrons / FLOW_TOP },
      { key: 'ions', v: this.ions },
      { key: 'atp', v: Math.min(1, this.atp / 6) },
      { key: 'heat', v: Math.min(1, this.heat / 3) },
    ];
  }

  /** The number shown beside each read-out, in that read-out's own unit. */
  readoutValue(key) {
    switch (key) {
      case 'o2left': return `${Math.round(this.o2left * 100)}%`;
      case 'electrons': return this.electrons >= 0.995 ? 'top' : this.electrons.toFixed(2);
      case 'ions': return this.brim ? 'brim' : `${Math.round(this.ions * 100)}%`;
      case 'atp': return this.atp.toFixed(1);
      case 'heat': return this.heat.toFixed(1);
      default: return '';
    }
  }
}

// -- The read-out strip ---------------------------------------------------------------

/**
 * The five read-outs as a full-width strip of five columns: a label, a bar and
 * a number. `pick` is the read-out the learner has tapped as their prediction,
 * and `mark` is the one the run actually proved, so each can carry a tick or a
 * cross. Bars are opaque mixes, never alpha fills (the legibility check).
 */
export function drawStrip(ctx, c, o = {}) {
  const s = STRIP;
  drawCard(ctx, c, s.x, s.y, s.w, s.h);
  const cols = o.readouts || READOUTS.map((r) => ({ key: r.key, v: 0 }));
  const cw = s.w / cols.length;
  const top = s.y + 26;
  const barW = cw - 26;
  for (let i = 0; i < cols.length; i++) {
    const col = cols[i];
    const cx = s.x + cw * (i + 0.5);
    const picked = o.pick === col.key;
    const marked = o.mark === col.key;
    const col0 = marked ? (o.markOk ? c.good : c.bad) : picked ? c.accent : c.stroke;
    ctx.fillStyle = picked || marked ? col0 : c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(READOUTS[i].label, cx, s.y + 18);
    const bx = cx - barW / 2, by = top + 6;
    rr(ctx, bx, by, barW, 14, 7);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.35);
    ctx.fill();
    const k = Math.max(0, Math.min(1, col.v));
    if (k > 0.01) {
      rr(ctx, bx, by, Math.max(14, barW * k), 14, 7);
      ctx.fillStyle = mix(c.bgSurface, col0, 0.85);
      ctx.fill();
      rr(ctx, bx + 2, by + 2, Math.max(8, barW * k - 4), 4, 2);
      ctx.fillStyle = lighten(col0, 0.4);
      ctx.fill();
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 20, true);
    ctx.fillText(o.values?.[col.key] ?? '', cx, s.y + 58);
    if (marked) {
      // the tick or the cross the run earned
      ctx.strokeStyle = col0;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const gx = cx + barW / 2 - 2, gy = by - 8;
      ctx.beginPath();
      if (o.markOk) {
        ctx.moveTo(gx - 6, gy); ctx.lineTo(gx - 2, gy + 4); ctx.lineTo(gx + 5, gy - 5);
      } else {
        ctx.moveTo(gx - 5, gy - 5); ctx.lineTo(gx + 5, gy + 5);
        ctx.moveTo(gx + 5, gy - 5); ctx.lineTo(gx - 5, gy + 5);
      }
      ctx.stroke();
    }
  }
}

// -- The run log ----------------------------------------------------------------------

/** The log card: the three findings, each landing with a pop, and a tally. */
export class RunLog {
  constructor() { this.reset(); }

  reset() { this.found = { block: false, holes: false, jam: false }; this.ages = {}; this.order = []; }

  has(kind) { return !!this.found[kind]; }
  get done() { return SABOTAGE.every((k) => this.found[k]); }
  get count() { return this.order.length; }

  record(kind, age) {
    if (this.found[kind]) return false;
    this.found[kind] = true;
    this.ages[kind] = age;
    this.order.push(kind);
    return true;
  }

  /** Rows brighten in as they land. The name sits on its own line above the
   *  finding, because the two together are wider than the card. No text is
   *  drawn under a transform, which the legibility check reads as overflow. */
  draw(ctx, c, t = 0) {
    const b = LOG;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'your three runs', b.x + 14, b.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
    let y = b.y + 66;
    for (const kind of SABOTAGE) {
      const got = this.has(kind);
      const col = got ? c[colOf(kind)] : mix(c.bgSurface, c.stroke, 0.4);
      rr(ctx, b.x + 12, y - 22, b.w - 24, 48, 9);
      ctx.fillStyle = got ? mix(c.bgSurface, col, 0.22) : mix(c.bgSurface, c.stroke, 0.16);
      ctx.fill();
      // a colour tab on the left, so the three rows are told apart at a glance
      rr(ctx, b.x + 12, y - 22, 5, 48, 2.5);
      ctx.fillStyle = got ? col : mix(c.bgSurface, c.stroke, 0.5);
      ctx.fill();
      ctx.fillStyle = got ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(SAB[kind].label, b.x + 26, y - 8);
      ctx.fillStyle = got ? col : c.label;
      ctx.font = font(c, 700, 14);
      ctx.fillText(got ? FINDING[kind] : 'not run yet', b.x + 26, y + 12);
      y += 56;
    }
    const n = this.count;
    pill(ctx, c, `runs: ${n} of 3`, b.x + b.w / 2, b.y + b.h - 24, {
      bg: n === 3 ? c.good : c.accent, size: 15,
      scale: n === 3 ? 1 : 1 + 0.04 * Math.sin(t * 4),
    });
  }
}

function colOf(kind) { return kind === 'block' ? 'bad' : kind === 'holes' ? 'flame' : 'warning'; }

// -- Small shared parts ---------------------------------------------------------------

/** A flat disc with a cushion shade and one highlight: an ion, a coin, a bead. */
export function bead(ctx, c, x, y, r, col, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.22, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.36, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.restore();
}

/** The little tag the run hangs on the mark: cyanide, a leak, a toxin. */
export function realTag(kind) { return SAB[kind]?.real ?? ''; }

export { PUMP, TURB, LEAK, FLOW_NORMAL, FLOW_TOP, COIN_E, FALL };
