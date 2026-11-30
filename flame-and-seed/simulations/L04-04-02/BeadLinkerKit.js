/**
 * BeadLinkerKit - L04-04-02's shared drawing and model. Not a scene: it exports
 * the three sugar rings with their hydroxyls sticking out, the water that leaves
 * and comes back, the catch dish, the taste tongue, and Linker, the state machine
 * that joins two rings (condensation) or cuts a joined pair apart (hydrolysis).
 *
 * The three scenes (BeadLinkerScene, -labelled, -any-join) all drive this, so the
 * rings look and behave the same in every one of them.
 *
 * Ring geometry is a stylised top-down ring, not a Haworth projection: the six-ring
 * has five carbons and one oxygen, the five-ring four carbons and one oxygen, and
 * galactose is glucose with one hydroxyl pointing the other way. Which hydroxyl
 * does the joining is real: the anomeric -OH (glucose and galactose at c1,
 * fructose at c2) gives up its whole O-H; the partner (c4 on a six-ring, c2 on
 * fructose) gives up only its hydrogen and keeps its oxygen as the bridge. The
 * O-H and that hydrogen leave as the water - the same way round as the IV.3
 * ester, where the acid gives up its O-H and the alcohol's oxygen stays.
 */
import { rr, stadium, ellipse, font, mix, alpha, lighten, darken, mulberry32, pill, outBack, leader } from '../shared/StoryKit.js';

const D2R = Math.PI / 180;
const TAU = Math.PI * 2;

export const RING_R = 46;        // ring centre-line radius
export const STUB = 26;          // vertex -> substituent centre
export const OH_R = 12;          // a substituent bead
export const BRIDGE_HALF = 30;   // bridge centre -> linked vertex, when joined

const lerp = (a, b, u) => a + (b - a) * u;
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const easeOut = (u) => 1 - Math.pow(1 - clamp01(u), 3);
/** Smooth in and out: molecules drift together, they do not zip. */
const easeBoth = (u) => { const v = clamp01(u); return v * v * (3 - 2 * v); };

// -- The three sugars --------------------------------------------------------

/**
 * n      ring size (6 or 5 vertices)
 * phase  first vertex angle in degrees, chosen so the ring oxygen lands where a
 *        Haworth drawing puts it
 * o      index of the ring-oxygen vertex
 * subs   one entry per sticking-out group: the vertex it grows from, the angle it
 *        points in (local degrees), and whether it is the one that reacts
 *        (donor = the anomeric -OH, gives up its whole O-H; acceptor = gives
 *        up only its H and keeps its oxygen as the bridge)
 */
export const SUGARS = {
  glucose: {
    key: 'glucose', name: 'glucose', n: 6, phase: 180, o: 2, col: 's1', rings: 6,
    subs: [
      { id: 'c1', v: 3, a: 355, kind: 'oh', donor: true },
      { id: 'c2', v: 4, a: 65, kind: 'oh' },
      { id: 'c3', v: 5, a: 115, kind: 'oh' },
      { id: 'c4', v: 0, a: 175, kind: 'oh', acceptor: true },
      { id: 'c6', v: 1, a: 300, kind: 'ch2' },
    ],
  },
  galactose: {
    key: 'galactose', name: 'galactose', n: 6, phase: 180, o: 2, col: 's3', rings: 6,
    subs: [
      { id: 'c1', v: 3, a: 355, kind: 'oh', donor: true },
      { id: 'c2', v: 4, a: 65, kind: 'oh' },
      { id: 'c3', v: 5, a: 115, kind: 'oh' },
      { id: 'c4', v: 0, a: 240, kind: 'oh', acceptor: true },   // the one that points the other way
      { id: 'c6', v: 1, a: 300, kind: 'ch2' },
    ],
  },
  fructose: {
    key: 'fructose', name: 'fructose', n: 5, phase: 198, o: 1, col: 's2', rings: 5,
    subs: [
      { id: 'c2', v: 2, a: 300, kind: 'oh', donor: true, acceptor: true },
      { id: 'c1', v: 2, a: 15, kind: 'ch2' },
      { id: 'c3', v: 3, a: 75, kind: 'oh' },
      { id: 'c4', v: 4, a: 130, kind: 'oh' },
      { id: 'c6', v: 0, a: 215, kind: 'ch2' },
    ],
  },
};
export const SUGAR_KEYS = ['glucose', 'fructose', 'galactose'];

