/**
 * WillowKit - van Helmont's willow for the lesson "Where does a tree's mass come
 * from?" (L05-09-01). The wooden tub of dried soil, the willow that grows in it,
 * the platform scale that reads in kilograms, the air's carbon dioxide as a
 * drift of dots, the sealed glass box, and the Hill the sugar is pushed up. One
 * folder kit for all three WillowScene presets. Not a scene itself: no class
 * export, and the colours are StoryKit's closed palette and nothing else.
 *
 * The numbers are van Helmont's own, as the lesson's second slide gives them: a
 * 2 kg willow shoot, 90 kg of dried soil, five years of rainwater, and a tree
 * that gained 74 kg while the soil lost 57 g. Everything else here is derived
 * from those five, in VH below, and each derived number carries its derivation
 * beside it so the books can be checked.
 */
import {
  alpha, mix, lighten, darken, font, rr, ellipse, pill, mulberry32, drawSunbeam,
} from '../shared/StoryKit.js';
import { drawStepHill } from '../shared/HillKit.js';

// -- the numbers -------------------------------------------------------------------
export const VH = {
  shootKg: 2.0,               // s02: a willow shoot weighing 2 kilograms
  soilKg: 90.0,               // s02: a tub holding 90 kilograms of dried soil
  soilLossKg: 0.057,          // s04: the soil lost 57 grams
  gainKg: 74.0,               // s04: the tree gained 74 kilograms
  waterKg: 361.6,             // the rainwater van Helmont gave it, over five years
  runS: 8.0,                  // five years, in eight seconds
  waterS: 1.8,                // the watering runs first, before the growth
};
VH.soilEndKg = VH.soilKg - VH.soilLossKg;          // 89.943
VH.treeEndKg = VH.shootKg + VH.gainKg;             // 76.0
/**
 * The tree's gain, split the way the lesson's fourth slide splits it. A fresh
 * tree is about half dry matter; dry wood is about half carbon; and a gram of
 * carbon rides into a leaf on 44/12 = 3.667 g of carbon dioxide.
 */
VH.dryKg = VH.gainKg / 2;                          // 37.0
VH.carbonKg = VH.dryKg / 2;                        // 18.5
VH.co2Kg = VH.carbonKg * 44 / 12;                  // 67.8  from the air
VH.co2PerKg = VH.co2Kg / VH.gainKg;                // 0.917 kg of CO2 per kg of tree
/**
 * The ledger that closes: what came in, what went back out, what stayed. Every
 * one of these is read off the balanced equation
 *   6CO2 + 6H2O -> C6H12O6 + 6O2
 * 264 g of carbon dioxide carries 192 g of oxygen, and the equation says that
 * buys 108 g of water split into the sugar, 180 g of sugar, and 192 g of
 * oxygen back to the air. Of the carbon dioxide's own 192 g of oxygen, 96 g
 * leaves as that gas and 96 g stays in the sugar, which is the first row
 * below. Nothing here is fitted: the four rows the scene shows add up to the
 * 74 kg van Helmont weighed, on their own.
 */
VH.oKeepKg = VH.co2Kg * 96 / 264;                  // 24.7  oxygen from that CO2 that stayed
VH.oOutKg = VH.co2Kg * 192 / 264;                  // 49.3  back to the air as O2
VH.sugarKg = VH.co2Kg * 180 / 264;                 // 46.3  dry matter made
VH.waterSplitKg = VH.co2Kg * 108 / 264;            // 27.7  water split into the sugar
VH.tissueWaterKg = VH.gainKg - VH.sugarKg;         // 27.8  water held in the new growth
// 67.8 from the air and 55.5 from the watering can, less 49.3 of oxygen back out
VH.waterInKg = VH.waterSplitKg + VH.tissueWaterKg; // 55.5 from the watering can
VH.transpiredKg = VH.waterKg - VH.waterInKg;       // 306.1  left through the leaves
// the opening ledger, for the five years
VH.airInKg = VH.co2Kg; VH.waterInSumKg = VH.waterInKg; VH.airOutKg = VH.oOutKg;

