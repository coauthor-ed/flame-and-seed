/**
 * LightTillDawnKit - drawing only, for LightTillDawnGame (L03-09-07). No rules, no state.
 * Colours come in as the scene's resolved StoryKit palette `c` (tokens); none are typed here.
 *
 *   AJJI_ART, AJJI_CHAIR            owner cutouts (media/cast/ajji-*.png, story/cast/cutouts/ajji-chair.webp)
 *   isLight(c), metalCol, liquidCol the theme test and the material colours
 *   Backdrop                         3 parallax layers (far / mid / near rain) cached per size + theme
 *   HouseCache                       the static house (walls, floors, furniture) cached in world chunks
 *   drawHouse(ctx, c, v, light)      the static house straight to a context (the cache uses it)
 *   drawBenchJars, drawLantern, drawLED, drawJar, drawHill, drawPlate, drawRadio, drawFan, drawDynamo
 *   drawRoomLight                    darkness veil per room + warm light pools
 *   drawSign, drawBubble, drawPortrait, drawGlyph, drawPadButton, drawActChip
 *   drawHud parts: drawClock, drawVoltGauge, drawHillStack
 *   benchLayout + drawBenchPanel     the bench card (stock, six slots, links, readout)
 *   drawHonesty, drawPredict, drawGoalCard, drawEndCard, drawMenu, drawToast
 */
import { alpha, mix, darken, lighten, font, rr, stadium } from '../shared/StoryKit.js';
import { chip } from '../shared/FlagshipKit.js';
import { jarHill } from './LightTillDawnLevels.js';
import { drawControlsCard as drawControlsCardShared } from '../shared/ControlsCard.js';

const TAU = Math.PI * 2;

export const AJJI_ART = {
  offer: new URL('../../media/cast/ajji-offer.png', import.meta.url).href,
  think: new URL('../../media/cast/ajji-think.png', import.meta.url).href,
  happy: new URL('../../media/cast/ajji-happy.png', import.meta.url).href,
  explain: new URL('../../media/cast/ajji-explain.png', import.meta.url).href,
  surprised: new URL('../../media/cast/ajji-surprised.png', import.meta.url).href,
  chair: new URL('../../story/cast/cutouts/ajji-chair.webp', import.meta.url).href,
};

function hash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function popScale(age, d = 0.35) {
  const u = clamp01(age / d);
  return u >= 1 ? 1 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
}
export function wrapText(ctx, text, maxW) {
  const out = []; let cur = '';
  for (const w of String(text).split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur);
  return out;
}
function makeCanvas(w, h) {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
  return cv;
}

/** A warm radial light (k = 1) drawn once per theme into a small canvas; drawDark scales it. */
let _spr = null;
function lightSprite(c, lt) {
  const key = c.warning + (lt ? 'L' : 'D');
  if (_spr && _spr.key === key) return _spr.cv;
  const n = 128, cv = makeCanvas(n, n);
  if (!cv) return null;
  const g = cv.getContext('2d'), h = n / 2;
  const gr = g.createRadialGradient(h, h, h * 0.05, h, h, h);
  gr.addColorStop(0, alpha(c.warning, lt ? 0.28 : 0.34));
  gr.addColorStop(0.5, alpha(c.warning, lt ? 0.12 : 0.14));
  gr.addColorStop(1, alpha(c.warning, 0));
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  _spr = { key, cv };
  return cv;
}

/** Light theme: the deep background is the lighter colour. */
export function isLight(c) {
  const m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(mix(c.bgDeep, c.bgDeep, 0));
  if (!m) return false;
  return (+m[1] + +m[2] + +m[3]) / 3 > 140;
}

/** Night palette derived from tokens: dark theme deep indigo; light theme dusk blue-grey. */
export function nightPal(c) {
  const lt = isLight(c);
  return lt ? {
    lt, sky0: mix(c.labelMuted, c.s5, 0.35), sky1: mix(c.labelMuted, c.bgSurface, 0.45), cloud: mix(c.labelMuted, c.label, 0.22),
    far: mix(c.labelMuted, c.label, 0.32), mid: mix(c.labelMuted, c.label, 0.5), rain: alpha(c.bgSurface, 0.45),
    wall: mix(mix(c.raised, c.stroke, 0.45), c.wood, 0.12), wallDark: mix(c.stroke, c.labelMuted, 0.45), floor: mix(c.stroke, c.wood, 0.45), ink: c.label,
    roof: mix(c.flame, c.label, 0.45), veil: c.label, warm: c.warning,
  } : {
    lt, sky0: mix(c.bgDeep, c.s5, 0.18), sky1: mix(c.bgDeep, c.s1, 0.22), cloud: mix(c.bgDeep, c.labelMuted, 0.2),
    far: mix(c.bgDeep, c.s5, 0.32), mid: mix(c.bgDeep, c.stroke, 0.55), rain: alpha(c.labelMuted, 0.32),
    wall: mix(c.raised, c.wood, 0.1), wallDark: mix(c.bgSurface, c.wood, 0.08), floor: mix(c.bgSurface, c.wood, 0.28), ink: c.bgDeep,
    roof: mix(c.flame, c.bgDeep, 0.45), veil: c.bgDeep, warm: c.warning,
  };
}

export function metalCol(c, m) {
  if (m === 'zinc') return mix(c.labelMuted, c.s7, 0.22);
  if (m === 'copper') return mix(c.s8, c.flame, 0.35);
  if (m === 'iron') return mix(c.waste, c.bgDeep, 0.25);
  if (m === 'foil') return lighten(c.labelMuted, 0.45);
  return c.stroke;
}
export function liquidCol(c, el) {
  if (el === 'lemon') return mix(c.broth, c.label, 0.35);
  if (el === 'vinegar') return mix(c.label, c.broth, 0.18);
  if (el === 'salt') return mix(c.glass, c.label, 0.4);
  if (el === 'daniell') return mix(c.s1, c.water, 0.4);
  if (el === 'sugar') return mix(c.label, c.meat, 0.14);
  return mix(c.glass, c.label, 0.3);
}
export const METAL_SHORT = { zinc: 'Zn', copper: 'Cu', iron: 'Fe', foil: 'Al' };

// -- Backdrop: three parallax layers, cached per size + theme ----------------------------------------

/** Tileable offscreen layers. T = tile width (logical). Built once per (W, H, theme, scale). */
export class Backdrop {
  constructor() { this.key = null; this.L = null; }
  ensure(c, W, H, k) {
    const key = W + 'x' + H + '@' + k.toFixed(2) + (isLight(c) ? 'L' : 'D');
    if (key === this.key) return this.L;
    this.key = key;
    const P = nightPal(c);
    const T = Math.max(900, Math.round(W * 1.2));
    const mk = (draw) => { const cv = makeCanvas(T * k, H * k); if (!cv) return null; const g = cv.getContext('2d'); g.scale(k, k); draw(g); return cv; };
    // far: night sky, the monsoon cloud bank, village roofs (parallax 0.15)
    const far = mk((g) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, P.sky0); gr.addColorStop(1, P.sky1);
      g.fillStyle = gr; g.fillRect(0, 0, T, H);
      for (let i = 0; i < 14; i++) {
        const x = hash(i + 3) * T, y = H * (0.08 + hash(i + 40) * 0.18), r = H * (0.09 + hash(i + 70) * 0.08);
        for (const dx of [-T, 0, T]) { g.beginPath(); g.ellipse(x + dx, y, r * 2.2, r, 0, 0, TAU); g.fillStyle = alpha(P.cloud, 0.55); g.fill(); }
      }
      g.fillStyle = P.far;
      for (let i = 0; i < 9; i++) {
        const x = (i / 9) * T + hash(i) * 40, w = 70 + hash(i + 9) * 70, y = H * 0.64 - hash(i + 20) * 26;
        for (const dx of [-T, 0, T]) {
          g.beginPath(); g.moveTo(x + dx, H); g.lineTo(x + dx, y); g.lineTo(x + dx + w * 0.5, y - 24); g.lineTo(x + dx + w, y); g.lineTo(x + dx + w, H); g.closePath(); g.fill();
        }
      }
    });
    // mid: coconut palms, the neighbour's wall, a rain sheet (parallax 0.45)
    const mid = mk((g) => {
      g.fillStyle = P.mid; g.strokeStyle = P.mid; g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const x = (i / 6) * T + hash(i + 90) * 60, base = H * 0.86, top = H * (0.36 + hash(i + 33) * 0.14);
        for (const dx of [-T, 0, T]) {
          g.lineWidth = 7; g.beginPath(); g.moveTo(x + dx, base); g.quadraticCurveTo(x + dx + 18, (base + top) / 2, x + dx + 8, top); g.stroke();
          for (let f = 0; f < 7; f++) {
            const a = -Math.PI / 2 + (f - 3) * 0.48;
            g.lineWidth = 4; g.beginPath(); g.moveTo(x + dx + 8, top);
            g.quadraticCurveTo(x + dx + 8 + Math.cos(a) * 34, top + Math.sin(a) * 30 - 6, x + dx + 8 + Math.cos(a) * 64, top + Math.sin(a) * 18 + 26); g.stroke();
          }
        }
      }
      g.fillRect(0, H * 0.8, T, H * 0.2);
      for (let x = 0; x < T; x += 36) { g.fillRect(x, H * 0.78, 30, 8); }
      g.strokeStyle = P.rain; g.lineWidth = 1.2;
      for (let i = 0; i < 160; i++) { const x = hash(i + 200) * T, y = hash(i + 400) * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 16); g.stroke(); }
    });
    // near: sparse heavy rain (drawn falling, parallax 0.8)
    const near = mk((g) => {
      g.strokeStyle = P.rain; g.lineWidth = 2; g.lineCap = 'round';
      for (let i = 0; i < 70; i++) { const x = hash(i + 600) * T, y = hash(i + 800) * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y + 28); g.stroke(); }
    });
    this.L = { far, mid, near, T, H, k };
    return this.L;
  }
  /** Draw a layer tiled across the view: px = camera px offset, fall = vertical scroll (px). */
  static tile(ctx, cv, T, H, W, px, fall = 0, y0 = 0) {
    if (!cv) return;
    const off = ((px % T) + T) % T;
    const fy = fall ? ((fall % H) + H) % H : 0;
    // whole logical px offsets: no resample on the blit (perf at CPU x4)
    const yy = Math.round(y0 + fy);
    for (let x = -Math.round(off); x < W; x += T) {
      ctx.drawImage(cv, x, yy, T, H);
      if (fall) ctx.drawImage(cv, x, yy - H, T, H);
    }
  }
}

// -- The house (static parts) ---------------------------------------------------------------

/**
 * Everything in the house that never moves, in world units through v (X, Y, S).
 * H: the HOUSE map from the rules module.
 */
