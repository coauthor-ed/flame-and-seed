/**
 * KabirRig - Kabir with a full body, side-on, as a cut-out puppet of the owner's art.
 * Not a scene: no class export. Scenes reach it through CastKit (drawKabirBody, kabirPose).
 *
 *   drawKabirBody(ctx, c, x, y, h, pose, o)  feet on (x, y), h logical px tall when standing;
 *                                           o: { face: 1 | -1, expr, t, blink, ground: true }
 *   kabirPose(name, t, o)                   a pose object: stand, run, jump, fall, land, skid,
 *                                           cheer, hot (o: { speed } for run); story poses
 *                                           (P-126): kneel, point, holdUp, watch, sit, write;
 *                                           game poses (P-120): climb, carry, crank
 *   kabirHand(pose, h, o)                   near hand offset from the feet in px (props)
 *   blendPose(a, b, k)                      mix two poses (k = 0 -> a)
 *
 * The parts are the owner's (story/cast/incoming/kabir-parts-1.png, cut by
 * untracked/november-impl/P-119/rig/cut.py; the side head from kabir-side-ref.png), used as is:
 * each part is only moved, rotated and, for the far arm and leg, shaded a little darker.
 * Rig units are the reference sheet's pixels: the standing figure is FIG_H units tall.
 * Angles in radians, 0 = hanging straight down; hip/shoulder positive = swing forward;
 * knee positive = shin back; elbow positive = forearm forward; lean positive = chest forward.
 */
import { mix, darken } from './StoryKit.js';

// file, k = rig units per cut-art px, pivots in cut-art px (the files are shrunk by BAKE).
const PARTS = {
  torso: { file: 'torso.png', k: 0.62, neck: [176, 86], shoulder: [128, 128], hip: [140, 398] },
  upperarm: { file: 'upperarm.png', k: 0.62, top: [96, 62], end: [76, 334] },
  'forearm-open': { file: 'forearm-open.png', k: 0.62, top: [60, 52] },
  'forearm-fist': { file: 'forearm-fist.png', k: 0.62, top: [58, 54] },
  thigh: { file: 'thigh.png', k: 0.65, top: [100, 80], end: [90, 322] },
  shin: { file: 'shin.png', k: 0.65, top: [86, 60], heel: [12, 380], toe: [250, 376] },
};
// The owner's side-view expression heads (kabir-side-heads.png, registered to one canvas by
// rig/cut-heads.py; 'neutral' = 'blink' with the open eye of 'delighted', rig/make-neutral.py).
export const KABIR_EXPRESSIONS = ['neutral', 'determined', 'gasp', 'delighted', 'worried', 'cheer', 'blink'];
const HEAD = { k: 1, neck: [192, 381] };
KABIR_EXPRESSIONS.forEach((e) => { PARTS['head-' + e] = { file: 'head-' + e + '.png', k: HEAD.k, neck: HEAD.neck }; });
export const FIG_H = 975;
const BAKE = 0.45;             // media/cast/kabir-body/ is the cut art shrunk by this (rig/bake.py)
const FAR_X = -10;              // far limbs sit a little behind the near ones (rig units)
const FAR_SHADE = 0.24;         // far-side darkening (alpha of the shade colour)
const ARM_UP = 1.6;             // near shoulder angle above which the arm is drawn behind the head

const imgs = new Map();         // name -> HTMLImageElement once decoded
const shaded = new Map();       // name|colour -> canvas (far-side copy)
let state = 'idle';
const waiting = new Set();

function load() {
  if (state !== 'idle') return;
  if (typeof Image === 'undefined' || typeof URL === 'undefined') { state = 'done'; return; }
  state = 'loading';
  const jobs = Object.entries(PARTS).map(([name, p]) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = new URL('../../media/cast/kabir-body/' + p.file, import.meta.url).href;
    const ok = img.decode ? img.decode() : new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    return ok.then(() => { if (img.naturalWidth > 0) imgs.set(name, img); });
  });
  Promise.allSettled(jobs).then(() => {
    state = 'done';
    const list = [...waiting];
    waiting.clear();
    list.forEach((cv) => { try { cv.dispatchEvent(new Event('castkit-ready')); } catch (_) { /* no DOM */ } });
  });
}
load();

