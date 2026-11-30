/**
 * SlowFireFilms - the Slow Fire cutscenes as short animated films, in the style of the lesson
 * openers (shared/ColdOpenScene.js + shared/OpenerKit.js) and of LightTillDawnFilms.js: one
 * backdrop picture, a slow camera, Ajji's owner busts sliding in from the lower left and swapping
 * pose per line, Kabir (KabirRig body) acting in the picture, and props that act each line out.
 * No speech bubbles: SlowFireStory.js lays the subtitles under the film. Everything drawn is a
 * pure function of the film time t (no clock, no Math.random), so a seek gives any still.
 *
 * FILMS[id](T) -> spec, where T = { s: line starts, d: line lengths, end, fills, id }.
 * A spec: {
 *   bg:     [[t, 'A'], ...]       backdrop ids (media/slow-fire/bg-<id>.jpg), a dip to dark on a change
 *   dim:    0..1                  how far the picture is knocked back (less colour + a dark veil)
 *   cam:    [[t, x, y, zoom, px?]] world point (1600 x 900 set space) at the middle of the frame;
 *                                  px = the x of the centre of interest in the narrow portrait crop
 *   rain, night: keys [[t, v]]    rain amount, dark veil (0..1); world layers with light() open it
 *   flash:  [t, ...]              lightning (none in reduced motion)
 *   world:  [{ draw(ctx, F), front?, light?(F) -> [[x, y, r, k], ...] }]   in world px
 *   kabir:  [{ t, pose, expr, x, y, h, face, prop?, shrink?, off? }]  Kabir's keys (world px):
 *                                  each key holds from t; pose and place blend in over 0.45 s
 *   cast:   [{ src, t0, t1, h?, ring? }]   Ajji's owner busts (media/cast/<src>.png), lower left
 *   inserts:[{ t0, t1, w, h, side?, draw(ctx, F, u) }]   a small explaining card, upper middle
 *   sfx:    [{ word, t, at: [x, y] }]      a short animated word in the scene (aria-hidden)
 * }
 * Colours: tokens only. Light and dark ink are picked by luma (tones(c).lite / .dark), as
 * ColdOpenScene does, so the props read on the same pictures in both themes.
 * Science (SlowFireRun.design.md 1-2): energy is caught as ATP coins only in small steps; one big
 * burn (the diya) turns all of it into heat; after glycolysis most of the sugar's energy is still
 * in the two halves; without air the rest stays in the ethanol (the bottle).
 */
import { alpha, mix, darken, lighten, font, rr } from '../shared/StoryKit.js';
import { kv, hz } from '../shared/OpenerKit.js';
import { drawKabirBody, kabirPose, blendPose } from '../shared/CastKit.js';
import { kabirHand } from '../shared/KabirRig.js';
import { drawOrb, drawCoin } from './SlowFireRunKit.js';
import { drawBottle } from './SlowFireRunKitFlood.js';
import { drawFloodStoryProps } from './SlowFireStoryFlood.js';
import { fillLine, fillNum } from './SlowFireStoryData.js';

const TAU = Math.PI * 2;
export const WORLD = [1600, 900];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
const backE = (u) => { u = cl(u); return 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); };
const ramp = (t, t0, d) => sm((t - t0) / Math.max(1e-6, d));
/** 0..1 while t is inside [t0, t1], with soft edges f seconds long. */
const win = (t, t0, t1, f = 0.3) => Math.min(ramp(t, t0, f), 1 - ramp(t, t1 - f, f));

/**
 * Per picture (owner picks 2026-11-27): flip = mirror it; the rest are where the picture's own
 * objects are, in set space, so the props sit on them.
 */
export const BG_ANCHORS = {
  A: { pot: [750, 770], diya: [973, 765] },
  B: { flip: true, seed: [1229, 461], seedS: 1.25 },
  C: { flip: true, glass: [1165, 772], jar: [1126, 676] },
  D: { shootBase: [802, 468], clouds: [260, 150] },
  E: { pot: [1265, 505] },
  F: { pot: [1000, 572], hole: [998, 790] },
  G: { page: [806, 806], cup: [1050, 668], lamp: [740, 430], seedling: [1420, 450], leaf: [1422, 410] },
};

// -- Tones ---------------------------------------------------------------------------------

function rgb(col) {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(mix(col, col, 0));
  return m ? { r: +m[1], g: +m[2], b: +m[3] } : { r: 128, g: 128, b: 128 };
}
const luma = (col) => { const q = rgb(col); return (0.2126 * q.r + 0.7152 * q.g + 0.0722 * q.b) / 255; };

/** The film tones: the same on the pictures in both themes. */
export function tones(c) {
  const labelLight = luma(c.label) > 0.5;
  const lite = labelLight ? c.label : c.bgDeep;
  const dark = labelLight ? c.bgDeep : c.label;
  // a token at full value: same hue, so it glows on the picture in the light theme too
  const bright = (col) => {
    const q = rgb(col);
    const k = 255 / Math.max(1, q.r, q.g, q.b);
    return mix(`rgb(${Math.round(q.r * k)}, ${Math.round(q.g * k)}, ${Math.round(q.b * k)})`, lite, 0.14);
  };
  const flame = bright(c.flame), gold = bright(c.warning);
  return {
    lite, dark, flame, gold,
    warm: mix(flame, gold, 0.55),
    leaf: bright(c.good), water: bright(c.water), hot: bright(c.bad),
    glass: mix(bright(c.glass), lite, 0.4),
    smoke: mix(lite, dark, 0.3),
    glow: bright(c.accent),
    card: alpha(dark, 0.8),
  };
}

// -- Small drawing helpers (world or card units; tokens only) ---------------------------------

function glow(ctx, x, y, r, col, a = 1) {
  if (r <= 1 || a <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(col, 0.55 * a)); g.addColorStop(0.45, alpha(col, 0.18 * a)); g.addColorStop(1, alpha(col, 0));
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}
function inked(ctx, ink, fill, w = 4) {
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke();
}
function label(ctx, c, text, x, y, size, col, align = 'center', weight = 800) {
  ctx.font = font(c, weight, size, true); ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = col; ctx.fillText(text, x, y);
}
function arrow(ctx, tn, x0, y0, x1, y1, col, w = 6) {
  const a = Math.atan2(y1 - y0, x1 - x0), hl = w * 3.2;
  for (const [lw, cc] of [[w + 4, tn.dark], [w, col]]) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(a) * hl * 0.6, y1 - Math.sin(a) * hl * 0.6);
    ctx.strokeStyle = cc; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(a) * hl + Math.sin(a) * hl * 0.6, y1 - Math.sin(a) * hl - Math.cos(a) * hl * 0.6);
  ctx.lineTo(x1 - Math.cos(a) * hl - Math.sin(a) * hl * 0.6, y1 - Math.sin(a) * hl + Math.cos(a) * hl * 0.6);
  ctx.closePath(); inked(ctx, tn.dark, col, 3);
}
/** A heat wisp rising from (x, y): u 0..1 along its life. */
function wisp(ctx, x, y, u, h, col, w = 4) {
  if (u <= 0 || u >= 1) return;
  const a = Math.sin(Math.PI * u);
  ctx.strokeStyle = alpha(col, 0.85 * a); ctx.lineWidth = w; ctx.lineCap = 'round';
  const yy = y - h * u;
  ctx.beginPath(); ctx.moveTo(x, yy + 30);
  ctx.bezierCurveTo(x + 12, yy + 18, x - 12, yy + 8, x, yy - 6); ctx.stroke();
}

/** The diya's flame on its wick at (x, y), k = size 0..1, with its glow. */
function flame(ctx, F, x, y, k, gl = 1) {
  const { c, tn, t, reduced } = F;
  if (k <= 0.01) return;
  const fl = reduced ? 1 : 1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 29);
  glow(ctx, x, y - 20, 300 * gl * k, tn.warm, 0.9 * k);
  const h = 54 * k * fl, w = 17 * k;
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.quadraticCurveTo(x + w * 1.3, y - h * 0.3, x, y + 6); ctx.quadraticCurveTo(x - w * 1.3, y - h * 0.3, x, y - h); ctx.closePath();
  inked(ctx, tn.dark, tn.flame, 3);
  ctx.beginPath(); ctx.moveTo(x, y - h * 0.62); ctx.quadraticCurveTo(x + w * 0.6, y - h * 0.15, x, y + 3); ctx.quadraticCurveTo(x - w * 0.6, y - h * 0.15, x, y - h * 0.62);
  ctx.fillStyle = lighten(c.warning, 0.45); ctx.fill();
}

function seedShape(ctx, c, ink, x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.25, r * 0.85, 0, 0, TAU); inked(ctx, ink, mix(c.mold, c.broth, 0.35), Math.max(1.5, r * 0.18));
  ctx.beginPath(); ctx.ellipse(-r * 0.15, 0, r * 0.25, r * 0.12, 0, 0, TAU); ctx.fillStyle = lighten(c.broth, 0.6); ctx.fill();
  ctx.restore();
}