/**
 * The sealed case. The tree is shut in with the air it started with, and the air
 * is the only carbon dioxide there is. 400 parts per million is a share by
 * volume, so the honest count is: five cubic metres is 5000 litres, 400 of
 * every million of those litres is carbon dioxide, that is 2 litres of it, and a
 * litre of carbon dioxide weighs about 1.98 g. So 4.0 g, which is 4.4 g of tree.
 * That is where "a few grams, and then it stops" comes from, and why the case
 * has to be a room and not a jam jar.
 */
export const BOX = {
  m3: 5,
  airKg: 6.0,                 // 5 m3 of air at about 1.2 kg a cubic metre
  co2G: 4.0,                  // 2 litres of CO2 at 400 parts per million by volume
  growG: 4.4,                 // all of it used: 4.0 g / 0.917 g of CO2 per gram
};

/** Kabir's dark jar, on the shelf: five litres, and all the carbon dioxide in it. */
export const DARK_JAR = { litres: 5, airG: 6.0, co2G: 0.0040 };

/** The Hill, in the course's own numbers: making sugar costs what burning gives. */
export const HILL = { upKj: 2870, downKj: 2870 };

/** Seconds of sim per day, for the sealed box and the dark shoot. */
export const DAY_S = 0.5;          // seconds of sim per day in the dark jar
export const DARK_DAYS = 18;       // the dark shoot is dead on the 18th day: inside three weeks
export const LIT_GAIN_KG = 0.020;  // the same shoot, lid off and lit, over the same days
/**
 * Burning sugar is photosynthesis run backwards, so 180 g of sugar gives back
 * 264 g of carbon dioxide. The store is sized on that rather than on a round
 * number: this much sugar is what doubles the carbon dioxide in the dark jar,
 * so the store running out and the jar doubling are one event, not two that
 * happen to line up.
 */
export const CO2_PER_SUGAR = 264 / 180;              // 1.467 g of CO2 per g of sugar
export const STORE_G = DARK_JAR.co2G / CO2_PER_SUGAR; // sugar in a shoot's own store, in grams
/** Grams of carbon dioxide in the open air this lit shoot takes in the same time. */
export const LIT_CO2_G = LIT_GAIN_KG * (VH.co2Kg / VH.gainKg) * 1000;   // 18.3 g

// -- formatting ---------------------------------------------------------------------
export function kg(v) { return `${v.toFixed(1)} kg`; }
export function kg2(v) { return `${v.toFixed(2)} kg`; }
export function kg3(v) { return `${v.toFixed(3)} kg`; }
export function g3(v) { return `${v.toFixed(3)} g`; }

// -- the air's carbon dioxide --------------------------------------------------------
/**
 * A drift of gas dots. They idle, they can be fenced inside a box, pulled into
 * a sink (the leaves, when the tree is making sugar) and a fresh lot can be let
 * out of a source (the oxygen the tree gives back). Dots are only stepped while
 * the model that owns them is running, so nothing drifts once the scene rests.
 */
export class GasDots {
  constructor(seed, n, box) {
    this.seed = seed;
    this.n = n;
    this.box = box;
    this.reset();
  }

  reset() {
    const rnd = mulberry32(this.seed);
    const b = this.box;
    this.dots = Array.from({ length: this.n }, () => ({
      x: b.x0 + 8 + rnd() * (b.x1 - b.x0 - 16),
      y: b.y0 + 8 + rnd() * (b.y1 - b.y0 - 16),
      vx: (rnd() - 0.5) * 14, vy: (rnd() - 0.5) * 14, ph: rnd() * 6,
    }));
  }

