/**
 * SlowFireRunKitDeep - drawing only for Levels 2 and 3 of SlowFireRun.js (The Slow Fire).
 * Same rules as SlowFireRunKit.js: no state, tokens only (StoryKit palette c), no hex.
 * Distinct parts: enzyme pads s1 (blue), chain pumps s3 (green), H+ balls s7 (cyan),
 * satchels s5 (purple), the Krebs ring s5 mixed with accent, oxygen/water water, CO2 waste.
 *
 *   drawMitoInside(ctx, c, v, cam, t, o)   inside a mitochondrion: far double membrane + cristae, mid walls, granules
 *   drawRibbon(ctx, c, v, l, o)            a ledge as a folded inner-membrane ribbon (bilayer)
 *   drawBackStep(ctx, c, v, l, o)          a tiny step of the back stair (behind the flight)
 *   drawFold(ctx, c, v, w, o)              a crista fold wall (a turn of the zigzag)
 *   drawPump(ctx, c, v, l, o)              a chain complex in the membrane, with its H+ waiting
 *   drawRing(ctx, c, v, ring, ang, o)      the Krebs ring (a wheel of 8 steps that turns)
 *   drawDam(ctx, c, v, dam, o)             the H+ reservoir behind the inner membrane
 *   drawTurbine(ctx, c, v, x, yKH, ang, o) ATP synthase in the dam wall
 *   drawHBall, drawElectron, drawCO2, drawO2   small props (screen px)
 *   drawMoreIcon(ctx, c, k, x, y, s, o)   coin piles for the Level 2 predict card
 *   drawEndCard2(ctx, c, box, r, age, t, o)  the Level 2 end card (notebook page 2)
 *   drawGauge, drawO2Row, drawJar         the turbine gauge, the O2 supply row, the CO2 jar (P-127)
 *   bypassCurve, drawBypass, drawLotusInset  the Warm lotus slide and its Lens window (P-127)
 */
import { alpha, mix, darken, lighten, font, rr } from '../shared/StoryKit.js';
import { chip } from '../shared/FlagshipKit.js';
import { drawCoin, drawStickerBadge, drawStickerRow } from './SlowFireRunKit.js';

const TAU = Math.PI * 2;
const CH = 0.6;
function hash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

// -- The backdrop ------------------------------------------------------------------------

// P-132: three depth layers inside the mitochondrion, plus a world-depth value gradient.
//   far  (cached, parallax 0.15): the double membrane (outer, the intermembrane gap, inner) at the
//        top and the bottom of the level, and the cristae fingers hanging and rising between them,
//        their insides the same gap colour as the dam (where the H+ pile up)
//   mid  (parallax 0.45): a few big folded inner-membrane walls with the bilayer edge, cut by the frame
//   near (parallax 0.8): sparse matrix granules, ribosome pairs and a DNA loop; static in the world
// The matrix is cooler and lower in saturation than the play layer (ribbons, pumps, Kabir).
const P_FAR = 0.15, P_MID = 0.45, P_NEAR = 0.8;
const CAMX = [-3, 42], CAMY = [1.8, 48.5];   // Level 2 camera range (KH): the floor view and the start view meet the two membrane bands
const FAR = { key: '', img: null };

function mitoPal(c, light) {
  const base = mix(c.meat, c.s5, 0.5);                 // matrix family: magenta toward violet
  const gap = mix(c.s7, c.s5, 0.35);                   // the intermembrane space (the dam's colour family)
  if (light) return {
    top: mix(c.bgDeep, base, 0.1), mid: mix(c.bgDeep, c.s5, 0.13), bot: mix(c.bgDeep, mix(c.s5, c.label, 0.3), 0.3),
    key: alpha(lighten(c.bgDeep, 0.6), 0.75),
    farMem: mix(c.bgDeep, base, 0.17), farHead: mix(c.bgDeep, base, 0.3), farGap: mix(c.bgDeep, gap, 0.1),
    midMem: mix(mix(c.bgDeep, c.labelMuted, 0.32), base, 0.12), midHead: mix(c.bgDeep, mix(base, c.labelMuted, 0.5), 0.62),
    midGap: mix(c.bgDeep, gap, 0.26), midRim: lighten(c.bgDeep, 0.5), midShade: mix(c.bgDeep, c.label, 0.3),
    gran: mix(c.bgDeep, c.labelMuted, 0.42), ribo: mix(c.bgDeep, c.s5, 0.42), dna: mix(c.bgDeep, c.s7, 0.5),
  };
  return {
    top: mix(c.bgDeep, base, 0.24), mid: mix(c.bgDeep, base, 0.13), bot: mix(c.bgDeep, c.s5, 0.05),
    key: alpha(mix(base, c.label, 0.45), 0.16),
    farMem: mix(c.bgDeep, base, 0.2), farHead: mix(c.bgDeep, base, 0.3), farGap: mix(c.bgDeep, gap, 0.12),
    midMem: mix(c.bgDeep, base, 0.3), midHead: mix(c.bgDeep, mix(base, c.label, 0.2), 0.46),
    midGap: mix(c.bgDeep, gap, 0.2), midRim: mix(c.bgDeep, mix(base, c.label, 0.5), 0.5), midShade: darken(c.bgDeep, 0.3),
    gran: mix(c.bgDeep, c.labelMuted, 0.32), ribo: mix(c.bgDeep, c.s5, 0.42), dna: mix(c.bgDeep, c.s7, 0.36),
  };
}

/** A finger of membrane: base at y0, rounded tip at y1, half width w, a soft lean. */
function finger(g, x, y0, y1, w, lean) {
  const m = y0 + (y1 - y0) * 0.55, tip = y1 + (y0 > y1 ? w * 0.2 : -w * 0.2);
  g.moveTo(x - w, y0);
  g.bezierCurveTo(x - w * 1.08, m, x - w + lean, y1, x + lean, tip);
  g.bezierCurveTo(x + w + lean, y1, x + w * 1.08, m, x + w, y0);
}

/** Dots along a path (lipid heads): a dashed round-cap stroke. */
function heads(g, col, r, step) {
  g.save();
  g.strokeStyle = col; g.lineWidth = r * 2; g.lineCap = 'round'; g.setLineDash([0.01, step]);
  g.stroke();
  g.restore();
}

function buildFar(c, W, H, S, light) {
  const p = mitoPal(c, light);
  const CW = Math.ceil(W + (CAMX[1] - CAMX[0]) * S * P_FAR), CHh = Math.ceil(H + (CAMY[1] - CAMY[0]) * S * P_FAR);
  const cv = document.createElement('canvas');
  cv.width = CW; cv.height = CHh;
  const g = cv.getContext('2d');
  // world-depth value: lit matrix at the top (the ring), deeper toward the oxygen floor
  const lg = g.createLinearGradient(0, 0, 0, CHh);
  lg.addColorStop(0, p.top); lg.addColorStop(0.45, p.mid); lg.addColorStop(1, p.bot);
  g.fillStyle = lg; g.fillRect(0, 0, CW, CHh);
  // the key light, top left
  const kr = Math.max(CW, CHh) * 0.55;
  const rg = g.createRadialGradient(CW * 0.12, CHh * 0.06, 0, CW * 0.12, CHh * 0.06, kr);
  rg.addColorStop(0, p.key); rg.addColorStop(1, alpha(p.key, 0));
  g.fillStyle = rg; g.fillRect(0, 0, CW, CHh);
  // the double membrane at both ends and the cristae between
  const band = Math.max(14, S * 0.22), gapW = Math.max(8, S * 0.12), outer = Math.max(8, S * 0.1);
  const bw = Math.max(7, S * 0.1), hr = Math.max(1.8, S * 0.022);
  const sp = Math.max(90, S * 2.5);
  for (const end of [0, 1]) {
    const edge = end ? CHh : 0, dir = end ? -1 : 1;
    const yIn = edge + dir * (outer + gapW + band);       // the inner membrane's matrix face
    const mem = new Path2D();
    mem.rect(0, Math.min(edge, yIn), CW, Math.abs(yIn - edge));
    const lum = new Path2D();
    lum.rect(0, Math.min(edge + dir * outer, edge + dir * (outer + gapW)), CW, gapW);
    const tips = new Path2D(), lumT = new Path2D();
    for (let i = 0, x = sp * (end ? 0.15 : 0.65); x < CW + sp; i++, x += sp * (0.85 + 0.3 * hash(i * 5 + end))) {
      const len = CHh * (0.22 + 0.36 * hash(i * 3 + end * 7));
      const w = S * (0.3 + 0.16 * hash(i + end * 11)), lean = S * 0.4 * (hash(i * 7 + end) - 0.5);
      finger(tips, x, yIn + dir * -band * 0.5, yIn + dir * len, w, lean);
      finger(lumT, x, edge + dir * (outer + gapW * 0.5), yIn + dir * (len - bw), Math.max(2, w - bw), lean * 0.9);
    }
    g.fillStyle = p.farMem; g.fill(mem); g.fill(tips);
    g.fillStyle = p.farGap; g.fill(lum); g.fill(lumT);
    // lipid heads on the matrix face of the inner membrane (fingers and band)
    g.beginPath(); g.moveTo(0, yIn); g.lineTo(CW, yIn);
    heads(g, p.farHead, hr, hr * 2.6);
    g.save(); g.strokeStyle = p.farHead; g.lineWidth = hr * 2; g.lineCap = 'round'; g.setLineDash([0.01, hr * 2.6]); g.stroke(tips); g.restore();
  }
  FAR.img = cv;
}

