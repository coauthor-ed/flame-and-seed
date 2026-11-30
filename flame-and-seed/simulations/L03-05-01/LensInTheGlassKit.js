/**
 * LensInTheGlassKit - the cut-away, the five solids, the two liquids, and the
 * run that happens when one is dropped into the other. Shared by all three
 * scenes in L03-05-01 (observe, explain, straight-water what-if).
 *
 * The model is one class, Mix: a glass, a crowd of solvent molecules and one
 * solid. The solid's plan says what happens when it lands - it comes apart into
 * ions or molecules, it floats to the top, or it sinks and stays - and Mix plays
 * that out over about three seconds. The timings here are the scene's own: the
 * Lens card says the cut-away slows a trillion times, so no number on the slide
 * is a clock. Where the slide gives a number, it is the one number used
 * (a hundred million times, four times the H-O-H bend of 76 degrees).
 *
 * Colours are theme tokens only. The borrowed water molecule (drawMolecule,
 * drawAtomFace, chargeMark from L02-03-04's WaterAngleKit) is the same bent
 * water with the same partial charges that Book II drew, so the book and the
 * lesson agree about what water looks like.
 *
 * Not a scene: no class here extends StoryScene.
 */
import {
  rr, pill, font, ellipse, blob, mix, alpha, darken, lighten,
  mulberry32, drawWall, drawShelf, drawCard, leader,
} from '../shared/StoryKit.js';
import { drawMolecule, drawAtomFace, chargeMark, drawMark, hPositions } from '../L02-03-04/WaterAngleKit.js';
import { atomCol } from '../shared/TugKit.js';

export { drawMolecule, drawAtomFace, chargeMark, drawMark };

// -- The shelf ----------------------------------------------------------------

/** The two liquids. water is the polar one; oil is drawn as uncharged zigzags. */
export const LIQUIDS = {
  water: { id: 'water', name: 'water', col: 'water', polar: true, kind: 'water' },
  oil: { id: 'oil', name: 'oil', col: 's8', polar: false, kind: 'oil' },
};
export const LIQUID_IDS = ['water', 'oil'];

/**
 * The five solids from the slide. unit is how it is drawn once it is in the
 * liquid: a lattice of ions, whole sugar molecules, a wax chain, sand grains.
 * chuna is the fifth solid the slide asks for, and the odd one: it is quicklime,
 * not a kitchen salt. It meets water and changes, so only a little of it goes in.
 */
export const SOLIDS = {
  salt: { id: 'salt', name: 'salt', unit: 'ions', col: 's5', a: 'Na', b: 'Cl' },
  sugar: { id: 'sugar', name: 'sugar', unit: 'sugar', col: 's2' },
  chuna: { id: 'chuna', name: 'chuna', unit: 'ions', col: 's3', a: 'Ca', b: 'O' },
  wax: { id: 'wax', name: 'wax', unit: 'wax', col: 's4' },
  sand: { id: 'sand', name: 'sand', unit: 'sand', col: 'waste' },
};
export const SOLID_IDS = ['salt', 'sugar', 'chuna', 'wax', 'sand'];

/** What the four end states look like. chip is the word, col the token. */
export const STATES = {
  mixes: { chip: 'dissolves', mark: 'tick', col: 'good' },
  little: { chip: 'a little', mark: 'dot', col: 'accent' },
  floats: { chip: 'floats', mark: 'up', col: 'warning' },
  whole: { chip: 'whole', mark: 'dash', col: 'labelMuted' },
};

export function stateCol(c, res) { return c[STATES[res]?.col ?? 'labelMuted']; }
/** Sand is a kitchen tan, not the red of a water oxygen. */
export function solidCol(c, id) {
  const k = SOLIDS[id]?.col ?? 's4';
  return k === 'waste' ? mix(c.waste, c.wood, 0.42) : c[k];
}
export function stateChip(res) { return STATES[res]?.chip ?? 'whole'; }

// The truth table. Water grips charges and hydrogen bonds; oil grips what has no
// charged sides, and only if it can come apart - cold wax holds in its own crystal.
// Straight water is Kabir's world: O-H bonds and lone pairs kept, no net dipole, so the lattice holds - but the
// O-H spots still hydrogen-bond, so a little sugar still goes, and the oil finds
// nothing to fight.
const IN_WATER = { salt: 'mixes', sugar: 'mixes', chuna: 'little', wax: 'floats', sand: 'whole' };
const IN_OIL = { salt: 'whole', sugar: 'whole', chuna: 'whole', wax: 'little', sand: 'whole' };
const IN_STRAIGHT = { salt: 'whole', sugar: 'little', chuna: 'whole', wax: 'floats', sand: 'whole' };

/** What a solid does in a liquid. polar false is the straight-water world. */
export function outcome(solid, liquid, polar = true) {
  if (liquid === 'oil') return IN_OIL[solid] ?? 'whole';
  return (polar ? IN_WATER : IN_STRAIGHT)[solid] ?? 'whole';
}

/** The plan a Mix runs: what it is drawn as, in what, and what happens. */
export function planFor(solid, liquid, polar = true) {
  const s = SOLIDS[solid];
  return {
    id: solid, name: s.name, unit: s.unit, col: s.col, liquid,
    polar, res: outcome(solid, liquid, polar),
  };
}

