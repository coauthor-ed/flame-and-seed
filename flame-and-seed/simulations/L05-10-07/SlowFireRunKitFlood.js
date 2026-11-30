/**
 * SlowFireRunKitFlood - drawing only for Level 3 of SlowFireRun.js (The Slow Fire, no oxygen).
 * Same rules as SlowFireRunKit.js: no state, tokens only (StoryKit palette c), no hex.
 * Distinct parts: flood water `water`, satchels s5 (purple), step-6 enzyme s1 (the enzyme blue),
 * bottle glass + s4 fill (the product, ethanol), next-sugar beam accent.
 *
 *   drawFloodBack(ctx, c, v, t, o)      the drowned far cavern under the water line (behind ledges)
 *   drawFloodFront(ctx, c, v, t, o)     the water body in front of Kabir: surface, light shafts, bubbles
 *   drawRack(ctx, c, v, x, yKH, o)      the satchel rack on the split ledge
 *   drawStep6(ctx, c, v, x, yKH, t, o)  the step-6 enzyme arch (fills satchels; jams when they are full)
 *   drawVat(ctx, c, v, vat, chute, o)   the chute mouth in the fork floor and the pit below it
 *   drawBottle(ctx, c, x, y, s, fill, t, o)  a glass bottle; fill 0..1, lit when full
 *   drawLensBeam(ctx, c, v, x, yKH, t, o)    the next-sugar beam at the end of the fork
 *   WAYS3, drawFloodIcon                the predict card for Level 3
 *   endCard3Height, drawEndCard3        the Level 3 end card (notebook page 3: the laps)
 * P-128 (story spec 3-5):
 *   drawStoreSugars(ctx, c, v, x, yKH, n, t)   the sugars still waiting in the store (one leaves per lap)
 *   drawSprintDoor(ctx, c, v, d, vat, t, o)    Kabir's sprint: a shoe door in the fork floor over a muscle pit
 *   drawVatBubble(ctx, c, x, y, r, o)          a CO2 bubble from the ethanol vat (catchable)
 *   drawRipple(ctx, c, x, y, w, t, o)          wading rings at the water line
 *   drawRootMeter(ctx, c, x, y, o)             HUD: root icon + 6 notches ("Root 4/6"), stalled look
 *   drawBatterInset(ctx, c, L, age, o)         the Lens window: Ajji's idli batter rising with CO2
 *   lactateCol(c)                              the lactate bottle colour (muscle red, not the ethanol pink)
 * P-130 (goal + lesson made obvious):
 *   drawGoalCard(ctx, c, L, age, o)            the goal, once after the predict card (2 lines + the chain)
 *   drawHeroGauge(ctx, c, cx, cy, o)           HUD top centre: "Root needs ATP" notches + the 2 satchels
 *   drawJamLabel(ctx, c, x, y, S, a)           "No empty satchels: step 6 stops" at the jaws
 */
import { alpha, mix, darken, lighten, font, rr } from '../shared/StoryKit.js';
import { chip } from '../shared/FlagshipKit.js';
import { drawCoin, drawSatchel, drawOrb } from './SlowFireRunKit.js';
import { cardBar, cardLegend, cardStar, cardWrap, cardFmt, drawMoreIcon } from './SlowFireRunKitDeep.js';
import { drawCO2 } from './SlowFireRunKitDeep.js';
import { drawStickerRow, drawStickerBadge, drawGlyph } from './SlowFireRunKit.js';

const TAU = Math.PI * 2;
const CH = 0.6;
function hash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

// -- The flood --------------------------------------------------------------------------

/** Behind the ledges: the far cavern below the water line goes dim and blue. o: { line (ch), light } */
export function drawFloodBack(ctx, c, v, t, o = {}) {
  const wy = v.Y(o.line * CH);
  if (wy >= v.bot) return;
  ctx.save();
  ctx.fillStyle = alpha(mix(c.water, c.bgDeep, o.light ? 0.25 : 0.55), o.light ? 0.3 : 0.42);
  ctx.fillRect(0, Math.max(v.top, wy), v.W, v.bot - Math.max(v.top, wy));
  ctx.restore();
  void t;
}

/**
 * In front of Kabir: the water itself. A pale body, a moving surface line with a bright lip,
 * slanted drowned light from the surface, and bubbles rising from the floor. o: { line, light, reduced }
 */
export function drawFloodFront(ctx, c, v, t, o = {}) {
  const S = v.S;
  const wy = v.Y(o.line * CH);
  if (wy >= v.bot) return;
  const y0 = Math.max(v.top, wy);
  const tt = o.reduced ? t * 0.3 : t;
  ctx.save();
  // the body
  ctx.fillStyle = alpha(c.water, o.light ? 0.2 : 0.16);
  ctx.fillRect(0, y0, v.W, v.bot - y0);
  // drowned light: three slanted shafts from the surface, drifting slowly
  if (wy > v.top - S) {
    for (let i = 0; i < 3; i++) {
      const sx = ((hash(i + 3) * v.W + tt * 6 * (i + 1)) % (v.W + 200)) - 100;
      const w = S * (0.5 + 0.4 * hash(i + 9));
      ctx.beginPath();
      ctx.moveTo(sx, wy); ctx.lineTo(sx + w, wy);
      ctx.lineTo(sx + w + S * 0.9, v.bot); ctx.lineTo(sx + S * 0.6, v.bot);
      ctx.closePath();
      ctx.fillStyle = alpha(lighten(c.water, 0.6), o.light ? 0.1 : 0.07);
      ctx.fill();
    }
  }
  // the surface: a gentle wave, a bright lip and a darker underside
  if (wy > v.top - 10) {
    const amp = S * 0.03;
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const x = (i / 32) * v.W;
      const y = wy + Math.sin(x / (S * 0.55) + tt * 1.6) * amp + Math.sin(x / (S * 0.23) - tt * 2.3) * amp * 0.4;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = alpha(lighten(c.water, 0.55), 0.95); ctx.lineWidth = Math.max(2, S * 0.03); ctx.stroke();
    ctx.lineTo(v.W, wy + S * 0.12); ctx.lineTo(0, wy + S * 0.12); ctx.closePath();
    ctx.fillStyle = alpha(c.water, 0.22); ctx.fill();
  }
  // bubbles: rise from the floor, wobble, pop at the surface
  const n = 14;
  for (let i = 0; i < n; i++) {
    const per = 3.2 + hash(i) * 2.6;
    const ph = ((tt / per) + hash(i + 40)) % 1;
    const bx = v.X((o.x0 ?? 0) + hash(i + 20) * ((o.x1 ?? 51) - (o.x0 ?? 0))) + Math.sin(tt * 2 + i) * S * 0.05;
    const floorY = v.Y((o.floor ?? 78) * CH);
    const by = floorY + (wy - floorY) * ph;
    if (bx < -10 || bx > v.W + 10 || by < y0) continue;
    const br = Math.max(2, S * (0.025 + 0.025 * hash(i + 60)));
    ctx.globalAlpha = Math.min(1, (1 - ph) * 4) * 0.9;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU);
    ctx.fillStyle = alpha(lighten(c.water, 0.5), 0.25); ctx.fill();
    ctx.strokeStyle = alpha(lighten(c.water, 0.7), 0.9); ctx.lineWidth = 1.3; ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// -- The rack and the step-6 enzyme ---------------------------------------------------------

/** The satchel rack: a small stand with two hooks; the scene draws the satchels hanging on it. */
export function drawRack(ctx, c, v, x, yKH, o = {}) {
  const S = v.S;
  const px = v.X(x), py = v.Y(yKH);
  const col = mix(c.wood, c.s5, 0.25);
  const w = S * 0.62, h = S * 0.62;
  ctx.save();
  ctx.strokeStyle = darken(col, 0.35); ctx.lineWidth = Math.max(3, S * 0.05); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px - w / 2, py); ctx.lineTo(px - w / 2, py - h);
  ctx.moveTo(px + w / 2, py); ctx.lineTo(px + w / 2, py - h);
  ctx.moveTo(px - w / 2 - S * 0.05, py - h); ctx.lineTo(px + w / 2 + S * 0.05, py - h);
  ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, S * 0.03);
  ctx.beginPath(); ctx.moveTo(px - w / 2, py - h); ctx.lineTo(px + w / 2, py - h); ctx.stroke();
  // hooks
  for (const f of [-0.22, 0.22]) {
    ctx.beginPath(); ctx.moveTo(px + w * f, py - h); ctx.lineTo(px + w * f, py - h + S * 0.08);
    ctx.arc(px + w * f + S * 0.03, py - h + S * 0.08, S * 0.03, Math.PI, 0, true); ctx.stroke();
  }
  if (o.label) {
    ctx.fillStyle = alpha(lighten(c.s5, 0.35), 0.95);
    ctx.font = font(c, 700, Math.max(10, Math.round(S * 0.12)), false);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('NAD+', px, py + 4);
  }
  ctx.restore();
}