export function drawHouse(ctx, c, v, H) {
  const P = nightPal(c);
  const S = v.S, X = v.X, Y = v.Y;
  const y0 = Y(0), yC = Y(H.floorH), yRoof = Y(H.roofY);
  const lw = Math.max(2, S * 0.035);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // ground under everything (yard soil + the plinth)
  drawGround(ctx, c, v, H, P);
  // interior back wall: room, kitchen (closed) and the loft under the roof
  const wall = (x0, x1, ya, yb, col) => { ctx.fillStyle = col; ctx.fillRect(X(x0), Y(yb), X(x1) - X(x0), Y(ya) - Y(yb)); };
  wall(0, 6, 0, H.floorH, mix(P.wall, c.s1, 0.12));
  wall(6, 16, 0, H.floorH, P.wall);
  // a dado band along the inside walls
  ctx.fillStyle = alpha(mix(P.wall, c.flame, 0.25), 0.55);
  ctx.fillRect(X(0), Y(0.8), X(16) - X(0), S * 0.08);
  // loft: a triangle-ish space under the tiled roof
  ctx.beginPath();
  ctx.moveTo(X(5.6), yC); ctx.lineTo(X(11), Y(H.roofY + 0.5)); ctx.lineTo(X(16.4), yC); ctx.closePath();
  ctx.fillStyle = P.wallDark; ctx.fill();
  // rafters in the loft
  ctx.strokeStyle = alpha(mix(P.wallDark, c.wood, 0.4), 0.8); ctx.lineWidth = lw;
  for (let i = 1; i < 6; i++) { const x = 5.6 + i * 1.8; ctx.beginPath(); ctx.moveTo(X(x), yC); ctx.lineTo(X(x), Y(Math.min(H.roofY + 0.4, 3.2 + (x < 11 ? (x - 5.6) : (16.4 - x)) * 0.48))); ctx.stroke(); }
  // verandah back wall (the house front, lower half) + pillars
  wall(16, 27, 0, H.floorH, mix(P.wall, c.bgDeep, 0.25));
  ctx.fillStyle = alpha(P.ink, 0.12); ctx.fillRect(X(16), Y(H.floorH), X(27) - X(16), S * 0.2);
  // verandah floor (red oxide)
  ctx.fillStyle = mix(c.flame, P.floor, 0.55); ctx.fillRect(X(16), y0 - S * 0.12, X(27) - X(16), S * 0.12);
  // floors
  ctx.fillStyle = P.floor; ctx.fillRect(X(0), y0 - S * 0.1, X(16) - X(0), S * 0.1);
  ctx.fillStyle = darken(P.floor, 0.25); ctx.fillRect(X(0), y0, X(27) - X(0), S * 0.18);
  // loft floor (planks) with the hatch over the ladder
  ctx.fillStyle = mix(c.wood, P.floor, 0.55);
  ctx.fillRect(X(H.loft.x0), yC - S * 0.04, X(H.ladder.x0 - 0.15) - X(H.loft.x0), S * 0.2);
  ctx.fillRect(X(H.ladder.x1 + 0.15), yC - S * 0.04, X(H.loft.x1) - X(H.ladder.x1 + 0.15), S * 0.2);
  ctx.strokeStyle = alpha(P.ink, 0.35); ctx.lineWidth = 1;
  for (let x = H.loft.x0; x < H.loft.x1; x += 0.6) { ctx.beginPath(); ctx.moveTo(X(x), yC); ctx.lineTo(X(x), yC + S * 0.16); ctx.stroke(); }
  // roof: tiles over room + kitchen (+ loft), a lower eave over the verandah
  const roofCol = P.roof;
  ctx.fillStyle = roofCol;
  ctx.beginPath(); ctx.moveTo(X(-0.6), Y(H.floorH + 0.05)); ctx.lineTo(X(5.6), Y(H.floorH + 0.05)); ctx.lineTo(X(11), Y(H.roofY + 0.62)); ctx.lineTo(X(16.6), Y(H.floorH + 0.2)); ctx.lineTo(X(16.6), Y(H.floorH + 0.42)); ctx.lineTo(X(11), Y(H.roofY + 0.9)); ctx.lineTo(X(5.4), Y(H.floorH + 0.4)); ctx.lineTo(X(-0.6), Y(H.floorH + 0.4)); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(X(16), Y(H.floorH + 0.25)); ctx.lineTo(X(27.6), Y(H.floorH - 0.35)); ctx.lineTo(X(27.6), Y(H.floorH - 0.12)); ctx.lineTo(X(16), Y(H.floorH + 0.5)); ctx.closePath(); ctx.fill();
  // tile ridges
  ctx.strokeStyle = alpha(darken(roofCol, 0.35), 0.8); ctx.lineWidth = Math.max(1.5, S * 0.025);
  for (let x = 0; x < 27.5; x += 0.42) {
    const yt = x < 5.6 ? H.floorH + 0.4 : x < 11 ? H.floorH + 0.4 + (x - 5.6) * 0.5 : x < 16.6 ? H.roofY + 0.9 - (x - 11) * 0.53 : H.floorH + 0.5 - (x - 16) * 0.073;
    ctx.beginPath(); ctx.moveTo(X(x), Y(yt)); ctx.lineTo(X(x + 0.06), Y(yt - 0.3)); ctx.stroke();
  }
  // walls with doorways (x 6, x 16): posts and lintels
  ctx.fillStyle = mix(P.wallDark, c.wood, 0.25);
  for (const w of H.walls) {
    ctx.fillRect(X(w.x - 0.12), Y(H.floorH), S * 0.24, Y(2.3) - Y(H.floorH));
    ctx.fillRect(X(w.x - 0.18), Y(2.3), S * 0.36, S * 0.12);
  }
  ctx.fillRect(X(-0.15), Y(H.floorH), S * 0.2, Y(0) - Y(H.floorH));
  // pillars on the verandah
  for (const x of [19.5, 23.5, 27]) {
    ctx.fillStyle = mix(P.wall, c.label, P.lt ? 0.1 : 0.06); ctx.fillRect(X(x - 0.14), Y(H.floorH - 0.2), S * 0.28, Y(0) - Y(H.floorH - 0.2));
    ctx.fillStyle = alpha(P.ink, 0.25); ctx.fillRect(X(x + 0.06), Y(H.floorH - 0.2), S * 0.08, Y(0) - Y(H.floorH - 0.2));
  }
  // -- Kabir's room: bed (striped sheet), window with bars, the hook
  const bed = H.bed;
  ctx.fillStyle = mix(c.wood, P.floor, 0.4);
  rr(ctx, X(bed.x0), Y(0.55), X(bed.x1) - X(bed.x0), S * 0.18, S * 0.04); ctx.fill();
  ctx.fillRect(X(bed.x0 + 0.05), Y(0.55), S * 0.1, S * 0.55); ctx.fillRect(X(bed.x1 - 0.15), Y(0.55), S * 0.1, S * 0.55);
  ctx.fillRect(X(bed.x0 + 0.02), Y(1.05), S * 0.14, S * 0.5);
  ctx.save(); rr(ctx, X(bed.x0 + 0.1), Y(0.75), X(bed.x1) - X(bed.x0) - S * 0.2, S * 0.2, S * 0.08); ctx.clip();
  ctx.fillStyle = mix(c.s1, P.wall, 0.4); ctx.fillRect(X(bed.x0), Y(0.8), X(bed.x1) - X(bed.x0), S * 0.3);
  ctx.fillStyle = mix(c.label, P.wall, 0.45);
  for (let x = bed.x0; x < bed.x1; x += 0.3) ctx.fillRect(X(x), Y(0.8), S * 0.12, S * 0.3);
  ctx.restore();
  ctx.fillStyle = mix(c.label, P.wall, 0.4); rr(ctx, X(bed.x0 + 0.2), Y(0.92), S * 0.55, S * 0.18, S * 0.08); ctx.fill();
  const wi = H.window;
  ctx.fillStyle = mix(P.sky0, c.s1, 0.25); ctx.fillRect(X(wi.x - 0.55), Y(wi.y + 0.6), S * 1.1, S * 1.0);
  ctx.strokeStyle = mix(c.wood, P.wallDark, 0.4); ctx.lineWidth = Math.max(2, S * 0.05);
  ctx.strokeRect(X(wi.x - 0.55), Y(wi.y + 0.6), S * 1.1, S * 1.0);
  ctx.lineWidth = Math.max(1.5, S * 0.03);
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(X(wi.x - 0.55 + i * 0.22), Y(wi.y + 0.6)); ctx.lineTo(X(wi.x - 0.55 + i * 0.22), Y(wi.y - 0.4)); ctx.stroke(); }
  // the hook (a nail with a bracket)
  ctx.strokeStyle = mix(c.labelMuted, P.wallDark, 0.3); ctx.lineWidth = Math.max(2, S * 0.04);
  ctx.beginPath(); ctx.moveTo(X(H.hook.x - 0.2), Y(H.hook.y + 0.25)); ctx.lineTo(X(H.hook.x), Y(H.hook.y + 0.25)); ctx.lineTo(X(H.hook.x), Y(H.hook.y + 0.08)); ctx.stroke();
  // -- kitchen: the bench (glass-and-brass lab box feel), stove, shelves, bucket
  const B = H.bench;
  ctx.fillStyle = mix(c.wood, P.wallDark, 0.35);
  ctx.fillRect(X(B.x0 + 0.1), Y(B.top), S * 0.14, Y(0) - Y(B.top)); ctx.fillRect(X(B.x1 - 0.24), Y(B.top), S * 0.14, Y(0) - Y(B.top));
  ctx.fillRect(X(B.x0 + 0.1), Y(0.3), X(B.x1 - 0.1) - X(B.x0 + 0.1), S * 0.08);
  rr(ctx, X(B.x0), Y(B.top + 0.1), X(B.x1) - X(B.x0), S * 0.16, S * 0.04); ctx.fillStyle = mix(c.wood, c.flame, 0.2); ctx.fill();
  ctx.strokeStyle = mix(c.warning, c.wood, 0.3); ctx.lineWidth = Math.max(1.5, S * 0.025); ctx.stroke();
  // brass rail + the lantern post
  ctx.strokeStyle = mix(c.warning, c.wood, 0.4); ctx.lineWidth = Math.max(2, S * 0.04);
  ctx.beginPath(); ctx.moveTo(X(H.lanternBench + 0.35), Y(B.top + 0.1)); ctx.lineTo(X(H.lanternBench + 0.35), Y(2.05)); ctx.lineTo(X(H.lanternBench), Y(2.05)); ctx.lineTo(X(H.lanternBench), Y(1.95)); ctx.stroke();
  // stove
  const sx = H.stove;
  ctx.fillStyle = mix(c.stroke, P.wallDark, 0.3); rr(ctx, X(sx - 0.45), Y(0.75), S * 0.9, S * 0.75, S * 0.06); ctx.fill();
  ctx.fillStyle = darken(c.stroke, 0.3); ctx.fillRect(X(sx - 0.32), Y(0.82), S * 0.64, S * 0.06);
  ctx.beginPath(); ctx.arc(X(sx), Y(0.5), S * 0.12, 0, TAU); ctx.fillStyle = alpha(P.ink, 0.4); ctx.fill();
  // shelves with lemons, salt, sugar jar, vinegar bottle, nails, foil roll
  const sh = H.shelf;
  for (const yy of [sh.y, sh.y + 0.62]) {
    ctx.fillStyle = mix(c.wood, P.wallDark, 0.3); ctx.fillRect(X(sh.x0), Y(yy), X(sh.x1) - X(sh.x0), S * 0.07);
  }
  const lemon = (x, y) => { ctx.beginPath(); ctx.ellipse(X(x), Y(y), S * 0.11, S * 0.085, 0.2, 0, TAU); ctx.fillStyle = c.broth; ctx.fill(); ctx.strokeStyle = darken(c.broth, 0.35); ctx.lineWidth = 1.2; ctx.stroke(); };
  for (let i = 0; i < 4; i++) lemon(sh.x0 + 0.25 + i * 0.22 + (i % 2) * 0.04, sh.y + 0.09 + (i === 3 ? 0.13 : 0));
  const jarS = (x, y, w, h, col, lid) => { rr(ctx, X(x - w / 2), Y(y + h), S * w, S * h, S * 0.04); ctx.fillStyle = alpha(col, 0.75); ctx.fill(); ctx.strokeStyle = alpha(c.glass, 0.7); ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = lid; ctx.fillRect(X(x - w / 2 - 0.02), Y(y + h + 0.05), S * (w + 0.04), S * 0.06); };
  jarS(sh.x0 + 1.35, sh.y + 0.07, 0.28, 0.36, mix(c.label, c.bgSurface, 0.2), c.s3);
  jarS(sh.x0 + 1.8, sh.y + 0.07, 0.3, 0.32, mix(c.label, c.meat, 0.16), c.s4);
  ctx.fillStyle = alpha(mix(c.broth, c.mold, 0.3), 0.8); rr(ctx, X(sh.x0 + 2.2), Y(sh.y + 0.55), S * 0.16, S * 0.48, S * 0.05); ctx.fill();
  ctx.fillRect(X(sh.x0 + 2.24), Y(sh.y + 0.67), S * 0.08, S * 0.12);
  ctx.strokeStyle = metalCol(c, 'iron'); ctx.lineWidth = Math.max(1.5, S * 0.03);
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(X(sh.x0 + 0.3 + i * 0.12), Y(sh.y + 0.69)); ctx.lineTo(X(sh.x0 + 0.36 + i * 0.12), Y(sh.y + 0.95)); ctx.stroke(); }
  ctx.fillStyle = metalCol(c, 'foil'); rr(ctx, X(sh.x0 + 0.9), Y(sh.y + 0.84), S * 0.55, S * 0.15, S * 0.07); ctx.fill();
  // bucket (hours 2+ draw it live: it can be carried)
  const bx = H.bucket;
  if (!H.noBucket) {
  ctx.beginPath(); ctx.moveTo(X(bx - 0.28), Y(0.55)); ctx.lineTo(X(bx + 0.28), Y(0.55)); ctx.lineTo(X(bx + 0.22), Y(0)); ctx.lineTo(X(bx - 0.22), Y(0)); ctx.closePath();
  ctx.fillStyle = mix(c.s1, c.stroke, 0.5); ctx.fill();
  ctx.strokeStyle = alpha(P.ink, 0.4); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(bx), Y(0.55), S * 0.26, Math.PI, TAU); ctx.stroke();
  }
  // ladder to the loft
  const L = H.ladder;
  ctx.strokeStyle = mix(c.wood, P.wallDark, 0.2); ctx.lineWidth = Math.max(2.5, S * 0.06);
  ctx.beginPath(); ctx.moveTo(X(L.x0), Y(0)); ctx.lineTo(X(L.x0), Y(H.loftY + 0.9)); ctx.moveTo(X(L.x1), Y(0)); ctx.lineTo(X(L.x1), Y(H.loftY + 0.9)); ctx.stroke();
  ctx.lineWidth = Math.max(2, S * 0.045);
  for (let y = 0.3; y < H.loftY + 0.8; y += 0.38) { ctx.beginPath(); ctx.moveTo(X(L.x0), Y(y)); ctx.lineTo(X(L.x1), Y(y)); ctx.stroke(); }
  // the loft: Ajji's lab box (copper sulfate bottles, bridge strips, big plates)
  const lb = H.labBox;
  ctx.fillStyle = mix(c.wood, P.wallDark, 0.15); rr(ctx, X(lb - 0.9), Y(H.loftY + 0.75), S * 1.8, S * 0.75, S * 0.06); ctx.fill();
  ctx.strokeStyle = mix(c.warning, c.wood, 0.3); ctx.lineWidth = Math.max(1.5, S * 0.03); ctx.stroke();
  for (let i = 0; i < 3; i++) { rr(ctx, X(lb - 0.7 + i * 0.32), Y(H.loftY + 1.18), S * 0.22, S * 0.42, S * 0.05); ctx.fillStyle = alpha(liquidCol(c, 'daniell'), 0.85); ctx.fill(); }
  ctx.fillStyle = metalCol(c, 'copper'); ctx.fillRect(X(lb + 0.3), Y(H.loftY + 1.12), S * 0.12, S * 0.36); ctx.fillStyle = metalCol(c, 'zinc'); ctx.fillRect(X(lb + 0.5), Y(H.loftY + 1.12), S * 0.12, S * 0.36);
  // a sack and a trunk to fill the loft
  ctx.fillStyle = mix(c.wood, P.wallDark, 0.55); rr(ctx, X(8.2), Y(H.loftY + 0.55), S * 1.1, S * 0.55, S * 0.08); ctx.fill();
  ctx.fillStyle = mix(c.broth, P.wallDark, 0.55); ctx.beginPath(); ctx.ellipse(X(13.8), Y(H.loftY + 0.32), S * 0.42, S * 0.32, 0, 0, TAU); ctx.fill();
  // verandah: the radio stool, the fan socket on a pillar, the chair spot
  ctx.fillStyle = mix(c.wood, P.wallDark, 0.3);
  ctx.fillRect(X(H.radio - 0.35), Y(0.62), S * 0.7, S * 0.08); ctx.fillRect(X(H.radio - 0.3), Y(0.62), S * 0.07, S * 0.62); ctx.fillRect(X(H.radio + 0.23), Y(0.62), S * 0.07, S * 0.62);
  ctx.fillStyle = mix(c.label, P.wall, 0.5); rr(ctx, X(H.fan - 0.16), Y(1.6), S * 0.32, S * 0.32, S * 0.05); ctx.fill();
  ctx.fillStyle = alpha(P.ink, 0.6); ctx.fillRect(X(H.fan - 0.07), Y(1.48), S * 0.04, S * 0.08); ctx.fillRect(X(H.fan + 0.03), Y(1.48), S * 0.04, S * 0.08);
  // outside: the gate (rusting) and puddles
  ctx.strokeStyle = mix(c.flame, c.waste, 0.5); ctx.lineWidth = Math.max(2, S * 0.05);
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(X(H.gate - 0.9 + i * 0.3), Y(0)); ctx.lineTo(X(H.gate - 0.9 + i * 0.3), Y(1.3)); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(X(H.gate - 1), Y(1.15)); ctx.lineTo(X(H.gate + 1), Y(1.15)); ctx.moveTo(X(H.gate - 1), Y(0.35)); ctx.lineTo(X(H.gate + 1), Y(0.35)); ctx.stroke();
  ctx.fillStyle = mix(c.labelMuted, P.wallDark, 0.5);
  ctx.fillRect(X(H.gate - 1.3), Y(1.6), S * 0.4, Y(0) - Y(1.6)); ctx.fillRect(X(H.gate + 0.95), Y(1.6), S * 0.4, Y(0) - Y(1.6));
  ctx.restore();
}

/** Puddles in the yard (x centre, half-width KH); rain rings are drawn live by the scene. */
export const PUDDLES = [[17.6, 0.7], [21, 0.5], [24.3, 0.8], [28.3, 0.6], [32.2, 0.8]];

/** The ground under the house: a stone plinth under the rooms, soil layers, pebbles, grass and puddles. */
function drawGround(ctx, c, v, H, P) {
  const S = v.S, X = v.X, Y = v.Y, xa = X(-2), xb = X(H.W + 2);
  const soil = mix(P.floor, c.bgDeep, P.lt ? 0.2 : 0.35);
  const g = ctx.createLinearGradient(0, Y(0), 0, Y(-2.6));
  g.addColorStop(0, soil); g.addColorStop(0.35, mix(soil, c.wood, 0.18)); g.addColorStop(1, mix(soil, c.bgDeep, 0.55));
  ctx.fillStyle = g; ctx.fillRect(xa, Y(0), xb - xa, S * 2.7);
  // a soil seam line and pebbles (fixed pattern, no randomness)
  ctx.strokeStyle = alpha(mix(soil, c.bgDeep, 0.5), 0.6); ctx.lineWidth = Math.max(1, S * 0.015);
  ctx.beginPath();
  for (let x = -2; x <= H.W + 2; x += 0.5) { const yy = -1.15 + Math.sin(x * 1.7) * 0.06; if (x === -2) ctx.moveTo(X(x), Y(yy)); else ctx.lineTo(X(x), Y(yy)); }
  ctx.stroke();
  for (let i = 0; i < 90; i++) {
    const x = -2 + ((i * 37) % 97) / 97 * (H.W + 4), y = -0.65 - ((i * 53) % 89) / 89 * 1.8, r = S * (0.02 + ((i * 13) % 7) * 0.006);
    ctx.fillStyle = alpha(i % 3 ? mix(soil, c.label, 0.18) : mix(soil, c.bgDeep, 0.4), 0.7);
    ctx.beginPath(); ctx.ellipse(X(x), Y(y), r * 1.4, r, 0, 0, TAU); ctx.fill();
  }
  // plinth: dressed stone under the rooms (0..16) and a lower step under the verandah
  const stone = mix(c.labelMuted, P.wallDark, 0.45);
  ctx.fillStyle = stone; ctx.fillRect(X(-0.2), Y(0), X(16.2) - X(-0.2), S * 0.5);
  ctx.fillStyle = mix(stone, c.bgDeep, 0.2); ctx.fillRect(X(16), Y(0), X(27) - X(16), S * 0.3);
  ctx.strokeStyle = alpha(mix(stone, c.bgDeep, 0.5), 0.8); ctx.lineWidth = Math.max(1, S * 0.012);
  for (let row = 0; row < 2; row++) {
    const yy = Y(0) + S * (0.25 * row);
    ctx.beginPath(); ctx.moveTo(X(-0.2), yy + S * 0.25); ctx.lineTo(X(16.2), yy + S * 0.25); ctx.stroke();
    for (let x = -0.2 + row * 0.35; x < 16.2; x += 0.7) { ctx.beginPath(); ctx.moveTo(X(x), yy); ctx.lineTo(X(x), yy + S * 0.25); ctx.stroke(); }
  }
  ctx.fillStyle = alpha(lighten(stone, 0.3), 0.5); ctx.fillRect(X(-0.2), Y(0), X(16.2) - X(-0.2), Math.max(1, S * 0.025));
  // grass tufts outside the plinth
  ctx.strokeStyle = mix(c.good, soil, 0.45); ctx.lineWidth = Math.max(1, S * 0.018);
  for (let x = 27.2; x < H.W + 2; x += 0.55) for (let b = -1; b <= 1; b++) { ctx.beginPath(); ctx.moveTo(X(x), Y(0)); ctx.lineTo(X(x + b * 0.06), Y(0.12 + (b === 0 ? 0.06 : 0))); ctx.stroke(); }
  // puddles on the yard (the rain rings are live)
  for (const [x, w] of PUDDLES) {
    ctx.beginPath(); ctx.ellipse(X(x), Y(-0.5), S * w, S * 0.1, 0, 0, TAU);
    ctx.fillStyle = alpha(mix(P.sky1, c.s1, 0.3), 0.75); ctx.fill();
    ctx.strokeStyle = alpha(mix(soil, c.bgDeep, 0.4), 0.7); ctx.stroke();
    ctx.fillStyle = alpha(c.bgSurface, P.lt ? 0.35 : 0.18); ctx.beginPath(); ctx.ellipse(X(x - w * 0.3), Y(-0.48), S * w * 0.35, S * 0.025, 0, 0, TAU); ctx.fill();
  }
}

/** The static house drawn once into world chunks (8 KH wide) per size + theme; then blitted. */
export class HouseCache {
  constructor() { this.key = null; this.chunks = []; }
  ensure(c, S, k, H, yTopKH = 7.2, yBotKH = -2.6) {
    const kk = Math.min(k, 2);
    const key = S.toFixed(2) + '@' + kk.toFixed(2) + (isLight(c) ? 'L' : 'D') + (H.noBucket ? 'b' : '');
    if (key === this.key) return;
    this.key = key; this.chunks = [];
    this.S = S; this.top = yTopKH; this.bot = yBotKH;
    const CW = 8;
    for (let x0 = -2; x0 < H.W + 2; x0 += CW) {
      const w = CW * S, h = (yTopKH - yBotKH) * S;
      const cv = makeCanvas(w * kk, h * kk);
      if (!cv) return;
      const g = cv.getContext('2d');
      g.scale(kk, kk);
      const v = { S, X: (x) => (x - x0) * S, Y: (y) => (yTopKH - y) * S };
      g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
      drawHouse(g, c, v, H);
      g.restore();
      this.chunks.push({ x0, w, h, cv });
    }
  }
  draw(ctx, v) {
    const z = v.S / this.S;
    for (const ch of this.chunks) {
      const x = v.X(ch.x0), w = ch.w * z;
      if (x > v.W || x + w < 0) continue;
      ctx.drawImage(ch.cv, x, v.Y(this.top), w + 0.5, ch.h * z);
    }
  }
}

// -- Jars, plates, Hills --------------------------------------------------------------------

/** A metal plate standing in a jar: (x, yTop) top-centre, w x h px. */
export function drawPlate(ctx, c, m, x, yTop, w, h, o = {}) {
  const col = metalCol(c, m);
  ctx.save();
  rr(ctx, x - w / 2, yTop, w, h, Math.min(3, w * 0.25));
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = darken(col, 0.4); ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.5); ctx.fillRect(x - w / 2 + 1.5, yTop + 2, Math.max(1, w * 0.22), h - 4);
  if (o.bloom) { ctx.fillStyle = alpha(metalCol(c, 'copper'), 0.75); for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x - w / 2 + hash(i) * w, yTop + h * (0.4 + hash(i + 5) * 0.55), w * 0.22, 0, TAU); ctx.fill(); } }
  ctx.restore();
}

/**
 * A glass jar with up to two plates and its liquid. jar: { a, b, el, sa, sb, wall, warm, Q, Q0 } or null.
 * (x, yBot) bottom-centre, w x h. o: { t, glow (0..1 bead flow), label (bool), empty (draw the empty glass) }
 */
