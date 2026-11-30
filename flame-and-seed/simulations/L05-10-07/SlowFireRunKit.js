/**
 * SlowFireRunKit - drawing only, for SlowFireRun.js (The Slow Fire, platformer). No state,
 * no rules: every function paints from what it is given. Spec: SlowFireRun.design.md s.7.
 *
 * Colours: the scene's StoryKit palette `c` (tokens) only, mixed with StoryKit colour maths.
 * Distinct things use the series keys: pad wheel s1, satchels s5, bottle s4 (L3). Coins are
 * warning gold, heat is flame. No hex here.
 *
 * World drawing takes a view `v`: { S: px per KH, X(xKH) -> px, Y(yKH) -> px, W, H, top, bot }.
 * Owner art: Kabir only via CastKit (the scene calls it); Ajji cutouts as-is via loadImages.
 *
 *   AJJI_ART                  cutout URLs (media/cast/ajji-*.png)
 *   drawCavern(ctx, c, v, cam, t, o)     the cell interior: membrane, mitochondria, ER, cytoskeleton
 *   drawSign, drawRuler, drawEnergyBar, drawPredict, drawWayIcon, WAYS   the teaching layer
 *   drawFloor / drawLedge / drawStep / drawMembrane / drawCrumble / drawPadWheel
 *   drawGate, drawStore, drawSatchel, drawOrb, drawCoin, drawImp, drawFireball
 *   drawForkDoors(ctx, c, v, o)        far door, chute, root door + root notches
 *   drawWarmth(ctx, c, x, y, w, T, o)   HUD warmth bar with the bend line
 *   drawPurse, drawBubble, drawPortrait, drawHonesty, drawEndCard (+ notebook), drawGlyph
 */
import { alpha, mix, darken, lighten, font, rr, stadium, ellipse, sparkle } from '../shared/StoryKit.js';
import { chip } from '../shared/FlagshipKit.js';

const TAU = Math.PI * 2;

export const AJJI_ART = {
  offer: new URL('../../media/cast/ajji-offer.png', import.meta.url).href,
  think: new URL('../../media/cast/ajji-think.png', import.meta.url).href,
  happy: new URL('../../media/cast/ajji-happy.png', import.meta.url).href,
  surprised: new URL('../../media/cast/ajji-surprised.png', import.meta.url).href,
};

function hash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

// -- The cell interior (far + mid parallax) ----------------------------------------------

/**
 * Inside a cell, behind the play layer. cam: { x, y } (KH, centre of the view).
 * o: { light, heat (0..1), bounds }. Layers, far to near:
 *   cytosol wash + key light                     (fixed)
 *   cell membrane overhead (a bilayer band)      parallax 0.10
 *   mitochondria, warm and far (Level 2 waits)   parallax 0.12; the last one, past the fork, is big
 *   endoplasmic reticulum folds + ribosomes      parallax 0.25
 *   cytoskeleton: microtubules + actin threads   parallax 0.45
 * Objects sit at fixed "far-world" x so the scene never repeats in an obvious way.
 */
