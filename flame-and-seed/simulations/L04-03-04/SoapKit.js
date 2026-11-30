/**
 * SoapKit - soap in water, for Book IV.3 (Soap): the shared bench for the three
 * SoapScene presets. Not a scene: no scene class, no course prose.
 *
 * The one idea the whole family turns on: a soap molecule has one end that
 * loves water (a charged head) and one that loves oil (an oily tail), and the
 * water shoves the tails together into a ball with the heads outside. The
 * three soaps are the same little rod with different ends:
 *
 *   real   head + tail    the one that works
 *   oily   tail + tail    nothing to hold water, so it is pushed out of it
 *   watery head + head    nothing to hold oil, so it ignores the grease
 *
 * Two rigs, two ways of showing the same arrangement:
 *   SoapRig  the observe tank - real pairwise forces, tails attract tails,
 *            heads repel heads, and the micelle falls out of the pulls.
 *   Gather   the explain disc and the what-if plate - a scripted converge to
 *            a fixed ring, which always comes to rest cleanly.
 *
 * Colours come from theme tokens only (mixes of --sim-series / --sim-water).
 * Units: px and seconds. A rod is 34 px end to end; the cut-away stands for
 * about a hundred million times life, as the Lens card says.
 */
import {
  W, H, mulberry32, mix, alpha, darken, lighten, rr, ellipse, blob, font, pill, outBack,
} from '../shared/StoryKit.js';

export const COUNTER_Y = 392;         // the kitchen counter's top edge
const TAU = Math.PI * 2;

// -- The three soaps -------------------------------------------------------------

export const SOAPS = {
  real:   { ends: ['head', 'tail'], label: 'real soap',       short: 'real',   note: 'one of each' },
  oily:   { ends: ['tail', 'tail'], label: 'two oily ends',   short: 'oily',   note: 'no water end' },
  watery: { ends: ['head', 'head'], label: 'two watery ends', short: 'watery', note: 'no oil end' },
  // Not a soap Kabir can buy: the Book V shape, one head and two tails, which
  // is the one that builds a wall. The explain scene draws it and nothing else.
  wall:   { ends: ['head', 'tail', 'tail'], label: 'two tails, one head', short: 'wall', note: 'Book V' },
};
export const SOAP_ORDER = ['real', 'oily', 'watery'];

export const headCol = (c) => c.s1;
export const tailCol = (c) => mix(c.s8, c.waste, 0.45);
export const greaseCol = (c) => c.s2;
export const glassTint = (c) => mix(c.bgSurface, c.glass, 0.12);

/** What each soap does to a grease drop, as a short verdict. */
export const VERDICT = {
  carried: 'carried away',
  micelle: 'a micelle',
  scum: 'pushed out',
  bigger: 'grease: bigger',
  untouched: 'grease: untouched',
};

// -- Molecules --------------------------------------------------------------------

export const ROD = 34;                  // end to end, in tank px
export const HEAD_R = 9;
export const TAIL_W = 7;

/**
 * One soap molecule: a rod of length ROD*s at angle `ang`, with a head ball or
 * an oily tail at each end according to `kind`. o: { face, alpha, glow }.
 */
export function drawSoapMol(ctx, c, x, y, ang, kind, s, o = {}) {
  const ends = SOAPS[kind].ends;
  // One end, two ends, or the Book V three: the ends sit at the two tips of the
  // rod, and a third one splits off the same tip at a slight angle.
  const L = (ROD * s) / 2;
  const sites = [];
  for (let i = 0; i < ends.length; i++) {
    const a = ends.length > 2 ? (i ? ang + (i === 1 ? -0.28 : 0.28) : ang + Math.PI * 0.7) : (i ? ang : ang + Math.PI);
    sites.push({ x: x + Math.cos(a) * L, y: y + Math.sin(a) * L, type: ends[i] });
  }
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.lineCap = 'round';
  // the spine, so the ends read as one molecule
  ctx.beginPath();
  ctx.moveTo(sites[0].x, sites[0].y);
  ctx.lineTo(sites[sites.length - 1].x, sites[sites.length - 1].y);
  ctx.strokeStyle = darken(tailCol(c), 0.55);
  ctx.lineWidth = Math.max(2, 4 * s);
  ctx.stroke();
  for (let i = 0; i < sites.length; i++) {
    const ex = sites[i].x, ey = sites[i].y;
    if (sites[i].type === 'tail') {
      const tCol = tailCol(c);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = darken(tCol, 0.32);
      ctx.lineWidth = TAIL_W * s + 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = tCol;
      ctx.lineWidth = TAIL_W * s;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + (ex - x) * 0.3, y + (ey - y) * 0.3);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = lighten(tCol, 0.35);
      ctx.lineWidth = Math.max(1.5, 2.2 * s);
      ctx.stroke();
    } else {
      drawHead(ctx, c, ex, ey, HEAD_R * s, !!o.face);
    }
  }
  if (o.glow) {
    ctx.beginPath();
    ctx.arc(sites[0].x, sites[0].y, HEAD_R * s + 5, 0, TAU);
    ctx.strokeStyle = alpha(c.accent, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A charged, water-loving head: flat ball, cushion, highlight, a little charge mark. */
export function drawHead(ctx, c, x, y, r, face) {
  const col = headCol(c);
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.36, r * 0.32, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.55);
  ctx.lineWidth = Math.max(1.5, r * 0.2);
  ctx.lineCap = 'round';
  const k = r * 0.32;
  ctx.beginPath();
  ctx.moveTo(x - k, y + r * 0.08);
  ctx.lineTo(x + k, y + r * 0.08);
  ctx.moveTo(x, y + r * 0.08 - k);
  ctx.lineTo(x, y + r * 0.08 + k);
  ctx.stroke();
  if (face && r > 12) {
    const ey = y - r * 0.36, er = r * 0.16;
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.4, ey, er, er * 1.1);
      ctx.fillStyle = darken(col, 0.85);
      ctx.fill();
    }
  }
}

/** A drawn tick or cross, because the course font has no tick glyph. */
export function tick(ctx, x, y, s, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.lineTo(x - s * 0.22, y + s * 0.72);
  ctx.lineTo(x + s, y - s * 0.72);
  ctx.stroke();
  ctx.restore();
}

export function cross(ctx, x, y, s, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s, y - s);
  ctx.lineTo(x + s, y + s);
  ctx.moveTo(x + s, y - s);
  ctx.lineTo(x - s, y + s);
  ctx.stroke();
  ctx.restore();
}

/** The oily heart of a micelle: the tails are not a star, they are a packed core. */
export function drawCore(ctx, c, x, y, r, a = 1) {
  if (r < 4) return;
  const col = darken(tailCol(c), 0.15);
  ctx.save();
  ctx.globalAlpha *= a;
  blob(ctx, x, y + r * 0.12, r, r * 0.94, 8, 0.1, 1.1);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 8, 0.1, 1.1);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.18, -0.45);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
  ctx.restore();
}