export function drawJar(ctx, c, x, yBot, w, h, jar, o = {}) {
  const t = o.t || 0;
  const x0 = x - w / 2, y0 = yBot - h;
  ctx.save();
  // liquid
  if (jar && jar.el) {
    const lv = 0.68;
    ctx.save();
    rr(ctx, x0 + 2, y0 + 2, w - 4, h - 4, w * 0.12); ctx.clip();
    ctx.fillStyle = alpha(liquidCol(c, jar.el), 0.78 * (1 - 0.5 * Math.min(1, jar.dil || 0)));
    const ly = yBot - h * (lv + 0.12 * Math.min(1, jar.dil || 0)) + Math.sin(t * 2 + x) * 1.2;
    ctx.fillRect(x0, ly, w, h);
    ctx.fillStyle = alpha(c.label, 0.25); ctx.fillRect(x0, ly, w, 2);
    if (jar.el === 'salt') { for (let i = 0; i < 6; i++) { const sx = x0 + hash(i + 11) * w, sy = ly + 6 + hash(i + 22) * (h * lv - 10); ctx.fillStyle = alpha(c.label, 0.4 + 0.4 * Math.sin(t * 3 + i)); ctx.fillRect(sx, sy, 2, 2); } }
    if (jar.el === 'lemon') { for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x0 + w * (0.25 + i * 0.25), ly + h * 0.35 + i * 3, w * 0.05, 0, TAU); ctx.fillStyle = alpha(c.broth, 0.5); ctx.fill(); } }
    // hydrogen bubbles on the copper while current flows
    if (o.flow > 0.02 && jar.b) {
      const bxp = x + w * 0.2;
      for (let i = 0; i < 4; i++) { const ph = (t * (0.6 + o.flow) + i * 0.25) % 1; ctx.beginPath(); ctx.arc(bxp + Math.sin(i * 3 + t * 4) * 2, yBot - 6 - ph * h * 0.55, 1.6, 0, TAU); ctx.fillStyle = alpha(c.label, 0.7 * (1 - ph)); ctx.fill(); }
    }
    ctx.restore();
  }
  // plates
  if (jar) {
    const pw = Math.max(4, w * 0.13), ph = h * 0.88;
    // no wall in a Daniell jar: copper coats the zinc plate (bloom)
    // o.zinc (0..1, hours 4-5): the zinc plate is eaten from the bottom as the jar runs down, and grows back on charge
    const zk = o.zinc != null && jar.a === 'zinc' ? 0.42 + 0.58 * clamp01(o.zinc) : 1;
    if (jar.a) drawPlate(ctx, c, jar.a, x - w * 0.2, y0 - h * 0.12, pw * (jar.sa > 1 ? 1.5 : 1), ph * (jar.sa > 1 ? 1.0 : 0.9) * zk, { bloom: jar.el === 'daniell' && jar.wall === false && jar.a === 'zinc' });
    if (jar.b) drawPlate(ctx, c, jar.b, x + w * 0.2, y0 - h * 0.12, pw * (jar.sb > 1 ? 1.5 : 1), ph * (jar.sb > 1 ? 1.0 : 0.9));
    if (jar.el === 'daniell' && jar.wall !== false) { ctx.setLineDash([3, 3]); ctx.strokeStyle = alpha(c.label, 0.5); ctx.lineWidth = 1.4; rr(ctx, x - w * 0.05, y0 + h * 0.2, w * 0.4, h * 0.76, 4); ctx.stroke(); ctx.setLineDash([]); }
  }
  // glass
  rr(ctx, x0, y0, w, h, w * 0.14);
  ctx.strokeStyle = alpha(c.glass, 0.95); ctx.lineWidth = Math.max(1.6, w * 0.05); ctx.stroke();
  ctx.fillStyle = alpha(c.glass, 0.1); ctx.fill();
  ctx.fillStyle = alpha(c.label, 0.3); ctx.fillRect(x0 + w * 0.12, y0 + h * 0.15, Math.max(1.5, w * 0.06), h * 0.6);
  if (jar && jar.warm) { ctx.strokeStyle = alpha(c.flame, 0.6); ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); const sx = x0 + w * (0.25 + i * 0.25); ctx.moveTo(sx, y0 - 2); ctx.quadraticCurveTo(sx + 4 * Math.sin(t * 6 + i), y0 - 8, sx, y0 - 14); ctx.stroke(); } }
  ctx.restore();
}

/**
 * The Hill card for a jar: two metal blocks at their ladder heights, a slope between them and a
 * volts chip. (x, y) top-left, w x h. o: { a, b, volts, flat }.
 */
export function drawHill(ctx, c, x, y, w, h, o = {}) {
  const hA = o.ha ?? 0, hB = o.hb ?? 0, V = o.volts ?? 0;
  ctx.save();
  rr(ctx, x, y, w, h, 7); ctx.fillStyle = alpha(c.bgDeep, 0.45); ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.lineWidth = 1.2; ctx.stroke();
  const base = y + h - 5, top = y + 6, scale = (base - top - 14) / 1.1;
  const bw = Math.max(6, w * 0.2);
  const yA = base - hA * scale, yB = base - hB * scale;
  const xa = x + 5, xb = x + w - 5 - bw;
  // slope (the Hill) the electrons roll down
  ctx.beginPath(); ctx.moveTo(xa + bw, yA); ctx.lineTo(xb, yB); ctx.lineTo(xb, base); ctx.lineTo(xa + bw, base); ctx.closePath();
  ctx.fillStyle = alpha(V > 0.02 ? c.good : c.stroke, 0.35); ctx.fill();
  ctx.beginPath(); ctx.moveTo(xa + bw, yA); ctx.lineTo(xb, yB); ctx.strokeStyle = V > 0.02 ? c.good : c.labelMuted; ctx.lineWidth = 2; ctx.stroke();
  if (o.a) { ctx.fillStyle = metalCol(c, o.a); ctx.fillRect(xa, yA, bw, base - yA); }
  if (o.b) { ctx.fillStyle = metalCol(c, o.b); ctx.fillRect(xb, yB, bw, base - yB); }
  ctx.font = font(c, 800, Math.max(9, Math.min(12, w * 0.14)), true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = c.label;
  if (o.a) ctx.fillText(METAL_SHORT[o.a] || '', xa + bw / 2, Math.min(base - 6, yA - 7));
  if (o.b) ctx.fillText(METAL_SHORT[o.b] || '', xb + bw / 2, Math.min(base - 6, yB - 7));
  ctx.font = font(c, 900, Math.max(10, Math.min(14, w * 0.17)), true);
  ctx.fillStyle = V > 0.02 ? c.good : c.labelMuted;
  ctx.fillText((Math.round(V * 100) / 100).toFixed(2) + ' V', x + w / 2, y + 10);
  ctx.restore();
}

// -- Devices --------------------------------------------------------------------------------

/** The LED dome: r px. state: dark | faint | glow | bright. k = live brightness 0..1. */
export function drawLED(ctx, c, x, y, r, k, t = 0, o = {}) {
  ctx.save();
  if (k > 0.02) {
    const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * (2.5 + 3 * k));
    g.addColorStop(0, alpha(c.warning, 0.6 * k)); g.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * (2.5 + 3 * k), 0, TAU); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI, TAU); ctx.lineTo(x + r, y + r * 0.5); ctx.lineTo(x - r, y + r * 0.5); ctx.closePath();
  ctx.fillStyle = k > 0.02 ? mix(mix(c.stroke, c.label, 0.2), lighten(c.warning, 0.5), Math.min(1, k * 1.3)) : mix(c.stroke, c.bgDeep, 0.2);
  ctx.fill();
  ctx.strokeStyle = alpha(c.label, 0.55); ctx.lineWidth = 1.2; ctx.stroke();
  ctx.strokeStyle = mix(c.labelMuted, c.stroke, 0.4); ctx.lineWidth = Math.max(1.2, r * 0.18);
  ctx.beginPath(); ctx.moveTo(x - r * 0.35, y + r * 0.5); ctx.lineTo(x - r * 0.35, y + r * 1.3); ctx.moveTo(x + r * 0.35, y + r * 0.5); ctx.lineTo(x + r * 0.35, y + r * 1.15); ctx.stroke();
  if (o.flicker) { /* drawn by k */ }
  ctx.restore();
}

/**
 * The lantern tray: a brass tray holding the bench pack (small jars) and the LED on a post.
 * (x, y) = hanging point (top), s = px per KH. o: { jars, k (LED 0..1), t, sway }
 */
export function drawLantern(ctx, c, x, y, s, o = {}) {
  const t = o.t || 0, k = o.k || 0;
  // part: 'static' (cacheable: handle, jars, wire, Hills, post, tray) | 'dynamic' (beads, LED, volts chip) | both
  const ST = o.part !== 'dynamic', DY = o.part !== 'static';
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.sway || 0);
  const w = s * 0.95, trayY = s * 0.62;
  // handle
  if (ST) {
  ctx.strokeStyle = mix(c.warning, c.wood, 0.35); ctx.lineWidth = Math.max(2, s * 0.035);
  ctx.beginPath(); ctx.moveTo(-w / 2 + 3, trayY); ctx.quadraticCurveTo(0, -s * 0.05, w / 2 - 3, trayY); ctx.stroke();
  }
  // jars in the tray (up to 6, drawn small)
  const jars = (o.jars || []).filter(Boolean);
  const n = Math.max(1, jars.length);
  const jw = Math.min(s * 0.17, (w - 10) / n - 2), jh = s * 0.26;
  const jxs = jars.map((j, i) => -w / 2 + 6 + jw / 2 + i * (jw + 2));
  if (ST) jars.forEach((j, i) => drawJar(ctx, c, jxs[i], trayY, jw, jh, j, { t: o.part === 'static' ? 0 : t, flow: o.part === 'static' ? 0 : k }));
  const ledX = w / 2 - s * 0.12, ledY = trayY - s * 0.36;
  if (jars.length) {
    // the wire: plate to plate across the jars (the row links), then up to the LED
    const wy = trayY - jh - s * 0.05;
    const pts = [[jxs[0] - jw * 0.22, trayY - jh * 0.8], [jxs[0] - jw * 0.22, wy]];
    jxs.forEach((x, i) => { if (i) { pts.push([x - jw * 0.22, wy]); } pts.push([x + jw * 0.22, wy]); });
    pts.push([ledX, wy], [ledX, ledY + s * 0.06]);
    if (ST) {
    ctx.strokeStyle = mix(c.flame, c.warning, 0.4); ctx.lineWidth = Math.max(1.5, s * 0.022);
    ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
    }
    // electron beads along the wire when the LED is lit (the path, not the speed)
    if (DY && k > 0.05 && o.beads !== false) {
      const seg = []; let tot = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
      const gap = Math.max(8, s * 0.11), n = Math.floor(tot / gap);
      ctx.fillStyle = mix(c.s1, c.label, 0.3);
      for (let b = 0; b < n; b++) {
        let d = (b * gap + t * s * 0.35) % tot, i = 0;
        while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
        const u = seg[i] ? d / seg[i] : 0, px = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, py = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u;
        ctx.beginPath(); ctx.arc(px, py, Math.max(1.6, s * 0.022), 0, TAU); ctx.fill();
      }
    }
    // the Hills: one ramp per jar, stacked into a staircase above the jars
    if (o.hills) {
      let base = 0;
      const hy = wy - s * 0.05, unit = s * 0.16;
      jars.forEach((j, i) => {
        const hgt = jarHill(j) * unit;
        const x0 = jxs[i] - jw / 2 - 1, x1 = jxs[i] + jw / 2 + 1;
        if (ST) {
        ctx.beginPath(); ctx.moveTo(x0, hy - base); ctx.lineTo(x1, hy - base - hgt); ctx.lineTo(x1, hy); ctx.lineTo(x0, hy); ctx.closePath();
        ctx.fillStyle = alpha(c['s' + ((i % 8) + 1)] || c.accent, 0.85); ctx.fill();
        }
        base += hgt;
      });
      if (DY && o.volts != null) {
        const ok = o.volts >= 1.8;
        chip(ctx, c, o.volts.toFixed(2) + ' V', ledX, hy - base - s * 0.2 - 4, { bg: ok ? c.good : c.bad, ink: c.bgDeep, size: o.minPx || 12 });
      }
    }
  }
  // the LED on its post
  if (ST) {
    ctx.strokeStyle = mix(c.labelMuted, c.stroke, 0.4); ctx.lineWidth = Math.max(1.5, s * 0.025);
    ctx.beginPath(); ctx.moveTo(ledX, trayY); ctx.lineTo(ledX, trayY - s * 0.3); ctx.stroke();
    // tray
    rr(ctx, -w / 2, trayY, w, s * 0.1, s * 0.04);
    ctx.fillStyle = mix(c.warning, c.wood, 0.45); ctx.fill();
    ctx.strokeStyle = darken(mix(c.warning, c.wood, 0.45), 0.35); ctx.lineWidth = 1.2; ctx.stroke();
  }
  if (DY) drawLED(ctx, c, ledX, ledY, s * 0.07, k, t);
  ctx.restore();
}

/** The radio on its stool (dial glows with current; sound arcs when it plays). */
export function drawRadio(ctx, c, x, yBot, s, o = {}) {
  const st = o.state || 'silent', t = o.t || 0;
  const on = st === 'off' || st === 'unwired' ? 'silent' : st;
  const w = s * 0.62, h = s * 0.42;
  ctx.save();
  rr(ctx, x - w / 2, yBot - h, w, h, s * 0.06); ctx.fillStyle = mix(c.wood, c.flame, 0.25); ctx.fill();
  ctx.strokeStyle = darken(c.wood, 0.4); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = alpha(c.bgDeep, 0.5); rr(ctx, x - w * 0.42, yBot - h * 0.82, w * 0.45, h * 0.62, 4); ctx.fill();
  ctx.fillStyle = on === 'silent' ? mix(c.stroke, c.bgDeep, 0.3) : alpha(c.warning, on === 'plays' ? 0.95 : 0.55);
  rr(ctx, x + w * 0.08, yBot - h * 0.78, w * 0.32, h * 0.22, 3); ctx.fill();
  if (on !== 'silent') {
    ctx.strokeStyle = alpha(c.label, on === 'plays' ? 0.7 : 0.35); ctx.lineWidth = 2;
    const n = on === 'plays' ? 3 : 1;
    for (let i = 0; i < n; i++) { const jit = on === 'crackle' ? Math.sin(t * 37 + i) * 0.03 : 0; const r = s * (0.18 + i * 0.12 + ((t * 0.6) % 0.12) + jit); ctx.beginPath(); ctx.arc(x + w / 2, yBot - h / 2, r, -0.6, 0.6); ctx.stroke(); }
  }
  // the socket on its side (hours 2+): a small plug point the wire clips to
  if (o.socket) { ctx.beginPath(); ctx.arc(x - w / 2 - s * 0.04, yBot - h * 0.3, s * 0.035, 0, TAU); ctx.fillStyle = o.wired ? c.s1 : c.stroke; ctx.fill(); }
  ctx.restore();
}

/** The tin bucket, bottom-centre (x, yBot), S px per KH. */
export function drawBucket(ctx, c, x, yBot, S) {
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x - S * 0.28, yBot - S * 0.55); ctx.lineTo(x + S * 0.28, yBot - S * 0.55); ctx.lineTo(x + S * 0.22, yBot); ctx.lineTo(x - S * 0.22, yBot); ctx.closePath();
  ctx.fillStyle = mix(c.s1, c.stroke, 0.5); ctx.fill();
  ctx.strokeStyle = alpha(c.label, 0.35); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, yBot - S * 0.55, S * 0.26, Math.PI, TAU); ctx.stroke();
  ctx.restore();
}

/** A wire spool on the bench (full = wire on it). */
export function drawSpool(ctx, c, x, yBot, S, full = true) {
  ctx.save();
  const r = S * 0.17, w = S * 0.22;
  ctx.fillStyle = mix(c.wood, c.bgDeep, 0.2);
  rr(ctx, x - w / 2 - S * 0.03, yBot - r * 2, S * 0.05, r * 2, 2); ctx.fill();
  rr(ctx, x + w / 2 - S * 0.02, yBot - r * 2, S * 0.05, r * 2, 2); ctx.fill();
  ctx.fillStyle = full ? c.s1 : mix(c.wood, c.s1, 0.3);
  rr(ctx, x - w / 2, yBot - r * (full ? 1.7 : 1.2), w, r * (full ? 1.4 : 0.4), 3); ctx.fill();
  ctx.restore();
}

/** The Daniell kits from the loft (a small crate with blue bottles), centred at (x, y). */
export function drawKits(ctx, c, x, y, S) {
  ctx.save();
  rr(ctx, x - S * 0.32, y - S * 0.16, S * 0.64, S * 0.32, S * 0.04); ctx.fillStyle = mix(c.wood, c.bgDeep, 0.1); ctx.fill();
  ctx.strokeStyle = mix(c.warning, c.wood, 0.3); ctx.lineWidth = 1.5; ctx.stroke();
  for (let i = 0; i < 3; i++) { rr(ctx, x - S * 0.24 + i * S * 0.17, y - S * 0.3, S * 0.12, S * 0.2, S * 0.03); ctx.fillStyle = alpha(liquidCol(c, 'daniell'), 0.9); ctx.fill(); }
  ctx.restore();
}

/** The fan with blades (turns only when powered: spin rad/s). */
export function drawFan(ctx, c, x, y, s, ang = 0) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = mix(c.labelMuted, c.stroke, 0.3);
  for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(ang + (i * TAU) / 3); ctx.beginPath(); ctx.ellipse(s * 0.22, 0, s * 0.22, s * 0.06, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.beginPath(); ctx.arc(0, 0, s * 0.06, 0, TAU); ctx.fillStyle = c.stroke; ctx.fill();
  ctx.restore();
}

/**
 * The bicycle on its stand with the dynamo on the back wheel (4 AM). (x, yBot) px at the stand's foot,
 * s = 1 KH in px. o: { ang (crank angle), glow 0..1 (the dynamo lamp), on (Kabir is on it) }.
 * Returns the pedal-crank centre and the saddle, in px: { cx, cy, r, sx, sy }.
 */
export function drawBike(ctx, c, x, yBot, s, o = {}) {
  const ang = o.ang || 0;
  const frame = mix(c.s1, c.stroke, 0.35), tyre = mix(c.stroke, c.bgDeep, 0.3);
  const rw = { x: x + s * 0.42, y: yBot - s * 0.42 }, fw = { x: x - s * 0.5, y: yBot - s * 0.34 }, R = s * 0.3;
  const crank = { x: x, y: yBot - s * 0.4 }, seat = { x: x + s * 0.12, y: yBot - s * 0.9 }, bar = { x: x - s * 0.4, y: yBot - s * 0.98 };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // the stand under the back wheel
  ctx.strokeStyle = mix(c.wood, c.stroke, 0.3); ctx.lineWidth = Math.max(2, s * 0.045);
  ctx.beginPath(); ctx.moveTo(rw.x - s * 0.22, yBot); ctx.lineTo(rw.x, rw.y); ctx.lineTo(rw.x + s * 0.22, yBot); ctx.stroke();
  // wheels: tyre, rim, spokes (spin with the crank, faster)
  for (const [w, k] of [[fw, 0.3], [rw, 2.6]]) {
    ctx.strokeStyle = tyre; ctx.lineWidth = Math.max(3, s * 0.06); ctx.beginPath(); ctx.arc(w.x, w.y, R, 0, TAU); ctx.stroke();
    ctx.strokeStyle = alpha(c.labelMuted, 0.7); ctx.lineWidth = 1;
    ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = ang * k + (i * Math.PI) / 3, ca = Math.cos(a) * R * 0.92, sa = Math.sin(a) * R * 0.92; ctx.moveTo(w.x - ca, w.y - sa); ctx.lineTo(w.x + ca, w.y + sa); } ctx.stroke();
  }
  // frame
  ctx.strokeStyle = frame; ctx.lineWidth = Math.max(2.5, s * 0.05);
  ctx.beginPath(); ctx.moveTo(rw.x, rw.y); ctx.lineTo(crank.x, crank.y); ctx.lineTo(seat.x, seat.y + s * 0.06); ctx.lineTo(rw.x, rw.y);
  ctx.moveTo(crank.x, crank.y); ctx.lineTo(bar.x + s * 0.04, bar.y + s * 0.14); ctx.lineTo(seat.x, seat.y + s * 0.06);
  ctx.moveTo(bar.x + s * 0.04, bar.y + s * 0.14); ctx.lineTo(fw.x, fw.y); ctx.stroke();
  // saddle + handlebar
  ctx.fillStyle = mix(c.stroke, c.bgDeep, 0.2); rr(ctx, seat.x - s * 0.13, seat.y - s * 0.02, s * 0.26, s * 0.07, s * 0.03); ctx.fill();
  ctx.strokeStyle = mix(c.stroke, c.bgDeep, 0.2); ctx.beginPath(); ctx.moveTo(bar.x - s * 0.1, bar.y); ctx.lineTo(bar.x + s * 0.08, bar.y + s * 0.02); ctx.stroke();
  // the chain ring and the pedal crank
  ctx.strokeStyle = alpha(c.labelMuted, 0.9); ctx.lineWidth = Math.max(1.5, s * 0.02);
  ctx.beginPath(); ctx.arc(crank.x, crank.y, s * 0.09, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(crank.x, crank.y - s * 0.09); ctx.lineTo(rw.x, rw.y - s * 0.04); ctx.moveTo(crank.x, crank.y + s * 0.09); ctx.lineTo(rw.x, rw.y + s * 0.04); ctx.stroke();
  const pr = s * 0.17;
  ctx.strokeStyle = c.stroke; ctx.lineWidth = Math.max(2.5, s * 0.04);
  ctx.beginPath(); ctx.moveTo(crank.x + Math.cos(ang) * pr, crank.y + Math.sin(ang) * pr); ctx.lineTo(crank.x - Math.cos(ang) * pr, crank.y - Math.sin(ang) * pr); ctx.stroke();
  // the dynamo bottle on the back tyre, its lamp and its cable
  const dx = rw.x + R * 0.62, dy = rw.y - R * 0.86;
  ctx.fillStyle = mix(c.labelMuted, c.s1, 0.3); rr(ctx, dx - s * 0.05, dy - s * 0.12, s * 0.1, s * 0.2, s * 0.04); ctx.fill();
  ctx.strokeStyle = c.stroke; ctx.lineWidth = 1.2; ctx.stroke();
  const gl = clamp01(o.glow || 0);
  if (gl > 0.02) {
    const g = ctx.createRadialGradient(dx, dy - s * 0.16, 1, dx, dy - s * 0.16, s * 0.35);
    g.addColorStop(0, alpha(c.warning, 0.6 * gl)); g.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = g; ctx.fillRect(dx - s * 0.35, dy - s * 0.5, s * 0.7, s * 0.7);
  }
  ctx.beginPath(); ctx.arc(dx, dy - s * 0.15, s * 0.035, 0, TAU); ctx.fillStyle = gl > 0.02 ? mix(c.warning, c.label, 0.3) : c.raised; ctx.fill();
  ctx.restore();
  return { cx: crank.x, cy: crank.y, r: pr, sx: seat.x, sy: seat.y, dx, dy };
}
/** Back-compatible name (the earlier sketch). */
export function drawDynamo(ctx, c, x, yBot, s, ang = 0) { return drawBike(ctx, c, x, yBot, s, { ang }); }