export function drawCavern(ctx, c, v, cam, t, o = {}) {
  const { W, top, bot } = v;
  const H = bot - top;
  const light = !!o.light;
  const S = v.S;
  drawWash(ctx, c, W, top, bot, light);
  const PX = (fx, p) => W / 2 + (fx - cam.x) * S * p;
  const PY = (p) => (cam.y - 51) * S * p;

  const skip = o.skip || {};
  // cell membrane overhead: a bilayer band, heads out, tails in
  if (!skip.membrane) {
    const yb = top + H * 0.05 + PY(0.10) * 1.0 - S * 0.1;
    if (yb > top - S * 0.8) {
      const amp = S * 0.08, band = S * 0.34;
      const off = -cam.x * S * 0.10;
      const wave = (x) => yb + Math.sin((x - off) / (S * 1.7)) * amp;
      const head = mix(c.s5, c.bgDeep, light ? 0.35 : 0.45);
      ctx.save();
      ctx.globalAlpha = light ? 0.55 : 0.6;
      ctx.beginPath();
      ctx.moveTo(0, top - 4);
      for (let x = 0; x <= W + 16; x += 16) ctx.lineTo(x, wave(x) - band * 0.5);
      ctx.lineTo(W, top - 4); ctx.closePath();
      ctx.fillStyle = mix(c.bgDeep, c.s5, light ? 0.12 : 0.16);
      ctx.fill();
      // tails (a lighter core between the two head rows)
      ctx.beginPath();
      for (let x = 0; x <= W + 16; x += 16) ctx.lineTo(x, wave(x) - band * 0.3);
      for (let x = W + 16; x >= 0; x -= 16) ctx.lineTo(x, wave(x) + band * 0.3);
      ctx.closePath();
      ctx.fillStyle = mix(c.bgDeep, c.s5, light ? 0.2 : 0.22);
      ctx.fill();
      const hr = Math.max(2.5, S * 0.045), step = hr * 2.3;
      const ph = ((off % step) + step) % step;
      ctx.fillStyle = head;
      ctx.beginPath();
      for (let x = ph - step; x < W + step; x += step) {
        const y1 = wave(x) - band * 0.36, x2 = x + step * 0.5, y2 = wave(x2) + band * 0.36;
        ctx.moveTo(x + hr, y1); ctx.arc(x, y1, hr, 0, TAU);
        ctx.moveTo(x2 + hr, y2); ctx.arc(x2, y2, hr, 0, TAU);
      }
      ctx.fill();
      ctx.restore();
    }
  }

  // mitochondria: warm, far, slow. The one past the fork is big: Level 2 waits there.
  const MITO = [
    { fx: -4, fy: 0.42, r: 0.15, a: -0.25 }, { fx: 17, fy: 0.62, r: 0.12, a: 0.3 },
    { fx: 33, fy: 0.36, r: 0.14, a: -0.15 }, { fx: 62, fy: 0.5, r: 0.26, a: 0.12, big: true },
  ];
  for (const m of (skip.mito ? [] : MITO)) {
    const x = PX(m.fx, 0.12);
    const rr0 = m.r * H;
    if (x < -rr0 * 2.5 || x > W + rr0 * 2.5) continue;
    const y = top + H * m.fy + PY(0.12) + Math.sin(t * 0.25 + m.fx) * 3;
    drawMito(ctx, c, x, y, rr0, m.a, t, { light, big: m.big });
  }

  // endoplasmic reticulum: stacked folded sheets dotted with ribosomes
  const ER = [{ fx: 4, fy: 0.78 }, { fx: 21, fy: 0.3 }, { fx: 30, fy: 0.82 }, { fx: 44, fy: 0.28 }];
  for (const e of (skip.er ? [] : ER)) {
    const x = PX(e.fx, 0.25);
    const w = H * 0.75;
    if (x < -w || x > W + w) continue;
    const y = top + H * e.fy + PY(0.25);
    const col = mix(c.s3, c.bgDeep, light ? 0.45 : 0.55);
    ctx.save();
    ctx.globalAlpha = light ? 0.42 : 0.5;
    for (let i = 0; i < 3; i++) {
      const yy = y + i * S * 0.24;
      const ww = w * (1 - i * 0.12);
      ctx.beginPath();
      ctx.moveTo(x - ww / 2, yy);
      ctx.bezierCurveTo(x - ww * 0.2, yy - S * 0.35, x + ww * 0.15, yy + S * 0.3, x + ww / 2, yy - S * 0.05);
      ctx.strokeStyle = col; ctx.lineWidth = S * 0.11; ctx.lineCap = 'round'; ctx.stroke();
      ctx.strokeStyle = lighten(col, 0.25); ctx.lineWidth = S * 0.03; ctx.stroke();
      ctx.fillStyle = mix(c.s5, c.bgDeep, light ? 0.3 : 0.4);
      ctx.beginPath();
      const rr1 = Math.max(1.8, S * 0.025);
      for (let j = 1; j < 9; j++) {
        const u = j / 9;
        const bx = (1 - u) ** 3 * (x - ww / 2) + 3 * (1 - u) ** 2 * u * (x - ww * 0.2) + 3 * (1 - u) * u * u * (x + ww * 0.15) + u ** 3 * (x + ww / 2);
        const by = (1 - u) ** 3 * yy + 3 * (1 - u) ** 2 * u * (yy - S * 0.35) + 3 * (1 - u) * u * u * (yy + S * 0.3) + u ** 3 * (yy - S * 0.05);
        ctx.moveTo(bx + rr1, by - S * 0.07); ctx.arc(bx, by - S * 0.07, rr1, 0, TAU);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  // cytoskeleton: long microtubules (hollow tubes, ringed) and thin actin threads
  const MT = [
    { fx: 2, a: 1.15 }, { fx: 9, a: 1.9 }, { fx: 15, a: 1.35 }, { fx: 24, a: 2.0 }, { fx: 29, a: 1.2 },
    { fx: 36, a: 1.75 }, { fx: 41, a: 1.3 }, { fx: 49, a: 1.95 }, { fx: 55, a: 1.4 },
  ];
  const tube = mix(c.raised, c.bgDeep, light ? 0.2 : 0.4);
  for (let i = 0; i < (skip.mt ? 0 : MT.length); i++) {
    const m = MT[i];
    const x = PX(m.fx, 0.45);
    if (x < -H || x > W + H) continue;
    const y = top + H * 0.5 + PY(0.45) * 0.6;
    const len = H * 1.6, tw = Math.max(6, S * 0.1);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(m.a);
    ctx.globalAlpha = light ? 0.55 : 0.6;
    ctx.fillStyle = tube;
    rr(ctx, -len / 2, -tw / 2, len, tw, tw / 2); ctx.fill();
    ctx.fillStyle = lighten(tube, light ? 0.3 : 0.18);
    rr(ctx, -len / 2, -tw / 2 + 1.5, len, tw * 0.3, tw * 0.15); ctx.fill();
    ctx.strokeStyle = darken(tube, 0.25); ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let s = -len / 2 + tw; s < len / 2; s += tw * 1.6) { ctx.moveTo(s, -tw / 2); ctx.lineTo(s, tw / 2); }
    ctx.stroke();
    ctx.restore();
    // an actin thread nearby, wavy
    ctx.save();
    ctx.globalAlpha = light ? 0.4 : 0.45;
    ctx.strokeStyle = mix(c.s4, c.bgDeep, light ? 0.45 : 0.55);
    ctx.lineWidth = Math.max(1.5, S * 0.022);
    ctx.beginPath();
    const ax = x + S * 1.1, a2 = m.a + 0.5;
    for (let s = -len / 2; s <= len / 2; s += 18) {
      const wob = Math.sin(s / (S * 0.18) + i) * S * 0.03;
      const px = ax + Math.cos(a2) * s - Math.sin(a2) * wob, py = y + Math.sin(a2) * s + Math.cos(a2) * wob;
      if (s === -len / 2) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }
  // a soft depth veil so the play layer reads first
  ctx.fillStyle = alpha(c.bgDeep, light ? 0.08 : 0.12);
  ctx.fillRect(0, top + H * 0.45, W, H * 0.55);
  if (o.heat > 0) {
    const hg = ctx.createLinearGradient(0, bot, 0, top);
    hg.addColorStop(0, alpha(c.flame, 0.26 * o.heat));
    hg.addColorStop(0.7, alpha(c.flame, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(0, top, W, H);
  }
}

/** The cytosol wash (gradient + key light), painted once per size and theme. */
let WASH = null;
function drawWash(ctx, c, W, top, bot, light) {
  const H = bot - top;
  const key = [W, H, light, c.bgDeep, c.s7, c.glass].join('|');
  if ((!WASH || WASH.key !== key) && typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(W)); cv.height = Math.max(1, Math.ceil(H));
    const g2 = cv.getContext('2d');
    const g = g2.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix(c.bgDeep, c.s7, light ? 0.10 : 0.13));
    g.addColorStop(0.6, mix(c.bgDeep, c.s5, light ? 0.07 : 0.09));
    g.addColorStop(1, mix(c.bgDeep, c.s3, light ? 0.10 : 0.10));
    g2.fillStyle = g; g2.fillRect(0, 0, W, H);
    const kl = g2.createRadialGradient(W * 0.22, 0, 10, W * 0.22, 0, Math.max(W, H) * 0.8);
    kl.addColorStop(0, alpha(c.glass, light ? 0.16 : 0.10));
    kl.addColorStop(1, alpha(c.glass, 0));
    g2.fillStyle = kl; g2.fillRect(0, 0, W, H);
    WASH = { key, cv };
  }
  if (WASH) ctx.drawImage(WASH.cv, 0, top, W, H);
  else { ctx.fillStyle = mix(c.bgDeep, c.s7, 0.1); ctx.fillRect(0, top, W, H); }
}

/** A far mitochondrion: a bean with a folded inner membrane (cristae) and a warm glow.
 *  Painted once per size/theme into a sprite (it was the costliest layer on slow phones). */
const MITO_SPRITES = new Map();
function drawMito(ctx, c, x, y, r, a, t, o = {}) {
  const key = [Math.round(r), a, !!o.big, !!o.light, c.flame, c.bgDeep].join('|');
  let sp = MITO_SPRITES.get(key);
  if (!sp && typeof document !== 'undefined') {
    if (MITO_SPRITES.size > 24) MITO_SPRITES.clear();
    const R = Math.ceil(r * (o.big ? 2.25 : 1.65));
    const cv = document.createElement('canvas');
    cv.width = R * 2; cv.height = R * 2;
    paintMito(cv.getContext('2d'), c, R, R, r, a, o);
    sp = { cv, R };
    MITO_SPRITES.set(key, sp);
  }
  if (!sp) return;
  ctx.save();
  ctx.globalAlpha *= 0.9 + 0.1 * Math.sin(t * 0.8 + x * 0.01);
  ctx.drawImage(sp.cv, x - sp.R, y - sp.R);
  ctx.restore();
}

function paintMito(ctx, c, x, y, r, a, o = {}) {
  const light = !!o.light;
  const w = r * 2.6, h = r * 1.3;
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * (o.big ? 2.2 : 1.6));
  glow.addColorStop(0, alpha(c.flame, (light ? 0.14 : 0.18) * (o.big ? 1.4 : 1)));
  glow.addColorStop(1, alpha(c.flame, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(-x, -y, x * 2, y * 2);
  ctx.rotate(a);
  ctx.globalAlpha = light ? 0.42 : 0.46;
  const outer = mix(c.flame, c.bgDeep, light ? 0.55 : 0.62);
  rr(ctx, -w / 2, -h / 2, w, h, h / 2);
  ctx.fillStyle = outer; ctx.fill();
  ctx.strokeStyle = mix(c.flame, c.bgDeep, light ? 0.35 : 0.45); ctx.lineWidth = Math.max(2, r * 0.07); ctx.stroke();
  rr(ctx, -w / 2 + r * 0.14, -h / 2 + r * 0.14, w - r * 0.28, h - r * 0.28, (h - r * 0.28) / 2);
  ctx.fillStyle = mix(c.flame, c.bgDeep, light ? 0.65 : 0.72); ctx.fill();
  ctx.save();
  rr(ctx, -w / 2 + r * 0.14, -h / 2 + r * 0.14, w - r * 0.28, h - r * 0.28, (h - r * 0.28) / 2); ctx.clip();
  ctx.strokeStyle = mix(c.flame, c.bgDeep, light ? 0.3 : 0.4); ctx.lineWidth = Math.max(2, r * 0.08); ctx.lineCap = 'round';
  const n = 6;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + ((i + 0.75) / (n + 0.5)) * w;
    const up = i % 2 === 0;
    ctx.moveTo(cx, up ? -h / 2 : h / 2);
    ctx.lineTo(cx, up ? h * 0.18 : -h * 0.18);
  }
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/** Drifting cytoplasm motes (screen space, wrapped). motes: [{ x, y, r, v, ph, k }] in 0..1. */
export function drawMotes(ctx, c, v, cam, t, motes, o = {}) {
  const { W, top, bot } = v;
  const H = bot - top;
  ctx.save();
  for (const m of motes) {
    const par = 0.3 + m.k * 0.7;
    const x = (((m.x * W * 1.4 - cam.x * v.S * par + Math.sin(t * 0.4 + m.ph) * 18 + t * m.v * 8) % (W * 1.4)) + W * 1.4) % (W * 1.4) - W * 0.2;
    const y = top + (((m.y * H * 1.3 - (cam.y - 50) * v.S * par - t * m.v * 6) % (H * 1.3)) + H * 1.3) % (H * 1.3) - H * 0.15;
    ctx.globalAlpha = (o.light ? 0.35 : 0.45) * (0.5 + 0.5 * Math.sin(t * 1.3 + m.ph * 3));
    ctx.beginPath();
    ctx.arc(x, y, m.r * (0.6 + m.k), 0, TAU);
    ctx.fillStyle = m.k > 0.7 ? c.glass : lighten(c.s7, 0.3);
    ctx.fill();
  }
  ctx.restore();
}

// -- Ledges ----------------------------------------------------------------------------

function slabColors(c, o = {}) {
  const base = mix(c.raised, c.wood, o.light ? 0.38 : 0.30);
  return {
    body: o.spent ? mix(base, c.bgDeep, 0.45) : base,
    top: o.spent ? mix(lighten(base, 0.2), c.bgDeep, 0.45) : lighten(base, o.light ? 0.35 : 0.22),
    rim: darken(base, o.light ? 0.38 : 0.5),
  };
}

/** A rounded cytoplasm slab: flat fill, a cushion top, a darker rim and underside. */
export function drawLedge(ctx, c, v, l, o = {}) {
  const S = v.S;
  const x = v.X(l.x0), w = (l.x1 - l.x0) * S;
  const y = v.Y(l.top * 0.6);
  const th = Math.max(14, (o.thick ?? 0.34) * S);
  if (x > v.W + 20 || x + w < -20) return;
  const k = slabColors(c, o);
  const r = Math.min(th * 0.5, 14);
  ctx.save();
  if (o.shake) ctx.translate(o.shake, 0);
  // underside drip (soft lumps)
  ctx.fillStyle = k.rim;
  const lumps = Math.max(1, Math.round(w / (S * 0.5)));
  for (let i = 0; i < lumps; i++) {
    const lx = x + ((i + 0.5) / lumps) * w;
    ctx.beginPath();
    ctx.ellipse(lx, y + th * 0.95, (w / lumps) * 0.42, th * (0.25 + 0.2 * hash(i + l.x0 * 7)), 0, 0, TAU);
    ctx.fill();
  }
  rr(ctx, x, y + 4, w, th, r);
  ctx.fill();
  rr(ctx, x, y, w, th, r);
  ctx.fillStyle = k.body;
  ctx.fill();
  // cushion top band + highlight
  rr(ctx, x + 2, y + 1, w - 4, Math.max(5, th * 0.34), Math.min(r, 6));
  ctx.fillStyle = k.top;
  ctx.fill();
  ctx.fillStyle = alpha(lighten(k.top, 0.5), 0.6);
  rr(ctx, x + 8, y + 3, Math.max(4, Math.min(w * 0.3, 60)), 3, 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = k.rim;
  rr(ctx, x, y, w, th, r);
  ctx.stroke();
  if (o.crumble != null) drawCracks(ctx, c, x, y, w, th, o.crumble, l.x0);
  ctx.restore();
}

function drawCracks(ctx, c, x, y, w, th, k, seed) {
  // k: 0 = fresh, 1 = about to fall. Cracks always show (the hazard reads before it shakes).
  ctx.save();
  ctx.strokeStyle = mix(darken(c.wood, 0.55), c.labelMuted, 0.3);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const n = 3 + Math.round(k * 3);
  for (let i = 0; i < n; i++) {
    const cx = x + w * (0.15 + 0.7 * hash(seed * 3 + i));
    ctx.beginPath();
    ctx.moveTo(cx, y + 2);
    ctx.lineTo(cx + 5 - 10 * hash(i + 2), y + th * 0.45);
    ctx.lineTo(cx + 4 - 8 * hash(i + 5), y + th * 0.9);
    ctx.stroke();
  }
  if (k > 0) {
    ctx.fillStyle = alpha(c.bad, 0.28 * k);
    rr(ctx, x, y, w, th, Math.min(th * 0.5, 14));
    ctx.fill();
  }
  ctx.restore();
}

/** Crumbled pieces falling: pieces [{ x, y, vx, vy, r, a }] in screen px (scene integrates). */
export function drawDebris(ctx, c, bits, o = {}) {
  const k = slabColors(c, o);
  for (const b of bits) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, b.a);
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot || 0);
    rr(ctx, -b.r, -b.r * 0.6, b.r * 2, b.r * 1.2, 4);
    ctx.fillStyle = k.body;
    ctx.fill();
    ctx.strokeStyle = k.rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

/** One step of the tiny stair: a short, thin slab. */
export function drawStep(ctx, c, v, l, o = {}) { drawLedge(ctx, c, v, l, { ...o, thick: 0.22 }); }

/** The cavern floor: a long lumpy bank; the current shows as drifting chevrons. */
export function drawFloor(ctx, c, v, l, t, o = {}) {
  const S = v.S;
  const y = v.Y(l.top * 0.6);
  const x0 = Math.max(-20, v.X(l.x0)), x1 = Math.min(v.W + 20, v.X(l.x1));
  if (x1 < x0 || y > v.bot + 10) return;
  const k = slabColors(c, o);
  const body = mix(k.body, c.s4, 0.12);
  ctx.save();
  ctx.fillStyle = darken(body, 0.18);
  ctx.fillRect(x0, y + 6, x1 - x0, v.bot - y + 20);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x0, v.bot + 20);
  ctx.lineTo(x0, y + 3);
  for (let x = x0; x <= x1 + 24; x += 24) {
    const wx = (x - v.X(0)) / S;
    ctx.lineTo(x, y + 2 + Math.sin(wx * 2.3) * 2);
  }
  ctx.lineTo(x1, v.bot + 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = k.top;
  ctx.fillRect(x0, y, x1 - x0, Math.max(5, S * 0.08));
  // pebbles of starch / bits in the bank
  for (let i = 0; i < 40; i++) {
    const wx = l.x0 + (l.x1 - l.x0) * hash(i + 77);
    const px = v.X(wx);
    if (px < x0 || px > x1) continue;
    const py = y + S * (0.25 + 0.6 * hash(i + 3));
    ctx.beginPath();
    ctx.ellipse(px, py, S * (0.06 + 0.06 * hash(i)), S * 0.04, 0, 0, TAU);
    ctx.fillStyle = alpha(darken(body, 0.3), 0.6);
    ctx.fill();
  }
  if (o.current) {
    // cytoplasm streaming: soft chevrons sliding toward the fork
    ctx.strokeStyle = alpha(c.glass, o.light ? 0.5 : 0.45);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const sp = S * 0.9;
    const off = ((t * o.current * S) % sp + sp) % sp;
    for (let x = x0 - sp + off; x < x1; x += sp) {
      ctx.beginPath();
      ctx.moveTo(x, y - S * 0.1);
      ctx.lineTo(x + S * 0.1, y - S * 0.05);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A thin membrane patch (drop through with down + jump): a translucent ribbon. */
export function drawMembrane(ctx, c, v, l, t, o = {}) {
  const S = v.S;
  const x = v.X(l.x0), w = (l.x1 - l.x0) * S, y = v.Y(l.top * 0.6);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 0; i <= 12; i++) ctx.lineTo(x + (w * i) / 12, y + Math.sin(t * 2 + i * 0.9) * 1.5);
  for (let i = 12; i >= 0; i--) ctx.lineTo(x + (w * i) / 12, y + S * 0.16 + Math.sin(t * 2 + i * 0.9 + 1) * 2);
  ctx.closePath();
  ctx.fillStyle = alpha(c.glass, o.light ? 0.45 : 0.4);
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(c.glass, 0.3), 0.9);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // a row of pores
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(x + (w * i) / 6, y + S * 0.08, 2.2, 0, TAU);
    ctx.fillStyle = alpha(c.bgDeep, 0.5);
    ctx.fill();
  }
  if (o.hint) {
    // a bobbing down arrow over the patch
    const bob = Math.sin(t * 4) * 4;
    drawGlyph(ctx, c, 'down', x + w / 2, y - S * 0.55 + bob, S * 0.2, alpha(c.glass, 0.95));
  }
  ctx.restore();
}

/** The teal wheel set in a pad ledge's face. ang = spin; droop 0..1 bends it (hot). */
export function drawPadWheel(ctx, c, v, l, ang, o = {}) {
  // An enzyme sunk in the pad: a two-lobed protein with a pocket open to the pad's top. The pocket
  // holds an ADP (a hollow coin). A right-sized landing clamps the lobes (k 1 -> 0) and fills it.
  const S = v.S;
  const cx = v.X(o.x ?? (l.x0 + l.x1) / 2), y = v.Y(l.top * 0.6);
  const r = S * 0.27;
  const droop = o.droop || 0;
  const cy = y + r * 1.0 + droop * S * 0.08;
  const col = droop > 0.5 ? mix(c.s1, c.labelMuted, 0.6) : c.s1;
  const k = Math.max(0, Math.min(1, o.clamp || 0));
  const shut = Math.sin(Math.min(1, k * 1.4) * Math.PI / 2);
  const ink = darken(col, 0.5);
  const pr = r * 0.42, pcy = -r * 0.22;
  const half = () => {
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, -r * 0.9);
    ctx.bezierCurveTo(-r * 0.7, -r * 1.12, -r * 1.25, -r * 0.65, -r * 1.12, -r * 0.05);
    ctx.bezierCurveTo(-r * 1.02, r * 0.62, -r * 0.55, r * 0.98, 0, r * 0.95);
    ctx.lineTo(0, pcy + pr);
    ctx.arc(0, pcy, pr, Math.PI / 2, Math.PI * 1.32, false);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 1 - droop * 0.25);
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(0, r * 0.8);
    ctx.rotate(-sd * (shut * 0.2 - droop * 0.32));
    ctx.translate(0, -r * 0.8);
    ctx.scale(sd, 1);
    ctx.save(); ctx.translate(0, 3); half(); ctx.fillStyle = darken(col, 0.45); ctx.fill(); ctx.restore();
    half(); ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
    // protein texture: two soft bumps
    ctx.fillStyle = alpha(lighten(col, 0.45), 0.6);
    ctx.beginPath(); ctx.arc(-r * 0.72, -r * 0.42, r * 0.17, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-r * 0.52, r * 0.42, r * 0.12, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // the pocket: an ADP waiting (hollow, dashed), the ATP being made (gold), or empty once used
  if (droop < 0.5) {
    const cr = pr * 0.72;
    if (k > 0.05) {
      ctx.globalAlpha = Math.min(1, k * 2);
      drawCoin(ctx, c, 0, pcy, cr * (1 + 0.25 * shut), {});
      ctx.globalAlpha = 1;
    } else if (!o.used) {
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.arc(0, pcy, cr, 0, TAU);
      ctx.strokeStyle = alpha(c.warning, 0.95); ctx.lineWidth = 2; ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c.warning;
      ctx.font = font(c, 800, Math.max(7, Math.round(r * 0.24)), false);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ADP', 0, pcy + 1);
    }
  }
  ctx.restore();
  // a name under each enzyme until it has worked once
  if (!o.used && droop < 0.5 && o.name !== false) {
    ctx.fillStyle = alpha(lighten(c.s1, 0.35), 0.95);
    ctx.font = font(c, 700, Math.max(10, Math.round(S * 0.12)), false);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('enzyme', cx, cy + r * 1.05);
  }
  // a teal strip along the pad's top so the whole ledge reads as a pad
  const x0 = v.X(l.x0) + 6, w = (l.x1 - l.x0) * S - 12;
  ctx.fillStyle = alpha(o.used ? mix(c.s1, c.labelMuted, 0.6) : c.s1, o.used ? 0.5 : 0.85);
  rr(ctx, x0, y - 3, w, 6, 3);
  ctx.fill();
}

// -- Gates and the store -------------------------------------------------------------------

/** A brass lift cage. lift: ledge (its top moves), o: { k (0 down, 1 up), paid, coinIn (0..1), t } */
export function drawGate(ctx, c, v, lift, o = {}) {
  const S = v.S;
  const x = v.X(lift.x0), w = (lift.x1 - lift.x0) * S;
  const yTop = v.Y((o.toTop ?? lift.top + 1) * 0.6) - S * 1.25;
  const yPl = v.Y(lift.top * 0.6);
  const yBase = v.Y((o.fromTop ?? lift.top) * 0.6) + S * 0.4;
  const brass = c.wood, rim = darken(c.wood, 0.45);
  ctx.save();
  // posts + roof beam
  ctx.fillStyle = rim;
  rr(ctx, x - 4, yTop, 8, yBase - yTop, 4); ctx.fill();
  rr(ctx, x + w - 4, yTop, 8, yBase - yTop, 4); ctx.fill();
  rr(ctx, x - 8, yTop - 6, w + 16, 14, 7); ctx.fillStyle = brass; ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 2; ctx.stroke();
  // pulley wheel + rope
  ctx.beginPath(); ctx.arc(x + w / 2, yTop + 1, 9, 0, TAU); ctx.fillStyle = lighten(brass, 0.3); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = alpha(rim, 0.9); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + w * 0.2, yTop + 8); ctx.lineTo(x + w * 0.2, yPl); ctx.moveTo(x + w * 0.8, yTop + 8); ctx.lineTo(x + w * 0.8, yPl); ctx.stroke();
  // the coin slot sign on the roof: a coin icon with a count
  const sx = x + w / 2, sy = yTop - S * 0.32;
  rr(ctx, sx - S * 0.32, sy - S * 0.17, S * 0.64, S * 0.34, S * 0.12);
  ctx.fillStyle = o.paid ? mix(brass, c.bgDeep, 0.35) : brass; ctx.fill();
  ctx.strokeStyle = rim; ctx.stroke();
  drawCoin(ctx, c, sx - S * 0.12, sy, S * 0.1, { flat: true, dim: o.paid });
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, Math.max(11, Math.round(S * 0.17)), true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(o.paid ? '\u2713' : '1', sx + S * 0.13, sy + 1);
  // platform
  rr(ctx, x + 2, yPl + 3, w - 4, S * 0.18, 6); ctx.fillStyle = rim; ctx.fill();
  rr(ctx, x + 2, yPl, w - 4, S * 0.18, 6); ctx.fillStyle = brass; ctx.fill();
  ctx.fillStyle = alpha(lighten(brass, 0.6), 0.7); rr(ctx, x + 8, yPl + 2, w * 0.4, 3, 2); ctx.fill();
  // bars: the back bars always, the near-side door bars shut once risen
  ctx.strokeStyle = alpha(rim, 0.55); ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + (w * i) / 4, yTop + 10); ctx.lineTo(x + (w * i) / 4, yPl - 2); ctx.stroke(); }
  if (o.k >= 1) {
    ctx.strokeStyle = rim; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 2, yPl - S * 0.05); ctx.lineTo(x + 2, yPl - S * 0.9); ctx.stroke();
  }
  // a coin dropping into the slot
  if (o.coinIn != null && o.coinIn < 1) {
    const u = o.coinIn;
    drawCoin(ctx, c, o.coinFrom.x + (sx - o.coinFrom.x) * u, o.coinFrom.y + (sy - o.coinFrom.y) * u - Math.sin(u * Math.PI) * S * 0.8, S * 0.13, {});
  }
  ctx.restore();
}