  /** o: { fence, sink: {x,y,r,reach,pull}, emit: {x,y,n} } */
  step(d, t, o = {}) {
    const b = o.fence || this.box;
    for (const dot of this.dots) {
      dot.vx += Math.sin(t * 1.1 + dot.ph) * 5 * d;
      dot.vy += Math.cos(t * 0.9 + dot.ph * 1.7) * 5 * d;
      if (o.sink) {
        const dx = o.sink.x - dot.x, dy = o.sink.y - dot.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < o.sink.reach) {
          dot.vx += (dx / dist) * o.sink.pull * d;
          dot.vy += (dy / dist) * o.sink.pull * d;
          if (dist < o.sink.r) dot.gone = true;
        }
      }
      if (o.lift) dot.vy -= o.lift * d;
      dot.vx = Math.max(-70, Math.min(70, dot.vx));
      dot.vy = Math.max(-80, Math.min(60, dot.vy));
      dot.x += dot.vx * d;
      dot.y += dot.vy * d;
      if (b) {
        if (dot.x < b.x0 + 5) { dot.x = b.x0 + 5; dot.vx = Math.abs(dot.vx); }
        if (dot.x > b.x1 - 5) { dot.x = b.x1 - 5; dot.vx = -Math.abs(dot.vx); }
        if (dot.y < b.y0 + 5) { dot.y = b.y0 + 5; dot.vy = Math.abs(dot.vy); }
        if (dot.y > b.y1 - 5) { dot.y = b.y1 - 5; dot.vy = -Math.abs(dot.vy); }
      }
      // a gas that is leaving: anything above killY is gone for good
      if (o.killY != null && dot.y < o.killY) dot.gone = true;
      if (!b && dot.y < 12) dot.gone = true;
    }
    this.dots = this.dots.filter((dot) => !dot.gone);
    if (o.emit) {
      for (let i = 0; i < (o.emit.n || 1); i++) {
        this.dots.push({
          x: o.emit.x + (this.dots.length % 7 - 3) * 4,
          y: o.emit.y,
          vx: (i % 3 - 1) * 8, vy: -26 - (i % 5) * 5, ph: (i * 1.3) % 6,
        });
      }
    }
  }

  /** Put one dot back at a point: a model can then hold the field at an exact count. */
  add(x, y, seed = 0) {
    this.dots.push({ x, y, vx: (seed % 3 - 1) * 9, vy: -8 - (seed % 5) * 4, ph: (seed * 1.3) % 6 });
  }

  draw(ctx, col, r = 2.6) {
    for (const dot of this.dots) {
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, r, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }
}

// -- the platform scale -------------------------------------------------------------
/**
 * The big kitchen scale the tub stands on, reading in kilograms (drawBalance
 * reads in grams, and a tub of soil wants kilos). Platform top at y, centred on
 * x. o: { s, flash, pop }. Returns the LCD box.
 */
export function drawKgScale(ctx, c, x, y, text, o = {}) {
  const s = o.s ?? 1;
  const steel = mix(c.labelMuted, c.bgSurface, 0.15);
  rr(ctx, x - 118 * s, y + 16 * s + 5, 236 * s, 66 * s, 11);
  ctx.fillStyle = darken(steel, 0.4);
  ctx.fill();
  rr(ctx, x - 118 * s, y + 16 * s, 236 * s, 66 * s, 11);
  ctx.fillStyle = steel;
  ctx.fill();
  rr(ctx, x - 108 * s, y + 20 * s + 4, 216 * s, 5, 3);
  ctx.fillStyle = lighten(steel, 0.35);
  ctx.fill();
  rr(ctx, x - 112 * s, y, 224 * s, 16 * s, 8);
  ctx.fillStyle = darken(steel, 0.15);
  ctx.fill();
  rr(ctx, x - 112 * s, y, 224 * s, 6 * s, 3);
  ctx.fillStyle = lighten(steel, 0.3);
  ctx.fill();
  const dw = 148 * s, dh = 42 * s, dx = x - dw / 2, dy = y + 28 * s;
  rr(ctx, dx, dy, dw, dh, 8);
  ctx.fillStyle = mix(c.bgDeep, c.good, 0.14);
  ctx.fill();
  const pop = o.pop ?? 0;
  ctx.fillStyle = o.flash || c.good;
  ctx.font = font(c, 700, Math.round(27 * s * (1 + pop * 0.15)), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, dx + dw / 2, dy + dh / 2 + 1);
  ctx.beginPath();
  ctx.arc(x + 92 * s, y + 48 * s, 8 * s, 0, Math.PI * 2);
  ctx.fillStyle = darken(steel, 0.25);
  ctx.fill();
  return { x: dx, y: dy, w: dw, h: dh };
}