/** The jaws of the step-6 enzyme, in world KH (the orb stops here when it jams). */
export function step6Jaws(x, yKH) { return { x, y: yKH + 1.05 }; }

/**
 * Step 6 of glycolysis: an enzyme arch the sugar passes through. Two lobes, s1 like the pad
 * enzymes, with two satchel slots. o: { fill 0..1 (it just filled the satchels: lobes squeeze,
 * slots flash), jam 0..1 (full satchels: lobes shut on the orb, slots glow full), done }.
 */
export function drawStep6(ctx, c, v, x, yKH, t, o = {}) {
  const S = v.S;
  const px = v.X(x), py = v.Y(yKH);
  const jam = Math.max(0, Math.min(1, o.jam || 0));
  const fill = Math.max(0, Math.min(1, o.fill || 0));
  const col = c.s1;
  const ink = darken(col, 0.5);
  const cy = py - S * 1.05;
  const gap = S * (0.3 - 0.12 * jam - 0.06 * Math.sin(fill * Math.PI));
  ctx.save();
  // the stalk in the ledge
  ctx.fillStyle = darken(col, 0.3);
  rr(ctx, px - S * 0.09, cy + S * 0.25, S * 0.18, py - cy - S * 0.25, S * 0.06); ctx.fill();
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(px + sd * gap, cy);
    ctx.scale(sd, 1);
    const lobe = () => {
      ctx.beginPath();
      ctx.moveTo(0, -S * 0.42);
      ctx.bezierCurveTo(S * 0.36, -S * 0.5, S * 0.5, -S * 0.12, S * 0.42, S * 0.12);
      ctx.bezierCurveTo(S * 0.36, S * 0.4, S * 0.12, S * 0.42, 0, S * 0.34);
      ctx.quadraticCurveTo(S * 0.1, 0, 0, -S * 0.42);
      ctx.closePath();
    };
    ctx.save(); ctx.translate(0, 3); lobe(); ctx.fillStyle = darken(col, 0.45); ctx.fill(); ctx.restore();
    lobe(); ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = alpha(lighten(col, 0.45), 0.6);
    ctx.beginPath(); ctx.arc(S * 0.26, -S * 0.2, S * 0.06, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // two satchel slots on the stalk: where NAD+ comes in and NADH goes out
  const sr = S * 0.1;
  for (const sd of [-1, 1]) {
    const sx = px + sd * S * 0.62, sy = cy + S * 0.5;
    ctx.beginPath(); ctx.arc(sx, sy, sr * 1.25, 0, TAU);
    ctx.fillStyle = alpha(mix(c.bgSurface, c.s5, 0.3), 0.85); ctx.fill();
    ctx.strokeStyle = alpha(c.s5, 0.9); ctx.lineWidth = 2;
    ctx.setLineDash(jam > 0 || fill > 0 ? [] : [3, 3]); ctx.stroke(); ctx.setLineDash([]);
    if (jam > 0) drawSatchel(ctx, c, sx, sy, sr, t, { ph: sd, full: true });
    else if (fill > 0) { ctx.globalAlpha = Math.sin(fill * Math.PI); drawSatchel(ctx, c, sx, sy, sr, t, { ph: sd, full: true }); ctx.globalAlpha = 1; }
  }
  // the name
  ctx.fillStyle = alpha(lighten(c.s1, 0.35), 0.95);
  ctx.font = font(c, 800, Math.max(10, Math.round(S * 0.12)), false);
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText('step 6', px, cy - S * 0.47);
  ctx.restore();
}

// -- The chute, the vat, the bottles ------------------------------------------------------

/**
 * The fermentation chute: a ringed mouth in the fork floor (chute: { x0, x1, top }) and the pit
 * under it (vat ledge: { x0, x1, top }): rock walls, a floor. o: { light, open (arrow glow 0..1) }
 */
export function drawVat(ctx, c, v, vat, chute, o = {}) {
  // Drawn after the floor: a cut-away window into the ground under the fork, like the root door.
  const S = v.S;
  const yF = v.Y(chute.top * CH), yV = v.Y(vat.top * CH);
  const x0 = v.X(vat.x0), x1 = v.X(vat.x1);
  const cx0 = v.X(chute.x0), cx1 = v.X(chute.x1);
  const crust = S * 0.12;
  const rock = mix(c.raised, c.wood, o.light ? 0.3 : 0.2);
  const cave = mix(darken(rock, o.light ? 0.35 : 0.55), c.water, 0.15);
  ctx.save();
  // the pit window and the open shaft of the chute above it
  rr(ctx, x0, yF + crust, x1 - x0, yV - yF - crust + S * 0.25, S * 0.12);
  ctx.fillStyle = cave; ctx.fill();
  ctx.fillStyle = cave; ctx.fillRect(cx0, yF - 2, cx1 - cx0, crust + 6);
  ctx.strokeStyle = darken(rock, 0.55); ctx.lineWidth = 3;
  rr(ctx, x0, yF + crust, x1 - x0, yV - yF - crust + S * 0.25, S * 0.12); ctx.stroke();
  // the crust left and right of the chute (the fork floor's lip)
  ctx.fillStyle = mix(rock, c.s4, 0.12);
  ctx.fillRect(x0 - 2, yF, cx0 - x0 + 2, crust);
  ctx.fillRect(cx1, yF, x1 - cx1 + 2, crust);
  // pit floor
  rr(ctx, x0 + 3, yV, x1 - x0 - 6, S * 0.2, S * 0.06);
  ctx.fillStyle = mix(rock, c.water, 0.2); ctx.fill();
  ctx.fillStyle = alpha(lighten(rock, 0.3), 0.7); ctx.fillRect(x0 + 6, yV, x1 - x0 - 12, 3);
  // the chute mouth: a pipe ring around the hole in the floor
  const pcol = mix(c.water, c.raised, 0.45);
  for (const ex of [cx0, cx1]) {
    rr(ctx, ex - S * 0.06, yF - S * 0.06, S * 0.12, crust + S * 0.16, S * 0.04);
    ctx.fillStyle = pcol; ctx.fill();
    ctx.strokeStyle = darken(pcol, 0.4); ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

/** A glass bottle (screen px, base centre x, y; height s). fill 0..1 rises; lit once filled. */
export function drawBottle(ctx, c, x, y, s, fill, t, o = {}) {
  const w = s * 0.46, nw = s * 0.18, sh = s * 0.62, nh = s * 0.28;
  const liquid = o.col || mix(c.s4, c.warning, 0.15);
  ctx.save();
  if (fill > 0.98 && o.lit !== false) {
    const g = ctx.createRadialGradient(x, y - sh * 0.5, 0, x, y - sh * 0.5, s * 0.9);
    g.addColorStop(0, alpha(lighten(liquid, 0.4), 0.42)); g.addColorStop(1, alpha(liquid, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - sh * 0.5, s * 0.9, 0, TAU); ctx.fill();
  }
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(x - nw / 2, y - sh - nh);
    ctx.lineTo(x - nw / 2, y - sh - nh * 0.2);
    ctx.quadraticCurveTo(x - w / 2, y - sh + s * 0.02, x - w / 2, y - sh * 0.7);
    ctx.lineTo(x - w / 2, y - s * 0.05);
    ctx.quadraticCurveTo(x - w / 2, y, x - w / 2 + s * 0.06, y);
    ctx.lineTo(x + w / 2 - s * 0.06, y);
    ctx.quadraticCurveTo(x + w / 2, y, x + w / 2, y - s * 0.05);
    ctx.lineTo(x + w / 2, y - sh * 0.7);
    ctx.quadraticCurveTo(x + w / 2, y - sh + s * 0.02, x + nw / 2, y - sh - nh * 0.2);
    ctx.lineTo(x + nw / 2, y - sh - nh);
    ctx.closePath();
  };
  body(); ctx.fillStyle = alpha(mix(c.glass, c.bgSurface, 0.4), 0.35); ctx.fill();
  if (fill > 0) {
    ctx.save(); body(); ctx.clip();
    const ly = y - (sh + nh * 0.6) * Math.min(1, fill);
    ctx.fillStyle = alpha(liquid, 0.92); ctx.fillRect(x - w, ly, w * 2, y - ly + 2);
    ctx.fillStyle = alpha(lighten(liquid, 0.45), 0.8); ctx.fillRect(x - w, ly, w * 2, Math.max(2, s * 0.03));
    // a few fizz dots
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.5 + i / 3) % 1;
      ctx.beginPath(); ctx.arc(x + (i - 1) * w * 0.25, y - s * 0.06 - ph * (y - ly - s * 0.1), Math.max(1.2, s * 0.025), 0, TAU);
      ctx.fillStyle = alpha(lighten(liquid, 0.6), 0.8 * (1 - ph)); ctx.fill();
    }
    ctx.restore();
  }
  body(); ctx.strokeStyle = alpha(lighten(c.glass, 0.25), 0.95); ctx.lineWidth = Math.max(1.6, s * 0.035); ctx.stroke();
  // shine and cork
  ctx.strokeStyle = alpha(lighten(c.glass, 0.7), 0.7); ctx.lineWidth = Math.max(1.5, s * 0.03); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - w * 0.3, y - sh * 0.62); ctx.lineTo(x - w * 0.3, y - s * 0.12); ctx.stroke();
  rr(ctx, x - nw * 0.6, y - sh - nh - s * 0.08, nw * 1.2, s * 0.1, 2); ctx.fillStyle = c.wood; ctx.fill();
  if (o.label) {
    chip(ctx, c, o.label, x, y + s * 0.2, { bg: mix(c.bgSurface, c.s4, 0.35), ink: c.label, size: Math.max(10, Math.round(s * 0.2)), display: false });
  }
  ctx.restore();
}