/** The seed's starch store: a heap of rounded granules at the level start. */
export function drawStore(ctx, c, v, x, yKH, t) {
  const S = v.S;
  const px = v.X(x), py = v.Y(yKH);
  ctx.save();
  const cols = [mix(c.label, c.broth, 0.2), mix(c.label, c.wood, 0.3), lighten(c.broth, 0.45)];
  const rows = [[0, 0], [0.34, 0], [0.68, 0], [-0.34, 0], [0.17, -0.27], [0.51, -0.27], [-0.17, -0.27], [0.34, -0.54], [0, -0.54]];
  rows.forEach(([dx, dy], i) => {
    const gx = px + dx * S, gy = py + (dy - 0.15) * S;
    ctx.beginPath(); ctx.ellipse(gx, gy + 3, S * 0.18, S * 0.14, 0, 0, TAU); ctx.fillStyle = darken(cols[i % 3], 0.4); ctx.fill();
    ctx.beginPath(); ctx.ellipse(gx, gy, S * 0.18, S * 0.14, 0, 0, TAU); ctx.fillStyle = cols[i % 3]; ctx.fill();
    ctx.beginPath(); ctx.arc(gx - S * 0.05, gy - S * 0.04, S * 0.05, 0, TAU); ctx.fillStyle = alpha(lighten(cols[i % 3], 0.7), 0.8); ctx.fill();
  });
  ctx.restore();
}

// -- Props ---------------------------------------------------------------------------------

/** A gold coin with a lip. o: { flat, dim, spin (0..1 edge-on) } */
export function drawCoin(ctx, c, x, y, r, o = {}) {
  const gold = o.dim ? mix(c.warning, c.labelMuted, 0.5) : c.warning;
  const sx = o.spin != null ? Math.max(0.15, Math.abs(Math.cos(o.spin * Math.PI))) : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, 1);
  ctx.beginPath(); ctx.arc(0, r * 0.18, r, 0, TAU); ctx.fillStyle = darken(gold, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = gold; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, TAU); ctx.strokeStyle = darken(gold, 0.22); ctx.lineWidth = Math.max(1.5, r * 0.14); ctx.stroke();
  if (!o.flat) { ctx.beginPath(); ctx.arc(-r * 0.32, -r * 0.34, r * 0.24, 0, TAU); ctx.fillStyle = alpha(lighten(gold, 0.7), 0.85); ctx.fill(); }
  ctx.restore();
}

/** The glucose: a hexagon ring that glows by the energy left (glow 0..1); split = two halves. */
export function drawOrb(ctx, c, x, y, r, t, o = {}) {
  const glow = Math.max(0, Math.min(1, o.glow ?? 1));
  const pulse = 0.85 + 0.15 * Math.sin(t * 2.2);
  const gcol = lighten(c.accent, 0.25);
  ctx.save();
  const rg = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * (2.4 + glow));
  rg.addColorStop(0, alpha(gcol, 0.55 * glow * pulse));
  rg.addColorStop(1, alpha(gcol, 0));
  ctx.fillStyle = rg;
  ctx.beginPath(); ctx.arc(x, y, r * (2.4 + glow), 0, TAU); ctx.fill();
  const hex = (cx, cy, rr2, rot, from = 0, to = 6) => {
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const a = rot + (i / 6) * TAU;
      const px = cx + Math.cos(a) * rr2, py = cy + Math.sin(a) * rr2;
      if (i === from) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  };
  const body = mix(c.accent, c.label, 0.15 + 0.3 * (1 - glow));
  const drawOne = (cx, cy, rr2, rot, half) => {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (half) { hex(cx, cy, rr2, rot, 0, 3); ctx.closePath(); } else hex(cx, cy, rr2, rot);
    ctx.fillStyle = alpha(body, 0.28 + 0.2 * glow); ctx.fill();
    ctx.strokeStyle = darken(body, 0.35); ctx.lineWidth = Math.max(4, rr2 * 0.42); ctx.stroke();
    ctx.strokeStyle = body; ctx.lineWidth = Math.max(3, rr2 * 0.3); ctx.stroke();
    for (let i = 0; i <= (half ? 3 : 5); i++) {
      const a = rot + (i / 6) * TAU;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2, Math.max(2, rr2 * 0.17), 0, TAU);
      ctx.fillStyle = lighten(body, 0.5 * glow + 0.15); ctx.fill();
    }
  };
  // a phosphate tag: a gold bead with P, tied to the ring (it came from an ATP)
  const tag = (px, py, ax, ay) => {
    const br = Math.max(9, r * 0.55);
    ctx.strokeStyle = darken(c.warning, 0.35); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(px, py); ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py + 1.5, br, 0, TAU); ctx.fillStyle = darken(c.warning, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, br, 0, TAU); ctx.fillStyle = c.warning; ctx.fill();
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, Math.max(9, Math.round(br * 1.25)), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('P', px, py + 1);
  };
  const phos = o.phos || 0;
  if (o.split) {
    const sp = r * 0.75 * (o.splitK ?? 1);
    const wob = Math.sin(t * 2.6) * r * 0.12;
    // two three-carbon halves: closed half-rings, flat sides facing each other, gently bobbing
    drawOne(x - sp, y + wob - r * 0.2, r * 0.8, Math.PI / 2 + Math.sin(t * 1.3) * 0.15, true);
    drawOne(x + sp, y - wob - r * 0.2, r * 0.8, -Math.PI / 2 + Math.sin(t * 1.3 + 1) * 0.15, true);
    if (phos >= 1) tag(x - sp - r * 1.45, y + wob - r * 0.85, x - sp - r * 0.6, y + wob - r * 0.4);
    if (phos >= 2) tag(x + sp + r * 1.45, y - wob - r * 0.85, x + sp + r * 0.6, y - wob - r * 0.4);
  } else {
    drawOne(x, y, r, t * 0.3, false);
    if (phos >= 1) tag(x - r * 1.6, y - r * 1.1, x - r * 0.7, y - r * 0.5);
    if (phos >= 2) tag(x + r * 1.6, y - r * 1.1, x + r * 0.7, y - r * 0.5);
  }
  ctx.restore();
}

/** A NAD+ satchel: a small pouch with a flap (s5). */
export function drawSatchel(ctx, c, x, y, r, t, o = {}) {
  const col = o.empty ? mix(c.s5, c.labelMuted, 0.45) : c.s5;
  ctx.save();
  if (o.full) {
    // NADH: carrying electrons, it glows
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
    rg.addColorStop(0, alpha(lighten(c.s5, 0.4), 0.55)); rg.addColorStop(1, alpha(c.s5, 0));
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, TAU); ctx.fill();
  }
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 3 + (o.ph || 0)) * 0.15);
  rr(ctx, -r, -r * 0.55 + 2, r * 2, r * 1.5, r * 0.45); ctx.fillStyle = darken(col, 0.42); ctx.fill();
  rr(ctx, -r, -r * 0.55, r * 2, r * 1.5, r * 0.45); ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.quadraticCurveTo(0, r * 0.45, r, -r * 0.3); ctx.lineTo(r, -r * 0.55); ctx.lineTo(-r, -r * 0.55); ctx.closePath();
  ctx.fillStyle = lighten(col, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(0, r * 0.05, r * 0.18, 0, TAU); ctx.fillStyle = c.warning; ctx.fill();
  if (o.full) for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * r * 0.55, r * 0.45, r * 0.2, 0, TAU); ctx.fillStyle = lighten(c.accent, 0.3); ctx.fill(); }
  ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, -r * 0.6, r * 0.45, Math.PI, 0); ctx.stroke();
  ctx.restore();
}