/** A plate of laddoos: n round sweets in a little heap. (x, y) px = the plate centre; s = 1 KH px. */
export function drawLaddoos(ctx, c, x, y, s, n) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.3, s * 0.07, 0, 0, TAU); ctx.fillStyle = mix(c.raised, c.label, 0.2); ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.6); ctx.lineWidth = 1; ctx.stroke();
  const r = s * 0.055, col = mix(c.warning, c.wood, 0.35);
  let k = 0;
  const balls = new Path2D(), hi = new Path2D();
  for (let row = 0; row < 5 && k < n; row++) {
    const per = Math.max(1, 5 - row);
    for (let i = 0; i < per && k < n; i++, k++) {
      const px = x + (i - (per - 1) / 2) * r * 1.9, py = y - r * 0.6 - row * r * 1.55;
      balls.moveTo(px + r, py); balls.arc(px, py, r, 0, TAU);
      hi.moveTo(px - r * 0.3 + r * 0.3, py - r * 0.3); hi.arc(px - r * 0.3, py - r * 0.3, r * 0.3, 0, TAU);
    }
  }
  ctx.fillStyle = col; ctx.fill(balls); ctx.fillStyle = alpha(c.label, 0.35); ctx.fill(hi);
  ctx.restore();
}

// -- Light and dark -------------------------------------------------------------------------

/**
 * The darkness: a veil per room (rooms read dark when unpowered), then warm light pools added
 * on top ('lighter'). rooms: [{ x0, x1, y0, y1, a }] world; lights: [{ x, y, r (KH), k }].
 */
export function drawDark(ctx, c, v, rooms, lights, o = {}) {
  const P = nightPal(c);
  ctx.save();
  for (const r of rooms) {
    if (r.a <= 0.01) continue;
    ctx.fillStyle = P.lt ? alpha(mix(c.label, c.s5, 0.25), r.a * 0.72) : alpha(c.bgDeep, r.a);
    if (r.poly) { ctx.beginPath(); r.poly.forEach(([x, y], i) => (i ? ctx.lineTo(v.X(x), v.Y(y)) : ctx.moveTo(v.X(x), v.Y(y)))); ctx.closePath(); ctx.fill(); continue; }
    ctx.fillRect(v.X(r.x0), v.Y(r.y1), v.X(r.x1) - v.X(r.x0), v.Y(r.y0) - v.Y(r.y1));
  }
  ctx.globalCompositeOperation = P.lt ? 'source-over' : 'lighter';
  const spr = lightSprite(c, P.lt);
  for (const L of lights) {
    if (L.k <= 0.01) continue;
    const x = v.X(L.x), y = v.Y(L.y), R = L.r * v.S;
    if (x + R < 0 || x - R > v.W || y + R < 0 || y - R > v.H) continue;
    // a pre-drawn light sprite blitted with alpha = k (cheaper than a gradient fill each frame)
    ctx.globalAlpha = Math.min(1, L.k);
    const blit = () => (spr ? ctx.drawImage(spr, x - R, y - R, R * 2, R * 2) : null);
    if (L.clip) { ctx.save(); ctx.beginPath(); ctx.rect(v.X(L.clip.x0), v.Y(L.clip.y1), v.X(L.clip.x1) - v.X(L.clip.x0), v.Y(L.clip.y0) - v.Y(L.clip.y1)); ctx.clip(); blit(); ctx.restore(); }
    else blit();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (o.flash > 0) { ctx.fillStyle = alpha(c.label, 0.35 * o.flash); ctx.fillRect(0, 0, v.W, v.H); }
}

// -- Signs, bubbles, portrait, glyphs, pad --------------------------------------------------

/** A world sign: a small board on a thin post. (x, yFoot) px. o: { col, S, h, alpha, yMin, x0, x1 } */
/** Where drawSign would put a sign's board (no drawing): { x, y, w, h } px. */
export function signBox(ctx, c, x, yFoot, lines, o = {}) {
  const S = o.S || 100;
  const size = Math.max(o.minPx || 11, Math.min(16, S * 0.15));
  ctx.save(); ctx.font = font(c, 800, size, true);
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  ctx.restore();
  const bw = tw + 20, bh = lines.length * (size + 3) + 10;
  const by = yFoot - (o.h ?? S * 0.5) - bh;
  if (o.x1 != null) { const lo = (o.x0 ?? 0) + bw / 2, hi = o.x1 - bw / 2; x = Math.max(lo, Math.min(hi, x)); }
  return { x: x - bw / 2, y: by, w: bw, h: bh };
}

export function drawSign(ctx, c, x, yFoot, lines, o = {}) {
  const S = o.S || 100;
  const size = Math.max(o.minPx || 11, Math.min(16, S * 0.15));
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.font = font(c, 800, size, true);
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const lh = size + 3;
  const bw = tw + 20, bh = lines.length * lh + 10;
  const post = o.h ?? S * 0.5;
  const by = yFoot - post - bh;
  if (o.yMin != null && by < o.yMin) { const k = Math.max(0, 1 - (o.yMin - by) / 28); if (k <= 0) { ctx.restore(); return null; } ctx.globalAlpha *= k; }
  const col = o.col || c.accent;
  ctx.strokeStyle = mix(col, c.bgDeep, 0.35); ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (post > 2) { ctx.beginPath(); ctx.moveTo(x, yFoot - 2); ctx.lineTo(x, by + bh); ctx.stroke(); }
  if (o.x1 != null) { const lo = (o.x0 ?? 0) + bw / 2, hi = o.x1 - bw / 2; x = Math.max(lo, Math.min(hi, x)); }
  rr(ctx, x - bw / 2, by + 3, bw, bh, 9); ctx.fillStyle = darken(c.bgSurface, 0.35); ctx.fill();
  rr(ctx, x - bw / 2, by, bw, bh, 9); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = c.label; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, x, by + 5 + lh / 2 + i * lh));
  ctx.restore();
  return { x: x - bw / 2, y: by, w: bw, h: bh };
}

/** Comic speech/thought bubble anchored at (ax, ay). o: { side, maxW, think, size, alpha, glass, below } */
export function drawBubble(ctx, c, ax, ay, text, o = {}) {
  const size = o.size || 16;
  ctx.save();
  ctx.font = font(c, 700, size, true);
  const maxW = o.maxW || 240;
  const lines = wrapText(ctx, text, maxW - 28);
  const lh = size + 4;
  const bw = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 28);
  const bh = lines.length * lh + 16;
  const side = o.side || 'right';
  let bx = side === 'right' ? ax - bw : side === 'left' ? ax : ax - bw / 2;
  if (o.x0 != null) bx = Math.max(o.x0, bx);
  if (o.x1 != null) bx = Math.min(o.x1 - bw, bx);
  const by = o.below ? ay : o.above ? ay - bh : ay - bh / 2;
  ctx.globalAlpha *= o.alpha ?? 1;
  const glass = o.glass ?? 1;
  const fill = glass < 1 ? alpha(c.label, glass) : c.label;
  rr(ctx, bx, by + 4, bw, bh, 14); ctx.fillStyle = alpha(darken(c.label, 0.4), glass < 1 ? 0.16 : 0.5); ctx.fill();
  rr(ctx, bx, by, bw, bh, 14); ctx.fillStyle = fill; ctx.fill();
  if (glass < 1) { ctx.strokeStyle = alpha(c.label, 0.95); ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.fillStyle = fill;
  if (o.think) {
    const dy = o.below ? -1 : 1;
    [[8, 5], [17, 3.2]].forEach(([d, r]) => { ctx.beginPath(); ctx.arc(ax, (o.below ? by : by + bh) + dy * d, r, 0, TAU); ctx.fill(); });
  } else if (o.below || o.above) {
    const ty = o.below ? by : by + bh;
    const tx = Math.max(bx + 14, Math.min(bx + bw - 14, ax));
    ctx.beginPath(); ctx.moveTo(tx - 8, ty); ctx.lineTo(ax, ty + (o.below ? -12 : 12)); ctx.lineTo(tx + 8, ty); ctx.closePath(); ctx.fill();
  } else {
    const tx = side === 'right' ? bx + bw : bx, ty = by + bh / 2;
    ctx.beginPath(); ctx.moveTo(tx, ty - 7); ctx.lineTo(tx + (side === 'right' ? 12 : -12), ty + 2); ctx.lineTo(tx, ty + 7); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = c.bgDeep;
  if (isLight(c)) ctx.fillStyle = c.bgSurface;
  ctx.fillStyle = mix(c.bgDeep, c.bgDeep, 0);
  ctx.fillStyle = isLight(c) ? c.bgSurface : c.bgDeep;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, bx + 14, by + 8 + lh / 2 + i * lh));
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh };
}

/** A round portrait badge with a rim. paint(ctx) draws the cutout inside the clip. */
export function drawPortrait(ctx, c, x, y, r, paint, o = {}) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, TAU); ctx.fillStyle = darken(o.rim || c.stroke, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = o.bg || mix(c.bgSurface, c.s4, 0.18); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 2, 0, TAU); ctx.clip(); paint(ctx); ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = o.rim || c.stroke; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

export function drawGlyph(ctx, c, name, x, y, r, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = col || c.bgDeep;
  ctx.strokeStyle = col || c.bgDeep;
  ctx.lineWidth = Math.max(2.5, r * 0.26);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const tri = (a) => { ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(r * 0.55, 0); ctx.lineTo(-r * 0.35, -r * 0.6); ctx.lineTo(-r * 0.35, r * 0.6); ctx.closePath(); ctx.fill(); ctx.restore(); };
  if (name === 'right') tri(0);
  else if (name === 'left') tri(Math.PI);
  else if (name === 'up' || name === 'jump') tri(-Math.PI / 2);
  else if (name === 'down') tri(Math.PI / 2);
  else if (name === 'pause') { rr(ctx, -r * 0.42, -r * 0.5, r * 0.3, r, 3); ctx.fill(); rr(ctx, r * 0.12, -r * 0.5, r * 0.3, r, 3); ctx.fill(); }
  else if (name === 'ff') { ctx.save(); ctx.translate(-r * 0.25, 0); tri(0); ctx.restore(); ctx.save(); ctx.translate(r * 0.3, 0); tri(0); ctx.restore(); }
  else if (name === 'act') {   // an open hand
    ctx.lineWidth = Math.max(2, r * 0.2);
    rr(ctx, -r * 0.42, -r * 0.05, r * 0.84, r * 0.65, r * 0.25); ctx.fill();
    for (let i = 0; i < 4; i++) { const fx = -r * 0.32 + i * r * 0.21; ctx.beginPath(); ctx.moveTo(fx, 0); ctx.lineTo(fx, -r * (0.55 + (i === 1 || i === 2 ? 0.12 : 0))); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.25); ctx.lineTo(-r * 0.7, -r * 0.05); ctx.stroke();
  } else if (name === 'lock') {
    ctx.lineWidth = Math.max(2, r * 0.22); ctx.beginPath(); ctx.arc(0, -r * 0.2, r * 0.35, Math.PI, TAU); ctx.stroke();
    rr(ctx, -r * 0.5, -r * 0.2, r, r * 0.75, 3); ctx.fill();
  } else if (name === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** A glass touch pad (copied from Slow Fire): translucent disc, soft rim, glyph. */
export function drawPadButton(ctx, c, b, glyphName, o = {}) {
  if (!b.visible) return;
  const lt = isLight(c);
  const glass = lt ? c.bgSurface : c.bgDeep;
  const r = b.r * (b.pressed ? 0.94 : 1);
  ctx.save();
  ctx.translate(b.x, b.y);
  if (o.ring) {
    // a target is in reach: a soft warm glow behind the button (steady when reduced)
    const k = o.reduced ? 0.8 : 0.65 + 0.35 * Math.sin((o.t || 0) * 4);
    const g = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.7);
    g.addColorStop(0, alpha(c.warning, 0.55 * k)); g.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.7, 0, TAU); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = o.primary ? alpha(c.accent, b.pressed ? 0.8 : (lt ? 0.66 : 0.45)) : alpha(glass, b.pressed ? 0.75 : (lt ? 0.55 : 0.32));
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.strokeStyle = o.primary ? alpha(lt ? darken(c.accent, 0.2) : lighten(c.accent, 0.35), 0.8) : alpha(c.label, b.pressed ? 0.6 : (lt ? 0.22 : 0.45));
  ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.8, Math.PI * 1.15, Math.PI * 1.85);
  ctx.lineWidth = Math.max(1.5, r * 0.05); ctx.lineCap = 'round';
  ctx.strokeStyle = alpha(lt ? c.bgSurface : c.label, lt ? 0.7 : 0.28); ctx.stroke();
  const gcol = o.primary ? (lt ? c.bgSurface : c.label) : c.label;
  drawGlyph(ctx, c, glyphName, 0, 0, r * 0.5, alpha(gcol, lt && !o.primary ? 0.78 : 0.92));
  if (o.ring) { ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, TAU); ctx.strokeStyle = alpha(c.warning, o.reduced ? 0.85 : 0.6 + 0.3 * Math.sin((o.t || 0) * 4)); ctx.lineWidth = 3; ctx.stroke(); }
  ctx.restore();
}

/**
 * A keyboard key cap: a flat raised key with a lip. label: a word ('E', 'Space') or a glyph name
 * ('left' | 'right' | 'up' | 'down'). (x, y) = left edge, vertical centre. Returns its width.
 */
export function drawKeyCap(ctx, c, x, y, label, o = {}) {
  const h = o.h || 28;
  const glyph = label === 'left' || label === 'right' || label === 'up' || label === 'down';
  ctx.save();
  ctx.font = font(c, 900, Math.round(h * 0.5), true);
  const w = glyph ? h : Math.max(h, ctx.measureText(label).width + h * 0.6);
  const face = o.face || c.raised, ink = o.ink || c.label;
  rr(ctx, x, y - h / 2 + 3, w, h, h * 0.24); ctx.fillStyle = darken(face, 0.4); ctx.fill();
  rr(ctx, x, y - h / 2, w, h, h * 0.24); ctx.fillStyle = face; ctx.fill();
  ctx.strokeStyle = alpha(ink, 0.35); ctx.lineWidth = 1.5; ctx.stroke();
  if (glyph) drawGlyph(ctx, c, label, x + w / 2, y, h * 0.36, ink);
  else { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + w / 2, y + 1); }
  ctx.restore();
  return w;
}

/** The touch hand badge (a small dark disc with the act pad's hand): (x, y) centre, radius r. */
export function drawHandBadge(ctx, c, x, y, r, glyphName = 'act') {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = alpha(isLight(c) ? c.label : c.bgDeep, 0.85); ctx.fill();
  ctx.strokeStyle = alpha(isLight(c) ? c.bgSurface : c.label, 0.6); ctx.lineWidth = 1.5; ctx.stroke();
  drawGlyph(ctx, c, glyphName, x, y, r * 0.62, isLight(c) ? c.bgSurface : c.label);
  ctx.restore();
}

/**
 * The "act here" chip over a target: (x, y) px of its bottom centre.
 * o: { key ('E': a key cap before the text), hand (true: the touch hand badge; or a glyph name), bg, ink, size, t, reduced }
 */
export function drawActChip(ctx, c, text, x, y, o = {}) {
  const a = o.alpha ?? 1;
  const bob = o.reduced ? 0 : Math.sin((o.t || 0) * 4) * 2;
  if (!o.key && !o.hand) return chip(ctx, c, text, x, y - 14 + bob, { bg: o.bg || c.warning, ink: o.ink, size: o.size || 13, alpha: a });
  const size = o.size || 13, h = size + 16, bg = o.bg || c.warning;
  const cy = y - 14 + bob;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  const capH = h - 8;
  let capW = capH;
  if (o.key) { ctx.font = font(c, 900, Math.round(capH * 0.5), true); capW = o.key.length > 1 && !/^(left|right|up|down)$/.test(o.key) ? ctx.measureText(o.key).width + capH * 0.6 : capH; }
  const w = 6 + capW + 8 + tw + 14;
  let x0 = x - w / 2;
  if (o.x0 != null) x0 = Math.max(o.x0, x0);
  if (o.x1 != null) x0 = Math.min(o.x1 - w, x0);
  stadium(ctx, x0, cy - h / 2 + 4, w, h); ctx.fillStyle = darken(bg, 0.35); ctx.fill();
  rr(ctx, x0, cy - h / 2, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
  if (o.key) drawKeyCap(ctx, c, x0 + 5, cy - 1, o.key, { h: capH - 2, face: c.bgSurface, ink: c.label });
  else drawHandBadge(ctx, c, x0 + 5 + capH / 2, cy, capH / 2, o.hand === true ? 'act' : o.hand);
  ctx.font = font(c, 800, size, true);
  ctx.fillStyle = o.ink || c.bgDeep; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + 6 + capW + 8, cy + 1);
  ctx.restore();
  return { x: x0, y: cy - h / 2, w, h };
}