/** True once every part has decoded (a scene may wait on it before its first frame). */
export function kabirBodyReady() { return imgs.size === Object.keys(PARTS).length; }

function shadedCopy(name, col) {
  const key = name + '|' + col;
  let cv = shaded.get(key);
  if (cv) return cv;
  const img = imgs.get(name);
  if (!img || typeof document === 'undefined') return img;
  cv = document.createElement('canvas');
  cv.width = img.naturalWidth;
  cv.height = img.naturalHeight;
  const g = cv.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = FAR_SHADE;
  g.fillStyle = col;
  g.fillRect(0, 0, cv.width, cv.height);
  shaded.set(key, cv);
  return cv;
}

// -- Poses -----------------------------------------------------------------------------

const BASE = {
  lean: 0, lift: 0, sq: 1, headTilt: 0,
  hipN: 0, kneeN: 0, hipF: 0, kneeF: 0,
  shN: 0, elN: 0.15, shF: 0, elF: 0.15,
  fistN: 0, fistF: 0,
};

/** A named pose at time t (seconds). Every pose is a plain object of BASE's fields. */
export function kabirPose(name, t = 0, o = {}) {
  const p = { ...BASE };
  const TAU = Math.PI * 2;
  switch (name) {
    case 'run': {
      const sp = o.speed ?? 1;
      const ph = t * TAU * (1.5 + sp * 0.9);
      const s = Math.sin(ph), cs = Math.cos(ph);
      const A = 0.35 + 0.3 * sp;
      p.lean = 0.1 + 0.1 * sp;
      p.hipN = A * s + 0.08; p.hipF = -A * s + 0.08;
      p.kneeN = 0.15 + (0.6 + 0.6 * sp) * Math.max(0, cs);
      p.kneeF = 0.15 + (0.6 + 0.6 * sp) * Math.max(0, -cs);
      p.shN = -0.75 * A * 1.6 * s; p.shF = 0.75 * A * 1.6 * s;
      p.elN = 1.25; p.elF = 1.25; p.fistN = 1; p.fistF = 1;
      p.headTilt = 0.03 * Math.sin(ph * 2);
      break;
    }
    case 'jump':
      p.lean = 0.06;
      p.hipN = 1.0; p.kneeN = 1.5; p.hipF = -0.25; p.kneeF = 0.7;
      p.shN = 1.3; p.elN = 1.3; p.shF = -0.9; p.elF = 0.4; p.fistN = 1; p.fistF = 1;
      p.headTilt = -0.08;
      break;
    case 'fall': {
      const w = Math.sin(t * 15);
      p.lean = -0.08;
      p.hipN = 0.35 + 0.15 * w; p.kneeN = 0.5; p.hipF = -0.15 - 0.15 * w; p.kneeF = 0.6;
      p.shN = 1.25 + 0.35 * w; p.elN = 0.3; p.shF = -1.0 - 0.4 * w; p.elF = 0.3;
      p.headTilt = -0.12;
      break;
    }
    case 'land':
      p.lean = 0.4; p.sq = 0.92;
      p.hipN = 1.15; p.kneeN = 1.7; p.hipF = 0.9; p.kneeF = 1.6;
      p.shN = 0.7; p.elN = 0.4; p.shF = 0.3; p.elF = 0.5;
      break;
    case 'skid':
      p.lean = -0.22;
      p.hipN = 0.65; p.kneeN = 0.15; p.hipF = -0.3; p.kneeF = 0.9;
      p.shN = -0.9; p.elN = 0.4; p.shF = 0.9; p.elF = 0.6;
      p.headTilt = -0.06;
      break;
    case 'cheer': {
      const w = Math.sin(t * 9);
      p.lean = -0.04;
      p.hipN = 0.05; p.hipF = -0.05;
      p.shN = 1.15 + 0.12 * w; p.elN = 1.55; p.fistN = 1;
      p.shF = 0.25; p.elF = 1.2; p.fistF = 1;
      p.headTilt = -0.1;
      break;
    }
    case 'hot': {
      const w = Math.sin(t * 22);
      p.lean = 0.05;
      p.hipN = 0.25 * w; p.kneeN = 0.5 + 0.3 * w; p.hipF = -0.25 * w; p.kneeF = 0.5 - 0.3 * w;
      p.shN = 1.1 + 0.45 * w; p.elN = 0.5; p.shF = -0.8 - 0.45 * w; p.elF = 0.5;
      p.headTilt = 0.05 * w;
      break;
    }
    // -- Story poses (P-126, cutscenes). Props are drawn by the scene at kabirHand(). --
    case 'kneel': {   // planting: far knee on the ground, near hand pressing the soil
      const b = Math.sin(t * 2.1);
      p.lean = 0.42; p.sq = 1;
      p.hipN = 1.45; p.kneeN = 1.45; p.hipF = -0.05; p.kneeF = 1.62;
      p.shN = 0.95 + 0.05 * b; p.elN = 0.25; p.shF = 0.55; p.elF = 0.5;
      p.headTilt = 0.18;
      break;
    }
    case 'point': {   // arm straight out ahead, a little down
      const b = Math.sin(t * 2.1);
      p.lean = 0.05; p.lift = 1.5 * b;
      p.hipN = 0.06; p.hipF = -0.08;
      p.shN = 1.35; p.elN = 0.06; p.shF = -0.1; p.elF = 0.2;
      p.headTilt = 0.04;
      break;
    }
    case 'holdUp': {  // something held up at shoulder height in the near fist
      const b = Math.sin(t * 2.1);
      p.lean = -0.04; p.lift = 1.5 * b;
      p.hipN = 0.05; p.hipF = -0.06;
      p.shN = 0.95; p.elN = 1.55 + 0.04 * b; p.fistN = 1; p.shF = 0.1; p.elF = 0.3;
      p.headTilt = -0.06;
      break;
    }
    case 'watch': {   // still, hands together in front, head up a little
      const b = Math.sin(t * 1.6);
      p.lean = -0.03; p.lift = 1.5 * b;
      p.hipN = 0.03; p.hipF = -0.05;
      p.shN = 0.35; p.elN = 0.9; p.shF = 0.3; p.elF = 0.95;
      p.headTilt = -0.1 + 0.015 * b;
      break;
    }
    case 'sit':       // on a low seat: thighs level, shins down (the scene draws the seat)
    case 'write': {   // sit + near hand on the table, moving a little
      const w = name === 'write' ? Math.sin(t * 7) : 0;
      p.lean = name === 'write' ? 0.3 : 0.05;
      p.hipN = 1.5; p.kneeN = 1.5; p.hipF = 1.42; p.kneeF = 1.42;
      p.shN = name === 'write' ? 1.0 + 0.05 * w : 0.55; p.elN = name === 'write' ? 0.85 : 1.1;
      p.shF = name === 'write' ? 0.75 : 0.5; p.elF = name === 'write' ? 0.9 : 1.0;
      p.fistN = name === 'write' ? 1 : 0;
      p.headTilt = name === 'write' ? 0.22 : 0;
      break;
    }
    // -- Game poses (P-120 Light Till Dawn, additive). --
    case 'climb': {   // on a ladder, seen side-on: hands up on the rungs, knees lifting in turn
      const ph = t * TAU * 1.6 * (o.speed ?? 1);
      const s = Math.sin(ph);
      p.lean = 0.12;
      p.hipN = 0.75 + 0.45 * s; p.kneeN = 1.1 + 0.45 * s;
      p.hipF = 0.75 - 0.45 * s; p.kneeF = 1.1 - 0.45 * s;
      p.shN = 2.35 - 0.3 * s; p.elN = 0.35; p.shF = 2.35 + 0.3 * s; p.elF = 0.35;
      p.fistN = 1; p.fistF = 1;
      p.headTilt = -0.12;
      break;
    }
    case 'carry': {   // both arms forward at the chest, holding something; legs walk when o.speed > 0
      const sp = o.speed ?? 0;
      const ph = t * TAU * (1.3 + sp * 0.8);
      const s = Math.sin(ph), cs = Math.cos(ph);
      const A = 0.32 * sp;
      p.lean = 0.06 + 0.05 * sp;
      p.hipN = A * s + 0.04; p.hipF = -A * s - 0.04;
      p.kneeN = 0.1 + 0.8 * sp * Math.max(0, cs); p.kneeF = 0.1 + 0.8 * sp * Math.max(0, -cs);
      p.shN = 0.75 + 0.03 * s; p.elN = 1.05; p.shF = 0.7 - 0.03 * s; p.elF = 1.1;
      p.fistN = 1; p.fistF = 1;
      p.lift = sp > 0 ? 2.5 * Math.abs(s) : 1.5 * Math.sin(t * 2.1);
      break;
    }
    case 'crank': {   // seated on a bicycle saddle, pedalling (o.speed 0..1 sets the cadence)
      const ph = t * TAU * (0.4 + 1.6 * (o.speed ?? 0.5));
      const s = Math.sin(ph);
      p.lean = 0.38;
      p.hipN = 1.25 + 0.42 * s; p.kneeN = 1.35 + 0.5 * Math.cos(ph);
      p.hipF = 1.25 - 0.42 * s; p.kneeF = 1.35 - 0.5 * Math.cos(ph);
      p.shN = 1.25; p.elN = 0.35; p.shF = 1.2; p.elF = 0.4;
      p.fistN = 1; p.fistF = 1;
      p.headTilt = -0.1 + 0.02 * s;
      break;
    }
    default: {   // stand: breathing
      const b = Math.sin(t * 2.1);
      p.shN = 0.04 * b; p.shF = -0.03 * b; p.elN = 0.12; p.elF = 0.18;
      p.hipN = 0.04; p.hipF = -0.06;
      p.lift = 2 * b;
      p.headTilt = 0.015 * b;
    }
  }
  return p;
}

