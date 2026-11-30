/**
 * ElectronKit - the L05-06-02 helper: the cell's open room, a glucose chain
 * whose carbons wear their Book III.3 oxidation numbers, the electron carrier
 * drawn as a bucket with a nucleotide handle, the Hill that glucose's carbon,
 * NADH and oxygen stand on, and the three models the folder's scenes drive
 * (the strip, the three hand-on attempts, the no-carrier world).
 *
 * Not a scene: nothing here is a scene class. The observe bench, the labelled
 * explainer and the no-carrier what-if all draw from here, so the carrier looks
 * the same in all three.
 *
 * Numbers (this folder's own; logged in GENERATION-LOG.md):
 *   - glucose's carbons, open chain: C1 +1, C2..C5 0, C6 -1.
 *   - a stripped pair of electrons raises a carbon's score by 2: C2 0 -> +2.
 *   - reduction potentials, used only as heights on the Hill, in volts:
 *       water/H2 -0.83, glucose's carbon -0.40, NAD+/NADH -0.32, O2/H2O +0.82.
 *     The Hill is drawn to that scale, so the fall from carbon to carrier is a
 *     short step and the fall from carrier to oxygen is 1.14 V: the long one.
 *   - no-carrier world: the slide's own drop of about seven coins; one wheel
 *     catches one coin and the other six become heat, about 4.8 K each in the
 *     cytosol, so a one-drop cell goes 37 -> 66 degrees C. With a carrier the
 *     same fall arrives in five pieces, three coins land, four go as heat
 *     spread thin, and the cell stays at 37.
 */
import {
  W, H, alpha, mix, darken, lighten, font, rr, ellipse, blob, pill,
  drawWall, mulberry32, outBack,
} from '../shared/StoryKit.js';
import { Track } from '../shared/HillKit.js';

export * from '../shared/StoryKit.js';

/**
 * Glyphs built from code points, so this file stays pure ASCII while the canvas
 * still gets the real characters (a write tool turns \\u escapes into the glyph
 * itself, which the folder's ASCII check then rejects).
 */
export const G = {
  times: String.fromCharCode(215),    // multiplication sign
  degree: String.fromCharCode(176),   // degree sign
  arrow: String.fromCharCode(8594),   // right arrow
  dot: String.fromCharCode(183),      // middle dot
  minus: String.fromCharCode(8722),   // minus sign
  tick: String.fromCharCode(10003),   // check mark
  cross: String.fromCharCode(10007),  // ballot x
  up: String.fromCharCode(8593),      // up arrow
  down: String.fromCharCode(8595),    // down arrow
};

// -- Layout (design space 680 x 520) --------------------------------------------

export const L = {
  chainX: 64, chainY: 96, chainStep: 54, chainR: 14, chainZig: 16,
  // the Hill, drawn to scale in volts: y = hillY(v)
  pxPerV: 120, o2Y: 448, hillX0: 54, hillX1: 660,
  // the strip: where the carrier waits, and where it docks beside the carbon
  wait: { x: 578, y: 150 },
  dock: { x: 162, y: 166 },
  // the score plate, on its leader above the watched carbon
  plate: { x: 0, y: 52 },
  // the running record, a row of chips under the bench
  recY: 210,
  // the bottom hint strip
  hintY: 506,
};

export const PULL = {
  water: { v: -0.83, name: 'water', col: 'water' },
  carbon: { v: -0.40, name: 'glucose carbon', col: 'waste' },
  nadh: { v: -0.32, name: 'NADH', col: 's4' },
  oxygen: { v: 0.82, name: 'oxygen', col: 's1' },
};
export const NADH_V = PULL.nadh.v;
export const O2_V = PULL.oxygen.v;
export const NADH_ABOVE_O2 = O2_V - NADH_V;      // 1.14 V

/** Hill y for a potential. 0.82 V (oxygen) sits at the foot of the slope. */
export function hillY(v) {
  return L.o2Y - (O2_V - v) * L.pxPerV;
}
export const HILL_NADH_Y = hillY(NADH_V);
export const HILL_CARBON_Y = hillY(PULL.carbon.v);
export const HILL_O2_Y = hillY(O2_V);
export const HILL_WATER_Y = hillY(PULL.water.v);

/**
 * The Hill's six handles. Track spaces them evenly, so the stations are placed
 * ON the handles: a station drawn anywhere else would float off the land.
 * Handle 0 and 5 are the volt ends; 1..4 are water, glucose's carbon, the
 * carrier and oxygen.
 */
export const HILL_H = [-1.05, PULL.water.v, PULL.carbon.v, NADH_V, O2_V, 0.95];
export const HILL_X0 = 54, HILL_X1 = 660;
const HDX = (HILL_X1 - HILL_X0) / (HILL_H.length - 1);
export const HILL_X = {
  x0: HILL_X0, x1: HILL_X1,
  water: HILL_X0 + HDX, carbon: HILL_X0 + 2 * HDX, nadh: HILL_X0 + 3 * HDX, oxygen: HILL_X0 + 4 * HDX,
  stair0: HILL_X0 + 3.3 * HDX, stairN: HILL_X0 + 4.0 * HDX,
};
export const STEPS = 5;               // the staircase between NADH and oxygen