/** The root's centre line from the seed at (x, y): a cubic, u 0..1. */
function rootAt(x, y, u) {
  const pts = [[x + 40, y + 34], [x + 80, y + 110], [x + 130, y + 150], [x + 260, y + 160]];
  const [a, b, cc, d] = pts, v = 1 - u;
  return [v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * cc[0] + u * u * u * d[0], v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * cc[1] + u * u * u * d[1]];
}
/** The moong seed, split, with its white root (grow 0..1). */
function seedAndRoot(ctx, F, at, grow, seedS = 1, split = 1) {
  const { c, tn } = F;
  const [x, y] = at;
  if (grow > 0) {
    const n = 40, m = Math.max(2, Math.round(n * grow));
    const line = [];
    for (let i = 0; i <= m; i++) line.push(rootAt(x, y, i / n));
    const white = lighten(c.broth, 0.82);
    for (const [w, col] of [[30, tn.dark], [22, white]]) {
      ctx.beginPath(); line.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    }
    const tip = line[line.length - 1];
    ctx.strokeStyle = alpha(white, 0.9); ctx.lineWidth = 2.5;
    for (let i = 0; i < 6 && grow > 0.6; i++) { const q = line[Math.max(0, line.length - 4 - i * 2)]; ctx.beginPath(); ctx.moveTo(q[0], q[1] + 10); ctx.lineTo(q[0] + 4 - i, q[1] + 26 + i * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(tip[0], tip[1], 10, 0, TAU); ctx.fillStyle = lighten(c.broth, 0.6); ctx.fill();
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35); ctx.scale(seedS, seedS);
  ctx.beginPath(); ctx.ellipse(0, 0, 92, 62, 0, 0, TAU); inked(ctx, tn.dark, darken(mix(c.mold, c.broth, 0.25), 0.2), 6);
  // the coat cracks open as the root comes
  ctx.beginPath(); ctx.moveTo(-70, -10); ctx.quadraticCurveTo(0, 18 + 6 * split, 80, 0); ctx.strokeStyle = tn.dark; ctx.lineWidth = 3 + 3 * split; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(10, 18, 62, 28, 0.1, 0, TAU); ctx.fillStyle = darken(lighten(c.broth, 0.55), 0.15); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-30, -26, 22, 9, -0.3, 0, TAU); ctx.fillStyle = alpha(lighten(c.broth, 0.8), 0.6); ctx.fill();
  ctx.restore();
}

/** The limewater glass (bottom centre at): milk 0..1, a straw (or a tube), bubbles while it clouds. */
function limeGlass(ctx, F, at, milk, o = {}) {
  const { c, tn, t, reduced } = F;
  const [x, y] = at, w = 86, h = 124;
  const glass = (close) => { ctx.beginPath(); ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x - w * 0.4, y); ctx.lineTo(x + w * 0.4, y); ctx.lineTo(x + w / 2, y - h); if (close) ctx.closePath(); };
  ctx.beginPath(); ctx.moveTo(x - w * 0.47, y - h * 0.78); ctx.lineTo(x - w * 0.4, y - 3); ctx.lineTo(x + w * 0.4, y - 3); ctx.lineTo(x + w * 0.47, y - h * 0.78); ctx.closePath();
  ctx.fillStyle = mix(lighten(c.water, 0.6), lighten(c.broth, 0.88), milk); ctx.fill();
  if (milk > 0) { ctx.fillStyle = alpha(lighten(c.broth, 0.92), 0.6 * milk); ctx.fill(); }
  ctx.fillStyle = alpha(lighten(c.water, 0.85), 0.35); glass(true); ctx.fill();
  if (o.straw !== false) {
    ctx.beginPath(); ctx.moveTo(x + 6, y - 14); ctx.lineTo(x + 30, y - h - 46); ctx.lineTo(x + 6, y - h - 62);
    ctx.strokeStyle = tn.dark; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = c.s4; ctx.lineWidth = 6; ctx.stroke();
  }
  const bub = o.bubbles || 0;
  if (bub > 0.01) {
    for (let i = 0; i < 7; i++) {
      const u = reduced ? (i + 0.5) / 7 : ((t * 0.9 + i / 7) % 1), bx = x + (o.straw === false ? -10 : 8) + Math.sin(i * 2.3 + (reduced ? 0 : t * 3)) * 12, by = y - 16 - u * h * 0.62;
      ctx.beginPath(); ctx.arc(bx, by, 4.5 + 2.5 * hz(i, 4), 0, TAU); ctx.strokeStyle = alpha(tn.dark, 0.7 * bub); ctx.lineWidth = 2.5; ctx.stroke();
    }
  }
  glass(false); ctx.strokeStyle = tn.dark; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y - h, w / 2, 7, 0, 0, TAU); ctx.strokeStyle = tn.dark; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - w * 0.3, y - h * 0.85); ctx.lineTo(x - w * 0.25, y - h * 0.2); ctx.strokeStyle = alpha(lighten(c.water, 0.9), 0.8); ctx.lineWidth = 5; ctx.stroke();
}

/** A tube from the sprout jar's lid down into a glass (k = how much of it is laid). */
function jarTube(ctx, F, jar, gl, k) {
  const { c, tn } = F;
  const [jx, jy] = jar, [gx, gy] = gl;
  const a = [jx - 6, jy - 92], b = [gx + 4, gy - 30];
  rr(ctx, jx - 26, jy - 104, 52, 18, 6); inked(ctx, tn.dark, mix(c.wood, c.broth, 0.3), 4);
  if (k <= 0.01) return;
  const pt = (u) => {
    const p1 = [a[0] - 4, a[1] - 80], p2 = [b[0] + 30, b[1] - 190], v = 1 - u;
    return [v * v * v * a[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * b[0], v * v * v * a[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * b[1]];
  };
  const path = () => { ctx.beginPath(); for (let i = 0; i <= 30 * k; i++) { const q = pt(i / 30); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } };
  path(); ctx.strokeStyle = tn.dark; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  path(); ctx.strokeStyle = lighten(c.water, 0.65); ctx.lineWidth = 7; ctx.stroke();
}

/** Kabir's brass Lens (centre x, y; r = glass radius). */
function handLens(ctx, c, ink, x, y, r, shine = 0) {
  const brass = mix(c.warning, c.wood, 0.3);
  ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.lineTo(x + r * 0.35, y + r * 2.3); ctx.strokeStyle = ink; ctx.lineWidth = r * 0.5; ctx.lineCap = 'round'; ctx.stroke();
  ctx.strokeStyle = darken(c.wood, 0.1); ctx.lineWidth = r * 0.3; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = alpha(lighten(c.water, 0.8), 0.55 + 0.4 * shine); ctx.fill();
  ctx.strokeStyle = ink; ctx.lineWidth = r * 0.42; ctx.stroke();
  ctx.strokeStyle = brass; ctx.lineWidth = r * 0.26; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.35, 3.6, 4.9); ctx.strokeStyle = alpha(lighten(c.broth, 0.9), 0.9); ctx.lineWidth = r * 0.14; ctx.stroke();
}

function purse(ctx, c, ink, x, y, r) {
  const cloth = mix(c.s6, c.s8, 0.4);
  ctx.beginPath(); ctx.moveTo(x - r * 0.5, y - r * 0.55); ctx.quadraticCurveTo(x - r * 1.05, y + r * 0.9, x, y + r * 0.9); ctx.quadraticCurveTo(x + r * 1.05, y + r * 0.9, x + r * 0.5, y - r * 0.55); ctx.closePath();
  inked(ctx, ink, cloth, Math.max(2, r * 0.12));
  ctx.beginPath(); ctx.moveTo(x - r * 0.55, y - r * 0.5); ctx.lineTo(x + r * 0.55, y - r * 0.5); ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, r * 0.12); ctx.stroke();
  drawCoin(ctx, c, x + r * 0.15, y - r * 0.6, r * 0.32, {});
  drawCoin(ctx, c, x - r * 0.25, y - r * 0.7, r * 0.3, {});
}

function pencil(ctx, c, ink, x, y, h, t) {
  const L = h * 0.2, a = -2.2 + Math.sin(t * 9) * 0.06;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.beginPath(); ctx.rect(-L * 0.25, -h * 0.014, L, h * 0.028); inked(ctx, ink, c.warning, 3);
  ctx.beginPath(); ctx.moveTo(-L * 0.25, -h * 0.014); ctx.lineTo(-L * 0.25 - h * 0.04, 0); ctx.lineTo(-L * 0.25, h * 0.014); ctx.closePath(); inked(ctx, ink, lighten(c.wood, 0.4), 2.5);
  ctx.beginPath(); ctx.rect(L * 0.75 - h * 0.02, -h * 0.014, h * 0.02, h * 0.028); ctx.fillStyle = c.s6; ctx.fill();
  ctx.restore();
}

/** A low moodha stool under a seated Kabir; feet at (x, y). */
function stool(ctx, c, ink, x, y, h) {
  const w = h * 0.34, top = y - h * 0.27;
  const cane = mix(c.wood, c.warning, 0.35);
  ctx.beginPath(); ctx.moveTo(x - w / 2, top); ctx.lineTo(x + w / 2, top);
  ctx.quadraticCurveTo(x + w * 0.3, (top + y) / 2, x + w / 2, y); ctx.lineTo(x - w / 2, y);
  ctx.quadraticCurveTo(x - w * 0.3, (top + y) / 2, x - w / 2, top); ctx.closePath();
  inked(ctx, ink, cane, 4);
  ctx.beginPath(); ctx.ellipse(x, top, w / 2, h * 0.035, 0, 0, TAU); inked(ctx, ink, lighten(cane, 0.2), 3.5);
}