// mid walls: each one is fixed in the mid world, so it is painted once into its own sprite
const MID = { key: '', walls: new Map() };
const MID_SP = 5.6;
function midWall(i, S, p, light) {
  const up = (i & 1) === 0;
  const hw = S * 0.62 * (0.8 + 0.4 * hash(i * 13));
  const xM = i * MID_SP + MID_SP * 0.4 * hash(i * 2 + 1);
  const tipM = up ? 2 + 9 * hash(i * 5 + 2) : 11 + 9 * hash(i * 5 + 3);
  const baseM = up ? -3.5 : 26;                       // past what the camera can show
  const Lf = Math.abs(baseM - tipM) * S;
  const lean = S * 0.7 * (hash(i * 9) - 0.5);
  const ph = hash(i * 17) * TAU, amp = S * 0.08;
  const bw = Math.max(8, S * 0.13), hr = Math.max(2, S * 0.028);
  const pad = Math.ceil(Math.abs(lean) + amp + hr * 4 + 4);
  const cw = Math.ceil(hw * 2 + pad * 2), ch = Math.ceil(Lf + hr * 6);
  const bx = cw / 2, by = up ? ch - 1 : 1;
  const yTip = up ? by - Lf : by + Lf;
  const cv = document.createElement('canvas');
  cv.width = cw; cv.height = ch;
  const g = cv.getContext('2d');
  const edge = (w, sgn, path, first, ins = 0) => {
    const n = Math.max(8, Math.ceil(Lf / 22));
    for (let k = 0; k <= n; k++) {
      const y = by + (yTip - by) * (sgn < 0 ? k : n - k) / n;
      const d = Math.abs(y - yTip), u = Math.min(1, d / Lf);
      const ww = w * Math.sqrt(Math.min(1, Math.max(0, d - ins) / (Math.max(w, 1) * 1.1)));
      const x = bx + lean * (1 - u) * (1 - u) + Math.sin((y - by) / (S * 1.5) + ph) * amp * Math.min(1, d / (S * 0.8)) + sgn * ww;
      if (first && k === 0) path.moveTo(x, y); else path.lineTo(x, y);
    }
  };
  const outerP = new Path2D(); edge(hw, -1, outerP, true); edge(hw, 1, outerP, false);
  const innerP = new Path2D(); edge(hw - bw, -1, innerP, true, bw); edge(hw - bw, 1, innerP, false, bw);
  g.fillStyle = p.midMem; g.fill(outerP);
  g.fillStyle = p.midGap; g.fill(innerP);
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = p.midHead; g.lineWidth = hr * 2; g.setLineDash([0.01, hr * 2.5]);
  g.stroke(outerP); g.stroke(innerP);
  g.setLineDash([]);
  // the key light rims the left edge, the right edge falls into shade
  const left = new Path2D(); edge(hw + hr * 1.6, -1, left, true);
  const right = new Path2D(); edge(hw + hr * 1.6, 1, right, true);
  g.lineWidth = Math.max(2, S * 0.022);
  g.strokeStyle = alpha(p.midRim, light ? 0.9 : 0.7); g.stroke(left);
  g.strokeStyle = alpha(p.midShade, light ? 0.45 : 0.6); g.stroke(right);
  return { img: cv, xM, baseM, bx, by, hw: cw / 2 };
}

function drawMidWalls(ctx, c, v, cam, p, light, key) {
  const { W, top, bot, S } = v;
  if (MID.key !== key) { MID.key = key; MID.walls.clear(); }
  const cy = top + (bot - top) / 2;
  const i0 = Math.floor((cam.x * P_MID - W / 2 / S) / MID_SP) - 1, i1 = Math.ceil((cam.x * P_MID + W / 2 / S) / MID_SP) + 1;
  for (let i = i0; i <= i1; i++) {
    let w = MID.walls.get(i);
    if (!w) { w = midWall(i, S, p, light); MID.walls.set(i, w); }
    const x = W / 2 + (w.xM - cam.x * P_MID) * S - w.bx, y = cy + (cam.y * P_MID - w.baseM) * S - w.by;
    if (x > W || x + w.img.width < 0 || y > bot || y + w.img.height < top) continue;
    ctx.drawImage(w.img, Math.round(x), Math.round(y));
  }
}