/** A heat imp: a flickering flame blob with two eyes. k 0..1 = alive (fades). */
export function drawImp(ctx, c, x, y, r, t, o = {}) {
  const k = o.k ?? 1;
  const ph = o.ph || 0;
  const fl = Math.sin(t * 13 + ph) * 0.12 + Math.sin(t * 7.3 + ph * 2) * 0.08;
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.translate(x, y);
  ctx.scale(o.face || 1, 1);
  const rim = mix(c.waste, c.flame, 0.35);
  const flame = (rr2, col) => {
    ctx.beginPath();
    ctx.moveTo(0, -rr2 * (1.55 + fl));
    ctx.bezierCurveTo(rr2 * (0.5 + fl), -rr2 * 0.9, rr2 * 1.05, -rr2 * 0.1, rr2 * 0.9, rr2 * 0.35);
    ctx.bezierCurveTo(rr2 * 0.75, rr2 * 0.95, -rr2 * 0.75, rr2 * 0.95, -rr2 * 0.9, rr2 * 0.35);
    ctx.bezierCurveTo(-rr2 * 1.05, -rr2 * 0.1, -rr2 * (0.3 - fl), -rr2 * 0.7, 0, -rr2 * (1.55 + fl));
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
  };
  flame(r * 1.12, rim);
  flame(r, c.flame);
  ctx.save(); ctx.translate(0, r * 0.25); flame(r * 0.5, lighten(c.flame, 0.55)); ctx.restore();
  // eyes
  const blink = (Math.sin(t * 1.7 + ph * 5) > 0.97) ? 0.2 : 1;
  for (const ex of [-0.3, 0.3]) {
    ctx.beginPath(); ctx.ellipse(r * ex + r * 0.1, -r * 0.05, r * 0.17, r * 0.22 * blink, 0, 0, TAU); ctx.fillStyle = c.bgDeep; ctx.fill();
    ctx.beginPath(); ctx.arc(r * ex + r * 0.15, -r * 0.12, r * 0.06, 0, TAU); ctx.fillStyle = lighten(c.flame, 0.85); ctx.fill();
  }
  ctx.restore();
}

/**
 * The big drop's heat burst, k 0..1 over its life (about 1.6 s). o: { n (heat units), reduced }
 * A white-hot flash and a ground ring; then the sugar's energy breaks into blue bits, and each bit
 * turns to flame as it rises and fades away as heat: the same blue -> flame as the energy bar.
 */