export const PRODUCTS = {
  maltose: { key: 'maltose', name: 'maltose', alt: 'malt sugar', pair: ['glucose', 'glucose'], donor: 'glucose', col: 's5' },
  sucrose: { key: 'sucrose', name: 'sucrose', alt: 'table sugar', pair: ['glucose', 'fructose'], donor: 'glucose', col: 's2' },
  lactose: { key: 'lactose', name: 'lactose', alt: 'milk sugar', pair: ['glucose', 'galactose'], donor: 'galactose', col: 's4' },
};
/** The disaccharide an unordered pair of rings makes, or null if the lesson names none. */
export function pairProduct(aKey, bKey) {
  for (const p of Object.values(PRODUCTS)) {
    if ((p.pair[0] === aKey && p.pair[1] === bKey) || (p.pair[0] === bKey && p.pair[1] === aKey)) return p;
  }
  return null;
}

function subOf(key, role) {
  const s = SUGARS[key];
  return s.subs.find((u) => u.kind === 'oh' && !!u[role]) || s.subs[0];
}
function vAngleDeg(s, i) { return s.phase + (i / s.n) * 360; }
function unitX(deg) { return Math.cos(deg * D2R); }
function unitY(deg) { return Math.sin(deg * D2R); }

// -- Drawing -----------------------------------------------------------------

function beadText(ctx, c, txt, x, y, size) {
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, x, y + 1);
}

/** An oxygen bead (a red disc) with a darker cushion and one lighter highlight.
 *  Drawn as a fully-rounded rect so the legibility check reads the text's plate. */
export function drawO(ctx, c, x, y, r, txt, a) {
  ctx.save();
  if (a != null) ctx.globalAlpha *= a;
  stadium(ctx, x - r, y - r + 3, 2 * r, 2 * r);      // the lift is an arc, not a plate
  ctx.fillStyle = darken(c.s6, 0.38); ctx.fill();
  rr(ctx, x - r, y - r, 2 * r, 2 * r, r);
  ctx.fillStyle = c.s6; ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.32, r * 0.18, -0.5);
  ctx.fillStyle = lighten(c.s6, 0.55); ctx.fill();
  if (txt && r >= 9.5) beadText(ctx, c, txt, x, y, 14);
  ctx.restore();
}

function ch2Bead(ctx, c, x, y, a, k = 1) {
  ctx.save();
  if (a != null) ctx.globalAlpha *= a;
  const w = 36 * k, h = 23 * k;
  stadium(ctx, x - w / 2, y - h / 2 + 3, w, h);
  ctx.fillStyle = darken(c.labelMuted, 0.3); ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 8 * k);
  ctx.fillStyle = c.labelMuted; ctx.fill();
  if (k >= 0.85) beadText(ctx, c, 'CH2', x, y - 1, 14);
  ctx.restore();
}

