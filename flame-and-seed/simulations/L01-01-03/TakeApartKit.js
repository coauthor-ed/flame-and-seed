/**
 * TakeApartKit - the L01-01-03 "Sorting the shelf" helpers for the TakeItApart
 * scenes: Kabir's seven shelf samples, the three tools (sieve + magnet,
 * evaporate on a hot plate, electric current), what each tool really does to
 * each sample, the rigs that act it out, the record card, the
 * three bins and the what-if dial. Not a scene: no class export.
 *
 * Outcomes are real chemistry, not just the slide's wording:
 *   - salt and sugar are dissolved in water before evaporating or passing a current;
 *   - salt water under current gives two new gases, one of them greenish (chlorine);
 *   - sugar water barely conducts: nothing; but the hot plate chars sugar black;
 *   - the nail conducts but nothing splits; the magnet lifts nail and burned wool whole.
 */
import {
  alpha, mix, lighten, darken, font, rr, stadium, ellipse, blob, sparkle, mulberry32, pill, drawFlame,
} from '../shared/StoryKit.js';
import { makeWool, drawWool } from '../L01-01-01/BurnKit.js';

export const SAMPLE_IDS = ['khichdi', 'air', 'water', 'salt', 'sugar', 'nail', 'wool'];
export const TOOL_IDS = ['sieve', 'heat', 'current'];

export const TOOLS = {
  sieve: { name: 'sieve + magnet', short: 'sieve' },
  heat: { name: 'evaporate', short: 'heat' },
  current: { name: 'current', short: 'current' },
};

/** kind: 'apart' (came apart, nothing new), 'new' (new stuff came out), 'none' (no change). */
export const SAMPLES = {
  khichdi: { name: 'khichdi', sieve: ['apart', 'dal falls through'], heat: ['none', 'no change'], current: ['none', 'no current'] },
  air: { name: 'air', sieve: ['none', 'nothing caught'], heat: ['none', 'swells, same air'], current: ['none', 'no current'] },
  water: { name: 'water', sieve: ['none', 'all runs through'], heat: ['none', 'boils away, nothing left'], current: ['new', 'two new gases'] },
  salt: { name: 'salt', sieve: ['none', 'all falls through'], heat: ['none', 'salt back, whole'], current: ['new', 'new gases, one green'] },
  sugar: { name: 'sugar', sieve: ['none', 'all falls through'], heat: ['new', 'turns black + steam'], current: ['none', 'no current'] },
  nail: { name: 'nail', sieve: ['none', 'magnet takes it whole'], heat: ['none', 'no change'], current: ['none', 'flows, no split'] },
  wool: { name: 'wool', sieve: ['none', 'magnet takes it whole'], heat: ['none', 'no change'], current: ['none', 'no split'] },
};

export const DISSOLVED = { salt: true, sugar: true };

/** Run length per tool (seconds); sugar chars after it dries, so its heat run is longer. */
export function runLength(tool, sample) {
  if (tool === 'sieve') return 3.2;
  if (tool === 'heat') return sample === 'sugar' ? 4.0 : 3.0;
  return 3.0;
}

export function kindColor(c, kind) {
  return kind === 'apart' ? c.s3 : kind === 'new' ? c.s4 : c.labelMuted;
}

// -- Palette helpers (all derived from theme tokens) ----------------------------------

const steel = (c) => mix(c.labelMuted, c.glass, 0.25);
const rice = (c) => lighten(c.warning, 0.8);
const crystal = (c) => lighten(c.glass, 0.82);
const liquid = (c) => mix(c.bgSurface, c.water, 0.6);
const charred = (c) => darken(c.labelMuted, 0.8);

const WOOL = makeWool(11);

// -- Samples --------------------------------------------------------------------------

function drawNail(ctx, c, x, y, len, rot) {
  const col = steel(c);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const shaft = (dy, fill) => {
    ctx.beginPath();
    ctx.moveTo(-len / 2 + 6, dy - 3.5);
    ctx.lineTo(len / 2 - 8, dy - 3.5);
    ctx.lineTo(len / 2, dy);
    ctx.lineTo(len / 2 - 8, dy + 3.5);
    ctx.lineTo(-len / 2 + 6, dy + 3.5);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    rr(ctx, -len / 2, dy - 9, 8, 18, 3);
    ctx.fill();
  };
  shaft(3, darken(col, 0.4));
  shaft(0, col);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fillRect(-len / 2 + 10, -2.5, len - 26, 1.5);
  ctx.restore();
}