/** The next-sugar beam: a soft column of light down onto the fork's far end, a sugar floating in it. */
export function drawLensBeam(ctx, c, v, x, yKH, t, o = {}) {
  const S = v.S;
  const px = v.X(x), py = v.Y(yKH);
  const top = v.top;
  const w = S * 0.55;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(px - w * 0.6, top); ctx.lineTo(px + w * 0.6, top); ctx.lineTo(px + w, py); ctx.lineTo(px - w, py); ctx.closePath();
  ctx.fillStyle = alpha(lighten(c.accent, 0.5), o.light ? 0.16 : 0.12); ctx.fill();
  ctx.beginPath(); ctx.ellipse(px, py, w, S * 0.08, 0, 0, TAU);
  ctx.fillStyle = alpha(lighten(c.accent, 0.5), 0.35); ctx.fill();
  ctx.strokeStyle = alpha(c.accent, 0.8); ctx.lineWidth = 2; ctx.stroke();
  // motes rising in the beam
  for (let i = 0; i < 5; i++) {
    const ph = (t * 0.4 + i / 5) % 1;
    const mx = px + (hash(i + 7) - 0.5) * w * 1.4, my = py - ph * S * 2.2;
    ctx.globalAlpha = Math.sin(ph * Math.PI);
    ctx.beginPath(); ctx.arc(mx, my, Math.max(1.5, S * 0.025), 0, TAU); ctx.fillStyle = lighten(c.accent, 0.5); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (o.sugar !== false) drawOrb(ctx, c, px, py - S * 1.15 + Math.sin(t * 2) * S * 0.04, S * 0.12, t, { glow: 1, split: false, splitK: 0, phos: 0 });
  ctx.restore();
}

// -- The teaching layer, Level 3 ----------------------------------------------------------

export const WAYS3 = [
  { k: 'stop', label: 'It all stops', key: '1' },
  { k: 'little', label: 'A little per sugar', key: '2' },
  { k: 'same', label: 'Same as with air', key: '3' },
];

/** The predict icons: no coins (hollow ADP), two coins per sugar (three small stacks), a big pile. */
export function drawFloodIcon(ctx, c, k, x, y, s, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.ink === c.labelMuted ? 0.55 : 1;
  const r = s * 0.11;
  const base = y + s * 0.38;
  if (k === 'stop') {
    for (const dx of [-1.1, 1.1]) {
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.arc(x + dx * r * 1.3, base - r * 1.6, r * 1.1, 0, TAU);
      ctx.strokeStyle = c.warning; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.strokeStyle = c.labelMuted; ctx.lineWidth = Math.max(3, s * 0.06); ctx.lineCap = 'round';
    for (const dx of [-0.12, 0.12]) { ctx.beginPath(); ctx.moveTo(x + dx * s, base - s * 0.62); ctx.lineTo(x + dx * s, base - s * 0.42); ctx.stroke(); }
  } else if (k === 'little') {
    for (let j = 0; j < 3; j++) {
      const px = x + (j - 1) * r * 3.2;
      for (let i = 0; i < 2; i++) drawCoin(ctx, c, px, base - r - i * r * 1.45, r, { flat: true });
      drawOrb(ctx, c, px, base - r * 4.8, r * 0.9, 0, { glow: 0.8, split: false, splitK: 0, phos: 0 });
    }
  } else {
    drawMoreIcon(ctx, c, 'many', x, y, s, o);
  }
  ctx.restore();
}

/**
 * The Level 3 end card: stars, the laps' bar (caught | heat | in the product | left in the sugar),
 * the root line (numbers only), notebook page 3 (one box per lap) and the lesson.
 * r: { stars, laps: [{ caught, heat, product, left, net, how }], total: { caught, heat, product, left, spent, net },
 *      notches, withO2, lesson }
 */
export function endCard3Height(mode) { return mode === 'short' ? 334 : mode === 'port' ? 450 : 396; }

export function drawEndCard3(ctx, c, box, r, age, t, o = {}) {
  const { x, y, w, h } = box;
  const short = o.mode === 'short';
  const u = Math.max(0, Math.min(1, age / 0.45));
  const s = u >= 1 ? 1 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
  const out = {};
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(s, s); ctx.translate(-(x + w / 2), -(y + h / 2));
  rr(ctx, x, y + 6, w, h, 20); ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, x, y, w, h, 20); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = c.water; ctx.lineWidth = 3; ctx.stroke();
  const fs = w < 400 || short ? 13 : 15;
  const sr = short ? 15 : 18;
  const hy = y + (short ? 24 : 30);
  ctx.font = font(c, 900, short ? 17 : 19, true); ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('No oxygen', x + 22, hy);
  for (let i = 0; i < 3; i++) {
    const on = i < r.stars;
    const ia = Math.max(0, Math.min(1, (age - 0.35 - i * 0.25) / 0.25));
    const sc = on ? (ia < 1 ? 0.4 + 0.6 * ia : 1) : 1;
    ctx.save(); ctx.translate(x + w - 22 - sr - (2 - i) * sr * 2.3, hy); ctx.scale(sc, sc);
    cardStar(ctx, 0, 3, sr, darken(on ? c.warning : c.stroke, 0.4));
    cardStar(ctx, 0, 0, sr, on && ia > 0 ? c.warning : mix(c.stroke, c.bgSurface, 0.4));
    ctx.restore();
  }
  const bx = x + 22, bw = w - 44;
  const by = hy + (short ? 22 : 28), bh = short ? 20 : 24;
  const T = r.total;
  const productCol = mix(c.s4, c.warning, 0.15);
  const segs = [
    { k: T.caught, col: c.warning, label: 'ATP', n: T.caught },
    { k: T.heat, col: c.flame, label: 'heat', n: T.heat },
    { k: T.product - (T.lactate || 0), col: productCol, label: 'in ethanol', n: T.product - (T.lactate || 0) },
    { k: T.lactate || 0, col: lactateCol(c), label: 'in lactate', n: T.lactate || 0 },
    { k: T.left, col: mix(c.accent, c.bgSurface, 0.45), label: 'left in the sugar', n: T.left },
  ].filter((sg) => sg.k > 0 || (sg.label !== 'left in the sugar' && sg.label !== 'in lactate'));
  cardBar(ctx, c, bx, by, bw, bh, segs, Math.max(1, segs.reduce((a, sg) => a + sg.k, 0)), Math.max(0, Math.min(1, (age - 0.7) / 0.8)));
  const ga = Math.max(0, Math.min(1, (age - 1.2) / 0.3));
  ctx.save();
  ctx.globalAlpha *= ga;
  ctx.font = font(c, 800, fs);
  const ly = by + bh + (short ? 14 : 18);
  const items = segs.map((sg) => ({ ...sg, txt: sg.label + ' ' + cardFmt(sg.n) }));
  const widths = items.map((it) => ctx.measureText(it.txt).width + 22);
  const rowW = widths.reduce((a, b) => a + b, 0) + 10 * (items.length - 1);
  let ny;
  if (rowW <= bw) {
    let lx = x + (w - rowW) / 2;
    items.forEach((it, i) => { cardLegend(ctx, c, it, lx, ly, fs); lx += widths[i] + 10; });
    ny = ly + fs + 10;
  } else {
    const half = Math.ceil(items.length / 2);
    for (let row = 0; row < 2; row++) {
      const part = items.slice(row * half, row * half + half), pw = part.map((it) => ctx.measureText(it.txt).width + 22);
      let lx = x + (w - (pw.reduce((a, b) => a + b, 0) + 10 * (part.length - 1))) / 2;
      part.forEach((it, i) => { cardLegend(ctx, c, it, lx, ly + row * (fs + 8), fs); lx += pw[i] + 10; });
    }
    ny = ly + 2 * (fs + 8) + 2;
  }
  ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center'; ctx.font = font(c, 700, fs - 1, true);
  // the Pasteur effect, shown (spec 3 L3): the same root need, without air and with air
  if (r.pasteur) { ctx.fillText(r.pasteur, x + w / 2, ny); ny += fs + 4; }
  // P-130: the one compare line, big (the lesson of the level)
  const big = short ? 16 : w < 400 ? 16 : 19;
  ctx.font = font(c, 900, big, true);
  const cmp = cardWrap(ctx, 'Without air: ' + (r.perSugar ?? 2) + ' ATP per sugar. With air: about ' + r.withO2 + '.', bw);
  ctx.fillStyle = c.label;
  cmp.forEach((l, i) => ctx.fillText(l, x + w / 2, ny + 4 + i * (big + 4)));
  ny += 4 + (cmp.length - 1) * (big + 4) + 8;
  ctx.restore();
  // notebook page 3: one box per lap
  const na = Math.max(0, Math.min(1, (age - 1.5) / 0.35));
  const ty0 = ny + (short ? 14 : 20);
  ctx.save();
  ctx.globalAlpha *= na;
  ctx.font = font(c, 900, fs, true); ctx.fillStyle = c.label; ctx.textAlign = 'left';
  ctx.fillText('Notebook, page 3', bx, ty0);
  if (r.stickers && r.stickers.length) out.stickers = drawStickerRow(ctx, c, bx + bw, ty0 - fs * 0.35 + 4, r.stickers, { r: short ? 9 : 10, size: fs - 2 });
  const gap = 8, sw = (bw - gap * 2) / 3, sh = short ? 58 : o.mode === 'port' ? 78 : 72;
  const sy = ty0 + (short ? 12 : 14);
  for (let i = 0; i < 3; i++) {
    const q = r.laps[i];
    const sx = bx + i * (sw + gap);
    rr(ctx, sx, sy, sw, sh, 10);
    ctx.fillStyle = q ? (q.how === 'jam' ? mix(c.raised, c.s5, 0.2) : c.raised) : alpha(c.raised, 0.4); ctx.fill();
    ctx.strokeStyle = q && q.how === 'jam' ? c.s5 : c.stroke; ctx.lineWidth = q && q.how === 'jam' ? 2.5 : 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = font(c, 800, fs - 1, true); ctx.fillStyle = q ? c.label : c.labelMuted;
    ctx.fillText('Sugar ' + (i + 1), sx + 10, sy + (short ? 14 : 17));
    ctx.font = font(c, 700, fs - 3, true); ctx.fillStyle = c.labelMuted;
    const sub = !q ? 'not reached' : q.how === 'jam' ? (sw < 150 ? 'stuck at step 6' : 'stuck at step 6: 2 paid, 0 back') : q.how === 'skip' ? 'skipped the chute' : q.how === 'broke' ? 'no ATP to invest' : q.how === 'sprint' ? 'the sprint door' : 'the chute';
    ctx.fillText(sub, sx + 10, sy + (short ? 29 : 34));
    if (q && q.how !== 'broke') {
      const mx = sx + 10, mw = sw - 20, my = sy + sh - (short ? 18 : 22), mh = short ? 9 : 11;
      const ms = [{ k: q.caught, col: c.warning }, { k: q.heat, col: c.flame }, { k: q.product, col: q.how === 'sprint' ? lactateCol(c) : productCol }, { k: q.left, col: mix(c.accent, c.bgSurface, 0.45) }];
      cardBar(ctx, c, mx, my, mw, mh, ms, Math.max(1, ms.reduce((a, m) => a + m.k, 0)), 1);
      ctx.font = font(c, 800, fs - 1, true); ctx.fillStyle = q.net > 0 ? c.good : c.labelMuted; ctx.textAlign = 'right';
      ctx.fillText((q.net > 0 ? '+' : '') + q.net, sx + sw - 8, sy + (short ? 14 : 17));
    }
  }
  const my = sy + sh + (short ? 16 : 22);
  ctx.textAlign = 'center'; ctx.fillStyle = c.label; ctx.font = font(c, 800, fs, true);
  cardWrap(ctx, r.lesson || '', bw).slice(0, 3).forEach((l, i) => ctx.fillText(l, x + w / 2, my + i * (fs + 5)));
  ctx.restore();
  const ca = Math.max(0, Math.min(1, (age - 1.8) / 0.3));
  out.again = chip(ctx, c, 'Again', x + w / 2 + (o.againDx || 0), y + h - (short ? 24 : 28), { bg: c.good, size: short ? 15 : 17, alpha: ca });
  ctx.restore();
  return out;
}

// -- P-128: the root meter, the store, the sprint door, the vat CO2, the batter window -----------

export function lactateCol(c) { return mix(c.flame, c.s4, 0.35); }
function muscleCol(c, light) { return mix(darken(c.flame, light ? 0.25 : 0.45), c.s4, 0.3); }

/** The sugars still waiting in the store: n small orbs on a woven tray (screen from world x, yKH). */
export function drawStoreSugars(ctx, c, v, x, yKH, n, t, o = {}) {
  const S = v.S, px = v.X(x), py = v.Y(yKH);
  ctx.save();
  const tw = S * 0.95, th = S * 0.12;
  rr(ctx, px - tw / 2, py - th, tw, th, th / 2);
  ctx.fillStyle = mix(c.wood, c.broth, 0.25); ctx.fill();
  ctx.strokeStyle = darken(c.wood, 0.5); ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = alpha(darken(c.wood, 0.5), 0.5); ctx.lineWidth = 1.2;
  for (let i = 1; i < 6; i++) { const xx = px - tw / 2 + (tw * i) / 6; ctx.beginPath(); ctx.moveTo(xx, py - th); ctx.lineTo(xx + 3, py); ctx.stroke(); }
  for (let i = 0; i < 3; i++) {
    const ox = px + (i - 1) * S * 0.28, oy = py - th - S * 0.12;
    if (i < n) drawOrb(ctx, c, ox, oy, S * 0.11, t + i, { glow: 0.7, split: false, splitK: 0, phos: 0 });
    else { ctx.save(); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(ox, oy, S * 0.1, 0, TAU); ctx.strokeStyle = alpha(c.label, 0.35); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); }
  }
  if (o.label) chip(ctx, c, o.label, px, py + S * 0.2, { bg: mix(c.bgSurface, c.accent, 0.3), ink: c.label, size: Math.max(11, Math.round(S * 0.17)), display: false });
  ctx.restore();
}