// -- The straight-water what-if -------------------------------------------------

/** The three things Kabir tries in straight water, and what each does there. */
export const STRAIGHT_CASES = [
  { id: 'salt', name: 'salt', unit: 'ions', col: 's5' },
  { id: 'sugar', name: 'sugar', unit: 'sugar', col: 's2' },
  { id: 'oil', name: 'oil', unit: 'oil', col: 's8' },
];
export const STRAIGHT_RES = {
  salt: { bent: 'mixes', straight: 'whole' },
  sugar: { bent: 'mixes', straight: 'little' },
  oil: { bent: 'floats', straight: 'mixes' },
};
/** What really happens in real, bent water - printed beside every result. */
export const REAL_RES = { salt: 'mixes', sugar: 'mixes', oil: 'floats' };

export function straightPlan(id, polar) {
  const k = STRAIGHT_CASES.find((x) => x.id === id);
  return { id, name: k.name, unit: k.unit, col: k.col, liquid: 'water', polar, res: STRAIGHT_RES[id][polar ? 'bent' : 'straight'] };
}

// -- Layout --------------------------------------------------------------------

/** The cut-away on its own; the board that records what happened. */
export const LAY = {
  glass: { x: 20, y: 56, w: 348, h: 348, air: 84 },
  board: { x: 380, y: 56, w: 284, h: 348 },
  shelf: 452,
  crate: { w: 84, h: 54, xs: [62, 154, 246, 338, 430] },
  jar: { w: 76, h: 68, xs: [540, 630] },
  legend: 418,
  four: { x: 20, y: 56, w: 168, h: 172, gx: 196, gy: 232 },
};

/** A glass body rect. air is the empty space above the liquid. */
export function glassBox(x, y, w, h, air) {
  return { x, y, w, h, air: air ?? Math.max(18, Math.round(h * 0.24)) };
}

/** The liquid region inside a glass body. */
export function liquidBox(box) {
  return { x: box.x + 7, y: box.y + box.air, w: box.w - 14, h: box.h - box.air - 8 };
}

// -- The model -----------------------------------------------------------------

/** One water molecule, drawn at the same size in every cut-away of the lesson. */
export const MOL = 0.62;

export const FALL_S = 0.45;      // the solid drops from the surface into the liquid
const WORK_S = { mixes: 2.7, little: 2.0, floats: 1.6, whole: 1.1 };

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (u) => u * u * (3 - 2 * u);
const outS = (u) => 1 - (1 - u) * (1 - u);

/**
 * One glass, one crowd, one solid.
 *   reset()        put the solid back on the surface and start again
 *   drop()         start the run (the learner pressed the button or tapped)
 *   step(d)        advance; returns true on the frame the run completes
 *   draw(ctx,c,t)  the whole glass: liquid, crowd, solid, shells, glass
 */
export class Mix {
  constructor(box, plan, seed = 5) {
    this.box = box;
    this.seed = seed;
    this.setPlan(plan);
  }

  setPlan(plan) { this.plan = plan; this.reset(); }

  get liquid() { return LIQUIDS[this.plan.liquid ?? 'water']; }
  get res() { return this.plan.res; }
  get busy() { return this.phase === 'fall' || this.phase === 'work'; }
  get done() { return this.phase === 'done'; }
  /** Seconds from drop to done, for a chip that pops when the run lands. */
  get runS() { return FALL_S + WORK_S[this.res]; }
  /** A point on one of the solvent molecules, for a leader to point at. */
  crowdAt(i) { const m = this._crowd[((i % this._crowd.length) + this._crowd.length) % this._crowd.length]; return { x: m.x, y: m.y }; }

  liquidBox() { return liquidBox(this.box); }

  reset() {
    this.phase = 'idle';
    this.fall = 0;
    this.frac = 0;
    this.t = 0;
    this._build();
  }

  /** Start (or restart) the run. */
  drop() {
    this.phase = 'fall';
    this.fall = 0;
    this.frac = 0;
    this.t = 0;
    return this;
  }

  step(d) {
    this.t += d;
    if (this.phase === 'fall') {
      this.fall = Math.min(1, this.fall + d / FALL_S);
      if (this.fall >= 1) this.phase = 'work';
      return false;
    }
    if (this.phase === 'work') {
      this.frac = Math.min(1, this.frac + d / WORK_S[this.res]);
      if (this.frac >= 1) { this.phase = 'done'; return true; }
    }
    return false;
  }

  /** How far unit i has travelled, 0..1, for the plan's result. */
  unitU(i) {
    const n = this._unit.length || 1;
    const f = this.frac;
    if (this.res === 'little') return i > 0 ? 0 : clamp01((f - 0.12) / 0.55);
    if (this.res === 'mixes') return clamp01((f - (i / n) * 0.85) / 0.35);
    return clamp01((f - i * 0.02) / 0.8);
  }