// -- the tub of dried soil -------------------------------------------------------------
/** A wooden tub, staves and two hoops, brim full of soil. Rim at yTop, centre x. */
export function drawTub(ctx, c, x, yTop, w, h) {
  const wood = darken(mix(c.wood, c.waste, 0.5), 0.22);
  const wt = w / 2, wb = wt * 0.84, yBot = yTop + h;
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(x - wt, yTop);
    ctx.lineTo(x + wt, yTop);
    ctx.lineTo(x + wb, yBot);
    ctx.lineTo(x - wb, yBot);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(0, 5);
  body();
  ctx.fillStyle = darken(wood, 0.4);
  ctx.fill();
  ctx.restore();
  body();
  ctx.fillStyle = wood;
  ctx.fill();
  // staves
  ctx.save();
  body();
  ctx.clip();
  ctx.strokeStyle = darken(wood, 0.22);
  ctx.lineWidth = 2.5;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (i * wt) / 3.4, yTop);
    ctx.lineTo(x + (i * wb) / 3.4, yBot);
    ctx.stroke();
  }
  // two hoops
  ctx.strokeStyle = darken(c.waste, 0.3);
  ctx.lineWidth = 7;
  for (const u of [0.2, 0.62]) {
    const y = yTop + h * u;
    const hw = wt - (wt - wb) * u;
    ctx.beginPath();
    ctx.moveTo(x - hw, y);
    ctx.lineTo(x + hw, y);
    ctx.stroke();
  }
  ctx.strokeStyle = darken(c.waste, 0.05);
  ctx.lineWidth = 2.5;
  for (const u of [0.2, 0.62]) {
    const y = yTop + h * u - 2;
    const hw = wt - (wt - wb) * u;
    ctx.beginPath();
    ctx.moveTo(x - hw, y);
    ctx.lineTo(x + hw, y);
    ctx.stroke();
  }
  ctx.restore();
  // the soil heaped in the rim
  ellipse(ctx, x, yTop + 3, wt - 4, 13);
  ctx.fillStyle = darken(wood, 0.66);
  ctx.fill();
  ellipse(ctx, x, yTop - 1, wt - 6, 11);
  ctx.fillStyle = darken(wood, 0.58);
  ctx.fill();
  const crumb = mulberry32(31);
  for (let i = 0; i < 9; i++) {
    const a = crumb() * Math.PI * 2, rr2 = 0.75 * crumb();
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * rr2 * (wt - 14), yTop - 1 + Math.sin(a) * rr2 * 8, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = darken(wood, 0.42);
    ctx.fill();
  }
  return { top: yTop, bottom: yBot, w };
}

// -- the willow ------------------------------------------------------------------------
const LEAF = (c) => mix(c.s3, c.bgDeep, 0.12);
const BARK = (c) => mix(c.waste, c.bgDeep, 0.18);

/**
 * The willow. o: {
 *   g 0..1 growth, t seconds, lean -1..1 sideways, wind 0..1,
 *   pale 0..1 (the leaves give up their green), dead bool, bare 0..1,
 *   face bool (two eyes and a mouth on the trunk)
 * }
 * A tapered trunk, five drooping branches, willow leaves along them. Returns the
 * top of the trunk and the point the carbon dioxide sinks into.
 */