function drawNear(ctx, c, v, cam, p) {
  const { W, top, bot, S } = v;
  const cy = top + (bot - top) / 2;
  const cell = S * 1.9;
  const gx = W / 2 - cam.x * S * P_NEAR, gy = cy + cam.y * S * P_NEAR;
  const yMin = top + Math.max(48, S * 0.45);
  const a0 = Math.floor(-gx / cell) - 1, a1 = Math.ceil((W - gx) / cell) + 1;
  const b0 = Math.floor((top - gy) / cell) - 1, b1 = Math.ceil((bot - gy) / cell) + 1;
  ctx.save();
  ctx.fillStyle = p.gran;
  ctx.beginPath();
  const ribo = [], dna = [];
  for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) {
    const h = hash(a * 31 + b * 17);
    if (h > 0.3) continue;
    const x = gx + a * cell + hash(a + b * 7) * cell, y = gy + b * cell + hash(a * 3 + b) * cell;
    if (y < yMin) continue;
    if (h < 0.025) { dna.push([x, y, h]); continue; }
    if (h < 0.09) { ribo.push([x, y]); continue; }
    const r = S * (0.035 + 0.035 * hash(a - b));
    ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fill();
  // ribosomes: a big and a small subunit
  ctx.fillStyle = p.ribo;
  ctx.beginPath();
  for (const [x, y] of ribo) {
    const r = S * 0.06;
    ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
    ctx.moveTo(x + r * 0.7, y - r * 1.1); ctx.arc(x, y - r * 1.1, r * 0.7, 0, TAU);
  }
  ctx.fill();
  // the mitochondrion's own DNA: a small twisted loop
  ctx.strokeStyle = p.dna; ctx.lineWidth = Math.max(1.6, S * 0.02);
  for (const [x, y, h] of dna) {
    const R = S * 0.34, rr2 = S * 0.22;
    ctx.beginPath();
    for (let k = 0; k <= 48; k++) { const u = k / 48 * TAU; const w = Math.sin(u * 7) * S * 0.035; const px = x + Math.cos(u) * (R + w), py = y + Math.sin(u) * (rr2 + w); if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke();
    ctx.beginPath();
    for (let k = 0; k <= 48; k++) { const u = k / 48 * TAU; const w = -Math.sin(u * 7) * S * 0.035; const px = x + Math.cos(u) * (R + w), py = y + Math.sin(u) * (rr2 + w); if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke();
    void h;
  }
  ctx.restore();
}

/** Inside a mitochondrion: far double membrane + cristae (cached), mid folded walls, near granules. */
export function drawMitoInside(ctx, c, v, cam, t, o = {}) {
  const { W, top, bot, S } = v;
  const H = bot - top;
  const light = !!o.light;
  const p = mitoPal(c, light);
  const key = [Math.round(W), Math.round(H), Math.round(S * 10), light, c.bgDeep, c.meat, c.s5, c.s7].join('|');
  if (FAR.key !== key && typeof document !== 'undefined') { buildFar(c, W, H, S, light); FAR.key = key; }
  if (FAR.img) {
    const cx = Math.max(CAMX[0], Math.min(CAMX[1], cam.x)), cyy = Math.max(CAMY[0], Math.min(CAMY[1], cam.y));
    // only the visible window of the cache
    const sx = Math.round((cx - CAMX[0]) * S * P_FAR), sy = Math.round((CAMY[1] - cyy) * S * P_FAR);
    const ww = Math.min(Math.ceil(W), FAR.img.width - sx), hh = Math.min(Math.ceil(H), FAR.img.height - sy);
    if (ww > 0 && hh > 0) ctx.drawImage(FAR.img, sx, sy, ww, hh, 0, top, ww, hh);
  } else { ctx.fillStyle = p.mid; ctx.fillRect(0, top, W, H); }
  if (FAR.img) drawMidWalls(ctx, c, v, cam, p, light, key);
  drawNear(ctx, c, v, cam, p);
  if (o.heat > 0) { ctx.fillStyle = alpha(c.flame, 0.1 * o.heat); ctx.fillRect(0, top, W, H); }
}

// -- Ledges -----------------------------------------------------------------------------

/** A ledge as a folded membrane ribbon: two rows of lipid heads with a pale core. */
export function drawRibbon(ctx, c, v, l, o = {}) {
  const S = v.S;
  const x = v.X(l.x0), w = (l.x1 - l.x0) * S;
  if (x > v.W + 20 || x + w < -20) return;
  const y = v.Y(l.top * CH);
  const th = Math.max(13, (o.thick ?? 0.3) * S);
  const light = !!o.light;
  const body = o.spent ? mix(c.meat, c.labelMuted, 0.5) : c.meat;
  const core = mix(body, c.bgSurface, light ? 0.55 : 0.62);
  const head = mix(body, c.label, light ? 0.05 : 0.15);
  const r = th * 0.5;
  ctx.save();
  if (o.shake) ctx.translate(o.shake, 0);
  rr(ctx, x, y + 4, w, th, r); ctx.fillStyle = darken(body, 0.55); ctx.fill();
  rr(ctx, x, y, w, th, r); ctx.fillStyle = core; ctx.fill();
  // heads along the top and the bottom
  const hr = Math.max(2.4, th * 0.17), step = hr * 2.25;
  ctx.fillStyle = head;
  ctx.beginPath();
  for (let xx = x + r * 0.6; xx < x + w - r * 0.4; xx += step) {
    ctx.moveTo(xx + hr, y + hr + 1); ctx.arc(xx, y + hr + 1, hr, 0, TAU);
    ctx.moveTo(xx + step * 0.5 + hr, y + th - hr - 1); ctx.arc(xx + step * 0.5, y + th - hr - 1, hr, 0, TAU);
  }
  ctx.fill();
  // tails: faint pairs between the rows
  ctx.strokeStyle = alpha(darken(body, 0.2), 0.45); ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let xx = x + r * 0.6; xx < x + w - r * 0.4; xx += step * 2) { ctx.moveTo(xx, y + hr * 2 + 1); ctx.lineTo(xx, y + th - hr * 2 - 1); }
  ctx.stroke();
  rr(ctx, x, y, w, th, r); ctx.strokeStyle = darken(body, 0.35); ctx.lineWidth = 2; ctx.stroke();
  if (o.crumble != null) {
    const k = o.crumble;
    ctx.strokeStyle = mix(darken(body, 0.6), c.labelMuted, 0.3); ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 3 + Math.round(k * 3); i++) {
      const cx = x + w * (0.15 + 0.7 * hash(l.x0 * 3 + i));
      ctx.beginPath(); ctx.moveTo(cx, y + 1); ctx.lineTo(cx + 5 - 10 * hash(i + 2), y + th * 0.5); ctx.lineTo(cx + 3 - 6 * hash(i + 5), y + th); ctx.stroke();
    }
    if (k > 0) { rr(ctx, x, y, w, th, r); ctx.fillStyle = alpha(c.bad, 0.3 * k); ctx.fill(); }
  }
  ctx.restore();
}

/** A step of the tiny back stair: thin, dim and set back (it runs behind the flight). */
export function drawBackStep(ctx, c, v, l, o = {}) {
  const S = v.S;
  const x = v.X(l.x0), w = (l.x1 - l.x0) * S;
  if (x > v.W + 20 || x + w < -20) return;
  const y = v.Y(l.top * CH);
  const th = Math.max(8, S * 0.14);
  const col = mix(c.glass, c.bgDeep, o.light ? 0.35 : 0.5);
  rr(ctx, x + 1, y + 3, w - 2, th, 4); ctx.fillStyle = alpha(darken(col, 0.5), o.on ? 0.9 : 0.6); ctx.fill();
  rr(ctx, x + 1, y, w - 2, th, 4); ctx.fillStyle = alpha(col, o.on ? 0.95 : 0.6); ctx.fill();
  // the riser back to the next step up (a stair, not a row of bricks)
  ctx.fillStyle = alpha(darken(col, 0.3), o.on ? 0.7 : 0.4);
  ctx.fillRect(x + w - 3, y - S * 0.3, 3, S * 0.3);
}