export function blendPose(a, b, k) {
  const r = {};
  for (const f in BASE) r[f] = a[f] + (b[f] - a[f]) * k;
  return r;
}

// -- Forward kinematics (feet), rig units, hip at the origin ------------------------------

function rot([x, y], a) { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; }
function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
function sc(a, k) { return [a[0] * k, a[1] * k]; }

function legPoints(hip, knee, ox) {
  const T = PARTS.thigh, S = PARTS.shin;
  const kneeAt = add([ox, 0], rot(sc(sub(T.end, T.top), T.k), -hip));
  const a = -hip + knee;
  return [S.heel, S.toe].map((pt) => add(kneeAt, rot(sc(sub(pt, S.top), S.k), a)));
}
/** Lowest sole point below the hip for a pose (rig units). */
function soleDepth(p) {
  let m = -Infinity;
  legPoints(p.hipN, p.kneeN, 0).concat(legPoints(p.hipF, p.kneeF, FAR_X)).forEach((q) => { m = Math.max(m, q[1]); });
  return m;
}
const STAND_DEPTH = () => soleDepth(BASE);

/**
 * The near hand, as an offset in px from the feet point given to drawKabirBody with the same
 * h, pose and o (face, ground). For props (orb, bottle, Lens) the scene draws in his hand.
 */