export function drawWillow(ctx, c, x, baseY, s, o = {}) {
  const g = Math.max(0.04, Math.min(1, o.g ?? 1));
  const t = o.t ?? 0;
  const wind = (o.wind ?? 0.6) * Math.sin(t * 0.9) * 2.4 * s * g;
  const lean = (o.lean ?? 0) * 10 * s * g;
  const dead = !!o.dead;
  const bare = o.dead ? 1 : (o.bare ?? 0);
  const leafCol = dead ? mix(c.waste, c.bgDeep, 0.34) : mix(LEAF(c), c.s2, (o.pale ?? 0) * 0.85);
  const barkCol = dead ? darken(c.waste, 0.42) : BARK(c);
  const h = 132 * s * g;
  const topX = x + lean + wind * 1.6, topY = baseY - h;
  // the trunk, a filled taper with a cushion under it
  const trunk = (grow) => {
    const w0 = 9.5 * s * g * grow, w1 = 3.4 * s * grow;
    const tx = topX * grow, ty = baseY - h * grow;
    ctx.beginPath();
    ctx.moveTo(x - w0, baseY);
    ctx.quadraticCurveTo(x - w0 * 0.5 + (tx - x) * 0.45, (baseY + ty) / 2, tx - w1, ty);
    ctx.lineTo(tx + w1, ty);
    ctx.quadraticCurveTo(x + w0 * 0.5 + (tx - x) * 0.45, (baseY + ty) / 2, x + w0, baseY);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(0, 4);
  trunk(1);
  ctx.fillStyle = darken(barkCol, 0.35);
  ctx.fill();
  ctx.restore();
  trunk(1);
  ctx.fillStyle = barkCol;
  ctx.fill();
  ctx.save();
  trunk(1);
  ctx.clip();
  ctx.strokeStyle = lighten(barkCol, 0.14);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 5 * s, baseY);
  ctx.quadraticCurveTo(x - 3.4 * s + (topX - x) * 0.5, (baseY + topY) / 2, topX - 1.6 * s, topY);
  ctx.stroke();
  ctx.restore();
  // five branches, arching out and hanging down
  const NB = 6;
  const tips = [];
  for (let i = 0; i < NB; i++) {
    const u = 0.36 + 0.128 * i;                      // where it leaves the trunk
    const bx = x + (topX - x) * u, by = baseY - h * u;
    const side = i % 2 ? 1 : -1;
    const len = (64 - 4 * i) * s * g;
    const tipX = bx + side * len, tipY = by - 24 * s * g + 40 * s * g * (i / NB) + 6 * s;
    ctx.beginPath();
    ctx.moveTo(bx + 1.5, by + 1.5);
    ctx.quadraticCurveTo(bx + side * len * 0.55 + 1.5, by - 30 * s * g + 1.5, tipX + 1.5, tipY + 1.5);
    ctx.strokeStyle = darken(barkCol, 0.34);
    ctx.lineWidth = 4 * s * g;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + side * len * 0.55, by - 30 * s * g, tipX, tipY);
    ctx.strokeStyle = barkCol;
    ctx.lineWidth = 2.5 * s * g;
    ctx.stroke();
    tips.push({ x0: bx, y0: by, cx: bx + side * len * 0.55, cy: by - 30 * s * g, x1: tipX, y1: tipY });
  }
  // leaves strung along each branch
  if (bare < 0.9) {
    for (const br of tips) {
      const n = Math.round(13 * g * (1 - bare));
      const rnd = mulberry32(400 + Math.round(br.x0 * 7 + br.y0 * 13));
      for (let i = 0; i < n; i++) {
        const u = 0.1 + 0.88 * ((i + 0.35 * rnd()) / Math.max(1, n - 1));
        const mu = 1 - u;
        const px = mu * mu * br.x0 + 2 * mu * u * br.cx + u * u * br.x1;
        const py = mu * mu * br.y0 + 2 * mu * u * br.cy + u * u * br.y1;
        const tan = Math.atan2(br.y1 - br.cy, br.x1 - br.cx);
        // a willow leaf hangs off its twig, so it sits to one side and points down
        const side = i % 2 ? 1 : -1;
        const off = 4.5 * s * g * side;
        const lx = px - Math.sin(tan) * off;
        const ly = py + Math.cos(tan) * off + 2.5 * s * g;
        const sway = Math.sin(t * 1.7 + i * 1.3 + br.x0) * 0.13;
        const tilt = Math.PI / 2 + side * (0.42 + 0.1 * Math.sin(i * 2.1)) + sway;
        const lw = (10.5 + 1.6 * Math.sin(i * 1.7 + br.x0)) * s * g;
        const lh = 2.3 * s * g;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(tilt);
        ctx.beginPath();
        ctx.ellipse(0, 1.5 * s, lw, lh, 0, 0, Math.PI * 2);
        ctx.fillStyle = darken(leafCol, 0.3);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
        ctx.fillStyle = leafCol;
        ctx.fill();
        ctx.restore();
      }
    }
  }
  if (o.face) drawWillowFace(ctx, c, x, baseY - 26 * s, s, dead, o.pale ?? 0);
  return { topX, topY, sink: { x: topX, y: topY + 16 * s, r: 16 * s, reach: 150 * s, pull: 210 } };
}