/** The grease: a soft gold blob with a face. mood: 'ok' | 'happy' | 'worry' | 'mad'. */
export function drawGrease(ctx, c, x, y, r, t, mood = 'ok', a = 1) {
  const col = greaseCol(c);
  ctx.save();
  ctx.globalAlpha *= a;
  blob(ctx, x, y + r * 0.18, r, r * 0.86, 9, 0.06, t * 0.8);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.86, 9, 0.06, t * 0.8);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.32, r * 0.2, -0.45);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  if (r > 9) {
    const er = r * 0.15, ey = y - r * 0.12;
    for (const s of [-1, 1]) {
      ellipse(ctx, x + s * r * 0.3, ey, er, er * 1.15);
      ctx.fillStyle = lighten(col, 0.85);
      ctx.fill();
      ellipse(ctx, x + s * r * 0.3 + er * 0.3, ey + er * 0.2, er * 0.55, er * 0.6);
      ctx.fillStyle = darken(col, 0.7);
      ctx.fill();
    }
    ctx.strokeStyle = darken(col, 0.6);
    ctx.lineWidth = Math.max(1.6, r * 0.07);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'happy') ctx.arc(x, y + r * 0.16, r * 0.26, 0.12 * Math.PI, 0.88 * Math.PI);
    else if (mood === 'mad') ctx.arc(x, y + r * 0.5, r * 0.26, 1.1 * Math.PI, 1.9 * Math.PI);
    else if (mood === 'worry') ctx.arc(x, y + r * 0.44, r * 0.24, 1.15 * Math.PI, 1.85 * Math.PI);
    else ctx.arc(x, y + r * 0.32, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

// -- Bench furniture -----------------------------------------------------------------

/** The kitchen counter: a dark wood face with a lit top edge and plank seams. */
export function drawCounter(ctx, c, y = COUNTER_Y) {
  const wood = darken(c.wood, 0.45);
  rr(ctx, 0, y, W, H - y, 0);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.fillStyle = lighten(wood, 0.32);
  ctx.fillRect(0, y, W, 5);
  ctx.strokeStyle = darken(wood, 0.35);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 64; x < W; x += 86) { ctx.moveTo(x, y + 8); ctx.lineTo(x, H); }
  ctx.stroke();
}

/** A glass tank of water. k: { x0, y0, x1, y1, surf }. */
export function drawTank(ctx, c, k) {
  const w = k.x1 - k.x0, h = k.y1 - k.y0;
  rr(ctx, k.x0 + 3, k.y0 + 5, w, h, 14);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, k.x0, k.y0, w, h, 14);
  ctx.fillStyle = glassTint(c);
  ctx.fill();
  rr(ctx, k.x0 + 6, k.surf, w - 12, k.y1 - k.surf - 6, 9);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.26);
  ctx.fill();
  ctx.strokeStyle = alpha(c.water, 0.9);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(k.x0 + 8, k.surf + 1.5);
  ctx.lineTo(k.x1 - 8, k.surf + 1.5);
  ctx.stroke();
  ctx.strokeStyle = alpha(c.label, 0.22);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(k.x0 + 12, k.y0 + 16);
  ctx.lineTo(k.x0 + 12, k.y1 - 18);
  ctx.stroke();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 4;
  rr(ctx, k.x0, k.y0, w, h, 14);
  ctx.stroke();
}

/** A ceramic plate seen from above at a slant. p: { x, y, rx, ry }. */
export function drawPlate(ctx, c, p) {
  ellipse(ctx, p.x, p.y + 9, p.rx + 6, p.ry * 0.88);
  ctx.fillStyle = alpha(c.bgDeep, 0.5);
  ctx.fill();
  ellipse(ctx, p.x, p.y, p.rx + 10, p.ry + 6);
  ctx.fillStyle = darken(mix(c.raised, c.label, 0.5), 0.28);
  ctx.fill();
  ellipse(ctx, p.x, p.y - 3, p.rx + 10, p.ry + 6);
  ctx.fillStyle = mix(c.raised, c.label, 0.55);
  ctx.fill();
  ellipse(ctx, p.x, p.y, p.rx, p.ry);
  ctx.fillStyle = mix(c.raised, c.label, 0.3);
  ctx.fill();
  ellipse(ctx, p.x, p.y - 2, p.rx - 7, p.ry - 5);
  ctx.fillStyle = mix(c.raised, c.label, 0.16);
  ctx.fill();
  ctx.strokeStyle = alpha(c.bgDeep, 0.28);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = alpha(c.bgDeep, 0.22);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 2, p.rx - 7, p.ry - 5, 0, 0, TAU);
  ctx.stroke();
  ellipse(ctx, p.x - p.rx * 0.44, p.y - p.ry * 0.36, p.rx * 0.3, p.ry * 0.18, -0.24);
  ctx.fillStyle = alpha(c.label, 0.3);
  ctx.fill();
}

// -- Props -------------------------------------------------------------------------------

/** A bottle of soap on the counter. o: { face, mood, alpha, tilt }. */
export function drawBottle(ctx, c, x, base, s = 1, o = {}) {
  const w = 34 * s, h = 48 * s, cap = 13 * s;
  const top = base - h - cap;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(o.tilt ?? 0, 0);
  rr(ctx, x - w * 0.32, top, w * 0.64, cap + 3, 4);
  ctx.fillStyle = darken(c.accent, 0.3);
  ctx.fill();
  rr(ctx, x - w * 0.32, top, w * 0.64, cap, 4);
  ctx.fillStyle = c.accent;
  ctx.fill();
  rr(ctx, x - w / 2 + 2, top + cap + 3, w, h, 9);
  ctx.fillStyle = darken(mix(c.s1, c.label, 0.3), 0.34);
  ctx.fill();
  rr(ctx, x - w / 2, top + cap, w, h, 9);
  ctx.fillStyle = mix(c.s1, c.label, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2 + 5, top + cap + 7, w - 10, h * 0.4, 6);
  ctx.fillStyle = mix(c.bgDeep, c.s1, 0.2);
  ctx.fill();
  ellipse(ctx, x - w * 0.24, top + cap + 11, w * 0.1, h * 0.16, -0.4);
  ctx.fillStyle = alpha(c.label, 0.4);
  ctx.fill();
  if (o.face) {
    const fy = top + cap + h * 0.72;
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * w * 0.17, fy, w * 0.075, w * 0.095);
      ctx.fillStyle = darken(c.bgDeep, 0.05);
      ctx.fill();
    }
    ctx.strokeStyle = darken(c.bgDeep, 0.2);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (o.mood === 'worry') ctx.arc(x, fy + w * 0.22, w * 0.12, 1.15 * Math.PI, 1.85 * Math.PI);
    else ctx.arc(x, fy + w * 0.14, w * 0.13, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  return { x, top, bottom: base };
}