function face(ctx, c, x, y, s, col, mood) {
  const ink = darken(col, 0.82);
  for (const d of [-1, 1]) {
    ellipse(ctx, x + d * 7.5 * s, y - 4 * s, 3.4 * s, 4.2 * s);
    ctx.fillStyle = ink; ctx.fill();
    ellipse(ctx, x + d * 7.5 * s + 1.2 * s, y - 5.4 * s, 1.3 * s, 1.5 * s);
    ctx.fillStyle = lighten(col, 0.85); ctx.fill();
  }
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(x, y + 2 * s, 5.4 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (mood === 'sad') ctx.arc(x, y + 12 * s, 5.4 * s, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(x, y + 7 * s, 3.4 * s, 0, TAU);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * One sugar ring.
 * o: { r, hide: [sub ids], oh: { c1: 'oh' | 'o' }, react: sub id to halo,
 *      face: true, mood, alpha, dim }
 */
export function drawSugar(ctx, c, key, cx, cy, rot, o = {}) {
  const s = SUGARS[key];
  const col = c[s.col];
  const r = o.r ?? RING_R;
  const stub = STUB * (o.stubK ?? 1);
  const bead = OH_R * (o.stubK ?? 1);
  const rotR = rot * D2R;
  const hide = o.hide || [];
  const ohState = o.oh || {};
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const path = (dy, from, to) => {
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const a = (vAngleDeg(s, i) + rot) * D2R;
      const x = cx + r * Math.cos(a), y = cy + dy + r * Math.sin(a);
      if (i === from) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
  };
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  path(4, 0, s.n); ctx.closePath();
  ctx.lineWidth = 22; ctx.strokeStyle = darken(col, 0.4); ctx.stroke();
  path(0, 0, s.n); ctx.closePath();
  ctx.lineWidth = 15; ctx.strokeStyle = col; ctx.stroke();
  path(0, s.n - 1, s.n + 1);            // one lighter edge, top left
  ctx.lineWidth = 4; ctx.strokeStyle = lighten(col, 0.45); ctx.stroke();
  for (let i = 0; i < s.n; i++) {
    if (i === s.o) continue;                       // the ring oxygen gets its own bead
    const a = (vAngleDeg(s, i) + rot) * D2R;
    const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    ctx.beginPath(); ctx.arc(x, y + 2, 6, 0, TAU);
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU);
    ctx.fillStyle = lighten(col, 0.3); ctx.fill();
  }
  {
    const a = (vAngleDeg(s, s.o) + rot) * D2R;
    drawO(ctx, c, cx + r * Math.cos(a), cy + r * Math.sin(a), o.rO ?? 11, 'O', o.alpha);
  }
  if (o.face) face(ctx, c, cx, cy, (o.faceScale ?? 1) * (r / RING_R), col, o.mood);
  for (const u of s.subs) {
    if (hide.includes(u.id)) continue;
    const va = (vAngleDeg(s, u.v) + rot) * D2R;
    const vx = cx + r * Math.cos(va), vy = cy + r * Math.sin(va);
    const sa = (u.a + rot) * D2R;
    const tx = vx + stub * Math.cos(sa), ty = vy + stub * Math.sin(sa);
    ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(tx, ty);
    ctx.lineWidth = 4; ctx.strokeStyle = darken(col, 0.22); ctx.stroke();
    if (u.kind === 'ch2') ch2Bead(ctx, c, tx, ty, o.alpha, o.stubK ?? 1);
    else drawO(ctx, c, tx, ty, bead, ohState[u.id] === 'o' ? 'O' : 'OH', o.alpha);
    if (o.react === u.id) {
      ctx.save();
      ctx.beginPath(); ctx.arc(tx, ty, bead + 7, 0, TAU);
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = -(o.t ?? 0) * 12;
      ctx.lineWidth = 3;
      ctx.strokeStyle = c.accent;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

/** The one oxygen that bridges two rings once the link has formed. */
export function drawBridge(ctx, c, x, y, va, vb, k, t, rb = OH_R + 1) {
  if (k <= 0.01) return;
  const s = 0.3 + 0.7 * outBack(k);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const v of [va, vb]) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(v.x - x, v.y - y);
    ctx.lineWidth = 4; ctx.strokeStyle = darken(c.s6, 0.3); ctx.stroke();
  }
  ctx.translate(-x, -y);
  drawO(ctx, c, x, y, rb, 'O');
  if (k < 0.98) {
    ctx.beginPath(); ctx.arc(x, y, rb + 8 + 3 * Math.sin(t * 8), 0, TAU);
    ctx.strokeStyle = alpha(c.accent, 0.8); ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
}

/** A water molecule: a blue bead with a face, and the two hydrogens it carries. */
export function drawWater(ctx, c, x, y, sc, t, o = {}) {
  const s = sc ?? 1;
  const r = 17 * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const wob = 1 + 0.05 * Math.sin(t * 6 + (o.ph ?? 0));
  for (const d of [-1, 1]) {
    const hx = x + d * (r + 8 * s) * wob, hy = y - 4 * s;
    ctx.beginPath(); ctx.arc(hx, hy + 2, 7 * s, 0, TAU);
    ctx.fillStyle = darken(c.label, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(hx, hy, 6.5 * s, 0, TAU);
    ctx.fillStyle = c.label; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + d * r * 0.85, y - 3 * s); ctx.lineTo(hx - d * 5 * s, hy);
    ctx.lineWidth = 4; ctx.strokeStyle = c.water; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, TAU);
  ctx.fillStyle = darken(c.water, 0.36); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = c.water; ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.4, r * 0.34, r * 0.2, -0.5);
  ctx.fillStyle = lighten(c.water, 0.5); ctx.fill();
  face(ctx, c, x, y + 2, s * 0.85, c.water, o.mood ?? 'happy');
  ctx.restore();
}

/** The catch dish: a glass on the bench that caught waters pile up inside. */
export function drawTray(ctx, c, x, y, n, t) {
  const w = 84, top = y - 30, bot = y + 30;
  ctx.save();
  rr(ctx, x - w / 2 + 2, bot - 4, w - 4, 9, 5);
  ctx.fillStyle = alpha(c.glass, 0.22); ctx.fill();
  rr(ctx, x - w / 2, top, w, bot - top, 11);
  ctx.fillStyle = alpha(c.glass, 0.13); ctx.fill();
  const shown = Math.min(n, 3);
  for (let i = 0; i < shown; i++) {
    const bx = x - (shown - 1) * 14 + i * 28;
    const by = y + 12 + Math.sin(t * 2.2 + i * 1.7) * 1.6;
    ctx.beginPath(); ctx.arc(bx, by + 2.5, 11, 0, TAU);
    ctx.fillStyle = darken(c.water, 0.36); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, 10.5, 0, TAU);
    ctx.fillStyle = c.water; ctx.fill();
    ellipse(ctx, bx - 3.4, by - 4, 3.4, 2, -0.5);
    ctx.fillStyle = lighten(c.water, 0.5); ctx.fill();
    face(ctx, c, bx, by + 1, 0.5, c.water, 'happy');
  }
  rr(ctx, x - w / 2 + 8, top + 9, 6, bot - top - 22, 3);
  ctx.fillStyle = alpha(c.glass, 0.4); ctx.fill();
  rr(ctx, x - w / 2 - 4, top - 6, w + 8, 12, 6);
  ctx.fillStyle = c.glass; ctx.fill();
  rr(ctx, x - w / 2 - 4, top - 6, w + 8, 5, 3);
  ctx.fillStyle = lighten(c.glass, 0.5); ctx.fill();
  ctx.restore();
}

/** The sim's tongue: what decides whether a lump reads as sweet. */
export function drawTongue(ctx, c, x, y, s, t, mood) {
  const bob = Math.sin(t * 1.7) * 2.2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  ctx.translate(-x, -y);
  ctx.beginPath();
  ctx.ellipse(x, y + 30, 46, 16, 0, 0, TAU);
  ctx.fillStyle = darken(c.meat, 0.35); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y + 26, 44, 14, 0, 0, TAU);
  ctx.fillStyle = c.meat; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 30, y + 22);
  ctx.quadraticCurveTo(x - 34, y - 22, x, y - 22);
  ctx.quadraticCurveTo(x + 34, y - 22, x + 30, y + 22);
  ctx.quadraticCurveTo(x, y + 12, x - 30, y + 22);
  ctx.closePath();
  ctx.fillStyle = darken(c.meat, 0.32); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 28, y + 20);
  ctx.quadraticCurveTo(x - 31, y - 26, x, y - 26);
  ctx.quadraticCurveTo(x + 31, y - 26, x + 28, y + 20);
  ctx.quadraticCurveTo(x, y + 10, x - 28, y + 20);
  ctx.closePath();
  ctx.fillStyle = c.meat; ctx.fill();
  ellipse(ctx, x - 13, y - 12, 9, 5, -0.4);
  ctx.fillStyle = lighten(c.meat, 0.55); ctx.fill();
  face(ctx, c, x, y - 4, 1.15, c.meat, mood);
  ctx.restore();
}

