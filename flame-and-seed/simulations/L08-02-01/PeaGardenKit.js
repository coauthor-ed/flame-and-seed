/**
 * PeaGardenKit - L08-02-01's pea garden: the seven traits Mendel chose, one
 * drawing that shows every version of each of them, the raised beds, the hand
 * brush that carries the pollen, the counting model (real ratios, real
 * scatter) and the same plant as inline SVG for the DOM scene.
 * Not a scene: no class export. Colours from StoryKit's closed palette only.
 *
 * The words on screen are the slide's own: a trait, a version, a pure line, a
 * hybrid. The names dominant and recessive belong to the NEXT lesson, so they
 * are not used here.
 */
import {
  W, H, mix, lighten, darken, rr, ellipse, blob, mulberry32, outBack, drawWall,
} from '../shared/StoryKit.js';

// -- the seven traits ---------------------------------------------------------

export const T_HEIGHT = 0, T_SEED_SHAPE = 1, T_SEED_COLOUR = 2, T_FLOWER = 3;
export const T_POD_SHAPE = 4, T_POD_COLOUR = 5, T_FLOWER_POS = 6;

export const TRAITS = [
  { id: T_HEIGHT, name: 'height', va: 'tall', vb: 'short', cross: true },
  { id: T_SEED_SHAPE, name: 'seed shape', va: 'round', vb: 'wrinkled', cross: true },
  { id: T_SEED_COLOUR, name: 'seed colour', va: 'yellow', vb: 'green', cross: true },
  { id: T_FLOWER, name: 'flower colour', va: 'purple', vb: 'white', cross: true },
  { id: T_POD_SHAPE, name: 'pod shape', va: 'inflated', vb: 'constricted', cross: false },
  { id: T_POD_COLOUR, name: 'pod colour', va: 'green', vb: 'yellow', cross: false },
  { id: T_FLOWER_POS, name: 'flower position', va: 'axial', vb: 'terminal', cross: false },
];

/** The four the slide asks to be crossed and counted. */
export const CROSSABLE = TRAITS.filter((t) => t.cross);
export function traitById(id) { return TRAITS[id] || TRAITS[0]; }

// A resolved plant: which version it shows of every one of the seven traits.
// h: 0 short, 1 medium (only in the blending world), 2 tall. Others 0/1.
export function pheno(traitId, ver) {
  const p = { h: 2, fl: 0, seed: 0, seedCol: 0, pod: 0, podCol: 0, pos: 0 };
  if (traitId === T_HEIGHT) p.h = ver;
  else if (traitId === T_FLOWER) p.fl = ver;
  else if (traitId === T_SEED_SHAPE) p.seed = ver;
  else if (traitId === T_SEED_COLOUR) p.seedCol = ver;
  else if (traitId === T_POD_SHAPE) p.pod = ver;
  else if (traitId === T_POD_COLOUR) p.podCol = ver;
  else if (traitId === T_FLOWER_POS) p.pos = ver;
  return p;
}

const STEM = [36, 56, 86];          // short, medium, tall, at scale 1
export function stemOf(p) { return STEM[p.h]; }

// -- the counting model ------------------------------------------------------
//
// One generation of offspring. Every child is a coin toss with a hidden coin:
// version A with probability 0.75, version B with 0.25 after two hybrids meet.
// The random draw is what makes ten plants give any ratio at all, so it is a
// real seeded draw and not a fixed 3:1. Counts add up: a + b + m === n.

export function sampleGen(kind, n, seed, blend) {
  const rnd = mulberry32(seed);
  const list = new Array(n);
  let a = 0, b = 0, med = 0;
  for (let i = 0; i < n; i++) {
    let v;
    if (blend) v = 2;                                  // blended: always the mix
    else if (kind === 'f1') v = 0;                     // two pure lines: one version only
    else v = rnd() < 0.25 ? 1 : 0;                     // two hybrids: 3 to 1
    list[i] = v;
    if (v === 0) a++; else if (v === 1) b++; else med++;
  }
  return { kind, n, blend: !!blend, list, a, b, m: med };
}

function gcd(a, b) { while (b) { const t = b; b = a % b; a = t; } return a; }