/** A squat jar of grease on the counter. */
export function drawJar(ctx, c, x, base, s = 1, o = {}) {
  const w = 46 * s, h = 38 * s, lid = 11 * s;
  const top = base - h - lid;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.translate(o.tilt ?? 0, 0);
  rr(ctx, x - w / 2 - 2, top + lid + 4, w + 4, h, 8);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, top + lid, w, h, 8);
  ctx.fillStyle = glassTint(c);
  ctx.fill();
  rr(ctx, x - w / 2 + 4, top + lid + h * 0.34, w - 8, h * 0.6, 6);
  ctx.fillStyle = greaseCol(c);
  ctx.fill();
  rr(ctx, x - w / 2 + 4, top + lid + h * 0.34, w - 8, 7, 5);
  ctx.fillStyle = lighten(greaseCol(c), 0.35);
  ctx.fill();
  ellipse(ctx, x - w * 0.16, top + lid + h * 0.64, w * 0.1, h * 0.13, -0.35);
  ctx.fillStyle = lighten(greaseCol(c), 0.5);
  ctx.fill();
  rr(ctx, x - w * 0.56, top + 2, w * 1.12, lid + 2, 5);
  ctx.fillStyle = darken(c.wood, 0.3);
  ctx.fill();
  rr(ctx, x - w * 0.56, top, w * 1.12, lid, 5);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.85);
  ctx.lineWidth = 3;
  rr(ctx, x - w / 2, top + lid, w, h, 8);
  ctx.stroke();
  if (o.face) {
    const fy = top + lid + h * 0.48;
    for (const sg of [-1, 1]) {
      ellipse(ctx, x + sg * w * 0.19, fy, w * 0.07, w * 0.085);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.13, fy + w * 0.22);
    ctx.lineTo(x + w * 0.13, fy + w * 0.22);
    ctx.stroke();
  }
  ctx.restore();
  return { x, top, bottom: base };
}

/** A wooden spoon, bowl on the left and handle to the right. Returns its hit box. */
export function drawSpoon(ctx, c, x, base, s = 1, o = {}) {
  const by = base - 11 * s;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 2 * s, by + 1);
  ctx.lineTo(x + 30 * s, by - 5 * s);
  ctx.strokeStyle = darken(c.wood, 0.3);
  ctx.lineWidth = 9 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 2 * s, by);
  ctx.lineTo(x + 30 * s, by - 6 * s);
  ctx.strokeStyle = c.wood;
  ctx.lineWidth = 6 * s;
  ctx.stroke();
  ellipse(ctx, x - 12 * s, by + 1, 13 * s, 9.5 * s, -0.12);
  ctx.fillStyle = darken(c.wood, 0.34);
  ctx.fill();
  ellipse(ctx, x - 12 * s, by - 2, 13 * s, 9.5 * s, -0.12);
  ctx.fillStyle = c.wood;
  ctx.fill();
  ellipse(ctx, x - 12 * s, by - 3, 8.5 * s, 5.5 * s, -0.12);
  ctx.fillStyle = darken(c.wood, 0.26);
  ctx.fill();
  ctx.restore();
  return { x: x - 26 * s, y: by - 14, w: 60 * s, h: 30 * s };
}

/**
 * A hand on the jug's handle, so the jug is being poured by somebody off the
 * edge of the frame rather than hovering. Same skin tone as Kabir in CastKit.
 */
export function drawHand(ctx, c, x, y, ang) {
  const skin = lighten(mix(c.flame, c.warning, 0.4), 0.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ellipse(ctx, 0, 0, 13, 10, 0);
  ctx.fillStyle = darken(skin, 0.28);
  ctx.fill();
  ellipse(ctx, 0, -2, 13, 10, 0);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.strokeStyle = darken(skin, 0.32);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(4, i * 4 - 2);
    ctx.lineTo(13, i * 5 - 3);
    ctx.stroke();
  }
  ctx.restore();
}

/** A jug of water, upright or tipping. o: { pour 0..1, tilt }. */
export function drawJug(ctx, c, x, y, s = 1, o = {}) {
  const pour = o.pour ?? 0;
  const spin = (o.tilt ?? 0) + pour * 0.7;
  const w0 = 40 * s, h0 = 52 * s;
  // where the mouth and the handle end up once the jug has spun
  const spun = (lx, ly) => ({
    x: x + Math.cos(spin) * lx - Math.sin(spin) * ly,
    y: y + Math.sin(spin) * lx + Math.cos(spin) * ly,
  });
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.translate(-x, -y);
  const w = 40 * s, h = 52 * s;
  rr(ctx, x - w / 2 + 2, y - h + 3, w, h, 9);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x - w / 2, y - h, w, h, 9);
  ctx.fillStyle = glassTint(c);
  ctx.fill();
  rr(ctx, x - w / 2 + 4, y - h * 0.62, w - 8, h * 0.6 - 3, 6);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.5);
  ctx.fill();
  rr(ctx, x - w / 2 + 4, y - h * 0.62, w - 8, 6, 5);
  ctx.fillStyle = alpha(c.glass, 0.8);
  ctx.fill();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 3.5;
  rr(ctx, x - w / 2, y - h, w, h, 9);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.44, y - h * 0.9);
  ctx.quadraticCurveTo(x + w * 1.15, y - h * 0.58, x + w * 0.7, y - h * 0.3);
  ctx.strokeStyle = darken(c.waste, 0.2);
  ctx.lineWidth = 8 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + w * 0.44, y - h * 0.9);
  ctx.quadraticCurveTo(x + w * 1.1, y - h * 0.6, x + w * 0.7, y - h * 0.32);
  ctx.strokeStyle = c.waste;
  ctx.lineWidth = 5 * s;
  ctx.stroke();
  ellipse(ctx, x - w * 0.22, y - h * 0.72, w * 0.09, h * 0.14, -0.35);
  ctx.fillStyle = alpha(c.label, 0.35);
  ctx.fill();
  ctx.restore();
  const hand = spun(w0 * 0.95, -h0 * 0.68);
  if (o.hand !== false) drawHand(ctx, c, hand.x, hand.y, spin - 0.6);
  const mouth = spun(w0 * 0.62, -h0 * 0.3);
  return { x, y, mouthX: mouth.x, mouthY: mouth.y };
}