function drawGlassBody(ctx, c, x, y, w, h, fill, level, outlineOnly = false) {
  // Tumbler: base at y, slightly tapered; fill colour up to level (0..1).
  const top = y - h, inset = w * 0.08;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top);
    ctx.lineTo(x - w / 2 + inset, y);
    ctx.lineTo(x + w / 2 - inset, y);
    ctx.lineTo(x + w / 2, top);
  };
  if (!outlineOnly) {
    path();
    ctx.closePath();
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.18);
    ctx.fill();
  }
  if (!outlineOnly && level > 0 && fill) {
    const ly = y - (h - 6) * level;
    const k = (y - ly) / h;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + inset * (1 - k) + 3, ly);
    ctx.lineTo(x - w / 2 + inset + 3, y - 3);
    ctx.lineTo(x + w / 2 - inset - 3, y - 3);
    ctx.lineTo(x + w / 2 - inset * (1 - k) - 3, ly);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.fillStyle = lighten(fill, 0.35);
    ctx.fillRect(x - w / 2 + inset * (1 - k) + 6, ly, w - 2 * inset * (1 - k) - 12, 3);
  }
  path();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + inset + 7, top + 10);
  ctx.lineTo(x - w / 2 + inset + 9, y - 12);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.8);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawBowl(ctx, c, x, y, w, col) {
  const d = w * 0.34;
  ctx.beginPath();
  ctx.ellipse(x, y - d + 4, w / 2, d, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - d, w / 2, d, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - w * 0.22, y - d * 0.55, w * 0.1, d * 0.16, -0.4);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  return y - d;   // rim y
}

function drawCubes(ctx, c, pts, col, sz) {
  for (const p of pts) {
    rr(ctx, p.x - sz / 2, p.y - sz / 2 + 1.5, sz, sz, 1.5);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, p.x - sz / 2, p.y - sz / 2, sz, sz, 1.5);
    ctx.fillStyle = col;
    ctx.fill();
  }
}

function heap(seed, n, x, y, w, h) {
  const r = mulberry32(seed);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1;
    pts.push({ x: x + u * w / 2, y: y - r() * h * (1 - Math.abs(u)) });
  }
  return pts.sort((a, b) => b.y - a.y);
}

function drawGrains(ctx, c, x, y, w, h, seed) {
  const r = mulberry32(seed);
  for (let i = 0; i < 26; i++) {
    const u = r() * 2 - 1;
    const px = x + u * w / 2, py = y - r() * h * (1 - 0.6 * Math.abs(u));
    if (r() < 0.55) {
      ellipse(ctx, px, py, 5, 2.4, r() * 3);
      ctx.fillStyle = rice(c);
    } else {
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
    }
    ctx.fill();
  }
}

function drawBalloon(ctx, c, x, y, s, t, swell = 0) {
  const k = s * (1 + swell);
  const by = y - 36 * k;
  const bob = Math.sin(t * 2) * 2;
  ctx.strokeStyle = c.labelMuted;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, by + 30 * k + bob);
  ctx.quadraticCurveTo(x + 6, y - 6, x, y);
  ctx.stroke();
  ellipse(ctx, x, by + 3 + bob, 22 * k, 28 * k);
  ctx.fillStyle = darken(c.s1, 0.35);
  ctx.fill();
  ellipse(ctx, x, by + bob, 22 * k, 28 * k);
  ctx.fillStyle = c.s1;
  ctx.fill();
  ellipse(ctx, x - 8 * k, by - 11 * k + bob, 6 * k, 9 * k, 0.5);
  ctx.fillStyle = lighten(c.s1, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 4, by + 28 * k + bob);
  ctx.lineTo(x + 4, by + 28 * k + bob);
  ctx.lineTo(x, by + 33 * k + bob);
  ctx.closePath();
  ctx.fillStyle = darken(c.s1, 0.2);
  ctx.fill();
}

/** A shelf sample standing on y (bottom), centred on x, about 56*s tall. */
export function drawSample(ctx, c, id, x, y, s, t) {
  ctx.save();
  if (id === 'khichdi') {
    const w = 46 * s, h = 50 * s;
    rr(ctx, x - w / 2, y - h + 3, w, h, 8);
    ctx.fillStyle = darken(c.glass, 0.45);
    ctx.fill();
    rr(ctx, x - w / 2, y - h, w, h, 8);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.25);
    ctx.fill();
    ctx.save();
    rr(ctx, x - w / 2 + 3, y - h * 0.78, w - 6, h * 0.78 - 3, 6);
    ctx.clip();
    drawGrains(ctx, c, x, y - 4, w - 6, h * 0.8, 7);
    ctx.restore();
    rr(ctx, x - w / 2 - 3, y - h - 8 * s, w + 6, 11 * s, 4);
    ctx.fillStyle = c.s6;
    ctx.fill();
  } else if (id === 'air') {
    drawBalloon(ctx, c, x, y, s, t);
  } else if (id === 'water') {
    drawGlassBody(ctx, c, x, y, 40 * s, 52 * s, liquid(c), 0.78);
  } else if (id === 'salt' || id === 'sugar') {
    const col = id === 'salt' ? c.s5 : c.s3;
    const rim = drawBowl(ctx, c, x, y, 52 * s, col);
    drawCubes(ctx, c, heap(id === 'salt' ? 3 : 4, 16, x, rim + 2, 36 * s, 18 * s), id === 'salt' ? crystal(c) : lighten(c.warning, 0.88), id === 'salt' ? 4.5 * s : 6 * s);
    drawBowl(ctx, c, x, y, 52 * s, col);
  } else if (id === 'nail') {
    drawNail(ctx, c, x, y - 18 * s, 54 * s, -0.5);
  } else if (id === 'wool') {
    drawWool(ctx, c, WOOL, x, y - 18 * s, 25 * s, 17 * s, 1, t);
  }
  ctx.restore();
}