export function kabirHand(pose, h, o = {}) {
  const p = pose || kabirPose('stand');
  const k = h / FIG_H;
  const depth = o.ground === false ? STAND_DEPTH() : soleDepth(p);
  const T = PARTS.torso, U = PARTS.upperarm;
  const sh = rot(sc(sub(T.shoulder, T.hip), T.k), p.lean);
  const el = add(sh, rot(sc(sub(U.end, U.top), U.k), -p.shN));
  const fa = PARTS[p.fistN > 0.5 ? 'forearm-fist' : 'forearm-open'];
  const len = (p.fistN > 0.5 ? 158 : 170) / BAKE * fa.k - fa.top[1] * fa.k - 6;
  const hand = add(el, rot([0, len], -p.shN - p.elN));
  const f = o.face || 1;
  return { x: hand[0] * k * f / Math.sqrt(p.sq), y: (hand[1] - depth - p.lift) * k * p.sq };
}

// -- Drawing ---------------------------------------------------------------------------

function part(ctx, name, piv, far, col) {
  const P = PARTS[name];
  const img = far ? shadedCopy(name, col) : imgs.get(name);
  if (!img) return;
  const w = (img.naturalWidth || img.width) / BAKE * P.k, h = (img.naturalHeight || img.height) / BAKE * P.k;
  ctx.drawImage(img, -piv[0] * P.k, -piv[1] * P.k, w, h);
}