/** Glucose's six carbons, open chain, with their Book III.3 scores. */
export const CARBONS = [
  { id: 'C1', ox: 1 }, { id: 'C2', ox: 0 }, { id: 'C3', ox: 0 },
  { id: 'C4', ox: 0 }, { id: 'C5', ox: 0 }, { id: 'C6', ox: -1 },
];
export const WATCH = 1;               // C2: the carbon this lesson strips
export const SCORE_BEFORE = 0;
export const SCORE_AFTER = 2;         // a pair of electrons gone: the score rises by 2

// -- Backdrop -------------------------------------------------------------------

/**
 * The cell's open room: a warm lit wall, one big cell bubble with a lit upper
 * membrane and a cushion under it, and slow drifting motes. Not a bare void,
 * and not a kitchen: the wall is the room, the bubble is the cell, the Hill
 * sits inside it.
 */
export function drawRoom(ctx, c, t) {
  ctx.fillStyle = mix(c.bgDeep, c.s2, 0.05);
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = alpha(c.s2, 0.1);
  for (let row = 0; row * 34 < H; row++) {
    for (let col = 0; col * 34 < W + 34; col++) {
      const x = col * 34 + (row % 2) * 17, y = row * 34 + 10;
      ctx.beginPath();
      ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 5, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  const cx = W / 2, cy = 264, rx = 332, ry = 250;
  blob(ctx, cx, cy + 8, rx, ry, 9, 0.012, 0);
  ctx.fillStyle = alpha(c.bgDeep, 0.45);
  ctx.fill();
  blob(ctx, cx, cy, rx, ry, 9, 0.012, 0);
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.09);
  ctx.fill();
  // the lit upper membrane and the dimmer lower one
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.02, Math.PI * 1.82);
  ctx.strokeStyle = alpha(lighten(c.s1, 0.4), 0.6);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 7, ry - 7, 0, Math.PI * 0.14, Math.PI * 0.86);
  ctx.strokeStyle = alpha(c.s1, 0.28);
  ctx.lineWidth = 3;
  ctx.stroke();
  // a soft warm pool of light from the top left
  ellipse(ctx, 130, 20, 380, 190, -0.22);
  ctx.fillStyle = alpha(c.warning, 0.032);
  ctx.fill();
  const rnd = mulberry32(41);
  for (let i = 0; i < 34; i++) {
    const bx = 26 + rnd() * (W - 52), by = 26 + rnd() * (H - 52);
    const a = rnd() * Math.PI * 2, sp = 4 + rnd() * 7;
    const x = bx + Math.cos(a + t * 0.11) * sp, y = by + Math.sin(a * 1.3 + t * 0.09) * sp;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + rnd() * 2.2, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.glass, 0.16 + 0.12 * rnd());
    ctx.fill();
  }
}

// -- Atoms ----------------------------------------------------------------------

/** One carbon as a round character: flat fill, cushion, highlight, eyes. */
export function drawCarbon(ctx, c, x, y, r, t, o = {}) {
  const col = o.col ?? c.waste;
  const hot = o.hot ?? 0;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.12, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = hot ? mix(col, c.warning, 0.45) : col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (o.face !== false) {
    const ink = darken(col, 0.72);
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.32, y - r * 0.04, r * 0.12, r * 0.16);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    if (o.mood === 'flat') { ctx.moveTo(x - r * 0.24, y + r * 0.34); ctx.lineTo(x + r * 0.24, y + r * 0.34); }
    else ctx.arc(x, y + r * 0.28, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** An oxygen as a smaller red ball. */
export function drawOxygen(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.12, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s6, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.s6;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.32, r * 0.18, -0.5);
  ctx.fillStyle = lighten(c.s6, 0.5);
  ctx.fill();
}

/** An electron: a blue dot with a shine and a minus mark. */
export function drawElectron(ctx, c, x, y, r, t = 0, o = {}) {
  const col = o.col ?? c.s1;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.14, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.32, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  if (o.mark !== false) {
    ctx.beginPath();
    ctx.moveTo(x - r * 0.38, y + r * 0.32);
    ctx.lineTo(x + r * 0.38, y + r * 0.32);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A hydrogen ion: a pale dot with a plus mark. */
export function drawProton(ctx, c, x, y, r) {
  const col = c.glass;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.14, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.38, y + r * 0.3);
  ctx.lineTo(x + r * 0.38, y + r * 0.3);
  ctx.moveTo(x, y - r * 0.1);
  ctx.lineTo(x, y + r * 0.7);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// -- The glucose chain ----------------------------------------------------------

/** Chain point i in design coordinates. */
export function chainPt(i) {
  return {
    x: L.chainX + i * L.chainStep,
    y: L.chainY + (i % 2 ? L.chainZig : -L.chainZig),
  };
}

/**
 * The glucose chain: a zig-zag of six carbons with the oxygens that hold their
 * scores. o: { watch, hot (0..1), t, scores }
 */
export function drawChain(ctx, c, o = {}) {
  const n = CARBONS.length;
  const pts = CARBONS.map((k, i) => chainPt(i));
  ctx.strokeStyle = alpha(c.labelMuted, 0.6);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < n - 1; i++) { ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i + 1].x, pts[i + 1].y); }
  ctx.stroke();
  // the oxygens that hold the carbons' scores: C1's is out to the left, the
  // rest hang below, each on a short bond
  ctx.strokeStyle = alpha(c.labelMuted, 0.5);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y - L.chainR + 2);
  ctx.lineTo(pts[0].x, pts[0].y - 24);
  ctx.stroke();
  drawOxygen(ctx, c, pts[0].x, pts[0].y - 30, 8);
  for (let i = 1; i < n; i++) {
    const oy = pts[i].y + 30;
    ctx.strokeStyle = alpha(c.labelMuted, 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pts[i].x, pts[i].y + L.chainR - 2);
    ctx.lineTo(pts[i].x, oy - 7);
    ctx.stroke();
    drawOxygen(ctx, c, pts[i].x, oy, 8);
  }
  pts.forEach((p, i) => {
    const watched = i === (o.watch ?? WATCH);
    if (watched && (o.hot ?? 0) > 0.02) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, L.chainR + 9, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.accent, 0.45 + 0.4 * (o.hot ?? 0));
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawCarbon(ctx, c, p.x, p.y, L.chainR, o.t ?? 0, {
      col: mix(c.waste, c.labelMuted, 0.25),
      hot: watched ? o.hot ?? 0 : 0,
      mood: watched && (o.hot ?? 0) > 0.5 ? 'flat' : 'happy',
    });
  });
  return pts;
}