/** The ratio as the learner reads it off the count: "3 to 1", "4 to 1", "all tall". */
export function ratioText(traitId, g) {
  if (!g) return '';
  const t = traitById(traitId);
  if (g.m) return `all ${MEDIUM_WORD}`;
  if (g.b === 0) return `all ${t.va}`;
  if (g.a === 0) return `all ${t.vb}`;
  const d = gcd(g.a, g.b);
  const x = g.a / d, y = g.b / d;
  if (x <= 9 && y <= 9) return `${x} to ${y}`;
  return `${(g.a / g.b).toFixed(1)} to 1`;
}

export const MEDIUM_WORD = 'medium';

/** True when this count is close enough to three to one to call it three to one. */
export function nearThreeToOne(g) {
  return !!g && g.n >= 100 && g.b > 0 && Math.abs(g.a / g.b - 3) < 0.4;
}

/** The scene's own seed base: a count is reproducible across mounts, but a re-draw differs. */
export const SEED_BASE = 41510;

// -- the cross, as a run of phases -------------------------------------------

export const PHASES = [
  { key: 'brush', dur: 0.5 },
  { key: 'pollen', dur: 0.85 },
  { key: 'pod', dur: 0.45 },
  { key: 'grow', dur: 1.35 },
];
const N_POLLEN = 7;

export class GardenRun {
  constructor(seed = SEED_BASE) {
    this.seedBase = seed;
    this.draw = 0;                       // bumped by the learner's re-draw
    this.reset();
  }

  reset() {
    this.busy = false;
    this.pi = -1;
    this.t = 0;
    this.kind = null;
    this.trait = T_HEIGHT;
    this.n = 10;
    this.blend = false;
    this.f1 = null;
    this.f2 = null;
    this.flash = -1;                     // bed key that just landed, for its chip pop
  }

  /** End a run without forgetting the generations already standing in the beds. */
  stop() {
    this.busy = false;
    this.pi = -1;
    this.t = 0;
    this.gen = null;
    this.flash = -1;
  }

  /** Start a cross. kind 'f1' = the two pure lines, 'f2' = two hybrids meeting. */
  start(kind, trait, n, blend) {
    if (this.busy) return false;
    this.kind = kind;
    this.trait = trait;
    this.n = n;
    this.blend = !!blend;
    this.flash = -1;
    this.pi = 0;
    this.t = 0;
    this.busy = true;
    // The generation is decided at once, but nothing is drawn until the grow
    // phase, so the counts and the plants always land together.
    const seed = this.seedBase + trait * 977 + n * 13 + (blend ? 7 : 0) + (kind === 'f2' ? 3 : 0) + this.draw * 101;
    this.gen = sampleGen(kind, n, seed, blend);
    return true;
  }

  step(d) {
    if (!this.busy) return null;
    this.t += d;
    const ph = PHASES[this.pi];
    if (this.t < ph.dur) return null;
    const ended = ph.key;
    this.t -= ph.dur;
    this.pi++;
    if (this.pi >= PHASES.length) {
      this.busy = false;
      this.pi = -1;
      this.commit();
      return 'done';
    }
    if (PHASES[this.pi].key === 'grow') this.commit();
    return ended;
  }

  commit() {
    const g = this.gen;
    if (this.kind === 'f1') this.f1 = g; else this.f2 = g;
    this.flash = this.kind;
  }

  get phaseKey() { return this.busy ? PHASES[this.pi].key : 'idle'; }
  get phaseT() { const ph = this.busy ? PHASES[this.pi] : null; return ph ? Math.min(1, this.t / ph.dur) : 1; }

  /** How far plant i of the target bed has sprouted, 0..1, staggered in turn. */
  growOf(i) {
    if (!this.busy || PHASES[this.pi].key !== 'grow') return this._landed() ? 1 : 0;
    const dur = PHASES[3].dur;
    const stagger = 0.035;
    const u = (this.t - i * stagger) / (dur - LAY.drawn * stagger);
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    return outBack(u);
  }

  _landed() { return !this.busy && !!this.gen; }

  /** Pollen dot i's position in the current phase, or null when it is not flying. */
  pollen(i) {
    if (!this.busy || PHASES[this.pi].key !== 'pollen') return null;
    const ph = PHASES[1].dur;
    const u = (this.t - i * 0.05) / (ph - N_POLLEN * 0.05);
    if (u <= 0 || u >= 1) return null;
    return u;
  }
  get pollenCount() { return N_POLLEN; }
}