  /** Where unit i is: home on the lattice, or its place in the liquid. */
  unitPos(i) {
    const u = this._unit[i];
    const k = smooth(this.unitU(i));
    const drop = this.phase === 'idle' ? 0 : this.phase === 'fall' ? smooth(this.fall) : 1;
    return {
      x: u.hx + (u.tx - u.hx) * k,
      y: u.hy + (u.ty - u.hy) * k + (1 - drop) * -34,
    };
  }

  _build() {
    const lb = this.liquidBox();
    const rnd = mulberry32(this.seed + SOLID_IDS.length);
    const unit = this.plan.unit;
    const s = this.plan;
    const n = unit === 'ions' ? 6 : unit === 'sugar' ? 4 : unit === 'sand' ? 7 : 1;
    this._unit = [];
    for (let i = 0; i < n; i++) {
      let hx, hy, r;
      if (unit === 'ions') {
        const col = i % 3, row = (i / 3) | 0;
        hx = lb.x + lb.w / 2 - 30 + col * 30;
        hy = lb.y + 36 + row * 26;
        r = (row + col) % 2 === 0 ? 9.5 : (s.id === 'chuna' ? 12 : 11);
      } else if (unit === 'sugar') {
        const col = i % 2, row = (i / 2) | 0;
        hx = lb.x + lb.w / 2 - 14 + col * 28;
        hy = lb.y + 34 + row * 26;
        r = 11.5;
      } else if (unit === 'sand') {
        hx = lb.x + lb.w / 2 - 26 + (i % 4) * 17;
        hy = lb.y + 30 + ((i / 4) | 0) * 14;
        r = 4.5 + (i % 3) * 1.1;
      } else {
        hx = lb.x + lb.w / 2;
        hy = lb.y + 34;
        r = unit === 'oil' ? 26 : 0;
      }
      // Where it ends up. Deterministic, so the same run looks the same twice.
      let tx, ty;
      const fx = 0.24 + 0.62 * (((i * 0.37 + 0.11) % 1));
      const fy = 0.26 + 0.58 * (((i * 0.61 + 0.23) % 1));
      if (this.res === 'floats') {
        tx = lb.x + lb.w * (0.22 + 0.56 * ((i * 0.29 + 0.2) % 1));
        ty = lb.y + (unit === 'sand' ? 40 : 14) + (i % 2) * 8;
      } else if (this.res === 'whole') {
        // It sinks, but it stays a lattice: the same grid, at the bottom.
        tx = lb.x + lb.w / 2 + ((i % 3) - 1) * (unit === 'ions' ? 31 : 22);
        ty = lb.y + lb.h - 18 - ((i / 3) | 0) * (unit === 'ions' ? 28 : 22);
      } else {
        tx = lb.x + lb.w * fx;
        ty = lb.y + lb.h * fy;
      }
      this._unit.push({ hx, hy, tx, ty, r, plus: i % 2 === 0, ph: rnd() * 6.28, kind: unit, i });
    }
    // The solvent crowd: one fixed seed, so the same glass twice is the same.
    // The molecules are drawn at one size everywhere, because the Lens
    // magnifies everything by the same hundred million.
    const cnt = Math.max(9, Math.min(56, Math.round((lb.w * lb.h) / 1500)));
    const cols = Math.max(3, Math.round(Math.sqrt(cnt * (lb.w / lb.h))));
    const rows = Math.ceil(cnt / cols);
    this._crowd = [];
    for (let i = 0; i < cnt; i++) {
      const col = i % cols, row = (i / cols) | 0;
      this._crowd.push({
        x: lb.x + ((col + 0.5) / cols) * lb.w + (rnd() - 0.5) * 12,
        y: lb.y + ((row + 0.5) / rows) * lb.h + (rnd() - 0.5) * 10,
        ph: rnd() * 6.28,
        ang: rnd() * 6.28,
      });
    }
  }

  /** Straight water: the molecule is a bar, with nothing to grip. */
  get deg() { return this.plan.polar === false ? 180 : 104; }

  // -- Drawing ----------------------------------------------------------------