/**
 * A first-time pointer: a bouncing arrow down at (x, y) (the target's top) with a chip above it.
 * o.side 'left' | 'right': the target is off screen; the arrow points sideways at the screen edge.
 * o: { t, reduced, key, hand, x0, x1, yMin }
 */
export function drawPointer(ctx, c, x, y, text, o = {}) {
  const t = o.t || 0;
  const pulse = o.reduced ? 0 : 0.5 + 0.5 * Math.sin(t * 5);
  const col = c.warning;
  ctx.save();
  if (o.side) {
    const dir = o.side === 'left' ? -1 : 1;
    const ax = x + dir * (o.reduced ? 0 : pulse * 5);
    ctx.beginPath(); ctx.moveTo(ax + dir * 16, y); ctx.lineTo(ax - dir * 6, y - 14); ctx.lineTo(ax - dir * 6, y + 14); ctx.closePath();
    ctx.fillStyle = darken(col, 0.35); ctx.save(); ctx.translate(0, 3); ctx.fill(); ctx.restore();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    return drawActChip(ctx, c, text, x - dir * 18, y + 14 + 30, { key: o.key, hand: o.hand, reduced: true, x0: o.x0, x1: o.x1 });
  }
  const bob = o.reduced ? 0 : pulse * 8;
  const tipY = y - bob;
  // a soft halo round the tip (static when reduced)
  ctx.beginPath(); ctx.arc(x, y + 6, 18 + (o.reduced ? 0 : pulse * 6), 0, TAU);
  ctx.strokeStyle = alpha(col, o.reduced ? 0.55 : 0.25 + 0.45 * (1 - pulse)); ctx.lineWidth = 3; ctx.stroke();
  // the arrow: a stem and a head, with a lip
  const head = () => { ctx.beginPath(); ctx.moveTo(x, tipY); ctx.lineTo(x - 15, tipY - 18); ctx.lineTo(x - 6, tipY - 18); ctx.lineTo(x - 6, tipY - 34); ctx.lineTo(x + 6, tipY - 34); ctx.lineTo(x + 6, tipY - 18); ctx.lineTo(x + 15, tipY - 18); ctx.closePath(); };
  ctx.save(); ctx.translate(0, 3); head(); ctx.fillStyle = darken(col, 0.35); ctx.fill(); ctx.restore();
  head(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
  let cy = tipY - 34;
  if (o.yMin != null) cy = Math.max(o.yMin + 30, cy);
  return drawActChip(ctx, c, text, x, cy, { key: o.key, hand: o.hand, reduced: true, x0: o.x0, x1: o.x1 });
}

// -- HUD parts ------------------------------------------------------------------------------

/** The wall clock chip: time + the hour's name. Returns its right edge. */
export function drawClock(ctx, c, x, y, time, name, o = {}) {
  const size = o.size || 18;
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(time).width;
  ctx.font = font(c, 700, Math.round(size * 0.68), true);
  const nw = o.compact ? 0 : ctx.measureText(name).width;
  const w = Math.max(tw, nw) + 46, h = o.compact ? size + 14 : size * 2 + 10;
  rr(ctx, x, y + 3, w, h, 12); ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.7); ctx.fill();
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = alpha(c.bgSurface, 0.88); ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.lineWidth = 1.5; ctx.stroke();
  // a little clock face
  const cx = x + 18, cy = y + h / 2, r = 9;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.stroke();
  const fr = o.frac || 0;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(fr * TAU) * r * 0.75, cy - Math.cos(fr * TAU) * r * 0.75); ctx.stroke();
  ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = font(c, 800, size, true);
  ctx.fillText(time, x + 34, o.compact ? cy + 1 : y + size * 0.6 + 4);
  if (!o.compact) { ctx.font = font(c, 700, Math.round(size * 0.68), true); ctx.fillStyle = c.labelMuted; ctx.fillText(name, x + 34, y + size * 1.55 + 4); }
  ctx.restore();
  return { x, y, w, h };
}

/**
 * The hero gauge (hour 1): "Volts at the LED", a bar 0..3 V with the 1.8 V line and the LED icon.
 * box { x, y, w, h }. o: { V, state, k (LED 0..1), t, title }
 */
export function drawVoltGauge(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const V = Math.max(0, o.V || 0);
  ctx.save();
  rr(ctx, x, y + 3, w, h, 12); ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.7); ctx.fill();
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = alpha(c.bgSurface, 0.9); ctx.fill();
  ctx.strokeStyle = alpha(c.accent, 0.9); ctx.lineWidth = 2; ctx.stroke();
  const small = h < 40;
  const tSize = small ? 11 : 12;
  ctx.font = font(c, 800, tSize, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  if (!small) ctx.fillText(o.title || 'VOLTS AT THE LED', x + 12, y + 11);
  const MAX = o.max || 3, LINE = o.line ?? 1.8, unit = o.unit || 'V';
  const ledR = small ? h * 0.22 : Math.min(12, h * 0.2);
  const bx = x + 12, bw = w - 24 - ledR * 3 - 50, by = small ? y + h / 2 - 6 : y + 22, bh = small ? 12 : Math.max(10, h - 34);
  rr(ctx, bx, by, bw, bh, bh / 2); ctx.fillStyle = alpha(c.bgDeep, 0.6); ctx.fill();
  const f = Math.min(1, V / MAX);
  const ok = V > LINE;
  if (f > 0.005) { rr(ctx, bx, by, Math.max(bh, bw * f), bh, bh / 2); ctx.fillStyle = ok ? c.good : mix(c.warning, c.bad, 0.3); ctx.fill(); }
  const lx = bx + bw * (LINE / MAX);
  ctx.strokeStyle = c.bad; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx, by - 4); ctx.lineTo(lx, by + bh + 4); ctx.stroke();
  ctx.font = font(c, 800, 10, true); ctx.fillStyle = c.bad; ctx.textAlign = 'center';
  if (!small && o.lineText) { ctx.textAlign = 'left'; ctx.fillText(o.lineText, lx + 5, y + 11); }
  else if (!small) ctx.fillText(String(LINE), lx, y + 11);
  ctx.font = font(c, 900, small ? 14 : 17, true); ctx.fillStyle = c.label; ctx.textAlign = 'right';
  const vt = unit === 'V' ? (Math.round(V * 100) / 100).toFixed(2) : String(V >= 10 ? Math.round(V) : (Math.round(V * 10) / 10).toFixed(1));
  ctx.fillText(vt + ' ' + unit, x + w - ledR * 3 - 4, by + bh / 2 + 1);
  if (o.radio) drawRadio(ctx, c, x + w - ledR * 1.6, by + bh / 2 + ledR * 0.9, ledR * 3, { state: o.radio, t: o.t || 0 });
  else drawLED(ctx, c, x + w - ledR * 1.6, by + bh / 2 - ledR * 0.1, ledR, o.k || 0, o.t || 0);
  ctx.restore();
}

/** The cause gauge (hour 1): the pack's Hills stacked (one small Hill per jar in the row). hills: [volts] */
export function drawHillStack(ctx, c, box, hills, o = {}) {
  const { x, y, w, h } = box;
  ctx.save();
  rr(ctx, x, y + 3, w, h, 12); ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.7); ctx.fill();
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = alpha(c.bgSurface, 0.9); ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.lineWidth = 1.5; ctx.stroke();
  const small = h < 40;
  ctx.font = font(c, 800, 11, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  if (!small) ctx.fillText(o.title || 'HILLS IN A ROW', x + 10, y + 11);
  const x0 = x + 10, x1 = x + w - 10, y1 = y + h - 6, y0 = small ? y + 5 : y + 20;
  const sc = (y1 - y0) / 3;
  // the 1.8 V line across
  const LINE = o.line ?? 1.8;
  const ly = y1 - LINE * sc;
  ctx.setLineDash([4, 3]); ctx.strokeStyle = alpha(c.bad, 0.85); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, ly); ctx.lineTo(x1, ly); ctx.stroke(); ctx.setLineDash([]);
  const n = hills.length;
  if (!n) { ctx.fillStyle = c.labelMuted; ctx.font = font(c, 700, 11, true); ctx.textAlign = 'center'; ctx.fillText('no jars yet', (x0 + x1) / 2, (y0 + y1) / 2 + 2); ctx.restore(); return; }
  const step = Math.min(30, (x1 - x0) / Math.max(3, n));
  let acc = 0;
  hills.forEach((vv, i) => {
    const xa = x0 + i * step, xb = xa + step;
    const ya = y1 - acc * sc; acc += vv; const yb = y1 - Math.min(3.1, acc) * sc;
    ctx.beginPath(); ctx.moveTo(xa, y1); ctx.lineTo(xa, ya); ctx.lineTo(xb, yb); ctx.lineTo(xb, y1); ctx.closePath();
    ctx.fillStyle = alpha([c.s3, c.s1, c.s5, c.s2, c.s7, c.s4][i % 6], 0.75); ctx.fill();
    ctx.strokeStyle = alpha(c.label, 0.6); ctx.lineWidth = 1; ctx.stroke();
  });
  ctx.font = font(c, 900, 13, true); ctx.fillStyle = acc > LINE ? c.good : c.label; ctx.textAlign = 'right';
  ctx.fillText((Math.round(acc * 100) / 100).toFixed(2) + ' V', x1, small ? y + h / 2 : y + 11);
  ctx.restore();
}

/** Hour 3's hero gauge: where the charge goes now, to the job (radio) vs to heat. rates in mA. */
export function drawLedgerGauge(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const job = Math.max(0, o.job || 0), heat = Math.max(0, o.heat || 0), tot = job + heat;
  ctx.save();
  rr(ctx, x, y + 3, w, h, 12); ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.7); ctx.fill();
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = alpha(c.bgSurface, 0.9); ctx.fill();
  ctx.strokeStyle = alpha(c.accent, 0.9); ctx.lineWidth = 2; ctx.stroke();
  const small = h < 40;
  ctx.font = font(c, 800, small ? 11 : 12, true); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  if (!small) { ctx.fillStyle = c.labelMuted; ctx.fillText(o.title || 'WHERE THE CHARGE GOES', x + 12, y + 11); }
  const bx = x + 12, bw = w - 24, by = small ? y + h / 2 - 6 : y + 22, bh = small ? 12 : Math.max(10, h - 34);
  rr(ctx, bx, by, bw, bh, bh / 2); ctx.fillStyle = alpha(c.bgDeep, 0.6); ctx.fill();
  if (tot > 0.01) {
    const fj = job / tot;
    ctx.save(); rr(ctx, bx, by, bw, bh, bh / 2); ctx.clip();
    ctx.fillStyle = c.good; ctx.fillRect(bx, by, bw * fj, bh);
    ctx.fillStyle = c.flame; ctx.fillRect(bx + bw * fj, by, bw * (1 - fj), bh);
    ctx.restore();
    ctx.font = font(c, 900, small ? 11 : 12, true); ctx.fillStyle = c.bgDeep;
    if (fj > 0.18) { ctx.textAlign = 'left'; ctx.fillText('job ' + Math.round(fj * 100) + '%', bx + 6, by + bh / 2 + 1); }
    if (fj < 0.82) { ctx.textAlign = 'right'; ctx.fillText('heat ' + Math.round((1 - fj) * 100) + '%', bx + bw - 6, by + bh / 2 + 1); }
  } else { ctx.font = font(c, 700, 11, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center'; ctx.fillText('no current', bx + bw / 2, by + bh / 2 + 1); }
  ctx.restore();
}

function gaugeFrame(ctx, c, x, y, w, h, rim) {
  rr(ctx, x, y + 3, w, h, 12); ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.7); ctx.fill();
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = alpha(c.bgSurface, 0.9); ctx.fill();
  ctx.strokeStyle = alpha(rim || c.accent, 0.9); ctx.lineWidth = 2; ctx.stroke();
}

/**
 * Hour 4's hero gauge: the forecast timeline t0 -> t1 (game h). The part already gone is muted, the
 * light still to come is warm, the dark after the forecast end is shaded, and the goal (t1) is marked.
 * o: { now, end, t0, t1, fmt (h -> text), title, goal ('4:00') }
 */