/** A small ant: three body segments, six legs, two antennae, two eyes. */
export function drawAnt(ctx, c, x, y, s, t, flip) {
  const d = flip ? -1 : 1;
  const gait = Math.sin(t * 9 + x * 0.1) * 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(d * s, s);
  ctx.strokeStyle = darken(c.waste, 0.35);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const lx = -8 + i * 9;
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx - 3 + gait * sd * 0.5, sd * 9);
      ctx.stroke();
    }
  }
  const seg = [[11, 0, 8], [1, 0, 6.5], [-8, 1, 9]];
  for (const [sx, sy, sr] of seg) {
    ctx.beginPath(); ctx.arc(sx, sy + 2, sr, 0, TAU);
    ctx.fillStyle = darken(c.waste, 0.42); ctx.fill();
    ctx.beginPath(); ctx.arc(sx, sy, sr - 0.5, 0, TAU);
    ctx.fillStyle = darken(c.waste, 0.15); ctx.fill();
  }
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(17, sd * 3); ctx.lineTo(26, sd * 7);
    ctx.strokeStyle = darken(c.waste, 0.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(14, sd * 4, 1.7, 0, TAU);
    ctx.fillStyle = c.bgDeep; ctx.fill();
  }
  ctx.restore();
}

/** Book V's cutter, shown only as a shape: in the wrong world its shaped pocket has nothing to close on. */
export function drawCutter(ctx, c, x, y, s, t, works) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(works ? -0.5 + 0.06 * Math.sin(t * 4) : -0.5 + 0.14 * Math.sin(t * 22));
  ctx.scale(s, s);
  rr(ctx, -6, 2, 14, 40, 6);
  ctx.fillStyle = darken(c.wood, 0.4); ctx.fill();
  rr(ctx, -7, -1, 14, 40, 6);
  ctx.fillStyle = c.wood; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, -4); ctx.lineTo(30, -16); ctx.lineTo(32, -6); ctx.lineTo(-4, 2);
  ctx.closePath();
  ctx.fillStyle = darken(c.stroke, 0.3); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, -6); ctx.lineTo(30, -18); ctx.lineTo(31, -11); ctx.lineTo(-4, 0);
  ctx.closePath();
  ctx.fillStyle = mix(c.glass, c.label, 0.55); ctx.fill();
  ctx.restore();
}