  /** The glass, end to end. */
  draw(ctx, c, t) {
    const lb = this.liquidBox();
    const liq = this.liquid;
    const melt = this.plan.unit === 'oil' && this.res === 'mixes' ? smooth(this.unitU(0)) : 0;
    const body = melt > 0.02 ? mix(liquidCol(c, liq), liquidCol(c, LIQUIDS.oil), 0.3 * melt) : liquidCol(c, liq);
    drawGlassBack(ctx, c, this.box);
    // The liquid, as a rounded body with a lit surface.
    ctx.save();
    liquidPath(ctx, lb);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.save();
    liquidPath(ctx, lb);
    ctx.clip();
    this._drawCrowd(ctx, c, t);
    this._drawUnits(ctx, c, t);
    ctx.restore();
    // The surface: a lighter line with a slow wave on it.
    ctx.beginPath();
    ctx.moveTo(lb.x + 2, lb.y + 1);
    for (let x = lb.x + 2; x <= lb.x + lb.w - 2; x += 9) {
      ctx.lineTo(x, lb.y + 1 + Math.sin(x * 0.07 + t * 1.6) * 1.6);
    }
    ctx.strokeStyle = lighten(body, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    drawGlassFront(ctx, c, this.box);
  }

  _drawCrowd(ctx, c, t) {
    const isWater = this.plan.liquid !== 'oil';
    const deg = this.deg;
    const hot = this.busy ? 1.9 : 1;
    const pulls = this.res === 'mixes' || this.res === 'little';
    for (const m of this._crowd) {
      // Water crowds away from a solid that is being pulled apart: the halo
      // round a freed ion is its own shell, not part of the crowd. A solid that
      // is only sinking is not being gripped, so nothing moves out of its way.
      let near = 0;
      for (const u of (pulls ? this._unit : [])) {
        if (u.kind !== 'ions' && u.kind !== 'sugar') continue;
        const k = this.unitU(u.i);
        if (k < 0.05) continue;
        const d = Math.hypot(m.x - (u.hx + (u.tx - u.hx) * smooth(k)), m.y - (u.hy + (u.ty - u.hy) * smooth(k)));
        if (d < u.r + 24) near = Math.max(near, 1 - d / (u.r + 24));
      }
      if (isWater) {
        crowdWater(ctx, c, m.x, m.y, deg, MOL, {
          t, ph: m.ph, ang: m.ang, alpha: near > 0.05 ? 0.28 : 1, amp: hot,
        });
      } else {
        oilZig(ctx, c, m.x, m.y, 0.8, m.ang, { t, ph: m.ph, alpha: near > 0.05 ? 0.35 : 1 });
      }
    }
  }

  _drawUnits(ctx, c, t) {
    const kind = this.plan.unit;
    // Only a solid that is actually coming apart gets a shell of solvent round
    // it, or hydrogen bonds to it. One that is merely sinking is left alone.
    const grips = this.res === 'mixes' || this.res === 'little';
    for (const u of this._unit) {
      const k = smooth(this.unitU(u.i));
      const p = this.unitPos(u.i);
      const ph = u.ph;
      if (kind === 'ions') {
        drawIon(ctx, c, p.x, p.y, u.r, u.plus, t, { ph, t, shell: grips ? k : 0, deg: this.deg, polar: this.plan.polar, big: this.plan.id === 'chuna' && !u.plus });
      } else if (kind === 'sugar') {
        drawSugar(ctx, c, p.x, p.y, u.r, { ph, t, bonds: grips ? k : 0, deg: this.deg, polar: this.plan.polar });
      } else if (kind === 'sand') {
        drawSand(ctx, c, p.x, p.y, u.r, { ph, t });
      } else if (kind === 'wax') {
        // A trace that does go in dims and spreads a little; the rest stays.
        const fade = this.res === 'mixes' ? k : this.res === 'little' ? 0.7 * k : 0;
        drawWaxChain(ctx, c, p.x, p.y, { t, ph, fade, deg: this.deg, polar: this.plan.polar });
      } else {
        drawOilDrop(ctx, c, p.x, p.y, u.r, { t, ph, melt: k, rising: this.res === 'floats' });
        // Once it is going in, the drop is everywhere: oil zigzags scattered
        // through the water, which is what a mixture looks like from inside.
        if (this.res === 'mixes' && k > 0.04) {
          const lb = this.liquidBox();
          const n = Math.round(20 * k);
          for (let i = 0; i < n; i++) {
            const a = i * 2.399 + ph;
            const d = 16 + (i % 6) * 23;
            const zx = p.x + Math.cos(a) * d, zy = p.y + Math.sin(a) * d * 0.8;
            if (zx < lb.x + 10 || zx > lb.x + lb.w - 10 || zy < lb.y + 8 || zy > lb.y + lb.h - 8) continue;
            oilZig(ctx, c, zx, zy, 0.6, a, { t, ph: i * 0.7, alpha: Math.min(1, k * 1.8) });
          }
        }
      }
    }
    // The bonds inside a lattice that is still holding together. A solid that
    // only sinks or floats is still a lattice, so its bonds never break; one
    // that is coming apart loses each bond as its ion leaves.
    if (kind === 'ions') {
      const held = this.res === 'whole' || this.res === 'floats';
      ctx.save();
      ctx.strokeStyle = alpha(c.labelMuted, 0.6);
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 4]);
      for (const u of this._unit) {
        const ku = held ? 0 : this.unitU(u.i);
        if (ku > 0.5) continue;
        const p = this.unitPos(u.i);
        for (const v of this._unit) {
          if (v.i <= u.i) continue;
          if (!held && this.unitU(v.i) > 0.5) continue;
          const q = this.unitPos(v.i);
          if (Math.abs(u.hx - v.hx) < 2 && Math.abs(u.hy - v.hy) < 2) continue;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
}

// -- The pieces ----------------------------------------------------------------

/** The body colour of a liquid, opaque in both themes. */
export function liquidCol(c, liq) { return mix(c.bgSurface, c[liq.col], 0.72); }

function liquidPath(ctx, lb) {
  const r = 9;
  ctx.beginPath();
  ctx.moveTo(lb.x, lb.y);
  ctx.lineTo(lb.x + lb.w, lb.y);
  ctx.lineTo(lb.x + lb.w, lb.y + lb.h - r);
  ctx.arc(lb.x + lb.w - r, lb.y + lb.h - r, r, 0, Math.PI / 2);
  ctx.lineTo(lb.x + r, lb.y + lb.h);
  ctx.arc(lb.x + r, lb.y + lb.h - r, r, Math.PI / 2, Math.PI);
  ctx.closePath();
}

/** A ball with the house recipe: cushion under, flat fill, one highlight. */
function ball(ctx, x, y, r, col, ring) {
  ctx.beginPath();
  ctx.arc(x, y + Math.max(1.2, r * 0.2), r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (r >= 4) {
    ellipse(ctx, x - r * 0.33, y - r * 0.38, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  if (ring) {
    ctx.beginPath();
    ctx.arc(x, y, r - 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = ring;
    ctx.lineWidth = Math.max(1.5, r * 0.22);
    ctx.stroke();
  }
}

export const H_COL = (c) => lighten(c.labelMuted, 0.7);
export const O_COL = (c) => atomCol(c, 'O');

/**
 * A small water molecule for the crowd: the same bent shape as the hero, with
 * a dark rim on the oxygen and a light rim on the hydrogens so the two charges
 * read without a mark on every molecule. ang turns it (a shell molecule points
 * its oxygen at the ion it is gripping).
 */
export function crowdWater(ctx, c, x, y, deg, s, o = {}) {
  const t = o.t ?? 0;
  const ang = o.ang ?? 0;
  const amp = (o.amp ?? 1) * s;
  const bob = Math.sin(t * 2.1 + (o.ph ?? 0)) * 1.3 * amp;
  const rO = 9 * s, rH = 5.6 * s;
  const [h1, h2] = hPositions(0, 0, deg, 22 * s);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const at = (p) => ({ x: x + p.x * ca - p.y * sa, y: y + p.x * sa + p.y * ca + bob });
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  const oCol = O_COL(c);
  ctx.strokeStyle = darken(mix(oCol, c.waste, 0.4), 0.15);
  ctx.lineWidth = Math.max(2.5, 3.6 * s);
  ctx.lineCap = 'round';
  for (const h of [h1, h2]) {
    const p = at(h);
    ctx.beginPath();
    ctx.moveTo(x, y + bob);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  for (const h of [h1, h2]) {
    const p = at(h);
    ball(ctx, p.x, p.y, rH, H_COL(c), lighten(H_COL(c), 0.5));
  }
  ball(ctx, x, y + bob, rO, oCol, darken(oCol, 0.45));
  ctx.restore();
}

/** Oil, as the Lens says it is drawn: a zigzag. */
export function oilZig(ctx, c, x, y, s, ang, o = {}) {
  const col = darken(mix(c.s8, c.wood, 0.3), 0.18);
  const t = o.t ?? 0;
  const wob = Math.sin(t * 1.7 + (o.ph ?? 0)) * 0.9 * s;
  const pts = [];
  for (let i = -2; i <= 2; i++) pts.push({ x: i * 5.4 * s, y: (i % 2 ? 3.4 : -3.4) * s + wob * (i % 2 ? 1 : -1) });
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const at = (p) => ({ x: x + p.x * ca - p.y * sa, y: y + p.x * sa + p.y * ca });
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = Math.max(2.5, 3.4 * s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => { const q = at(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); });
  ctx.stroke();
  for (const p of pts) {
    const q = at(p);
    ball(ctx, q.x, q.y, 3.1 * s, col, null);
  }
  ctx.restore();
}

/** An ion: cushion, body, a charge mark, and a shell of water when it is free. */
export function drawIon(ctx, c, x, y, r, plus, t, o = {}) {
  const col = plus ? c.s5 : c.s3;
  const free = o.shell ?? 0;
  if (free > 0.05) {
    const n = 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (o.ph ?? 0);
      const d = r + 12;
      const ang = plus ? a : a + Math.PI;      // oxygen faces the ion
      crowdWater(ctx, c, x + Math.cos(a) * d, y + Math.sin(a) * d, o.deg ?? 104, MOL * 0.85, {
        t, ph: (o.ph ?? 0) + i, ang, alpha: free, amp: 0.4,
      });
    }
  }
  if (r >= 15 && o.face) {
    drawAtomFace(ctx, c, x, y, r, t, { col, mood: free > 0.5 ? 'happy' : 'sad', name: o.name ?? null, nameBg: col });
    return;
  }
  ball(ctx, x, y, r, col, null);
  chargeMark(ctx, c, x, y, Math.max(4.5, r * 0.62), plus ? 1 : -1, plus ? c.s6 : c.s1, true);
}

/** A sugar molecule: a ring with an oxygen on every corner spot. */
export function drawSugar(ctx, c, x, y, r, o = {}) {
  const col = c.s2;
  // Hydrogen bonds from the water's oxygens to the sugar's O-H spots.
  if ((o.bonds ?? 0) > 0.02) {
    ctx.save();
    ctx.globalAlpha *= (o.bonds ?? 0) * 0.8;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 4]);
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + (i / 4) * Math.PI * 2;
      const dx = x + Math.cos(a) * (r + 15), dy = y + Math.sin(a) * (r + 15);
      const ang = a;
      crowdWater(ctx, c, dx, dy, o.deg ?? 104, MOL * 0.7, { t: o.t ?? 0, ph: i, ang, amp: 0.3 });
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2));
      ctx.stroke();
    }
    ctx.restore();
  }
  const bob = Math.sin((o.t ?? 0) * 1.8 + (o.ph ?? 0)) * 1.1;
  ctx.save();
  ctx.translate(0, 0);
  blob(ctx, x, y + 3.5 + bob, r, r * 0.94, 6, 0.03, (o.ph ?? 0));
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  blob(ctx, x, y + bob, r, r * 0.94, 6, 0.03, (o.ph ?? 0));
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4 + bob, r * 0.28, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // The O-H spots: little red oxygens, the part water can grip.
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i / 4) * Math.PI * 2 + 0.4;
    ball(ctx, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72 + bob, r * 0.26, atomCol(c, 'O'), null);
  }
  ctx.restore();
}