/** A crista fold: a tall membrane wall at a turn of the zigzag. w: { x, h0, h1 } in ch. */
export function drawFold(ctx, c, v, w, o = {}) {
  const S = v.S;
  const x = v.X(w.x);
  if (x < -S || x > v.W + S) return;
  const y0 = v.Y(Math.min(w.h1, o.cap ?? w.h1) * CH), y1 = v.Y(Math.max(w.h0, o.floor ?? w.h0) * CH);
  if (y1 < v.top - 10 || y0 > v.bot + 10) return;
  const bw = S * 0.34;
  const side = o.side || 1;              // which side faces the play (1: the fold bulges right)
  const xx = x + side * bw * 0.5;
  ctx.save();
  rr(ctx, xx - bw / 2 + 3, y0, bw, y1 - y0, bw / 2); ctx.fillStyle = darken(c.meat, 0.55); ctx.fill();
  rr(ctx, xx - bw / 2, y0, bw, y1 - y0, bw / 2); ctx.fillStyle = mix(c.meat, c.bgSurface, 0.55); ctx.fill();
  const hr = Math.max(2.4, bw * 0.16), step = hr * 2.3;
  ctx.fillStyle = mix(c.meat, c.label, 0.1);
  ctx.beginPath();
  for (let yy = y0 + bw * 0.4; yy < y1 - bw * 0.3; yy += step) {
    ctx.moveTo(xx - bw / 2 + hr + 1 + hr, yy); ctx.arc(xx - bw / 2 + hr + 1, yy, hr, 0, TAU);
    ctx.moveTo(xx + bw / 2 - hr - 1 + hr, yy + step / 2); ctx.arc(xx + bw / 2 - hr - 1, yy + step / 2, hr, 0, TAU);
  }
  ctx.fill();
  rr(ctx, xx - bw / 2, y0, bw, y1 - y0, bw / 2); ctx.strokeStyle = darken(c.meat, 0.35); ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

// -- The chain ----------------------------------------------------------------------------

/**
 * A chain complex sunk through the ribbon: a chunky protein (s3) with a channel; an H+ ball
 * (dashed) waits under it. o: { x (KH), clamp 0..1 (a right-sized landing), used, droop, name }.
 * On a landing the channel squeezes and the ball pops up and out (the scene flies it to the dam).
 */
export function drawPump(ctx, c, v, l, o = {}) {
  const S = v.S;
  const cx = v.X(o.x ?? (l.x0 + l.x1) / 2), y = v.Y(l.top * CH);
  const droop = o.droop || 0;
  const backed = !!o.backed && !o.used;
  const col = droop > 0.5 || backed ? mix(c.s3, c.labelMuted, backed ? 0.7 : 0.6) : c.s3;
  const k = Math.max(0, Math.min(1, o.clamp || 0));
  const sq = Math.sin(Math.min(1, k * 1.4) * Math.PI / 2);
  const r = S * 0.25;
  const cy = y + r * 0.75 + droop * S * 0.06;
  const ink = darken(col, 0.5);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1 + sq * 0.08, (1 - droop * 0.2) * (1 - sq * 0.1));
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.scale(sd, 1);
    ctx.beginPath();
    ctx.moveTo(r * 0.14, -r * 1.05);
    ctx.bezierCurveTo(r * 0.75, -r * 1.15, r * 1.15, -r * 0.7, r * 1.05, -r * 0.05);
    ctx.bezierCurveTo(r * 1.1, r * 0.75, r * 0.6, r * 1.1, r * 0.14, r * 1.0);
    ctx.closePath();
    ctx.save(); ctx.translate(0, 3); ctx.fillStyle = darken(col, 0.45); ctx.fill(); ctx.restore();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = alpha(lighten(col, 0.45), 0.6);
    ctx.beginPath(); ctx.arc(r * 0.62, -r * 0.5, r * 0.16, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // the channel (dark slot) and its H+ waiting below
  ctx.fillStyle = darken(col, 0.62);
  rr(ctx, -r * 0.12, -r * 0.95, r * 0.24, r * 1.9, r * 0.1); ctx.fill();
  ctx.restore();
  if (!o.used && droop < 0.5 && k < 0.05) {
    const br = Math.max(7, S * 0.085);
    const by = cy + r * 1.25;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(cx, by, br, 0, TAU); ctx.strokeStyle = alpha(c.s7, 0.95); ctx.lineWidth = 2; ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.s7; ctx.font = font(c, 800, Math.max(9, Math.round(br * 1.05)), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('H+', cx, by + 1);
    if (o.name !== false) {
      ctx.fillStyle = alpha(lighten(c.s3, 0.35), 0.95);
      ctx.font = font(c, 700, Math.max(10, Math.round(S * 0.11)), false);
      ctx.textBaseline = 'top'; ctx.fillText('pump', cx, by + br + 3);
    }
  }
  const x0 = v.X(l.x0) + 6, w = (l.x1 - l.x0) * S - 12;
  ctx.fillStyle = alpha(o.used ? mix(c.s3, c.labelMuted, 0.6) : c.s3, o.used ? 0.5 : 0.85);
  rr(ctx, x0, y - 3, w, 6, 3); ctx.fill();
  if (backed) {
    // backed up: a red wait bar over the pump (no O2 to take the electrons)
    const fs = Math.max(10, Math.round(S * 0.11)), bw = fs * 3.2, bh = fs * 1.35, by = cy - r * 1.45 - bh;
    rr(ctx, cx - bw / 2, by + 2, bw, bh, bh / 2); ctx.fillStyle = darken(c.flame, 0.45); ctx.fill();
    rr(ctx, cx - bw / 2, by, bw, bh, bh / 2); ctx.fillStyle = c.flame; ctx.fill();
    ctx.fillStyle = c.bgDeep; ctx.font = font(c, 900, fs, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('wait', cx, by + bh / 2 + 1);
  }
}

/** An H+ ball (screen px). */
export function drawHBall(ctx, c, x, y, r, o = {}) {
  ctx.save();
  if (o.a != null) ctx.globalAlpha *= o.a;
  ctx.beginPath(); ctx.arc(x, y + r * 0.2, r, 0, TAU); ctx.fillStyle = darken(c.s7, 0.45); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c.s7; ctx.fill();
  ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.26, 0, TAU); ctx.fillStyle = alpha(lighten(c.s7, 0.7), 0.85); ctx.fill();
  if (r >= 6) {
    ctx.fillStyle = darken(c.s7, 0.7); ctx.font = font(c, 900, Math.max(8, Math.round(r * 1.05)), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('H+', x, y + 1);
  }
  ctx.restore();
}

/** The electrons the satchels handed on: a bright spark with a glow (k 0..1 = energy left). */
export function drawElectron(ctx, c, x, y, r, t, o = {}) {
  const k = Math.max(0.15, Math.min(1, o.k ?? 1));
  const pulse = 0.85 + 0.15 * Math.sin(t * 5);
  ctx.save();
  const rg = ctx.createRadialGradient(x, y, 0, x, y, r * (2.2 + 1.6 * k));
  rg.addColorStop(0, alpha(lighten(c.accent, 0.4), 0.65 * k * pulse));
  rg.addColorStop(1, alpha(c.accent, 0));
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r * (2.2 + 1.6 * k), 0, TAU); ctx.fill();
  for (let i = 0; i < 2; i++) {
    const a = t * 3 + i * Math.PI;
    const ex = x + Math.cos(a) * r * 0.7, ey = y + Math.sin(a) * r * 0.35;
    ctx.beginPath(); ctx.arc(ex, ey, r * 0.42, 0, TAU); ctx.fillStyle = lighten(c.accent, 0.35); ctx.fill();
    ctx.strokeStyle = darken(c.accent, 0.3); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = c.bgDeep; ctx.font = font(c, 900, Math.max(8, Math.round(r * 0.55)), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('e', ex, ey + 1);
  }
  ctx.restore();
}

/** A CO2 puff: a grey bubble with its label, rising (a 0..1). */
export function drawCO2(ctx, c, x, y, r, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  const col = mix(c.waste, c.label, 0.25);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = alpha(col, 0.85); ctx.fill();
  ctx.strokeStyle = darken(col, 0.35); ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, TAU); ctx.fillStyle = alpha(lighten(col, 0.6), 0.8); ctx.fill();
  ctx.fillStyle = darken(col, 0.7); ctx.font = font(c, 900, Math.max(9, Math.round(r * 0.72)), true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('CO2', x, y + 1);
  ctx.restore();
}

/**
 * The oxygen on the floor (screen px at its foot). k: 0 waiting; 0..0.5 the electrons arrive
 * (the bubble swells); 0.5..1 it turns into a water drop. r: bubble radius.
 */
export function drawO2(ctx, c, x, y, r, t, k = 0) {
  ctx.save();
  const bob = Math.sin(t * 1.6) * r * 0.08;
  if (k < 0.55) {
    const sw = 1 + Math.min(1, k * 2) * 0.18;
    const cy = y - r * 1.1 + bob;
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.arc(x + sd * r * 0.55, cy, r * 0.72 * sw, 0, TAU);
      ctx.fillStyle = alpha(mix(c.water, c.bgSurface, 0.35), 0.85); ctx.fill();
      ctx.strokeStyle = darken(c.water, 0.3); ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x - r * 0.75, cy - r * 0.3, r * 0.16, 0, TAU); ctx.fillStyle = alpha(lighten(c.water, 0.7), 0.9); ctx.fill();
    ctx.fillStyle = c.bgDeep; ctx.font = font(c, 900, Math.max(11, Math.round(r * 0.62)), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('O2', x, cy + 1);
  }
  if (k > 0.45) {
    const u = Math.min(1, (k - 0.45) / 0.4);
    const s = (0.5 + 0.5 * u) * r * 1.05;
    const cy = y - s * 1.05;
    ctx.globalAlpha *= u;
    ctx.beginPath();
    ctx.moveTo(x, cy - s * 1.5);
    ctx.bezierCurveTo(x + s * 0.4, cy - s * 0.8, x + s, cy - s * 0.2, x + s, cy + s * 0.25);
    ctx.arc(x, cy + s * 0.25, s, 0, Math.PI, false);
    ctx.bezierCurveTo(x - s, cy - s * 0.2, x - s * 0.4, cy - s * 0.8, x, cy - s * 1.5);
    ctx.closePath();
    ctx.fillStyle = c.water; ctx.fill();
    ctx.strokeStyle = darken(c.water, 0.35); ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x - s * 0.4, cy - s * 0.05, s * 0.16, s * 0.3, -0.4, 0, TAU); ctx.fillStyle = alpha(lighten(c.water, 0.7), 0.85); ctx.fill();
    ctx.fillStyle = c.bgDeep; ctx.font = font(c, 900, Math.max(11, Math.round(s * 0.5)), true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('H2O', x, cy + s * 0.3);
  }
  ctx.restore();
}

// -- The Krebs ring -----------------------------------------------------------------------

/**
 * The citric acid cycle as a big wheel behind its ledges: a thick ring of 8 steps (beads)
 * that turns one notch per step taken, arrows round the rim, the hub names it.
 * ring: { cx, cy (KH), r (KH) }. o: { light, carbons (left on the sugar), turns }.
 */
export function drawRing(ctx, c, v, ring, ang, o = {}) {
  const S = v.S;
  const x = v.X(ring.cx), y = v.Y(ring.cy), R = ring.r * S;
  if (x + R < -20 || x - R > v.W + 20 || y + R < v.top - 20 || y - R > v.bot + 20) return;
  const col = mix(c.s5, c.accent, 0.25);
  const body = mix(col, c.bgSurface, o.light ? 0.45 : 0.55);
  const band = R * 0.24;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 5, R, 0, TAU); ctx.strokeStyle = darken(body, 0.5); ctx.lineWidth = band; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.strokeStyle = body; ctx.lineWidth = band; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, R - band * 0.3, 0, TAU); ctx.strokeStyle = alpha(lighten(body, 0.25), 0.6); ctx.lineWidth = 2; ctx.stroke();
  // spokes + hub
  ctx.strokeStyle = alpha(body, 0.8); ctx.lineWidth = Math.max(3, R * 0.05);
  for (let i = 0; i < 4; i++) {
    const a = ang + i * Math.PI / 4;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 0.3, y + Math.sin(a) * R * 0.3); ctx.lineTo(x - Math.cos(a) * R * 0.3, y - Math.sin(a) * R * 0.3);
    ctx.moveTo(x + Math.cos(a) * R * 0.3, y + Math.sin(a) * R * 0.3); ctx.lineTo(x + Math.cos(a) * (R - band / 2), y + Math.sin(a) * (R - band / 2)); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(x, y, R * 0.36, 0, TAU); ctx.fillStyle = mix(c.bgSurface, col, 0.22); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = lighten(col, 0.35); ctx.font = font(c, 800, Math.max(11, Math.round(R * 0.13)), true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Krebs', x, y - R * 0.07); ctx.fillText('cycle', x, y + R * 0.1);
  // 8 steps (beads) round the rim, turning
  for (let i = 0; i < 8; i++) {
    const a = ang + (i / 8) * TAU;
    const bx = x + Math.cos(a) * R, by = y + Math.sin(a) * R;
    ctx.beginPath(); ctx.arc(bx, by + 2, band * 0.42, 0, TAU); ctx.fillStyle = darken(col, 0.45); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, band * 0.42, 0, TAU); ctx.fillStyle = i === 0 ? lighten(col, 0.35) : col; ctx.fill();
  }
  // arrows round the rim (clockwise: the way it turns)
  ctx.strokeStyle = alpha(lighten(col, 0.5), 0.85); ctx.lineWidth = Math.max(2, R * 0.03); ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = ang + (i / 4) * TAU + TAU / 16;
    const rr2 = R + band * 0.85;
    ctx.beginPath(); ctx.arc(x, y, rr2, a - 0.22, a + 0.22); ctx.stroke();
    const ax = x + Math.cos(a + 0.22) * rr2, ay = y + Math.sin(a + 0.22) * rr2;
    const ta = a + 0.22 + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(ax - Math.cos(ta - 0.5) * 8, ay - Math.sin(ta - 0.5) * 8); ctx.lineTo(ax, ay); ctx.lineTo(ax - Math.cos(ta + 0.5) * 8, ay - Math.sin(ta + 0.5) * 8);
    ctx.stroke();
  }
  ctx.restore();
}