// -- The model ---------------------------------------------------------------

/**
 * What a pair of rings will do: which ring gives up its anomeric O-H (the
 * donor), which hydroxyl keeps its oxygen as the bridge (the acceptor), and the
 * rotations that turn both so the two reacting
 * groups face each other. Everything else follows from this.
 */
export function linkPlan(aKey, bKey, r = RING_R) {
  const prod = pairProduct(aKey, bKey);
  const donorKey = prod ? prod.donor : aKey;
  const aDonor = aKey === donorKey;
  const aSub = subOf(aKey, aDonor ? 'donor' : 'acceptor');
  const bSub = subOf(bKey, aDonor ? 'acceptor' : 'donor');
  return {
    aKey, bKey, prod, donorKey, aDonor, aSub, bSub, r,
    rotA: 350 - aSub.a,           // the left ring's reacting group points right
    rotB: 190 - bSub.a,           // the right ring's reacting group points left
  };
}

export function pairPose(aKey, bKey, cx, cy, r, spread = 0) {
  const p = linkPlan(aKey, bKey, r);
  const aV = vAngleDeg(SUGARS[aKey], p.aSub.v) + p.rotA;
  const bV = vAngleDeg(SUGARS[bKey], p.bSub.v) + p.rotB;
  const half = BRIDGE_HALF * (r / RING_R) + spread;
  const sgn = p.aDonor ? -1 : 1;
  const vA = { x: cx + sgn * half, y: cy };
  const vB = { x: cx - sgn * half, y: cy };
  return {
    plan: p, vA, vB, brx: cx, bry: cy,
    ax: vA.x - r * unitX(aV), ay: vA.y - r * unitY(aV),
    bx: vB.x - r * unitX(bV), by: vB.y - r * unitY(bV),
  };
}

/** A finished disaccharide, drawn centred on (cx, cy) at ring radius r. */
export function drawPair(ctx, c, aKey, bKey, cx, cy, r, o = {}) {
  const q = pairPose(aKey, bKey, cx, cy, r, o.spread ?? 0);
  const p = q.plan;
  const common = { r, stubK: o.stubK, t: o.t ?? 0, face: o.face, faceScale: o.faceScale, alpha: o.alpha, mood: o.mood };
  drawSugar(ctx, c, aKey, q.ax, q.ay, p.rotA, { ...common, hide: o.hideA ?? [p.aSub.id] });
  drawSugar(ctx, c, bKey, q.bx, q.by, p.rotB, { ...common, hide: o.hideB ?? [p.bSub.id] });
  drawBridge(ctx, c, q.brx, q.bry, q.vA, q.vB, 1, o.t ?? 0, Math.max(9.5, Math.min(13, r * 0.3)));
  return q;
}

