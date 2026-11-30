/**
 * FlameKit - the salt-in-the-flame family (L01-03-01): Ajji's diya with a
 * colour-parameterised flame, saucers of hidden white powder, the labelled
 * shelf jars, the six unknown powders and the five elements they match, and
 * the sprinkle bench (grains arc into the flame, the flame takes the colour,
 * then comes to rest). Not a scene: no class export.
 *
 * Colours come from StoryKit tokens only: the five flame colours are theme
 * keys (sodium yellow, potassium lilac, calcium brick red, copper blue-green,
 * boron apple green) - the slide's own list.
 */
import { mix, darken, lighten, alpha, rr, ellipse, blob, mulberry32 } from '../shared/StoryKit.js';

export const ELEMENT_ORDER = ['sodium', 'potassium', 'calcium', 'copper', 'boron'];
export const MIXED_LIST = ['sodium', 'copper'];

/** The five elements and the short colour word the record card shows. */
export const ELEMENTS = {
  sodium: { name: 'sodium', word: 'yellow' },
  potassium: { name: 'potassium', word: 'lilac' },
  calcium: { name: 'calcium', word: 'brick red' },
  copper: { name: 'copper', word: 'blue-green' },
  boron: { name: 'boron', word: 'apple green' },
};

/** The six saucers Ajji filled, labels hidden. Two of them are sodium. */
export const UNKNOWNS = [
  { id: 'a', name: 'kitchen salt', el: 'sodium' },
  { id: 'b', name: 'potassium salt', el: 'potassium' },
  { id: 'c', name: 'eno', el: 'sodium' },
  { id: 'd', name: 'chuna', el: 'calcium' },
  { id: 'e', name: 'copper sulphate', el: 'copper' },
  { id: 'f', name: 'boric powder', el: 'boron' },
];

export function elCol(c, el) {
  if (el === 'calcium') return mix(c.flame, c.s6, 0.55);
  const e = ELEMENTS[el];
  return e ? { sodium: c.warning, potassium: c.s5, copper: c.s7, boron: c.s3 }[el] : c.flame;
}

export function colourWord(el) { return ELEMENTS[el]?.word ?? '?'; }

/** Powder colour: white, except copper sulphate (the blue one) and the mix. */
export function powderCol(c, id) {
  if (id === 'e' || id === 'copper') return mix(c.glass, c.s7, 0.5);
  if (id === 'mixed') return mix(c.glass, c.s7, 0.3);
  return lighten(c.glass, 0.5);
}

/** Kabir's world: colour is a pure function of heat, for every element. */
export function kabirCol(c, u) {
  const k = Math.max(0, Math.min(1, u));
  return k < 0.5 ? mix(c.warning, c.s3, k * 2) : mix(c.s3, c.s7, (k - 0.5) * 2);
}

export const FALL_S = 0.75;
export const SHOW_S = 2.4;

// -- Drawing -----------------------------------------------------------------

/** The diya's flame with any colour: faint halo (it is light), outer tear, hot core. */
export function drawFlameCol(ctx, c, x, y, s, t, col, o = {}) {
  const f = 1 + 0.08 * Math.sin(t * 23 + (o.ph ?? 0)) + 0.05 * Math.sin(t * 37 + 2 * (o.ph ?? 0));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s * f);
  ctx.beginPath();
  ctx.arc(0, -8, 16, 0, Math.PI * 2);
  ctx.fillStyle = alpha(col, 0.16);
  ctx.fill();
  const tear = (w, h) => {
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.quadraticCurveTo(w, -h * 0.35, w * 0.8, -h * 0.1);
    ctx.arc(0, -h * 0.1, w * 0.8, 0, Math.PI);
    ctx.quadraticCurveTo(-w, -h * 0.35, 0, -h);
    ctx.closePath();
  };
  tear(9, 26);
  ctx.fillStyle = col;
  ctx.fill();
  tear(5, 15);
  ctx.fillStyle = o.core ?? lighten(col, 0.55);
  ctx.fill();
  ctx.restore();
}