/** The falling stream of water from a jug's mouth down to (x1, y1). */
export function drawStream(ctx, c, x0, y0, x1, y1, t) {
  const top = Math.min(y0, y1), bot = Math.max(y0, y1);
  const wob = (f) => Math.sin(t * 9 + f * 3) * 2.2;
  ctx.save();
  ctx.globalAlpha = 0.78;
  const g = ctx.createLinearGradient(0, top, 0, bot);
  g.addColorStop(0, alpha(c.glass, 0.6));
  g.addColorStop(1, alpha(c.water, 0.9));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x0 - 4 + wob(0), y0);
  ctx.quadraticCurveTo((x0 + x1) / 2 - 7 + wob(1), (y0 + y1) / 2, x1 - 7 + wob(1.3), y1);
  ctx.lineTo(x1 + 7 + wob(1.3), y1);
  ctx.quadraticCurveTo((x0 + x1) / 2 + 7 + wob(1), (y0 + y1) / 2, x0 + 4 + wob(0), y0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// -- The cut-away: the same water, magnified -------------------------------------------

/**
 * A magnifier on the live tank. o = { kind, cx, cy, k, mol, dots, grease, surf, t }
 * Everything in o is in SOURCE coordinates: the disc shows the small patch of
 * water around (cx, cy) at k times size, which is what a cut-away is.
 */
export function drawCutaway(ctx, c, D, o) {
  const dx = D.x, dy = D.y, r = D.r;
  ctx.beginPath();
  ctx.arc(dx + 3, dy + 5, r, 0, TAU);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(dx, dy, r, 0, TAU);
  ctx.fillStyle = mix(c.bgDeep, c.water, 0.3);
  ctx.fill();
  const k = o.k;
  const mx = (p) => dx + (p.x - o.cx) * k;
  const my = (p) => dy + (p.y - o.cy) * k;
  ctx.save();
  ctx.beginPath();
  ctx.arc(dx, dy, r - 2, 0, TAU);
  ctx.clip();
  for (const q of o.dots || []) {
    const x = mx(q), y = my(q);
    if ((x - dx) ** 2 + (y - dy) ** 2 > (r - 4) ** 2) continue;
    ctx.beginPath();
    ctx.arc(x, y, Math.min(8, q.r * k), 0, TAU);
    ctx.fillStyle = alpha(c.water, 0.42);
    ctx.fill();
  }
  if (o.surf != null) {
    const sy = dy + (o.surf - o.cy) * k;
    if (Math.abs(sy - dy) < r + 40) {
      ctx.fillStyle = mix(c.bgDeep, c.label, 0.12);
      ctx.fillRect(dx - r, Math.min(sy, dy - r), r * 2, Math.max(0, dy - r - sy));
      ctx.strokeStyle = alpha(c.water, 0.9);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dx - r, sy);
      ctx.lineTo(dx + r, sy);
      ctx.stroke();
    }
  }
  if (o.core) drawCore(ctx, c, mx(o.core), my(o.core), o.core.r * k, o.fade == null ? 1 : o.fade);
  if (o.grease && o.grease.on) {
    drawGrease(ctx, c, mx(o.grease), my(o.grease), o.grease.r * k, o.t, o.grease.mood || 'ok',
      o.fade == null ? 1 : o.fade);
  }
  for (const m of o.mol || []) {
    const x = mx(m), y = my(m);
    if ((x - dx) ** 2 + (y - dy) ** 2 > (r * 1.3) ** 2) continue;
    drawSoapMol(ctx, c, x, y, m.a, o.kind, Math.max(0.4, k * 0.62), { alpha: o.fade == null ? 1 : o.fade });
  }
  ctx.restore();
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(dx, dy, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = alpha(c.label, 0.3);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(dx, dy, r - 6, Math.PI * 0.85, Math.PI * 1.35);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(dx, dy, r - 7, Math.PI * 1.95, Math.PI * 2.25);
  ctx.strokeStyle = alpha(c.bgDeep, 0.4);
  ctx.lineWidth = 5;
  ctx.stroke();
}

/** Dashed arrow with a head, for the two pulls on the explain beat. */
export function arrow(ctx, x1, y1, x2, y2, col, w = 3) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.42) * 11, y2 - Math.sin(a - 0.42) * 11);
  ctx.lineTo(x2 - Math.cos(a + 0.42) * 11, y2 - Math.sin(a + 0.42) * 11);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
}

// -- The tank rig (the observe scene) ----------------------------------------------------

/**
 * Closest points between two line segments. Returns [dist, px, py, qx, qy, sc, tc]:
 * the rods of two molecules may lie side by side and interleave (that is how a
 * micelle packs), but they may not pass through one another.
 */
function rodGap(ax, ay, bx, by, cx, cy, dx, dy) {
  const ux = bx - ax, uy = by - ay, vx = dx - cx, vy = dy - cy;
  const wx = ax - cx, wy = ay - cy;
  const a = ux * ux + uy * uy, b = ux * vx + uy * vy, cc = vx * vx + vy * vy;
  const d = ux * wx + uy * wy, e = vx * wx + vy * wy;
  const D = a * cc - b * b;
  let sc = 0, tc = 0;
  if (D > 1e-6) { sc = (b * e - cc * d) / D; tc = (a * e - b * d) / D; }
  else if (cc > 1e-6) tc = e / cc;
  sc = Math.max(0, Math.min(1, sc));
  tc = Math.max(0, Math.min(1, (b * sc + e) / (cc || 1)));
  sc = Math.max(0, Math.min(1, (b * tc - d) / (a || 1)));
  const px = ax + ux * sc, py = ay + uy * sc;
  const qx = cx + vx * tc, qy = cy + vy * tc;
  return [Math.hypot(px - qx, py - qy), px, py, qx, qy];
}

const MOLS = 12;                 // soap molecules in the tank
const R_TT = 140;                // a tail senses another tail right across the tank
const K_TT = 780;                // tails pull on tails: the whole of the micelle
const R_HH = 46;                 // a head only minds its own neighbours
const K_HH = 300;
const K_GREASE = 2600;           // tails burrow into the grease
const R_GREASE = 95;
const HEAD_STER = 19;            // heads cannot sit on top of each other
const ROD_GAP = 12;              // nor can two rods cross through each other
const K_ROD = 4500;
const K_ALIGN = 3600;            // the torsional pull that turns a tail away from water
const DAMP = 2.6;                // 1/s
const REST_KE = 40;              // below this the tank has stopped moving
const N_DOTS = 124;

/**
 * The observe tank: water dots, a few soap molecules, one grease drop, and the
 * forces between them. The micelle is not drawn anywhere - it is what those
 * forces do. result becomes 'micelle' | 'carried' | 'scum' | 'bigger' |
 * 'untouched' once the tank has had its say.
 */
export class SoapRig {
  constructor(tank, o = {}) {
    this.k = tank;
    this.rnd = mulberry32(o.seed ?? 404);
    this.kind = 'real';
    this.mol = [];
    this.dots = [];              // the Crowd: it jigsgles for ever, and never matters
    this.grease = { on: false, x: 0, y: 0, r: 30, vx: 0, vy: 0, mood: 'ok' };
    this.soapIn = false;
    this.greaseIn = false;
    this.stirT = 0;
    this.pourT = -1;
    this.dropT = -1;
    this.dumped = 0;
    this.exitU = -1;
    this.result = null;
    this.resolveT = -1;
    this.rest = true;
    this.jig = 1;
    this.core = null;
    this.formed = false;
    this.busy = false;
    this.phase = 'empty';
    this.seedDots();
  }

  seedDots() {
    this.dots = [];
    const k = this.k;
    for (let i = 0; i < N_DOTS; i++) {
      this.dots.push({
        x: k.x0 + 10 + this.rnd() * (k.x1 - k.x0 - 20),
        y: k.surf + 8 + this.rnd() * (k.y1 - k.surf - 20),
        vx: 0, vy: 0,
        r: 2.6 + this.rnd() * 1.4,
        ph: this.rnd() * 6,
      });
    }
  }

  /** Empty the tank and put in what this beat starts with. */
  fill(kind, grease) {
    this.kind = kind;
    this.mol = [];
    this.grease = { on: false, x: 0, y: 0, r: 30, vx: 0, vy: 0, mood: 'ok' };
    this.soapIn = false;
    this.greaseIn = !!grease;
    this.stirT = 0;
    this.pourT = -1;
    this.dropT = -1;
    this.dumped = 0;
    this.exitU = -1;
    this.result = null;
    this.resolveT = -1;
    this.rest = true;
    this.jig = 1;
    this.core = null;
    this.formed = false;
    this.phase = grease ? 'grease' : 'empty';
    if (grease) {
      this.grease = { on: true, x: (this.k.x0 + this.k.x1) / 2, y: this.k.surf + 14, r: 30, vx: 0, vy: 0, mood: 'ok' };
    }
  }