/** The wax chain: long, with no charged sides, a line of linked balls. */
export function drawWaxChain(ctx, c, cx, cy, o = {}) {
  const k = o.scale ?? 1;
  const n = 9;
  const r = 6.4 * k;
  const col = c.s4;
  const fade = o.fade ?? 0;          // how far the oil has taken it, 0..1
  const gap = 12.5 * k * (1 + 0.5 * fade);
  const wob = Math.sin((o.t ?? 0) * 1.5 + (o.ph ?? 0)) * 0.9 * k;
  ctx.save();
  ctx.globalAlpha *= (o.alpha ?? 1) * (1 - 0.62 * fade);
  const pts = [];
  for (let i = 0; i < n; i++) {
    pts.push({ x: cx + (i - (n - 1) / 2) * gap, y: cy + Math.sin(i * 1.15 + (o.ph ?? 0)) * 6.5 * k + wob * k * (i % 2 ? 1 : -1) });
  }
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = 4 * k;
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  for (const p of pts) ball(ctx, p.x, p.y, r, col, null);
  ctx.restore();
}

/** A grain of sand: a small hard chip. */
export function drawSand(ctx, c, x, y, r, o = {}) {
  const col = solidCol(c, 'sand');
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(x, y);
  ctx.rotate((o.ph ?? 0));
  ctx.beginPath();
  ctx.moveTo(0, -r - 1.5);
  ctx.lineTo(r + 1, r * 0.5);
  ctx.lineTo(-r * 0.6, r + 1.5);
  ctx.lineTo(-r - 1, -r * 0.3);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -r - 4);
  ctx.lineTo(r, r * 0.2);
  ctx.lineTo(-r * 0.6, r);
  ctx.lineTo(-r, -r * 0.6);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