/** A face low on the trunk: two eyes and a mouth, x-eyes and a wavy mouth when dead. */
export function drawWillowFace(ctx, c, x, y, s, dead, pale = 0) {
  const ink = darken(BARK(c), 0.62);
  const ex = 5.4 * s, er = 2.5 * s;
  for (const side of [-1, 1]) {
    if (dead) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + side * ex - er, y - er);
      ctx.lineTo(x + side * ex + er, y + er);
      ctx.moveTo(x + side * ex + er, y - er);
      ctx.lineTo(x + side * ex - er, y + er);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(x + side * ex, y, er, er * 1.25, 0, 0, Math.PI * 2);
      ctx.fillStyle = ink;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + side * ex + er * 0.4, y - er * 0.45, er * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.label, 0.2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (dead) {
    ctx.moveTo(x - 5 * s, y + 8 * s);
    for (let i = -1; i <= 1; i++) ctx.quadraticCurveTo(x + i * 3.4 * s, y + 8 * s + (i % 2 ? 2.6 * s : -2.6 * s), x + (i + 1) * 3.4 * s, y + 8 * s);
  } else if (pale > 0.6) {
    ctx.arc(x, y + 12 * s, 4 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  } else {
    ctx.arc(x, y + 5 * s, 4.4 * s, 0.12 * Math.PI, 0.88 * Math.PI);
  }
  ctx.stroke();
}

// -- the little shoot, in a pot, inside a jar ---------------------------------------------
/** A terracotta pot, rim at baseY - ph. */
export function drawPot(ctx, c, x, baseY, s) {
  const pw = 58 * s, ph = 36 * s;
  const clay = mix(c.s6, c.bgDeep, 0.5);
  ctx.beginPath();
  ctx.moveTo(x - pw / 2 - 4 * s, baseY - ph);
  ctx.lineTo(x + pw / 2 + 4 * s, baseY - ph);
  ctx.lineTo(x + pw / 2 - 4 * s, baseY);
  ctx.quadraticCurveTo(x, baseY + 6 * s, x - pw / 2 + 4 * s, baseY);
  ctx.closePath();
  ctx.fillStyle = darken(clay, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - pw / 2, baseY - ph - 4 * s);
  ctx.lineTo(x + pw / 2, baseY - ph - 4 * s);
  ctx.lineTo(x + pw / 2 - 4 * s, baseY - 1 * s);
  ctx.quadraticCurveTo(x, baseY + 3 * s, x - pw / 2 + 4 * s, baseY - 1 * s);
  ctx.closePath();
  ctx.fillStyle = clay;
  ctx.fill();
  const soil = darken(c.wood, 0.62);
  ellipse(ctx, x, baseY - ph - 2 * s, pw / 2 - 3 * s, 5 * s);
  ctx.fillStyle = soil;
  ctx.fill();
  return { top: baseY - ph - 2 * s };
}

/** The glass box the tree is sealed in: a tall pane box with a lid, base at yBase. */
export function drawGlassBox(ctx, c, x, yBase, w, h, o = {}) {
  const x0 = x - w / 2, x1 = x + w / 2, y0 = yBase - h;
  rr(ctx, x0, y0, w, h, 10);
  ctx.fillStyle = alpha(c.glass, 0.1 + (o.haze ?? 0) * 0.16);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  ctx.stroke();
  // one highlight down the left pane
  ctx.beginPath();
  ctx.moveTo(x0 + 11, y0 + 26);
  ctx.lineTo(x0 + 11, yBase - 12);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.6);
  ctx.lineWidth = 3;
  ctx.stroke();
  // the lid
  const lw = w + 16, lh = 14;
  rr(ctx, x0 - 8, y0 - lh + 3, lw, lh, 5);
  ctx.fillStyle = darken(c.stroke, 0.3);
  ctx.fill();
  rr(ctx, x0 - 8, y0 - lh, lw, lh, 5);
  ctx.fillStyle = mix(c.glass, c.labelMuted, 0.35);
  ctx.fill();
  return { x0, x1, y0, y1: yBase };
}