/** The clay diya: foot, bowl, dark opening, oil, wick. (x, y) = rim centre. */
export function drawDiya(ctx, c, x, y, t, o = {}) {
  const s = o.scale ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const clay = mix(c.flame, c.waste, 0.35);
  ellipse(ctx, 0, 17, 54, 13);
  ctx.fillStyle = darken(clay, 0.3);
  ctx.fill();
  ellipse(ctx, 0, 12, 52, 17);
  ctx.fillStyle = clay;
  ctx.fill();
  ellipse(ctx, 0, -1, 45, 13);
  ctx.fillStyle = clay;
  ctx.fill();
  ellipse(ctx, 0, -1, 37, 9);
  ctx.fillStyle = darken(clay, 0.5);
  ctx.fill();
  ellipse(ctx, 0, 0, 31, 7);
  ctx.fillStyle = mix(c.warning, c.flame, 0.45);
  ctx.fill();
  ellipse(ctx, -16, 7, 11, 4, -0.25);
  ctx.fillStyle = lighten(clay, 0.35);
  ctx.fill();
  rr(ctx, -2, -11, 4, 10, 2);
  ctx.fillStyle = darken(c.waste, 0.25);
  ctx.fill();
  ctx.restore();
}

/** A saucer of white powder. (x, y) = the surface it stands on. */
export function drawSaucer(ctx, c, x, y, powder, o = {}) {
  const s = o.scale ?? 1;
  const dish = mix(c.s1, c.bgSurface, 0.45);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ellipse(ctx, 0, -10, 26, 9);
  ctx.fillStyle = darken(dish, 0.3);
  ctx.fill();
  ellipse(ctx, 0, -13, 26, 9);
  ctx.fillStyle = dish;
  ctx.fill();
  ellipse(ctx, 0, -12, 20, 6);
  ctx.fillStyle = darken(dish, 0.15);
  ctx.fill();
  blob(ctx, 0, -16, o.big ? 17 : 11, o.big ? 7 : 5, 7, 0.14, o.ph ?? 0);
  ctx.fillStyle = powder ?? lighten(c.glass, 0.5);
  ctx.fill();
  ctx.restore();
}

/** A small labelled shelf jar with powder inside. (x, y) = base on the shelf. */
export function drawShelfJar(ctx, c, x, y, o = {}) {
  const glass = mix(c.bgSurface, c.glass, 0.35);
  const pw = o.powder ?? lighten(c.glass, 0.5);
  rr(ctx, x - 18, y - 44 + 4, 36, 44, 8);
  ctx.fillStyle = darken(glass, 0.3);
  ctx.fill();
  rr(ctx, x - 18, y - 44, 36, 44, 8);
  ctx.fillStyle = glass;
  ctx.fill();
  rr(ctx, x - 14, y - 22, 28, 20, 5);
  ctx.fillStyle = pw;
  ctx.fill();
  if (o.mixed) {
    rr(ctx, x - 14, y - 12, 14, 10, 4);
    ctx.fillStyle = mix(c.glass, c.s7, 0.5);
    ctx.fill();
  }
  rr(ctx, x - 20, y - 52, 40, 11, 5);
  ctx.fillStyle = o.lid ?? darken(c.wood, 0.2);
  ctx.fill();
  ellipse(ctx, x - 9, y - 38, 6, 3, -0.3);
  ctx.fillStyle = lighten(glass, 0.5);
  ctx.fill();
}

/** A paper packet of powder, folded top. (x, y) = the surface it stands on. */
export function drawPacket(ctx, c, x, y, o = {}) {
  const paper = o.col ?? mix(c.wood, c.flame, 0.35);
  const w = 62, h = o.big ? 88 : 66;
  rr(ctx, x - w / 2, y - h + 4, w, h, 8);
  ctx.fillStyle = darken(paper, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 8);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.save();
  ctx.translate(x, y - h);
  ctx.rotate(-0.05);
  rr(ctx, -w / 2 - 3, -13, w + 6, 16, 6);
  ctx.fillStyle = darken(paper, 0.18);
  ctx.fill();
  ctx.restore();
  ellipse(ctx, x - 12, y - h / 2 + 8, 9, 4, -0.3);
  ctx.fillStyle = lighten(paper, 0.35);
  ctx.fill();
}