/** The burnt-out diya: a black wick curled on the cup's rim at (x, y), and a last thread of smoke. */
function coldWick(ctx, F, at) {
  const { tn, t, reduced } = F;
  const [x, y] = at;
  ctx.beginPath(); ctx.moveTo(x - 16, y + 2); ctx.quadraticCurveTo(x - 2, y - 8, x + 2, y - 26);
  ctx.strokeStyle = tn.dark; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 2, y - 27, 4, 0, TAU); ctx.fillStyle = mix(tn.dark, tn.smoke, 0.3); ctx.fill();
  const u = reduced ? 0.4 : (t / 2.8) % 1;
  for (let i = 0; i < 6; i++) {
    const ui = cl(u * 1.2 - i * 0.09);
    const yy = y - 32 - 120 * ui, xx = x + 2 + Math.sin(ui * 5 + i) * 10 * ui;
    ctx.fillStyle = alpha(tn.smoke, 0.8 * (1 - ui) * Math.min(1, ui * 6));
    ctx.beginPath(); ctx.arc(xx, yy, 4 + 9 * ui, 0, TAU); ctx.fill();
  }
}

/** Kabir's card on the Ledger's right page: his own numbers, written in (k 0..1). */
function ledgerCard(ctx, F, at, k) {
  const { c, tn } = F;
  const [x, y] = at;
  const w = 238, h = 150;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(-0.05);
  ctx.fillStyle = alpha(tn.dark, 0.35); ctx.fillRect(-w / 2 + 6, -h / 2 + 7, w, h);
  ctx.fillStyle = lighten(c.broth, 0.75); ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = tn.dark; ctx.lineWidth = 3; ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = alpha(c.s1, 0.35); ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-w / 2 + 10, -h / 2 + 50 + i * 40); ctx.lineTo(w / 2 - 10, -h / 2 + 50 + i * 40); ctx.stroke(); }
  const rows = [F.fill('With air: {a}'), F.fill('Without air: {b}'), F.fill('for {s} sugars')];
  const total = rows.reduce((a, r) => a + r.length, 0);
  let left = cl(k) * total;
  ctx.font = font(c, 700, 23, true); ctx.fillStyle = darken(c.s1, 0.35); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  rows.forEach((r, i) => {
    const n = Math.min(r.length, Math.floor(left)); left -= r.length;
    if (n > 0) ctx.fillText(r.slice(0, n), -w / 2 + 16, -h / 2 + 44 + i * 40);
  });
  ctx.restore();
}

/** Soil crumbs pushed up where the shoot comes through (g 0..1). */
function crumbs(ctx, F, at, g) {
  const { c, tn } = F;
  const [x, y] = at;
  const soil = darken(mix(c.wood, c.broth, 0.2), 0.45);
  ctx.beginPath(); ctx.ellipse(x, y + 2, 46, 6 + 14 * g, 0, Math.PI, TAU); ctx.closePath(); inked(ctx, tn.dark, soil, 3);
  ctx.strokeStyle = tn.dark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 24, y - 4); ctx.lineTo(x - 12, y - 12 * g); ctx.moveTo(x + 22, y - 3); ctx.lineTo(x + 14, y - 13 * g); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1, far = 34 + 26 * hz(i, 2) + i * 6, peak = 26 + 34 * hz(i, 7);
    const u = cl(g * 1.6 - i * 0.09);
    const px = x + side * far * u, py = y - 4 - peak * Math.sin(Math.PI * u) + 4 * u;
    const r = 4 + 4 * hz(i, 3);
    ctx.beginPath(); ctx.ellipse(px, py, r * 1.25, r, hz(i, 1) * 3, 0, TAU); inked(ctx, tn.dark, lighten(soil, 0.15 * hz(i, 9)), 2);
  }
}