/** A drop of oil: a blob, and in straight water it goes into the liquid. */
export function drawOilDrop(ctx, c, x, y, r, o = {}) {
  const col = c.s8;
  const melt = o.melt ?? 0;
  const t = o.t ?? 0;
  const wob = 0.08 + 0.04 * Math.sin(t * 2.4 + (o.ph ?? 0));
  let rx = r * (1 - 0.5 * melt), ry = r * (0.82 - 0.34 * melt);
  if (o.rising) { rx = r * (1 + 0.5 * melt); ry = r * 0.3; }
  ctx.save();
  ctx.globalAlpha *= 1 - 0.35 * melt;
  blob(ctx, x, y + 3, rx, ry, 7, wob, (o.ph ?? 0) + t * 0.8);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  blob(ctx, x, y, rx, ry, 7, wob, (o.ph ?? 0) + t * 0.8);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - rx * 0.32, y - ry * 0.4, rx * 0.26, ry * 0.18, -0.4);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  ctx.restore();
}

// -- The glass ----------------------------------------------------------------

/** The outline of the tank, as a path. */
function tankPath(ctx, box) {
  const { x, y, w, h } = box;
  const r = 14;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
  ctx.lineTo(x + w, y + h - r);
  ctx.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  ctx.closePath();
}

/** Everything behind the liquid: the shadow it stands in, and the empty glass. */
export function drawGlassBack(ctx, c, box) {
  const { x, y, w, h } = box;
  const glass = mix(c.bgSurface, c.glass, 0.3);
  ctx.save();
  ellipse(ctx, x + w / 2, y + h + 5, w * 0.45, 8);
  ctx.fillStyle = darken(c.bgSurface, 0.45);
  ctx.fill();
  tankPath(ctx, box);
  ctx.fillStyle = darken(glass, 0.35);
  ctx.fill();
  tankPath(ctx, box);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.13);
  ctx.fill();
  ctx.restore();
}

