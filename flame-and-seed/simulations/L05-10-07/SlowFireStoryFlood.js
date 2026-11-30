/**
 * SlowFireStoryFlood - the props of the two Level 3 cutscenes (story spec 2.5 L3-in "The flood",
 * 2.6 L3-out "The water drains"), drawn by SlowFireStory.js drawProps on top of the picked
 * background (E: courtyard in monsoon rain; F: the pot at evening, draining) or the code set.
 * Set space 1600 x 900, as SlowFireStory.js. Tokens only (no hex), P = the comic palette.
 *
 *   drawFloodStoryProps(ctx, c, P, cut, p, age, t, o, an)
 *     o: { back, reduced, img, hands }   an: the BG_ANCHORS of the picture (pot, hole)
 *
 * Props (data in SlowFireStoryData.js):
 *   rain      moving rain streaks over the whole crop (front), drips on the floor (back)
 *   potFull   rings on the brimming pot's water (back)
 *   potCut    the pot cut open: soil grains, water rising into every gap, a few bubbles that stop
 *   drain     water trickling from the pot's base hole into a spreading puddle (back)
 *   lensUp    the brass Lens held up in Kabir's hand (front)
 *   bottle    the pink ethanol bottle in Kabir's hand (front)
 *   wetHair   raindrops on Kabir's hair (front)
 * Science guard (spec 10.4, 7.2): water fills the soil only; no swollen or burst cell or seed.
 */
import { alpha, mix, darken, lighten } from '../shared/StoryKit.js';
import { drawBottle } from './SlowFireRunKitFlood.js';

const TAU = Math.PI * 2;
const SW = 1600, SH = 900;
function hash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function inked(ctx, P, fill, w = 4) { ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke(); }

export function drawFloodStoryProps(ctx, c, P, cut, p, age, t, o = {}, an = {}) {
  const pr = p.props || {};
  const tt = o.reduced ? 0.4 : t;
  if (o.back) {
    if (pr.rain) floorDrips(ctx, c, tt, o.reduced);
    if (pr.potFull) potRings(ctx, c, an.pot || [830, 600], tt, o.reduced);
    if (pr.potCut) potCut(ctx, c, P, an.pot || [830, 600], age, tt, o.reduced);
    if (pr.drain) drain(ctx, c, P, an.hole || [830, 760], age, tt, o.reduced);
    return;
  }
  const H = o.hands;
  if (pr.lensUp && H) lens(ctx, c, P, H.x, H.y - H.h * 0.08, H.h * 0.085);
  if (pr.bottle && H) drawBottle(ctx, c, H.x, H.y + H.h * 0.06, H.h * 0.26, 1, tt, {});
  if (pr.wetHair) hairDrops(ctx, c, o.head, tt, o.reduced);
  if (pr.rain) rain(ctx, c, tt, o.reduced);
}

/** Slanted streaks over the whole set, moving down-left (one still frame in reduced motion). */
function rain(ctx, c, t, reduced) {
  ctx.save();
  ctx.strokeStyle = alpha(lighten(c.water, 0.7), 0.42);
  ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  const n = 90, len = 46, dx = -0.28;
  for (let i = 0; i < n; i++) {
    const sp = 900 + 400 * hash(i + 7);
    const y = ((hash(i + 3) * (SH + 200)) + (reduced ? 0 : t * sp)) % (SH + 200) - 100;
    const x = hash(i) * (SW + 300) - y * dx * 0.9;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * len, y + len); ctx.stroke();
  }
  ctx.restore();
}