  /**
   * Put a finished arrangement straight into the tank, for a beat the learner
   * walks into late: a micelle already formed, tails in, heads out.
   */
  place(kind, grease, cx, cy, r) {
    this.fill(kind, grease);
    const mx = cx ?? (this.k.x0 + this.k.x1) / 2;
    const my = cy ?? this.k.surf + 118;
    const rad = r ?? 25;
    for (let i = 0; i < MOLS; i++) {
      const a = (i / MOLS) * TAU;
      this.mol.push({
        x: mx + Math.cos(a) * rad,
        y: my + Math.sin(a) * rad,
        vx: 0, vy: 0,
        a: a + Math.PI,
        w: 0,
      });
    }
    this.dumped = MOLS;
    this.soapIn = true;
    this.phase = 'placed';
    this.formed = true;            // given, not found: only the grease can change the answer
    this.core = { x: mx, y: my, r: 15 };
    this.resolveT = 3;
    this.reach = 1;
    if (grease) this.grease = { on: true, x: mx, y: my, r: 30, vx: 0, vy: 0, mood: 'happy' };
  }

  addSoap() {
    if (this.soapIn || this.busy) return;
    this.soapIn = true;
    this.phase = 'pour';
    this.pourT = 0;
    this.jig = 1;
  }

  addGrease() {
    if (this.greaseIn || this.busy) return;
    this.greaseIn = true;
    this.phase = 'grease';
    this.dropT = 0;
    this.grease = { on: true, x: this.k.x0 + 62, y: this.k.surf - 40, r: 30, vx: 0, vy: 0, mood: 'worry' };
  }

  stir() {
    if (this.stirT > 0 || this.busy) return;
    this.stirT = 1.5;
    this.phase = 'stir';
  }

  _spawn() {
    const k = this.k;
    const a = (this.dumped / MOLS) * TAU + 0.6;
    this.mol.push({
      x: k.x0 + 44 + Math.cos(a) * 16,
      y: k.y0 + 14,
      vx: (this.rnd() - 0.5) * 20,
      vy: 34 + this.rnd() * 20,
      a: this.rnd() * TAU,
      w: (this.rnd() - 0.5) * 2,
    });
    this.dumped += 1;
  }

  /** Where the cut-away should look: the centre of the molecules. */
  focus() {
    if (!this.mol.length) return { x: (this.k.x0 + this.k.x1) / 2, y: (this.k.surf + this.k.y1) / 2 };
    let sx = 0, sy = 0;
    for (const m of this.mol) { sx += m.x; sy += m.y; }
    return { x: sx / this.mol.length, y: sy / this.mol.length };
  }

  step(d) {
    const k = this.k;
    for (const q of this.dots) {
      q.vx += (this.rnd() - 0.5) * 60 * d;
      q.vy += (this.rnd() - 0.5) * 60 * d;
      q.vx *= 0.94; q.vy *= 0.94;
      q.x += q.vx * d; q.y += q.vy * d;
      if (q.x < k.x0 + 8) { q.x = k.x0 + 8; q.vx = Math.abs(q.vx); }
      if (q.x > k.x1 - 8) { q.x = k.x1 - 8; q.vx = -Math.abs(q.vx); }
      if (q.y < k.surf + 6) { q.y = k.surf + 6; q.vy = Math.abs(q.vy); }
      if (q.y > k.y1 - 8) { q.y = k.y1 - 8; q.vy = -Math.abs(q.vy); }
    }

    this.busy = this.pourT >= 0 || this.dropT >= 0 || this.stirT > 0 || this.exitU >= 0;
    if (this.jig > 0.001) this.jig *= Math.exp(-1.15 * d);
    else this.jig = 0;
    // The tails only start reaching for each other once the soap is in the water.
    this.reach = Math.min(1, this.resolveT < 0 ? 0 : this.resolveT / 0.8);
    if (this.pourT >= 0) {
      this.pourT += d;
      if (this.dumped < MOLS && this.pourT > 0.085 * this.dumped) this._spawn();
      if (this.dumped >= MOLS && this.pourT > 0.085 * MOLS + 0.45) {
        this.pourT = -1;
        this.phase = 'settle';
      }
    }
    if (this.dropT >= 0) {
      this.dropT += d;
      const u = Math.min(1, this.dropT / 0.55);
      this.grease.y = k.surf - 40 + (k.surf + 14 - (k.surf - 40)) * u * u;
      if (this.dropT > 0.55) { this.dropT = -1; this.grease.vy = 0; }
    }
    if (this.stirT > 0) { this.stirT -= d; if (this.stirT <= 0) this.phase = 'settle'; }

    if (this.mol.length) this._forces(Math.min(d, 0.034));
    else this.rest = true;

    if (this.pourT < 0 && this.dropT < 0 && this.stirT <= 0 && this.exitU < 0 && this.mol.length) {
      if (this.resolveT < 0) this.resolveT = 0;
      else this.resolveT = Math.min(4, this.resolveT + d);
      this._resolve(d);
    }
    if (this.exitU >= 0) {
      this.exitU += d / 2.1;
      if (this.exitU >= 1) {
        // the drop has gone down the drain with its watery coat. The soap is
        // still in the water, which is the whole point of a rinse.
        this.exitU = -1;
        this.grease.on = false;
        this.phase = 'carried';
        this.resolveT = -1;
        this.rest = true;
        this.busy = false;
      }
    }
  }