/** The cut-away walls, drawn over the liquid: the floor, the walls, the sheen. */
export function drawGlassFront(ctx, c, box) {
  const { x, y, w, h, air } = box;
  const glass = mix(c.bgSurface, c.glass, 0.3);
  ctx.save();
  // The floor of the tank, so the liquid sits on something.
  rr(ctx, x + 4, y + h - 12, w - 8, 10, 5);
  ctx.fillStyle = darken(glass, 0.3);
  ctx.fill();
  rr(ctx, x + 4, y + h - 15, w - 8, 10, 5);
  ctx.fillStyle = glass;
  ctx.fill();
  rr(ctx, x + 8, y + h - 14, w - 16, 3, 2);
  ctx.fillStyle = lighten(glass, 0.4);
  ctx.fill();
  // The outline.
  tankPath(ctx, box);
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  // The cut-away wall: thicker on the left, where the section is.
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 12);
  ctx.lineTo(x + 2, y + h - 10);
  ctx.strokeStyle = alpha(c.glass, 0.5);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 9, y + air + 8);
  ctx.lineTo(x + 9, y + h - 22);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.7);
  ctx.lineWidth = 3;
  ctx.stroke();
  // The rim.
  ellipse(ctx, x + w / 2, y + 1, w / 2 - 3, 6);
  ctx.fillStyle = alpha(c.glass, 0.16);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** Brass brackets at the corners: this view is the Lens looking in. */
export function drawLensFrame(ctx, c, box) {
  const { x, y, w, h } = box;
  const col = mix(c.wood, c.warning, 0.5);
  const L = 22;
  ctx.save();
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const path = () => {
    ctx.beginPath();
    // top-left
    ctx.moveTo(x, y + L); ctx.lineTo(x, y); ctx.lineTo(x + L, y);
    // top-right
    ctx.moveTo(x + w - L, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + L);
    // bottom-right
    ctx.moveTo(x + w, y + h - L); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - L, y + h);
    // bottom-left
    ctx.moveTo(x + L, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - L);
  };
  path();
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  path();
  ctx.restore();
}

// -- The shelf ----------------------------------------------------------------

/** A crate of the solid, with a little of it showing through the front. */
export function drawSolidCrate(ctx, c, id, x, y, o = {}) {
  const s = SOLIDS[id];
  const w = LAY.crate.w, h = LAY.crate.h;
  const col = solidCol(c, id);
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  rr(ctx, x - w / 2 + 3, y - h + 4, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 9);
  ctx.fillStyle = mix(c.bgSurface, col, 0.28);
  ctx.fill();
  ctx.strokeStyle = o.on ? c.accent : alpha(c.stroke, 0.9);
  ctx.lineWidth = o.on ? 4 : 2.5;
  ctx.stroke();
  // The solid itself, sitting in the crate.
  const mid = { x: x - w / 2 + 26, y: y - h / 2 + 4 };
  if (s.unit === 'ions') {
    for (let i = 0; i < 4; i++) {
      ball(ctx, mid.x + (i % 2) * 17, mid.y + ((i / 2) | 0) * 15 - 6, 7.5, i % 2 ? c.s3 : c.s5, null);
    }
  } else if (s.unit === 'sugar') {
    for (let i = 0; i < 3; i++) {
      blob(ctx, mid.x + (i % 2) * 17, mid.y + ((i / 2) | 0) * 15 - 6, 8, 7.4, 6, 0.03, i);
      ctx.fillStyle = c.s2;
      ctx.fill();
    }
  } else if (s.unit === 'wax') {
    drawWaxChain(ctx, c, mid.x + 4, mid.y, { t: 0, ph: 0.4, scale: 0.55 });
  } else {
    for (let i = 0; i < 6; i++) {
      drawSand(ctx, c, mid.x + (i % 3) * 15 - 12, mid.y + ((i / 3) | 0) * 14 - 5, 4.5, { ph: i });
    }
  }
  ctx.restore();
}

/** A jar of the liquid, with its own colour. */
export function drawLiquidJar(ctx, c, id, x, y, o = {}) {
  const l = LIQUIDS[id];
  const w = LAY.jar.w, h = LAY.jar.h;
  const col = c[l.col];
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ellipse(ctx, x, y + 4, w * 0.42, 6);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 10);
  ctx.fillStyle = alpha(c.glass, 0.14);
  ctx.fill();
  rr(ctx, x - w / 2 + 7, y - h + 8, w - 14, h - 18, 7);
  ctx.fillStyle = mix(c.bgSurface, col, 0.75);
  ctx.fill();
  ctx.strokeStyle = o.on ? c.accent : alpha(c.glass, 0.75);
  ctx.lineWidth = o.on ? 4 : 2.5;
  rr(ctx, x - w / 2, y - h, w, h, 10);
  ctx.stroke();
  rr(ctx, x - w / 2 - 4, y - h - 9, w + 8, 14, 6);
  ctx.fillStyle = darken(c.bgSurface, 0.25);
  ctx.fill();
  rr(ctx, x - w / 2 - 4, y - h - 12, w + 8, 14, 6);
  ctx.fillStyle = mix(c.bgSurface, c.wood, 0.4);
  ctx.fill();
  // A couple of molecules in it, so it reads as a liquid and not a paint pot.
  if (id === 'water') {
    crowdWater(ctx, c, x - 12, y - h / 2 - 2, 104, 0.44, { t: 0, ph: 1.2 });
    crowdWater(ctx, c, x + 13, y - h / 2 + 9, 104, 0.44, { t: 0, ph: 2.7, ang: 1.1 });
  } else {
    oilZig(ctx, c, x - 9, y - h / 2 - 2, 0.7, 0.2, { t: 0, ph: 1.2 });
    oilZig(ctx, c, x + 12, y - h / 2 + 10, 0.7, -0.4, { t: 0, ph: 2.7 });
  }
  ctx.restore();
}