/**
 * Kabir's sprint (spec 5, 10.3): a hatch in the fork floor (d: { x0, x1, top }) with a running-shoe
 * plate, over a small muscle pit (vat ledge) seen through a brass Lens rim: a window into Kabir's own
 * leg muscle, not the moong cell. Muscle fibres (red stripes) line the pit. o: { light, open 0..1 }
 */
export function drawSprintDoor(ctx, c, v, d, vat, t, o = {}) {
  const S = v.S;
  const yF = v.Y(d.top * CH), yV = v.Y(vat.top * CH);
  const x0 = v.X(vat.x0), x1 = v.X(vat.x1), cx = (x0 + x1) / 2;
  const crust = S * 0.12;
  const mus = muscleCol(c, o.light);
  ctx.save();
  // the pit (a Lens window): a round-cornered cut-away with muscle fibres
  const pw = x1 - x0, ph = yV - yF - crust + S * 0.25;
  rr(ctx, x0, yF + crust, pw, ph, S * 0.14);
  ctx.fillStyle = mix(mus, c.bgDeep, o.light ? 0.15 : 0.35); ctx.fill();
  ctx.save(); rr(ctx, x0, yF + crust, pw, ph, S * 0.14); ctx.clip();
  ctx.strokeStyle = alpha(lighten(mus, 0.35), 0.55); ctx.lineWidth = Math.max(1.5, S * 0.03);
  for (let i = -3; i < 8; i++) {
    const yy = yF + crust + i * S * 0.13;
    ctx.beginPath(); ctx.moveTo(x0 - 4, yy); ctx.quadraticCurveTo(cx, yy + S * 0.1, x1 + 4, yy + S * 0.02); ctx.stroke();
  }
  ctx.restore();
  // pit floor
  rr(ctx, x0 + 3, yV, pw - 6, S * 0.2, S * 0.06);
  ctx.fillStyle = darken(mus, 0.25); ctx.fill();
  // the brass Lens rim round the window
  const brass = mix(c.warning, c.wood, 0.3);
  rr(ctx, x0, yF + crust, pw, ph, S * 0.14);
  ctx.strokeStyle = darken(brass, 0.45); ctx.lineWidth = Math.max(4, S * 0.07); ctx.stroke();
  rr(ctx, x0, yF + crust, pw, ph, S * 0.14);
  ctx.strokeStyle = brass; ctx.lineWidth = Math.max(2.5, S * 0.04); ctx.stroke();
  // the hatch in the floor: two leaves, open while Kabir drops (o.open)
  const hx0 = v.X(d.x0), hx1 = v.X(d.x1), hw = (hx1 - hx0) / 2;
  const op = Math.max(0, Math.min(1, o.open || 0));
  const plate = mix(c.raised, c.wood, 0.35);
  for (const side of [-1, 1]) {
    const hinge = side < 0 ? hx0 : hx1;
    const w = hw * Math.cos(op * 1.3);
    ctx.beginPath();
    ctx.rect(side < 0 ? hinge : hinge - w, yF - S * 0.02, w, S * 0.1);
    ctx.fillStyle = plate; ctx.fill();
    ctx.strokeStyle = darken(plate, 0.5); ctx.lineWidth = 2; ctx.stroke();
  }
  // the running-shoe plate on the hatch
  if (op < 0.5) {
    const sx = (hx0 + hx1) / 2, sy = yF - S * 0.2, k = S * 0.16;
    ctx.beginPath();
    ctx.moveTo(sx - k * 1.1, sy + k * 0.5); ctx.lineTo(sx - k * 1.0, sy - k * 0.35); ctx.quadraticCurveTo(sx - k * 0.6, sy - k * 0.55, sx - k * 0.25, sy - k * 0.2);
    ctx.quadraticCurveTo(sx + k * 0.5, sy - k * 0.05, sx + k * 1.1, sy + k * 0.15); ctx.quadraticCurveTo(sx + k * 1.25, sy + k * 0.5, sx + k * 1.0, sy + k * 0.55); ctx.closePath();
    ctx.fillStyle = mix(c.flame, c.bgSurface, 0.15); ctx.fill();
    ctx.strokeStyle = darken(c.flame, 0.55); ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - k * 1.1, sy + k * 0.55); ctx.lineTo(sx + k * 1.05, sy + k * 0.55); ctx.strokeStyle = lighten(c.bgSurface, 0.4); ctx.lineWidth = Math.max(1.5, k * 0.18); ctx.stroke();
    // speed lines
    ctx.strokeStyle = alpha(c.label, 0.6); ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(sx - k * (1.4 + i * 0.12), sy - k * 0.2 + i * k * 0.3); ctx.lineTo(sx - k * (1.9 + i * 0.12), sy - k * 0.2 + i * k * 0.3); ctx.stroke(); }
  }
  ctx.restore();
  void t;
}