// -- The rigs ------------------------------------------------------------------------------

function drawMagnet(ctx, c, x, y) {
  // Horseshoe, opening downward, its poles at y.
  const red = c.s6;
  for (const [dy, col] of [[4, darken(red, 0.35)], [0, red]]) {
    ctx.beginPath();
    ctx.arc(x, y - 36 + dy, 30, Math.PI, 0);
    ctx.lineTo(x + 30, y - 12 + dy);
    ctx.lineTo(x + 14, y - 12 + dy);
    ctx.lineTo(x + 14, y - 36 + dy);
    ctx.arc(x, y - 36 + dy, 14, 0, Math.PI, true);
    ctx.lineTo(x - 14, y - 12 + dy);
    ctx.lineTo(x - 30, y - 12 + dy);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  const tip = lighten(steel(c), 0.1);
  rr(ctx, x - 30, y - 14, 16, 14, 3);
  ctx.fillStyle = tip;
  ctx.fill();
  rr(ctx, x + 14, y - 14, 16, 14, 3);
  ctx.fill();
  ellipse(ctx, x - 14, y - 58, 8, 4, -0.6);
  ctx.fillStyle = lighten(red, 0.45);
  ctx.fill();
}

function sieveShape(ctx, x, y, w, d) {
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2, d, 0, 0, Math.PI);
  ctx.closePath();
}

function drawSieve(ctx, c, x, y, w) {
  const d = w * 0.34;
  const col = steel(c);
  rr(ctx, x - w / 2 - 70, y - 5, 64, 10, 5);
  ctx.fillStyle = darken(c.wood, 0.25);
  ctx.fill();
  sieveShape(ctx, x, y + 3, w, d);
  ctx.fillStyle = alpha(darken(col, 0.4), 0.5);
  ctx.fill();
  ctx.save();
  sieveShape(ctx, x, y, w, d);
  ctx.clip();
  ctx.strokeStyle = alpha(col, 0.95);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let k = -w; k < w; k += 11) {
    ctx.moveTo(x + k, y); ctx.lineTo(x + k + d, y + d);
    ctx.moveTo(x + k + d, y); ctx.lineTo(x + k, y + d);
  }
  ctx.stroke();
  ctx.restore();
  ellipse(ctx, x, y, w / 2, 6);
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.stroke();
}

function drawHotPlate(ctx, c, x, y, heat, t) {
  const col = steel(c);
  rr(ctx, x - 80, y - 34, 160, 38, 9);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - 80, y - 38, 160, 38, 9);
  ctx.fillStyle = darken(col, 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 58, y - 19, 7, 0, Math.PI * 2);
  ctx.fillStyle = heat > 0 ? mix(c.bgSurface, c.flame, 0.5 + 0.5 * heat) : darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, x - 6, y - 40, 62, 8);
  ctx.fillStyle = heat > 0 ? mix(darken(col, 0.45), c.flame, heat) : darken(col, 0.45);
  ctx.fill();
  if (heat > 0.2) {
    const g = ctx.createRadialGradient(x - 6, y - 40, 0, x - 6, y - 40, 70);
    g.addColorStop(0, alpha(c.flame, 0.35 * heat));
    g.addColorStop(1, alpha(c.flame, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - 80, y - 110, 150, 80);
  }
}

/** Open pan seen from above, bottom at y. Returns the interior ellipse for contents. */
function drawPan(ctx, c, x, y) {
  const col = darken(steel(c), 0.2);
  rr(ctx, x + 56, y - 26, 64, 10, 5);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  rr(ctx, x - 64, y - 26 + 4, 128, 26, 9);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - 64, y - 26, 128, 26, 9);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fillRect(x - 52, y - 12, 60, 3);
  const pan = { x, y: y - 26, rx: 58, ry: 13 };
  ellipse(ctx, pan.x, pan.y, pan.rx + 4, pan.ry + 3);
  ctx.fillStyle = lighten(col, 0.25);
  ctx.fill();
  ellipse(ctx, pan.x, pan.y + 1, pan.rx, pan.ry);
  ctx.fillStyle = darken(col, 0.45);
  ctx.fill();
  return pan;
}

/** Points scattered inside the pan's floor (seeded). */
function panPts(pan, seed, n) {
  const r = mulberry32(seed);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.78;
    pts.push({ x: pan.x + Math.cos(a) * d * pan.rx, y: pan.y + 2 + Math.sin(a) * d * pan.ry });
  }
  return pts.sort((p, q) => p.y - q.y);
}