// -- the window and the sunbeam --------------------------------------------------------
/** A four-pane window in the wall, with the sun in the top-left pane. */
export function drawWindow(ctx, c, x, y, w, h, t) {
  const sky = mix(c.glass, c.bgSurface, 0.35);
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 8);
  ctx.fillStyle = darken(c.wood, 0.34);
  ctx.fill();
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = sky;
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, 5);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(x + w * 0.26, y + h * 0.24, 15, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.s2, 0.85);
  ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.25;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.26 + Math.cos(a) * 18, y + h * 0.24 + Math.sin(a) * 18);
    ctx.lineTo(x + w * 0.26 + Math.cos(a) * 24, y + h * 0.24 + Math.sin(a) * 24);
    ctx.strokeStyle = alpha(c.s2, 0.6);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.strokeStyle = darken(c.wood, 0.34);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  ctx.restore();
}

// -- cards ------------------------------------------------------------------------------
/** A panel card with a cushion, a border and a title. Returns its inner box. */
export function drawPanel(ctx, c, x, y, w, h, title, o = {}) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = o.fill || c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(o.ring || c.stroke, o.ring ? 0.95 : 0.8);
  ctx.lineWidth = o.ring ? 3 : 2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, x + 14, y + 20);
  }
  return { x, y, w, h };
}

/** A row in the ledger: a chip for the name, a big right-aligned reading. */
export function drawReadout(ctx, c, x, y, w, h, o) {
  const sel = !!o.sel;
  rr(ctx, x, y + 3, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.26);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = sel ? mix(c.bgSurface, c.accent, 0.16) : mix(c.raised, c.bgSurface, 0.35);
  ctx.fill();
  if (sel) {
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    rr(ctx, x, y, w, h, 9);
    ctx.stroke();
  }
  pill(ctx, c, o.label, x + 10, y + h / 2, { bg: o.col, size: 14, align: 'left' });
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, o.big ? 20 : 17, !!o.big);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.text, x + w - 12, y + h / 2 + 1);
}

/** The width a pill() would take, so a row of chips can be chained and centred. */
export function pillW(ctx, c, text, size = 14) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const w = ctx.measureText(text).width + 24;
  ctx.restore();
  return w;
}