// -- the garden --------------------------------------------------------------

export const LAY = {
  gx0: 16,
  gx1: 404,
  gutter: 146,          // the bed's own label sits to the left of this
  bedY: { p: 196, f1: 308, f2: 420 },
  pots: [200, 330],
  row: 10,
  drawn: 10,             // offspring drawn in a bed, whether the cross made 10 or 1000
};
export const CARD = { x: 416, y: 68, w: 248, h: 432 };

export function rowX(i) {
  const span = LAY.gx1 - 18 - LAY.gutter;
  return LAY.gutter + i * (span / (LAY.row - 1));
}

/** Where a plant's top flower sits, in canvas coordinates. */
export function flowerPos(x, baseY, p, grow, o = {}) {
  const s = o.scale ?? 1;
  return { x, y: baseY - STEM[p.h] * s * grow - 2 * s };
}

/** Warm wall, a deep green garden, distant plants, and a plank-edged bed. */
export function drawGarden(ctx, c) {
  drawWall(ctx, c);
  const ground = mix(c.mold, c.bgDeep, 0.68);
  const edge = (u) => 118 - 10 * Math.sin(u * Math.PI * 2 + 0.6);
  ctx.beginPath();
  ctx.moveTo(0, edge(0));
  for (let i = 1; i <= 8; i++) ctx.lineTo((W / 8) * i, edge(i / 8));
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fillStyle = ground;
  ctx.fill();
  // A lighter lip of grass along the top of the garden.
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = lighten(ground, 0.16);
  ctx.fillRect(0, 108, W, 4);
  ctx.restore();
  // Distant plants, as soft leafy silhouettes rather than sticks.
  const far = mix(c.mold, c.bgDeep, 0.78);
  for (let i = 0; i < 11; i++) {
    const x = 16 + i * 64;
    const hgt = 30 + ((i * 37) % 26);
    ctx.fillStyle = far;
    ctx.beginPath();
    ctx.ellipse(x, 122 - hgt * 0.55, 11, hgt * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = far;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, 126);
    ctx.lineTo(x, 122 - hgt);
    ctx.stroke();
  }
  // Grass tufts along the lip, and a few little field flowers.
  for (let i = 0; i < 26; i++) {
    const x = 8 + i * 26;
    const y = 122 + ((i * 17) % 6);
    ctx.strokeStyle = mix(c.mold, c.bgDeep, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x - 3, y - 4);
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x + 3, y - 5);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const x = 40 + i * 138;
    const y = 132 + ((i * 23) % 7);
    const col = [c.s4, c.s2, c.s6][i % 3];
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 1, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

/** A raised bed of soil. y is the ground line the plants stand on. */
export function drawBed(ctx, c, x0, x1, y) {
  const soil = darken(c.wood, 0.6);
  const plank = darken(c.wood, 0.44);
  rr(ctx, x0, y - 2, x1 - x0, 32, 9);
  ctx.fillStyle = darken(soil, 0.4);
  ctx.fill();
  rr(ctx, x0, y - 6, x1 - x0, 32, 9);
  ctx.fillStyle = soil;
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = lighten(soil, 0.4);
  ctx.fillRect(x0 + 8, y - 4, x1 - x0 - 16, 3);
  ctx.restore();
  for (let i = 0; i < 11; i++) {
    const sx = x0 + 12 + i * ((x1 - x0 - 24) / 10);
    ctx.beginPath();
    ctx.arc(sx, y + 6 + ((i * 13) % 11), 2, 0, Math.PI * 2);
    ctx.fillStyle = darken(soil, 0.45);
    ctx.fill();
  }
  rr(ctx, x0 + 4, y + 23, x1 - x0 - 8, 10, 5);
  ctx.fillStyle = darken(plank, 0.4);
  ctx.fill();
  rr(ctx, x0 + 4, y + 19, x1 - x0 - 8, 10, 5);
  ctx.fillStyle = plank;
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = lighten(plank, 0.3);
  ctx.fillRect(x0 + 10, y + 21, x1 - x0 - 20, 2);
  ctx.restore();
}

/** A terracotta pot with a face on it, for the two parents. */
export function drawPot(ctx, c, x, baseY, w, o = {}) {
  const clay = o.tint || c.s8;
  const h = w * 0.62;
  const top = baseY - h;
  const path = (yy) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yy);
    ctx.lineTo(x + w / 2, yy);
    ctx.lineTo(x + w * 0.36, yy + h);
    ctx.lineTo(x - w * 0.36, yy + h);
    ctx.closePath();
  };
  path(top + 3);
  ctx.fillStyle = darken(clay, 0.4);
  ctx.fill();
  path(top);
  ctx.fillStyle = clay;
  ctx.fill();
  rr(ctx, x - w / 2 - 3, top - 6, w + 6, 9, 4);
  ctx.fillStyle = darken(clay, 0.25);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.6;
  ellipse(ctx, x - w * 0.18, top + h * 0.34, w * 0.12, h * 0.2, -0.4);
  ctx.fillStyle = lighten(clay, 0.4);
  ctx.fill();
  ctx.restore();
  if (o.face) drawFace(ctx, x, top + h * 0.52, Math.min(w, h) * 0.42, darken(clay, 0.55), o.mood);
}