/**
 * A rounded-rect path built from moves and curves, so the draw-call recorder
 * does not read it as a panel. Used for cushions and lifts, which must never
 * be mistaken for the box a label sits in.
 */
export function softRR(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.lineTo(x + w - k, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + k);
  ctx.lineTo(x + w, y + h - k);
  ctx.quadraticCurveTo(x + w, y + h, x + w - k, y + h);
  ctx.lineTo(x + k, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - k);
  ctx.lineTo(x, y + k);
  ctx.quadraticCurveTo(x, y, x + k, y);
  ctx.closePath();
}

/**
 * The score plate: a rounded square with the carbon's number, big. The plate
 * is a real roundRect so the checker pairs the number with it, and the cushion
 * under it is a soft path so it is never read as the number's box.
 */
export function drawScore(ctx, c, x, y, v, o = {}) {
  const bg = o.bg ?? (v > 0 ? c.s6 : c.labelMuted);
  // alpha only: a scale at a fixed spot leaves a stale smaller plate behind
  // and the legibility checker then reads the number as overflowing it
  const k = 1;
  const s = 34, r = 10;
  ctx.save();
  if (o.pop) ctx.globalAlpha *= o.pop.alpha ?? 1;
  softRR(ctx, x - s / 2, y - s / 2 + 3 * k, s, s, r);
  ctx.fillStyle = darken(bg, 0.35);
  ctx.fill();
  rr(ctx, x - s / 2, y - s / 2, s, s, r);
  ctx.fillStyle = bg;
  ctx.fill();
  rr(ctx, x - s / 2 + 3, y - s / 2 + 3, s - 6, 5, 2.5);
  ctx.fillStyle = lighten(bg, 0.35);
  ctx.fill();
  ctx.fillStyle = c.bgDeep;
  ctx.font = font(c, 800, v > 0 ? 18 : 17, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((v > 0 ? '+' : v < 0 ? G.minus : '') + Math.abs(v), x, y + 1);
  ctx.restore();
}

// -- The carrier: a bucket with a nucleotide handle ----------------------------

/** Where the ring sits on a bucket drawn at scale s, so a scene can aim at it. */
export function bucketRing(s = 1) {
  return { x: 26 * s, y: -24 * s, r: 15 * s };
}

/**
 * The carrier. o: { n (0..2 electrons), proton, face, label, charge, bob,
 * flip, mood, col, ghost }. Empty it is NAD+ with a plus charge; full it is
 * NADH. The bucket is the two joined nucleotides; the ring on the handle end
 * is the part that holds the two electrons and the hydrogen.
 */
export function drawBucket(ctx, c, x, y, s, t, o = {}) {
  const n = o.n ?? 0;
  const bob = o.bob ? Math.sin(t * 2.1) * 3 : 0;
  const col = o.col ?? c.s4;
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-26, -14);
    ctx.lineTo(26, -14);
    ctx.lineTo(19, 30);
    ctx.quadraticCurveTo(18, 36, 12, 36);
    ctx.lineTo(-12, 36);
    ctx.quadraticCurveTo(-18, 36, -19, 30);
    ctx.closePath();
  };
  ctx.save();
  if (o.ghost) ctx.globalAlpha *= 0.3;
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  if (o.flip) ctx.scale(-1, 1);
  // handle: the two nucleotides joined by their phosphates
  const hy = -30;
  ctx.strokeStyle = darken(col, 0.28);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -14);
  ctx.lineTo(-6, hy + 6);
  ctx.lineTo(20, hy + 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(6, hy + 6, 5, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  // the ring that holds the pair
  const rx = 26, ry = hy + 6;
  ctx.beginPath();
  ctx.arc(rx, ry, 15, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(rx, ry, 15, 0, Math.PI * 2);
  ctx.fillStyle = n ? mix(col, c.s1, 0.32) : col;
  ctx.fill();
  ctx.strokeStyle = lighten(col, 0.28);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  for (let i = 0; i < n; i++) drawElectron(ctx, c, rx - 6 + i * 12, ry - 1, 4.6, t, { mark: false });
  if (o.proton) drawProton(ctx, c, rx, ry + 11, 4);
  // bucket body: cushion then flat fill
  ctx.save();
  ctx.translate(0, 4);
  body();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.restore();
  body();
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, -26, -17, 52, 9, 4);
  ctx.fillStyle = lighten(col, 0.4);
  ctx.fill();
  ellipse(ctx, -12, 8, 5, 12, 0.16);
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.65);
  ctx.fill();
  if (o.face !== false) {
    const ink = darken(col, 0.72);
    for (const sgn of [-1, 1]) {
      ellipse(ctx, sgn * 8, 2, 3.2, 4.2);
      ctx.fillStyle = ink;
      ctx.fill();
    }
    ctx.beginPath();
    if (o.mood === 'happy') ctx.arc(0, 8, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (o.mood === 'sad') ctx.arc(0, 18, 6, 1.15 * Math.PI, 1.85 * Math.PI);
    else { ctx.moveTo(-5, 11); ctx.lineTo(5, 11); }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
  if (o.label !== false) {
    pill(ctx, c, o.label ?? (n ? 'NADH' : 'NAD+'), x, y + bob + 54 * s, { bg: n ? c.s4 : c.s5, size: 15 });
  }
  if (n === 0 && o.charge !== false) pill(ctx, c, '+', x + 48 * s, y + bob + 4 * s, { bg: c.s6, size: 15 });
}

// -- The Hill -------------------------------------------------------------------

/**
 * The Hill's profile, as the six handles the drawn line passes through: the
 * two volt ends, the water pool, glucose's carbon, the carrier and oxygen.
 * The land between the carbon and the carrier is almost flat, and that is the
 * point: 0.08 V against the 1.14 V still to run.
 */
let _track = null;
export function hillTrack() {
  if (!_track) _track = new Track(L.hillX0, L.hillX1, HILL_H.map(hillY));
  return _track;
}

/**
 * The Hill, drawn to scale in volts: the land through the handles, the datum at
 * 0 V, the four stations, and the staircase of rungs lying on the land between
 * the carrier and oxygen. o: { t, live, big, nadhThing, nadhTag, nadhN, lit }
 */
export function drawHill(ctx, c, o = {}) {
  const tr = hillTrack();
  const yA = tr.y(L.hillX0), yB = tr.y(L.hillX1);
  ctx.beginPath();
  ctx.moveTo(L.hillX0, yA - 30);
  for (let x = L.hillX0; x <= L.hillX1; x += 4) ctx.lineTo(x, tr.y(x));
  ctx.lineTo(L.hillX1, H);
  ctx.lineTo(L.hillX0, H);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgDeep, c.s3, 0.16);
  ctx.fill();
  ctx.strokeStyle = c.s3;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let x = L.hillX0; x <= L.hillX1; x += 4) {
    if (x === L.hillX0) ctx.moveTo(x, tr.y(x));
    else ctx.lineTo(x, tr.y(x));
  }
  ctx.stroke();
  if (o.big) {
    // the long fall, from the carrier's own height down to oxygen
    ctx.strokeStyle = c.s1;
    ctx.lineWidth = 9;
    ctx.beginPath();
    for (let x = HILL_X.nadh; x <= L.hillX1; x += 4) {
      if (x === HILL_X.nadh) ctx.moveTo(x, tr.y(x));
      else ctx.lineTo(x, tr.y(x));
    }
    ctx.stroke();
  }
  // the 0 V datum
  ctx.strokeStyle = alpha(c.labelMuted, 0.45);
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(8, hillY(0));
  ctx.lineTo(L.hillX1, hillY(0));
  ctx.stroke();
  ctx.setLineDash([]);
  if (o.stair !== false) drawStaircase(ctx, c, o);
  const skip = o.skip ?? [];
  if (!skip.includes('water')) {
    station(ctx, c, HILL_X.water, tr.y(HILL_X.water), 'water', c.water, o.t ?? 0, o.live?.water, 'drop');
  }
  if (!skip.includes('carbon')) {
    station(ctx, c, HILL_X.carbon, tr.y(HILL_X.carbon), 'carbon', c.waste, o.t ?? 0, o.live?.carbon, 'carbon');
  }
  if (o.nadhThing !== false) {
    station(ctx, c, HILL_X.nadh, tr.y(HILL_X.nadh), o.nadhTag === false ? '' : (o.nadhTag ?? 'NADH'), c.s4,
      o.t ?? 0, o.live?.nadh, 'bucket', o.nadhN ?? 2);
  }
  if (!skip.includes('oxygen')) {
    station(ctx, c, HILL_X.oxygen, tr.y(HILL_X.oxygen), 'oxygen', c.s1, o.t ?? 0, o.live?.oxygen, 'O2');
  }
  // the volt ruler, in the left margin
  for (const v of [1, 0, -1]) {
    const ry = hillY(v);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${v > 0 ? '+' : v < 0 ? G.minus : ''}${Math.abs(v)} V`, 8, ry);
    ctx.strokeStyle = alpha(c.labelMuted, 0.3);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(42, ry);
    ctx.lineTo(52, ry);
    ctx.stroke();
  }
}

/** One station: a thing on the slope, its name chip under it, its potential. */
function station(ctx, c, x, y, name, col, t, tone, kind, n) {
  const live = !!tone;
  const toneCol = tone === 'good' ? c.good : tone === 'bad' ? c.bad : c.labelMuted;
  const hot = live ? 0.5 + 0.5 * Math.sin(t * 5) : 0;
  if (kind === 'O2') {
    drawOxygen(ctx, c, x, y - 12, 12);
    drawOxygen(ctx, c, x + 20, y - 26, 9);
  } else if (kind === 'carbon') {
    drawCarbon(ctx, c, x, y - 13, 13, t, { col, face: false, mood: live ? 'happy' : 'flat' });
  } else if (kind === 'bucket') {
    drawBucket(ctx, c, x, y - 22, 0.55, t, {
      n: n ?? 2, label: false, charge: false, face: false, bob: !!live,
    });
  } else if (kind === 'drop') {
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 20, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y - 5, 20, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  if (name) {
    pill(ctx, c, name, x, y + 27, {
      bg: live ? mix(toneCol, c.label, 0.2 * hot) : c.labelMuted, size: 14,
    });
  }
}

/** The staircase: five rungs lying on the land between carrier and oxygen. */
export function drawStaircase(ctx, c, o = {}) {
  const tr = hillTrack();
  const xa = HILL_X.stair0, xb = HILL_X.stairN;
  const col = o.stairCol ?? c.warning;
  for (let i = 0; i < STEPS; i++) {
    const sx = xa + (xb - xa) * (i / STEPS);
    const ex = xa + (xb - xa) * ((i + 1) / STEPS);
    const lit = o.lit != null && i <= o.lit;
    ctx.strokeStyle = lit ? col : mix(col, c.bgSurface, 0.42);
    ctx.lineWidth = lit ? 4 : 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, tr.y(sx) - 15);
    ctx.lineTo(ex - 2, tr.y(ex) - 15);
    ctx.stroke();
  }
  if (o.tag !== false) {
    pill(ctx, c, 'the staircase', xa + 4, tr.y(xa) + 58, { bg: c.labelMuted, size: 14 });
  }
}

/** Which staircase rung a design-space point is over, or -1. */
export function stairHit(p) {
  if (p.x < HILL_X.stair0 - 24 || p.x > HILL_X.stairN + 24) return -1;
  if (p.y < hillTrack().y(p.x) - 70 || p.y > hillTrack().y(p.x) + 30) return -1;
  const u = (p.x - HILL_X.stair0) / (HILL_X.stairN - HILL_X.stair0);
  return Math.max(0, Math.min(STEPS - 1, Math.floor(u * STEPS)));
}

// -- The three hand-on attempts (the observe scene's last beat) -----------------

export const TRIES = {
  water: {
    id: 'water', label: 'into water', dur: 1.6, reach: 0.34, out: 'shrug',
    verdict: 'water is not a better puller: they stay', tone: 'muted',
  },
  oxygen: {
    id: 'oxygen', label: 'into oxygen', dur: 1.8, reach: 0.94, out: 'bounce',
    verdict: 'not face to face: a seven-coin drop', tone: 'bad',
  },
  step: {
    id: 'step', label: 'down one step', dur: 1.5, reach: 1, out: 'go',
    verdict: 'one small step down: the staircase takes them', tone: 'good',
  },
};

/** The three attempts, in the order the slide names them. */
export const TRIES_ORDER = ['water', 'oxygen', 'step'];

// -- Model 1: the strip ---------------------------------------------------------

const S_IDLE = 0, S_DOCK = 1, S_TAKE = 2, S_SCORE = 3, S_LEAVE = 4, S_WALK = 5, S_PARK = 6;
const DOCK_S = 1.3, TAKE_S = 1.6, SCORE_S = 0.7, LEAVE_S = 1.2, WALK_S = 1.9;
export const STRIP_S = DOCK_S + TAKE_S + SCORE_S + LEAVE_S + WALK_S;

/** ease helpers on raw elapsed time (never on an eased value reaching 1) */
const ease = (t, dur) => Math.max(0, Math.min(1, t / dur));
const flight = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * u));

/**
 * The strip: a carrier docks beside glucose's C2, takes two electrons and a
 * hydrogen ion, and leaves; C2's score rises by 2; the carrier then walks down
 * the Hill to where the staircase begins. step(d) returns the name of the
 * phase that ended, or null.
 */
export class Strip {
  constructor(watch = WATCH) { this.watch = watch; this.reset(); }

  /** Point the strip at a different carbon of the chain. */
  pick(i) {
    if (this.busy) return false;
    this.watch = i;
    this.reset();
    return true;
  }

  reset() {
    this.phase = S_IDLE;
    this.t = 0;
    this.n = 0;               // electrons in the ring
    this.proton = false;
    this.score = CARBONS[this.watch].ox;
    this.done = false;        // the score has been read after the strip
    this.walked = false;      // the carrier has reached the Hill
    this.x = L.wait.x;
    this.y = L.wait.y;
  }

  get busy() { return this.phase !== S_IDLE && this.phase !== S_PARK; }

  /** Where the carrier is right now, in design coordinates. */
  get pos() { return { x: this.x, y: this.y }; }

  /** How far each free electron has travelled into the ring, 0..1. */
  get takeU() { return ease(this.t, TAKE_S * 0.62); }
  get protonU() { return ease(this.t - TAKE_S * 0.62, TAKE_S * 0.38); }

  run() {
    if (this.busy) return;
    this.reset();
    this.phase = S_DOCK;
    this.t = 0;
  }

  step(d) {
    this.t += d;
    switch (this.phase) {
      case S_DOCK: {
        const u = flight(ease(this.t, DOCK_S));
        this.x = L.wait.x + (L.dock.x - L.wait.x) * u;
        this.y = L.wait.y + (L.dock.y - L.wait.y) * u - Math.sin(u * Math.PI) * 22;
        if (this.t >= DOCK_S) { this.phase = S_TAKE; this.t = 0; return 'dock'; }
        return null;
      }
      case S_TAKE: {
        this.n = this.t >= TAKE_S * 0.62 ? 2 : this.t >= TAKE_S * 0.31 ? 1 : 0;
        this.proton = this.t >= TAKE_S * 0.62 + TAKE_S * 0.19;
        if (this.t >= TAKE_S) { this.phase = S_SCORE; this.t = 0; this.n = 2; this.proton = true; return 'take'; }
        return null;
      }
      case S_SCORE: {
        this.score = CARBONS[this.watch].ox + 2;
        if (this.t >= SCORE_S) { this.phase = S_LEAVE; this.t = 0; this.done = true; return 'score'; }
        return null;
      }
      case S_LEAVE: {
        const u = flight(ease(this.t, LEAVE_S));
        this.x = L.dock.x + (HILL_X.nadh - L.dock.x) * u;
        this.y = L.dock.y + (hillTrack().y(HILL_X.nadh) - 6 - L.dock.y) * u - Math.sin(u * Math.PI) * 16;
        if (this.t >= LEAVE_S) {
          this.x = HILL_X.nadh; this.y = hillTrack().y(HILL_X.nadh) - 6;
          this.phase = S_WALK; this.t = 0; return 'leave';
        }
        return null;
      }
      case S_WALK: {
        // a short settle on the rung, so the arrival reads as an arrival
        this.x = HILL_X.nadh;
        this.y = hillTrack().y(HILL_X.nadh) - 6 - Math.sin(ease(this.t, WALK_S) * Math.PI) * 7;
        if (this.t >= WALK_S) {
          this.x = HILL_X.nadh; this.y = hillTrack().y(HILL_X.nadh) - 6;
          this.phase = S_PARK; this.walked = true; return 'walk';
        }
        return null;
      }
      default: return null;
    }
  }

  /** Put the carrier straight onto the Hill, for a beat reached directly. */
  jumpToParked() {
    this.phase = S_PARK;
    this.t = 0;
    this.n = 2;
    this.proton = true;
    this.score = CARBONS[this.watch].ox + 2;
    this.done = true;
    this.walked = true;
    this.x = HILL_X.nadh;
    this.y = hillTrack().y(HILL_X.nadh) - 6;
  }

  /** The carrier is on the Hill, not at the bench. */
  get onHill() { return this.phase >= S_LEAVE; }
  /** The carrier is parked beside the carbon and the pair is going in. */
  get docked() { return this.phase === S_TAKE || this.phase === S_SCORE; }
  /** The pair is in the ring and C2's score has been read. */
  get full() { return this.phase >= S_SCORE; }
}

// -- Model 2: the three hand-on attempts ---------------------------------------

const T_IDLE = 0, T_GO = 1, T_BACK = 2, T_DONE = 3;

/**
 * One attempt at making the carrier drop its electrons: they move toward the
 * taker, then either stay, bounce back, or go down one step. step(d) returns
 * 'out' when the attempt resolves, 'back' when the bounce has finished.
 */
export class Try {
  constructor() { this.reset(); }

  reset() {
    this.which = null;
    this.phase = T_IDLE;
    this.t = 0;
    this.u = 0;            // 0..1 travel toward the taker
    this.out = null;       // 'stay' | 'bounce' | 'go'
    this.rung = -1;
  }

  get busy() { return this.phase === T_GO || this.phase === T_BACK; }

  start(id, rung = 0) {
    if (this.busy) return;
    this.which = id;
    this.rung = rung;
    this.phase = T_GO;
    this.t = 0;
    this.u = 0;
    this.out = null;
  }

  step(d) {
    const spec = TRIES[this.which];
    if (!spec) return null;
    this.t += d;
    if (this.phase === T_GO) {
      this.u = spec.reach * flight(ease(this.t, spec.dur * 0.55));
      if (this.t >= spec.dur * 0.55) {
        this.out = spec.out;
        this.phase = spec.out === 'go' ? T_DONE : T_BACK;
        this.t = 0;
        return 'out';
      }
    } else if (this.phase === T_BACK) {
      const from = spec.out === 'shrug' ? spec.reach : spec.reach;
      this.u = from * (1 - flight(ease(this.t, spec.dur * 0.45)));
      if (this.t >= spec.dur * 0.45) { this.phase = T_DONE; this.u = 0; return 'back'; }
    }
    return null;
  }

  /** True while the pair is out of the ring, wherever it has got to. */
  get pairOut() { return this.phase === T_GO || this.phase === T_BACK || (this.phase === T_DONE && this.out === 'go'); }
  get resolved() { return this.phase === T_DONE; }
}

// -- Model 3: the no-carrier world ---------------------------------------------

const N_IDLE = 0, N_JAM = 1, N_DIRECT = 2, N_COOL = 3, N_DONE = 4;
const JAM_S = 1.9, DIRECT_S = 3.2, COOL_S = 2.4;
export const NOCAR_S = JAM_S + DIRECT_S + COOL_S;

export const TEMP = { start: 37, hot: 66, jump: 4.833 };   // K per wasted coin: 6 of them take 37 to 66

/**
 * The world with no NAD+ in the cell. With carriers, the electrons come down
 * in small steps and the cell stays cool. Without them, the strip jams, then
 * the alternative runs: the carbon hands its pair straight to oxygen in one
 * drop, one wheel catches one coin and the other six become heat.
 */
export class NoCarrier {
  constructor() { this.carriers = true; this.reset(); }

  reset() {
    this.phase = N_IDLE;
    this.t = 0;
    this.temp = TEMP.start;
    this.caught = 0;
    this.wasted = 0;
    this.spin = 0;
    this.jamU = 0;
    this.dropU = 0;
    this.settled = false;
  }

  get busy() { return this.phase !== N_IDLE && this.phase !== N_DONE; }

  setWorld(on) {
    this.carriers = !on;                 // on = "no NAD+ in the cell"
    this.reset();
  }

  /** 0..1, how far the wheel has turned on the one big drop. */
  get turn() { return this.spin / (Math.PI * 2); }

  step(d) {
    this.t += d;
    if (this.phase === N_IDLE || this.phase === N_DONE) return null;
    if (this.phase === N_JAM) {
      this.jamU = ease(this.t, JAM_S);
      if (this.t >= JAM_S) { this.phase = N_DIRECT; this.t = 0; return 'jam'; }
      return null;
    }
    if (this.phase === N_DIRECT) {
      this.dropU = ease(this.t, DIRECT_S * 0.7);
      this.settle();
      if (this.t >= DIRECT_S) { this.phase = N_COOL; this.t = 0; return 'drop'; }
      return null;
    }
    if (this.phase === N_COOL) {
      this.dropU = 1;
      this.settle();
      if (this.t >= COOL_S) { this.phase = N_DONE; this.settled = true; return 'cool'; }
      return null;
    }
    return null;
  }

  /**
   * The two worlds read off one progress number. Both are the same seven-coin
   * fall: with carriers the pair comes down in five small falls, the wheel turns
   * five times, three coins land, the other four leave as heat in pieces thin
   * enough to be carried off, and the cell stays at 37. Without them there is
   * one fall, the wheel turns once, one coin lands and the other six become
   * heat at once: 37 + 6 x 4.833 = 66.
   */
  settle() {
    const u = Math.max(0, Math.min(1, this.dropU));
    if (this.carriers) {
      this.spin = u * 5 * Math.PI * 2;
      this.caught = Math.min(3, Math.floor(u * 3) + (u > 0.02 ? 1 : 0));
      this.wasted = Math.max(0, (u - 0.1) / 0.9) * 4;
      this.temp = TEMP.start;
    } else {
      this.spin = Math.max(0, u - 0.2) * 1.5 * Math.PI * 2;
      this.caught = u > 0.4 ? 1 : 0;
      this.wasted = Math.max(0, (u - 0.4) / 0.6) * 6;
      this.temp = TEMP.start + this.wasted * TEMP.jump;
    }
  }

  run() {
    if (this.busy) return;
    this.phase = this.carriers ? N_COOL : N_JAM;
    this.t = 0;
  }

  /** Put the world straight at its settled reading, for a beat reached directly. */
  jumpToSettled() {
    this.phase = N_DONE;
    this.t = 0;
    this.dropU = 1;
    this.settled = true;
    this.settle();
  }
}

// -- A waterwheel: one wheel, coins, and the heat they become --------------------

/**
 * The wheel the slide names: a rim, six paddles in it, a hub, and a coin riding
 * in each paddle that has been filled. Drawn as a wheel rather than a cog, so
 * it reads as the thing that catches a fall.
 */
export function drawWheel(ctx, c, x, y, r, spin, o = {}) {
  // the wheel's own timber, a shade off the coins so the coins read on it
  const W = mix(c.wood, c.waste, 0.42);
  const WL = lighten(W, 0.26), WD = darken(W, 0.38);
  ctx.save();
  // the ground shadow, then the rim
  ellipse(ctx, x, y + r + 8, r * 1.05, r * 0.2, 0);
  ctx.fillStyle = alpha(c.bgDeep, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = WD;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = W;
  ctx.fill();
  // paddles and the coins in them, all turning together
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const ca = Math.cos(a), sa = Math.sin(a);
    // the paddle: a flat blade lying along the rim
    ctx.save();
    ctx.rotate(a);
    rr(ctx, r - 20, -13, 20, 26, 5);
    ctx.fillStyle = W;
    ctx.fill();
    rr(ctx, r - 18, -11, 5, 22, 2.5);
    ctx.fillStyle = WL;
    ctx.fill();
    ctx.restore();
    if (o.coins != null && k < o.coins) {
      drawCoin(ctx, c, ca * (r - 10), sa * (r - 10), 9, false);
    }
    // a spoke back to the hub
    ctx.beginPath();
    ctx.moveTo(ca * 6, sa * 6);
    ctx.lineTo(ca * (r - 18), sa * (r - 18));
    ctx.strokeStyle = WD;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
  // the rim ring and the hub
  ctx.beginPath();
  ctx.arc(x, y, r - 1, 0, Math.PI * 2);
  ctx.strokeStyle = WL;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y + 3, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s5, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = c.s5;
  ctx.fill();
  ellipse(ctx, x - r * 0.07, y - r * 0.07, r * 0.07, r * 0.05, -0.5);
  ctx.fillStyle = lighten(c.s5, 0.45);
  ctx.fill();
  ctx.restore();
}

/** An ATP coin: a gold disc with three phosphate dots. */
export function drawCoin(ctx, c, x, y, r, spent = false) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + r * 0.15, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = spent ? mix(c.warning, c.bgSurface, 0.45) : c.warning;
  ctx.fill();
  const n = spent ? 2 : 3;
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.arc(x - r * 0.45 + i * r * 0.45, y, r * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.warning, 0.55);
    ctx.fill();
  }
  ctx.restore();
}

/** A thermometer: the cell's water temperature, from V.4. */
export function drawTemp(ctx, c, x, y, tempC, o = {}) {
  const k = Math.max(0, Math.min(1, (tempC - 30) / 45));
  const hot = tempC >= 60;
  const col = hot ? c.bad : tempC >= 45 ? c.warning : c.good;
  rr(ctx, x - 7, y - 42, 14, 48, 7);
  ctx.fillStyle = c.raised;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  // the 60 degree mark, the line enzymes unfold past
  const y60 = y + 4 - 40 * (30 / 45);
  ctx.beginPath();
  ctx.moveTo(x - 12, y60);
  ctx.lineTo(x - 7, y60);
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const hh = 4 + 34 * k;
  ctx.beginPath();
  ctx.arc(x, y + 8, 9, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = col;
  ctx.fillRect(x - 3, y + 2 - hh, 6, hh);
  if (o.label !== false) {
    pill(ctx, c, `${Math.round(tempC)} ${G.degree}C`, x, y + 30, { bg: col, size: 15 });
  }
}

// -- A small row of chips, chained by measured width ----------------------------

/**
 * Chips laid left to right from x, each one after the last: never at fixed
 * offsets, so a long label never lands on its neighbour. Returns the end x.
 */
export function chipRow(ctx, c, x, y, items, o = {}) {
  let px = x;
  for (const it of items) {
    const r = pill(ctx, c, it.text, px, y, {
      bg: it.bg ?? c.raised, size: it.size ?? o.size ?? 14, align: 'left', ...(it.pop ? { ...it.pop } : {}),
    });
    px = r.x0 + r.w + (o.gap ?? 9);
  }
  return px;
}

/** A short card with a title and rows of "label   value". */
export function drawReadCard(ctx, c, x, y, w, title, rows) {
  const h = 26 + rows.length * 26;
  drawCardLike(ctx, c, x, y, w, h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 14, y + 16);
  rows.forEach((r, i) => {
    const ry = y + 40 + i * 26;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, 15);
    ctx.fillText(r[0], x + 14, ry);
    ctx.fillStyle = r[2] ?? c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'right';
    ctx.fillText(r[1], x + w - 14, ry);
    ctx.textAlign = 'left';
  });
  return h;
}

function drawCardLike(ctx, c, x, y, w, h) {
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** A pulsing hint chip, for the beats the learner drives. */
export function hintPill(ctx, c, text, x, y, t, o = {}) {
  return pill(ctx, c, text, x, y, {
    bg: o.bg ?? c.accent, size: o.size ?? 15,
    scale: 1 + 0.05 * Math.sin(t * 5), ...(o.pop ? { ...o.pop } : {}),
  });
}

export { outBack };