/**
 * A small round badge carrying a drawn tick (`ok`) or cross. The mark is a
 * stroke, not the U+2713 / U+2717 characters: those code points live in the
 * dingbats block, and a font stack with no glyph for them renders an empty box,
 * so a right/wrong verdict would ride on colour alone.
 */
export function markBadge(ctx, c, x, y, r, ok, bg) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2.2, r * 0.34);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.44, y);
    ctx.lineTo(x - r * 0.13, y + r * 0.34);
    ctx.lineTo(x + r * 0.46, y - r * 0.34);
  } else {
    ctx.moveTo(x - r * 0.34, y - r * 0.34);
    ctx.lineTo(x + r * 0.34, y + r * 0.34);
    ctx.moveTo(x + r * 0.34, y - r * 0.34);
    ctx.lineTo(x - r * 0.34, y + r * 0.34);
  }
  ctx.stroke();
  ctx.restore();
}

/** A labelled bar, for the comparison panel. k 0..1. */
export function drawBar(ctx, c, x, y, w, label, text, k, col) {
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y);
  rr(ctx, x, y + 9, w, 12, 6);
  ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.4);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, k)) * w;
  if (fw > 1) {
    rr(ctx, x, y + 9, fw, 12, 6);
    ctx.fillStyle = col;
    ctx.fill();
  }
  return y + 30;
}

/** The book of numbers, with Ajji's notebook spine and a ribbon down the left edge. */
export function drawLedger(ctx, c, x, y, w, h, title) {
  drawPanel(ctx, c, x, y, w, h, title);
  rr(ctx, x + 4, y + 8, 6, h - 16, 3);
  ctx.fillStyle = c.accent;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w - 26, y);
  ctx.lineTo(x + w - 18, y);
  ctx.lineTo(x + w - 22, y + 22);
  ctx.closePath();
  ctx.fillStyle = c.warning;
  ctx.fill();
}

// -- the open air: how thin the carbon dioxide is ---------------------------------------
/**
 * A wide slab of air with the carbon dioxide in it, at its real share: four in
 * ten thousand. Faint dots for the rest of the air, amber for the carbon dioxide.
 */
export function drawThinAir(ctx, c, x, y, w, h, seed) {
  rr(ctx, x, y + 3, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.28);
  ctx.fill();
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.1);
  ctx.fill();
  const rnd = mulberry32(seed);
  const n = 190;
  for (let i = 0; i < n; i++) {
    const px = x + 10 + rnd() * (w - 20), py = y + 8 + rnd() * (h - 16);
    ctx.beginPath();
    ctx.arc(px, py, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s1, 0.4);
    ctx.fill();
  }
  for (let i = 0; i < 2; i++) {
    const px = x + 14 + rnd() * (w - 28), py = y + 10 + rnd() * (h - 20);
    ctx.beginPath();
    ctx.arc(px, py, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
}

// -- the Hill ---------------------------------------------------------------------------
/**
 * The Hill, as s04's fourth paragraph has it: carbon dioxide and water at the
 * bottom on the left, sugar up on the right, and a beam of light doing the
 * pushing. Returns the height function, so the caller can place the marble.
 */
export function drawSugarHill(ctx, c, x0, x1, yBase, rise) {
  const y = drawStepHill(ctx, c, x0, x1, yBase, -rise, { col: c.s3, bottom: yBase + 200 });
  pill(ctx, c, 'CO2 + water', x0 + 76, yBase + 30, { bg: c.warning, size: 15 });
  pill(ctx, c, 'sugar', x1 - 58, yBase - rise + 30, { bg: c.s3, size: 15 });
  return y;
}

/** The light that pays for the climb: a beam with a chip on it. */
export function drawLightPush(ctx, c, x, y, w, k = 1) {
  drawSunbeam(ctx, c, x, x + w, x - 24, x + w + 24, y - 120, y, k);
  const col = mix(c.s2, c.bgDeep, 0.15);
  ctx.beginPath();
  ctx.arc(x + w / 2, y - 132, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w / 2, y - 135, 15, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
}