// -- The dam and the turbine --------------------------------------------------------------

/**
 * The H+ reservoir: a tall pale column (the space between the two membranes) whose right
 * side is the inner membrane (the dam wall). dam: { x0, x1, wall } KH; o: { yTop (ch), light }.
 */
export function drawDam(ctx, c, v, dam, o = {}) {
  const S = v.S;
  const x0 = v.X(dam.x0), x1 = v.X(dam.x1);
  if (x1 < -20 || x0 > v.W + 20) return;
  const yT = v.Y((o.yTop ?? 71) * CH), yB = v.Y(-0.4);
  const t = Math.max(v.top - 10, yT), b = Math.min(v.bot + 10, yB);
  if (b <= t) return;
  ctx.save();
  ctx.fillStyle = alpha(mix(c.s7, c.bgDeep, 0.72), o.light ? 0.5 : 0.55);
  ctx.fillRect(x0, t, x1 - x0, b - t);
  // faint level lines (a gauge)
  ctx.strokeStyle = alpha(c.s7, 0.18); ctx.lineWidth = 1;
  for (let h = 0; h < (o.yTop ?? 71); h += 5) {
    const yy = v.Y(h * CH);
    if (yy < t || yy > b) continue;
    ctx.beginPath(); ctx.moveTo(x0 + 4, yy); ctx.lineTo(x0 + 14, yy); ctx.stroke();
  }
  // the outer membrane (left) and the inner membrane = the dam wall (right), as bilayers
  for (const [xx, k] of [[x0, 0.6], [x1, 1]]) {
    const bw = S * 0.2 * k + 6;
    ctx.fillStyle = mix(c.meat, c.bgSurface, 0.5);
    ctx.fillRect(xx - bw / 2, t, bw, b - t);
    const hr = Math.max(2, bw * 0.18), step = hr * 2.3;
    ctx.fillStyle = mix(c.meat, c.label, 0.1);
    ctx.beginPath();
    const ph = ((v.Y(0) % step) + step) % step;
    for (let yy = t + ph; yy < b; yy += step) {
      ctx.moveTo(xx - bw / 2 + hr + 1 + hr, yy); ctx.arc(xx - bw / 2 + hr + 1, yy, hr, 0, TAU);
      ctx.moveTo(xx + bw / 2 - hr - 1 + hr, yy + step / 2); ctx.arc(xx + bw / 2 - hr - 1, yy + step / 2, hr, 0, TAU);
    }
    ctx.fill();
  }
  ctx.restore();
}

/** ATP synthase in the dam wall: a rotor in the membrane, a stalk and a gold head on the matrix side. */
export function drawTurbine(ctx, c, v, x, yKH, ang, o = {}) {
  const S = v.S;
  const cx = v.X(x), cy = v.Y(yKH);
  if (cx < -S * 2 || cx > v.W + S * 2 || cy < v.top - S * 2 || cy > v.bot + S * 2) return;
  const r = S * 0.34;
  const col = c.s1;
  ctx.save();
  // stalk out into the matrix + the head where ADP becomes ATP
  ctx.strokeStyle = darken(col, 0.3); ctx.lineWidth = Math.max(4, r * 0.22); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 1.5, cy); ctx.stroke();
  const hx = cx + r * 2.15;
  ctx.beginPath(); ctx.arc(hx, cy + 3, r * 0.78, 0, TAU); ctx.fillStyle = darken(col, 0.45); ctx.fill();
  ctx.beginPath(); ctx.arc(hx, cy, r * 0.78, 0, TAU); ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = darken(col, 0.5); ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const a = -ang * 0.5 + (i / 3) * TAU;
    ctx.beginPath(); ctx.arc(hx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42, r * 0.22, 0, TAU);
    ctx.fillStyle = (o.glow || 0) > 0.05 && i === 0 ? c.warning : lighten(col, 0.35); ctx.fill();
  }
  // the rotor ring in the wall, with blades
  ctx.beginPath(); ctx.arc(cx, cy + 3, r, 0, TAU); ctx.fillStyle = darken(col, 0.5); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = mix(col, c.bgSurface, 0.25); ctx.fill();
  ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = lighten(col, 0.25);
  for (let i = 0; i < 8; i++) {
    const a = ang + (i / 8) * TAU;
    ctx.save(); ctx.translate(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62); ctx.rotate(a);
    rr(ctx, -r * 0.2, -r * 0.09, r * 0.4, r * 0.18, r * 0.06); ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.22, 0, TAU); ctx.fillStyle = darken(col, 0.4); ctx.fill();
  if (o.name !== false) {
    ctx.fillStyle = alpha(lighten(col, 0.35), 0.95);
    ctx.font = font(c, 700, Math.max(10, Math.round(S * 0.11)), false);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('ATP synthase', hx, cy + r + 4);
  }
  ctx.restore();
}

// -- The teaching layer, Level 2 ----------------------------------------------------------

export const WAYS2 = [
  { k: 'few', label: 'A few more', key: '1' },
  { k: 'same', label: 'About the same', key: '2' },
  { k: 'many', label: 'Many more', key: '3' },
];

/** Coin piles: Level 1's 2 coins, then what the guess adds. */
export function drawMoreIcon(ctx, c, k, x, y, s, o = {}) {
  const n = k === 'few' ? 4 : k === 'same' ? 2 : 14;
  const r = s * 0.11;
  ctx.save();
  ctx.globalAlpha *= o.ink === c.labelMuted ? 0.55 : 1;
  const base = y + s * 0.38;
  // a pile: rows from the bottom, narrower as it rises
  let i = 0, row = 0;
  const perRow = n > 6 ? 5 : n;
  while (i < n) {
    const m = Math.max(1, Math.min(perRow - row, n - i));
    for (let j = 0; j < m; j++) {
      const px = x - ((m - 1) * r * 1.9) / 2 + j * r * 1.9;
      drawCoin(ctx, c, px, base - r - row * r * 1.45, r, { flat: true });
      i++;
    }
    row++;
  }
  ctx.restore();
}