/** Kabir's lump: two rings stuck at a random spot, in a random orientation, no bridge. */
export function drawLump(ctx, c, aKey, bKey, cx, cy, r, lump, o = {}) {
  const gap = r * (2.9 + lump.dx);
  const ax = cx - gap / 2, ay = cy + lump.dy;
  const bx = cx + gap / 2, by = cy - lump.dy;
  const common = { r, stubK: o.stubK, t: o.t ?? 0, face: o.face, faceScale: o.faceScale, alpha: o.alpha, mood: 'neutral' };
  // whichever group points at the other ring is the one that stuck: it is gone
  drawSugar(ctx, c, aKey, ax, ay, lump.rotA, { ...common, hide: [inward(aKey, lump.rotA, 0)] });
  drawSugar(ctx, c, bKey, bx, by, lump.rotB, { ...common, hide: [inward(bKey, lump.rotB, 180)] });
  // the wrong link: a plain grey staple, and no oxygen doing the holding
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  for (const s of [-1, 1]) {
    rr(ctx, mx - 3.5, my + s * 10 - 7, 7, 15, 3);
    ctx.fillStyle = darken(c.stroke, 0.25); ctx.fill();
    rr(ctx, mx - 3.5, my + s * 10 - 9, 7, 15, 3);
    ctx.fillStyle = c.stroke; ctx.fill();
  }
  ctx.restore();
  return { ax, ay, bx, by };
}

/** The sub of a sugar whose direction is nearest `want` degrees. */
function inward(key, rot, want) {
  let best = SUGARS[key].subs[0].id, d = 999;
  for (const u of SUGARS[key].subs) {
    let diff = Math.abs(((u.a + rot - want + 540) % 360) - 180);
    if (diff < d) { d = diff; best = u.id; }
  }
  return best;
}

  /** The bridge oxygen's size: 0 before the link, 1 once it holds. */

export const JOIN_DUR = { meet: 1.2, link: 0.7, leave: 1.2 };
const SPLIT_DUR = { in: 0.9, cut: 0.7, apart: 1.0 };

/**
 * Linker - the join and the split as one little state machine.
 *   reset(a, b)              two rings, waiting to be joined
 *   reset(a, b, { joined })  a joined pair, waiting for a water
 *   join() / split()         start (ignored if one is already running)
 *   catch()                  land the water in the dish instead of the bench
 *   step(d)                  advance; returns the name of the phase that ended
 *   pose()                   where everything is this frame
 *   busy / flying / joined
 */
export class Linker {
  constructor() { this.reset(); }

  reset(aKey = 'glucose', bKey = 'glucose', o = {}) {
    this.plan = linkPlan(aKey, bKey, o.r ?? RING_R);
    this.joined = !!o.joined;
    this.dir = o.joined ? 'split' : 'join';
    this.phase = 'idle';
    this.t = 0;
    this.homeA = o.homeA ?? { x: 200, y: 320 };
    this.homeB = o.homeB ?? { x: 480, y: 320 };
    this.bridgeAt = o.bridgeAt ?? { x: 340, y: 330 };
    this.catchAt = o.catchAt ?? { x: 596, y: 132 };
    this.floorAt = o.floorAt ?? { x: 330, y: 450 };
    this.fromAt = o.fromAt ?? this.catchAt;
    this.spread = o.spread ?? 0;
    this.caught = false;
    this.water = null;      // null | 'flight' | 'caught' | 'landed' | 'spent'
    this.wx = 0; this.wy = 0;
    this.wk = 0; this.wx0 = 0; this.wy0 = 0; this.wdx = 0; this.wdy = 0; this.warc = 30;
    // home positions of the two reacting vertices
    const p = this.plan;
    const aV = vAngleDeg(SUGARS[aKey], p.aSub.v) + p.rotA;
    const bV = vAngleDeg(SUGARS[bKey], p.bSub.v) + p.rotB;
    this.hvA = { x: this.homeA.x + p.r * unitX(aV), y: this.homeA.y + p.r * unitY(aV) };
    this.hvB = { x: this.homeB.x + p.r * unitX(bV), y: this.homeB.y + p.r * unitY(bV) };
    // joined positions: the reacting vertices sit one bridge-half each side of it
    const half = BRIDGE_HALF * (p.r / RING_R) + (o.spread ?? 0);
    const sgn = p.aDonor ? -1 : 1;
    const jvA = { x: this.bridgeAt.x + sgn * half, y: this.bridgeAt.y };
    const jvB = { x: this.bridgeAt.x - sgn * half, y: this.bridgeAt.y };
    this.ja = { x: jvA.x - p.r * unitX(aV), y: jvA.y - p.r * unitY(aV) };
    this.jb = { x: jvB.x - p.r * unitX(bV), y: jvB.y - p.r * unitY(bV) };
    return this;
  }