// -- The record ----------------------------------------------------------------

/** The mark inside a record cell, drawn as strokes (the glyph is tofu). */
export function stateMark(ctx, c, x, y, r, res) {
  ctx.save();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (res === 'mixes') {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.55, y);
    ctx.lineTo(x - r * 0.12, y + r * 0.5);
    ctx.lineTo(x + r * 0.6, y - r * 0.55);
    ctx.stroke();
  } else if (res === 'floats') {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.6);
    ctx.lineTo(x, y - r * 0.6);
    ctx.moveTo(x - r * 0.5, y - r * 0.12);
    ctx.lineTo(x, y - r * 0.62);
    ctx.lineTo(x + r * 0.5, y - r * 0.12);
    ctx.stroke();
  } else if (res === 'little') {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y);
    ctx.lineTo(x + r * 0.6, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** A filled cell: a coloured disc with the mark, or a hollow ring. */
export function stateCell(ctx, c, x, y, r, res) {
  ctx.save();
  if (!res) {
    ctx.beginPath();
    ctx.arc(x, y, r - 1, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, 0.55);
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const col = stateCol(c, res);
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.38, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  stateMark(ctx, c, x, y, r, res);
  ctx.restore();
}

/** The little liquid drop that heads a column. */
export function dropIcon(ctx, c, x, y, liquid, s = 1) {
  const col = c[LIQUIDS[liquid].col];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - 11 * s);
  ctx.quadraticCurveTo(x + 9 * s, y - 1 * s, x + 8 * s, y + 3 * s);
  ctx.arc(x, y + 3 * s, 8 * s, 0, Math.PI);
  ctx.quadraticCurveTo(x - 9 * s, y - 1 * s, x, y - 11 * s);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - 14 * s);
  ctx.quadraticCurveTo(x + 9 * s, y - 4 * s, x + 8 * s, y);
  ctx.arc(x, y, 8 * s, 0, Math.PI);
  ctx.quadraticCurveTo(x - 9 * s, y - 4 * s, x, y - 14 * s);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - 2.4 * s, y - 4 * s, 2 * s, 3 * s, 0.3);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.restore();
}

/**
 * The record board: five solids down, two liquids across, one cell each.
 * o: { record, rule (null or a list of three chips), t }
 */
export function drawRecordBoard(ctx, c, o) {
  const b = LAY.board;
  drawCard(ctx, c, b.x, b.y, b.w, b.h);
  pill(ctx, c, 'your record', b.x + 14, b.y + 20, { bg: c.accent, size: 14, align: 'left' });
  const x0 = b.x + 14, x1 = b.x + b.w - 14;
  const colX = [x0 + 116, x1 - 42];
  pill(ctx, c, LIQUIDS.water.name, colX[0] - 16, b.y + 50, { bg: c.labelMuted, size: 14 });
  dropIcon(ctx, c, colX[0] + 26, b.y + 50, 'water', 0.62);
  pill(ctx, c, LIQUIDS.oil.name, colX[1] - 14, b.y + 50, { bg: c.labelMuted, size: 14 });
  dropIcon(ctx, c, colX[1] + 24, b.y + 50, 'oil', 0.62);
  SOLID_IDS.forEach((id, i) => {
    const y = b.y + 78 + i * 34;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(SOLIDS[id].name, x0, y);
    rr(ctx, x0, y + 12, x1 - x0, 2, 1);
    ctx.fillStyle = alpha(c.stroke, 0.5);
    ctx.fill();
    LIQUID_IDS.forEach((lq, j) => {
      stateCell(ctx, c, colX[j], y, 14, o.record?.[`${id}|${lq}`] ?? null);
    });
  });
  if (o.rule) {
    o.rule.forEach((text, i) => {
      pill(ctx, c, text, b.x + b.w / 2, b.y + 246 + i * 27, { bg: c.good, size: 14, ...(o.pops?.[i] ?? {}) });
    });
    return;
  }
  // The legend, until the rule takes its place.
  const items = [['mixes', 0], ['whole', 1], ['floats', 0], ['little', 1]];
  items.forEach(([res, col], i) => {
    const x = b.x + 26 + col * 128;
    const y = b.y + 254 + ((i / 2) | 0) * 30;
    stateCell(ctx, c, x, y, 10, res);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(STATES[res].chip, x + 16, y + 1);
  });
}

/** Text in the house style, left aligned, for a line inside a card. */
export function cardText(ctx, c, text, x, y, o = {}) {
  ctx.save();
  ctx.fillStyle = o.col ?? c.label;
  ctx.font = font(c, o.weight ?? 800, o.size ?? 15);
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = o.mid ? 'middle' : 'alphabetic';
  ctx.fillText(text, x, y);
  ctx.restore();
}

export { drawWall, drawShelf, drawCard, pill, mix, alpha, darken, lighten, ellipse, blob, rr, font, mulberry32, leader };