export function drawFireball(ctx, c, x, y, S, k, o = {}) {
  if (k >= 1) return;
  const u = k;
  const n = Math.max(6, Math.min(16, Math.round(o.n || 12)));
  const hot = lighten(c.flame, 0.75);
  ctx.save();
  // a scorch glow on the ground, over the whole life
  const gl = ctx.createRadialGradient(x, y, 0, x, y, S * 1.6);
  gl.addColorStop(0, alpha(c.flame, 0.45 * (1 - u)));
  gl.addColorStop(1, alpha(c.flame, 0));
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.ellipse(x, y, S * 1.6, S * 0.55, 0, 0, TAU); ctx.fill();
  // the flash
  if (u < 0.22) {
    const f = 1 - u / 0.22;
    const r = S * (0.45 + 0.9 * (u / 0.22));
    const g = ctx.createRadialGradient(x, y - S * 0.2, 0, x, y - S * 0.2, r);
    g.addColorStop(0, alpha(hot, 0.95 * f));
    g.addColorStop(0.5, alpha(c.flame, 0.6 * f));
    g.addColorStop(1, alpha(c.flame, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y - S * 0.2, r, 0, TAU); ctx.fill();
  }
  // the ground ring
  if (!o.reduced && u < 0.5) {
    const q = u / 0.5;
    ctx.strokeStyle = alpha(hot, 0.85 * (1 - q));
    ctx.lineWidth = Math.max(1, S * 0.07 * (1 - q));
    ctx.beginPath(); ctx.ellipse(x, y, S * (0.3 + 2.2 * q), S * (0.1 + 0.6 * q), 0, 0, TAU); ctx.stroke();
  }
  // energy bits -> heat wisps
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const d0 = hash(i + 21) * 0.12;
    const q = Math.max(0, Math.min(1, (u - d0) / (1 - d0)));
    if (q <= 0) continue;
    const e = 1 - Math.pow(1 - q, 2);
    const side = (hash(i + 3) - 0.5) * 2;
    const hx = x + side * S * (0.2 + 1.0 * e);
    const hy = y - S * 0.6 - S * (0.6 + 1.9 * hash(i + 9)) * e;
    const toHeat = Math.min(1, Math.max(0, q - 0.08) * 3.2);
    const a = Math.min(1, q / 0.06) * Math.pow(1 - q, 1.1);
    const col = mix(c.accent, c.flame, toHeat);
    // the wisp: a wavy tail below the head, growing as the bit turns to heat
    const tail = S * 0.8 * toHeat;
    if (tail > 2) {
      ctx.beginPath();
      for (let j = 0; j <= 8; j++) {
        const f = j / 8;
        const px = hx + Math.sin(f * 5 + u * 14 + i * 1.7) * S * 0.07 * f;
        const py = hy + tail * f;
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = alpha(c.flame, 0.75 * a); ctx.lineWidth = Math.max(3, S * 0.07); ctx.stroke();
      ctx.strokeStyle = alpha(hot, 0.7 * a); ctx.lineWidth = Math.max(1.5, S * 0.025); ctx.stroke();
    }
    // the head: a blue energy bit early, a flame bead later
    const hs = S * 0.09 * (1 - 0.35 * q);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate((1 - toHeat) * (i + u * 6));
    ctx.fillStyle = alpha(col, a);
    if (toHeat < 1) { rr(ctx, -hs, -hs, hs * 2, hs * 2, hs * 0.5); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, hs, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  ctx.restore();
}

// -- The fork: doors and the root -----------------------------------------------------------

/**
 * o: { doors: { far, chute, root }, notches, grow (0..1 spring on the newest notch), t, light }
 * The far door (air, L2) and the chute (flood, L3) are shut in L1; the root door takes coins.
 */
export function drawForkDoors(ctx, c, v, o = {}) {
  const S = v.S;
  const yF = v.Y(78 * 0.6);
  const t = o.t || 0;
  // rock wall behind the fork
  const wx = v.X(45.6);
  const wall = mix(c.raised, c.wood, o.light ? 0.25 : 0.2);
  ctx.save();
  ctx.fillStyle = darken(wall, o.light ? 0.12 : 0.25);
  ctx.beginPath();
  ctx.moveTo(wx, yF);
  ctx.quadraticCurveTo(wx + S * 0.2, yF - S * 3.6, wx + S * 2.2, yF - S * 4.1);
  ctx.lineTo(v.X(52), yF - S * 4.4);
  ctx.lineTo(v.X(52), yF);
  ctx.closePath();
  ctx.fill();
  // The two shut doors are where pyruvate can go next. With oxygen: into a mitochondrion (Level 2),
  // drawn as one, with O2 bubbles. No oxygen (a flooded seed): fermentation (Level 3), a pipe
  // dripping water. Both locked in Level 1.
  const lock = (dx, dy) => {
    const lw = S * 0.2, lh = S * 0.16;
    ctx.strokeStyle = darken(c.wood, 0.3); ctx.lineWidth = Math.max(2, S * 0.035);
    ctx.beginPath(); ctx.arc(dx, dy - lh * 0.45, lw * 0.32, Math.PI, 0); ctx.stroke();
    rr(ctx, dx - lw / 2, dy - lh * 0.45, lw, lh, 3); ctx.fillStyle = c.wood; ctx.fill();
    ctx.strokeStyle = darken(c.wood, 0.45); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(dx, dy - lh * 0.45 + lh * 0.45, lh * 0.13, 0, TAU); ctx.fillStyle = darken(c.wood, 0.55); ctx.fill();
  };
  const label = (dx, top, l1, l2, col) => {
    if (o.minY != null) top = Math.max(o.minY, top);
    chip(ctx, c, l1, dx, top, { bg: mix(c.bgSurface, col, 0.3), ink: c.label, size: Math.max(11, Math.round(S * 0.14)), display: false });
    ctx.fillStyle = alpha(c.labelMuted, 0.95);
    ctx.font = font(c, 700, Math.max(10, Math.round(S * 0.12)), false);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(l2, dx, top + S * 0.15);
  };
  {
    // a mitochondrion standing on end: outer membrane, folded inner membrane
    const dx = v.X(46.6), dy = yF - S * 0.8, rx = S * 0.4, ry = S * 0.74;
    const mcol = mix(c.flame, c.raised, 0.5);
    ctx.beginPath(); ctx.ellipse(dx, dy + 4, rx, ry, 0, 0, TAU); ctx.fillStyle = darken(mcol, 0.55); ctx.fill();
    ctx.beginPath(); ctx.ellipse(dx, dy, rx, ry, 0, 0, TAU); ctx.fillStyle = mcol; ctx.fill();
    ctx.strokeStyle = darken(mcol, 0.4); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(dx, dy, rx * 0.78, ry * 0.86, 0, 0, TAU); ctx.fillStyle = darken(mcol, 0.2); ctx.fill();
    ctx.strokeStyle = lighten(mcol, 0.35); ctx.lineWidth = Math.max(2, S * 0.03);
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const yy = dy - ry * 0.62 + i * ry * 0.31;
      const sd = i % 2 ? 1 : -1;
      ctx.moveTo(dx + sd * rx * 0.78, yy);
      ctx.quadraticCurveTo(dx - sd * rx * 0.05, yy + ry * 0.05, dx - sd * rx * 0.2, yy + ry * 0.12);
    }
    ctx.stroke();
    // O2 bubbles drifting up past it (Level 3: under the flood, no oxygen, none)
    for (let i = 0; i < (o.flood ? 0 : 4); i++) {
      const ph = (t * 0.35 + i / 4) % 1;
      const bx = dx + rx * (0.9 + 0.25 * Math.sin(t * 1.3 + i * 2)) * (i % 2 ? 1 : -1);
      const by = dy + ry * 0.7 - ph * ry * 1.9;
      const br = S * (0.06 + 0.025 * (i % 2));
      ctx.globalAlpha = Math.sin(ph * Math.PI);
      ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fillStyle = alpha(c.glass, 0.35); ctx.fill();
      ctx.strokeStyle = alpha(lighten(c.glass, 0.4), 0.9); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    lock(dx, dy + ry * 0.15);
    if (o.flood) label(dx, dy - ry - S * 0.42, 'under water', 'no O\u2082 here', c.glass);
    else label(dx, dy - ry - S * 0.42, 'with O\u2082', 'Level 2', c.glass);
  }
  {
    // a pipe mouth with a grate, dripping: the flooded way
    const dx = v.X(47.9), dy = yF - S * 0.8, rx = S * 0.4, ry = S * 0.74;
    const pcol = mix(c.water, c.raised, 0.45);
    rr(ctx, dx - rx, dy - ry + 4, rx * 2, ry * 2, rx); ctx.fillStyle = darken(pcol, 0.55); ctx.fill();
    rr(ctx, dx - rx, dy - ry, rx * 2, ry * 2, rx); ctx.fillStyle = pcol; ctx.fill();
    ctx.strokeStyle = darken(pcol, 0.4); ctx.lineWidth = 3; ctx.stroke();
    rr(ctx, dx - rx * 0.72, dy - ry * 0.82, rx * 1.44, ry * 1.64, rx * 0.72); ctx.fillStyle = darken(pcol, 0.5); ctx.fill();
    // water standing in the bottom of the pipe
    ctx.save();
    rr(ctx, dx - rx * 0.72, dy - ry * 0.82, rx * 1.44, ry * 1.64, rx * 0.72); ctx.clip();
    const wl = dy + ry * 0.3 + Math.sin(t * 2) * S * 0.02;
    ctx.fillStyle = alpha(c.water, 0.75); ctx.fillRect(dx - rx, wl, rx * 2, ry);
    ctx.strokeStyle = alpha(lighten(c.water, 0.5), 0.9); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(dx - rx, wl); ctx.lineTo(dx + rx, wl); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = darken(c.wood, 0.3); ctx.lineWidth = Math.max(2, S * 0.03);
    if (!o.flood) for (const f of [-0.35, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(dx + rx * f, dy - ry * 0.8); ctx.lineTo(dx + rx * f, dy + ry * 0.8); ctx.stroke(); }
    else {
      // Level 3: the grate is open; the pipe runs down into the floor (the chute)
      rr(ctx, dx - rx * 0.62, dy + ry * 0.2, rx * 1.24, yF - dy - ry * 0.2 + 2, 4); ctx.fillStyle = pcol; ctx.fill();
      ctx.strokeStyle = darken(pcol, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = darken(pcol, 0.45); ctx.fillRect(dx - rx * 0.4, dy + ry * 0.2, rx * 0.8, yF - dy - ry * 0.2);
    }
    // drips from the lip
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.7 + i * 0.5) % 1;
      const ddx = dx + (i ? 0.22 : -0.18) * rx;
      const ddy = dy + ry + ph * S * 0.35;
      ctx.globalAlpha = 1 - ph;
      ctx.beginPath(); ctx.moveTo(ddx, ddy - S * 0.06); ctx.quadraticCurveTo(ddx + S * 0.04, ddy, ddx, ddy + S * 0.035);
      ctx.quadraticCurveTo(ddx - S * 0.04, ddy, ddx, ddy - S * 0.06);
      ctx.fillStyle = c.water; ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (o.flood) { if (o.chuteLabel !== false) label(dx, dy - ry - S * 0.42, 'fermentation', 'hands NAD+ back', c.s4); }
    else { lock(dx, dy + ry * 0.15); label(dx, dy - ry - S * 0.42, 'no O\u2082', 'Level 3', c.water); }
  }
  // the root door: a cut-away window into the soil under the fork; the root grows down in it
  const rx = v.X(49.6);
  const soilTop = yF + S * 0.12;
  const ww = S * 1.5;
  const soil = mix(darken(c.wood, 0.45), c.bgDeep, o.light ? 0.25 : 0.35);
  ctx.save();
  rr(ctx, rx - ww / 2, soilTop, ww, Math.max(10, v.bot - soilTop + 20), 12);
  ctx.fillStyle = soil; ctx.fill();
  ctx.clip();
  // soil grains and two faint strata
  for (let i = 0; i < 18; i++) {
    ctx.beginPath(); ctx.ellipse(rx - ww * 0.45 + ww * 0.9 * hash(i + 50), soilTop + S * (0.15 + 1.7 * hash(i + 60)), S * (0.03 + 0.03 * hash(i)), S * 0.025, 0, 0, TAU);
    ctx.fillStyle = alpha(lighten(soil, 0.3), 0.55); ctx.fill();
  }
  ctx.strokeStyle = alpha(darken(soil, 0.3), 0.6); ctx.lineWidth = 2;
  for (const f of [0.9, 1.6]) { ctx.beginPath(); ctx.moveTo(rx - ww, soilTop + S * f); ctx.quadraticCurveTo(rx, soilTop + S * (f + 0.12), rx + ww, soilTop + S * f); ctx.stroke(); }
  // the root: from the mouth downward, one ring per coin, tip pushing on
  const n = o.notches || 0;
  const len = S * (0.3 + 0.26 * n + 0.2 * (o.grow || 0));
  const rootCol = lighten(mix(c.wood, c.label, 0.25), 0.25);
  const sway = Math.sin(t * 1.1) * S * 0.04;
  const w0 = S * 0.16;
  ctx.beginPath();
  ctx.moveTo(rx - w0, soilTop - 2);
  ctx.bezierCurveTo(rx - w0, soilTop + len * 0.5, rx - w0 * 0.5 + sway, soilTop + len * 0.85, rx + sway, soilTop + len);
  ctx.bezierCurveTo(rx + w0 * 0.5 + sway, soilTop + len * 0.85, rx + w0, soilTop + len * 0.5, rx + w0, soilTop - 2);
  ctx.closePath();
  ctx.fillStyle = darken(rootCol, 0.3); ctx.fill();
  ctx.save(); ctx.translate(-S * 0.03, 0); ctx.fillStyle = rootCol; ctx.fill(); ctx.restore();
  for (let i = 0; i < n; i++) {
    const ny = soilTop + S * (0.22 + 0.26 * i);
    const hw = w0 * (1 - (0.26 * i * S) / Math.max(len, 1) * 0.5);
    ctx.strokeStyle = darken(rootCol, 0.35); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(rx - hw * 0.8, ny); ctx.quadraticCurveTo(rx, ny + S * 0.05, rx + hw * 0.8, ny); ctx.stroke();
    // a side rootlet per notch
    ctx.strokeStyle = alpha(rootCol, 0.9); ctx.lineWidth = 2;
    const sd = i % 2 ? 1 : -1;
    ctx.beginPath(); ctx.moveTo(rx + sd * hw * 0.8, ny + S * 0.04); ctx.quadraticCurveTo(rx + sd * S * 0.35, ny + S * 0.06, rx + sd * S * 0.45, ny + S * 0.18); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = darken(soil, 0.35); ctx.lineWidth = 3;
  rr(ctx, rx - ww / 2, soilTop, ww, Math.max(10, v.bot - soilTop + 20), 12); ctx.stroke();
  // the coin mouth on the floor, a rimmed hole above the root
  ctx.beginPath(); ctx.ellipse(rx, soilTop - S * 0.08, S * 0.36, S * 0.09, 0, 0, TAU);
  ctx.fillStyle = darken(soil, 0.5); ctx.fill();
  ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

// -- HUD -------------------------------------------------------------------------------------

/** The warmth bar: 37 at the left, the bend line marked; T drives the fill. */
export function drawWarmth(ctx, c, x, y, w, T, o = {}) {
  const lo = 37, hi = 49, bend = 43;
  const h = o.h || 16;
  const k = Math.max(0, Math.min(1, (T - lo) / (hi - lo)));
  const bk = (bend - lo) / (hi - lo);
  ctx.save();
  // thermometer bulb
  const bx = x + h * 0.55;
  ctx.beginPath(); ctx.arc(bx, y + h / 2 + 3, h * 0.78, 0, TAU); ctx.fillStyle = darken(c.flame, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(bx, y + h / 2, h * 0.78, 0, TAU); ctx.fillStyle = c.flame; ctx.fill();
  const x0 = bx + h * 0.4, ww = w - (x0 - x);
  stadium(ctx, x0, y + 3, ww, h); ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  stadium(ctx, x0, y, ww, h); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = c.stroke; ctx.lineWidth = 2; ctx.stroke();
  if (k > 0.005) {
    ctx.save();
    stadium(ctx, x0, y, ww, h); ctx.clip();
    ctx.fillStyle = k > bk ? mix(c.flame, c.bad, 0.4) : c.flame;
    ctx.fillRect(x0, y, ww * k + h * 0.2, h);
    ctx.restore();
  }
  // bend mark
  const mx = x0 + ww * bk;
  ctx.strokeStyle = c.label; ctx.lineWidth = 2.5;
  ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(mx, y - 5); ctx.lineTo(mx, y + h + 5); ctx.stroke();
  ctx.setLineDash([]);
  if (o.labels !== false) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, o.size || 12, true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('bend', mx, y + h + 6);
  }
  ctx.restore();
  return { x, y, w, h };
}

/** Purse chip: coin icon + count. Returns the coin icon centre (flights aim here). */
export function drawPurse(ctx, c, x, y, n, o = {}) {
  const size = o.size || 18;
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const txt = String(n);
  const tw = Math.max(ctx.measureText('0').width, ctx.measureText(txt).width);
  const h = size + 14, w = h + tw + 22;
  const s = o.pop ? 1 + 0.18 * o.pop : 1;
  // the empty moment (o.empty: 0..1 fading): a shake with motion, a colour pulse without
  const e = o.empty || 0;
  if (e > 0 && !o.reduced) ctx.translate(Math.sin(e * 38) * 6 * e, 0);
  ctx.translate(x + w / 2, y); ctx.scale(s, s); ctx.translate(-(x + w / 2), -y);
  stadium(ctx, x, y - h / 2 + 4, w, h); ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  stadium(ctx, x, y - h / 2, w, h); ctx.fillStyle = e > 0 ? mix(c.bgSurface, c.bad, 0.45 * e) : c.bgSurface; ctx.fill();
  if (n === 0 && o.dashEmpty) ctx.setLineDash([5, 4]);
  ctx.strokeStyle = n === 0 && o.dashEmpty ? c.bad : c.warning; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.setLineDash([]);
  drawCoin(ctx, c, x + h / 2 + 2, y, h * 0.32, {});
  ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, x + h + 6, y + 1);
  ctx.restore();
  return { x: x + h / 2 + 2, y, w, h };
}

/** Small icons for buttons: left, right, up (jump), down, pause, restart. */
export function drawGlyph(ctx, c, name, x, y, r, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = col || c.bgDeep;
  ctx.strokeStyle = col || c.bgDeep;
  ctx.lineWidth = Math.max(3, r * 0.28);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const tri = (a) => { ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(r * 0.55, 0); ctx.lineTo(-r * 0.35, -r * 0.6); ctx.lineTo(-r * 0.35, r * 0.6); ctx.closePath(); ctx.fill(); ctx.restore(); };
  if (name === 'right') tri(0);
  else if (name === 'left') tri(Math.PI);
  else if (name === 'up') tri(-Math.PI / 2);
  else if (name === 'down') tri(Math.PI / 2);
  else if (name === 'pause') { rr(ctx, -r * 0.42, -r * 0.5, r * 0.3, r, 3); ctx.fill(); rr(ctx, r * 0.12, -r * 0.5, r * 0.3, r, 3); ctx.fill(); }
  else if (name === 'restart') {
    ctx.beginPath(); ctx.arc(0, 0, r * 0.5, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
    ctx.save(); ctx.translate(Math.cos(-Math.PI * 0.35) * r * 0.5, Math.sin(-Math.PI * 0.35) * r * 0.5); ctx.rotate(Math.PI * 0.25);
    ctx.beginPath(); ctx.moveTo(r * 0.3, 0); ctx.lineTo(-r * 0.18, -r * 0.3); ctx.lineTo(-r * 0.18, r * 0.3); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

/** A round portrait badge with a rim (Ajji's cutout). */
export function drawPortrait(ctx, c, x, y, r, paint, o = {}) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 4, r, 0, TAU); ctx.fillStyle = darken(o.rim || c.stroke, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = o.bg || mix(c.bgSurface, c.s2, 0.18); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 2, 0, TAU); ctx.clip(); paint(ctx); ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = o.rim || c.stroke; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.restore();
}

/** A comic speech/thought bubble anchored to a point; returns its box. o: { side, maxW, think, size, alpha, scale, below } */
export function drawBubble(ctx, c, ax, ay, text, o = {}) {
  const size = o.size || 16;
  ctx.save();
  ctx.font = font(c, 700, size, true);
  const words = text.split(' ');
  const maxW = o.maxW || 240;
  const lines = [];
  let cur = '';
  for (const w of words) {
    const tryL = cur ? cur + ' ' + w : w;
    if (ctx.measureText(tryL).width > maxW - 28 && cur) { lines.push(cur); cur = w; } else cur = tryL;
  }
  if (cur) lines.push(cur);
  const lh = size + 4;
  const bw = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 28);
  const bh = lines.length * lh + 16;
  const side = o.side || 'right';
  const bx = side === 'right' ? ax - bw : side === 'left' ? ax : ax - bw / 2;
  const by = o.below ? ay : ay - bh / 2;
  const s = o.scale ?? 1;
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(ax, ay); ctx.scale(s, s); ctx.translate(-ax, -ay);
  // o.glass (0..1): a see-through in-game bubble; the text stays solid
  const glass = o.glass ?? 1;
  rr(ctx, bx, by + 4, bw, bh, 14);
  ctx.fillStyle = alpha(darken(c.label, 0.4), glass < 1 ? 0.16 : 0.5); ctx.fill();
  rr(ctx, bx, by, bw, bh, 14);
  ctx.fillStyle = glass < 1 ? alpha(c.label, glass) : c.label; ctx.fill();
  if (glass < 1) { ctx.strokeStyle = alpha(c.label, 0.95); ctx.lineWidth = 1.5; ctx.stroke(); }
  const tx = side === 'right' ? bx + bw : side === 'left' ? bx : ax;
  const ty = side === 'center' ? (o.below ? by : by + bh) : by + bh / 2;
  if (o.think) {
    const pts = side === 'center' ? [[0, o.below ? -8 : 8, 4.5], [0, o.below ? -17 : 17, 3]] : [[side === 'right' ? 8 : -8, 4, 4.5], [side === 'right' ? 17 : -17, 4, 3]];
    pts.forEach(([dx, dy, rad]) => { ctx.beginPath(); ctx.arc(tx + dx, ty + dy, rad, 0, TAU); ctx.fillStyle = glass < 1 ? alpha(c.label, glass) : c.label; ctx.fill(); });
  } else if (side === 'center') {
    ctx.beginPath(); ctx.moveTo(tx - 8, ty); ctx.lineTo(tx, ty + (o.below ? -12 : 12)); ctx.lineTo(tx + 8, ty); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(tx, ty - 7); ctx.lineTo(tx + (side === 'right' ? 12 : -12), ty + 2); ctx.lineTo(tx, ty + 7); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = c.bgDeep;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, bx + 14, by + 8 + lh / 2 + i * lh));
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh };
}

/** The Lens honesty card. rows: [text]. age drives the pop-in. Returns its box. */
export function drawHonesty(ctx, c, L, age, rows, o = {}) {
  ctx.fillStyle = alpha(c.bgDeep, Math.min(0.72, age * 2));
  ctx.fillRect(0, 0, L.W, L.H);
  const port = L.mode === 'port';
  const short = L.mode === 'short';
  const cw = Math.min(L.W - 28, port ? 420 : 600);
  const size = port ? 15 : short ? 15 : 17;
  ctx.font = font(c, 700, size);
  const lines = rows.map((r) => {
    const out = []; let cur = '';
    for (const w of r.split(' ')) { const tryL = cur ? cur + ' ' + w : w; if (ctx.measureText(tryL).width > cw - 90 && cur) { out.push(cur); cur = w; } else cur = tryL; }
    if (cur) out.push(cur);
    return out;
  });
  const lh = size + 5;
  const gap = short ? 8 : 14;
  const ch = (short ? 66 : 84) + lines.reduce((a, l) => a + l.length * lh + gap, 0) + (short ? 34 : 44);
  const cx = (L.W - cw) / 2, cy = Math.max(10, (L.H - ch) / 2);
  const u = Math.max(0, Math.min(1, (age - 0.05) / 0.4));
  const s = u >= 1 ? 1 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
  if (s <= 0) return null;
  ctx.save();
  ctx.translate(L.W / 2, cy + ch / 2); ctx.scale(s, s); ctx.translate(-L.W / 2, -(cy + ch / 2));
  rr(ctx, cx, cy + 6, cw, ch, 18); ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, cx, cy, cw, ch, 18); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke();
  const iy = cy + (short ? 28 : 34);
  ctx.beginPath(); ctx.arc(cx + 38, iy, 17, 0, TAU); ctx.fillStyle = c.accent; ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 35, iy - 3, 7.5, 0, TAU); ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 40, iy + 3); ctx.lineTo(cx + 46, iy + 9); ctx.stroke();
  chip(ctx, c, 'THE LENS', cx + 64, iy, { bg: c.accent, size: 16, align: 'left' });
  let yy = cy + (short ? 60 : 78);
  lines.forEach((ls, i) => {
    const ra = Math.max(0, Math.min(1, (age - 0.4 - i * 0.18) / 0.3));
    ctx.save();
    ctx.globalAlpha *= ra;
    ctx.beginPath(); ctx.arc(cx + 36, yy + lh / 2 - 2, 6, 0, TAU); ctx.fillStyle = [c.s1, c.warning, c.flame, c.accent][i % 4]; ctx.fill();
    ctx.fillStyle = c.label; ctx.font = font(c, 700, size); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ls.forEach((l, j) => ctx.fillText(l, cx + 56, yy + lh / 2 - 2 + j * lh));
    ctx.restore();
    yy += ls.length * lh + gap;
  });
  const ga = Math.max(0, Math.min(1, (age - 1.2) / 0.4));
  chip(ctx, c, o.go || 'Tap to play', L.W / 2, cy + ch - (short ? 20 : 26), { bg: c.good, size: 16, alpha: ga });
  ctx.restore();
  return { x: cx, y: cy, w: cw, h: ch };
}