function drawLeg(ctx, hip, knee, ox, far, col) {
  const T = PARTS.thigh, S = PARTS.shin;
  ctx.save();
  ctx.translate(ox, 0);
  ctx.rotate(-hip);
  ctx.save();
  const kn = sc(sub(T.end, T.top), T.k);
  ctx.translate(kn[0], kn[1]);
  ctx.rotate(knee);
  part(ctx, 'shin', S.top, far, col);
  ctx.restore();
  part(ctx, 'thigh', T.top, far, col);
  ctx.restore();
}

function drawArm(ctx, at, sh, el, fist, far, col) {
  const U = PARTS.upperarm;
  ctx.save();
  ctx.translate(at[0], at[1]);
  ctx.rotate(-sh);
  ctx.save();
  const e = sc(sub(U.end, U.top), U.k);
  ctx.translate(e[0], e[1]);
  ctx.rotate(-el);
  const fa = fist > 0.5 ? 'forearm-fist' : 'forearm-open';
  part(ctx, fa, PARTS[fa].top, far, col);
  ctx.restore();
  part(ctx, 'upperarm', U.top, far, col);
  ctx.restore();
}

/**
 * Kabir, whole and side-on, feet on (x, y), h px tall standing (head top to sole).
 * pose from kabirPose()/blendPose(). o.face: 1 faces right (default), -1 left.
 * o.expr: one of KABIR_EXPRESSIONS (default 'neutral', which blinks now and then from o.t;
 * o.blink: false stops that). The owner's front-view mood portraits are not used on the body.
 * o.ground: false keeps the hip where the
 * standing pose puts it (in the air); default true lifts or lowers the body so the lowest
 * sole touches y.
 */
export function drawKabirBody(ctx, c, x, y, h, pose, o = {}) {
  if (!kabirBodyReady()) {
    if (state !== 'done' && ctx && ctx.canvas) waiting.add(ctx.canvas);
    return false;
  }
  const p = pose || kabirPose('stand');
  const k = h / FIG_H;
  const col = darken(mix(c.flame, c.waste, 0.5), 0.72);
  const depth = o.ground === false ? STAND_DEPTH() : soleDepth(p);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * (o.face || 1), k);
  ctx.scale(1 / Math.sqrt(p.sq), p.sq);
  ctx.translate(0, -depth - p.lift);
  // Back to front: far arm, far leg, near leg, head, torso, near arm. The head goes behind the
  // torso so the shirt collar covers the cut end of its neck (the torso's own neck stub is
  // erased by rig/cut steps: torso-nostub).
  const T = PARTS.torso;
  const sh = rot(sc(sub(T.shoulder, T.hip), T.k), p.lean);
  const nk = rot(sc(sub(T.neck, T.hip), T.k), p.lean);
  drawArm(ctx, add(sh, [FAR_X, 0]), p.shF, p.elF, p.fistF, true, col);
  drawLeg(ctx, p.hipF, p.kneeF, FAR_X, true, col);
  drawLeg(ctx, p.hipN, p.kneeN, 0, false, col);
  // A raised near arm goes behind the head, so it never covers his face.
  const armUp = p.shN > ARM_UP;
  if (armUp) drawArm(ctx, sh, p.shN, p.elN, p.fistN, false, col);
  ctx.save();
  ctx.translate(nk[0], nk[1]);
  ctx.rotate(p.lean * 0.5 + p.headTilt);
  let ex = KABIR_EXPRESSIONS.includes(o.expr) ? o.expr : 'neutral';
  // A blink now and then on the neutral face (0.12 s every 3.7 s), unless o.blink === false.
  if (ex === 'neutral' && o.blink !== false && ((o.t || 0) % 3.7) > 3.58) ex = 'blink';
  part(ctx, 'head-' + ex, HEAD.neck, false, col);
  ctx.restore();
  ctx.save();
  ctx.rotate(p.lean);
  part(ctx, 'torso', T.hip, false, col);
  ctx.restore();
  if (!armUp) drawArm(ctx, sh, p.shN, p.elN, p.fistN, false, col);
  ctx.restore();
  return true;
}