  _forces(dt) {
    const k = this.k;
    const n = this.mol.length;
    const h = dt / 3;
    const ends = SOAPS[this.kind].ends;
    const cxT = (k.x0 + k.x1) / 2, cyT = (k.surf + k.y1) / 2;
    const stirK = this.stirT > 0 ? 2.6 : 0;
    const reach = this.reach;
    // A two-oily molecule makes four tail-tail contacts where a real one makes
    // one, so the pull is shared out: the clump is the same size either way.
    const tails = ends.filter((e) => e === 'tail').length;
    const share = K_TT / Math.max(1, tails * tails);
    const pushed = this.stirT > 0 || this.exitU >= 0;
    for (let s = 0; s < 3; s++) {
      for (const m of this.mol) { m.fx = 0; m.fy = 0; m.tq = 0; }
      if (this.grease.on) { this.grease.fx = 0; this.grease.fy = 0; }
      // The tails are pushed out of the water and into each other, so a rod
      // turns its oily end toward the middle of the oily crowd. That is the
      // hydrophobic effect in one line: the gathering above is what puts the
      // crowd together, this is what points every tail at the middle of it.
      if (ends.includes('head') && reach > 0) {
        let tx = 0, ty = 0, tn = 0;
        for (const m of this.mol) {
          const ca = Math.cos(m.a) * ROD / 2, sa = Math.sin(m.a) * ROD / 2;
          for (let u = 0; u < 2; u++) {
            if (ends[u] !== 'tail') continue;
            tx += m.x + (u ? ca : -ca); ty += m.y + (u ? sa : -sa); tn += 1;
          }
        }
        if (tn) {
          tx /= tn; ty /= tn;
          for (const m of this.mol) {
            if (Math.hypot(tx - m.x, ty - m.y) < 6) continue;
            const want = Math.atan2(ty - m.y, tx - m.x);
            m.tq += ((((want - m.a) % TAU) + TAU + Math.PI) % TAU - Math.PI) * K_ALIGN * reach;
          }
        }
      }
      for (let i = 0; i < n; i++) {
        const A = this.mol[i];
        const ca = Math.cos(A.a) * ROD / 2, sa = Math.sin(A.a) * ROD / 2;
        const pax = [A.x - ca, A.x + ca], pay = [A.y - sa, A.y + sa];
        for (let j = i + 1; j < n; j++) {
          const B = this.mol[j];
          const cb = Math.cos(B.a) * ROD / 2, sb = Math.sin(B.a) * ROD / 2;
          const pbx = [B.x - cb, B.x + cb], pby = [B.y - sb, B.y + sb];
          const gap = rodGap(A.x - ca, A.y - sa, A.x + ca, A.y + sa, B.x - cb, B.y - sb, B.x + cb, B.y + sb);
          if (gap[0] < ROD_GAP) {
            const g = K_ROD * (1 - gap[0] / ROD_GAP);
            let nx, ny;
            if (gap[0] > 1e-3) { nx = (gap[1] - gap[3]) / gap[0]; ny = (gap[2] - gap[4]) / gap[0]; }
            else {
              // Two rods crossing exactly: push them apart along their centres.
              const bl = Math.hypot(B.x - A.x, B.y - A.y) || 1;
              nx = (A.x - B.x) / bl; ny = (A.y - B.y) / bl;
            }
            const gx = g * nx, gy = g * ny;
            A.fx += gx; A.fy += gy;
            B.fx -= gx; B.fy -= gy;
            A.tq += (gap[1] - A.x) * gy - (gap[2] - A.y) * gx;
            B.tq -= (gap[3] - B.x) * gy - (gap[4] - B.y) * gx;
          }
          for (let u = 0; u < 2; u++) {
            for (let v = 0; v < 2; v++) {
              const tu = ends[u] === 'tail', tv = ends[v] === 'tail';
              if (tu !== tv) continue;                    // a head and a tail do nothing
              const rx = pbx[v] - pax[u], ry = pby[v] - pay[u];
              const dd = Math.hypot(rx, ry);
              const range = tu ? R_TT : R_HH;
              if (dd > range || dd < 1e-4) continue;
              const ux = rx / dd, uy = ry / dd;
              let f = tu ? share * reach * (1 - dd / range) : -K_HH * (1 - dd / range);
              if (!tu && dd < HEAD_STER) f -= 5200 * (1 - dd / HEAD_STER);
              const fx = f * ux, fy = f * uy;
              A.fx += fx; A.fy += fy;
              B.fx -= fx; B.fy -= fy;
              A.tq += (pax[u] - A.x) * fy - (pay[u] - A.y) * fx;
              B.tq += (pbx[v] - B.x) * -fy - (pby[v] - B.y) * -fx;
            }
          }
        }
      }
      if (this.grease.on) {
        for (const m of this.mol) {
          const ca = Math.cos(m.a) * ROD / 2, sa = Math.sin(m.a) * ROD / 2;
          for (let u = 0; u < 2; u++) {
            if (ends[u] !== 'tail') continue;
            const px = m.x + (u ? ca : -ca), py = m.y + (u ? sa : -sa);
            const rx = this.grease.x - px, ry = this.grease.y - py;
            const dd = Math.hypot(rx, ry);
            if (dd > R_GREASE || dd < 1e-4) continue;
            let f = K_GREASE * (0.3 + 0.7 * reach) * (1 - dd / R_GREASE);
            if (dd < this.grease.r) f *= 1.7;
            const fx = (f * rx) / dd, fy = (f * ry) / dd;
            m.fx += fx; m.fy += fy;
            m.tq += (px - m.x) * fy - (py - m.y) * fx;
            this.grease.fx -= fx; this.grease.fy -= fy;
          }
        }
      }
      for (const m of this.mol) {
        const hasHead = ends.includes('head');
        if (this.pourT >= 0 && m.y < k.surf + 8) m.fy += 900;
        if (hasHead) {
          const hx = m.x - Math.cos(m.a) * ROD / 2, hy = m.y - Math.sin(m.a) * ROD / 2;
          if (hy < k.surf + 4) m.fy += 2600 * Math.min(1, (k.surf + 4 - hy) / 14);
        } else {
          m.fy -= 640;                             // nothing here loves water, so it floats
          if (m.y < k.surf - 8) m.fy += 2400 * Math.min(1, (k.surf - 8 - m.y) / 10);
        }
        if (stirK) {
          const rx = m.x - cxT, ry = m.y - cyT;
          m.fx += -ry * stirK * 0.02;
          m.fy += rx * stirK * 0.02;
          if (m.y < k.surf + 70) m.fy += 300 * Math.max(0, 1 - (m.y - k.surf) / 70);
        }
        if (this.exitU >= 0) m.fx += 900;
        m.fx += (this.rnd() - 0.5) * 40 * this.jig;
        m.fy += (this.rnd() - 0.5) * 40 * this.jig;
        m.tq += (this.rnd() - 0.5) * 900 * this.jig;
      }
      if (this.grease.on) {
        const rx = this.grease.x - cxT, ry = this.grease.y - cyT;
        if (stirK) {
          this.grease.fx += -ry * stirK * 0.03;
          this.grease.fy += rx * stirK * 0.03;
          if (this.grease.y < k.surf + 80) this.grease.fy += 560 * Math.max(0, 1 - (this.grease.y - k.surf) / 80);
        }
        if (this.exitU >= 0) this.grease.fx += 900;
        if (this.kind === 'oily') this.grease.fy -= 300;
        this.grease.fy += 240;
      }
      if (this.rest) continue;
      const damp = Math.exp(-DAMP * h);
      for (const m of this.mol) {
        m.vx = (m.vx + m.fx * h) * damp;
        m.vy = (m.vy + m.fy * h) * damp;
        m.x += m.vx * h;
        m.y += m.vy * h;
        m.w = (m.w + (m.tq / 5200) * h) * Math.exp(-2.4 * h);
        m.a += m.w * h;
        if (m.x < k.x0 + 13) { m.x = k.x0 + 13; m.vx = Math.abs(m.vx) * 0.5; }
        if (m.x > k.x1 - 13) { m.x = k.x1 - 13; m.vx = -Math.abs(m.vx) * 0.5; }
        if (m.y < k.y0 + 11) { m.y = k.y0 + 11; m.vy = Math.abs(m.vy) * 0.5; }
        if (m.y > k.y1 - 11) { m.y = k.y1 - 11; m.vy = -Math.abs(m.vy) * 0.5; }
      }
      if (this.grease.on) {
        this.grease.vx = (this.grease.vx + this.grease.fx * h) * damp;
        this.grease.vy = (this.grease.vy + this.grease.fy * h) * damp;
        this.grease.x += this.grease.vx * h;
        this.grease.y += this.grease.vy * h;
        if (this.grease.x < k.x0 + this.grease.r) { this.grease.x = k.x0 + this.grease.r; this.grease.vx = Math.abs(this.grease.vx) * 0.4; }
        if (this.grease.x > k.x1 - this.grease.r) { this.grease.x = k.x1 - this.grease.r; this.grease.vx = -Math.abs(this.grease.vx) * 0.4; }
        if (this.grease.y < k.surf + 7) { this.grease.y = k.surf + 7; this.grease.vy = Math.abs(this.grease.vy) * 0.3; }
        if (this.grease.y > k.y1 - this.grease.r) { this.grease.y = k.y1 - this.grease.r; this.grease.vy = -Math.abs(this.grease.vy) * 0.3; }
      }
    }
    let ke = 0;
    for (const m of this.mol) ke += m.vx * m.vx + m.vy * m.vy + m.w * 900;
    if (this.grease.on) ke += this.grease.vx * this.grease.vx + this.grease.vy * this.grease.vy;
    if (!pushed && ke < REST_KE) {
      this.rest = true;
      for (const m of this.mol) { m.vx = 0; m.vy = 0; m.w = 0; }
      this.grease.vx = 0; this.grease.vy = 0;
    } else this.rest = false;
  }