/** Two eyes, a mouth, and blush: the course's standard little face. */
export function drawFace(ctx, x, y, r, ink, mood = 'happy') {
  const eo = r * 0.34, er = r * 0.15;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * eo, y - r * 0.1, er, er * 1.15);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  if (mood === 'wow') {
    ctx.arc(x, y + r * 0.24, r * 0.22, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mood === 'flat') {
    ctx.moveTo(x - r * 0.22, y + r * 0.4);
    ctx.lineTo(x + r * 0.22, y + r * 0.4);
    ctx.stroke();
  } else {
    ctx.arc(x, y + r * 0.16, r * 0.26, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
  }
}

/** One pea plant, growing upward from (x, baseY). o: { grow, scale, face, t, ph, mood } */
export function drawPea(ctx, c, x, baseY, p, o = {}) {
  const s = o.scale ?? 1;
  const g = Math.max(0, Math.min(1, o.grow ?? 1));
  if (g <= 0.001) return;
  const t = o.t ?? 0;
  const ph = o.ph ?? 0;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  const hh = STEM[p.h] * g;
  const sway = Math.sin(t * 1.4 + ph) * 1.6 * g;
  // A short plant is drawn daintier as well as lower, so the two versions of
  // height never look like the same plant moved.
  const sm = 0.78 + 0.22 * (STEM[p.h] / STEM[2]);
  ctx.scale(sm, sm);
  const leaf = mix(c.mold, c.bgDeep, 0.02);
  const leafShade = mix(c.mold, c.bgDeep, 0.42);
  // stem
  ctx.lineCap = 'round';
  ctx.strokeStyle = leafShade;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway * 0.4, -hh * 0.55, sway, -hh);
  ctx.stroke();
  ctx.strokeStyle = lighten(leaf, 0.3);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-1.2, 0);
  ctx.quadraticCurveTo(-1.2 + sway * 0.4, -hh * 0.55, -1.2 + sway, -hh);
  ctx.stroke();
  // leaves in pairs
  for (let i = 0; i < 3; i++) {
    const u = 0.26 + i * 0.24;
    const ly = -hh * u;
    const lx = sway * u;
    const dir = i % 2 ? 1 : -1;
    ellipse(ctx, lx + dir * 9, ly + 2, 9, 3.6, dir * 0.5);
    ctx.fillStyle = leafShade;
    ctx.fill();
    ellipse(ctx, lx + dir * 9, ly, 9, 3.6, dir * 0.5);
    ctx.fillStyle = leaf;
    ctx.fill();
  }
  // the curl at the top
  if (g > 0.6) {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sway, -hh);
    ctx.quadraticCurveTo(sway + 7, -hh - 7, sway + 2, -hh - 10);
    ctx.stroke();
  }
  // flowers: along the stem (axial) or in a head at the top (terminal)
  if (g > 0.7) {
    const fl = p.fl ? mix(c.label, c.bgSurface, 0.22) : c.s4;
    if (s < 0.8) drawFlower(ctx, c, sway * 0.6 - 6, -hh * 0.72, 4.4, fl, t, ph);
    else if (p.pos === 0) {
      drawFlower(ctx, c, sway * 0.5 - 7, -hh * 0.5, 5, fl, t, ph);
      drawFlower(ctx, c, sway * 0.78 + 7, -hh * 0.78, 5, fl, t, ph + 1.3);
    } else {
      drawFlower(ctx, c, sway - 5, -hh - 3, 5.5, fl, t, ph);
      drawFlower(ctx, c, sway + 5, -hh - 1, 5.5, fl, t, ph + 2.1);
    }
  }
  // the pod, split open so the seeds show
  if (g > 0.5) {
    const podY = -hh * 0.58;
    const podX = sway * 0.6 + 8;
    drawPod(ctx, c, podX, podY, p, o);
  }
  ctx.restore();
}