// -- Teaching layer: signs, the drop ruler, the energy bar, the predict card --------------

/**
 * A world sign: a small label board on a thin post. (x, yFoot) in px: where the post
 * meets the ledge. lines: 1-2 strings. o: { col (rim), S, h (post height px), alpha, arrow }
 */
export function drawSign(ctx, c, x, yFoot, lines, o = {}) {
  const S = o.S || 100;
  const size = Math.max(11, Math.min(16, S * 0.13));
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.font = font(c, 800, size, true);
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const lh = size + (o.icons ? 8 : 3);
  const bw = tw + 20 + (o.arrow ? size + 4 : 0) + (o.icons ? size * 1.4 : 0), bh = lines.length * lh + 10;
  const post = o.h ?? S * 1.55;
  const by = yFoot - post - bh;
  // fade out under the HUD row
  if (o.yMin != null && by < o.yMin) {
    const k = Math.max(0, 1 - (o.yMin - by) / 28);
    if (k <= 0) { ctx.restore(); return null; }
    ctx.globalAlpha *= k;
  }
  const col = o.col || c.accent;
  ctx.strokeStyle = mix(col, c.bgDeep, 0.35); ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, yFoot - 2); ctx.lineTo(x, by + bh); ctx.stroke();
  // keep the board on screen (o.x0..o.x1): it slides along its top, the post still meets it
  const post0 = x;
  if (o.x1 != null) {
    const lo = (o.x0 ?? 0) + bw / 2, hi = o.x1 - bw / 2;
    const want = Math.max(lo, Math.min(hi, x));
    x = Math.max(post0 - bw / 2 + 14, Math.min(post0 + bw / 2 - 14, want));
  }
  rr(ctx, x - bw / 2, by + 3, bw, bh, 9); ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  rr(ctx, x - bw / 2, by, bw, bh, 9); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const tx = x - bw / 2 + 10 + (o.icons ? size * 1.4 : 0);
  lines.forEach((l, i) => {
    const ly = by + 5 + lh / 2 + i * lh;
    if (o.icons && o.icons[i]) drawWayIcon(ctx, c, o.icons[i], x - bw / 2 + 10 + size * 0.55, ly, size * 1.05, { ink: c.label });
    ctx.fillText(l, tx, ly);
  });
  if (o.arrow) drawGlyph(ctx, c, o.arrow, x + bw / 2 - size * 0.5 - 8, by + bh / 2, size * 0.55, col);
  ctx.restore();
  return { x: x - bw / 2, y: by, w: bw, h: bh };
}

/**
 * The drop ruler beside Kabir while he falls: measured down from the sugar's energy level
 * (his last landing). Zones: grey under 1 coin-height (too small), gold 1-3 (one ATP), flame
 * past 3 (too big). x: px of the tape; yE: px of the energy level; yNow: px of his feet;
 * ch: px per coin-height; side: +1 labels right, -1 left; a: alpha; land: result kind or null.
 */
export function drawRuler(ctx, c, x, yE, yNow, ch, o = {}) {
  const side = o.side || 1;
  const tw = Math.max(8, ch * 0.16);
  const size = Math.max(11, Math.min(15, ch * 0.2));
  const deepest = Math.max(yNow, yE + ch * 3.6);
  const zones = [
    { y0: yE, y1: yE + ch, col: mix(c.labelMuted, c.bgSurface, 0.2), label: 'too small', k: 'small' },
    { y0: yE + ch, y1: yE + ch * 3, col: c.warning, label: '1 ATP', k: 'atp' },
    { y0: yE + ch * 3, y1: deepest + ch * 0.2, col: c.flame, label: 'too big: heat', k: 'big' },
  ];
  const at = yNow - yE;
  const here = at < ch ? 'small' : at <= ch * 3 + 0.5 ? 'atp' : 'big';
  ctx.save();
  ctx.globalAlpha *= o.a ?? 1;
  // energy level line: where the sugar's energy stands
  ctx.strokeStyle = alpha(c.accent, 0.9); ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(x - side * tw * 2.2, yE); ctx.lineTo(x + side * tw * 1.5, yE); ctx.stroke();
  ctx.setLineDash([]);
  for (const z of zones) {
    const y0 = z.y0, y1 = Math.max(z.y0 + 2, z.y1);
    const on = z.k === here;
    rr(ctx, x - tw / 2, y0 + 1, tw, y1 - y0 - 2, tw / 2);
    ctx.fillStyle = on ? z.col : alpha(z.col, 0.38); ctx.fill();
    ctx.strokeStyle = darken(z.col, 0.35); ctx.lineWidth = 1.5; ctx.stroke();
    if (y1 - y0 > size * 1.4) {
      ctx.font = font(c, 800, size, true);
      ctx.textAlign = side > 0 ? 'left' : 'right'; ctx.textBaseline = 'middle';
      const ly = Math.min((y0 + y1) / 2, y0 + ch * 1.0);
      const lx = x + side * (tw / 2 + 7);
      ctx.lineWidth = 4; ctx.strokeStyle = alpha(c.bgDeep, on ? 0.85 : 0.6); ctx.lineJoin = 'round';
      ctx.strokeText(z.label, lx, ly);
      ctx.fillStyle = on ? (z.k === 'small' ? c.label : z.col) : alpha(c.label, 0.6);
      ctx.fillText(z.label, lx, ly);
    }
  }
  // marker: how far he has dropped so far
  ctx.fillStyle = c.label;
  ctx.beginPath();
  ctx.moveTo(x - side * tw * 0.7, yNow);
  ctx.lineTo(x - side * (tw * 0.7 + 10), yNow - 7);
  ctx.lineTo(x - side * (tw * 0.7 + 10), yNow + 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

/**
 * The live energy bar (HUD): the sugar's energy above the cavern floor, split into still
 * in the sugar (blue, bottom), caught as ATP (gold) and heat (flame). The floor is a cut:
 * "+N below" is the energy pyruvate keeps (Level 2). box: { x, y, w, h }.
 * e: { left, caught, heat, scale, below, pulse: { left, caught, heat } (0..1) }
 */
export function drawEnergyBar(ctx, c, box, e, o = {}) {
  const { x, y, w, h } = box;
  const size = o.size || 12;
  ctx.save();
  // panel
  const pw = w + 26, px = x - 13;
  const ph = h + size * 3 + 42;
  rr(ctx, px, y - size - 14 + 3, pw, ph, 12); ctx.fillStyle = alpha(darken(c.bgSurface, 0.35), 0.8); ctx.fill();
  rr(ctx, px, y - size - 14, pw, ph, 12); ctx.fillStyle = alpha(c.bgSurface, 0.9); ctx.fill();
  ctx.strokeStyle = c.stroke; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = font(c, 800, size, true);
  ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('energy', x + w / 2, y - size / 2 - 5);
  // the bar
  rr(ctx, x, y, w, h, 7); ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.45); ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, 7); ctx.clip();
  const segs = [
    { k: 'product', n: e.product || 0, col: mix(c.s4, c.warning, 0.15) },   // Level 3: left in the ethanol
    { k: 'left', n: e.left, col: mix(c.accent, c.bgSurface, 0.2) },
    { k: 'caught', n: e.caught, col: c.warning },
    { k: 'heat', n: e.heat, col: c.flame },
  ];
  let yy = y + h;
  const marks = [];
  for (const s of segs) {
    const hh = Math.max(0, (s.n / e.scale) * h);
    if (hh <= 0.3) continue;
    yy -= hh;
    ctx.fillStyle = s.col; ctx.fillRect(x, yy, w, hh);
    ctx.fillStyle = alpha(lighten(s.col, 0.5), 0.5); ctx.fillRect(x + 2, yy, 3, hh);
    const p = e.pulse?.[s.k] || 0;
    if (p > 0) { ctx.fillStyle = alpha(c.label, 0.5 * p); ctx.fillRect(x, yy, w, hh); }
    ctx.fillStyle = alpha(darken(s.col, 0.4), 0.9); ctx.fillRect(x, yy, w, 1.5);
    marks.push({ ...s, y: yy + hh / 2, hh });
  }
  ctx.restore();
  rr(ctx, x, y, w, h, 7); ctx.strokeStyle = c.stroke; ctx.lineWidth = 2; ctx.stroke();
  // numbers inside tall segments
  ctx.font = font(c, 900, size, true);
  for (const m of marks) {
    if (m.hh < size + 4) continue;
    ctx.fillStyle = m.k === 'left' || m.k === 'product' ? c.bgDeep : darken(m.col, 0.62);
    ctx.fillText(fmt(m.n), x + w / 2, m.y + 1);
  }
  // the cut at the floor + what is still below
  const zy = y + h + 6;
  if (!(e.below > 0)) { ctx.restore(); return { x: px, y: y - size - 14, w: pw, h: ph }; }
  ctx.strokeStyle = mix(c.accent, c.bgSurface, 0.2); ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) ctx.lineTo(x + (w * i) / 4, zy + (i % 2 ? 4 : 0));
  ctx.stroke();
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, size - 1, true);
  ctx.fillText('+' + fmt(e.below), x + w / 2, zy + size + 2);
  ctx.fillText('below', x + w / 2, zy + size * 2 + 4);
  ctx.restore();
  return { x: px, y: y - size - 14, w: pw, h: ph };
}

/** A pictogram for the three ways (the predict card and the notebook). kind: big | tiny | cell */
export function drawWayIcon(ctx, c, kind, x, y, s, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  const ink = o.ink || c.label;
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = Math.max(2.5, s * 0.07); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const L = -s * 0.5, R = s * 0.5, T = -s * 0.42, B = s * 0.42;
  if (kind === 'big') {
    ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L + s * 0.32, T); ctx.lineTo(L + s * 0.32, B); ctx.lineTo(R, B); ctx.stroke();
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(L + s * 0.5, T + s * 0.05); ctx.lineTo(L + s * 0.5, B - s * 0.14); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(L + s * 0.5 - s * 0.08, B - s * 0.24); ctx.lineTo(L + s * 0.5, B - s * 0.12); ctx.lineTo(L + s * 0.5 + s * 0.08, B - s * 0.24); ctx.stroke();
  } else {
    const n = kind === 'tiny' ? 9 : 3;
    ctx.beginPath(); ctx.moveTo(L, T);
    for (let i = 0; i < n; i++) {
      const x0 = L + ((i + 1) / (n + 0.4)) * s;
      const y1 = T + ((i + 1) / n) * (B - T);
      ctx.lineTo(x0, T + (i / n) * (B - T)); ctx.lineTo(x0, y1);
    }
    ctx.lineTo(R, B); ctx.stroke();
  }
  ctx.restore();
}

export const WAYS = [
  { k: 'big', label: 'One big drop', key: '1' },
  { k: 'tiny', label: 'Many tiny steps', key: '2' },
  { k: 'cell', label: 'A few medium steps', key: '3' },
];

/**
 * Ajji's question before the run: which way gets the most ATP out of one sugar?
 * paintAjji(ctx, x, y, r) draws her portrait. sel: index or null. Returns { opts: [box] }.
 */