  get product() { return this.plan.prod; }
  get busy() { return this.phase !== 'idle' && this.phase !== 'done'; }
  get flying() { return this.phase === 'leave' || this.phase === 'in'; }
  /** True while the learner can still catch the water. */
  get catchable() { return this.phase === 'leave' && !this.caught && this.wk > 0.04 && this.wk < 0.78; }

  join() {
    if (this.dir !== 'join' || (this.phase !== 'idle' && this.phase !== 'done')) return false;
    this.phase = 'meet'; this.t = 0; this.joined = false; this.wk = 0; this.caught = false;
    return true;
  }
  split() {
    if (this.dir !== 'split' || (this.phase !== 'idle' && this.phase !== 'done')) return false;
    this.phase = 'in'; this.t = 0; this.joined = true; this.wk = 0;
    this.wx = this.fromAt.x; this.wy = this.fromAt.y;
    this._aim(this.bridgeAt, 26);
    return true;
  }
  catch() {
    if (!this.catchable) return false;
    this.caught = true;
    this._aim(this.catchAt, 55);
    return true;
  }
  _aim(dest, arc) {
    this.wx0 = this.wx; this.wy0 = this.wy;
    this.wdx = dest.x - this.wx; this.wdy = dest.y - this.wy;
    this.warc = arc; this.wk = 0;
  }

  /** How far the rings have closed: 0 apart at their homes, 1 joined on the bridge. */
  get _k() {
    if (this.dir === 'join') {
      if (this.phase === 'idle') return 0;
      if (this.phase === 'meet') return easeBoth(this.t / JOIN_DUR.meet);
      return 1;
    }
    if (this.phase === 'idle' || this.phase === 'in' || this.phase === 'cut') return 1;
    if (this.phase === 'apart') return 1 - easeBoth(this.t / SPLIT_DUR.apart);
    return 0;
  }
  /** The bridge oxygen's size: 0 before the link, 1 once it holds. */
  get _bk() {
    if (this.dir === 'join') {
      if (this.phase === 'link') return outBack(this.t / JOIN_DUR.link);
      return (this.phase === 'leave' || this.phase === 'done') ? 1 : 0;
    }
    if (this.phase === 'cut') return 1 - clamp01(this.t / (SPLIT_DUR.cut * 0.7));
    return (this.phase === 'in' || this.phase === 'idle') ? 1 : 0;
  }

  step(d) {
    if (!this.busy) return null;
    this.t += d;
    let ev = null;
    if (this.dir === 'join') {
      if (this.phase === 'meet' && this.t >= JOIN_DUR.meet) { this.phase = 'link'; this.t = 0; ev = 'met'; }
      else if (this.phase === 'link' && this.t >= JOIN_DUR.link) {
        this.phase = 'leave'; this.t = 0; this.joined = true; ev = 'linked';
        this.wx = this.bridgeAt.x; this.wy = this.bridgeAt.y - 30;
        this._aim(this.floorAt, 26); this.water = 'flight';
      } else if (this.phase === 'leave') {
        this.wk += d / JOIN_DUR.leave;
        if (this.t >= JOIN_DUR.leave) {
          this.phase = 'done'; this.t = 0; ev = 'water';
          this.water = this.caught ? 'caught' : 'landed';
          this.wk = 1;
          this.wx = this.wx0 + this.wdx; this.wy = this.wy0 + this.wdy;
        }
      }
    } else {
      if (this.phase === 'cut' || this.phase === 'in') {
        this.wk += d / SPLIT_DUR.in;
        if (this.wk >= 1) { this.wk = 1; this.wx = this.wx0 + this.wdx; this.wy = this.wy0 + this.wdy; }
      } else if (this.phase === 'apart') {
        this.wk += d / SPLIT_DUR.apart;
        if (this.wk >= 1) { this.wk = 1; this.wx = this.wx0 + this.wdx; this.wy = this.wy0 + this.wdy; }
      }
      if (this.phase === 'in' && this.t >= SPLIT_DUR.in) { this.phase = 'cut'; this.t = 0; this.water = 'spent'; ev = 'in'; }
      else if (this.phase === 'cut' && this.t >= SPLIT_DUR.cut) { this.phase = 'apart'; this.t = 0; ev = 'cut'; }
      else if (this.phase === 'apart' && this.t >= SPLIT_DUR.apart) { this.phase = 'done'; this.t = 0; this.water = null; this.joined = false; ev = 'apart'; }
    }
    if (this.water === 'flight') {
      this._fly();
    }
    return ev;
  }