function drawFlower(ctx, c, x, y, r, col, t, ph) {
  ctx.beginPath();
  ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  const open = 1 + 0.08 * Math.sin(t * 2.2 + ph);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ellipse(ctx, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.56 * open, r * 0.44 * open, a);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.warning, 0.15);
  ctx.fill();
}

function drawPod(ctx, c, px, py, p, o) {
  const col = p.podCol ? c.s2 : mix(c.mold, c.bgDeep, 0.28);
  const seeds = p.seedCol ? mix(c.mold, c.bgDeep, 0.1) : c.s2;
  const swell = o.swell ? 1 + 0.22 * Math.sin(Math.PI * o.swell) : 1;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(0.42);
  ctx.scale(swell * 1.15, swell * 1.15);
  ctx.lineCap = 'round';
  // the stalk back to the stem
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, -3);
  ctx.lineTo(-4, 0);
  ctx.stroke();
  const shell = (dx, r0) => {
    ctx.strokeStyle = darken(col, 0.42);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(dx, 0, r0, 0.5, Math.PI * 1.7);
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dx, 0, r0, 0.5, Math.PI * 1.7);
    ctx.stroke();
  };
  if (p.pod === 0) shell(0, 7.5);
  else { shell(-3.8, 4); shell(3.8, 4); }     // a thin, waisted pod
  if (o.face) drawFace(ctx, -2.5, -1, 4.5, darken(col, 0.6), o.mood);
  // the seeds in the opening
  if (o.showSeeds !== false) {
    for (let i = 0; i < 2; i++) {
      const sy = -2.8 + i * 5.4;
      const rr0 = 3.2;
      ctx.beginPath();
      ctx.arc(5.6, sy + 1, rr0 + 0.8, 0, Math.PI * 2);
      ctx.fillStyle = darken(seeds, 0.4);
      ctx.fill();
      if (p.seed) {
        blob(ctx, 5.6, sy, rr0, rr0 * 0.92, 6, 0.3, (o.ph ?? 0) + i * 1.7);
      } else {
        ctx.beginPath();
        ctx.arc(5.6, sy, rr0, 0, Math.PI * 2);
      }
      ctx.fillStyle = seeds;
      ctx.fill();
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(4.9, sy - 1, rr0 * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = lighten(seeds, 0.5);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * A close-up of one version of the trait, big enough to read: the whole plant
 * for height, a single seed for the seed traits, a single flower for flower
 * colour, and so on. Centre (x, y); r is roughly its half-height.
 */
export function drawTraitIcon(ctx, c, x, y, r, traitId, ver) {
  if (traitId === T_SEED_SHAPE || traitId === T_SEED_COLOUR) {
    // Only the seed-colour trait changes the colour; the seed-shape trait keeps
    // the same colour and changes only the outline.
    const col = traitId === T_SEED_COLOUR && ver ? mix(c.mold, c.bgDeep, 0.05) : c.s2;
    ctx.beginPath();
    ctx.arc(x + 1, y + 2, r + 1.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    if (traitId === T_SEED_SHAPE && ver) blob(ctx, x, y, r, r * 0.92, 7, 0.16, ver);
    else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - r * 0.34, y - r * 0.36, r * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    return;
  }
  if (traitId === T_FLOWER) {
    drawFlower(ctx, c, x, y, r, ver ? mix(c.label, c.bgSurface, 0.22) : c.s4, 0, 0);
    return;
  }
  if (traitId === T_POD_SHAPE || traitId === T_POD_COLOUR) {
    const col = traitId === T_POD_COLOUR ? (ver ? c.s2 : mix(c.mold, c.bgDeep, 0.25)) : mix(c.mold, c.bgDeep, 0.25);
    ctx.lineCap = 'round';
    const arc = (dx, rr0) => {
      ctx.strokeStyle = darken(col, 0.4);
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x + dx, y, rr0, 0.7, Math.PI * 1.7);
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + dx, y, rr0, 0.7, Math.PI * 1.7);
      ctx.stroke();
    };
    if (traitId === T_POD_SHAPE && ver) { arc(-r * 0.45, r * 0.5); arc(r * 0.45, r * 0.5); }
    else arc(0, r * 0.85);
    return;
  }
  // height, and flower position: the plant itself
  const p = pheno(traitId, ver);
  drawPea(ctx, c, x, y + r, p, { scale: r / 43, grow: 1, t: 0, ph: ver, showSeeds: false });
}

// -- the hand brush Mendel crossed with ---------------------------------------

export function drawBrush(ctx, c, x, y, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.lineCap = 'round';
  rr(ctx, 2, -3, 26, 6, 3);
  ctx.fillStyle = darken(c.wood, 0.35);
  ctx.fill();
  rr(ctx, 2, -3, 26, 6, 3);
  ctx.fillStyle = c.wood;
  ctx.fill();
  rr(ctx, -8, -4, 11, 8, 3);
  ctx.fillStyle = mix(c.labelMuted, c.bgSurface, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(-19, -7);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-19, 7);
  ctx.lineTo(-8, 4);
  ctx.closePath();
  ctx.fillStyle = darken(c.s2, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -3);
  ctx.lineTo(-18, -5.5);
  ctx.lineTo(-20, 0);
  ctx.lineTo(-18, 5.5);
  ctx.lineTo(-8, 3);
  ctx.closePath();
  ctx.fillStyle = c.s2;
  ctx.fill();
  ctx.restore();
}

/** A pollen dot on its arc from one flower to another. */
export function pollenPoint(from, to, u) {
  const mx = (from.x + to.x) / 2;
  const my = Math.min(from.y, to.y) - 26;
  const iu = 1 - u;
  return {
    x: iu * iu * from.x + 2 * iu * u * mx + u * u * to.x,
    y: iu * iu * from.y + 2 * iu * u * my + u * u * to.y,
  };
}

export function drawPollen(ctx, c, from, to, u) {
  const pt = pollenPoint(from, to, u);
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s2, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(pt.x, pt.y, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = c.s2;
  ctx.fill();
}

// -- the same plant, as inline SVG for the DOM scene -------------------------
//
// viewBox 0 0 40 84. Colours come from the scene's CSS, which uses var(--sim-*)
// tokens only; the modifiers below say which version is shown.

export function peaSvg(o = {}) {
  const h = o.h ?? 2;
  const stem = [26, 38, 54][h];
  const base = 76;
  const top = base - stem;
  const fl = o.fl ?? 0;
  const seed = o.seed ?? 0;
  const seedCol = o.seedCol ?? 0;
  const pod = o.pod ?? 0;
  const podCol = o.podCol ?? 0;
  const pos = o.pos ?? 0;
  const podStroke = p => `class="pg-pod${p ? ' pg-pod--thin' : ''} pg-pod--${podCol ? 'yellow' : 'green'}"`;
  const flowers = pos === 0
    ? `<g transform="translate(12 ${base - stem * 0.5})">${petalSvg(fl)}</g>
       <g transform="translate(28 ${base - stem * 0.78})">${petalSvg(fl)}</g>`
    : `<g transform="translate(15 ${top - 4})">${petalSvg(fl)}</g>
       <g transform="translate(25 ${top - 2})">${petalSvg(fl)}</g>`;
  const podArc = pod
    ? `<path ${podStroke()} d="M22 ${base - stem * 0.58} a5 5 0 1 0 0.01 0"/>
       <path ${podStroke()} d="M29 ${base - stem * 0.58} a5 5 0 1 0 0.01 0"/>`
    : `<path ${podStroke()} d="M25.5 ${base - stem * 0.58} a8 8 0 1 0 0.01 0"/>`;
  const seedDots = [-1, 1].map((s) => {
    const cy = base - stem * 0.58 + s * 3.2;
    const cls = `pg-seed pg-seed--${seedCol ? 'green' : 'yellow'}`;
    return seed
      ? `<path class="${cls}" d="${wavyCircle(30, cy, 3.1)}"/>`
      : `<circle class="${cls}" cx="30" cy="${cy}" r="3.1"/>`;
  }).join('');
  return `<svg class="pg-art pg-h${h}" viewBox="0 0 40 84" aria-hidden="true">
    <path class="pg-stem" d="M20 ${base} Q22 ${base - stem * 0.55} 20 ${top}"/>
    <path class="pg-curl" d="M20 ${top} q6 -6 1 -9"/>
    <ellipse class="pg-leaf" cx="12" cy="${base - stem * 0.26}" rx="8" ry="3.4" transform="rotate(-28 12 ${base - stem * 0.26})"/>
    <ellipse class="pg-leaf" cx="28" cy="${base - stem * 0.5}" rx="8" ry="3.4" transform="rotate(28 28 ${base - stem * 0.5})"/>
    <ellipse class="pg-leaf" cx="13" cy="${base - stem * 0.74}" rx="7" ry="3.2" transform="rotate(-28 13 ${base - stem * 0.74})"/>
    ${flowers}
    ${podArc}
    ${seedDots}
  </svg>`;
}

function petalSvg(fl) {
  const cls = fl ? 'pg-flower pg-flower--white' : 'pg-flower';
  const petals = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    return `<ellipse class="${cls}" cx="${(Math.cos(a) * 4).toFixed(2)}" cy="${(Math.sin(a) * 4).toFixed(2)}" rx="3.1" ry="2.4" transform="rotate(${(a * 57.3).toFixed(0)} ${(Math.cos(a) * 4).toFixed(2)} ${(Math.sin(a) * 4).toFixed(2)})"/>`;
  }).join('');
  return `<g><circle class="${cls}" r="5.4" opacity="0.35"/>${petals}<circle class="pg-eye" r="1.5"/></g>`;
}

/** A pea seed as inline SVG, for the trait legend. */
export function seedSvg(o = {}) {
  const col = o.green ? 'green' : 'yellow';
  return `<svg class="pg-art pg-seed-art" viewBox="0 0 24 24" aria-hidden="true">
    ${o.wrinkled
    ? `<path class="pg-seed pg-seed--${col}" d="${wavyCircle(12, 13, 8.5)}"/>`
    : `<circle class="pg-seed pg-seed--${col}" cx="12" cy="13" r="8.5"/>`}
    <circle class="pg-shine" cx="9" cy="10" r="2.4"/>
  </svg>`;
}

/** One pea flower, for the trait legend. */
export function flowerSvg(o = {}) {
  const cls = o.white ? 'pg-flower pg-flower--white' : 'pg-flower';
  const petals = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const px = (16 + Math.cos(a) * 8).toFixed(2);
    const py = (16 + Math.sin(a) * 8).toFixed(2);
    return `<ellipse class="${cls}" cx="${px}" cy="${py}" rx="5.4" ry="4.2" transform="rotate(${(a * 57.3).toFixed(0)} ${px} ${py})"/>`;
  }).join('');
  return `<svg class="pg-art pg-flower-art" viewBox="0 0 32 32" aria-hidden="true">
    <circle class="${cls}" cx="16" cy="16" r="15" opacity="0.28"/>${petals}
    <circle class="pg-eye" cx="16" cy="16" r="4"/>
  </svg>`;
}

/** One pea pod, for the trait legend. */
export function podSvg(o = {}) {
  const cls = `pg-pod${o.thin ? ' pg-pod--thin' : ''} pg-pod--${o.yellow ? 'yellow' : 'green'}`;
  const arc = (cx) => `<path class="${cls}" d="M${cx} 6 a10 10 0 1 0 0.1 0"/>`;
  const seeds = [-1, 1].map((s) => `<circle class="pg-seed pg-seed--${o.yellow ? 'green' : 'yellow'}" cx="${(o.thin ? 21 : 24) + s * 4}" cy="${o.thin ? 16 : 12 + s * 5}" r="3.2"/>`).join('');
  return `<svg class="pg-art pg-pod-art" viewBox="0 0 40 32" aria-hidden="true">
    ${o.thin ? arc(14) + arc(26) : arc(20)}${seeds}
  </svg>`;
}

/** A 16-point bumpy ring, for a wrinkled seed. */
function wavyCircle(cx, cy, r, n = 8, k = 0.17) {
  let d = '';
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const rr = r * (1 + (i % 2 ? -k : k));
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)} `;
  }
  return `${d}Z`;
}