/**
 * The Level 2 end card: stars, the whole sugar's bar (caught | heat | left), the ATP line, and
 * the notebook page 2: Level 1, Level 2 and the whole sugar, each with its mini bar and net.
 * r: { stars, caught, heat, left, start, spent, net, l1: {caught, heat, net}, l2: {caught, heat}, lesson }
 */
export function endCard2Height(mode) { return mode === 'short' ? 296 : mode === 'port' ? 380 : 352; }

export function drawEndCard2(ctx, c, box, r, age, t, o = {}) {
  const { x, y, w, h } = box;
  const short = o.mode === 'short';
  const u = Math.max(0, Math.min(1, age / 0.45));
  const s = u >= 1 ? 1 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
  const out = {};
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2); ctx.scale(s, s); ctx.translate(-(x + w / 2), -(y + h / 2));
  rr(ctx, x, y + 6, w, h, 20); ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
  rr(ctx, x, y, w, h, 20); ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = c.warning; ctx.lineWidth = 3; ctx.stroke();
  const fs = w < 400 || short ? 13 : 15;
  const sr = short ? 15 : 18;
  const hy = y + (short ? 24 : 30);
  ctx.font = font(c, 900, short ? 17 : 19, true); ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('With oxygen', x + 22, hy);
  for (let i = 0; i < 3; i++) {
    const on = i < r.stars;
    const ia = Math.max(0, Math.min(1, (age - 0.35 - i * 0.25) / 0.25));
    const sc = on ? (ia < 1 ? 0.4 + 0.6 * ia : 1) : 1;
    ctx.save(); ctx.translate(x + w - 22 - sr - (2 - i) * sr * 2.3, hy); ctx.scale(sc, sc);
    star(ctx, 0, 3, sr, darken(on ? c.warning : c.stroke, 0.4));
    star(ctx, 0, 0, sr, on && ia > 0 ? c.warning : mix(c.stroke, c.bgSurface, 0.4));
    ctx.restore();
  }
  const bx = x + 22, bw = w - 44;
  const by = hy + (short ? 22 : 28), bh = short ? 20 : 24;
  const segs = [
    { k: r.caught, col: c.warning, label: 'caught as ATP', n: r.caught },
    { k: r.heat, col: c.flame, label: 'heat', n: r.heat },
    { k: r.left, col: mix(c.accent, c.bgSurface, 0.45), label: 'left', n: r.left },
  ];
  bar(ctx, c, bx, by, bw, bh, segs, r.start + r.spent, Math.max(0, Math.min(1, (age - 0.7) / 0.8)));
  const ga = Math.max(0, Math.min(1, (age - 1.2) / 0.3));
  ctx.save();
  ctx.globalAlpha *= ga;
  ctx.font = font(c, 800, fs);
  const ly = by + bh + (short ? 14 : 18);
  const items = segs.map((sg) => ({ ...sg, txt: sg.label + ' ' + fmt(sg.n) }));
  const widths = items.map((it) => ctx.measureText(it.txt).width + 22);
  const rowW = widths.reduce((a, b) => a + b, 0) + 20;
  let ny;
  if (rowW <= bw) {
    let lx = x + (w - rowW) / 2;
    items.forEach((it, i) => { legend(ctx, c, it, lx, ly, fs); lx += widths[i] + 10; });
    ny = ly + fs + 10;
  } else {
    const w2 = widths[0] + widths[1] + 10;
    let lx = x + (w - w2) / 2;
    legend(ctx, c, items[0], lx, ly, fs); legend(ctx, c, items[1], lx + widths[0] + 10, ly, fs);
    legend(ctx, c, items[2], x + (w - widths[2]) / 2, ly + fs + 8, fs);
    ny = ly + 2 * (fs + 8) + 2;
  }
  ctx.fillStyle = c.labelMuted; ctx.textAlign = 'center'; ctx.font = font(c, 800, fs, true);
  ctx.fillText('One sugar: spent ' + r.spent + ', caught ' + r.caught + ', net ' + (r.net > 0 ? '+' : '') + r.net, x + w / 2, ny);
  ctx.restore();
  // notebook page 2
  const na = Math.max(0, Math.min(1, (age - 1.5) / 0.35));
  const ty0 = ny + (short ? 14 : 20);
  ctx.save();
  ctx.globalAlpha *= na;
  ctx.font = font(c, 900, fs, true); ctx.fillStyle = c.label; ctx.textAlign = 'left';
  ctx.fillText('Notebook, page 2', bx, ty0);
  if (r.stickers && r.stickers.length) out.stickers = drawStickerRow(ctx, c, bx + bw, ty0 - fs * 0.35, r.stickers, { r: short ? 9 : 10, size: fs - 2 });
  const rows = [
    { name: 'Glycolysis', sub: 'Level 1', caught: r.l1.caught, heat: r.l1.heat, net: r.l1.net },
    { name: 'With oxygen', sub: 'Level 2', caught: r.l2.caught, heat: r.l2.heat, net: r.l2.caught, cur: true },
    { name: 'One sugar', sub: 'both', caught: r.caught, heat: r.heat, net: r.net },
  ];
  const gap = 8, sw = (bw - gap * 2) / 3, sh = short ? 58 : o.mode === 'port' ? 74 : 70;
  const sy = ty0 + (short ? 12 : 14);
  rows.forEach((q, i) => {
    const sx = bx + i * (sw + gap);
    rr(ctx, sx, sy, sw, sh, 10); ctx.fillStyle = q.cur ? mix(c.raised, c.warning, 0.18) : c.raised; ctx.fill();
    ctx.strokeStyle = q.cur ? c.warning : c.stroke; ctx.lineWidth = q.cur ? 2.5 : 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.font = font(c, 800, fs - 1, true); ctx.fillStyle = c.label;
    ctx.fillText(q.name, sx + 10, sy + (short ? 14 : 17));
    ctx.font = font(c, 700, fs - 3, true); ctx.fillStyle = c.labelMuted;
    ctx.fillText(q.sub, sx + 10, sy + (short ? 29 : 34));
    const mx = sx + 10, mw = sw - 20, my = sy + sh - (short ? 18 : 22), mh = short ? 9 : 11;
    bar(ctx, c, mx, my, mw, mh, [{ k: q.caught, col: c.warning }, { k: q.heat, col: c.flame }], Math.max(1, q.caught + q.heat), 1);
    ctx.font = font(c, 800, fs - 1, true); ctx.fillStyle = q.net > 0 ? c.good : c.labelMuted; ctx.textAlign = 'right';
    ctx.fillText((q.net > 0 ? '+' : '') + q.net, sx + sw - 8, sy + (short ? 14 : 17));
  });
  const my = sy + sh + (short ? 16 : 22);
  ctx.textAlign = 'center'; ctx.fillStyle = c.label; ctx.font = font(c, 800, fs, true);
  wrap(ctx, r.lesson || '', bw).slice(0, 3).forEach((l, i) => ctx.fillText(l, x + w / 2, my + i * (fs + 5)));
  ctx.restore();
  const ca = Math.max(0, Math.min(1, (age - 1.8) / 0.3));
  out.again = chip(ctx, c, 'Again', x + w / 2 + (o.againDx || 0), y + h - (short ? 24 : 28), { bg: c.good, size: short ? 15 : 17, alpha: ca });
  ctx.restore();
  return out;
}

function wrap(ctx, text, maxW) {
  const out = []; let cur = '';
  for (const wd of text.split(' ')) { const tt = cur ? cur + ' ' + wd : wd; if (ctx.measureText(tt).width > maxW && cur) { out.push(cur); cur = wd; } else cur = tt; }
  if (cur) out.push(cur);
  return out;
}
function fmt(n) { return Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1); }
function legend(ctx, c, it, x, y, fs) {
  ctx.beginPath(); ctx.arc(x + 7, y, 7, 0, TAU); ctx.fillStyle = it.col; ctx.fill();
  ctx.strokeStyle = darken(it.col, 0.35); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.font = font(c, 800, fs);
  ctx.fillText(it.txt, x + 20, y + 1);
}
function bar(ctx, c, bx, by, bw, bh, segs, total, grow) {
  rr(ctx, bx, by + 3, bw, bh, bh / 2); ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, bx, by, bw, bh, bh / 2); ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5); ctx.fill();
  ctx.save();
  rr(ctx, bx, by, bw, bh, bh / 2); ctx.clip();
  const wid = segs.map((sg) => (sg.k > 0 ? Math.max(6, (sg.k / total) * bw) : 0));
  const extra = wid.reduce((a, b) => a + b, 0) - bw;
  if (extra > 0) { const big = wid.indexOf(Math.max(...wid)); wid[big] = Math.max(0, wid[big] - extra); }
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
function star(ctx, x, y, r, col) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * TAU;
    const rad = i % 2 ? r * 0.48 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.lineJoin = 'round'; ctx.fillStyle = col; ctx.fill();
}