/** A CO2 bubble from the ethanol vat (screen px). o: { a, caught 0..1 (pops into a ring), hint } */
export function drawVatBubble(ctx, c, x, y, r, o = {}) {
  const a = o.a ?? 1;
  if (o.caught != null) {
    const u = Math.min(1, o.caught);
    ctx.save(); ctx.globalAlpha *= (1 - u);
    ctx.beginPath(); ctx.arc(x, y, r * (1 + u * 0.9), 0, TAU); ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    return;
  }
  if (o.hint) {
    ctx.save(); ctx.globalAlpha *= a * 0.9;
    ctx.beginPath(); ctx.arc(x, y, r * 1.45, 0, TAU); ctx.setLineDash([4, 4]); ctx.strokeStyle = c.warning; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  drawCO2(ctx, c, x, y, r, a);
}

/** Wading rings where Kabir's legs cut the water line (screen px centre x, line y, half width w). */
export function drawRipple(ctx, c, x, y, w, t, o = {}) {
  ctx.save();
  const n = o.reduced ? 1 : 2;
  for (let i = 0; i < n; i++) {
    const ph = o.reduced ? 0.5 : (t * 1.4 + i / n) % 1;
    ctx.globalAlpha = 0.9 * (1 - ph);
    ctx.beginPath(); ctx.ellipse(x, y, w * (0.6 + ph * 0.9), w * (0.12 + ph * 0.1), 0, 0, TAU);
    ctx.strokeStyle = lighten(c.water, 0.6); ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

/**
 * The root meter on the HUD (left-aligned at x, centred on y): a small white root, cap notches
 * filled up to v (a part notch shows as a part), the label "Root n/cap". Stalled (v = 0): the
 * notches go dashed red and the label says so. Returns { w, h }.
 * o: { v, cap, size, stall, pulse 0..1, compact }
 */
export function drawRootMeter(ctx, c, x, y, o = {}) {
  const cap = o.cap || 6, v = Math.max(0, Math.min(cap, o.v || 0));
  const size = o.size || 15;
  const h = size + 14, nW = Math.round(size * 0.55), nH = Math.round(size * 0.95), gap = 3;
  const n = Math.floor(v + 1e-6);
  const label = o.compact ? String(n) + '/' + cap : 'Root ' + n + '/' + cap;
  ctx.save();
  ctx.font = font(c, 800, size - 1, true);
  const tw = ctx.measureText(label).width;
  const icon = size * 1.2;
  const w = 10 + icon + 6 + cap * (nW + gap) - gap + 8 + tw + 12;
  const bg = o.stall ? mix(c.raised, c.flame, 0.25) : c.raised;
  rr(ctx, x, y - h / 2, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = o.stall ? c.flame : alpha(c.label, 0.25); ctx.lineWidth = o.stall ? 2 : 1.5; ctx.stroke();
  // the root: a white curve with a tip
  const ix = x + 10, iy = y - icon * 0.45;
  const white = lighten(c.broth, 0.8);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ix + icon * 0.25, iy); ctx.quadraticCurveTo(ix + icon * 0.1, iy + icon * 0.5, ix + icon * 0.55, iy + icon * 0.9);
  ctx.strokeStyle = darken(c.wood, 0.4); ctx.lineWidth = icon * 0.3; ctx.stroke();
  ctx.strokeStyle = o.stall ? mix(white, c.labelMuted, 0.6) : white; ctx.lineWidth = icon * 0.18; ctx.stroke();
  ctx.beginPath(); ctx.arc(ix + icon * 0.25, iy - icon * 0.05, icon * 0.16, 0, TAU); ctx.fillStyle = c.mold; ctx.fill();
  // notches
  let nx = ix + icon + 6;
  for (let i = 0; i < cap; i++) {
    const f = Math.max(0, Math.min(1, v - i));
    rr(ctx, nx, y - nH / 2, nW, nH, 3);
    ctx.fillStyle = alpha(c.label, 0.12); ctx.fill();
    if (f > 0) {
      const fh = nH * f;
      rr(ctx, nx, y + nH / 2 - fh, nW, fh, 3);
      ctx.fillStyle = f < 1 ? mix(c.good, c.raised, 0.35) : c.good; ctx.fill();
    }
    if (o.stall) { ctx.save(); ctx.setLineDash([2, 2]); rr(ctx, nx, y - nH / 2, nW, nH, 3); ctx.strokeStyle = c.flame; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore(); }
    nx += nW + gap;
  }
  if (o.pulse > 0) {
    rr(ctx, x - 3, y - h / 2 - 3, w + 6, h + 6, h / 2 + 3);
    ctx.strokeStyle = alpha(c.good, o.pulse); ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, nx + 6, y + 1);
  ctx.restore();
  return { w, h, x, y };
}

/**
 * Ajji's batter (spec 5, 10.2): the Lens window over a steel vessel of idli batter. The dome rises
 * over 3 s as CO2 bubbles lift it. Wording: microbes, mostly bacteria with some yeasts; never
 * "yeast only", never "alcohol". o: { reduced, sticker (first find only), keys, mode }
 */
export function drawBatterInset(ctx, c, L, age, o = {}) {
  const R = o.reduced;
  const u = (a, b) => (R ? 1 : Math.max(0, Math.min(1, (age - a) / (b - a))));
  const sm = (q) => q * q * (3 - 2 * q);
  ctx.save();
  ctx.fillStyle = alpha(c.bgDeep, 0.7 * (R ? 1 : Math.min(1, age / 0.25)));
  ctx.fillRect(0, 0, L.W, L.H);
  const port = L.mode === 'port', short = L.mode === 'short';
  const rad = Math.min(L.W * (port ? 0.4 : 0.22), L.H * (port ? 0.24 : short ? 0.2 : 0.25));
  const cx = L.W / 2, cy = port ? L.H * 0.34 : short ? L.H * 0.27 : L.H * 0.36;
  const grow = R ? 1 : sm(Math.min(1, age / 0.35));
  ctx.translate(cx, cy); ctx.scale(grow, grow); ctx.translate(-cx, -cy);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.clip();
  // a kitchen shelf: warm wall, a shelf line
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.22); ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  ctx.fillStyle = mix(c.wood, c.bgSurface, 0.25); ctx.fillRect(cx - rad, cy + rad * 0.55, rad * 2, rad * 0.5);
  ctx.fillStyle = alpha(c.label, 0.06);
  for (let i = 0; i < 24; i++) { const a = i * 2.4, d = rad * ((i * 37) % 100) / 100; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy - rad * 0.2 + Math.sin(a) * d * 0.5, 3 + (i % 3), 0, TAU); ctx.fill(); }
  // the steel vessel
  // steel: the palette has no neutral grey; light -> slate stroke, dark -> pale glass (a cool metal)
  const lightT = parseInt(String(c.label).slice(1, 3), 16) < 128;
  const steel = lightT ? mix(c.stroke, c.raised, 0.2) : darken(mix(c.glass, c.label, 0.4), 0.22), vw = rad * 1.05, vh = rad * 0.62;
  const vx = cx - vw / 2, vb = cy + rad * 0.58, vt = vb - vh;
  const rise = sm(u(0.5, 3.2));
  const batter = lighten(c.broth, 0.7);
  // the batter dome: rises over the rim as it fills with gas
  const domeTop = vt + vh * 0.35 - (vh * 0.35 + rad * 0.32) * rise;
  ctx.beginPath();
  ctx.moveTo(vx + 4, vt + vh * 0.35);
  ctx.bezierCurveTo(vx + 4, domeTop, vx + vw - 4, domeTop, vx + vw - 4, vt + vh * 0.35);
  ctx.lineTo(vx + vw - 4, vb - 4); ctx.lineTo(vx + 4, vb - 4); ctx.closePath();
  ctx.fillStyle = batter; ctx.fill();
  ctx.strokeStyle = darken(batter, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
  // bubbles in the batter, more as it rises
  const nb = 6 + Math.round(rise * 12);
  for (let i = 0; i < nb; i++) {
    const bx = vx + vw * (0.12 + 0.76 * hash(i + 3));
    const by0 = vb - 10, by1 = Math.max(domeTop + 10, vt);
    const ph = R ? hash(i + 11) : (age * (0.35 + 0.3 * hash(i + 5)) + hash(i + 9)) % 1;
    const by = by0 + (by1 - by0) * ph;
    ctx.beginPath(); ctx.arc(bx, by, Math.max(2, rad * (0.018 + 0.02 * hash(i + 7))), 0, TAU);
    ctx.fillStyle = alpha(lighten(batter, 0.5), 0.9); ctx.fill();
    ctx.strokeStyle = alpha(darken(batter, 0.3), 0.8); ctx.lineWidth = 1.2; ctx.stroke();
  }
  // the vessel body in front of the batter's lower part
  ctx.beginPath();
  ctx.moveTo(vx, vt + vh * 0.32); ctx.lineTo(vx + vw, vt + vh * 0.32);
  ctx.lineTo(vx + vw * 0.94, vb); ctx.lineTo(vx + vw * 0.06, vb); ctx.closePath();
  ctx.fillStyle = steel; ctx.fill();
  ctx.strokeStyle = darken(steel, 0.5); ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(vx + vw * 0.16, vt + vh * 0.42); ctx.lineTo(vx + vw * 0.13, vb - 8);
  ctx.strokeStyle = alpha(lighten(steel, 0.6), 0.8); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
  rr(ctx, vx - 6, vt + vh * 0.28, vw + 12, 9, 4); ctx.fillStyle = lighten(steel, 0.15); ctx.fill(); ctx.strokeStyle = darken(steel, 0.5); ctx.lineWidth = 2; ctx.stroke();
  // CO2 leaving the top
  for (let i = 0; i < 3 && rise > 0.3; i++) {
    const ph = R ? 0.5 : (age * 0.45 + i / 3) % 1;
    drawCO2(ctx, c, cx + (i - 1) * rad * 0.32, domeTop - 8 - ph * rad * 0.45, Math.max(9, rad * 0.075), 1 - ph);
  }
  ctx.font = font(c, 800, 13); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  ctx.fillText('idli batter', cx, vb + rad * 0.17);
  ctx.restore();
  const brass = mix(c.warning, c.wood, 0.3);
  ctx.beginPath(); ctx.arc(cx, cy, rad + 5, 0, TAU); ctx.strokeStyle = darken(brass, 0.5); ctx.lineWidth = 14; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, rad + 5, 0, TAU); ctx.strokeStyle = brass; ctx.lineWidth = 9; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, rad + 5, -2.5, -1.5); ctx.strokeStyle = lighten(brass, 0.5); ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  let y = cy + rad * grow + 32;
  const ta = u(0.3, 0.6);
  if (ta > 0) chip(ctx, c, 'Ajji\u2019s batter', cx, y, { bg: c.warning, size: port ? 14 : 16, alpha: ta });
  y += 26;
  const fa = u(1.0, 1.4);
  if (fa > 0) {
    ctx.save(); ctx.globalAlpha *= fa;
    ctx.font = font(c, 700, port ? 13 : 14); ctx.fillStyle = c.label; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lines = cardWrap(ctx, 'Microbes in the batter, mostly bacteria with some yeasts, make CO2 overnight.', Math.min(L.W - 40, 520));
    lines.forEach((ln, i) => ctx.fillText(ln, cx, y + i * 18));
    y += lines.length * 18;
    ctx.restore();
  }
  y += 8;
  if (o.sticker) {
    const st = R ? 1 : u(3.2, 3.5);
    if (st > 0) {
      const sc = R ? 1 : 1.5 - 0.5 * st;
      ctx.save();
      ctx.globalAlpha *= st;
      ctx.translate(cx, y + 18); ctx.scale(sc, sc); ctx.rotate(-0.04); ctx.translate(-cx, -(y + 18));
      ctx.font = font(c, 800, port ? 13 : 15, true);
      const tw = Math.min(L.W - 30, ctx.measureText(o.sticker).width + 70);
      rr(ctx, cx - tw / 2, y, tw, 36, 18); ctx.fillStyle = c.bgSurface; ctx.fill();
      ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = c.warning; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
      drawStickerBadge(ctx, c, cx - tw / 2 + 20, y + 18, 12);
      ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(o.sticker, cx - tw / 2 + 40, y + 19);
      ctx.restore();
    }
    y += 36;
  }
  y += 20;
  if (age > 0.8 || R) {
    ctx.font = font(c, 700, 13); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.keys ? 'Space to go on' : 'Tap to go on', cx, Math.min(L.H - 16, y));
  }
}