  /**
   * What the tank has to say. A grease drop in the water always gets the last
   * word: a micelle with nothing in it, or a scum with nothing under it, is not
   * the end of the story.
   */
  _resolve(d) {
    const ends = SOAPS[this.kind].ends;
    const tails = [];
    for (const m of this.mol) {
      const ca = Math.cos(m.a) * ROD / 2, sa = Math.sin(m.a) * ROD / 2;
      for (let u = 0; u < 2; u++) if (ends[u] === 'tail') tails.push([m.x + (u ? ca : -ca), m.y + (u ? sa : -sa)]);
    }
    if (this.kind === 'real') {
      if (this.grease.on) {
        if (this.result === 'carried') return;
        this.core = null;
        const inside = tails.filter(([x, y]) => Math.hypot(x - this.grease.x, y - this.grease.y) < this.grease.r + 28).length;
        this.grease.mood = inside >= 5 ? 'happy' : 'worry';
        if (inside >= 6 && this.resolveT > 0.7) {
          this.exitU = 0;
          this.phase = 'carry';
          this.result = 'carried';
        }
        return;
      }
      if (this.result || this.formed) return;     // a placed ball is given, not found
      if (tails.length >= 2) {
        let sx = 0, sy = 0;
        for (const p of tails) { sx += p[0]; sy += p[1]; }
        sx /= tails.length; sy /= tails.length;
        let tr = 0, hr = 0;
        for (const p of tails) tr += (p[0] - sx) ** 2 + (p[1] - sy) ** 2;
        tr = Math.sqrt(tr / tails.length);
        for (const m of this.mol) hr += (m.x - sx) ** 2 + (m.y - sy) ** 2;
        hr = Math.sqrt(hr / this.mol.length);
        if (tr < 40 && hr > tr + 6 && this.resolveT > 1.2) {
          this.result = 'micelle';
          this.phase = 'micelle';
          this.core = { x: sx, y: sy, r: Math.max(11, tr * 0.85) };
        }
      }
      return;
    }
    if (this.kind === 'oily') {
      if (this.grease.on) {
        const near = tails.filter(([x, y]) => Math.hypot(x - this.grease.x, y - this.grease.y) < this.grease.r + 36).length;
        if (near >= 5) {
          this.grease.r = Math.min(46, this.grease.r + 24 * d);
          this.grease.mood = 'mad';
          if (this.resolveT > 1.2) { this.result = 'bigger'; this.phase = 'scum'; }
        }
        return;
      }
      if (this.result) return;
      if (this.resolveT > 1.2) { this.result = 'scum'; this.phase = 'scum'; }
      return;
    }
    if (this.result) return;
    if (this.resolveT > 1.2) { this.result = 'untouched'; this.phase = 'clear'; }
  }

  /** Everything the cut-away needs, in tank coordinates. */
  view() {
    return {
      kind: this.kind,
      mol: this.mol,
      dots: this.dots,
      grease: this.grease,
      core: this.core,
      surf: this.k.surf,
      fade: this.exitU >= 0 ? Math.max(0, 1 - this.exitU * 1.15) : 1,
    };
  }