export function drawPredict(ctx, c, L, age, sel, paintAjji, o = {}) {
  ctx.fillStyle = alpha(c.bgDeep, Math.min(0.72, 0.5 + age * 2));
  ctx.fillRect(0, 0, L.W, L.H);
  const port = L.mode === 'port', short = L.mode === 'short';
  const cw = Math.min(L.W - 24, port ? 420 : 640);
  const qs = port ? 17 : short ? 17 : 20;
  const optH = port ? 74 : short ? 112 : 140;
  const head = short ? 70 : 92;
  const ch = head + (port ? optH * 3 + 20 : optH) + (short ? 54 : 70);
  const cx = (L.W - cw) / 2, cy = Math.max(8, (L.H - ch) / 2);
  const u = Math.max(0, Math.min(1, age / 0.35));
  const s = u >= 1 ? 1 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
  const out = { opts: [] };
  ctx.save();
  ctx.translate(L.W / 2, cy + ch / 2); ctx.scale(s, s); ctx.translate(-L.W / 2, -(cy + ch / 2));
  rr(ctx, cx, cy + 6, cw, ch, 18); ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, cx, cy, cw, ch, 18); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = c.s4; ctx.lineWidth = 3; ctx.stroke();
  const pr = short ? 26 : 32;
  paintAjji(ctx, cx + 18 + pr, cy + 16 + pr, pr);
  ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const tx = cx + 36 + pr * 2, tw = cw - (tx - cx) - 16;
  ctx.font = font(c, 800, qs, true);
  const q = o.question || 'Ajji asks: which way gets the most ATP out of one sugar?';
  const ways = o.ways || WAYS, icon = o.icon || drawWayIcon;
  const lines = wrap(ctx, q, tw);
  lines.forEach((l, i) => ctx.fillText(l, tx, cy + 16 + pr - (lines.length - 1) * (qs + 3) / 2 + i * (qs + 3)));
  const oy = cy + head;
  ways.forEach((w, i) => {
    let bx, by, bw, bh;
    if (port) { bx = cx + 16; bw = cw - 32; bh = optH - 10; by = oy + i * optH; }
    else { const gap = 12; bw = (cw - 32 - gap * 2) / 3; bx = cx + 16 + i * (bw + gap); by = oy; bh = optH - 6; }
    const on = sel === i;
    rr(ctx, bx, by + 4, bw, bh, 14); ctx.fillStyle = darken(c.raised, 0.35); ctx.fill();
    rr(ctx, bx, by + (on ? 2 : 0), bw, bh, 14); ctx.fillStyle = on ? mix(c.raised, c.s4, 0.35) : c.raised; ctx.fill();
    ctx.strokeStyle = on ? c.s4 : c.stroke; ctx.lineWidth = on ? 3.5 : 2; ctx.stroke();
    const is = port ? bh * 0.62 : Math.min(bh * 0.48, bw * 0.4);
    ctx.fillStyle = c.label; ctx.font = font(c, 800, port ? 17 : short ? 15 : 17, true);
    if (port) {
      icon(ctx, c, w.k, bx + 16 + is / 2, by + bh / 2, is);
      ctx.textAlign = 'left';
      ctx.fillText(w.label, bx + 32 + is, by + bh / 2 + 1);
    } else {
      icon(ctx, c, w.k, bx + bw / 2, by + 12 + is / 2, is);
      ctx.textAlign = 'center';
      ctx.fillText(w.label, bx + bw / 2, by + bh - (short ? 16 : 20));
    }
    if (o.keys) {
      ctx.font = font(c, 800, 12, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'right';
      ctx.fillText(w.key, bx + bw - 10, by + 14);
    }
    out.opts.push({ x: bx, y: by, w: bw, h: bh });
  });
  ctx.font = font(c, 700, port ? 14 : 15, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center';
  ctx.fillText(o.foot || 'Pick one. Then test all three in the cavern.', L.W / 2, cy + ch - (short ? 22 : 28));
  ctx.restore();
  return out;
}

function wrap(ctx, text, maxW) {
  const out = []; let cur = '';
  for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur);
  return out;
}

/**
 * The end card: stars, the energy bar of this run (caught | heat | left in pyruvate) with
 * numbers, then the notebook (the three ways side by side) and what it shows.
 * box: { x, y, w, h }. r: { stars, caught, heat, left, start, spent, net, way, book: { big, tiny, cell },
 * guess, lesson }. Returns { again } chip box. cardH(mode, w) gives the height it needs.
 */
export function endCardHeight(mode, w) {
  return mode === 'short' ? 292 : mode === 'port' ? 372 : 342;
}

export function drawEndCard(ctx, c, box, r, age, t, o = {}) {
  const { x, y, w, h } = box;
  const short = o.mode === 'short', port = o.mode === 'port';
  const u = Math.max(0, Math.min(1, age / 0.45));
  const s = u >= 1 ? 1 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
  const out = {};
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(s, s); ctx.translate(-(x + w / 2), -(y + h / 2));
  rr(ctx, x, y + 6, w, h, 20); ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, x, y, w, h, 20); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.stroke();
  const small = w < 400;
  const fs = small || short ? 13 : 15;
  // header: this way's name + stars
  const sr = short ? 15 : 18;
  const way = WAYS.find((q) => q.k === r.way);
  ctx.font = font(c, 900, short ? 17 : 19, true); ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const hy = y + (short ? 24 : 30);
  ctx.fillText(way ? way.label : '', x + 22, hy);
  for (let i = 0; i < 3; i++) {
    const on = i < r.stars;
    const ia = Math.max(0, Math.min(1, (age - 0.35 - i * 0.25) / 0.25));
    const sc = on ? (ia < 1 ? 0.4 + 0.6 * ia : 1) : 1;
    const sx = x + w - 22 - sr - (2 - i) * sr * 2.3, sy = hy;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(sc, sc);
    star(ctx, 0, 3, sr, darken(on ? c.warning : c.stroke, 0.4));
    star(ctx, 0, 0, sr, on && ia > 0 ? c.warning : mix(c.stroke, c.bgSurface, 0.4));
    ctx.restore();
  }
  // this run's bar
  const bx = x + 22, bw = w - 44;
  const by = hy + (short ? 22 : 28);
  const bh = short ? 20 : 24;
  const total = r.start + r.spent;
  const segs = [
    { k: r.caught, col: c.warning, label: 'caught as ATP', n: r.caught },
    { k: r.heat, col: c.flame, label: 'heat', n: r.heat },
    { k: r.left, col: mix(c.accent, c.bgSurface, 0.45), label: 'left in pyruvate', n: r.left },
  ];
  const grow = Math.max(0, Math.min(1, (age - 0.7) / 0.8));
  bar(ctx, c, bx, by, bw, bh, segs, total, grow);
  ctx.font = font(c, 800, fs);
  ctx.textBaseline = 'middle';
  const ly = by + bh + (short ? 14 : 18);
  const items = segs.map((sg) => ({ ...sg, txt: sg.label + ' ' + fmt(sg.n) }));
  const widths = items.map((it) => ctx.measureText(it.txt).width + 22);
  const rowW = widths.reduce((a, b) => a + b, 0) + 10 * (items.length - 1);
  const ga = Math.max(0, Math.min(1, (age - 1.2) / 0.3));
  ctx.save();
  ctx.globalAlpha *= ga;
  let ny;
  if (rowW <= bw) {
    let lx = x + (w - rowW) / 2;
    items.forEach((it, i) => { legend(ctx, c, it, lx, ly, fs); lx += widths[i] + 10; });
    ny = ly + fs + 10;
  } else {
    // two rows: the first two, then the third
    const w2 = widths[0] + widths[1] + 10;
    let lx = x + (w - w2) / 2;
    legend(ctx, c, items[0], lx, ly, fs); legend(ctx, c, items[1], lx + widths[0] + 10, ly, fs);
    legend(ctx, c, items[2], x + (w - widths[2]) / 2, ly + fs + 8, fs);
    ny = ly + 2 * (fs + 8) + 2;
  }
  ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center';
  ctx.font = font(c, 800, fs, true);
  ctx.fillText('ATP: spent ' + r.spent + ', caught ' + r.caught + ', net ' + (r.net > 0 ? '+' : '') + r.net, x + w / 2, ny);
  ctx.restore();
  // the notebook: the three ways
  const na = Math.max(0, Math.min(1, (age - 1.5) / 0.35));
  const ty0 = ny + (short ? 14 : 20);
  ctx.save();
  ctx.globalAlpha *= na;
  ctx.font = font(c, 900, fs, true); ctx.fillStyle = c.label; ctx.textAlign = 'left';
  ctx.fillText('Notebook', bx, ty0);
  if (r.stickers && r.stickers.length) out.stickers = drawStickerRow(ctx, c, bx + bw, ty0 - fs * 0.35, r.stickers, { r: short ? 9 : 10, size: fs - 2 });
  const gap = 8, sw = (bw - gap * 2) / 3, sh = short ? 58 : port ? 74 : 70;
  const sy = ty0 + (short ? 12 : 14);
  WAYS.forEach((wq, i) => {
    const rec = r.book[wq.k];
    const sx = bx + i * (sw + gap);
    const cur = wq.k === r.way;
    rr(ctx, sx, sy, sw, sh, 10);
    ctx.fillStyle = rec ? (cur ? mix(c.raised, c.warning, 0.18) : c.raised) : mix(c.bgSurface, c.bgDeep, 0.25); ctx.fill();
    ctx.strokeStyle = cur ? c.warning : c.stroke; ctx.lineWidth = cur ? 2.5 : 1.5; ctx.setLineDash(rec ? [] : [5, 4]); ctx.stroke(); ctx.setLineDash([]);
    const is = short ? 20 : 24;
    drawWayIcon(ctx, c, wq.k, sx + 10 + is / 2, sy + 8 + is / 2, is, { ink: rec ? c.label : c.labelMuted });
    ctx.textAlign = 'left'; ctx.font = font(c, 800, fs - 1, true); ctx.fillStyle = rec ? c.label : c.labelMuted;
    const name = wq.k === 'big' ? 'Big drop' : wq.k === 'tiny' ? 'Tiny steps' : 'Medium steps';
    ctx.fillText(name, sx + 16 + is, sy + 8 + is / 2);
    if (rec) {
      // a mini bar: caught | heat, of this way's best run
      const mx = sx + 10, mw = sw - 20, my = sy + sh - (short ? 18 : 22), mh = short ? 9 : 11;
      bar(ctx, c, mx, my, mw, mh, [{ k: rec.caught, col: c.warning }, { k: rec.heat, col: c.flame }], Math.max(1, rec.caught + rec.heat), 1);
      ctx.font = font(c, 800, fs - 1, true); ctx.fillStyle = rec.net > 0 ? c.good : c.labelMuted; ctx.textAlign = 'right';
      ctx.fillText('net ' + (rec.net > 0 ? '+' : '') + rec.net, sx + sw - 8, my - (short ? 9 : 11));
    } else {
      ctx.font = font(c, 700, fs - 2, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left';
      ctx.fillText(wq.k === 'big' ? 'try: the hole' : wq.k === 'tiny' ? 'try: see-through floor' : 'try: the ledges', sx + 10, sy + sh - (short ? 14 : 17));
    }
  });
  // what the notebook shows
  const my = sy + sh + (short ? 16 : 22);
  ctx.textAlign = 'center'; ctx.fillStyle = c.label; ctx.font = font(c, 800, fs, true);
  const msg = wrap(ctx, r.lesson || '', bw);
  msg.slice(0, 3).forEach((l, i) => ctx.fillText(l, x + w / 2, my + i * (fs + 5)));
  ctx.restore();
  const ca = Math.max(0, Math.min(1, (age - 1.8) / 0.3));
  out.again = chip(ctx, c, 'Again', x + w / 2 + (o.againDx || 0), y + h - (short ? 24 : 28), { bg: c.good, size: short ? 15 : 17, alpha: ca });
  ctx.restore();
  return out;
}

function bar(ctx, c, bx, by, bw, bh, segs, total, grow) {
  rr(ctx, bx, by + 3, bw, bh, bh / 2); ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, bx, by, bw, bh, bh / 2); ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5); ctx.fill();
  ctx.save();
  rr(ctx, bx, by, bw, bh, bh / 2); ctx.clip();
  const minW = 6;
  const wid = segs.map((sg) => (sg.k > 0 ? Math.max(minW, (sg.k / total) * bw) : 0));
  const extra = wid.reduce((a, b) => a + b, 0) - bw;
  if (extra > 0) { const last = wid.length - 1; wid[last] = Math.max(0, wid[last] - extra); }
  let xx = bx;
  segs.forEach((sg, i) => {
    const ww = wid[i] * grow;
    if (ww <= 0) return;
    ctx.fillStyle = sg.col; ctx.fillRect(xx, by, ww, bh);
    ctx.fillStyle = alpha(lighten(sg.col, 0.5), 0.45); ctx.fillRect(xx, by + 2, ww, Math.max(2, bh * 0.15));
    xx += ww;
  });
  ctx.restore();
  ctx.strokeStyle = c.stroke; ctx.lineWidth = 1.5; rr(ctx, bx, by, bw, bh, bh / 2); ctx.stroke();
}