/** A flame character with a face, for the "each element, one colour" beat. */
export function drawFlameChar(ctx, c, x, y, s, t, col, o = {}) {
  const bob = Math.sin(t * 2.6 + (o.ph ?? 0) * 2) * 2;
  const wob = 0.1 + 0.04 * Math.sin(t * 3 + (o.ph ?? 0));
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  blob(ctx, 0, 6, 17, 24, 7, wob, (o.ph ?? 0) + t);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, 0, 0, 17, 24, 7, wob, (o.ph ?? 0) + t * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -6, -10, 5, 3, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  for (const sx of [-1, 1]) {
    ellipse(ctx, sx * 5.5, -2, 2.2, 3.2);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 5, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** Little embers drifting up from a flame. Pure decoration, drawn from t only. */
export function drawEmbers(ctx, c, x, y, s, t, n = 4) {
  for (let i = 0; i < n; i++) {
    const u = (t * 0.3 + i / n) % 1;
    const ex = x + Math.sin((u + i * 1.7) * 8) * (8 + i * 5) * s;
    const ey = y - u * 120 * s;
    const a = Math.sin(u * Math.PI) * 0.55;
    if (a <= 0.02) continue;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.beginPath();
    ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? c.warning : c.flame;
    ctx.fill();
    ctx.restore();
  }
}

// -- The sprinkle bench ------------------------------------------------------------

/**
 * The model the flame scenes share: pick a powder, sprinkle it (grains arc
 * from the source into the flame), the flame takes its colour for SHOW_S,
 * then rests. step() returns 'colour' when the flame catches and 'rest' when
 * the show is over. One or two colours (the mixed jar shows both at once).
 */
export class Bench {
  constructor() { this.reset(); }
  reset() {
    this.sample = null;
    this.picked = false;
    this.phase = 'idle';
    this.pt = 0;
    this.busy = false;
    this.showS = SHOW_S;
    this.grains = [];
    this.sx = 0; this.sy = 0; this.fx = 0; this.fy = 0;
    this.grainCol = null;
  }
  pick(id) {
    if (this.busy) return;
    this.sample = id;
    this.picked = true;
  }
  sprinkle(sx, sy, fx, fy, grainCol, showS) {
    if (this.busy || !this.sample) return;
    this.phase = 'fall';
    this.pt = 0;
    this.busy = true;
    this.showS = showS ?? SHOW_S;
    this.sx = sx; this.sy = sy; this.fx = fx; this.fy = fy;
    this.grainCol = grainCol ?? null;
    const rnd = mulberry32(41 + (this.sample.charCodeAt(0) || 70) * 17);
    this.grains = [];
    for (let i = 0; i < 14; i++) {
      this.grains.push({ o: rnd() * 0.2, jx: (rnd() - 0.5) * 34, jy: (rnd() - 0.5) * 16, r: 2 + rnd() * 1.8 });
    }
  }
  /** The element(s) the current sample stands for. */
  targets() {
    if (this.sample === 'mixed') return MIXED_LIST.slice();
    if (ELEMENTS[this.sample]) return [this.sample];
    const u = UNKNOWNS.find((u) => u.id === this.sample);
    return u ? [u.el] : [];
  }
  /** Current flame colours, already mixed from ordinary orange by the catch-in amount. */
  flameCols(c) {
    const els = this.targets();
    if (!els.length || this.phase !== 'show') return [];
    const m = Math.min(1, this.pt / 0.3);
    return els.map((el) => mix(c.flame, elCol(c, el), m));
  }
  step(d) {
    if (!this.busy) return null;
    this.pt += 0 + d;
    if (this.phase === 'fall' && this.pt >= FALL_S) {
      this.phase = 'show'; this.pt = 0;
      return 'colour';
    }
    if (this.phase === 'show' && this.pt >= this.showS) {
      this.phase = 'idle'; this.busy = false;
      return 'rest';
    }
    return null;
  }
  draw(ctx, c) {
    if (this.phase !== 'fall') return;
    for (const g of this.grains) {
      const u = Math.max(0, Math.min(1, (this.pt - g.o) / 0.55));
      if (u <= 0 || u >= 1) continue;
      const x = this.sx + (this.fx - this.sx) * u + g.jx * Math.sin(u * Math.PI);
      const y = this.sy + (this.fy - this.sy) * u - Math.sin(u * Math.PI) * 34 + g.jy * u;
      ctx.beginPath();
      ctx.arc(x, y, g.r, 0, Math.PI * 2);
      ctx.fillStyle = this.grainCol ?? powderCol(c, this.sample);
      ctx.fill();
    }
  }
}