  /** The water's flight: along the line from where it left to where it is going, bowed aside. */
  _fly() {
    const len = Math.max(1, Math.hypot(this.wdx, this.wdy));
    const off = -this.warc * Math.sin(Math.PI * this.wk);
    this.wx = this.wx0 + this.wdx * this.wk + (-this.wdy / len) * off;
    this.wy = this.wy0 + this.wdy * this.wk + (this.wdx / len) * off;
  }

  /** Everything the scene needs to draw, this frame. */
  pose() {
    const p = this.plan;
    const k = this._k;
    const half = BRIDGE_HALF * (p.r / RING_R) + this.spread;
    const vA = { x: lerp(this.hvA.x, this.bridgeAt.x + (p.aDonor ? -1 : 1) * half, k), y: lerp(this.hvA.y, this.bridgeAt.y, k) };
    const vB = { x: lerp(this.hvB.x, this.bridgeAt.x - (p.aDonor ? -1 : 1) * half, k), y: lerp(this.hvB.y, this.bridgeAt.y, k) };
    const aA = p.aSub.a + p.rotA, aB = p.bSub.a + p.rotB;
    return {
      k, bk: this._bk,
      ax: lerp(this.homeA.x, this.ja.x, k), ay: lerp(this.homeA.y, this.ja.y, k),
      bx: lerp(this.homeB.x, this.jb.x, k), by: lerp(this.homeB.y, this.jb.y, k),
      vA, vB,
      rx: vA.x + STUB * unitX(aA), ry: vA.y + STUB * unitY(aA),
      sx: vB.x + STUB * unitX(aB), sy: vB.y + STUB * unitY(aB),
      brx: (vA.x + vB.x) / 2, bry: (vA.y + vB.y) / 2,
    };
  }
}

/** One close-up substituent group, for the explain scene's atom-level beat. */
export function drawGroup(ctx, c, x, y, ang, kind, txt, o = {}) {
  const a = ang * D2R;
  const vx = x - STUB * unitX(a), vy = y - STUB * unitY(a);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(x, y);
  ctx.lineWidth = 4; ctx.strokeStyle = darken(c.s6, 0.2); ctx.stroke();
  if (kind === 'ch2') ch2Bead(ctx, c, x, y, o.alpha);
  else drawO(ctx, c, x, y, OH_R, txt, o.alpha);
  ctx.restore();
  return { x: vx, y: vy };
}

/** A joining chip with a dashed leader down to the group it names. */
export function reactChip(ctx, c, text, chipX, chipY, tx, ty, t) {
  const p = pill(ctx, c, text, chipX, chipY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  leader(ctx, chipX, chipY + p.h / 2, tx, ty, c.accent, 0.85);
  return p;
}

/** A hydrogen bead: pale, so it reads on either theme. */
export function drawH(ctx, c, x, y, r, a) {
  ctx.save();
  if (a != null) ctx.globalAlpha *= a;
  stadium(ctx, x - r, y - r + 3, 2 * r, 2 * r);
  ctx.fillStyle = darken(c.label, 0.35); ctx.fill();
  rr(ctx, x - r, y - r, 2 * r, 2 * r, r);
  ctx.fillStyle = c.label; ctx.fill();
  if (r >= 9.5) {
    ctx.fillStyle = c.bgDeep;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', x, y + 1);
  }
  ctx.restore();
}

/** A tick or a cross, drawn as strokes: the course font has no glyph for either. */
export function drawMark(ctx, c, x, y, s, kind, col) {
  const r = 13 * s;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 2, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3.4 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind === 'cross') {
    ctx.moveTo(x - 5 * s, y - 5 * s); ctx.lineTo(x + 5 * s, y + 5 * s);
    ctx.moveTo(x + 5 * s, y - 5 * s); ctx.lineTo(x - 5 * s, y + 5 * s);
  } else {
    ctx.moveTo(x - 5.5 * s, y + 0.5 * s); ctx.lineTo(x - 1.5 * s, y + 4.5 * s); ctx.lineTo(x + 6 * s, y - 4.5 * s);
  }
  ctx.stroke();
  ctx.restore();
}