export function drawForecast(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const t0 = o.t0 ?? 0, t1 = o.t1 ?? 1, now = Math.max(t0, Math.min(t1, o.now ?? t0)), end = Math.max(now, Math.min(t1, o.end ?? t1));
  const ok = (o.end ?? t1) >= t1 - 1e-6;
  ctx.save();
  gaugeFrame(ctx, c, x, y, w, h, ok ? c.good : c.bad);
  const small = h < 40;
  ctx.textBaseline = 'middle';
  const fmt = o.fmt || ((q) => q.toFixed(1));
  if (!small) {
    ctx.font = font(c, 800, 12, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left';
    ctx.fillText(o.title || 'FORECAST: KABIR\u2019S LIGHT', x + 12, y + 11);
    ctx.textAlign = 'right'; ctx.fillStyle = ok ? c.good : c.bad; ctx.font = font(c, 900, 12, true);
    ctx.fillText(ok ? 'lasts till ' + (o.goal || fmt(t1)) : 'dark at ' + fmt(o.end ?? t1), x + w - 12, y + 11);
  }
  const bx = x + 12, bw = w - 24 - (small ? 0 : 0), by = small ? y + h / 2 - 6 : y + 22, bh = small ? 12 : Math.max(10, h - 36);
  const X = (q) => bx + ((q - t0) / (t1 - t0)) * bw;
  rr(ctx, bx, by, bw, bh, bh / 2); ctx.fillStyle = alpha(c.bgDeep, 0.65); ctx.fill();
  ctx.save(); rr(ctx, bx, by, bw, bh, bh / 2); ctx.clip();
  ctx.fillStyle = alpha(c.labelMuted, 0.45); ctx.fillRect(bx, by, X(now) - bx, bh);
  ctx.fillStyle = c.warning; ctx.fillRect(X(now), by, Math.max(0, X(end) - X(now)), bh);
  if (!ok) { ctx.strokeStyle = alpha(c.bad, 0.7); ctx.lineWidth = 2; for (let q = X(end) + 4; q < bx + bw + bh; q += 8) { ctx.beginPath(); ctx.moveTo(q, by + bh); ctx.lineTo(q - bh, by); ctx.stroke(); } }
  ctx.restore();
  // hour ticks
  ctx.fillStyle = alpha(c.label, 0.6);
  for (let q = Math.ceil(t0 + 1e-6); q < t1 - 1e-6; q++) ctx.fillRect(X(q) - 1, by - 2, 2, bh + 4);
  // the goal flag at t1 and the now pointer
  ctx.fillStyle = ok ? c.good : c.bad; ctx.fillRect(X(t1) - 2, by - 5, 4, bh + 10);
  ctx.beginPath(); ctx.moveTo(X(now), by - 1); ctx.lineTo(X(now) - 5, by - 8); ctx.lineTo(X(now) + 5, by - 8); ctx.closePath(); ctx.fillStyle = c.label; ctx.fill();
  if (small) {
    ctx.font = font(c, 900, 11, true); ctx.fillStyle = c.bgDeep; ctx.textAlign = 'center';
    const tx = Math.max(bx + 34, Math.min(bx + bw - 34, (X(now) + X(end)) / 2));
    ctx.fillText(ok ? 'till ' + (o.goal || fmt(t1)) : 'dark ' + fmt(o.end ?? t1), tx, by + bh / 2 + 1);
  } else {
    ctx.font = font(c, 700, 11, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left';
    ctx.fillText(fmt(t0), bx, by + bh + 9);
    ctx.textAlign = 'right'; ctx.fillStyle = ok ? c.good : c.bad; ctx.fillText(o.goal || fmt(t1), bx + bw, by + bh + 9);
  }
  ctx.restore();
}

/** Charge left per jar (hour 4's cause gauge): one small bar per jar, zinc grey (Daniell) or lemon. jars: [{ f, el, warm }] */
export function drawChargeBars(ctx, c, box, jars, o = {}) {
  const { x, y, w, h } = box;
  ctx.save();
  gaugeFrame(ctx, c, x, y, w, h, c.accent);
  const small = h < 40;
  ctx.textBaseline = 'middle';
  if (!small) { ctx.font = font(c, 800, 12, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.fillText(o.title || 'CHARGE LEFT PER JAR', x + 12, y + 11); }
  else { ctx.font = font(c, 800, 11, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.fillText('CHARGE', x + 10, y + h / 2); }
  const n = Math.max(1, jars.length), gx = x + (small ? 66 : 12), gw = w - (small ? 76 : 24), top = small ? y + 6 : y + 20, bh = y + h - 6 - top;
  const g = Math.min(6, gw / n * 0.25), bw = (gw - g * (n - 1)) / n;
  jars.forEach((j, i) => {
    const bx = gx + i * (bw + g);
    rr(ctx, bx, top, bw, bh, 3); ctx.fillStyle = alpha(c.bgDeep, 0.6); ctx.fill();
    const f = clamp01(j ? j.f : 0), fh = bh * f;
    if (fh > 0.5) { rr(ctx, bx, top + bh - fh, bw, fh, 3); ctx.fillStyle = !j ? c.raised : j.el === 'daniell' ? metalCol(c, 'zinc') : c.broth; ctx.fill(); }
    if (j && j.warm) { ctx.strokeStyle = c.flame; ctx.lineWidth = 2; rr(ctx, bx, top, bw, bh, 3); ctx.stroke(); }
  });
  ctx.restore();
}

/** Hour 5's cause gauge: effort in vs charge stored (laddoos). o: { eff, st, title } */
export function drawEffortGauge(ctx, c, box, o = {}) {
  const { x, y, w, h } = box;
  const eff = Math.max(0, o.eff || 0), st = Math.max(0, Math.min(eff, o.st || 0)), mx = Math.max(2, eff);
  ctx.save();
  gaugeFrame(ctx, c, x, y, w, h, c.accent);
  const small = h < 40;
  ctx.textBaseline = 'middle';
  if (!small) { ctx.font = font(c, 800, 12, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.fillText(o.title || 'EFFORT IN vs STORED', x + 12, y + 11); }
  const lw = small ? 44 : 52, bx = x + 12 + lw, bw = w - 24 - lw - 30;
  const rows = [['in', eff, c.warning], ['stored', st, c.good]];
  const top = small ? y + 6 : y + 21, rh = (y + h - 6 - top) / 2;
  rows.forEach(([name, val, col], i) => {
    const ry = top + i * rh, hh = Math.max(5, rh - 4);
    ctx.font = font(c, 800, small ? 10 : 11, true); ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.fillText(name, x + 12, ry + hh / 2);
    rr(ctx, bx, ry, bw, hh, hh / 2); ctx.fillStyle = alpha(c.bgDeep, 0.6); ctx.fill();
    if (val > 0.01) { rr(ctx, bx, ry, Math.max(hh, bw * (val / mx)), hh, hh / 2); ctx.fillStyle = col; ctx.fill(); }
    ctx.font = font(c, 900, 11, true); ctx.fillStyle = c.label; ctx.textAlign = 'right';
    ctx.fillText((Math.round(val * 10) / 10).toFixed(1), x + w - 10, ry + hh / 2);
  });
  ctx.restore();
}

// -- The bench panel ------------------------------------------------------------------------

/** Where everything on the bench card goes, for the size mode (pure layout: draw + input share it). */
export function benchLayout(L, stockIds, nSlots = 6, o = {}) {
  const port = L.mode === 'port', short = L.mode === 'short';
  // touch: every part, the Done chip and the link circles are at least 44 CSS px (L.css = CSS px per logical px)
  const tap = L.touch ? 44 / (L.css || 1) : 0;
  // a touch phone held sideways: the full-width sheet with the parts in one row (the 60% sheet's parts were too small to tap)
  const wide = short && (nSlots > 6 || tap > 0);
  // the coach line (first bench visit of an hour): its own row under the title; the land sheet grows up for it
  const coachH = o.coach ? (port ? 54 : 32) : 0;
  let P;
  if (port) P = { x: 8, y: L.hudBot + 6, w: L.W - 16, h: L.H - L.hudBot - 14 };
  else if (wide) P = { x: 8, y: L.hudBot + 4, w: L.W - 16, h: L.H - L.hudBot - 10 };
  else if (short) P = { x: L.W * 0.4, y: L.hudBot + 4, w: L.W * 0.6 - 8, h: L.H - L.hudBot - 10 };
  else P = { x: 12, y: Math.round(L.H * 0.54) - coachH, w: L.W - 24, h: Math.round(L.H * 0.46) - 10 + coachH };
  const pad = 12;
  const doneH = Math.max(port ? 28 : short ? 18 : 22, tap);
  const head0 = Math.max(port ? 40 : short ? 30 : 34, doneH + 12);
  const head = head0 + coachH;
  const perRow = port ? 3 : short ? (wide ? Math.min(stockIds.length, 7) : 4) : stockIds.length;
  const rowsS = Math.ceil(stockIds.length / perRow);
  const sGap = 6;
  const sH = Math.max(port ? 46 : short ? 30 : 38, tap);
  const sW = (P.w - pad * 2 - sGap * (perRow - 1)) / perRow;
  const stock = stockIds.map((id, i) => ({ id, x: P.x + pad + (i % perRow) * (sW + sGap), y: P.y + head + Math.floor(i / perRow) * (sH + sGap), w: sW, h: sH }));
  const sy = P.y + head + rowsS * (sH + sGap) + 6;
  const foot = port ? 64 : short ? 40 : 44;
  const cols = port || (short && !wide) ? 3 : nSlots, rows = Math.ceil(nSlots / cols);
  const lGap = port ? 26 : short ? (nSlots > 6 ? 18 : 22) : nSlots > 6 ? 24 : 30;
  const availH = P.y + P.h - foot - sy;
  const cw = (P.w - pad * 2 - lGap * (cols - 1)) / cols;
  // the row break holds the wrap link (circle + its label beside it): clear of both jar rows
  const rLink = Math.min(lGap * 0.62, 17);
  const rowGap = rows > 1 ? Math.max(port ? 14 : 8, 2 * Math.max(rLink, tap / 2) + 6) : 0;
  const chh = Math.min(port ? 210 : 220, (availH - rowGap * (rows - 1)) / rows);
  const slots = [], links = [];
  for (let i = 0; i < nSlots; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    slots.push({ i, x: P.x + pad + col * (cw + lGap), y: sy + row * (chh + rowGap), w: cw, h: chh });
  }
  for (let i = 0; i < nSlots - 1; i++) {
    const a = slots[i], b = slots[i + 1];
    const r = Math.min(lGap * 0.62, 17);
    // hit: the circle plus 8 px, and never under 44 CSS px across on touch
    const hit = Math.max(r + 8, tap / 2);
    if (Math.floor(i / cols) === Math.floor((i + 1) / cols)) links.push({ i, x: a.x + a.w + lGap / 2 - r, y: a.y + a.h * 0.6 - r, w: r * 2, h: r * 2, cx: a.x + a.w + lGap / 2, cy: a.y + a.h * 0.6, r, hit });
    else links.push({ i, x: a.x + a.w / 2 - r, y: a.y + a.h + rowGap / 2 - r, w: r * 2, h: r * 2, cx: a.x + a.w / 2, cy: a.y + a.h + rowGap / 2, r, hit, wrap: true, to: { x: b.x + b.w / 2, y: b.y } });
  }
  const dw = Math.max(port ? 92 : 84, tap * 1.6);
  const done = { x: P.x + P.w - pad - dw, y: P.y + 6, w: dw, h: doneH };
  const read = { x: P.x + pad, y: P.y + P.h - foot + 6, w: P.w - pad * 2, h: foot - 12 };
  const coach = coachH ? { x: P.x + pad, y: P.y + head0 - 4, w: P.w - pad * 2, h: coachH - 6 } : null;
  return { panel: P, stock, slots, links, done, read, head, head0, coach };
}

const STOCK_LABEL = { 'zinc-s': 'zinc', 'zinc-b': 'BIG zinc', 'copper-s': 'copper', 'copper-b': 'BIG copper', 'iron-s': 'iron nail', 'foil-s': 'foil', lemon: 'lemon', vinegar: 'vinegar', salt: 'salt water', sugar: 'sugar water', daniell: 'Daniell kit' };

/** A stock item icon (plate or liquid) centred at (x, y), size s px. */
export function drawStockIcon(ctx, c, id, item, x, y, s) {
  if (item.kind === 'metal') { const big = item.s > 1; drawPlate(ctx, c, item.metal, x, y - s * (big ? 0.5 : 0.4), s * (big ? 0.3 : 0.2), s * (big ? 1.0 : 0.8)); return; }
  if (item.el === 'lemon') { ctx.beginPath(); ctx.ellipse(x, y, s * 0.42, s * 0.32, 0.3, 0, TAU); ctx.fillStyle = c.broth; ctx.fill(); ctx.strokeStyle = darken(c.broth, 0.35); ctx.lineWidth = 1.4; ctx.stroke(); ctx.beginPath(); ctx.arc(x + s * 0.38, y - s * 0.12, s * 0.06, 0, TAU); ctx.fill(); return; }
  rr(ctx, x - s * 0.28, y - s * 0.45, s * 0.56, s * 0.9, s * 0.1); ctx.fillStyle = alpha(liquidCol(c, item.el), 0.85); ctx.fill(); ctx.strokeStyle = alpha(c.glass, 0.9); ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = item.el === 'sugar' ? c.s4 : c.s3; ctx.fillRect(x - s * 0.32, y - s * 0.55, s * 0.64, s * 0.12);
}

/** The bench coach: a tinted strip with a TIP badge; lines wrap to fit (font shrinks to 11 if needed). */
function drawCoach(ctx, c, B, lines, size0) {
  ctx.save();
  rr(ctx, B.x, B.y, B.w, B.h, 10); ctx.fillStyle = alpha(c.warning, 0.16); ctx.fill();
  ctx.strokeStyle = alpha(c.warning, 0.85); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = font(c, 900, 11, true);
  const bw = ctx.measureText('TIP').width + 14;
  rr(ctx, B.x + 8, B.y + B.h / 2 - 9, bw, 18, 9); ctx.fillStyle = c.warning; ctx.fill();
  ctx.fillStyle = c.bgDeep; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TIP', B.x + 8 + bw / 2, B.y + B.h / 2 + 0.5);
  const x0 = B.x + 8 + bw + 10, w = B.x + B.w - 10 - x0;
  const text = lines.filter(Boolean).join(' ');
  let size = size0, ls;
  for (let k = 0; k < 8; k++) { ctx.font = font(c, 700, size, true); ls = wrapText(ctx, text, w); if ((ls.length * (size + 3)) <= B.h - 4 || size <= 11) break; size--; }
  const lh = size + 3, y0 = B.y + B.h / 2 - ((ls.length - 1) * lh) / 2;
  ctx.fillStyle = c.label; ctx.textAlign = 'left';
  ls.forEach((l, i) => ctx.fillText(l, x0, y0 + i * lh + 1));
  ctx.restore();
}

/**
 * The bench card. st: night state; items: STOCK; o: { sel (stock id), focus { zone, i }, t, age, readout,
 * labels (slot -> text), hills (slot -> { ha, hb, volts }), keys, tempt { id, text }, flow (slot -> 0..1) }
 */
export function drawBenchPanel(ctx, c, L, lay, st, items, o = {}) {
  const P = lay.panel, t = o.t || 0;
  const s = popScale(o.age ?? 1, 0.3);
  ctx.save();
  if (L.mode === 'port') { ctx.fillStyle = alpha(c.bgDeep, 0.5); ctx.fillRect(0, 0, L.W, L.H); }
  ctx.translate(P.x + P.w / 2, P.y + P.h / 2); ctx.scale(1, s); ctx.translate(-(P.x + P.w / 2), -(P.y + P.h / 2));
  rr(ctx, P.x, P.y + 5, P.w, P.h, 18); ctx.fillStyle = alpha(darken(c.bgSurface, 0.45), 0.85); ctx.fill();
  rr(ctx, P.x, P.y, P.w, P.h, 18); ctx.fillStyle = alpha(c.bgSurface, 0.95); ctx.fill();
  ctx.strokeStyle = mix(c.warning, c.wood, 0.3); ctx.lineWidth = 3; ctx.stroke();
  // title
  ctx.fillStyle = c.label; ctx.font = font(c, 800, L.mode === 'port' ? 18 : 16, true); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const hy = P.y + (lay.head0 || lay.head) / 2;
  ctx.fillText('Ajji\u2019s bench', P.x + 14, hy);
  ctx.font = font(c, 700, 12, true); ctx.fillStyle = c.labelMuted;
  const hint = o.keys ? 'Pick a part, then a jar. Tab: parts / jars / links. Esc: done' : 'Tap a part, then a jar. Tap a link to change it.';
  const tx = P.x + 14 + ctx.measureText('Ajji\u2019s bench').width * 1.35 + 12;
  if (o.coach && lay.coach) drawCoach(ctx, c, lay.coach, o.coach, L.mode === 'port' ? 14 : 13);
  else if (L.mode !== 'port' && tx + ctx.measureText(hint).width < lay.done.x - 8) ctx.fillText(hint, tx, hy + 1);
  // done chip
  const D = lay.done;
  rr(ctx, D.x, D.y + 3, D.w, D.h, D.h / 2); ctx.fillStyle = darken(c.good, 0.35); ctx.fill();
  rr(ctx, D.x, D.y, D.w, D.h, D.h / 2); ctx.fillStyle = c.good; ctx.fill();
  if (o.focus && o.focus.zone === 'done') { ctx.strokeStyle = c.warning; ctx.lineWidth = 3; rr(ctx, D.x - 3, D.y - 3, D.w + 6, D.h + 6, D.h / 2 + 3); ctx.stroke(); }
  ctx.fillStyle = c.bgDeep; ctx.font = font(c, 800, 14, true); ctx.textAlign = 'center'; ctx.fillText('Done', D.x + D.w / 2, D.y + D.h / 2 + 1);
  // stock
  for (let k = 0; k < lay.stock.length; k++) {
    const b = lay.stock[k], id = b.id, it = items[id], n = st.stock[id] || 0;
    const on = o.sel === id, foc = o.focus && o.focus.zone === 'stock' && o.focus.i === k;
    const tempt = o.tempt && o.tempt.id === id;
    rr(ctx, b.x, b.y + 3, b.w, b.h, 10); ctx.fillStyle = darken(c.raised, 0.35); ctx.fill();
    rr(ctx, b.x, b.y + (on ? 2 : 0), b.w, b.h, 10); ctx.fillStyle = on ? mix(c.raised, c.warning, 0.35) : n ? c.raised : alpha(c.raised, 0.45); ctx.fill();
    ctx.strokeStyle = on ? c.warning : foc ? c.accent : tempt ? alpha(c.warning, 0.5 + 0.5 * Math.sin(t * 6)) : c.stroke; ctx.lineWidth = on || foc || tempt ? 3 : 1.5; ctx.stroke();
    const is = Math.min(b.h * 0.7, 26);
    ctx.save(); ctx.globalAlpha *= n ? 1 : 0.4;
    drawStockIcon(ctx, c, id, it, b.x + 8 + is * 0.5, b.y + b.h / 2, is);
    ctx.fillStyle = c.label; ctx.textAlign = 'left';
    let fs = L.mode === 'short' ? 11 : 13;
    ctx.font = font(c, 800, fs, true);
    const label = STOCK_LABEL[id] || it.name;
    while (fs > 10 && ctx.measureText(label).width > b.w - is - 38) { fs--; ctx.font = font(c, 800, fs, true); }
    ctx.fillText(label, b.x + 12 + is, b.y + b.h / 2 + 1);
    ctx.font = font(c, 900, 12, true); ctx.textAlign = 'right'; ctx.fillStyle = n ? c.labelMuted : c.bad;
    ctx.fillText('x' + n, b.x + b.w - 7, b.y + b.h / 2 + 1);
    ctx.restore();
  }
  // groups (hours 2+): a frame round each pack's jars with its name on a tab
  for (const g of o.groups || []) {
    const bs = g.slots.map((i) => lay.slots[i]).filter(Boolean);
    if (!bs.length) continue;
    const gx0 = Math.min(...bs.map((b) => b.x)) - 4, gx1 = Math.max(...bs.map((b) => b.x + b.w)) + 4;
    const gy0 = Math.min(...bs.map((b) => b.y)) - 4, gy1 = Math.max(...bs.map((b) => b.y + b.h)) + 4;
    const gc = c[g.col] || c.s1;
    ctx.setLineDash([6, 4]); rr(ctx, gx0, gy0, gx1 - gx0, gy1 - gy0, 14); ctx.strokeStyle = alpha(gc, 0.85); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]);
    ctx.font = font(c, 800, 10, true);
    const tw = ctx.measureText(g.label).width + 14;
    rr(ctx, gx0 + 10, gy0 - 7, tw, 14, 7); ctx.fillStyle = gc; ctx.fill();
    ctx.fillStyle = c.bgDeep; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(g.label, gx0 + 17, gy0 + 0.5);
  }
  const lock = new Set(o.lock || []);
  // links (wires between slots)
  for (const lb of lay.links) {
    if (lock.has(lb.i)) continue;   // the gap between two packs: not a link
    const kind = st.links[lb.i];
    const foc = o.focus && o.focus.zone === 'links' && o.focus.i === lb.i;
    const col = kind === 'row' ? c.s1 : kind === 'side' ? c.s5 : c.stroke;
    ctx.beginPath(); ctx.arc(lb.cx, lb.cy + 2, lb.r, 0, TAU); ctx.fillStyle = darken(c.raised, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(lb.cx, lb.cy, lb.r, 0, TAU); ctx.fillStyle = kind === 'none' ? c.raised : col; ctx.fill();
    ctx.strokeStyle = foc ? c.accent : alpha(c.label, 0.4); ctx.lineWidth = foc ? 3 : 1.5; ctx.stroke();
    ctx.strokeStyle = kind === 'none' ? c.labelMuted : c.bgDeep; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    const r = lb.r * 0.5;
    ctx.beginPath();
    if (kind === 'row') { ctx.moveTo(lb.cx - r, lb.cy); ctx.lineTo(lb.cx + r, lb.cy); }
    else if (kind === 'side') { ctx.moveTo(lb.cx - r, lb.cy - r * 0.45); ctx.lineTo(lb.cx + r, lb.cy - r * 0.45); ctx.moveTo(lb.cx - r, lb.cy + r * 0.45); ctx.lineTo(lb.cx + r, lb.cy + r * 0.45); }
    else { ctx.setLineDash([2, 3]); ctx.moveTo(lb.cx - r, lb.cy); ctx.lineTo(lb.cx + r, lb.cy); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.font = font(c, 800, 10, true); ctx.fillStyle = kind === 'none' ? c.labelMuted : col;
    const word = kind === 'row' ? 'in a row' : kind === 'side' ? 'side by side' : 'link';
    if (lb.wrap) { ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(word, lb.cx - lb.r - 6, lb.cy); }   // in the row break, beside the circle
    else { ctx.textAlign = 'center'; ctx.fillText(word, lb.cx, lb.cy + lb.r + 9); }
  }
  // slots
  const pk = new Set((o.pack || []));
  for (const b of lay.slots) {
    const j = st.jars[b.i];
    const foc = o.focus && o.focus.zone === 'slots' && o.focus.i === b.i;
    const inPack = pk.has(b.i);
    rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fillStyle = alpha(c.bgDeep, inPack ? 0.25 : 0.4); ctx.fill();
    ctx.strokeStyle = foc ? c.accent : inPack ? alpha(c.good, 0.8) : alpha(c.stroke, 0.9); ctx.lineWidth = foc ? 3 : inPack ? 2.2 : 1.4; ctx.stroke();
    const hillH = Math.min(b.h * 0.34, 60);
    if (j && j.a && j.b) drawHill(ctx, c, b.x + 6, b.y + 6, b.w - 12, hillH, o.hills ? o.hills[b.i] : {});
    else { ctx.fillStyle = c.labelMuted; ctx.font = font(c, 700, 11, true); ctx.textAlign = 'center'; ctx.fillText(j ? (j.a ? 'one more metal' : 'add two metals') : 'empty jar', b.x + b.w / 2, b.y + 6 + hillH / 2); }
    const jw = Math.min(b.w * 0.6, b.h * 0.38), jh = Math.min(b.h * 0.4, jw * 1.15);
    drawJar(ctx, c, b.x + b.w / 2, b.y + 12 + hillH + jh + jh * 0.12, jw, jh, j, { t, flow: o.flow ? o.flow[b.i] : 0 });
    // zinc left bar
    const zy = b.y + b.h - 14;
    if (j && j.Q0 > 0) {
      const f = Math.max(0, Math.min(1, j.Q / j.Q0));
      rr(ctx, b.x + 8, zy, b.w - 16, 6, 3); ctx.fillStyle = alpha(c.bgDeep, 0.6); ctx.fill();
      rr(ctx, b.x + 8, zy, Math.max(6, (b.w - 16) * f), 6, 3); ctx.fillStyle = metalCol(c, 'zinc'); ctx.fill();
    }
    const lab = o.labels && o.labels[b.i];
    if (lab) {
      ctx.font = font(c, 800, L.mode === 'land' ? 11 : 11, true);
      const ls = wrapText(ctx, lab, b.w - 12);
      const lh = 13, bh = ls.length * lh + 8, by = b.y + b.h - bh - 20;
      rr(ctx, b.x + 4, by, b.w - 8, bh, 7); ctx.fillStyle = alpha(c.bad, 0.92); ctx.fill();
      ctx.fillStyle = c.bgDeep; ctx.textAlign = 'center';
      ls.forEach((l, i) => ctx.fillText(l, b.x + b.w / 2, by + 4 + lh / 2 + i * lh));
    }
  }
  // the readout: the pack on the LED, live
  const R = lay.read, rd = o.readout || {};
  rr(ctx, R.x, R.y, R.w, R.h, 10); ctx.fillStyle = alpha(c.bgDeep, 0.5); ctx.fill();
  ctx.strokeStyle = rd.lit ? c.good : alpha(c.stroke, 0.9); ctx.lineWidth = 2; ctx.stroke();
  const port = L.mode === 'port';
  const r1 = rd.line1 || '', r2 = rd.line2 || '';
  drawLED(ctx, c, R.x + 18, R.y + R.h / 2 - 2, 8, rd.k || 0, t);
  ctx.textAlign = 'left'; ctx.fillStyle = c.label; ctx.font = font(c, 800, port ? 14 : 14, true);
  if (port) { ctx.fillText(r1, R.x + 36, R.y + R.h * 0.32); ctx.fillStyle = rd.bad ? c.bad : c.labelMuted; ctx.font = font(c, 800, 12, true); ctx.fillText(r2, R.x + 36, R.y + R.h * 0.72); }
  else { ctx.fillText(r1, R.x + 36, R.y + R.h / 2 + 1); const w1 = ctx.measureText(r1).width; ctx.fillStyle = rd.bad ? c.bad : c.labelMuted; ctx.font = font(c, 800, 13, true); ctx.fillText(r2, R.x + 52 + w1, R.y + R.h / 2 + 1); }
  ctx.restore();
}

// -- Cards ----------------------------------------------------------------------------------

function cardFrame(ctx, c, x, y, w, h, rim) {
  rr(ctx, x, y + 6, w, h, 18); ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, x, y, w, h, 18); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = rim || c.accent; ctx.lineWidth = 3; ctx.stroke();
}

/** The Lens honesty card. rows: [text]. Returns its box. */
export function drawHonesty(ctx, c, L, age, rows, o = {}) {
  ctx.fillStyle = alpha(c.bgDeep, Math.min(0.72, age * 2));
  ctx.fillRect(0, 0, L.W, L.H);
  const port = L.mode === 'port', short = L.mode === 'short';
  const cw = Math.min(L.W - 28, port ? 420 : 620);
  const size = short ? 14 : port ? 15 : 17;
  ctx.font = font(c, 700, size);
  const lines = rows.map((r) => wrapText(ctx, r, cw - 90));
  const lh = size + 5, gap = short ? 6 : 12;
  const ch = (short ? 60 : 84) + lines.reduce((a, l) => a + l.length * lh + gap, 0) + (short ? 34 : 44);
  const cx = (L.W - cw) / 2, cy = Math.max(8, (L.H - ch) / 2);
  const s = popScale(age - 0.05, 0.4);
  if (s <= 0) return null;
  ctx.save();
  ctx.translate(L.W / 2, cy + ch / 2); ctx.scale(s, s); ctx.translate(-L.W / 2, -(cy + ch / 2));
  cardFrame(ctx, c, cx, cy, cw, ch, c.accent);
  const iy = cy + (short ? 26 : 34);
  ctx.beginPath(); ctx.arc(cx + 38, iy, 17, 0, TAU); ctx.fillStyle = c.accent; ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 35, iy - 3, 7.5, 0, TAU); ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 40, iy + 3); ctx.lineTo(cx + 46, iy + 9); ctx.stroke();
  chip(ctx, c, 'THE LENS', cx + 64, iy, { bg: c.accent, size: 15, align: 'left' });
  let yy = cy + (short ? 54 : 76);
  lines.forEach((ls, i) => {
    const ra = clamp01((age - 0.4 - i * 0.16) / 0.3);
    ctx.save(); ctx.globalAlpha *= ra;
    ctx.beginPath(); ctx.arc(cx + 36, yy + lh / 2 - 2, 6, 0, TAU); ctx.fillStyle = [c.s1, c.warning, c.flame, c.good, c.accent][i % 5]; ctx.fill();
    ctx.fillStyle = c.label; ctx.font = font(c, 700, size); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ls.forEach((l, j) => ctx.fillText(l, cx + 56, yy + lh / 2 - 2 + j * lh));
    ctx.restore();
    yy += ls.length * lh + gap;
  });
  chip(ctx, c, o.go || 'Tap to play', L.W / 2, cy + ch - (short ? 18 : 24), { bg: c.good, size: 15, alpha: clamp01((age - 1.1) / 0.4) });
  ctx.restore();
  return { x: cx, y: cy, w: cw, h: ch };
}

/** A small picture of jars for the predict and goal cards: kind 'big' | 'three' | 'both' | 'two-metals' | 'hill' | 'hills' | 'room'. */
export function drawIdea(ctx, c, kind, x, y, s, t = 0) {
  const J = (a, b, el, sa = 1) => ({ a, b, el, sa, sb: sa, Q: 1, Q0: 1 });
  ctx.save();
  if (kind === 'big') drawJar(ctx, c, x, y + s * 0.42, s * 0.5, s * 0.62, J('zinc', 'copper', 'lemon', 2), { t });
  else if (kind === 'three' || kind === 'hills') {
    for (let i = 0; i < 3; i++) drawJar(ctx, c, x + (i - 1) * s * 0.34, y + s * 0.38, s * 0.26, s * 0.4, J('zinc', 'copper', 'lemon'), { t });
    ctx.strokeStyle = c.s1; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - s * 0.3, y - s * 0.12); ctx.lineTo(x + s * 0.3, y - s * 0.12); ctx.stroke();
    if (kind === 'hills') {
      ctx.beginPath(); ctx.moveTo(x - s * 0.5, y - s * 0.2); for (let i = 0; i < 3; i++) { ctx.lineTo(x - s * 0.5 + (i + 1) * s * 0.33, y - s * 0.2 - (i + 1) * s * 0.12); }
      ctx.strokeStyle = c.good; ctx.lineWidth = 3; ctx.stroke();
    }
  } else if (kind === 'both') {
    drawJar(ctx, c, x - s * 0.28, y + s * 0.4, s * 0.34, s * 0.5, J('zinc', 'copper', 'lemon', 2), { t });
    for (let i = 0; i < 3; i++) drawJar(ctx, c, x + s * 0.1 + i * s * 0.17, y + s * 0.4, s * 0.14, s * 0.3, J('zinc', 'copper', 'lemon'), { t });
    ctx.fillStyle = c.label; ctx.font = font(c, 900, s * 0.2, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x, y - s * 0.3);
  } else if (kind === 'two-metals') {
    drawPlate(ctx, c, 'zinc', x - s * 0.18, y - s * 0.35, s * 0.14, s * 0.7);
    drawPlate(ctx, c, 'copper', x + s * 0.18, y - s * 0.35, s * 0.14, s * 0.7);
    ctx.fillStyle = c.label; ctx.font = font(c, 800, Math.max(10, s * 0.13), true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Zn', x - s * 0.18, y + s * 0.46); ctx.fillText('Cu', x + s * 0.18, y + s * 0.46);
  } else if (kind === 'hill') {
    drawHill(ctx, c, x - s * 0.42, y - s * 0.36, s * 0.84, s * 0.72, { a: 'zinc', b: 'copper', ha: 0.95, hb: 0, volts: 0.95 });
  } else if (kind === 'radio' || kind === 'radio-plays' || kind === 'radio-crackle' || kind === 'radio-silent' || kind === 'heard') {
    const st = kind === 'radio-crackle' ? 'crackle' : kind === 'radio-silent' ? 'silent' : 'plays';
    drawRadio(ctx, c, x - s * 0.08, y + s * 0.25, s * 0.95, { state: st, t });
    if (kind === 'radio') { ctx.font = font(c, 900, Math.max(10, s * 0.16), true); ctx.fillStyle = c.s1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('V + mA', x, y - s * 0.32); }
    if (kind === 'heard') drawGlyph(ctx, c, 'star', x + s * 0.3, y - s * 0.28, s * 0.1, c.good);
  } else if (kind === 'daniell' || kind === 'dan3' || kind === 'lemons3') {
    const el = kind === 'lemons3' ? 'lemon' : 'daniell';
    for (let i = 0; i < 3; i++) drawJar(ctx, c, x + (i - 1) * s * 0.32, y + s * 0.38, s * 0.26, s * 0.42, { ...J('zinc', 'copper', el), sa: kind === 'daniell' ? 2 : 1, wall: true }, { t });
    ctx.strokeStyle = kind === 'daniell' ? c.s5 : c.s1; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - s * 0.3, y - s * 0.14); ctx.lineTo(x + s * 0.3, y - s * 0.14); ctx.stroke();
  } else if (kind === 'wire' || kind === 'longway') {
    ctx.strokeStyle = c.s1; ctx.lineWidth = Math.max(2, s * 0.035); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - s * 0.38, y + s * 0.2); ctx.bezierCurveTo(x - s * 0.2, y + s * 0.5, x + s * 0.1, y - s * 0.4, x + s * 0.36, y + s * 0.05); ctx.stroke();
    if (kind === 'wire') { ctx.beginPath(); ctx.arc(x - s * 0.38, y + s * 0.2, s * 0.12, 0, TAU); ctx.fillStyle = mix(c.wood, c.s1, 0.4); ctx.fill(); drawRadio(ctx, c, x + s * 0.36, y + s * 0.28, s * 0.5, { state: 'plays', t }); }
    else { drawJar(ctx, c, x, y + s * 0.42, s * 0.36, s * 0.42, { ...J('zinc', 'copper', 'daniell'), wall: true }, { t }); ctx.fillStyle = c.warning; for (let i = 0; i < 4; i++) { const q = ((t * 0.4 + i / 4) % 1); ctx.beginPath(); ctx.arc(x - s * 0.38 + q * s * 0.74, y + s * 0.2 - Math.sin(q * Math.PI) * s * 0.35, s * 0.03, 0, TAU); ctx.fill(); } }
  } else if (kind === 'wall') {
    drawJar(ctx, c, x, y + s * 0.4, s * 0.5, s * 0.66, { ...J('zinc', 'copper', 'daniell'), wall: true }, { t });
  } else if (kind === 'shortx' || kind === 'bare') {
    for (let i = 0; i < (kind === 'bare' ? 3 : 1); i++) drawJar(ctx, c, x + (kind === 'bare' ? (i - 1) * s * 0.32 : 0), y + s * 0.38, kind === 'bare' ? s * 0.26 : s * 0.44, s * 0.48, { ...J('zinc', 'copper', 'daniell'), wall: kind === 'bare' }, { t });
    ctx.strokeStyle = c.flame; ctx.lineWidth = Math.max(2.5, s * 0.04); ctx.beginPath(); ctx.moveTo(x - s * 0.42, y - s * 0.12); ctx.lineTo(x + s * 0.42, y - s * 0.12); ctx.stroke();
    ctx.strokeStyle = alpha(c.flame, 0.6); ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { const sx = x + (i - 1) * s * 0.22; ctx.beginPath(); ctx.moveTo(sx, y - s * 0.2); ctx.quadraticCurveTo(sx + s * 0.05 * Math.sin(t * 6 + i), y - s * 0.32, sx, y - s * 0.44); ctx.stroke(); }
  } else if (kind === 'flat') {
    // a tall Hill fading to a flat one: the Levelling
    ctx.globalAlpha = 0.35; drawHill(ctx, c, x - s * 0.44, y - s * 0.38, s * 0.84, s * 0.72, { a: 'zinc', b: 'copper', ha: 1.1, hb: 0, volts: 1.1 });
    ctx.globalAlpha = 1; drawHill(ctx, c, x - s * 0.4, y - s * 0.34, s * 0.84, s * 0.72, { a: 'zinc', b: 'copper', ha: 0.25, hb: 0, volts: 0.25 });
  } else if (kind === 'warm') {
    drawJar(ctx, c, x, y + s * 0.26, s * 0.42, s * 0.5, { ...J('zinc', 'copper', 'lemon'), warm: true }, { t });
    for (let i = 0; i < 3; i++) { const fx = x + (i - 1) * s * 0.12; ctx.beginPath(); ctx.moveTo(fx - s * 0.05, y + s * 0.42); ctx.quadraticCurveTo(fx, y + s * 0.26 - s * 0.03 * Math.sin(t * 7 + i), fx + s * 0.05, y + s * 0.42); ctx.fillStyle = i === 1 ? c.warning : c.flame; ctx.fill(); }
    drawLED(ctx, c, x + s * 0.36, y - s * 0.3, s * 0.08, 1, t);
  } else if (kind === 'radio-off') {
    drawRadio(ctx, c, x - s * 0.08, y + s * 0.25, s * 0.95, { state: 'silent', t });
    ctx.font = font(c, 900, Math.max(10, s * 0.15), true); ctx.fillStyle = c.good; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('OFF', x, y - s * 0.34);
  } else if (kind === 'clock4') {
    ctx.beginPath(); ctx.arc(x, y, s * 0.34, 0, TAU); ctx.fillStyle = mix(c.bgSurface, c.label, 0.1); ctx.fill(); ctx.strokeStyle = c.stroke; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.fillStyle = c.labelMuted; ctx.fillRect(x + Math.cos(a) * s * 0.28 - 1, y + Math.sin(a) * s * 0.28 - 1, 2, 2); }
    ctx.strokeStyle = c.label; ctx.lineCap = 'round'; ctx.lineWidth = 3;
    const ha = -Math.PI / 2 + (4 / 12) * TAU; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ha) * s * 0.17, y + Math.sin(ha) * s * 0.17); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s * 0.26); ctx.stroke();
    drawLED(ctx, c, x + s * 0.36, y - s * 0.3, s * 0.08, 1, t);
  } else if (kind === 'cat-longer' || kind === 'cat-same' || kind === 'cat-shorter') {
    drawJar(ctx, c, x, y + s * 0.12, s * 0.36, s * 0.42, J('zinc', 'copper', 'daniell'), { t });
    ctx.fillStyle = c.label; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x + (hash(i) - 0.5) * s * 0.3, y - s * 0.38 + hash(i + 9) * s * 0.12 + ((t * 0.5 + hash(i + 3)) % 1) * s * 0.06, Math.max(1, s * 0.012), 0, TAU); ctx.fill(); }
    const k = kind === 'cat-longer' ? 1.4 : kind === 'cat-shorter' ? 0.6 : 1;
    const bx = x - s * 0.42, bw = s * 0.5;
    ctx.fillStyle = alpha(c.labelMuted, 0.7); rr(ctx, bx, y + s * 0.24, bw, s * 0.06, 3); ctx.fill();
    ctx.fillStyle = c.warning; rr(ctx, bx, y + s * 0.34, bw * k, s * 0.06, 3); ctx.fill();
  } else if (kind === 'bike') {
    drawBike(ctx, c, x, y + s * 0.42, s * 0.8, { ang: t * 3, glow: 0.8 });
  } else if (kind === 'uphill') {
    drawHill(ctx, c, x - s * 0.42, y - s * 0.36, s * 0.84, s * 0.72, { a: 'zinc', b: 'copper', ha: 0.95, hb: 0, volts: 0.95 });
    ctx.strokeStyle = c.warning; ctx.lineWidth = Math.max(2.5, s * 0.04); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + s * 0.28, y + s * 0.22); ctx.lineTo(x - s * 0.2, y - s * 0.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * 0.2, y - s * 0.2); ctx.lineTo(x - s * 0.06, y - s * 0.2); ctx.moveTo(x - s * 0.2, y - s * 0.2); ctx.lineTo(x - s * 0.2, y - s * 0.06); ctx.stroke();
  } else if (kind === 'back-10' || kind === 'back-6' || kind === 'back-0') {
    const n = kind === 'back-10' ? 10 : kind === 'back-6' ? 6 : 0;
    drawLaddoos(ctx, c, x - s * 0.22, y + s * 0.3, s * 0.9, 10);
    drawJar(ctx, c, x + s * 0.28, y + s * 0.38, s * 0.3, s * 0.4, { ...J('zinc', 'copper', 'daniell'), wall: true }, { t, zinc: n / 10 });
    ctx.font = font(c, 900, Math.max(12, s * 0.2), true); ctx.fillStyle = n ? c.good : c.bad; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), x + s * 0.28, y - s * 0.22);
  } else if (kind === 'room') {
    const g = ctx.createRadialGradient(x, y, 2, x, y, s * 0.55);
    g.addColorStop(0, alpha(c.warning, 0.55)); g.addColorStop(1, alpha(c.warning, 0));
    ctx.fillStyle = g; ctx.fillRect(x - s * 0.55, y - s * 0.55, s * 1.1, s * 1.1);
    drawLED(ctx, c, x, y - s * 0.05, s * 0.12, 1, t);
    ctx.fillStyle = mix(c.s1, c.bgSurface, 0.4); rr(ctx, x - s * 0.4, y + s * 0.28, s * 0.8, s * 0.12, 4); ctx.fill();
  }
  ctx.restore();
}