function drawPanLiquid(ctx, c, pan, lv, u) {
  if (lv <= 0) return;
  const k = 0.55 + 0.45 * lv;
  ellipse(ctx, pan.x, pan.y + 2, pan.rx * k, pan.ry * k);
  ctx.fillStyle = liquid(c);
  ctx.fill();
  ellipse(ctx, pan.x - pan.rx * 0.3 * k, pan.y - 1, pan.rx * 0.25 * k, 2.5);
  ctx.fillStyle = lighten(liquid(c), 0.35);
  ctx.fill();
  if (u > 0.5) {
    const r = mulberry32(5);
    for (let i = 0; i < 6; i++) {
      const bu = (u * 1.6 + r()) % 1;
      ctx.beginPath();
      ctx.arc(pan.x + (r() - 0.5) * pan.rx * 1.3 * k, pan.y + 2 + (r() - 0.5) * pan.ry * k, 2 + bu * 2.5, 0, Math.PI * 2);
      ctx.strokeStyle = lighten(c.water, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function drawSteam(ctx, c, x, y, t, a) {
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, 0.8);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.7 + i / 4) % 1;
    ctx.globalAlpha = a * Math.sin(u * Math.PI);
    const bx = x + (i - 1.5) * 26, by = y - u * 50;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + 7, by - 7, bx, by - 14);
    ctx.quadraticCurveTo(bx - 7, by - 21, bx, by - 28);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBattery(ctx, c, x, y) {
  rr(ctx, x - 26, y - 38 + 4, 52, 38, 8);
  ctx.fillStyle = darken(c.s2, 0.4);
  ctx.fill();
  rr(ctx, x - 26, y - 38, 52, 38, 8);
  ctx.fillStyle = c.s2;
  ctx.fill();
  rr(ctx, x - 26, y - 38, 18, 38, 8);
  ctx.fillStyle = darken(c.s2, 0.2);
  ctx.fill();
  rr(ctx, x - 12, y - 46, 8, 9, 2);
  rr(ctx, x + 8, y - 46, 8, 9, 2);
  ctx.fillStyle = steel(c);
  ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 20); ctx.lineTo(x + 18, y - 20);
  ctx.moveTo(x + 12, y - 26); ctx.lineTo(x + 12, y - 14);
  ctx.stroke();
}

/** Seeded particle plan for one sieve run (what sits in the sieve, what falls). */
function sievePlan(sample) {
  const r = mulberry32(SAMPLE_IDS.indexOf(sample) + 21);
  const parts = [];
  if (sample === 'khichdi' || sample === 'salt' || sample === 'sugar') {
    for (let i = 0; i < 34; i++) {
      const kind = sample === 'khichdi' ? (i % 2 ? 'dal' : 'rice') : sample;
      parts.push({
        kind, ox: (r() * 2 - 1) * 40, oy: 8 + r() * 18,
        falls: kind !== 'rice', at: 0.25 + r() * 1.3,
        land: { x: (r() * 2 - 1) * 42, y: -6 - r() * 12 },
      });
    }
  } else if (sample === 'water') {
    for (let i = 0; i < 16; i++) parts.push({ kind: 'drop', ox: (r() * 2 - 1) * 38, oy: 16, falls: true, at: r() * 1.2, land: { x: 0, y: 0 } });
  }
  return parts;
}

/**
 * Draw one tool's rig acting on a sample, u seconds into the run (u < 0: idle, no run
 * yet). (x, y): the rig's floor on the counter. Returns nothing; purely a picture of the
 * state at u, so any u can be drawn directly (resume-safe).
 */
export function drawRig(ctx, c, tool, sample, x, y, u, t) {
  if (tool === 'sieve') drawSieveRig(ctx, c, sample, x, y, u, t);
  else if (tool === 'heat') drawHeatRig(ctx, c, sample, x, y, u, t);
  else drawCurrentRig(ctx, c, sample, x, y, u, t);
}

const easeIn = (v) => Math.max(0, Math.min(1, v));

function drawSieveRig(ctx, c, sample, x, y, u, t) {
  const bowlCol = mix(c.s5, c.bgSurface, 0.25);
  const rim = y - 150 * 0.34;
  drawBowl(ctx, c, x, y, 150, bowlCol);
  const shaking = u >= 0 && u < 1.8;
  const sx = x + (shaking ? Math.sin(u * 32) * 6 : 0);
  const sy = y - 130;
  const plan = sievePlan(sample);
  const fallT = (p) => Math.max(0, u - p.at);
  // In the bowl: what has landed.
  if (sample === 'water' && u > 0.3) {
    const lv = easeIn((u - 0.3) / 1.4);
    ellipse(ctx, x, rim + 14 - lv * 6, 62 * (0.5 + 0.5 * lv), 10 * lv + 1);
    ctx.fillStyle = liquid(c);
    ctx.fill();
  }
  const landed = [];
  const falling = [];
  for (const p of plan) {
    if (!p.falls || u < 0) continue;
    const ft = fallT(p);
    const dropY = sy + p.oy + 0.5 * 900 * ft * ft;
    const landY = rim + 8 + p.land.y * 0.6;
    if (ft > 0 && dropY >= landY) landed.push({ ...p, x: x + p.land.x, y: landY });
    else if (ft > 0) falling.push({ ...p, x: sx + p.ox, y: dropY });
  }
  const drawPart = (p) => {
    if (p.kind === 'rice') { ellipse(ctx, p.x, p.y, 5, 2.4, p.ox); ctx.fillStyle = rice(c); ctx.fill(); }
    else if (p.kind === 'dal') { ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fillStyle = c.warning; ctx.fill(); }
    else if (p.kind === 'drop') { ellipse(ctx, p.x, p.y, 3, 5); ctx.fillStyle = c.water; ctx.fill(); }
    else drawCubes(ctx, c, [p], p.kind === 'salt' ? crystal(c) : lighten(c.warning, 0.88), p.kind === 'salt' ? 4.5 : 5.5);
  };
  landed.filter((p) => p.kind !== 'drop').forEach(drawPart);
  // The magnet swings in after the shake.
  const mIn = easeIn((u - 1.8) / 0.45);
  const lift = sample === 'nail' || sample === 'wool' ? easeIn((u - 2.3) / 0.45) : 0;
  // Sieve and what stays in it.
  drawSieve(ctx, c, sx, sy, 120);
  ctx.save();
  sieveShape(ctx, sx, sy, 120, 40);
  ctx.clip();
  for (const p of plan) {
    if (p.falls && u >= 0 && fallT(p) > 0) continue;
    drawPart({ ...p, x: sx + p.ox, y: sy + p.oy });
  }
  if (sample === 'water' && u < 0.4) {
    ellipse(ctx, sx, sy + 10, 50 * (1 - easeIn(u / 0.4)), 8);
    ctx.fillStyle = liquid(c);
    ctx.fill();
  }
  ctx.restore();
  falling.forEach(drawPart);
  const my = sy - 56, mx = x + 70;
  const lx = sx + (mx - sx) * lift;
  if (sample === 'air') drawBalloon(ctx, c, sx, sy + 12, 0.9, t);
  if (sample === 'nail') drawNail(ctx, c, lx, sy + 16 - lift * (sy + 16 - my - 6), 50, -0.3 * (1 - lift));
  if (sample === 'wool') drawWool(ctx, c, WOOL, lx, sy + 12 - lift * (sy + 12 - my - 14), 24, 15, 1, t);
  if (mIn > 0) drawMagnet(ctx, c, mx + 220 * (1 - mIn), my);
}

function drawHeatRig(ctx, c, sample, x, y, u, t) {
  const heat = u < 0 ? 0 : easeIn(u / 0.5);
  drawHotPlate(ctx, c, x, y, heat, t);
  const pan = drawPan(ctx, c, x, y - 44);
  const wet = sample === 'water' || sample === 'salt' || sample === 'sugar';
  const lv = u < 0 ? 1 : 1 - easeIn((u - 0.4) / 2.0);
  if (sample === 'salt' || sample === 'sugar') {
    const grow = u < 0 ? 0 : easeIn((u - 1.2) / 1.3);
    const pts = panPts(pan, sample === 'salt' ? 9 : 10, 26).slice(0, Math.round(26 * grow));
    let col = sample === 'salt' ? crystal(c) : lighten(c.warning, 0.88);
    if (sample === 'sugar' && u > 2.5) {
      const k = easeIn((u - 2.5) / 1.2);
      col = k < 0.5 ? mix(col, darken(c.wood, 0.45), k * 2) : mix(darken(c.wood, 0.45), charred(c), (k - 0.5) * 2);
    }
    if (sample === 'sugar' && u > 3.2) {
      blob(ctx, pan.x, pan.y + 2, pan.rx * 0.72, pan.ry * 0.7, 8, 0.12, 2);
      ctx.fillStyle = charred(c);
      ctx.fill();
      blob(ctx, pan.x - 12, pan.y, pan.rx * 0.3, pan.ry * 0.25, 6, 0.2, 4);
      ctx.fillStyle = lighten(charred(c), 0.2);
      ctx.fill();
    } else drawCubes(ctx, c, pts, col, sample === 'salt' ? 6 : 7);
  }
  if (wet) drawPanLiquid(ctx, c, pan, lv, u);
  if (sample === 'khichdi') {
    panPts(pan, 17, 30).forEach((p, i) => {
      if (i % 2) { ellipse(ctx, p.x, p.y, 5, 2.4, i); ctx.fillStyle = rice(c); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fillStyle = c.warning; }
      ctx.fill();
    });
  }
  if (sample === 'nail') drawNail(ctx, c, pan.x, pan.y, 64, 0.08);
  if (sample === 'wool') drawWool(ctx, c, WOOL, pan.x, pan.y - 4, 32, 12, 1, t);
  if (sample === 'air') drawBalloon(ctx, c, pan.x, pan.y + 6, 1, t, 0.14 * heat);
  const steaming = u > 0.5 && ((wet && lv > 0.02) || (sample === 'sugar' && u > 2.5 && u < 3.95));
  if (steaming) drawSteam(ctx, c, x, pan.y - 14, t, Math.min(1, (u - 0.5) * 2));
}

function drawCurrentRig(ctx, c, sample, x, y, u, t) {
  const gx = x - 40, gw = 116, gh = 118;
  const e1 = gx - 26, e2 = gx + 26;
  const wet = sample === 'water' || sample === 'salt' || sample === 'sugar';
  const flows = u >= 0 && (sample === 'water' || sample === 'salt' || sample === 'nail');
  const bx = x + 110, by = y;
  drawBattery(ctx, c, bx, by);
  // Glass back + contents.
  drawGlassBody(ctx, c, gx, y, gw, gh, wet ? liquid(c) : null, wet ? 0.72 : 0);
  if (sample === 'khichdi') drawGrains(ctx, c, gx, y - 6, 84, 26, 23);
  if (sample === 'nail') drawNail(ctx, c, gx, y - 16, 70, 0);
  if (sample === 'wool') drawWool(ctx, c, WOOL, gx, y - 22, 36, 18, 1, t);
  if (sample === 'air') drawBalloon(ctx, c, gx, y - 8, 0.8, t);
  const tipY = y - 22;
  // Collecting tubes over the electrodes (water and salt water only).
  const gasCol = [lighten(c.glass, 0.55), sample === 'salt' ? mix(lighten(c.glass, 0.5), c.mold, 0.55) : lighten(c.glass, 0.55)];
  const rate = sample === 'water' ? [1, 0.5] : [0.75, 0.75];
  if (sample === 'water' || sample === 'salt') {
    [e1, e2].forEach((ex, i) => {
      const fillK = u < 0 ? 0 : easeIn((u - 0.3) / 2.6) * rate[i];
      rr(ctx, ex - 12, y - gh + 6, 24, 72, 8);
      ctx.fillStyle = mix(c.bgSurface, c.glass, 0.22);
      ctx.fill();
      if (fillK > 0) {
        rr(ctx, ex - 9, y - gh + 9, 18, 66 * fillK, 6);
        ctx.fillStyle = gasCol[i];
        ctx.fill();
      }
      rr(ctx, ex - 12, y - gh + 6, 24, 72, 8);
      ctx.strokeStyle = alpha(c.glass, 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    if (flows) {
      const r = mulberry32(31);
      [e1, e2].forEach((ex, i) => {
        const n = Math.round(6 * rate[i] / 0.5);
        for (let k = 0; k < n; k++) {
          const bu = (u * 1.3 + r()) % 1;
          const bxp = ex + (r() - 0.5) * 8;
          const byp = tipY - bu * (tipY - (y - gh + 78));
          ctx.beginPath();
          ctx.arc(bxp, byp, 3.5 + r() * 2, 0, Math.PI * 2);
          ctx.fillStyle = gasCol[i];
          ctx.fill();
          ctx.strokeStyle = alpha(c.glass, 0.9);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });
    }
  }
  // Electrodes and wires to the battery.
  const wireCols = [c.s1, c.bad];
  [e1, e2].forEach((ex, i) => {
    rr(ctx, ex - 3, y - gh - 30, 6, gh + 8, 3);
    ctx.fillStyle = darken(steel(c), 0.2);
    ctx.fill();
    ctx.beginPath();
    const tx = bx - 8 + i * 20;
    ctx.moveTo(ex, y - gh - 30);
    ctx.quadraticCurveTo(ex, y - gh - 60 + i * 12, (ex + tx) / 2, y - gh - 56 + i * 12);
    ctx.quadraticCurveTo(tx, y - gh - 50 + i * 12, tx, by - 46);
    ctx.strokeStyle = wireCols[i];
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  });
  if (flows) {
    for (let k = 0; k < 3; k++) {
      const v = (u * 0.8 + k / 3) % 1;
      const px = v < 0.5 ? e1 + (bx - e1) * v * 2 : bx - (bx - e2) * (v - 0.5) * 2;
      sparkle(ctx, px, y - gh - 52 - Math.sin(v * Math.PI) * 8, 7, c.warning);
    }
  }
  drawGlassBody(ctx, c, gx, y, gw, gh, null, 0, true);
}

/** A small, still picture of each tool for the tool row (beat 2) and the record header. */
export function drawToolIcon(ctx, c, tool, x, y, s = 1) {
  ctx.save();
  if (tool === 'sieve') {
    sieveShape(ctx, x, y - 4 * s, 28 * s, 11 * s);
    ctx.fillStyle = steel(c);
    ctx.fill();
    ctx.save();
    sieveShape(ctx, x, y - 4 * s, 28 * s, 11 * s);
    ctx.clip();
    ctx.strokeStyle = darken(steel(c), 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = -2; k <= 2; k++) { ctx.moveTo(x + k * 6 * s, y - 4 * s); ctx.lineTo(x + k * 6 * s, y + 8 * s); }
    ctx.moveTo(x - 14 * s, y + 1 * s); ctx.lineTo(x + 14 * s, y + 1 * s);
    ctx.stroke();
    ctx.restore();
    ellipse(ctx, x, y - 4 * s, 14 * s, 3 * s);
    ctx.fillStyle = lighten(steel(c), 0.3);
    ctx.fill();
    rr(ctx, x - 28 * s, y - 6 * s, 14 * s, 4 * s, 2);
    ctx.fillStyle = darken(c.wood, 0.25);
    ctx.fill();
  } else if (tool === 'heat') {
    drawFlame(ctx, c, x, y + 8 * s, 0.62 * s, 0);
  } else {
    ctx.beginPath();
    ctx.moveTo(x + 3 * s, y - 13 * s);
    ctx.lineTo(x - 7 * s, y + 2 * s);
    ctx.lineTo(x, y + 2 * s);
    ctx.lineTo(x - 4 * s, y + 13 * s);
    ctx.lineTo(x + 8 * s, y - 3 * s);
    ctx.lineTo(x + 1 * s, y - 3 * s);
    ctx.closePath();
    ctx.fillStyle = c.warning;
    ctx.fill();
  }
  ctx.restore();
}

/** Small mark for one record cell. */
/**
 * A green chip carrying a tick, drawn as two path segments rather than the
 * U+2713 glyph. A canvas font stack that carries neither that code point nor
 * U+2717 renders it as an empty tofu box, and then the verdict rides on the
 * colour alone. Same footprint and options as pill(): { bg, size }.
 */
export function tickChip(ctx, c, x, y, o = {}) {
  const size = o.size ?? 14;
  const bg = o.bg ?? c.good;
  const h = size + 13;
  const w = h;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  stadium(ctx, x0, y0 + 3, w, h);
  ctx.fillStyle = darken(bg, 0.35);
  ctx.fill();
  rr(ctx, x0, y0, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  const r = h * 0.26;
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = Math.max(2, h * 0.13);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 1.4, y + r * 0.1);
  ctx.lineTo(x - r * 0.3, y + r * 1.1);
  ctx.lineTo(x + r * 1.5, y - r * 1.1);
  ctx.stroke();
  ctx.restore();
  return { x0, y0, w, h };
}

export function drawMark(ctx, c, kind, x, y) {
  if (!kind) {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.labelMuted, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  const col = kindColor(c, kind);
  ctx.beginPath();
  ctx.arc(x, y + 2, 12, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  if (kind === 'apart') {
    ctx.beginPath(); ctx.arc(x - 4, y, 3.5, 0, Math.PI * 2); ctx.arc(x + 5, y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
  } else if (kind === 'new') {
    sparkle(ctx, x, y, 8, c.bgDeep);
  } else {
    ctx.fillStyle = c.bgDeep;
    ctx.fillRect(x - 5, y - 1.5, 10, 3);
  }
}

// -- The bench model ------------------------------------------------------------------------

export class Bench {
  constructor() { this.clear(); }

  clear() {
    this.sample = 'khichdi';
    this.tool = null;
    this.u = -1;
    this.going = false;
    this.record = {};
    this.last = null;
    this.picked = false;
  }

  get busy() { return this.going; }
  get count() { return Object.keys(this.record).length; }
  get allDone() { return this.count === SAMPLE_IDS.length * TOOL_IDS.length; }
  doneFor(sample) { return TOOL_IDS.every((k) => this.record[`${sample}:${k}`]); }

  pick(sample) {
    if (this.going || !SAMPLES[sample]) return;
    this.sample = sample;
    this.picked = true;
    this.tool = null;
    this.u = -1;
    this.last = null;
  }

  run(tool) {
    if (this.going || !TOOLS[tool]) return;
    this.tool = tool;
    this.u = 0;
    this.going = true;
    this.last = null;
  }

  /** Advance; returns 'done' on the frame a run ends. */
  step(d) {
    if (!this.going) return null;
    this.u += d;
    if (this.u < runLength(this.tool, this.sample)) return null;
    this.u = runLength(this.tool, this.sample);
    this.going = false;
    const [kind, label] = SAMPLES[this.sample][this.tool];
    this.record[`${this.sample}:${this.tool}`] = kind;
    this.last = { sample: this.sample, tool: this.tool, kind, label };
    return 'done';
  }
}

// -- Record card -----------------------------------------------------------------------------

export const RECORD = { x: 420, y: 178, w: 248, rowH: 30 };

export function drawRecord(ctx, c, record, o = {}) {
  const { x, y, w, rowH } = RECORD;
  const h = 40 + 30 + rowH * SAMPLE_IDS.length + 42;
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  pill(ctx, c, 'your record', x + 14, y, { bg: c.labelMuted, size: 14, align: 'left' });
  const colX = TOOL_IDS.map((_, i) => x + 118 + i * 44);
  TOOL_IDS.forEach((k, i) => drawToolIcon(ctx, c, k, colX[i], y + 38, 1));
  SAMPLE_IDS.forEach((s, r) => {
    const ry = y + 72 + r * rowH;
    if (o.sample === s) {
      rr(ctx, x + 6, ry - rowH / 2 + 2, w - 12, rowH - 4, 8);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.18);
      ctx.fill();
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(SAMPLES[s].name, x + 16, ry + 1);
    TOOL_IDS.forEach((k, i) => drawMark(ctx, c, record[`${s}:${k}`], colX[i], ry));
  });
  // The legend is two rows: three pills on one line run past the card's right
  // edge and off the canvas, which the browser text report flags off-canvas.
  const ly = y + h - 48;
  let lx = x + 12;
  for (const [kind, text] of [['apart', 'apart'], ['new', 'new stuff']]) {
    lx += pill(ctx, c, text, lx, ly, { bg: kindColor(c, kind), size: 14, align: 'left' }).w + 6;
  }
  pill(ctx, c, 'no change', x + 12, ly + 28, { bg: kindColor(c, 'none'), size: 14, align: 'left' });
  return { h };
}

// -- Bins and the dial ------------------------------------------------------------------------

export const BIN_IDS = ['mixture', 'compound', 'element'];

/** An open crate on a shelf, bottom at y. Returns the crate's mouth y. */
export function drawBin(ctx, c, x, y, w, h, col, glow = 0) {
  if (glow > 0) {
    rr(ctx, x - w / 2 - 6, y - h - 6, w + 12, h + 12, 13);
    ctx.fillStyle = alpha(c.accent, 0.35 * glow);
    ctx.fill();
  }
  rr(ctx, x - w / 2, y - h + 4, w, h, 9);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 9);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, x - w / 2 + 6, y - h + 6, w - 12, 12, 6);
  ctx.fillStyle = darken(col, 0.25);
  ctx.fill();
  ctx.fillStyle = lighten(col, 0.3);
  ctx.fillRect(x - w / 2 + 10, y - h + 24, 5, h - 34);
  return y - h;
}

/** A small glass of salt water (the what-if's sample), base at y. */
export function drawSaltWater(ctx, c, x, y, s, level = 0.75) {
  drawGlassBody(ctx, c, x, y, 58 * s, 74 * s, liquid(c), level);
}

/** Pour-and-boil pan for the what-if: u in run seconds (-1 idle); returns crystals shown 0..1. */
export function drawEvapPan(ctx, c, x, y, u, t) {
  const heat = u < 0 ? 0 : easeIn(u / 0.5);
  drawHotPlate(ctx, c, x, y, heat, t);
  const pan = drawPan(ctx, c, x, y - 44);
  const lv = u < 0 ? 0 : u < 0.7 ? easeIn(u / 0.7) : 1 - easeIn((u - 0.9) / 1.8);
  const grow = u < 0 ? 0 : easeIn((u - 1.4) / 1.3);
  drawCubes(ctx, c, panPts(pan, 9, 26).slice(0, Math.round(26 * grow)), crystal(c), 6.5);
  drawPanLiquid(ctx, c, pan, lv, u);
  if (u > 0.8 && lv > 0.02) drawSteam(ctx, c, x, pan.y - 14, t, Math.min(1, (u - 0.8) * 2));
  return { grow, pan };
}

/** Big round OFF/ON dial with its name chip (what-if convention). */
export function drawDial(ctx, c, x, y, r, on, name, angle, hint, t) {
  ctx.beginPath(); ctx.arc(x, y + 4, r + 8, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r + 8, 0, Math.PI * 2);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = on ? c.bad : c.good;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y + 3, r - 6, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.raised, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r - 6, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.raised, c.labelMuted, 0.25); ctx.fill();
  const a = -Math.PI / 2 + angle * 0.9;
  ctx.strokeStyle = on ? c.bad : c.good;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
  ctx.lineTo(x + Math.cos(a) * (r - 12), y + Math.sin(a) * (r - 12));
  ctx.stroke();
  pill(ctx, c, name, x, y - r - 28, { bg: c.labelMuted, size: 14 });
  pill(ctx, c, 'OFF', x - 30, y + r + 26, { bg: on ? c.labelMuted : c.good, size: 14 });
  pill(ctx, c, 'ON', x + 30, y + r + 26, { bg: on ? c.bad : c.labelMuted, size: 14 });
  if (hint) pill(ctx, c, 'turn the dial', x + 6, y + r + 64, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
}