  draw(ctx, c, t) {
    const k = this.k;
    drawTank(ctx, c, k);
    for (const q of this.dots) {
      ctx.beginPath();
      ctx.arc(q.x + Math.sin(t * 2.2 + q.ph) * 1.6, q.y + Math.cos(t * 1.9 + q.ph) * 1.6, q.r, 0, TAU);
      ctx.fillStyle = alpha(c.water, 0.42);
      ctx.fill();
    }
    const fade = this.exitU >= 0 ? Math.max(0, 1 - this.exitU * 1.15) : 1;
    if (this.core) drawCore(ctx, c, this.core.x, this.core.y, this.core.r, fade);
    if (this.grease.on) drawGrease(ctx, c, this.grease.x, this.grease.y, this.grease.r, t, this.grease.mood, fade);
    for (const m of this.mol) drawSoapMol(ctx, c, m.x, m.y, m.a, this.kind, 1, { alpha: fade });
    ctx.save();
    ctx.strokeStyle = alpha(c.water, 0.5);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const y = 252 + i * 26 + Math.sin(t * 1.6 + i) * 2;
      ctx.beginPath();
      ctx.moveTo(k.x1 - 27, y - 6);
      ctx.lineTo(k.x1 - 18, y);
      ctx.lineTo(k.x1 - 27, y + 6);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// -- The scripted gather (the explain disc and the what-if plate) --------------------------

/**
 * n molecules that start scattered in the water and ease into a ring around
 * (cx, cy) with their tails inwards. Deterministic, and it always comes to rest.
 */
export class Gather {
  constructor(n, seed) {
    this.n = n;
    this.rnd = mulberry32(seed ?? 11);
    this.u = 0;
    this.spin = 0;
    this.phase = this.rnd() * TAU;
    this.from = [];
    this.ang0 = [];
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * TAU, r = 0.5 + this.rnd() * 0.44;
      this.from.push([Math.cos(a) * r, Math.sin(a) * r]);
      this.ang0.push(this.rnd() * TAU);
    }
  }

  // spin is part of the gather, not a running total: a beat that starts its
  // gather over must look the same however many gathers came before it.
  reset() { this.u = 0; this.spin = 0; }

  step(d, secs = 2.4) {
    if (this.u >= 1) return;            // the ring has arrived; nothing more moves
    this.u = Math.min(1, this.u + d / secs);
    this.spin += d * 0.1;
  }

  get forming() { return this.u < 1; }

  /** Where molecule i is, in the given frame. */
  at(i, cx, cy, r, t) {
    const ang = (i / this.n) * TAU + this.phase + this.spin;
    const rr = r * (0.95 + 0.05 * Math.sin(i * 2.1));
    const tx = cx + Math.cos(ang) * rr, ty = cy + Math.sin(ang) * rr;
    const sx = cx + this.from[i][0] * r * 1.06;
    const sy = cy + this.from[i][1] * r * 1.06;
    const u = outBack(this.u);
    const want = ang + Math.PI + Math.sin(t * 0.7 + i) * 0.03;
    let d2 = ((want - this.ang0[i]) % TAU + TAU + Math.PI) % TAU - Math.PI;
    return { x: sx + (tx - sx) * u, y: sy + (ty - sy) * u, a: this.ang0[i] + d2 * u, ang: want };
  }
}

/** A panel with the house lift, for the record strip. */
export function drawPanel(ctx, c, x, y, w, h) {
  rr(ctx, x + 2, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The three-soap record strip along the bottom of the observe scene. */
export function drawRecord(ctx, c, x, y, w, tried) {
  drawPanel(ctx, c, x, y, w, 64);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('three soaps', x + 16, y + 32);
  for (let i = 0; i < SOAP_ORDER.length; i++) {
    const k = SOAP_ORDER[i];
    const cx = x + 186 + i * 150;
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.fillText(SOAPS[k].label, cx, y + 19);
    const got = tried[k];
    pill(ctx, c, got ? got.word : 'not tried yet', cx, y + 44, { bg: got ? got.bg : c.labelMuted, size: 14 });
  }
}


// -- The plate rig (the what-if) -------------------------------------------------------

/**
 * A greasy plate, a jug of water, and one wash. Which soap is in the water is the
 * only thing the dial changes; the wash itself always runs the same three beats.
 * outcome is 'clean' (real soap), 'greasier' (two oily ends) or 'greasy' (two
 * watery ends), and it is set only when the water has finished running off.
 */
export class PlateRig {
  constructor(p, o = {}) {
    this.p = p;                        // the plate { x, y, rx, ry }
    this.kind = 'real';
    this.phase = 'idle';
    this.t = 0;
    this.film = 0;
    this.exitU = -1;
    this.result = null;
    this.busy = false;
    this.pour = 0;
    this.grease = { x: p.x, y: p.y - 14, r: 34 };
    this.jug = o.jug ?? { x: p.x - 180, y: 244, tx: p.x - 80, ty: p.y - 30 };
    this.n = 10;
    this.doneT = 0;
  }

  setSoap(kind) {
    this.kind = kind;
    this.reset();
  }

  reset() {
    this.phase = 'idle';
    this.t = 0;
    this.film = 0;
    this.exitU = -1;
    this.result = null;
    this.busy = false;
    this.pour = 0;
    this.grease = { x: this.p.x, y: this.p.y - 14, r: 34 };
  }

  run() {
    if (this.busy) return;
    this.reset();
    this.phase = 'pour';
    this.busy = true;
  }

  step(d) {
    if (!this.busy) return;
    this.t += d;
    if (this.phase === 'pour') {
      this.pour = Math.min(1, this.t / 0.5);
      this.film = Math.min(0.55, (this.t / 1.0) * 0.55);
      if (this.t >= 1.0) { this.phase = 'spread'; this.t = 0; }
    } else if (this.phase === 'spread') {
      this.pour = Math.max(0, 1 - this.t / 0.7);
      this.film = 0.55 + 0.45 * Math.min(1, this.t / 1.5);
      if (this.t >= 1.5) {
        this.phase = 'resolve';
        this.t = 0;
        if (this.kind === 'real') this.exitU = 0;
        else if (this.kind === 'oily') this.grease.r = 52;
        this.result = this.kind === 'real' ? 'clean' : this.kind === 'oily' ? 'greasier' : 'greasy';
      }
    } else if (this.phase === 'resolve') {
      if (this.kind === 'real') this.exitU = Math.min(1, this.exitU + d / 1.8);
      if (this.t >= 1.8) { this.phase = 'drain'; this.t = 0; }
    } else {
      this.pour = 0;
      this.film = Math.max(0, this.film - d / 1.1);
      if (this.film <= 0.001) { this.phase = 'done'; this.film = 0; this.busy = false; this.doneT = 0; }
    }
    if (this.phase === 'done') this.doneT += d;
  }

  /** Where molecule i is, in plate space. The film sweeps left to right. */
  molAt(i) {
    const n = this.n;
    const g = this.grease;
    const front = this.p.x - this.p.rx * 0.92 + (this.p.rx * 1.84) * Math.min(1, this.film * 1.15);
    const go = this.exitU >= 0 ? this.exitU : 0;
    // No water on the plate, no soap in it: the molecules only turn up once
    // the jug has actually poured.
    const soaked = Math.max(0, Math.min(1, (this.film - 0.18) / 0.4));
    if (this.kind === 'real') {
      const ang = (i / n) * Math.PI * 2 + 0.35;
      const R = g.r + 21;
      return {
        x: g.x + Math.cos(ang) * R + go * 420,
        y: g.y + Math.sin(ang) * R * 0.34,
        a: ang + Math.PI,
        alpha: soaked * (1 - go),
      };
    }
    if (this.kind === 'oily') {
      // no water end, so it floats: a scum cap sitting on top of the drop
      const ang = -Math.PI * 0.88 + (i / (n - 1)) * Math.PI * 0.76;
      return {
        x: g.x + Math.cos(ang) * g.r * 0.82,
        y: g.y - 4 + Math.sin(ang) * g.r * 0.3,
        a: i % 2 ? 0.14 : -0.14,
        alpha: soaked,
      };
    }
    // watery: no tail to hold on with, so they just ride the water past it
    const u = (i + 1) / (n + 1);
    return {
      x: Math.min(front, this.p.x + this.p.rx) + u * 26 - 13,
      y: this.p.y - 6 + Math.sin(i * 2.3) * 16,
      a: 0.2 * Math.sin(i * 1.7),
      alpha: soaked,
    };
  }

  draw(ctx, c, t) {
    const p = this.p;
    drawPlate(ctx, c, p);
    // the water film, sweeping across the plate
    if (this.film > 0.005) {
      const w = (p.rx * 2 + 20) * this.film;
      const x0 = p.x - p.rx - 10;
      ctx.save();
      ellipse(ctx, x0 + w / 2, p.y - 4, w / 2, p.ry * 0.92);
      ctx.fillStyle = alpha(c.water, 0.3);
      ctx.fill();
      ctx.strokeStyle = alpha(c.glass, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    const g = this.grease;
    const go = this.exitU >= 0 ? this.exitU : 0;
    const gx = g.x + go * 420;
    const gr = g.r * (1 - go * 0.9);
    if (gr > 2) {
      const mood = this.kind === 'oily' ? 'mad' : this.kind === 'real' ? 'happy' : 'worry';
      drawGrease(ctx, c, gx, g.y, gr, t, mood, 1 - go);
    }
    for (let i = 0; i < this.n; i++) {
      const m = this.molAt(i);
      if (m.alpha <= 0.02) continue;
      drawSoapMol(ctx, c, m.x, m.y, m.a, this.kind, 0.62, { alpha: m.alpha });
    }
    // the jug, and the stream while it is pouring
    const jug = drawJug(ctx, c, this.jug.x, this.jug.y, 1.1, { pour: this.pour, tilt: 0.2 });
    if (this.pour > 0.02) {
      drawStream(ctx, c, jug.mouthX, jug.mouthY, this.jug.tx, this.jug.ty, t);
    }
    // where the water goes when it runs off
    ctx.save();
    ctx.strokeStyle = alpha(c.water, 0.45);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x = p.x + p.rx + 14 + i * 13;
      const y = p.y + 6 + Math.sin(t * 1.8 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 8, y);
      ctx.lineTo(x, y + 6);
      ctx.stroke();
    }
    ctx.restore();
  }
}