export const PREDICT_WAYS = [
  { k: 'big', label: 'One big jar', key: '1' },
  { k: 'three', label: 'Three small in a row', key: '2' },
  { k: 'both', label: 'Both light it', key: '3' },
];

/** The predict card: a question and three picks. Returns { opts: [box] }. */
export function drawPredict(ctx, c, L, age, sel, paintAjji, o = {}) {
  ctx.fillStyle = alpha(c.bgDeep, Math.min(0.72, 0.5 + age * 2));
  ctx.fillRect(0, 0, L.W, L.H);
  const port = L.mode === 'port', short = L.mode === 'short';
  const cw = Math.min(L.W - 24, port ? 420 : 640);
  const qs = port ? 17 : short ? 16 : 20;
  const optH = port ? 78 : short ? 108 : 140;
  const head = short ? 66 : 92;
  const ways = o.ways || PREDICT_WAYS;
  const ch = head + (port ? optH * ways.length + 10 : optH) + (short ? 44 : 64);
  const cx = (L.W - cw) / 2, cy = Math.max(8, (L.H - ch) / 2);
  const s = popScale(age, 0.35);
  const out = { opts: [] };
  ctx.save();
  ctx.translate(L.W / 2, cy + ch / 2); ctx.scale(s, s); ctx.translate(-L.W / 2, -(cy + ch / 2));
  cardFrame(ctx, c, cx, cy, cw, ch, c.s4);
  const pr = short ? 24 : 32;
  paintAjji(ctx, cx + 18 + pr, cy + 14 + pr, pr);
  ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const tx = cx + 36 + pr * 2, tw = cw - (tx - cx) - 16;
  ctx.font = font(c, 800, qs, true);
  const lines = wrapText(ctx, o.question || '', tw);
  lines.forEach((l, i) => ctx.fillText(l, tx, cy + 14 + pr - ((lines.length - 1) * (qs + 3)) / 2 + i * (qs + 3)));
  const oy = cy + head;
  ways.forEach((w, i) => {
    let bx, by, bw, bh;
    if (port) { bx = cx + 16; bw = cw - 32; bh = optH - 10; by = oy + i * optH; }
    else { const gap = 12; bw = (cw - 32 - gap * (ways.length - 1)) / ways.length; bx = cx + 16 + i * (bw + gap); by = oy; bh = optH - 6; }
    const on = sel === i;
    rr(ctx, bx, by + 4, bw, bh, 14); ctx.fillStyle = darken(c.raised, 0.35); ctx.fill();
    rr(ctx, bx, by + (on ? 2 : 0), bw, bh, 14); ctx.fillStyle = on ? mix(c.raised, c.s4, 0.35) : c.raised; ctx.fill();
    ctx.strokeStyle = on ? c.s4 : c.stroke; ctx.lineWidth = on ? 3.5 : 2; ctx.stroke();
    const is = port ? bh * 0.8 : Math.min(bh * 0.6, bw * 0.5);
    ctx.fillStyle = c.label; ctx.font = font(c, 800, port ? 16 : short ? 14 : 16, true);
    if (port) { drawIdea(ctx, c, w.k, bx + 16 + is / 2, by + bh / 2, is, o.t); ctx.textAlign = 'left'; ctx.fillStyle = c.label; ctx.fillText(w.label, bx + 28 + is, by + bh / 2 + 1); }
    else { drawIdea(ctx, c, w.k, bx + bw / 2, by + 8 + is / 2, is, o.t); ctx.textAlign = 'center'; ctx.fillStyle = c.label; ctx.fillText(w.label, bx + bw / 2, by + bh - (short ? 14 : 18)); }
    if (o.keys) { ctx.font = font(c, 800, 12, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'right'; ctx.fillText(w.key, bx + bw - 10, by + 14); }
    out.opts.push({ x: bx, y: by, w: bw, h: bh });
  });
  ctx.font = font(c, 700, 14, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center';
  ctx.fillText(o.foot || 'Pick one. Then build it at the bench.', L.W / 2, cy + ch - (short ? 18 : 26));
  ctx.restore();
  return out;
}

/**
 * The How-to-play card: shared with The Slow Fire (../shared/ControlsCard.js); this game's glass
 * pads are drawn by drawPadButton. o: as there ({ title, sections, foot, go, css, t, ajji }).
 */
export function drawControlsCard(ctx, c, L, age, o = {}) {
  return drawControlsCardShared(ctx, c, L, age, { pad: drawPadButton, ...o });
}

/** The goal card: the hour's chain in 3-4 pictures with arrows. steps: [{ k, text }]. */
export function drawGoalCard(ctx, c, L, age, steps, o = {}) {
  ctx.fillStyle = alpha(c.bgDeep, Math.min(0.72, 0.5 + age * 2));
  ctx.fillRect(0, 0, L.W, L.H);
  const port = L.mode === 'port', short = L.mode === 'short';
  const cw = Math.min(L.W - 24, port ? 420 : 760);
  const n = steps.length;
  const cell = port ? 86 : short ? 112 : 150;
  const ch = (short ? 52 : 70) + (port ? cell * n : cell + 30) + (short ? 40 : 56);
  const cx = (L.W - cw) / 2, cy = Math.max(8, (L.H - ch) / 2);
  const s = popScale(age, 0.35);
  ctx.save();
  ctx.translate(L.W / 2, cy + ch / 2); ctx.scale(s, s); ctx.translate(-L.W / 2, -(cy + ch / 2));
  cardFrame(ctx, c, cx, cy, cw, ch, c.good);
  ctx.fillStyle = c.label; ctx.font = font(c, 800, short ? 17 : 21, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(o.title || 'Your job this hour', L.W / 2, cy + (short ? 26 : 34));
  const oy = cy + (short ? 50 : 66);
  steps.forEach((st, i) => {
    const ra = clamp01((age - 0.3 - i * 0.22) / 0.3);
    ctx.save(); ctx.globalAlpha *= ra;
    let x, y, w;
    if (port) { w = cw - 32; x = cx + 16; y = oy + i * cell; rr(ctx, x, y, w, cell - 12, 12); ctx.fillStyle = c.raised; ctx.fill(); drawIdea(ctx, c, st.k, x + 44, y + (cell - 12) / 2, cell - 26, o.t); ctx.fillStyle = c.label; ctx.font = font(c, 800, 15, true); ctx.textAlign = 'left'; const ls = wrapText(ctx, st.text, w - 100); ls.forEach((l, j) => ctx.fillText(l, x + 90, y + (cell - 12) / 2 + (j - (ls.length - 1) / 2) * 18)); }
    else {
      const gap = 22; w = (cw - 32 - gap * (n - 1)) / n; x = cx + 16 + i * (w + gap); y = oy;
      rr(ctx, x, y, w, cell, 12); ctx.fillStyle = c.raised; ctx.fill();
      drawIdea(ctx, c, st.k, x + w / 2, y + cell * 0.4, cell * 0.55, o.t);
      ctx.fillStyle = c.label; ctx.font = font(c, 800, short ? 12 : 14, true); ctx.textAlign = 'center';
      const ls = wrapText(ctx, st.text, w - 12); ls.forEach((l, j) => ctx.fillText(l, x + w / 2, y + cell * 0.8 + j * 16 - ((ls.length - 1) * 8)));
      if (i < n - 1) drawGlyph(ctx, c, 'right', x + w + gap / 2, y + cell * 0.4, 9, c.good);
    }
    ctx.restore();
  });
  chip(ctx, c, o.go || 'Tap to start', L.W / 2, cy + ch - (short ? 18 : 26), { bg: c.good, size: 15, alpha: clamp01((age - 1.0) / 0.4) });
  ctx.restore();
  return { x: cx, y: cy, w: cw, h: ch };
}

/**
 * The end card: stars, the big compare line, the Try-again line, the ledger strip (to the job /
 * to heat / zinc used), and chips. r: { stars, title, compare, again, ledger: { job, heat, zinc }, guess, right, next }
 * Returns { again, next } boxes.
 */
export function drawEndCard(ctx, c, L, age, r, o = {}) {
  ctx.fillStyle = alpha(c.bgDeep, Math.min(0.66, age * 1.6));
  ctx.fillRect(0, 0, L.W, L.H);
  const port = L.mode === 'port', short = L.mode === 'short';
  const strip = !port;   // ledger strip at the right edge (land, short); a row in portrait
  const cw = Math.min(L.W - 24, port ? 420 : 720);
  const ch = short ? Math.min(L.H - 16, 340) : port ? 480 : 390;
  const cx = (L.W - cw) / 2, cy = Math.max(8, (L.H - ch) / 2);
  const s = popScale(age, 0.4);
  const out = {};
  ctx.save();
  ctx.translate(L.W / 2, cy + ch / 2); ctx.scale(s, s); ctx.translate(-L.W / 2, -(cy + ch / 2));
  cardFrame(ctx, c, cx, cy, cw, ch, c.warning);
  const mainW = strip ? cw - 170 : cw;
  const mx = cx + mainW / 2;
  ctx.fillStyle = c.label; ctx.font = font(c, 800, short ? 18 : 22, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(r.title || '', mx, cy + (short ? 24 : 32));
  // stars
  const sr = short ? 16 : 22, sy = cy + (short ? 56 : 76);
  for (let i = 0; i < 3; i++) {
    const on = i < r.stars;
    const pa = clamp01((age - 0.5 - i * 0.25) / 0.25);
    const sc = on ? popScale(age - 0.5 - i * 0.25, 0.3) : 1;
    ctx.save(); ctx.translate(mx + (i - 1) * sr * 2.6, sy); ctx.scale(sc || 0.01, sc || 0.01);
    drawGlyph(ctx, c, 'star', 0, 2, sr, darken(on ? c.warning : c.raised, 0.35));
    drawGlyph(ctx, c, 'star', 0, 0, sr, on ? alpha(c.warning, Math.max(0.2, pa)) : c.raised);
    ctx.restore();
  }
  // the compare line (big) and the guess
  ctx.font = font(c, 800, short ? 15 : port ? 16 : 18, true); ctx.fillStyle = c.label;
  let yy = sy + sr + (short ? 18 : 26);
  const cl = wrapText(ctx, r.compare || '', mainW - 40);
  cl.forEach((l) => { ctx.fillText(l, mx, yy); yy += short ? 19 : 23; });
  if (r.guessLine) { ctx.font = font(c, 700, 13, true); ctx.fillStyle = r.right ? c.good : c.labelMuted; ctx.fillText(r.guessLine, mx, yy + 2); yy += 20; }
  // the two ways side by side, as pictures
  if (r.pics) {
    const ps = short ? 54 : port ? 74 : 86, gap = short ? 150 : port ? 120 : 170;
    r.pics.forEach((pc, i) => {
      const px = mx + (i - 0.5) * gap, py = yy + ps * 0.55;
      if (pc.lit) { const g = ctx.createRadialGradient(px + ps * 0.3, py - ps * 0.2, 2, px + ps * 0.3, py - ps * 0.2, ps * 0.6); g.addColorStop(0, alpha(c.warning, 0.45)); g.addColorStop(1, alpha(c.warning, 0)); ctx.fillStyle = g; ctx.fillRect(px - ps, py - ps, ps * 2, ps * 2); }
      drawIdea(ctx, c, pc.k, px, py, ps, o.t || 0);
      drawLED(ctx, c, px + ps * 0.42, py - ps * 0.3, ps * 0.07, pc.lit ? 1 : 0, o.t || 0);
      ctx.font = font(c, 800, 12, true); ctx.fillStyle = pc.lit ? c.good : c.labelMuted; ctx.textAlign = 'center';
      ctx.fillText(pc.text, px, py + ps * 0.62);
    });
    yy += ps * 1.25 + (short ? 14 : 22);
  }
  // Try again line
  ctx.font = font(c, 800, short ? 13 : 15, true); ctx.fillStyle = c.accent;
  wrapText(ctx, r.again || '', mainW - 40).forEach((l) => { ctx.fillText(l, mx, yy + 6); yy += 19; });
  // the ledger strip
  const led = r.ledger || {};
  const rows = r.rows ? r.rows.map(([n, v, k]) => [n, v, c[k] || c.good]) : [['To the job', led.job, c.good], ['To heat', led.heat, c.flame], ['Zinc used', led.zinc, metalCol(c, 'zinc')]];
  const units = (v) => unitsOf(v, r.unit);
  const maxV = Math.max(0.001, ...rows.map((q) => q[1] || 0));
  if (strip) {
    const lx = cx + cw - 160, ly = cy + 16, lw = 146, lh = ch - 32;
    rr(ctx, lx, ly, lw, lh, 12); ctx.fillStyle = alpha(c.bgDeep, 0.4); ctx.fill();
    ctx.font = font(c, 800, 12, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.fillText('LEDGER', lx + 12, ly + 16);
    rows.forEach(([name, val, col], i) => {
      const y = ly + 40 + i * ((lh - 50) / 3);
      ctx.font = font(c, 800, 13, true); ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.fillText(name, lx + 12, y);
      rr(ctx, lx + 12, y + 10, lw - 24, 10, 5); ctx.fillStyle = alpha(c.bgDeep, 0.6); ctx.fill();
      rr(ctx, lx + 12, y + 10, Math.max(8, (lw - 24) * ((val || 0) / maxV)), 10, 5); ctx.fillStyle = col; ctx.fill();
      ctx.font = font(c, 900, 13, true); ctx.textAlign = 'right'; ctx.fillText(units(val), lx + lw - 12, y);
    });
  } else {
    const ly = cy + ch - 136;
    rows.forEach(([name, val, col], i) => {
      const y = ly + i * 26;
      ctx.font = font(c, 800, 13, true); ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.fillText(name, cx + 20, y);
      rr(ctx, cx + 110, y - 5, cw - 200, 10, 5); ctx.fillStyle = alpha(c.bgDeep, 0.6); ctx.fill();
      rr(ctx, cx + 110, y - 5, Math.max(8, (cw - 200) * ((val || 0) / maxV)), 10, 5); ctx.fillStyle = col; ctx.fill();
      ctx.textAlign = 'right'; ctx.font = font(c, 900, 13, true); ctx.fillText(units(val), cx + cw - 18, y);
    });
  }
  // chips
  const ga = clamp01((age - 1.2) / 0.4);
  const cyc = cy + ch - (short ? 24 : 30);
  out.again = chip(ctx, c, o.againText || 'Again', mx - (r.next ? 80 : 0), cyc, { bg: c.accent, size: 16, alpha: ga });
  if (r.next) out.next = chip(ctx, c, r.next, mx + 80, cyc, { bg: c.good, size: 16, alpha: ga });
  ctx.restore();
  return out;
}
function unitsOf(v, u = ' u') { const x = v || 0; return x >= 10 ? Math.round(x) + u : (Math.round(x * 10) / 10).toFixed(1) + u; }

/**
 * The pause menu: Levels (5 hours + Dawn, padlocks), Resume, Controls, Restart hour. Returns boxes [{ kind, n }].
 * o: { unlocked, level, focus, keys, names }
 */
export function drawMenu(ctx, c, L, o = {}) {
  const port = L.mode === 'port';
  ctx.save();
  ctx.fillStyle = alpha(c.bgDeep, 0.72); ctx.fillRect(0, 0, L.W, L.H);
  const w = Math.min(L.W - 24, port ? 400 : 560);
  const cols = port ? 2 : 3, rowsL = Math.ceil(6 / cols);
  const story = o.story || [];
  const sCols = port ? 3 : 4, rowsS = Math.ceil(story.length / sCols);
  // touch: every button is at least 44 CSS px tall (L.css = CSS px per logical px)
  const tap = L.touch ? 44 / (L.css || 1) : 0;
  const lh = Math.max(34, tap), sh = Math.max(30, tap), bh = Math.max(36, tap);
  const lp = lh + (tap ? 8 : 16), sp = sh + (tap ? 8 : 10);
  const storyH = story.length ? 26 + rowsS * sp : 0;
  const hintH = o.keys ? 16 : 0;
  const h = 83 + rowsL * lp + storyH + 14 + bh + 16 + hintH;
  const x = (L.W - w) / 2, y = Math.max(10, (L.H - h) / 2);
  cardFrame(ctx, c, x, y, w, h, c.accent);
  ctx.fillStyle = c.label; ctx.font = font(c, 700, 26, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Paused', L.W / 2, y + 34);
  const out = [];
  let fi = 0;
  const ring = (b) => { if (o.focus === fi) { rr(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, (b.h + 8) / 2); ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.stroke(); } fi++; };
  ctx.font = font(c, 800, 13); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.fillText('HOURS', x + 20, y + 72);
  const lw = (w - 40 - (cols - 1) * 10) / cols;
  const names = o.names || {};
  for (let n = 1; n <= 6; n++) {
    const i = n - 1, col = i % cols, row = Math.floor(i / cols);
    const bx = x + 20 + col * (lw + 10), by = y + 83 + lh / 2 + row * lp;
    const locked = !(o.unlocked && o.unlocked[n]);
    const cur = o.level === n;
    const fill = locked ? c.raised : cur ? c.accent : c.s3;
    rr(ctx, bx, by - lh / 2 + 4, lw, lh, lh / 2); ctx.fillStyle = darken(fill, 0.35); ctx.fill();
    rr(ctx, bx, by - lh / 2, lw, lh, lh / 2); ctx.fillStyle = fill; ctx.fill();
    ctx.font = font(c, 800, 14, true); ctx.textAlign = 'center';
    ctx.fillStyle = locked ? alpha(c.label, 0.55) : c.bgDeep;
    ctx.fillText(names[n] || String(n), bx + lw / 2 + (locked ? 9 : 0), by + 1);
    if (locked) drawGlyph(ctx, c, 'lock', bx + 16, by, 8, alpha(c.label, 0.6));
    const b = { kind: 'level', n, locked, x: bx, y: by - lh / 2, w: lw, h: lh };
    ring(b); out.push(b);
  }
  if (story.length) {
    const sy0 = y + 83 + rowsL * lp + 8;
    ctx.font = font(c, 800, 13); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'left'; ctx.fillText('STORY', x + 20, sy0);
    const sw = (w - 40 - (sCols - 1) * 8) / sCols;
    story.forEach((q, i) => {
      const bx = x + 20 + (i % sCols) * (sw + 8), byy = sy0 + 14 + sh / 2 + Math.floor(i / sCols) * sp;
      rr(ctx, bx, byy - sh / 2 + 3, sw, sh, sh / 2); ctx.fillStyle = darken(c.s4, 0.35); ctx.fill();
      rr(ctx, bx, byy - sh / 2, sw, sh, sh / 2); ctx.fillStyle = c.s4; ctx.fill();
      ctx.font = font(c, 800, 12, true); ctx.textAlign = 'center'; ctx.fillStyle = c.bgDeep; ctx.fillText(q.label, bx + sw / 2, byy + 1);
      const b = { kind: 'story', id: q.id, x: bx, y: byy - sh / 2, w: sw, h: sh };
      ring(b); out.push(b);
    });
  }
  const by = y + h - 16 - hintH - bh / 2;
  const bw = (w - 60) / 3;
  [['resume', 'Resume', c.good], ['controls', 'Controls', c.s1], ['restart', port ? 'Restart' : 'Restart hour', c.warning]].forEach(([kind, label, col], i) => {
    const bx = x + 20 + i * (bw + 10);
    rr(ctx, bx, by - bh / 2 + 4, bw, bh, bh / 2); ctx.fillStyle = darken(col, 0.35); ctx.fill();
    rr(ctx, bx, by - bh / 2, bw, bh, bh / 2); ctx.fillStyle = col; ctx.fill();
    ctx.fillStyle = c.bgDeep; ctx.font = font(c, 800, 15, true); ctx.textAlign = 'center'; ctx.fillText(label, bx + bw / 2, by + 1);
    const b = { kind, x: bx, y: by - bh / 2, w: bw, h: bh };
    ring(b); out.push(b);
  });
  if (o.keys) { ctx.font = font(c, 700, 12, true); ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center'; ctx.fillText('Arrows + Enter, or P to resume', L.W / 2, y + h - 10); }
  ctx.restore();
  return { boxes: out, panel: { x, y, w, h } };
}

/**
 * Kabir's bench thought, drawn in the panel's title row (between the edge and Done), so it covers
 * no part, jar, link or the TIP strip. Hides the title while it shows. a: 0..1 fade.
 */
export function drawBenchThought(ctx, c, lay, text, a = 1) {
  const P = lay.panel, D = lay.done, head = lay.head0 || lay.head;
  const x = P.x + 8, room0 = Math.max(60, D.x - 8 - x), h = Math.min(head - 6, 46), y = P.y + (head - h) / 2;
  const pad = 14, room = room0 - pad * 2;
  ctx.save(); ctx.globalAlpha *= a;
  // fit: shrink the font, or use two lines when the row is tall enough
  let size = 14, lines = [text];
  for (let k = 0; k < 8; k++) {
    ctx.font = font(c, 800, size, true);
    if (ctx.measureText(text).width <= room) { lines = [text]; break; }
    if (h >= size * 2 + 8) {
      const words = text.split(' '); let l1 = '', i = 0;
      while (i < words.length && ctx.measureText((l1 ? l1 + ' ' : '') + words[i]).width <= room) { l1 += (l1 ? ' ' : '') + words[i]; i++; }
      const l2 = words.slice(i).join(' ');
      if (l1 && ctx.measureText(l2).width <= room) { lines = [l1, l2]; break; }
    }
    if (size <= 10) { lines = [text]; break; }
    size -= 1;
  }
  ctx.font = font(c, 800, size, true);
  const w = Math.min(room0, Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2);
  rr(ctx, x, y + 3, w, h, h / 2); ctx.fillStyle = alpha(darken(c.label, 0.4), 0.4); ctx.fill();
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = c.label; ctx.fill();
  ctx.fillStyle = c.bgSurface; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const lh = size + 3, y0 = y + h / 2 - (lines.length - 1) * lh / 2 + 1;
  lines.forEach((l, i) => ctx.fillText(l, x + pad, y0 + i * lh, room));
  ctx.restore();
  return { x, y, w, h };
}

/** A short toast under the HUD. */
export function drawToast(ctx, c, L, text, a, y) {
  if (a <= 0) return;
  chip(ctx, c, text, L.W / 2, y, { bg: c.raised, ink: c.label, size: 14, alpha: Math.min(1, a) });
}

export { stadium };