/** A sticker found in play (no window): a short stamped toast at the top centre. a: 0..1 */
export function drawStickerToast(ctx, c, L, text, a, o = {}) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, a);
  const port = L.mode === 'port';
  ctx.font = font(c, 800, port ? 13 : 15, true);
  const maxW = L.W - 30;
  const lines = cardWrap(ctx, text, maxW - 60);
  const tw = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 66);
  const h = 18 + lines.length * 19, x = (L.W - tw) / 2, y = o.y ?? L.H * 0.2;
  rr(ctx, x, y, tw, h, 18); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = c.warning; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
  drawStickerBadge(ctx, c, x + 22, y + h / 2, 12);
  ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, x + 42, y + 18 + i * 19 - 8));
  ctx.restore();
}

// -- P-130: the goal card, the hero gauge (root + satchels), the jam label ---------------------

/** The little root icon of the meters (screen px; s = icon size). */
function rootIcon(ctx, c, x, y, s, stall) {
  const white = lighten(c.broth, 0.8);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + s * 0.25, y); ctx.quadraticCurveTo(x + s * 0.1, y + s * 0.5, x + s * 0.55, y + s * 0.9);
  ctx.strokeStyle = darken(c.wood, 0.4); ctx.lineWidth = s * 0.3; ctx.stroke();
  ctx.strokeStyle = stall ? mix(white, c.labelMuted, 0.6) : white; ctx.lineWidth = s * 0.18; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + s * 0.25, y - s * 0.05, s * 0.16, 0, TAU); ctx.fillStyle = c.mold; ctx.fill();
  ctx.restore();
}