/** Card helpers shared with the Level 3 card (SlowFireRunKitFlood.js). */
export { bar as cardBar, legend as cardLegend, star as cardStar, wrap as cardWrap, fmt as cardFmt };

// -- Level 2 challenges and side quests (P-127) ---------------------------------------------

/**
 * The turbine gauge (ATP synthase needs a big enough H+ pile): a half dial, needle = the pile,
 * a green mark at the threshold; at or over it the face glows. n: balls in the pile.
 * o: { thr, max, label (false = none), small }.
 */
export function drawGauge(ctx, c, x, y, r, n, o = {}) {
  const thr = o.thr ?? 4, max = o.max ?? 8;
  const on = n >= thr;
  const a0 = Math.PI, a1 = TAU;
  const at = (k) => a0 + (a1 - a0) * Math.max(0, Math.min(1, k / max));
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 3, r, a0, a1); ctx.closePath(); ctx.fillStyle = darken(c.s1, 0.55); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.closePath();
  ctx.fillStyle = on ? mix(c.bgSurface, c.good, 0.3) : mix(c.bgSurface, c.raised, 0.4); ctx.fill();
  ctx.strokeStyle = darken(c.s1, 0.35); ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.stroke();
  // the "turns" zone from the mark to the end
  ctx.beginPath(); ctx.arc(x, y, r * 0.8, at(thr), a1); ctx.strokeStyle = alpha(c.good, 0.9); ctx.lineWidth = Math.max(2, r * 0.16); ctx.stroke();
  ctx.strokeStyle = alpha(c.label, 0.55); ctx.lineWidth = Math.max(1, r * 0.05);
  for (let i = 0; i <= max; i++) {
    const a = at(i), r0 = i === thr ? r * 0.5 : r * 0.68;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); ctx.stroke();
  }
  // the mark at the threshold, numbered
  const am = at(thr);
  ctx.strokeStyle = c.good; ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.beginPath(); ctx.moveTo(x + Math.cos(am) * r * 0.42, y + Math.sin(am) * r * 0.42); ctx.lineTo(x + Math.cos(am) * r * 1.02, y + Math.sin(am) * r * 1.02); ctx.stroke();
  // the needle
  const an = at(Math.min(n, max));
  ctx.strokeStyle = on ? darken(c.good, 0.45) : c.label; ctx.lineWidth = Math.max(2, r * 0.09); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * r * 0.78, y + Math.sin(an) * r * 0.78); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, Math.max(2.5, r * 0.12), 0, TAU); ctx.fillStyle = c.label; ctx.fill();
  if (o.label !== false) {
    const fs = Math.max(10, Math.round(r * (o.small ? 0.55 : 0.36)));
    ctx.font = font(c, 800, fs, true); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = on ? lighten(c.good, 0.2) : c.label;
    ctx.fillText(o.label || 'Turns at ' + thr + ' H+', x, y + 6);
  }
  ctx.restore();
}

/**
 * The O2 supply: max pairs of water-blue circles, filled by n (0..max). Screen px, s = one circle's
 * radius; the row starts at x (left), centred on y. o: { backed, a }. Returns the row width.
 */
export function drawO2Row(ctx, c, x, y, s, n, max = 6, o = {}) {
  const step = s * 3.4;
  ctx.save();
  if (o.a != null) ctx.globalAlpha *= o.a;
  for (let i = 0; i < max; i++) {
    const k = Math.max(0, Math.min(1, n - i));
    const cx = x + s * 1.6 + i * step;
    for (const sd of [-1, 1]) {
      const px = cx + sd * s * 0.62;
      ctx.beginPath(); ctx.arc(px, y, s, 0, TAU);
      if (k > 0.02) {
        ctx.fillStyle = alpha(c.water, 0.25 + 0.7 * k); ctx.fill();
        ctx.strokeStyle = darken(c.water, 0.3); ctx.lineWidth = Math.max(1, s * 0.22); ctx.stroke();
      } else {
        ctx.save(); ctx.setLineDash([2, 2]); ctx.strokeStyle = alpha(o.backed ? c.flame : c.label, 0.6); ctx.lineWidth = Math.max(1, s * 0.2); ctx.stroke(); ctx.restore();
      }
    }
  }
  ctx.restore();
  return max * step;
}

/** The HUD jar for caught CO2 (screen px, h = jar height): n grey bubbles inside. */
export function drawJar(ctx, c, x, y, h, n, m = 3, o = {}) {
  const w = h * 0.72;
  const glass = mix(c.glass, c.bgSurface, 0.55);
  ctx.save();
  if (o.pop) { const s = 1 + 0.25 * o.pop; ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); }
  rr(ctx, x - w / 2, y - h / 2 + h * 0.12, w, h * 0.88, w * 0.22);
  ctx.fillStyle = alpha(glass, 0.45); ctx.fill();
  ctx.strokeStyle = c.label; ctx.lineWidth = Math.max(1.5, h * 0.07); ctx.stroke();
  rr(ctx, x - w * 0.42, y - h / 2, w * 0.84, h * 0.2, h * 0.05); ctx.fillStyle = mix(c.wood, c.label, 0.2); ctx.fill();
  const col = mix(c.waste, c.label, 0.25);
  for (let i = 0; i < n; i++) {
    const bx = x + (i - (n - 1) / 2) * w * 0.27, by = y + h * 0.2 - (i % 2) * h * 0.18;
    ctx.beginPath(); ctx.arc(bx, by, w * 0.15, 0, TAU); ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = darken(col, 0.4); ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
}

/** The bypass slide's path in world KH: a cubic from the mouth on C19 down past C20 to C21. */
export function bypassCurve(bp, y0, y1) {
  const P = [[bp.mouth, y0], [bp.mouth + 2.45, y0 + 0.2], [bp.land - 0.65, y1 + 2.2], [bp.land, y1]];
  return (u) => {
    const v = 1 - u, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u;
    return { x: a * P[0][0] + b * P[1][0] + d * P[2][0] + e * P[3][0], y: a * P[0][1] + b * P[1][1] + d * P[2][1] + e * P[3][1] };
  };
}

/**
 * The Warm lotus bypass (alternative oxidase): an amber slide with a lotus-pink rim from a mouth
 * in C19 down to C21, a short way past two pumps. Not a hole in the membrane: it has rails, a mouth
 * with a flower badge, and arrows along it. o: { light, glow (0..1 while sliding), used, t }.
 */
export function drawBypass(ctx, c, v, curve, o = {}) {
  const S = v.S;
  const pts = [];
  for (let i = 0; i <= 28; i++) { const p = curve(i / 28); pts.push([v.X(p.x), v.Y(p.y)]); }
  const xs = pts.map((p) => p[0]);
  if (Math.max(...xs) < -40 || Math.min(...xs) > v.W + 40) return;
  const w = S * 0.2;
  const body = mix(c.warning, c.s8, 0.45);
  const line = (col, lw, dy = 0) => {
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)));
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  };
  ctx.save();
  if (o.glow > 0) { ctx.shadowColor = alpha(c.flame, 0.8 * o.glow); ctx.shadowBlur = S * 0.35 * o.glow; }
  line(darken(body, 0.5), w + 6, 4);
  ctx.shadowBlur = 0;
  line(o.used ? mix(body, c.labelMuted, 0.4) : body, w);
  line(alpha(lighten(body, 0.45), 0.7), w * 0.25, -w * 0.18);
  // the lotus-pink rail along the top edge
  line(c.s4, Math.max(2.5, S * 0.035), -w * 0.5);
  if (o.glow > 0) line(alpha(lighten(c.flame, 0.3), 0.55 * o.glow), w * 0.6);
  // chevrons pointing down the slide
  ctx.fillStyle = alpha(darken(body, 0.55), 0.7);
  for (const u of [0.3, 0.5, 0.7]) {
    const p = curve(u), q = curve(u + 0.02);
    const x = v.X(p.x), y = v.Y(p.y), ang = Math.atan2(v.Y(q.y) - y, v.X(q.x) - x);
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(w * 0.35, 0); ctx.lineTo(-w * 0.2, -w * 0.3); ctx.lineTo(-w * 0.05, 0); ctx.lineTo(-w * 0.2, w * 0.3); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // the mouth: a pink-rimmed hatch with a small lotus badge
  const [mx, my] = pts[0];
  ctx.beginPath(); ctx.ellipse(mx, my - 1, w * 1.05, w * 0.42, 0, 0, TAU);
  ctx.fillStyle = darken(body, 0.55); ctx.fill(); ctx.strokeStyle = c.s4; ctx.lineWidth = Math.max(2.5, S * 0.035); ctx.stroke();
  lotus(ctx, c, mx, my - w * 1.45, w * 0.62, 1, o.t || 0);
  ctx.restore();
}