function fmt(n) { return Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1); }

function legend(ctx, c, it, x, y, fs) {
  ctx.beginPath(); ctx.arc(x + 7, y, 7, 0, TAU); ctx.fillStyle = it.col; ctx.fill();
  ctx.strokeStyle = darken(it.col, 0.35); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.font = font(c, 800, fs);
  ctx.fillText(it.txt, x + 20, y + 1);
}

function star(ctx, x, y, r, col) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * TAU;
    const rad = i % 2 ? r * 0.48 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fillStyle = col; ctx.fill();
}

export { sparkle };

// -- P-126: Level 1 story objects (spec 4, 5) -----------------------------------------------

function ptag(ctx, c, x, y, r, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c.warning; ctx.fill();
  ctx.strokeStyle = darken(c.warning, 0.5); ctx.lineWidth = Math.max(1.5, r * 0.18); ctx.stroke();
  ctx.fillStyle = c.bgDeep; ctx.font = font(c, 900, Math.round(r * 1.25), true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('P', x, y + r * 0.08);
  ctx.restore();
}

/**
 * The split lock: a stone cradle on the split ledge with two P keyholes. o.lit = [age|null,
 * age|null] since each P dropped in; o.open once the orb has split.
 */
export function drawSplitLock(ctx, c, v, x, yTop, t, o = {}) {
  const S = v.S, cx = v.X(x), by = v.Y(yTop);
  const w = S * 0.95, h = S * 0.36;
  const stone = mix(c.s5, c.raised, 0.55), rim = darken(stone, 0.5);
  const lit = o.lit || [null, null];
  const n = lit.filter((q) => q != null && q > 0.45).length;
  ctx.save();
  const half = (side) => {
    ctx.save();
    const tilt = o.open ? side * 0.16 : 0;
    ctx.translate(cx + side * w * 0.02, by); ctx.rotate(tilt); ctx.translate(-cx, -by);
    ctx.beginPath();
    if (side < 0) { ctx.moveTo(cx, by); ctx.lineTo(cx - w * 0.42, by); ctx.lineTo(cx - w * 0.5, by - h); ctx.quadraticCurveTo(cx - w * 0.25, by - h * 0.55, cx, by - h * 0.5); }
    else { ctx.moveTo(cx, by); ctx.lineTo(cx + w * 0.42, by); ctx.lineTo(cx + w * 0.5, by - h); ctx.quadraticCurveTo(cx + w * 0.25, by - h * 0.55, cx, by - h * 0.5); }
    ctx.closePath();
    ctx.fillStyle = stone; ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  };
  // a soft glow under the cradle once both P are in
  if (n === 2 && !o.open) {
    const g = ctx.createRadialGradient(cx, by - h * 0.6, 2, cx, by - h * 0.6, w * 0.8);
    g.addColorStop(0, alpha(c.warning, 0.35)); g.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = g; ctx.fillRect(cx - w, by - h * 2, w * 2, h * 2.5);
  }
  half(-1); half(1);
  if (!o.open) { ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx, by - h * 0.5); ctx.strokeStyle = alpha(rim, n === 2 ? 0.95 : 0.5); ctx.lineWidth = 2; ctx.stroke(); }
  // the two keyholes
  [-1, 1].forEach((side, i) => {
    const kx = cx + side * w * 0.25, ky = by - h * 0.42;
    const r = S * 0.085;
    const a = lit[i];
    ctx.beginPath(); ctx.arc(kx, ky, r * 1.12, 0, TAU); ctx.fillStyle = darken(stone, 0.55); ctx.fill();
    if (a == null) {
      ctx.save(); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(kx, ky, r * 0.85, 0, TAU); ctx.strokeStyle = alpha(c.warning, 0.55); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
      ctx.fillStyle = alpha(c.warning, 0.45); ctx.font = font(c, 900, Math.round(r * 1.1), true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('P', kx, ky + 1);
    } else {
      const u = o.reduced ? 1 : Math.min(1, a / 0.45);
      const fy = ky - S * 1.3 * (1 - u * u);
      if (u >= 1) {
        const pulse = o.reduced ? 0.6 : 0.6 + 0.4 * Math.max(0, 1 - (a - 0.45) / 0.6);
        const g = ctx.createRadialGradient(kx, ky, 1, kx, ky, r * 3);
        g.addColorStop(0, alpha(c.warning, 0.55 * pulse)); g.addColorStop(1, alpha(c.warning, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(kx, ky, r * 3, 0, TAU); ctx.fill();
      }
      ptag(ctx, c, kx, fy, r);
    }
  });
  ctx.restore();
}

/** The Lens spot glint: a tiny brass Lens with a twinkle (a = 0..1 brightness). */
export function drawGlint(ctx, c, x, y, r, a, t) {
  const brass = mix(c.warning, c.wood, 0.3);
  ctx.save();
  ctx.globalAlpha *= Math.max(0.2, a);
  ctx.beginPath(); ctx.moveTo(x + r * 0.62, y + r * 0.62); ctx.lineTo(x + r * 1.35, y + r * 1.35);
  ctx.strokeStyle = darken(brass, 0.4); ctx.lineWidth = Math.max(3, r * 0.32); ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = alpha(c.glass, 0.45); ctx.fill();
  ctx.strokeStyle = brass; ctx.lineWidth = Math.max(2.5, r * 0.26); ctx.stroke();
  // the twinkle
  const s = r * (0.7 + 0.5 * a);
  ctx.translate(x - r * 0.35, y - r * 0.35);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? s * 0.22 : s; const an = i * Math.PI / 4; ctx.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2); }
  ctx.closePath(); ctx.fillStyle = alpha(lighten(c.warning, 0.6), a); ctx.fill();
  ctx.restore();
}

function hexagon(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const a = rot + i * Math.PI / 3; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  ctx.closePath();
}

/**
 * The Lens spot inset (play paused): hexokinase's two lobes close on the sugar, a P joins.
 * o: { reduced, sticker (text, first find only), keys, mode }.
 */
export function drawLensInset(ctx, c, L, age, o = {}) {
  const R = o.reduced;
  const u = (a, b) => (R ? 1 : Math.max(0, Math.min(1, (age - a) / (b - a))));
  const sm = (q) => q * q * (3 - 2 * q);
  ctx.save();
  ctx.fillStyle = alpha(c.bgDeep, 0.7 * (R ? 1 : Math.min(1, age / 0.25)));
  ctx.fillRect(0, 0, L.W, L.H);
  const port = L.mode === 'port';
  const short = L.mode === 'short';
  const rad = Math.min(L.W * (port ? 0.4 : 0.22), L.H * (port ? 0.24 : short ? 0.2 : 0.25));
  const cx = L.W / 2, cy = port ? L.H * 0.34 : short ? L.H * 0.27 : L.H * 0.36;
  const grow = R ? 1 : sm(Math.min(1, age / 0.35));
  ctx.translate(cx, cy); ctx.scale(grow, grow); ctx.translate(-cx, -cy);
  // inside the Lens
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.18); ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  ctx.fillStyle = alpha(c.label, 0.06);
  for (let i = 0; i < 40; i++) { const a = i * 2.4, d = rad * ((i * 37) % 100) / 100; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3 + (i % 4), 0, TAU); ctx.fill(); }
  // the enzyme: two lobes hinged at the bottom, open -> closed around the sugar
  const close = sm(u(0.9, 1.7));
  const hy = cy + rad * 0.55, lobe = rad * 0.62;
  const enz = mix(c.s1, c.bgSurface, 0.1);
  [-1, 1].forEach((side) => {
    const ang = side * (0.62 * (1 - close) + 0.04);
    ctx.save();
    ctx.translate(cx, hy); ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * lobe * 0.95, -lobe * 0.05, side * lobe * 1.0, -lobe * 1.05, side * lobe * 0.18, -lobe * 1.18);
    ctx.quadraticCurveTo(side * lobe * 0.5, -lobe * 0.72, side * lobe * 0.12, -lobe * 0.28);
    ctx.closePath();
    ctx.fillStyle = side < 0 ? enz : darken(enz, 0.12); ctx.fill();
    ctx.strokeStyle = darken(c.s1, 0.5); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  });
  // the sugar drifts in, then sits in the pocket
  const inU = sm(u(0.2, 0.9));
  const sx = cx + rad * 0.95 * (1 - inU), sy = hy - lobe * 0.62 - rad * 0.25 * (1 - inU);
  const sr = rad * 0.17;
  hexagon(ctx, sx, sy, sr, 0.3 * (1 - inU));
  ctx.fillStyle = c.accent; ctx.fill(); ctx.strokeStyle = darken(c.accent, 0.5); ctx.lineWidth = 3; ctx.stroke();
  // the P joins (from the ATP, top left)
  const pU = sm(u(1.8, 2.4));
  if (pU > 0) {
    const px = cx - rad * 0.75 + (sx + sr * 0.9 - (cx - rad * 0.75)) * pU, py = cy - rad * 0.7 + (sy - sr * 0.9 - (cy - rad * 0.7)) * pU;
    ptag(ctx, c, px, py, rad * 0.09);
  }
  if (u(2.4, 2.9) > 0) {
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr * 2.6);
    g.addColorStop(0, alpha(c.warning, 0.4 * u(2.4, 2.9))); g.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, sr * 2.6, 0, TAU); ctx.fill();
  }
  // small labels
  ctx.font = font(c, 800, 13); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText('enzyme', cx, hy + rad * 0.27);
  if (inU >= 1) ctx.fillText('sugar', sx, sy + (close > 0.5 ? -lobe * 0.75 : sr + 14));
  ctx.restore();
  // the brass rim
  const brass = mix(c.warning, c.wood, 0.3);
  ctx.beginPath(); ctx.arc(cx, cy, rad + 5, 0, TAU); ctx.strokeStyle = darken(brass, 0.5); ctx.lineWidth = 14; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, rad + 5, 0, TAU); ctx.strokeStyle = brass; ctx.lineWidth = 9; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, rad + 5, -2.5, -1.5); ctx.strokeStyle = lighten(brass, 0.5); ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  // the tag + the sticker under the Lens
  let y = cy + rad * grow + 32;
  const ta = u(0.3, 0.6);
  if (ta > 0) chip(ctx, c, 'Lens spot: the enzyme closes on the sugar', cx, y, { bg: c.warning, size: port ? 14 : 16, alpha: ta });
  y += 28;
  if (o.sticker) {
    const st = R ? 1 : u(2.6, 2.9);
    if (st > 0) {
      const sc = R ? 1 : 1.5 - 0.5 * st;
      ctx.save();
      ctx.globalAlpha *= st;
      ctx.translate(cx, y + 18); ctx.scale(sc, sc); ctx.rotate(-0.04); ctx.translate(-cx, -(y + 18));
      ctx.font = font(c, 800, port ? 14 : 15, true);
      const tw = Math.min(L.W - 60, ctx.measureText(o.sticker).width + 70);
      rr(ctx, cx - tw / 2, y, tw, 36, 18); ctx.fillStyle = c.bgSurface; ctx.fill();
      ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = c.warning; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
      drawStickerBadge(ctx, c, cx - tw / 2 + 20, y + 18, 12);
      ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(o.sticker, cx - tw / 2 + 40, y + 19);
      ctx.restore();
    }
    y += 36;
  }
  y += 22;
  if (age > 0.8 || R) {
    ctx.font = font(c, 700, 13); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.keys ? 'Space to go on' : 'Tap to go on', cx, Math.min(L.H - 16, y));
  }
}

/** A found sticker: a small brass Lens badge. */
export function drawStickerBadge(ctx, c, x, y, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c.warning; ctx.fill();
  ctx.strokeStyle = darken(c.warning, 0.5); ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.12, y - r * 0.12, r * 0.45, 0, TAU); ctx.strokeStyle = c.bgDeep; ctx.lineWidth = Math.max(1.5, r * 0.16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + r * 0.2, y + r * 0.2); ctx.lineTo(x + r * 0.52, y + r * 0.52); ctx.stroke();
  ctx.restore();
}

/** The notebook's sticker row, right-aligned at x: "Stickers n/m" + slots. Returns hit boxes. */
export function drawStickerRow(ctx, c, x, y, slots, o = {}) {
  const r = o.r || 10, fs = o.size || 13;
  const out = [];
  ctx.save();
  let sx = x - r;
  for (let i = slots.length - 1; i >= 0; i--) {
    const s = slots[i];
    if (s.found) drawStickerBadge(ctx, c, sx, y, r);
    else {
      ctx.save(); ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.arc(sx, y, r, 0, TAU); ctx.strokeStyle = alpha(c.label, 0.6); ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore();
      ctx.fillStyle = alpha(c.label, 0.7); ctx.font = font(c, 900, Math.round(r * 1.2), true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', sx, y + 1);
    }
    out.unshift({ id: s.id, found: !!s.found, x: sx, y, r });
    sx -= r * 2 + 6;
  }
  const n = slots.filter((s) => s.found).length;
  ctx.font = font(c, 800, fs); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillText('Stickers ' + n + '/' + slots.length, sx + r - 4, y + 1);
  ctx.restore();
  return out;
}