/**
 * The Level 3 goal, stated once after the predict card (P-130): two lines and the chain in four
 * pictures (sugar down -> satchels fill at step 6 -> empty them in the vat -> root +2 ATP).
 * o: { lines: [a, b], go, t }. Returns the card box (a tap anywhere closes it).
 */
export function drawGoalCard(ctx, c, L, age, o = {}) {
  ctx.fillStyle = alpha(c.bgDeep, Math.min(0.62, age * 2));
  ctx.fillRect(0, 0, L.W, L.H);
  const port = L.mode === 'port', short = L.mode === 'short';
  const cw = Math.min(L.W - 28, port ? 420 : 620);
  const size = port ? 18 : short ? 18 : 22;
  ctx.font = font(c, 900, size, true);
  const lines = (o.lines || []).flatMap((l) => cardWrap(ctx, l, cw - 48));
  const lh = size + 7;
  const strip = short ? 74 : 96;
  const ch = (short ? 54 : 66) + lines.length * lh + 10 + strip + (short ? 44 : 56);
  const cx = (L.W - cw) / 2, cy = Math.max(10, (L.H - ch) / 2);
  const u = Math.max(0, Math.min(1, (age - 0.05) / 0.4));
  const s = u >= 1 ? 1 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
  if (s <= 0) return null;
  ctx.save();
  ctx.translate(L.W / 2, cy + ch / 2); ctx.scale(s, s); ctx.translate(-L.W / 2, -(cy + ch / 2));
  rr(ctx, cx, cy + 6, cw, ch, 18); ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, cx, cy, cw, ch, 18); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = c.good; ctx.lineWidth = 3; ctx.stroke();
  const hy = cy + (short ? 26 : 32);
  chip(ctx, c, 'YOUR GOAL', L.W / 2, hy, { bg: c.good, size: short ? 14 : 16 });
  let yy = cy + (short ? 54 : 66);
  ctx.fillStyle = c.label; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = font(c, 900, size, true);
  lines.forEach((l, i) => ctx.fillText(l, L.W / 2, yy + i * lh));
  yy += lines.length * lh + 6;
  // the chain: four pictures and arrows, fading in one by one
  const n = 4, cellW = (cw - 30) / n, iy = yy + strip * 0.36, r = Math.min(cellW * 0.2, short ? 15 : 19);
  const caps = ['a sugar down', 'step 6 fills satchels', 'empty them in the vat', 'root +2 ATP'];
  const tt = o.t || 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, Math.min(1, (age - 0.45 - i * 0.22) / 0.3));
    const x = cx + 15 + cellW * (i + 0.5);
    ctx.save(); ctx.globalAlpha *= a;
    if (i === 0) drawOrb(ctx, c, x, iy, r * 0.8, tt, { glow: 0.6, split: false, splitK: 0, phos: 0 });
    else if (i === 1) { drawSatchel(ctx, c, x - r * 0.65, iy, r * 0.5, tt, { full: true, ph: 0 }); drawSatchel(ctx, c, x + r * 0.65, iy, r * 0.5, tt, { full: true, ph: 1 }); }
    else if (i === 2) { drawBottle(ctx, c, x - r * 0.75, iy + r * 0.9, r * 1.9, 1, tt, { lit: false }); drawSatchel(ctx, c, x + r * 0.75, iy, r * 0.5, tt, { empty: true, ph: 2 }); }
    else { rootIcon(ctx, c, x - r * 1.1, iy - r * 0.5, r * 1.15, false); drawCoin(ctx, c, x + r * 0.45, iy, r * 0.48, { spin: 0 }); drawCoin(ctx, c, x + r * 1.1, iy, r * 0.48, { spin: 0 }); }
    ctx.font = font(c, 800, short ? 12 : port ? 12 : 14, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    cardWrap(ctx, caps[i], cellW - 6).slice(0, 2).forEach((l, j) => ctx.fillText(l, x, iy + r * 1.25 + j * (short ? 14 : 16)));
    if (i < n - 1) drawGlyph(ctx, c, 'right', x + cellW / 2, iy, Math.max(7, r * 0.42), alpha(c.labelMuted, 0.8));
    ctx.restore();
  }
  const ga = Math.max(0, Math.min(1, (age - 1.1) / 0.4));
  chip(ctx, c, o.go || 'Tap to start', L.W / 2, cy + ch - (short ? 22 : 28), { bg: c.good, size: 16, alpha: ga });
  ctx.restore();
  return { x: cx, y: cy, w: cw, h: ch };
}