/** Splash rings on the wet floor where drops land. */
function floorDrips(ctx, c, t, reduced) {
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const x = 120 + hash(i + 31) * 1360, y = 690 + hash(i + 51) * 190;
    const ph = reduced ? 0.4 : (t * (0.9 + hash(i) * 0.6) + hash(i + 71)) % 1;
    ctx.globalAlpha = 0.65 * (1 - ph);
    ctx.beginPath(); ctx.ellipse(x, y, 10 + ph * 34, 3 + ph * 8, 0, 0, TAU);
    ctx.strokeStyle = lighten(c.water, 0.6); ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

/** Rings on the water standing at the brim of the pot. */
function potRings(ctx, c, at, t, reduced) {
  const [x, y] = at;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const ph = reduced ? 0.5 : (t * 1.1 + i / 4) % 1;
    const ox = (hash(i + 5) - 0.5) * 120, oy = 6 + (hash(i + 9) - 0.5) * 10;
    ctx.globalAlpha = 0.8 * (1 - ph);
    ctx.beginPath(); ctx.ellipse(x + ox, y + oy, 6 + ph * 26, 2 + ph * 6, 0, 0, TAU);
    ctx.strokeStyle = lighten(c.water, 0.7); ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

/**
 * The pot cut open (drawn over the picture's pot): the soil, then water rising into the gaps
 * between the grains over about 2 s; a few air bubbles leave the soil and then no more come.
 */
function potCut(ctx, c, P, at, age, t, reduced) {
  const [x, rim] = at;
  const top = rim - 6, base = rim + 210, hw = 136;
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(x - hw * 0.92, top);
    ctx.quadraticCurveTo(x - hw * 1.12, top + 120, x - hw * 0.56, base);
    ctx.lineTo(x + hw * 0.56, base);
    ctx.quadraticCurveTo(x + hw * 1.12, top + 120, x + hw * 0.92, top);
    ctx.closePath();
  };
  const clay = darken(mix(c.wood, c.flame, 0.3), 0.12);   // earthy, to sit with the knocked-back picture
  ctx.save();
  // the clay wall (thick), then the inside
  shape(); inked(ctx, P, clay, 6);
  ctx.save();
  ctx.translate(x, top + 10); ctx.scale(0.88, 0.9); ctx.translate(-x, -(top + 10));
  shape(); ctx.clip();
  const soil = darken(mix(c.waste, c.s8, 0.35), 0.3);
  ctx.fillStyle = soil; ctx.fillRect(x - hw * 1.3, top - 10, hw * 2.6, base - top + 30);
  // water rising through the gaps (from the bottom up), with a lit surface
  const wk = reduced ? 1 : ease((age - 0.3) / 2.0);
  const wy = base + 10 - (base - top + 10) * wk;
  ctx.fillStyle = alpha(mix(c.water, soil, 0.35), 0.88);
  ctx.fillRect(x - hw * 1.3, wy, hw * 2.6, base - wy + 30);
  ctx.fillStyle = alpha(lighten(c.water, 0.6), 0.9); ctx.fillRect(x - hw * 1.3, wy - 2, hw * 2.6, 4);
  // the grains: they stay put; the gaps between them go blue
  for (let i = 0; i < 70; i++) {
    const gx = x - hw + hash(i + 2) * hw * 2, gy = top + 14 + hash(i + 202) * (base - top - 10);
    const r = 9 + 9 * hash(i + 402);
    ctx.beginPath(); ctx.ellipse(gx, gy, r, r * 0.75, hash(i) * 3, 0, TAU);
    ctx.fillStyle = mix(soil, c.broth, 0.25 + 0.25 * hash(i + 9)); ctx.fill();
    ctx.strokeStyle = alpha(P.ink, 0.6); ctx.lineWidth = 2; ctx.stroke();
  }
  // a few bubbles leave the soil, then stop (the air is gone)
  for (let i = 0; i < 5; i++) {
    const start = 0.4 + i * 0.35;
    const u = reduced ? (i < 2 ? 0.5 : -1) : (age - start) / 1.1;
    if (u < 0 || u > 1) continue;
    const bx = x + (hash(i + 77) - 0.5) * hw * 1.2, by = base - 20 - (base - top) * u;
    ctx.beginPath(); ctx.arc(bx, by, 8 - i, 0, TAU);
    ctx.fillStyle = alpha(lighten(c.water, 0.8), 0.6); ctx.fill();
    ctx.strokeStyle = lighten(c.water, 0.85); ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
  // the cut edge
  ctx.save(); ctx.translate(x, top + 10); ctx.scale(0.88, 0.9); ctx.translate(-x, -(top + 10));
  shape(); ctx.strokeStyle = P.ink; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
  // rim band
  ctx.beginPath(); ctx.rect(x - hw * 1.0, top - 14, hw * 2.0, 22); inked(ctx, P, darken(clay, 0.08), 5);
  ctx.restore();
  void SW;
}

/** Water trickling from the base hole: a falling stream, a spreading puddle, rings. */
function drain(ctx, c, P, at, age, t, reduced) {
  const [x, y] = at;
  const k = reduced ? 1 : ease(age / 1.4);
  const wat = mix(c.water, c.s1, 0.15);
  ctx.save();
  // the puddle spreads on the floor below the hole
  const py = y + 40;
  ctx.beginPath(); ctx.ellipse(x + 30, py, 60 + 150 * k, 10 + 22 * k, 0, 0, TAU);
  ctx.fillStyle = alpha(mix(wat, c.bgDeep, 0.25), 0.4); ctx.fill();
  ctx.strokeStyle = alpha(lighten(wat, 0.5), 0.55); ctx.lineWidth = 2.5; ctx.stroke();
  // the stream: a wobbling ribbon from the hole down to the puddle
  const wob = reduced ? 0 : Math.sin(t * 9) * 2;
  ctx.beginPath();
  ctx.moveTo(x - 7, y); ctx.quadraticCurveTo(x - 4 + wob, (y + py) / 2, x - 2, py);
  ctx.lineTo(x + 8, py); ctx.quadraticCurveTo(x + 6 + wob, (y + py) / 2, x + 7, y); ctx.closePath();
  ctx.fillStyle = alpha(lighten(wat, 0.4), 0.95); ctx.fill();
  ctx.strokeStyle = alpha(P.ink, 0.5); ctx.lineWidth = 2; ctx.stroke();
  // drops and rings
  for (let i = 0; i < 3; i++) {
    const ph = reduced ? 0.45 : (t * 1.6 + i / 3) % 1;
    ctx.globalAlpha = 0.9 * (1 - ph);
    ctx.beginPath(); ctx.ellipse(x + 2, py, 8 + ph * 40, 2 + ph * 9, 0, 0, TAU);
    ctx.strokeStyle = lighten(wat, 0.75); ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

/** The brass Lens held up (screen of the set), glass catching the light. */
function lens(ctx, c, P, x, y, r) {
  const brass = mix(c.warning, c.flame, 0.25);
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x + r * 0.5, y + r * 0.8); ctx.lineTo(x + r * 0.95, y + r * 1.8);
  ctx.strokeStyle = P.ink; ctx.lineWidth = r * 0.42; ctx.lineCap = 'round'; ctx.stroke();
  ctx.strokeStyle = darken(brass, 0.2); ctx.lineWidth = r * 0.26; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.55); ctx.fill();
  ctx.strokeStyle = P.ink; ctx.lineWidth = r * 0.36; ctx.stroke();
  ctx.strokeStyle = brass; ctx.lineWidth = r * 0.22; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 3.4, 4.6);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.9), 0.9); ctx.lineWidth = r * 0.12; ctx.stroke();
  ctx.restore();
}

/** Raindrops on Kabir's hair (head: { x, y, r } in set px), sliding a little. */
function hairDrops(ctx, c, head, t, reduced) {
  if (!head) return;
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * (0.15 + 0.7 * hash(i + 13));
    const ph = reduced ? 0.3 : (t * 0.5 + hash(i + 3)) % 1;
    const x = head.x + Math.cos(a) * head.r * 0.95, y = head.y + Math.sin(a) * head.r * 0.95 + ph * head.r * 0.25;
    const r = head.r * (0.07 + 0.04 * hash(i + 23));
    ctx.beginPath(); ctx.moveTo(x, y - r * 1.6); ctx.quadraticCurveTo(x + r, y, x, y + r); ctx.quadraticCurveTo(x - r, y, x, y - r * 1.6);
    ctx.fillStyle = alpha(lighten(c.water, 0.75), 0.9); ctx.fill();
    ctx.strokeStyle = alpha(darken(c.water, 0.3), 0.8); ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.restore();
}