/** A small lotus flower (screen px): open 0..1. */
function lotus(ctx, c, x, y, r, open = 1, t = 0) {
  const pink = c.s4;
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * (0.26 + 0.2 * open);
    ctx.save(); ctx.translate(x, y + r * 0.35); ctx.rotate(a + Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-r * 0.42, -r * 0.55, 0, -r * 1.15); ctx.quadraticCurveTo(r * 0.42, -r * 0.55, 0, 0);
    ctx.fillStyle = i % 2 ? lighten(pink, 0.35) : pink; ctx.fill();
    ctx.strokeStyle = darken(pink, 0.45); ctx.lineWidth = Math.max(1, r * 0.08); ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.1, r * 0.3, r * 0.2, 0, 0, TAU); ctx.fillStyle = c.warning; ctx.fill();
  ctx.restore();
  void t;
}

/**
 * The Warm lotus Lens window (play paused): a sacred lotus flower on a cool night opens and
 * glows warm; two thermometers: the air and the flower. o: { reduced, sticker, keys, mode }.
 */
export function drawLotusInset(ctx, c, L, age, o = {}) {
  const R = o.reduced;
  const u = (a, b) => (R ? 1 : Math.max(0, Math.min(1, (age - a) / (b - a))));
  const sm = (q) => q * q * (3 - 2 * q);
  const port = L.mode === 'port', short = L.mode === 'short';
  ctx.save();
  ctx.fillStyle = alpha(c.bgDeep, 0.7 * (R ? 1 : Math.min(1, age / 0.25)));
  ctx.fillRect(0, 0, L.W, L.H);
  const rad = Math.min(L.W * (port ? 0.4 : 0.22), L.H * (port ? 0.24 : short ? 0.2 : 0.25));
  const cx = L.W / 2, cy = port ? L.H * 0.34 : short ? L.H * 0.27 : L.H * 0.36;
  const grow = R ? 1 : sm(Math.min(1, age / 0.35));
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(grow, grow); ctx.translate(-cx, -cy);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.clip();
  // a cool night pond
  const sky = ctx.createLinearGradient(0, cy - rad, 0, cy + rad);
  sky.addColorStop(0, darken(mix(c.s5, c.s1, 0.5), 0.55)); sky.addColorStop(0.62, darken(mix(c.s1, c.water, 0.5), 0.35)); sky.addColorStop(1, darken(c.water, 0.5));
  ctx.fillStyle = sky; ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  ctx.fillStyle = alpha(lighten(c.warning, 0.7), 0.8);
  for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.arc(cx - rad + hash(i) * rad * 2, cy - rad + hash(i + 20) * rad * 0.9, 1.2 + 1.6 * hash(i + 40), 0, TAU); ctx.fill(); }
  const wy = cy + rad * 0.42;
  ctx.fillStyle = alpha(darken(c.water, 0.35), 0.9); ctx.fillRect(cx - rad, wy, rad * 2, rad);
  ctx.strokeStyle = alpha(lighten(c.water, 0.3), 0.4); ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(cx - rad * 0.8 + i * rad * 0.15, wy + 10 + i * 9); ctx.lineTo(cx - rad * 0.2 + i * rad * 0.3, wy + 10 + i * 9); ctx.stroke(); }
  // pads and the stem
  const fx = cx - rad * 0.12, fy = cy + rad * 0.02;
  for (const [px, pr] of [[cx - rad * 0.55, 0.3], [cx + rad * 0.45, 0.24]]) {
    ctx.beginPath(); ctx.ellipse(px, wy + 6, rad * pr, rad * pr * 0.28, 0, 0.25, TAU - 0.05); ctx.lineTo(px, wy + 6); ctx.closePath();
    ctx.fillStyle = mix(c.mold, c.bgDeep, 0.25); ctx.fill(); ctx.strokeStyle = darken(c.mold, 0.5); ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.strokeStyle = darken(c.mold, 0.2); ctx.lineWidth = Math.max(3, rad * 0.04);
  ctx.beginPath(); ctx.moveTo(fx, wy + rad * 0.2); ctx.quadraticCurveTo(fx + rad * 0.06, wy - rad * 0.1, fx, fy + rad * 0.12); ctx.stroke();
  // the warmth: a glow that grows round the flower, and soft wisps rising
  const warm = sm(u(1.0, 2.2));
  if (warm > 0) {
    const g = ctx.createRadialGradient(fx, fy, 2, fx, fy, rad * 0.75);
    g.addColorStop(0, alpha(lighten(c.flame, 0.2), 0.55 * warm)); g.addColorStop(1, alpha(c.flame, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, rad * 0.75, 0, TAU); ctx.fill();
    ctx.strokeStyle = alpha(lighten(c.flame, 0.35), 0.5 * warm); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    const tt = R ? 0.3 : age;
    for (let i = 0; i < 3; i++) {
      const wx = fx + (i - 1) * rad * 0.16, rise = ((tt * 0.35 + i * 0.33) % 1);
      const y0 = fy - rad * 0.25 - rise * rad * 0.35;
      ctx.beginPath(); ctx.moveTo(wx, y0); ctx.quadraticCurveTo(wx + rad * 0.06, y0 - rad * 0.08, wx, y0 - rad * 0.16); ctx.stroke();
    }
  }
  lotus(ctx, c, fx, fy, rad * 0.3, 0.25 + 0.75 * sm(u(0.25, 1.1)));
  // two thermometers: the night air (cool) and the flower (warm)
  const th = (x, k, col, label) => {
    const h = rad * 0.62, yb = cy + rad * 0.3;
    rr(ctx, x - 5, yb - h, 10, h, 5); ctx.fillStyle = alpha(c.bgSurface, 0.85); ctx.fill();
    ctx.strokeStyle = c.label; ctx.lineWidth = 1.5; ctx.stroke();
    rr(ctx, x - 3, yb - h * k, 6, h * k, 3); ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.arc(x, yb + 4, 8, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = c.label; ctx.stroke();
    const fs = Math.max(11, Math.round(rad * 0.085));
    ctx.font = font(c, 800, fs, true); ctx.fillStyle = lighten(c.label, 0.1); ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom'; ctx.fillText(label[1], x, yb - h - 3);
    ctx.textBaseline = 'top'; ctx.fillText(label[0], x, yb + 14);
  };
  th(cx + rad * 0.42, 0.35, c.water, ['air', '20\u00b0']);
  th(cx + rad * 0.7, 0.35 + 0.45 * warm, mix(c.water, c.flame, warm), ['flower', Math.round(20 + 12 * warm) + '\u00b0']);
  ctx.restore();
  // the brass rim
  const brass = mix(c.warning, c.wood, 0.3);
  ctx.beginPath(); ctx.arc(cx, cy, rad + 5, 0, TAU); ctx.strokeStyle = darken(brass, 0.5); ctx.lineWidth = 14; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, rad + 5, 0, TAU); ctx.strokeStyle = brass; ctx.lineWidth = 9; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, rad + 5, -2.5, -1.5); ctx.strokeStyle = lighten(brass, 0.5); ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  let y = cy + rad * grow + 32;
  const ta = u(0.3, 0.6);
  if (ta > 0) chip(ctx, c, port ? 'Lens window: a lotus stays warm' : 'Lens window: a lotus flower stays warm on a cool night', cx, y, { bg: c.s4, size: port ? 14 : 16, alpha: ta });
  y += 28;
  if (o.sticker) {
    const st = R ? 1 : u(2.4, 2.7);
    if (st > 0) {
      const sc = R ? 1 : 1.5 - 0.5 * st;
      ctx.save();
      ctx.globalAlpha *= st;
      ctx.translate(cx, y + 18); ctx.scale(sc, sc); ctx.rotate(-0.04); ctx.translate(-cx, -(y + 18));
      ctx.font = font(c, 800, port ? 13 : 15, true);
      const tw = Math.min(L.W - 24, ctx.measureText(o.sticker).width + 70);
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
  ctx.restore();
}