/** Rain clouds rolling in over the picture's own clouds; k 0..1. */
function rainClouds(ctx, F, at, k) {
  const { c, tn } = F;
  const [x, y] = at;
  if (k <= 0.01) return;
  ctx.fillStyle = alpha(darken(c.waste, 0.5), 0.28 * k); ctx.fillRect(0, 0, WORLD[0], 380);
  const grey = darken(c.waste, 0.35);
  ctx.save(); ctx.globalAlpha *= k;
  for (let j = 0; j < 3; j++) {
    const cx = x - 200 + j * 300 + 220 * k, cy = y - 30 + j * 34, sc = 1 - j * 0.12;
    const puffs = [[-120, 18, 50], [-60, -8, 62], [10, -22, 74], [84, -4, 58], [140, 18, 44]];
    const pass = (pad, col) => {
      ctx.fillStyle = col;
      for (const [dx, dy, r] of puffs) { ctx.beginPath(); ctx.ellipse(cx + dx * sc, cy + dy * sc, (r + pad) * 1.25 * sc, (r + pad) * 0.8 * sc, 0, 0, TAU); ctx.fill(); }
      ctx.beginPath(); ctx.rect(cx - 150 * sc, cy + 10 * sc, 300 * sc, (36 + pad) * sc); ctx.fill();
    };
    pass(4, tn.dark); pass(0, mix(grey, c.s1, 0.12 * j));
    ctx.fillStyle = alpha(darken(grey, 0.3), 0.6);
    ctx.beginPath(); ctx.ellipse(cx, cy + 34 * sc, 140 * sc, 14 * sc, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** One sugar and the fork to its two ways (air bubbles left, flood water right); k 0..1. */
function twoWays(ctx, F, ox, oy, s, k) {
  const { c, tn, t, reduced } = F;
  if (k <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.translate(ox, oy); ctx.scale(s, s);
  for (const sd of [-1, 1]) {
    const col = sd < 0 ? tn.glass : mix(tn.water, tn.lite, 0.2);
    const grow = reduced ? 1 : sm(k * 1.4 - 0.2);
    const qx = sd * 250, qy = 30, ex = sd * (120 + 240 * grow), ey = 40 + 140 * grow;
    ctx.beginPath(); ctx.moveTo(sd * 70, 40); ctx.quadraticCurveTo(qx * grow, qy, ex, ey);
    ctx.strokeStyle = tn.dark; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 13; ctx.stroke();
    const a = Math.atan2(ey - qy, ex - qx * grow), hl = 58, hw2 = 34;
    const tx = ex + Math.cos(a) * hl * 0.7, ty = ey + Math.sin(a) * hl * 0.7;
    ctx.beginPath(); ctx.moveTo(tx, ty);
    ctx.lineTo(tx - Math.cos(a) * hl + Math.sin(a) * hw2, ty - Math.sin(a) * hl - Math.cos(a) * hw2);
    ctx.lineTo(tx - Math.cos(a) * hl - Math.sin(a) * hw2, ty - Math.sin(a) * hl + Math.cos(a) * hw2);
    ctx.closePath(); inked(ctx, tn.dark, col, 5);
  }
  for (let i = 0; i < 5; i++) {
    const bx = -400 + (i - 2) * 46, by = 310 - (i % 2) * 40 - (reduced ? 0 : ((t * 0.4 + i * 0.2) % 1) * 30);
    ctx.beginPath(); ctx.arc(bx, by, 16 + (i % 3) * 4, 0, TAU); ctx.fillStyle = alpha(lighten(c.glass, 0.3), 0.55); ctx.fill();
    ctx.strokeStyle = tn.dark; ctx.lineWidth = 4; ctx.stroke();
  }
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    for (let x = 290; x <= 530; x += 10) { const y = 260 + r * 38 + Math.sin(x * 0.05 + (reduced ? 0 : t * 1.5) + r) * 9; if (x === 290) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.strokeStyle = tn.dark; ctx.lineWidth = 9; ctx.stroke();
    ctx.strokeStyle = tn.water; ctx.lineWidth = 5; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, 86, 0, TAU); ctx.fillStyle = tn.dark; ctx.fill();
  drawOrb(ctx, c, 0, 0, 74, reduced ? 0.4 : t, { glow: 1, split: false });
  ctx.restore();
}

/** A row of ATP coins that pop in one by one: n shown (0..max), centre (x, y). */
function coinRow(ctx, F, x, y, n, r, max = 8) {
  const { c } = F;
  const m = Math.max(0, Math.min(max, n));
  const full = Math.max(1, Math.ceil(m)), gap = r * 2.3;
  for (let i = 0; i < full; i++) {
    const u = cl(m - i);
    if (u <= 0) continue;
    const s = F.reduced ? 1 : backE(u);
    ctx.save(); ctx.translate(x + (i - (full - 1) / 2) * gap, y); ctx.scale(s, s);
    drawCoin(ctx, c, 0, 0, r, {});
    ctx.restore();
  }
}

// -- Kabir --------------------------------------------------------------------------------------

/** Kabir's state at t from spec.kabir keys: place, pose blend, alpha, the key in force. */
function kabirAt(spec, t, reduced) {
  const K = spec.kabir;
  if (!K || !K.length) return null;
  let i = -1;
  for (let j = 0; j < K.length; j++) if (t >= K[j].t) i = j;
  if (i < 0) return null;
  const k = K[i], p = i > 0 ? K[i - 1] : null;
  const tt = reduced ? 0.4 : t;
  if (k.off) {
    // stepping out: the last pose fades over 0.3 s
    if (!p || p.off) return null;
    const a = 1 - ramp(t, k.t, 0.3);
    if (a <= 0.01) return null;
    return { ...p, k: p, a, pose: kabirPose(p.pose, tt), tt };
  }
  const fresh = !p || p.off;
  const u = fresh ? 1 : (reduced ? ramp(t, k.t, 0.25) : ramp(t, k.t, k.move || 0.45));
  const P = fresh ? k : p;
  const pose = u >= 1 ? kabirPose(k.pose, tt) : blendPose(kabirPose(P.pose, tt), kabirPose(k.pose, tt), u);
  const x = P.x + (k.x - P.x) * u, y = P.y + (k.y - P.y) * u, h = P.h + (k.h - P.h) * u;
  let a = 1, dy = 0;
  if (fresh) {
    a = ramp(t, k.t, 0.3);
    if (!reduced && k.drop) dy = -k.drop * (1 - backE((t - k.t) / 0.6));
  }
  return { x, y: y + dy, h, face: k.face || 1, expr: k.expr || 'neutral', pose, a, k, tt };
}

/** Draw Kabir (world units) with the prop in his hand; returns the hand point. */
function drawKabir(ctx, F, s) {
  const { c, tn, t, reduced } = F;
  const { x, y, h, face, pose, k } = s;
  ctx.save(); ctx.globalAlpha *= s.a;
  if (k.pose === 'sit' || k.pose === 'write') stool(ctx, c, tn.dark, x - face * h * 0.04, y, h);
  drawKabirBody(ctx, c, x, y, h, pose, { face, expr: s.expr, t: s.tt, blink: k.blink });
  const hd = kabirHand(pose, h, { face });
  const H = { x: x + hd.x, y: y + hd.y, h };
  const tt = reduced ? 0.4 : t;
  if (k.prop === 'seed') seedShape(ctx, c, tn.dark, H.x, H.y + h * 0.02, h * 0.035, 0.5);
  if (k.prop === 'purse') purse(ctx, c, tn.dark, H.x, H.y - h * 0.05, h * 0.12);
  if (k.prop === 'orb') drawOrb(ctx, c, H.x, H.y - h * 0.12, h * 0.11, tt, { glow: 0.95, split: false });
  if (k.prop === 'lens') handLens(ctx, c, tn.dark, H.x, H.y - h * 0.02, h * 0.075, k.shine ? win(t, k.shine, k.shine + 0.8, 0.2) : 0);
  if (k.prop === 'bottle') drawBottle(ctx, c, H.x, H.y + h * 0.06, h * 0.26, 1, tt, {});
  if (k.prop === 'pencil') pencil(ctx, c, tn.dark, H.x, H.y, h, k.pose === 'write' && !reduced ? t : 0);
  if (k.wet) {
    // rain on his hair: a few drops that slide and drip
    const hx = x + face * h * 0.02, hy = y - h * 0.93;
    for (let i = 0; i < 6; i++) {
      const u = reduced ? 0.5 : (t * (0.7 + 0.3 * hz(i, 2)) + hz(i, 3)) % 1;
      const dx = (hz(i, 5) - 0.5) * h * 0.2, dy = h * 0.03 * u + (hz(i, 6) - 0.5) * h * 0.06;
      ctx.beginPath(); ctx.ellipse(hx + dx, hy + dy, h * 0.008, h * 0.012, 0, 0, TAU);
      ctx.fillStyle = alpha(lighten(c.water, 0.6), 0.9 * Math.sin(Math.PI * u)); ctx.fill();
    }
  }
  ctx.restore();
  return H;
}

// -- The films --------------------------------------------------------------------------------

const at = (T) => (i, dt = 0) => T.s[Math.min(i, T.s.length - 1)] + dt;
/** Ramp length for a count-up that starts dt into line i and lands on its final number within 1.2 s (40% of
 *  the line at most), so the card never shows a half-way number while the subtitle says the final one. */
const by = (T, i, dt) => Math.max(0.3, Math.min(1.2, 0.4 * T.d[Math.min(i, T.d.length - 1)] - dt));
const AN = BG_ANCHORS;

export const FILMS = {
  // Night: Kabir plants the seed; Ajji lights the diya; all heat in one go; the seed glows; the Lens.
  'l1-in': (T) => {
    const a = at(T);
    const A = AN.A, pot = [A.pot[0], 604], wick = [A.diya[0] + 2, A.diya[1] - 30];
    const lit = (F) => (F.reduced ? ramp(F.t, a(1, 0.6), 0.3) : ramp(F.t, a(1, 0.7), 0.5));
    const KX = 1150, KY = 812, KH = 430;
    return {
      bg: [[0, 'A']], dim: 0.4,
      night: [[0, 0.55], [a(1, 0.6), 0.55], [a(1, 1.3), 0.42]],
      cam: [[0, 800, 420, 1.0, 830], [a(0, 2.6), 820, 560, 1.3, 840], [a(1), 900, 560, 1.4, 1000], [a(2), 930, 540, 1.35, 1060], [a(3), 900, 620, 1.75, 840], [a(4), 940, 560, 1.4, 1000], [T.end, 940, 560, 1.45, 1000]],
      world: [
        { draw(ctx, F) {   // the seed: from his hand into the soil, then a little dust puff
          const { t, c, tn } = F;
          const u = ramp(t, a(0, 1.4), 0.7);
          if (u > 0 && u < 1) seedShape(ctx, c, tn.dark, 880 + (pot[0] + 10 - 880) * u, 700 + (pot[1] - 700) * u - 90 * Math.sin(Math.PI * u), 7, 0.5 + u * 3);
          const v = (t - a(0, 2.1)) / 0.7;
          if (!F.reduced && v > 0 && v < 1) for (let i = 0; i < 6; i++) {
            const an = Math.PI + (i / 5) * Math.PI;
            ctx.beginPath(); ctx.arc(pot[0] + 10 + Math.cos(an) * 34 * sm(v), pot[1] + Math.sin(an) * 18 * sm(v), 5 * (1 - v), 0, TAU);
            ctx.fillStyle = alpha(darken(c.wood, 0.3), 0.9); ctx.fill();
          }
          // line 4: the seed glows in the soil, a question in the air
          const g = win(t, a(3, 0.4), T.end + 1, 0.5);
          if (g > 0) {
            const pulse = F.reduced ? 1 : 0.8 + 0.2 * Math.sin(t * 2.4);
            glow(ctx, pot[0], pot[1] - 6, 120, tn.glow, g * pulse);
            seedShape(ctx, c, tn.dark, pot[0] + 10, pot[1] - 8, 14 * g, 0.4);
            // half in the soil: a soil lip over its lower half
            ctx.beginPath(); ctx.ellipse(pot[0] + 10, pot[1] + 2, 26, 9, 0, 0, TAU); ctx.fillStyle = darken(mix(c.wood, c.broth, 0.2), 0.5); ctx.fill();
          }
          const q = win(t, a(3, 0.8), a(4), 0.3);
          if (q > 0) label(ctx, c, '?', pot[0] + 10, pot[1] - 70 - (F.reduced ? 0 : 8 * Math.sin(t * 3)), 64, alpha(tn.gold, q));
        } },
        { front: true, draw(ctx, F) {   // the diya: lit by Ajji, a ring as it catches
          const k = lit(F);
          flame(ctx, F, wick[0], wick[1], k, 1);
          const u = (F.t - a(1, 0.7)) / 0.9;
          if (!F.reduced && u > 0 && u < 1) { ctx.strokeStyle = alpha(F.tn.gold, 0.9 * (1 - u)); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(wick[0], wick[1] - 24, 26 + 130 * sm(u), 0, TAU); ctx.stroke(); }
          // line 3: all of it leaves as heat, at once
          const h = win(F.t, a(2, 0.3), a(3, 0.2), 0.3);
          if (h > 0 && !F.reduced) for (let i = 0; i < 7; i++) wisp(ctx, wick[0] - 60 + i * 20, wick[1] - 60, ((F.t * 0.8 + i / 7) % 1), 150, F.tn.hot, 5 * h);
        }, light(F) { return [[wick[0], wick[1] - 20, 560, lit(F)], [pot[0], pot[1], 300, 0.5]]; } },
      ],
      kabir: [
        { t: 0.3, pose: 'kneel', expr: 'determined', x: 905, y: KY, h: KH, face: -1, prop: 'seed' },
        { t: a(0, 1.5), pose: 'kneel', expr: 'determined', x: 905, y: KY, h: KH, face: -1 },
        { t: a(1), pose: 'watch', expr: 'neutral', x: KX, y: KY, h: KH, face: -1, move: 0.7 },
        { t: a(2), pose: 'watch', expr: 'worried', x: KX, y: KY, h: KH, face: -1 },
        { t: a(3), pose: 'point', expr: 'determined', x: KX, y: KY, h: KH, face: -1 },
        { t: a(4), pose: 'watch', expr: 'neutral', x: KX, y: KY, h: KH, face: -1 },
        { t: a(4, 0.7), pose: 'jump', expr: 'gasp', x: KX, y: KY, h: KH, face: -1, shrink: true, move: 0.25 },
      ],
      cast: [
        { src: 'ajji-explain', t0: a(1), t1: a(2) },
        { src: 'ajji-think', t0: a(2), t1: a(3) },
        { src: 'ajji-offer', t0: a(4) - 0.2, t1: T.end },
      ],
      inserts: [
        { t0: a(2, 0.2), t1: a(3), w: 460, h: 250, draw(ctx, F) {   // oil in one go: all of it to heat
          const { c, tn, t } = F;
          const u = ramp(t, a(2, 0.5), 0.9);
          // the oil drop falls into the flame
          const dx = -150 + 140 * u, dy = -20 + 30 * u;
          if (u < 0.98) {
            ctx.save(); ctx.translate(dx, dy); ctx.scale(1 - 0.6 * u, 1 - 0.6 * u);
            ctx.beginPath(); ctx.moveTo(0, -40); ctx.quadraticCurveTo(30, 0, 0, 24); ctx.quadraticCurveTo(-30, 0, 0, -40); inked(ctx, tn.dark, tn.gold, 4);
            ctx.restore();
          }
          label(ctx, c, 'oil', -150, 80, 26, tn.lite);
          flame(ctx, F, 0, 40, 0.9 + 0.3 * u, 0.4);
          const burst = ramp(t, a(2, 1.3), 0.4);
          for (let i = 0; i < 9 && burst > 0; i++) {
            const an = -Math.PI / 2 + (i - 4) * 0.26, rr0 = 50 + 70 * burst;
            const x = Math.cos(an) * rr0 + 140, y = Math.sin(an) * rr0 * 0.8 + 50;
            wisp(ctx, x, y, F.reduced ? 0.5 : ((t * 0.9 + i / 9) % 1) * 0.8 + 0.1, 60, tn.hot, 5);
          }
          if (burst > 0) label(ctx, c, 'all heat', 140, 98, 26, alpha(tn.hot, burst));
          if (burst > 0) arrow(ctx, tn, 36, 10, 86, 10, alpha(tn.lite, burst), 5);
        } },
      ],
      sfx: [{ word: 'ZOOP!', t: a(4, 1.9), at: [520, 420] }],
    };
  },

  // Before dawn, in the soil: the root breaks out; Kabir with his 2 coins; Ajji in the Lens; the orb.
  'l1-out': (T) => {
    const a = at(T);
    const S = AN.B.seed, sS = AN.B.seedS;
    const grow = (F) => (F.reduced ? 1 : ramp(F.t, 0.5, 1.8));
    const foot = rootAt(S[0], S[1], 0.8);
    const KX = foot[0], KY = foot[1] - 12, KH = 160;
    return {
      bg: [[0, 'B']], dim: 0.35,
      night: [[0, 0.25]],
      cam: [[0, 1180, 470, 1.6, 1240], [a(0, 2.6), 1260, 520, 2.0, 1290], [a(1), 1330, 520, 2.3, 1370], [a(2), 1300, 500, 2.0, 1330], [a(3), 1340, 520, 2.4, 1380], [T.end, 1340, 520, 2.5, 1380]],
      world: [
        { draw(ctx, F) {
          const g = grow(F);
          glow(ctx, S[0], S[1], 220, F.tn.glow, 0.35);
          seedAndRoot(ctx, F, S, g, sS, ramp(F.t, 0.3, 0.5));
        }, light(F) { return [[S[0] + 80, S[1] + 60, 420, 0.8]]; } },
      ],
      kabir: [
        { t: a(1, 0.1), pose: 'holdUp', expr: 'gasp', x: KX, y: KY, h: KH, face: -1, prop: 'purse', drop: 120 },
        { t: a(2), pose: 'watch', expr: 'worried', x: KX, y: KY, h: KH, face: -1 },
        { t: a(3), pose: 'holdUp', expr: 'determined', x: KX, y: KY, h: KH, face: -1, prop: 'orb' },
      ],
      cast: [
        { src: 'ajji-think', t0: a(2), t1: a(3) + 0.3, ring: true },
      ],
      inserts: [
        { t0: a(1, 0.3), t1: a(2), w: 420, h: 210, side: 'left', draw(ctx, F) {   // the coins he caught
          const { c, tn, t } = F;
          const n = fillNum('n', T.id, T.fills);
          const u = ramp(t, a(1, 0.5), by(T, 1, 0.5));
          coinRow(ctx, F, 0, -20, Math.max(0, n) * u, 30);
          label(ctx, c, u >= 0.99 ? F.fill('{n} ATP') : Math.round(Math.max(0, n) * u) + ' ATP', 0, 62, 34, tn.gold);
        } },
        { t0: a(3, 0.3), t1: T.end + 1, w: 520, h: 230, side: 'left', draw(ctx, F) {   // one sugar: caught, heat, and most still in it
          const { c, tn, t } = F;
          const n = Math.max(0, Math.min(4, fillNum('n', T.id, T.fills)));
          const k = ramp(t, a(3, 0.5), by(T, 3, 0.5));
          const W0 = 440, x0 = -W0 / 2, y0 = -40, hh = 46, tot = 90;
          const parts = [[n, tn.gold, 'ATP'], [12 - n, tn.hot, 'heat'], [78, tn.glow, 'still in here']];
          ctx.fillStyle = alpha(tn.lite, 0.12); ctx.fillRect(x0, y0, W0, hh);
          let x = x0;
          parts.forEach(([v, col, name], i) => {
            const w = W0 * (v / tot) * (i === 2 ? k : Math.min(1, k * 3));
            ctx.fillStyle = col; ctx.fillRect(x, y0, w, hh);
            const lx = i === 2 ? x + W0 * (78 / tot) / 2 : x0 + 20 + i * 92;
            if (i < 2) { ctx.strokeStyle = alpha(tn.lite, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w / 2, y0 + hh); ctx.lineTo(lx, y0 + hh + 34); ctx.stroke(); }
            label(ctx, c, name, lx, i === 2 ? y0 - 26 : y0 + hh + 52, 24, i === 2 ? tn.lite : col, 'center');
            x += W0 * (v / tot) * (i === 2 ? 1 : Math.min(1, k * 3));
          });
          ctx.strokeStyle = alpha(tn.lite, 0.7); ctx.lineWidth = 3; ctx.strokeRect(x0, y0, W0, hh);
        } },
      ],
      sfx: [{ word: 'POK!', t: a(0, 1.2), at: [1420, 440] }],
    };
  },

  // Morning: the limewater; Ajji's breath turns it milky; the sprout jar does the same; back in.
  'l2-in': (T) => {
    const a = at(T);
    const G1 = AN.C.glass, J = AN.C.jar, G2 = [1050, 778];
    const KX = 860, KY = 862, KH = 430;
    const milk1 = (F) => (F.reduced ? (F.t >= a(1, 0.4) ? 1 : 0) : ramp(F.t, a(1, 0.6), 1.6));
    const milk2 = (F) => (F.reduced ? (F.t >= a(2, 0.9) ? 1 : 0) : ramp(F.t, a(2, 1.2), 1.6));
    return {
      bg: [[0, 'C']], dim: 0.45,
      cam: [[0, 760, 450, 1.05, 1000], [a(0, 2.6), 740, 560, 1.3, 1100], [a(1), 760, 600, 1.5, 1150], [a(2), 740, 600, 1.5, 1090], [a(3), 900, 520, 1.45, 900], [T.end, 900, 500, 1.6, 900]],
      world: [
        { draw(ctx, F) {
          const { t, tn, c } = F;
          // Ajji's glass sets down on the step (line 1), straw in it
          const set = F.reduced ? 1 : backE((t - 0.6) / 0.7);
          if (t > 0.5 || F.reduced) {
            ctx.save(); ctx.globalAlpha *= ramp(t, 0.5, 0.2);
            ctx.translate(0, -60 * (1 - set));
            limeGlass(ctx, F, G1, milk1(F), { bubbles: win(t, a(1, 0.3), a(1, 3.2), 0.3) });
            ctx.restore();
          }
          // CO2 on a few of the bubbles leaving the top
          const lab = win(t, a(1, 0.9), a(2), 0.3);
          if (lab > 0) for (let i = 0; i < 2; i++) {
            const u = F.reduced ? 0.5 : ((t * 0.5 + i * 0.5) % 1);
            const x = G1[0] - 40 + i * 70, y = G1[1] - 150 - 90 * u;
            ctx.beginPath(); ctx.arc(x, y, 30, 0, TAU); ctx.fillStyle = alpha(tn.lite, 0.85 * lab * Math.sin(Math.PI * u)); ctx.fill();
            ctx.strokeStyle = alpha(tn.dark, 0.8 * lab * Math.sin(Math.PI * u)); ctx.lineWidth = 3; ctx.stroke();
            label(ctx, c, 'CO2', x, y + 1, 20, alpha(tn.dark, lab * Math.sin(Math.PI * u)));
          }
          // the sprout jar's tube into a second glass (line 3), that clouds too
          const tube = F.reduced ? (t >= a(2) ? 1 : 0) : ramp(t, a(2, 0.2), 0.8);
          if (t >= a(2) - 0.3) {
            ctx.save(); ctx.globalAlpha *= ramp(t, a(2) - 0.3, 0.3);
            limeGlass(ctx, F, G2, milk2(F), { straw: false, bubbles: win(t, a(2, 1.0), a(2, 4.2), 0.3) });
            jarTube(ctx, F, J, G2, tube);
            ctx.restore();
          }
        } },
      ],
      kabir: [
        { t: 0.2, pose: 'watch', expr: 'neutral', x: KX, y: KY, h: KH, face: 1 },
        { t: a(2), pose: 'watch', expr: 'gasp', x: KX, y: KY, h: KH, face: 1 },
        { t: a(3), pose: 'holdUp', expr: 'gasp', x: KX, y: KY, h: KH, face: 1, prop: 'lens', shine: a(3, 1.6) },
      ],
      cast: [
        { src: 'ajji-happy', t0: 0.4, t1: a(1) },
        { src: 'ajji-explain', t0: a(1), t1: a(2) },
        { src: 'ajji-think', t0: a(2), t1: a(3) + 0.4 },
      ],
      sfx: [{ word: 'BLUB!', t: a(1, 0.8), at: [1240, 560] }],
    };
  },

  // Noon: the shoot pushes through; Kabir on the soil with his coins; clouds roll in.
  'l2-out': (T) => {
    const a = at(T);
    const SB = AN.D.shootBase;
    const KX = 1010, KY = 645, KH = 210;
    const cl2 = (F) => (F.reduced ? (F.t >= a(2) ? 1 : 0) : ramp(F.t, a(2, 0.2), 2.4));
    return {
      bg: [[0, 'D']], dim: 0.4,
      cam: [[0, 800, 400, 1.6, 800], [a(0, 2.6), 810, 430, 1.45, 830], [a(1), 900, 450, 1.45, 950], [a(2), 800, 420, 1.15, 760], [T.end, 780, 400, 1.2, 740]],
      world: [
        { draw(ctx, F) { crumbs(ctx, F, SB, F.reduced ? 1 : ramp(F.t, 0.4, 1.4)); } },
        { draw(ctx, F) {   // a sunlit shimmer down the shoot as it pushes
          const u = (F.t - 0.5) / 1.6;
          if (!F.reduced && u > 0 && u < 1) glow(ctx, SB[0], SB[1] - 340 * sm(u), 120, F.tn.gold, Math.sin(Math.PI * u));
        } },
        { front: true, draw(ctx, F) { rainClouds(ctx, F, AN.D.clouds, cl2(F)); } },
      ],
      night: [[0, 0], [a(2), 0], [a(2, 2.4), 0.28]],
      kabir: [
        { t: a(1, 0.1), pose: 'cheer', expr: 'delighted', x: KX, y: KY, h: KH, face: -1, drop: 80 },
        { t: a(2), pose: 'watch', expr: 'gasp', x: KX, y: KY, h: KH, face: -1 },
      ],
      cast: [
        { src: 'ajji-sniff', t0: a(2), t1: T.end },
      ],
      inserts: [
        { t0: a(1, 0.3), t1: a(2), w: 480, h: 230, side: 'right', draw(ctx, F) {   // his coins against the Ledger's 30
          const { c, tn, t } = F;
          const n = Math.max(0, fillNum('n', T.id, T.fills));
          const u = ramp(t, a(1, 0.5), by(T, 1, 0.5));
          const x0 = -190, W0 = 380, y0 = -10, M = 34;
          ctx.fillStyle = alpha(tn.lite, 0.12); ctx.fillRect(x0, y0, W0, 34);
          ctx.fillStyle = tn.gold; ctx.fillRect(x0, y0, W0 * Math.min(1, n / M) * u, 34);
          ctx.strokeStyle = alpha(tn.lite, 0.7); ctx.lineWidth = 3; ctx.strokeRect(x0, y0, W0, 34);
          const lx = x0 + W0 * 30 / M;
          ctx.setLineDash([8, 6]); ctx.strokeStyle = tn.lite; ctx.beginPath(); ctx.moveTo(lx, y0 - 16); ctx.lineTo(lx, y0 + 50); ctx.stroke(); ctx.setLineDash([]);
          label(ctx, c, 'Ledger: about 30', lx, y0 + 74, 22, tn.lite, 'right', 700);
          drawCoin(ctx, c, x0 - 4, y0 - 44, 22, {});
          label(ctx, c, (u >= 0.99 ? F.fill('{n}') : String(Math.round(n * u))) + ' ATP', x0 + 30, y0 - 44, 34, tn.gold, 'left');
        } },
      ],
      sfx: [{ word: 'PUSH!', t: a(0, 0.7), at: [1000, 300] }],
    };
  },

  // Afternoon: the monsoon; the pot cut open, water filling the gaps; Ajji's question; Kabir goes in.
  'l3-in': (T) => {
    const a = at(T);
    const P = AN.E.pot;
    const cut = (F) => win(F.t, a(1, 0.1), a(3, 0.6), 0.35);
    const KX = 900, KY = 850, KH = 430;
    return {
      bg: [[0, 'E']], dim: 0.4, rain: 1, flash: [a(0, 0.5)],
      night: [[0, 0.1]],
      cam: [[0, 800, 450, 1.0, 900], [a(0, 2.4), 1050, 500, 1.2, 1200], [a(1), 1265, 600, 2.0, 1265], [a(2), 1100, 560, 1.45, 1190], [a(3), 1000, 560, 1.4, 960], [T.end, 1000, 540, 1.5, 960]],
      world: [
        { draw(ctx, F) {
          const age = F.t - a(1, 0.1);
          drawFloodStoryProps(ctx, F.c, F.P, { level: 3 }, { props: { rain: true, potFull: cut(F) < 0.5 } }, age, F.t, { back: true, reduced: F.reduced }, AN.E);
          const k = cut(F);
          if (k > 0.01) {
            ctx.save(); ctx.globalAlpha *= k;
            drawFloodStoryProps(ctx, F.c, F.P, { level: 3 }, { props: { potCut: 'flood' } }, Math.max(0, age), F.t, { back: true, reduced: F.reduced }, AN.E);
            ctx.restore();
          }
        } },
        { front: true, draw(ctx, F) {   // labels on the cut-away: water in, the last air out
          const k = win(F.t, a(1, 0.8), a(3, 0.3), 0.3);
          if (k <= 0.01) return;
          label(ctx, F.c, 'water', P[0] + 175, P[1] + 150, 30, alpha(F.tn.water, k), 'left');
          label(ctx, F.c, 'air', P[0] + 175, P[1] + 40, 30, alpha(F.tn.lite, k * (1 - ramp(F.t, a(1, 2.6), 0.6))), 'left');
        } },
      ],
      kabir: [
        { t: a(3), pose: 'holdUp', expr: 'determined', x: KX, y: KY, h: KH, face: 1, prop: 'lens', wet: true, shine: a(3, 1.4) },
      ],
      cast: [
        { src: 'ajji-think', t0: a(2), t1: a(3) + 0.3 },
      ],
      sfx: [{ word: 'JHAM!', t: a(0, 0.5), at: [780, 330] }],
    };
  },

  // Evening: the water drains; Kabir with the bottle; rice under water; two ways.
  'l3-out': (T) => {
    const a = at(T);
    const F0 = AN.F;
    const KX = 1255, KY = 862, KH = 430;
    return {
      bg: [[0, 'F']], dim: 0.4,
      night: [[0, 0.08]],
      cam: [[0, 700, 640, 1.5, 1000], [a(0, 2.4), 660, 620, 1.45, 1000], [a(1), 1100, 560, 1.4, 1180], [a(2), 1000, 520, 1.3, 1080], [a(3), 1100, 540, 1.35, 1150], [T.end, 1100, 540, 1.4, 1150]],
      world: [
        { draw(ctx, F) { drawFloodStoryProps(ctx, F.c, F.P, { level: 3 }, { props: { drain: true } }, F.t + 0.3, F.t, { back: true, reduced: F.reduced }, F0); } },
      ],
      kabir: [
        { t: a(1, 0.05), pose: 'holdUp', expr: 'gasp', x: KX, y: KY, h: KH, face: -1, prop: 'bottle', drop: 0 },
        { t: a(2), pose: 'holdUp', expr: 'neutral', x: KX, y: KY, h: KH, face: -1, prop: 'bottle' },
        { t: a(3), pose: 'watch', expr: 'worried', x: KX, y: KY, h: KH, face: -1 },
      ],
      cast: [
        { src: 'ajji-explain', t0: a(2), t1: a(3) + 0.3 },
      ],
      inserts: [
        { t0: a(1, 0.3), t1: a(2), w: 460, h: 230, side: 'left', draw(ctx, F) {   // the coins, and the energy left in the bottle
          const { c, tn, t } = F;
          const n = Math.max(0, fillNum('n', T.id, T.fills));
          const u = ramp(t, a(1, 0.5), by(T, 1, 0.5));
          coinRow(ctx, F, -110, -10, Math.min(6, n) * u, 24, 6);
          label(ctx, c, u >= 0.99 ? F.fill('{n} ATP') : Math.round(n * u) + ' ATP', -110, 60, 32, tn.gold);
          const g = ramp(t, a(1, 1.4), 0.6);
          glow(ctx, 130, -20, 120, tn.glow, g);
          drawBottle(ctx, c, 130, 40, 130, 1, F.reduced ? 0.4 : t, {});
          label(ctx, c, 'still in it', 130, 78, 24, alpha(tn.lite, g));
        } },
        { t0: a(2, 0.3), t1: a(3), w: 460, h: 250, side: 'right', draw(ctx, F) {   // a rice seed sprouting under water
          const { c, tn, t } = F;
          rr(ctx, -170, -100, 340, 190, 14); ctx.fillStyle = alpha(tn.water, 0.35); ctx.fill();
          ctx.strokeStyle = alpha(tn.lite, 0.6); ctx.lineWidth = 3; ctx.stroke();
          ctx.beginPath(); for (let x = -170; x <= 170; x += 10) { const y = -84 + Math.sin(x * 0.06 + (F.reduced ? 0 : t * 1.6)) * 5; if (x === -170) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
          ctx.strokeStyle = tn.water; ctx.lineWidth = 4; ctx.stroke();
          ctx.fillStyle = alpha(darken(c.wood, 0.3), 0.9); ctx.fillRect(-170, 60, 340, 30);
          const g = F.reduced ? 1 : ramp(t, a(2, 0.6), 2.2);
          ctx.beginPath(); ctx.moveTo(0, 58); ctx.quadraticCurveTo(8, 58 - 70 * g, 0, 58 - 120 * g);
          ctx.strokeStyle = tn.dark; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke();
          ctx.strokeStyle = tn.leaf; ctx.lineWidth = 5; ctx.stroke();
          ctx.save(); ctx.translate(0, 62); ctx.rotate(-0.2);
          ctx.beginPath(); ctx.ellipse(0, 0, 26, 11, 0, 0, TAU); inked(ctx, tn.dark, lighten(c.broth, 0.5), 3);
          ctx.restore();
          label(ctx, c, 'rice, under water', 0, 112, 24, tn.lite);
        } },
        { t0: a(3, 0.3), t1: T.end + 1, w: 460, h: 260, side: 'left', draw(ctx, F) {   // one sugar, two ways
          twoWays(ctx, F, 0, -50, 0.42, ramp(F.t, a(3, 0.4), 0.8));
          label(ctx, F.c, 'with air', -120, 100, 24, F.tn.lite);
          label(ctx, F.c, 'without air', 130, 100, 24, F.tn.lite);
        } },
      ],
    };
  },

  // fin-in, line 1: the title, one sugar forking two ways (the replay takes over after it).
  'fin-in': (T) => ({
    bg: [], cam: [[0, 800, 450, 1.0, 800], [T.end, 800, 450, 1.08, 800]],
    world: [{ front: true, draw(ctx, F) {
      const g = ctx.createRadialGradient(800, 420, 40, 800, 420, 760);
      g.addColorStop(0, mix(F.tn.dark, F.c.s1, 0.25)); g.addColorStop(1, F.tn.dark);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1600, 900);
      twoWays(ctx, F, 800, 330, Math.min(0.95, F.view.w / 1000), F.reduced ? 1 : ramp(F.t, 0.2, 1.2));
    } }],
  }),

  // Night: the small diya burnt out (a cold wick on the black cup), the seedling still growing a new
  // leaf; Kabir writes his numbers at the lamp (the house lamp is lit for writing); Ajji.
  'fin-out': (T) => {
    const a = at(T);
    const G = AN.G;
    const KX = 1190, KY = 905, KH = 300;
    return {
      bg: [[0, 'G']], dim: 0.35,
      night: [[0, 0.58]],
      cam: [[0, 1250, 580, 2.15, 1080], [a(0, 1.4), 1250, 575, 2.15, 1080], [a(0, 3.0), 1250, 570, 2.2, 1400], [a(1), 1250, 570, 2.2, 1400], [a(1, 1.1), 960, 600, 1.45, 1100], [a(2), 900, 560, 1.25, 1000], [T.end, 900, 560, 1.3, 1000]],
      world: [
        { draw(ctx, F) {
          coldWick(ctx, F, G.cup);
          // a new leaf unfolding on the seedling, with a soft green glow while it opens
          const { c, tn } = F;
          const u = F.reduced ? 1 : ramp(F.t, 2.0, 2.2);
          const [lx, ly] = G.leaf;
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(0.9 - 0.4 * u); ctx.scale(0.4 + 0.9 * u, 0.4 + 0.9 * u);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(24, -30, 0, -66); ctx.quadraticCurveTo(-24, -30, 0, 0); inked(ctx, tn.dark, mix(c.good, c.mold, 0.3), 3);
          ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -56); ctx.strokeStyle = alpha(tn.dark, 0.6); ctx.lineWidth = 2; ctx.stroke();
          ctx.restore();
          if (!F.reduced) { const v = (F.t - 2.0) / 2.4; if (v > 0 && v < 1) glow(ctx, lx, ly - 30, 110, tn.leaf, Math.sin(Math.PI * v)); }
        }, light(F) { return [[G.lamp[0], G.lamp[1], 400, 1], [G.seedling[0], G.seedling[1], 300, 0.7], [G.cup[0], G.cup[1], 160, 0.35]]; } },
      ],
      kabir: [
        { t: a(1), pose: 'write', expr: 'determined', x: KX, y: KY, h: KH, face: -1, prop: 'pencil' },
        { t: a(2), pose: 'sit', expr: 'delighted', x: KX, y: KY, h: KH, face: -1, prop: 'pencil' },
      ],
      cast: [
        { src: 'ajji-happy', t0: a(2), t1: T.end },
      ],
      inserts: [
        { t0: a(1, 0.2), t1: T.end + 1, w: 320, h: 220, side: 'left', draw(ctx, F) {   // his page of the Ledger, written in
          ledgerCard(ctx, F, [0, 0], F.reduced ? 1 : ramp(F.t, a(1, 0.4), Math.min(2.4, 0.7 * T.d[1])));
        } },
      ],
    };
  },
};

// -- The renderer -------------------------------------------------------------------------

/** Every image a film needs: name -> URL. */
export function filmArt(spec) {
  const out = {};
  for (const [, id] of spec.bg || []) out['bg-' + id] = new URL('../../media/slow-fire/bg-' + id + '.jpg', import.meta.url).href;
  for (const q of spec.cast || []) out[q.src] = new URL('../../media/cast/' + q.src + '.png', import.meta.url).href;
  return out;
}

/** Camera at film time t for viewport V { w, h, mode }: world centre and scale. */
function camera(spec, t, V, reduced) {
  const [ww, wh] = WORLD;
  const keys = spec.cam || [[0, ww / 2, wh / 2, 1]];
  const port = V.mode === 'port';
  const pick = (i) => keys.map((k) => [k[0], i === 1 && port && k[4] != null ? k[4] : k[i]]);
  const zoom = Math.max(1, kv(pick(3), t, 1));
  const s = Math.max(V.w / ww, V.h / wh) * (port ? Math.max(1, zoom * 0.85) : zoom);
  const hw = V.w / (2 * s), hh = V.h / (2 * s);
  let cx = kv(pick(1), t, ww / 2) + (reduced ? 0 : 4 * Math.sin(t * 0.31));
  let cy = kv(pick(2), t, wh / 2) + (reduced ? 0 : 2 * Math.sin(t * 0.23 + 1.3));
  if (!reduced) for (const [t0, d, amp] of spec.shake || []) {
    const u = (t - t0) / d;
    if (u > 0 && u < 1) { cx += amp * (1 - u) * Math.sin(t * 61); cy += amp * (1 - u) * Math.cos(t * 47); }
  }
  cx = Math.max(hw, Math.min(ww - hw, cx));
  cy = Math.max(hh, Math.min(wh - hh, cy));
  return { cx, cy, s };
}

function rain(ctx, F, cam, V, k) {
  if (k <= 0.01) return;
  const { t, tn, reduced } = F;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = 2;
  const n = Math.round(80 * k);
  for (let i = 0; i < n; i++) {
    const speed = 900 + 420 * hz(i, 1), len = 50 + 40 * hz(i, 2);
    const lane = WORLD[1] + len + 80;
    const y = ((hz(i, 3) * lane + (reduced ? 0 : t) * speed) % lane) - len;
    const x = hz(i, 4) * (WORLD[0] + 500) - 0.3 * y;
    const sx = V.w / 2 + (x - cam.cx) * cam.s, sy = V.h / 2 + (y - cam.cy) * cam.s;
    ctx.strokeStyle = alpha(tn.lite, (0.18 + 0.2 * hz(i, 5)) * k);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 0.3 * len * cam.s, sy + len * cam.s); ctx.stroke();
  }
  ctx.restore();
}

/** Bust placement: slides in from the lower left, or cross-fades on a change of pose. */
function castState(spec, q, t, reduced) {
  const same = (o) => o !== q && !!o.ring === !!q.ring;
  const prev = (spec.cast || []).find((o) => same(o) && Math.abs(o.t1 - q.t0) < 0.05);
  const next = (spec.cast || []).find((o) => same(o) && Math.abs(o.t0 - q.t1) < 0.05);
  const fi = prev || reduced ? 0.3 : 0.15, fo = next || reduced ? 0.3 : 0.2;
  const a = Math.min(ramp(t, q.t0 - (prev ? 0.15 : 0), fi), 1 - ramp(t, q.t1 - (next ? 0.15 : 0.2), fo));
  let slide = 0;
  if (!reduced) {
    if (!prev) slide = 1 - backE((t - q.t0) / 0.75);
    if (!next && t > q.t1 - 0.45) slide = Math.max(slide, sm((t - (q.t1 - 0.45)) / 0.45));
  }
  return { a: cl(a), slide, pop: prev && !reduced ? 1 + 0.04 * (1 - sm((t - q.t0) / 0.35)) : 1 };
}

/**
 * Draw the film into the viewport V { x, y, w, h, mode } at film time t.
 * o: { img(name), reduced, fills, id, veil: { cv, g } cache holder }.
 */
export function drawFilm(ctx, c, spec, t, V, o) {
  const tn = tones(c);
  const reduced = !!o.reduced;
  const fills = o.fills || {};
  const cam = camera(spec, t, V, reduced);
  const F = { t, c, tn, reduced, img: o.img, P: { ink: tn.dark, light: luma(c.bgDeep) > 0.5 }, fill: (s) => fillLine(s, o.id, fills), view: { w: V.w / cam.s, h: V.h / cam.s } };
  const toWorld = () => { ctx.translate(V.w / 2 - cam.cx * cam.s, V.h / 2 - cam.cy * cam.s); ctx.scale(cam.s, cam.s); };
  ctx.save();
  ctx.beginPath(); ctx.rect(V.x, V.y, V.w, V.h); ctx.clip();
  ctx.translate(V.x, V.y);
  ctx.fillStyle = tn.dark; ctx.fillRect(0, 0, V.w, V.h);
  // the backdrop (knocked back so the cast and props read first; a dip to dark on a change)
  const bgs = spec.bg || [];
  let cur = 0;
  for (let i = 0; i < bgs.length; i++) if (t >= bgs[i][0]) cur = i;
  const dim = spec.dim ?? 0.4;
  if (bgs.length) {
    const id = bgs[cur][1], img = o.img('bg-' + id);
    if (img) {
      ctx.save(); toWorld();
      if ((BG_ANCHORS[id] || {}).flip) { ctx.translate(WORLD[0], 0); ctx.scale(-1, 1); }
      if (dim > 0 && 'filter' in ctx) ctx.filter = 'saturate(' + (1 - 0.4 * dim).toFixed(2) + ')';
      ctx.drawImage(img, 0, 0, WORLD[0], WORLD[1]);
      if ('filter' in ctx) ctx.filter = 'none';
      ctx.restore();
      if (dim > 0) { ctx.fillStyle = alpha(tn.dark, 0.3 * dim); ctx.fillRect(0, 0, V.w, V.h); }
    }
    if (cur > 0) { const u = (t - bgs[cur][0]) / 0.5; if (u < 1) { ctx.fillStyle = alpha(tn.dark, 1 - sm(u)); ctx.fillRect(0, 0, V.w, V.h); } }
  }
  rain(ctx, F, cam, V, cl(kv(spec.rain, t, 0)));
  const world = spec.world || [];
  for (const L of world) if (!L.front) { ctx.save(); toWorld(); L.draw(ctx, F); ctx.restore(); }
  // the night veil with holes where the lights are
  const night = cl(kv(spec.night, t, 0));
  if (night > 0.01) {
    const lights = [];
    for (const L of world) if (L.light) for (const [x, y, r, k] of L.light(F)) if (k > 0.01) lights.push([V.w / 2 + (x - cam.cx) * cam.s, V.h / 2 + (y - cam.cy) * cam.s, r * cam.s, cl(k)]);
    const hold = o.veil || {};
    if (!hold.cv && typeof document !== 'undefined') {
      try { hold.cv = document.createElement('canvas'); hold.g = hold.cv.getContext('2d'); } catch (_) { hold.cv = null; }
    }
    if (!hold.cv || !hold.g || !lights.length) {
      ctx.fillStyle = alpha(tn.dark, night); ctx.fillRect(0, 0, V.w, V.h);
    } else {
      const W = Math.max(1, Math.ceil(V.w)), H = Math.max(1, Math.ceil(V.h));
      if (hold.cv.width !== W || hold.cv.height !== H) { hold.cv.width = W; hold.cv.height = H; }
      const g = hold.g;
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
      g.fillStyle = alpha(tn.dark, night); g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'destination-out';
      for (const [x, y, r, k] of lights) {
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, alpha(tn.dark, 0.95 * k)); gr.addColorStop(0.4, alpha(tn.dark, 0.6 * k)); gr.addColorStop(1, alpha(tn.dark, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      }
      ctx.drawImage(hold.cv, 0, 0, V.w, V.h);
    }
  }
  for (const L of world) if (L.front) { ctx.save(); toWorld(); L.draw(ctx, F); ctx.restore(); }
  // Kabir, in the picture (over the night veil, so he reads first)
  const K = kabirAt(spec, t, reduced);
  const shrinkT = K && K.k.shrink ? K.k.t : null;
  const shrinkU = shrinkT != null ? (reduced ? (t - shrinkT > 0.6 ? 1 : 0) : ramp(t, shrinkT + 0.45, 1.1)) : 0;
  if (K && shrinkU <= 0) { ctx.save(); toWorld(); drawKabir(ctx, F, K); ctx.restore(); }
  if (!reduced) for (const q of spec.flash || []) {
    const u = (t - q) / 0.35;
    if (u > 0 && u < 1) { ctx.fillStyle = alpha(tn.lite, 0.5 * (1 - u)); ctx.fillRect(0, 0, V.w, V.h); }
  }
  // Ajji: an owner bust, as it is, lower left (or framed in the Lens rim)
  const port = V.mode === 'port', short = V.mode === 'short';
  const baseH = port ? V.h * 0.36 : short ? V.h * 0.6 : V.h * 0.52;
  const maxW = port ? V.w * 0.5 : V.w * 0.34;
  const busy = { left: null };
  for (const q of spec.cast || []) {
    if (t < q.t0 - 0.2 || t > q.t1 + 0.2) continue;
    const img = o.img(q.src);
    if (!img) continue;
    const st = castState(spec, q, t, reduced);
    if (st.a <= 0.01) continue;
    let h = Math.min(baseH * (q.h || 1), maxW), w = h * img.naturalWidth / img.naturalHeight;
    if (q.ring) {
      // her face in the Lens rim (she is outside the soil, looking in)
      const r = h * 0.42, x = r + V.w * 0.03, y = V.h - r - V.h * (port ? 0.03 : 0.05) + st.slide * (r * 2.4);
      ctx.save(); ctx.globalAlpha = st.a;
      ctx.beginPath(); ctx.arc(x + 5, y + 6, r + 10, 0, TAU); ctx.fillStyle = alpha(tn.dark, 0.5); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = mix(c.bgSurface, c.glass, 0.35); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 2, 0, TAU); ctx.clip();
      // the whole bust, centred on her face, just inside the rim
      const s2 = r / (0.46 * img.naturalWidth);
      ctx.drawImage(img, x - 0.56 * img.naturalWidth * s2, y - 0.5 * img.naturalHeight * s2, img.naturalWidth * s2, img.naturalHeight * s2);
      ctx.restore();
      const brass = mix(c.warning, c.flame, 0.25);
      ctx.beginPath(); ctx.arc(x, y, r + 4, 0, TAU); ctx.strokeStyle = tn.dark; ctx.lineWidth = 13; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r + 4, 0, TAU); ctx.strokeStyle = brass; ctx.lineWidth = 8; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r + 4, -2.4, -1.6); ctx.strokeStyle = lighten(brass, 0.5); ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      busy.left = { x0: x - r, y0: y - r, w: r * 2, h: r * 2 };
      continue;
    }
    if (w > maxW) { h *= maxW / w; w = maxW; }
    const bob = reduced ? 0 : Math.sin(t * 1.7) * h * 0.006;
    const x0 = -st.slide * (w + 20) - w * 0.04;
    const y0 = V.h - h + h * 0.02 + bob;
    ctx.save(); ctx.globalAlpha = st.a;
    ctx.translate(x0 + w / 2, V.h); ctx.scale(st.pop, st.pop); ctx.translate(-(x0 + w / 2), -V.h);
    ctx.drawImage(img, x0, y0, w, h);
    ctx.restore();
    busy.left = { x0, y0, w, h };
  }
  // Kabir into the Lens in Ajji's hand: he shrinks and flies to it (a cut in reduced motion)
  if (K && shrinkU > 0) {
    const b = busy.left;
    const lx = b ? b.x0 + b.w * 0.71 : V.w * 0.2, ly = b ? b.y0 + b.h * 0.12 : V.h * 0.5;
    const sx = V.w / 2 + (K.x - cam.cx) * cam.s, sy = V.h / 2 + (K.y - cam.cy) * cam.s, sh = K.h * cam.s;
    if (shrinkU < 1 && !reduced) {
      const u = shrinkU, hh = sh * (1 - 0.94 * u);
      const x = sx + (lx - sx) * u, y = sy + (ly + hh * 0.5 - sy) * u - Math.sin(Math.PI * u) * sh * 0.4;
      ctx.save(); ctx.translate(x, y); ctx.rotate(-u * 1.2); ctx.translate(-x, -y);
      drawKabirBody(ctx, c, x, y, hh, kabirPose('jump', t), { face: -1, expr: 'gasp', t, ground: false });
      ctx.restore();
    }
    const v = (t - (shrinkT + (reduced ? 0.6 : 1.55))) / 0.8;
    if (v > 0 && v < 1) { ctx.strokeStyle = alpha(tn.gold, 1 - v); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(lx, ly, 14 + 60 * sm(v), 0, TAU); ctx.stroke(); }
  }
  // sound words (world point, kept inside the frame)
  for (const S of spec.sfx || []) {
    const age = t - S.t;
    if (age < 0 || age > 1.6) continue;
    const x = V.w / 2 + (S.at[0] - cam.cx) * cam.s, y = V.h / 2 + (S.at[1] - cam.cy) * cam.s;
    const size = Math.max(28, Math.min(V.w, V.h) * 0.1);
    const k = reduced ? 1 : 0.5 + 0.5 * backE(age / 0.3);
    const a = cl(age / 0.1) * (1 - sm((age - 1.1) / 0.5));
    const sx = Math.max(size * 1.8, Math.min(V.w - size * 1.8, x));
    ctx.save(); ctx.translate(sx, Math.max(size * 1.4, Math.min(V.h * 0.6, y))); ctx.scale(k, k); ctx.rotate(-0.08);
    ctx.globalAlpha = a;
    ctx.font = font(c, 800, size, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.strokeStyle = tn.dark; ctx.lineWidth = size * 0.22; ctx.strokeText(S.word, 0, 0);
    ctx.fillStyle = tn.gold; ctx.fillText(S.word, 0, 0);
    ctx.restore();
  }
  // the inserts: a small card, upper middle
  for (const I of spec.inserts || []) {
    const a = win(t, I.t0, I.t1, 0.35);
    if (a <= 0.01) continue;
    const fw = port ? 0.9 : short ? 0.38 : 0.36, fh = port ? 0.3 : short ? 0.42 : 0.4;
    const sc = Math.min((V.w * fw) / I.w, (V.h * fh) / I.h);
    const cx = port || !I.side ? V.w / 2 : V.w * (I.side === 'right' ? (short ? 0.6 : 0.66) : 0.34), cy = port ? V.h * 0.2 : V.h * (short ? 0.34 : 0.28);
    const pop = reduced ? 1 : 0.85 + 0.15 * backE((t - I.t0) / 0.4);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.scale(sc * pop, sc * pop);
    rr(ctx, -I.w / 2, -I.h / 2, I.w, I.h, 26); ctx.fillStyle = tn.card; ctx.fill();
    ctx.strokeStyle = alpha(tn.lite, 0.35); ctx.lineWidth = 3; ctx.stroke();
    I.draw(ctx, F, a);
    ctx.restore();
  }
  ctx.restore();
  return { busy };
}