/**
 * The Level 3 hero gauge, top centre (P-130): "Root needs ATP" + 6 big notches (the clock of the
 * level; stalled look at 0) and the two satchels (none | empty NAD+ | full NADH; red ring while
 * jammed). o: { v, cap, stall, pulse, sat, jam 0..1, t, size, compact, reduced }. Returns the box.
 */
export function drawHeroGauge(ctx, c, cx, cy, o = {}) {
  const cap = o.cap || 6, v = Math.max(0, Math.min(cap, o.v || 0));
  const size = o.size || 16, stall = !!o.stall, t = o.t || 0;
  const nW = Math.round(size * 0.78), nH = Math.round(size * 1.3), gap = 4;
  const h = nH + 16, icon = size * 1.25, sr = size * 0.5;
  const label = stall ? 'Root stalled: no ATP' : 'Root needs ATP';
  const word = o.compact ? '' : o.sat === 'full' ? 'full' : o.sat === 'empty' ? 'empty' : '';
  ctx.save();
  ctx.font = font(c, 900, size, true);
  const lw = ctx.measureText(label).width;
  ctx.font = font(c, 800, size - 2, true);
  const ww = word ? ctx.measureText(word).width + 6 : 0;
  const left = 12 + icon + 6 + lw + 10 + cap * (nW + gap) - gap + 12;
  const right = 14 + sr * 2 * 2 + 10 + ww + 12;
  const w = left + right;
  const x = cx - w / 2, y = cy - h / 2;
  const shake = stall && !o.reduced ? Math.sin(t * 30) * 1.5 * Math.max(0, Math.sin(t * 2.2)) : 0;
  ctx.translate(shake, 0);
  rr(ctx, x, y + 4, w, h, h / 2); ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = stall ? mix(c.bgSurface, c.flame, 0.22) : c.bgSurface; ctx.fill();
  ctx.strokeStyle = stall ? c.flame : alpha(c.label, 0.28); ctx.lineWidth = stall ? 2.5 : 1.5; ctx.stroke();
  if (o.pulse > 0) { rr(ctx, x - 3, y - 3, w + 6, h + 6, h / 2 + 3); ctx.strokeStyle = alpha(c.good, o.pulse); ctx.lineWidth = 3; ctx.stroke(); }
  rootIcon(ctx, c, x + 12, cy - icon * 0.45, icon, stall);
  ctx.font = font(c, 900, size, true); ctx.fillStyle = stall ? c.flame : c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 12 + icon + 6, cy + 1);
  let nx = x + 12 + icon + 6 + lw + 10;
  const low = !stall && v < 1.5;
  for (let i = 0; i < cap; i++) {
    const f = Math.max(0, Math.min(1, v - i));
    rr(ctx, nx, cy - nH / 2, nW, nH, 4); ctx.fillStyle = alpha(c.label, 0.13); ctx.fill();
    if (f > 0) { const fh = nH * f; rr(ctx, nx, cy + nH / 2 - fh, nW, fh, 4); ctx.fillStyle = low ? c.flame : f < 1 ? mix(c.good, c.raised, 0.3) : c.good; ctx.fill(); }
    if (stall || (low && Math.floor(t * 3) % 2 === 0)) { ctx.save(); ctx.setLineDash([3, 2]); rr(ctx, nx, cy - nH / 2, nW, nH, 4); ctx.strokeStyle = c.flame; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); }
    nx += nW + gap;
  }
  // divider, then the two satchels
  const dx = x + left;
  ctx.strokeStyle = alpha(c.label, 0.2); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(dx, y + 6); ctx.lineTo(dx, y + h - 6); ctx.stroke();
  const jam = Math.max(0, Math.min(1, o.jam || 0));
  for (let i = 0; i < 2; i++) {
    const sx = dx + 14 + sr + i * (sr * 2 + 6);
    if (o.sat === 'full' || o.sat === 'empty') drawSatchel(ctx, c, sx, cy + 1, sr, o.reduced ? 0 : t, { full: o.sat === 'full', empty: o.sat === 'empty', ph: i * 2 });
    else { ctx.save(); ctx.setLineDash([3, 3]); rr(ctx, sx - sr, cy - sr * 0.55, sr * 2, sr * 1.5, sr * 0.45); ctx.strokeStyle = alpha(c.s5, 0.6); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); }
  }
  if (jam > 0) {
    const jx = dx + 14 + sr * 2 + 3, pr = sr * 2.6 + (o.reduced ? 0 : Math.sin(t * 8) * 2);
    ctx.beginPath(); ctx.ellipse(jx, cy + 1, pr, h * 0.46, 0, 0, TAU); ctx.strokeStyle = alpha(c.flame, jam); ctx.lineWidth = 3; ctx.stroke();
  }
  if (word) { ctx.font = font(c, 800, size - 2, true); ctx.fillStyle = o.sat === 'full' ? c.s5 : c.labelMuted; ctx.textAlign = 'left'; ctx.fillText(word, dx + 14 + sr * 4 + 10, cy + 1); }
  ctx.restore();
  return { x, y, w, h };
}

/** The jam, said once at the jaws (P-130): "No empty satchels: step 6 stops". Screen px, a 0..1. */
export function drawJamLabel(ctx, c, x, y, S, a) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, a);
  chip(ctx, c, 'No empty satchels: step 6 stops', x, y, { bg: c.flame, ink: c.bgDeep, size: Math.max(13, Math.min(17, Math.round(S * 0.16))) });
  ctx.restore();
}
