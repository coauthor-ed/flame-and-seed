/**
 * GurdonKit - John Gurdon's frog transplant, published in 1962 (swimming
 * tadpoles, and adult frogs from single intestinal cells): the bench, the
 * egg, the glass pipette, the ultraviolet, the cell-type ledger, the chromatin,
 * and the creatures that come out. One kit for all three GurdonScene presets
 * in L06-06-01. Not a scene: no scene class is exported here.
 *
 * Numbers:
 *   frog egg 1.2 mm across, glass pipette tip 60 um, donor nucleus 10 um. All
 *   three share one scale, PX_PER_UM, so the egg is 120 px wide and the pipette
 *   really is a 6 px hairline - the slide's Lens line claims that, so the
 *   drawing keeps it. The donated nucleus inside that hairline is drawn
 *   NUC_GAIN times life so it can be seen at all; the Lens card says so.
 *   Development: weeks, in GROW_S seconds.
 *   Success: the counts below are the scene's own illustration of how rarely a
 *   transplant worked, NOT a record of Gurdon's yield, which was lower still.
 *   The slide's Lens card says exactly that, so nothing here is presented to
 *   the learner as a measured rate. The qualitative point - most attempts
 *   failed - is the one the experiment actually supports, and it is the one
 *   the lesson turns on. An egg given its own nucleus back by the same needle
 *   does far better, and never every time: OWN_OK leaves room for failures on
 *   purpose, because a control that cannot fail teaches the wrong lesson.
 *
 * Reused look: drawWall / drawShelf / pill / popAt / drawCard from
 * shared/StoryKit.js, drawKabir from shared/CastKit.js.
 */
import { ellipse, blob, pill, mix, alpha, lighten, darken, mulberry32, sparkle } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';

// -- Numbers --------------------------------------------------------------------

export const PX_PER_UM = 0.1;                                    // one scale for the whole rig
export const EGG_UM = 1200;                                      // a frog egg, about 1.2 mm
export const EGG_R = (EGG_UM * PX_PER_UM) / 2;                  // 60 px
export const NEEDLE_UM = 60;                                     // the glass pipette's tip
export const NEEDLE_PX = NEEDLE_UM * PX_PER_UM;                 // 6 px, a hairline
export const NUC_UM = 10;                                        // a donor cell's nucleus
export const NUC_GAIN = 12;                                      // drawn 12x life, and the card says so
export const NUC_R = NUC_UM * PX_PER_UM * NUC_GAIN;              // 6 px radius
export const UV_S = 1.3;           // the ultraviolet on the egg's own nucleus
export const MOVE_S = 1.9;         // pipette in, nucleus across, pipette out
export const GROW_S = 8.0;         // weeks of development, on screen
export const POP_S = 0.7;          // the frog growing out of the tadpole tail
export const BATCH_S = 4.6;        // fifty attempts, one dot at a time
export const UNWIND_S = 3.6;       // the egg's proteins letting the chromatin go

export const TRIES = 50;
export const N_STOP = 40;          // nothing to show for it
export const N_PART = 8;           // part of the way, then nothing
export const N_TADPOLE = 2;        // reached a swimming tadpole: N_FROG of them, the rest not
export const N_FROG = 1;           // ... and one of those two became a frog
// The egg's own nucleus, back by the same needle. An illustration of a control
// that does far better and still fails sometimes, not a measured rate: a
// reinsertion control that never failed would be the wrong thing to draw, and
// the lesson's own question says "far more often", not "every time".
export const OWN_OK = 44;

// -- Where everything sits on the 680x520 stage ----------------------------------

export const LAY = {
  dish: { x: 196, y: 376, rx: 140, ry: 62 },
  egg: { x: 196, y: 358, r: EGG_R },
  benchY: 440,
  uv: { x: 92, y: 116 },
  pipHold: { x: 358, y: 60 },      // the holder end of the glass pipette
  pipOut: { x: 306, y: 186 },      // the tip, out in the air
  pipIn: { x: 218, y: 314 },       // the tip, in the egg
  cardA: { x: 414, y: 60, w: 246, h: 140 },     // what developed
  cardB: { x: 414, y: 212, w: 246, h: 246 },    // fifty tries
  grid: { x: 537, y: 336, cols: 10, rows: 5, gap: 24 },
  chip: { hint: 196, statA: 232, statB: 262 },  // dish-area chip lanes
};
const SPAN = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
export const span = SPAN;

export const DONORS = {
  gut: { label: 'gut cell', chip: 'gut cell nucleus', col: 's3' },
  skin: { label: 'skin cell', chip: 'skin cell nucleus', col: 's2' },
  own: { label: "the egg's own", chip: "the egg's own nucleus", col: 's1' },
};
export const DONOR_KEYS = ['gut', 'skin', 'own'];
export const donorOptions = () => DONOR_KEYS.map((k) => ({ value: k, label: DONORS[k].label }));

// The six things a tadpole has to build. Colours are series keys, so a row's
// chip and its chromatin patch are always the same colour.
export const CELL_TYPES = [
  { id: 'muscle', label: 'muscle', col: 's1' },
  { id: 'nerve', label: 'nerve', col: 's5' },
  { id: 'skin', label: 'skin', col: 's2' },
  { id: 'blood', label: 'blood', col: 's6' },
  { id: 'eye', label: 'eye', col: 's7' },
  { id: 'gut', label: 'gut', col: 's3' },
];
export const patchOf = (id) => Math.max(0, CELL_TYPES.findIndex((k) => k.id === id));
export const typeCol = (c, id) => c[CELL_TYPES[patchOf(id)].col];

/** A donor nucleus starts with one set of pages open; the egg's own has them all. */
export function startLoose(donor) {
  if (donor === 'own') return CELL_TYPES.map(() => 1);
  const v = CELL_TYPES.map(() => 0);
  v[patchOf(donor)] = 1;
  return v;
}

export const OUTCOMES = {
  stop: { label: 'stopped', col: 'labelMuted' },
  part: { label: 'partway', col: 'warning' },
  tadpole: { label: 'tadpole', col: 's1' },
  frog: { label: 'frog', col: 'good' },
};

/**
 * Fifty attempts, always the same fifty: eight that get part of the way, forty
 * that stop, and two that reach a swimming tadpole, one of which goes on to
 * become a frog. Seeded, so a batch can never read better than the experiment
 * really was, and the slots are drawn without replacement, so the counts on
 * the grid are always exactly the counts the captions quote. With the egg's
 * own nucleus put back by the same needle, most of the fifty reach a frog.
 */
export function makeRecord(donor) {
  const rnd = mulberry32(1962 + DONOR_KEYS.indexOf(donor));
  const pool = Array.from({ length: TRIES }, (_, i) => i);
  for (let i = pool.length - 1; i > 0; i--) {           // seeded shuffle
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const out = new Array(TRIES).fill('stop');
  if (donor === 'own') {
    for (let i = 0; i < OWN_OK; i++) out[pool[i]] = 'frog';
    return out;
  }
  for (let i = 0; i < N_PART; i++) out[pool[i]] = 'part';
  for (let i = 0; i < N_TADPOLE; i++) out[pool[N_PART + i]] = 'tadpole';
  for (let i = 0; i < N_FROG; i++) out[pool[N_PART + i]] = 'frog';  // a frog is one of the two
  return out;
}

export function countsOf(rec) {
  const n = { stop: 0, part: 0, tadpole: 0, frog: 0 };
  for (const o of rec || []) n[o]++;
  return n;
}

// -- Small drawing pieces --------------------------------------------------------

function cushion(ctx, draw, col) { ctx.fillStyle = darken(col, 0.35); draw(); ctx.fill(); }

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

/** Six little glyphs, one per cell type, centred on (x, y) inside a radius r. */
export const TYPE_ICON = {
  muscle(ctx, col, x, y, r) {
    ctx.save();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const dy of [-0.34, 0.34]) {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.85, y - r * 0.34 + r * dy);
      ctx.lineTo(x + r * 0.85, y + r * 0.34 + r * dy);
      ctx.stroke();
    }
    ctx.restore();
  },
  nerve(ctx, col, x, y, r) {
    ctx.save();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.8, y + r * 0.35);
    ctx.lineTo(x - r * 0.28, y - r * 0.45);
    ctx.lineTo(x + r * 0.28, y + r * 0.45);
    ctx.lineTo(x + r * 0.8, y - r * 0.35);
    ctx.stroke();
    ctx.fillStyle = col;
    for (const [dx, dy] of [[-0.8, 0.35], [0.8, -0.35]]) {
      ctx.beginPath(); ctx.arc(x + r * dx, y + r * dy, r * 0.26, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  },
  skin(ctx, col, x, y, r) {
    ctx.save();
    ctx.fillStyle = col;
    for (let i = 0; i < 3; i++) {
      rrect(ctx, x - r * 0.88 + i * r * 0.62, y - r * 0.44 + (i % 2) * r * 0.3, r * 0.5, r * 0.86, r * 0.22);
      ctx.fill();
    }
    ctx.restore();
  },
  blood(ctx, col, x, y, r) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.16, y + r * 0.06, r * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.45); ctx.fill();
    ctx.restore();
  },
  eye(ctx, col, x, y, r) {
    ctx.save();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.85, y);
    ctx.quadraticCurveTo(x, y - r * 0.85, x + r * 0.85, y);
    ctx.quadraticCurveTo(x, y + r * 0.72, x - r * 0.85, y);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.restore();
  },
  gut(ctx, col, x, y, r) {
    ctx.save();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 44; i++) {
      const u = i / 44, a = u * Math.PI * 2 * 1.9;
      const rad = r * (0.18 + 0.66 * u);
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * 0.9;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  },
};

export function drawTypeIcon(ctx, c, id, x, y, r, col) {
  TYPE_ICON[id]?.(ctx, col || typeCol(c, id), x, y, r);
}

/**
 * The chromatin in one patch. loose = 0 is turns wound tight on the spot;
 * loose = 1 is one open thread lying across the patch. The two crossfade, so
 * an unwinding nucleus is a patch visibly letting go of itself.
 */
export function drawCoil(ctx, x, y, r, loose, col, t, ph = 0) {
  const l = Math.max(0, Math.min(1, loose));
  const tight = 1 - l;
  ctx.save();
  ctx.lineCap = 'round';
  if (tight > 0.02) {
    ctx.globalAlpha *= Math.min(1, tight * 1.5);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    const rad0 = r * (0.42 + 0.5 * tight);
    ctx.beginPath();
    for (let i = 0; i <= 46; i++) {
      const u = i / 46, a = u * Math.PI * 2 * 2.5 + ph, rad = rad0 * (0.4 + 0.6 * u);
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * 0.9;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  if (l > 0.02) {
    ctx.globalAlpha *= Math.min(1, l * 1.5);
    ctx.strokeStyle = lighten(col, 0.3);
    ctx.lineWidth = 3;
    const rad0 = r * (0.34 + 0.56 * l);
    ctx.beginPath();
    for (let i = 0; i <= 46; i++) {
      const u = i / 46, a = u * Math.PI * 2 * 1.05 + ph + t * 0.35;
      const rad = rad0 * (0.35 + 0.65 * u);
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * 0.9;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A nucleus seen small: a violet disc with its chromatin inside. */
export function drawNucleusDot(ctx, c, x, y, r, o = {}) {
  const col = mix(c.bgSurface, c.s5, 0.5);
  const keep = o.keep ?? 1;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  drawCoil(ctx, x, y, r * 0.7, o.loose ?? 0, darken(c.s5, 0.4), o.t ?? 0, o.ph ?? 0);
  if (r >= 9) {
    ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.28, r * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.5); ctx.fill();
  }
  if (keep < 1) {                       // the ultraviolet taking a nucleus away
    ctx.beginPath(); ctx.arc(x, y, r * (1.5 - keep * 0.5), 0, Math.PI * 2);
    ctx.strokeStyle = c.s5; ctx.lineWidth = 3; ctx.globalAlpha *= 0.85; ctx.stroke();
  }
  ctx.restore();
}

// -- The bench apparatus ----------------------------------------------------------

/** The glass pipette: a fine bore that widens to a chunky holder. */
export function drawPipette(ctx, c, hx, hy, tx, ty, o = {}) {
  const dx = tx - hx, dy = ty - hy;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux;
  const wShaft = NEEDLE_PX * 2.1;
  const a = hx, b = hy;
  const tipW = NEEDLE_PX * 0.62;
  const tube = (k, s) => {
    ctx.beginPath();
    ctx.moveTo(a + nx * wShaft * k, b + ny * wShaft * k);
    ctx.lineTo(tx + nx * tipW * k, ty + ny * tipW * k);
    ctx.lineTo(tx - nx * tipW * k, ty - ny * tipW * k);
    ctx.lineTo(a - nx * wShaft * k, b - ny * wShaft * k);
    ctx.closePath();
    ctx.fillStyle = s;
    ctx.fill();
  };
  const glass = lighten(mix(c.bgSurface, c.glass, 0.6), 0.18);
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.save();
  ctx.translate(0, 4);
  tube(1.2, darken(glass, 0.5));
  ctx.restore();
  tube(1, glass);
  // the bright streak down the barrel that makes it read as glass
  ctx.beginPath();
  ctx.moveTo(a + nx * wShaft * 0.42, b + ny * wShaft * 0.42);
  ctx.lineTo(a + ux * len * 0.5 + nx * wShaft * 0.24, b + uy * len * 0.5 + ny * wShaft * 0.24);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.75), 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  // the holder
  ctx.save();
  ctx.translate(a, b);
  ctx.rotate(Math.atan2(uy, ux));
  cushion(ctx, () => rrect(ctx, -2, 5, 42, 20, 9), c.flame);
  rrect(ctx, -2, -1, 42, 20, 9);
  ctx.fillStyle = c.flame; ctx.fill();
  rrect(ctx, 1, -5, 27, 7, 4);
  ctx.fillStyle = lighten(c.flame, 0.45); ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** The ultraviolet lamp on its stand, and its cone on the egg while uv > 0. */
export function drawUvLamp(ctx, c, x, y, t, uv) {
  ctx.save();
  ctx.strokeStyle = darken(mix(c.bgSurface, c.stroke, 0.5), 0.25);
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 22); ctx.lineTo(x - 26, y + 50);
  ctx.stroke();
  ellipse(ctx, x - 30, y + 54, 15, 6, -0.25);
  ctx.fillStyle = darken(mix(c.bgSurface, c.stroke, 0.5), 0.25); ctx.fill();
  ctx.beginPath(); ctx.arc(x - 30, y + 52, 4, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.5); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.4);
  cushion(ctx, () => { ctx.beginPath(); ctx.arc(0, 5, 29, 0, Math.PI * 2); }, c.s5);
  ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2);
  ctx.fillStyle = c.s5; ctx.fill();
  ellipse(ctx, -8, -8, 12, 7, -0.5);
  ctx.fillStyle = lighten(c.s5, 0.5); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.s5, c.bgDeep, 0.4); ctx.fill();
  ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-7 + i * 7, 0);
    ctx.lineTo(-7 + i * 7, i % 2 ? -7 : 7);
    ctx.stroke();
  }
  ctx.restore();
  if (uv <= 0.01) return;
  const gx = x + 20, gy = y + 16;
  const tx = LAY.dish.x, ty = LAY.dish.y - 8;
  ctx.save();
  ctx.globalAlpha *= uv;
  ctx.beginPath();
  ctx.moveTo(gx - 7, gy - 5); ctx.lineTo(gx + 7, gy + 5);
  ctx.lineTo(tx + 92, ty); ctx.lineTo(tx - 92, ty);
  ctx.closePath();
  ctx.fillStyle = alpha(c.s5, 0.22);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const u = (t * 1.5 + i / 3) % 1;
    ctx.beginPath(); ctx.arc(gx + (tx - gx) * u, gy + (ty - gy) * u, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.s5, 0.6); ctx.fill();
  }
  ctx.restore();
}

export function drawDish(ctx, c, d) {
  ctx.save();
  ellipse(ctx, d.x, d.y + 6, d.rx, d.ry);
  ctx.fillStyle = darken(c.bgSurface, 0.45); ctx.fill();
  ellipse(ctx, d.x, d.y, d.rx, d.ry);
  ctx.fillStyle = mix(c.bgSurface, c.s7, 0.22); ctx.fill();
  ellipse(ctx, d.x, d.y - 3, d.rx * 0.9, d.ry * 0.82);
  ctx.fillStyle = mix(c.bgSurface, c.s7, 0.34); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(d.x, d.y, d.rx, d.ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = mix(c.bgSurface, c.glass, 0.8);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha *= 0.55;
  ctx.beginPath();
  ctx.ellipse(d.x, d.y, d.rx * 0.88, d.ry * 0.84, 0, Math.PI * 1.05, Math.PI * 1.55);
  ctx.strokeStyle = lighten(c.s7, 0.6);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/**
 * The egg in its jelly coat. o: { nucK, nucR, cells } - nucK fades the egg's
 * own nucleus under the ultraviolet, cells is cleavage (one body, then 2, 4, 8).
 */
export function drawEgg(ctx, c, x, y, r, t, o = {}) {
  const body = lighten(mix(c.bgSurface, c.s2, 0.6), 0.4);
  ctx.save();
  ctx.strokeStyle = mix(c.bgDeep, c.glass, 0.3);
  ctx.lineWidth = 2;
  for (const k of [1.28, 1.14]) {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const rr0 = r * k * (1 + 0.02 * Math.sin(a * 5 + t * 1.2));
      const px = x + Math.cos(a) * rr0, py = y + Math.sin(a) * rr0 * 0.97;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(x, y + 5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(body, 0.42); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = body; ctx.fill();
  // the pigmented animal pole on top
  ctx.beginPath(); ctx.arc(x, y - r * 0.3, r * 0.52, 0, Math.PI * 2);
  ctx.fillStyle = darken(body, 0.26); ctx.fill();
  const n = o.cells ? (o.cells < 0.28 ? 1 : o.cells < 0.55 ? 2 : o.cells < 0.82 ? 4 : 8) : 0;
  if (n > 1) {
    const col = mix(body, c.s3, 0.5);
    const cr = n <= 2 ? r * 0.3 : r * 0.18;
    for (let i = 0; i < n; i++) {
      const gx = n <= 2 ? (i ? 1 : -1) : (i % 2 ? 1 : -1);
      const gy = n <= 2 ? 0 : (i < 2 ? -1 : 1);
      const px = x + gx * cr * (n <= 2 ? 1.15 : 1.05);
      const py = y - r * 0.14 + gy * cr * (n <= 2 ? 0 : 1.1);
      ctx.beginPath(); ctx.arc(px, py + 2, cr, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.35); ctx.fill();
      ctx.beginPath(); ctx.arc(px, py, cr, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
    }
  }
  ellipse(ctx, x - r * 0.4, y + r * 0.34, r * 0.26, r * 0.13, -0.5);
  ctx.fillStyle = lighten(body, 0.5); ctx.fill();
  if (o.nucK) {
    drawNucleusDot(ctx, c, x, y + r * 0.1, o.nucR ?? NUC_R, { keep: o.nucK, t, ph: 0.7 });
  }
  ctx.restore();
}

// -- The creatures -------------------------------------------------------------------

function drawTail(ctx, x, y, L, t, w0, col, amp = 1) {
  const N = 22;
  const at = (u) => [x - L * u, y + Math.sin(u * 4.4 - t * 7) * L * 0.11 * amp * u];
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const [px, py] = at(i / N);
    const hw = w0 * (1 - (i / N) * 0.88);
    i ? ctx.lineTo(px, py - hw) : ctx.moveTo(px, py - hw);
  }
  for (let i = N; i >= 0; i--) {
    const [px, py] = at(i / N);
    ctx.lineTo(px, py + w0 * (1 - (i / N) * 0.88));
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}

/**
 * A tadpole. g grows it, mood changes the face. No eye is drawn when
 * o.eye is false - in the gene-discarding world there is no eye to look at.
 */
export function drawTadpole(ctx, c, x, y, s, t, o = {}) {
  const g = o.g ?? 1;
  const r = 15 * s * (0.42 + 0.58 * g);
  const col = o.col || mix(c.bgSurface, c.s3, 0.4);
  ctx.save();
  drawTail(ctx, x - r * 0.4, y, r * 2.7, t, r * 0.5, darken(col, 0.24), o.wiggle ?? 1);
  ctx.beginPath(); ctx.arc(x - r * 0.4, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  blob(ctx, x, y, r, r * 0.94, 8, 0.05, t * 1.6);
  ctx.fillStyle = col; ctx.fill();
  if (r >= 8) {
    ellipse(ctx, x - r * 0.3, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
    ctx.fillStyle = lighten(col, 0.45); ctx.fill();
  }
  if (o.eye !== false && r >= 4) {
    for (const sgn of [-1, 1]) {
      ellipse(ctx, x + sgn * r * 0.3, y - r * 0.14, r * 0.2, r * 0.23);
      ctx.fillStyle = lighten(col, 0.88); ctx.fill();
      ellipse(ctx, x + sgn * r * 0.3 + r * 0.06, y - r * 0.12, r * 0.11, r * 0.13);
      ctx.fillStyle = darken(col, 0.8); ctx.fill();
    }
  }
  const m = o.mood === 'sad' ? 1.18 * Math.PI : o.mood === 'x' ? 0.5 * Math.PI : 0.15 * Math.PI;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, r * 0.3, m, m + 0.7 * Math.PI);
  ctx.strokeStyle = darken(col, 0.72);
  ctx.lineWidth = Math.max(2, r * 0.13);
  ctx.lineCap = 'round';
  ctx.stroke();
  if (o.mood === 'x' && r >= 6) {
    ctx.strokeStyle = darken(col, 0.75);
    ctx.lineWidth = Math.max(2, r * 0.13);
    for (const sgn of [-1, 1]) {
      const ex = x + sgn * r * 0.3, ey = y - r * 0.14, e = r * 0.18;
      ctx.beginPath();
      ctx.moveTo(ex - e, ey - e); ctx.lineTo(ex + e, ey + e);
      ctx.moveTo(ex + e, ey - e); ctx.lineTo(ex - e, ey + e);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A little frog: a squat body, two eyes up top, splayed legs, a wide mouth. */
export function drawFrog(ctx, c, x, y, s, t, mood = 'ok') {
  const col = c.s3;
  const R = 22 * s;
  const hop = mood === 'happy' ? Math.abs(Math.sin(t * 3)) * 3 * s : 0;
  ctx.save();
  ctx.translate(0, -hop);
  for (const sgn of [-1, 1]) {                       // hind legs, out to the sides
    ctx.save();
    ctx.translate(x + sgn * R * 0.6, y + R * 0.3);
    ctx.rotate(sgn * 0.45);
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = R * 0.32; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(R * 0.66, R * 0.2); ctx.lineTo(R * 0.96, R * 0.54);
    ctx.stroke();
    ctx.lineWidth = R * 0.18;
    ctx.beginPath();
    ctx.moveTo(R * 0.96, R * 0.54); ctx.lineTo(R * 1.3, R * 0.44);
    ctx.stroke();
    ctx.restore();
  }
  for (const sgn of [-1, 1]) {                       // front feet
    ctx.beginPath();
    ctx.arc(x + sgn * R * 0.44, y + R * 0.62, R * 0.19, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.14); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(x, y + 4, R * 0.94, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.42); ctx.fill();
  blob(ctx, x, y, R, R * 0.82, 8, 0.05, t * 1.4);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - R * 0.32, y - R * 0.34, R * 0.28, R * 0.15, -0.4);
  ctx.fillStyle = lighten(col, 0.45); ctx.fill();
  for (const sgn of [-1, 1]) {                       // the two big eyes
    const ex = x + sgn * R * 0.44, ey = y - R * 0.5;
    ctx.beginPath(); ctx.arc(ex, ey + 2, R * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.42); ctx.fill();
    ctx.beginPath(); ctx.arc(ex, ey, R * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.42); ctx.fill();
    ctx.beginPath(); ctx.arc(ex, ey, R * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, col, 0.1); ctx.fill();
    sparkle(ctx, ex - R * 0.09, ey - R * 0.09, R * 0.08, c.label);
  }
  ctx.beginPath();
  ctx.arc(x, y + R * 0.08, R * 0.42, mood === 'happy' ? 0.1 * Math.PI : 1.14 * Math.PI, 0.9 * Math.PI);
  ctx.strokeStyle = darken(col, 0.62);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** What the gene-discarding world grows: a shapeless mass of gut lining. */
export function drawGutLump(ctx, c, x, y, s, t, g = 1) {
  const col = lighten(mix(c.bgSurface, c.s3, 0.5), 0.22);
  const R = 46 * s * (0.45 + 0.55 * g);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 5, R, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4); ctx.fill();
  blob(ctx, x, y, R * 1.06, R * 0.9, 7, 0.17, t * 1.1);
  ctx.fillStyle = col; ctx.fill();
  ctx.save();
  ctx.globalAlpha *= 0.55;
  ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a0 = t * 0.5 + i * 2.1;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a0) * R * 0.18, y + Math.sin(a0) * R * 0.12, R * 0.6, a0, a0 + 1.9);
    ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, x - R * 0.3, y - R * 0.4, R * 0.3, R * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.4); ctx.fill();
  // no eyes were made: only a flat line where a mouth would be
  ctx.beginPath();
  ctx.moveTo(x - R * 0.24, y + R * 0.24);
  ctx.quadraticCurveTo(x, y + R * 0.06, x + R * 0.24, y + R * 0.24);
  ctx.strokeStyle = darken(col, 0.62);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

// -- The tape, whole or a fragment --------------------------------------------------

/**
 * A length of tape. full = false is a nucleus that has thrown the rest away:
 * the ribbon stops short and ends in a torn zigzag with two scraps falling.
 */
export function drawTape(ctx, c, x0, y, w, h, t, full = true, col = null) {
  const ink = col || c.s5;
  const N = 64;
  const endU = full ? 1 : 0.6;
  const wave = (u) => Math.sin(u * Math.PI * 2.4 + t * 0.5) * h * 0.4;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [k, al] of [[0.74, 0.4], [1, 1]]) {
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * endU;
      const px = x0 + u * w, py = y + wave(u) * k;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.globalAlpha = al;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (!full) {
    const ex = x0 + w * endU, ey = y + wave(endU);
    ctx.beginPath();
    ctx.moveTo(ex, ey - h * 0.24); ctx.lineTo(ex + 5, ey + h * 0.1);
    ctx.lineTo(ex - 3, ey + h * 0.26); ctx.lineTo(ex + 4, ey + h * 0.42);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.stroke();
    for (const [dx, r] of [[13, 3], [23, 2.4]]) {
      ctx.beginPath();
      ctx.arc(ex + dx, ey + ((t * 20) % 14) - 7, r, 0, Math.PI * 2);
      ctx.fillStyle = darken(ink, 0.2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// -- Reusable panels ----------------------------------------------------------------

/**
 * The six cell types, one icon + pill each, a tick once that cell is made.
 * cols = 2 lays them out as two columns of three, each tick beside its own pill.
 */
export function drawTypeList(ctx, c, box, o = {}) {
  const keys = o.keys || CELL_TYPES.map((k) => k.id);
  const cols = o.cols || 1;
  const per = Math.ceil(keys.length / cols);
  const rowH = Math.min(30, (box.h - 16) / per);
  const colW = (box.w - 20) / cols;
  keys.forEach((id, i) => {
    const col = typeCol(c, id);
    const made = !!o.made?.includes(id);
    const ci = Math.floor(i / per), ri = i % per;
    const y = box.y + 8 + rowH / 2 + ri * rowH;
    const x = box.x + 12 + ci * colW;
    if (o.mark === id) {
      ctx.beginPath(); ctx.arc(x + 24, y, 14, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, col, 0.3); ctx.fill();
    }
    if (made) {
      const g = o.pulse?.id === id ? 1 + 0.25 * Math.sin(o.pulse.t * 7) : 1;
      ctx.save();
      ctx.strokeStyle = c.good; ctx.lineWidth = 3 * g; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 6 * g, y); ctx.lineTo(x - 2 * g, y + 4 * g); ctx.lineTo(x + 7 * g, y - 5 * g);
      ctx.stroke();
      ctx.restore();
    }
    if (!made && o.cross) {
      ctx.save();
      ctx.strokeStyle = c.bad; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 6); ctx.lineTo(x + 5, y + 6);
      ctx.moveTo(x + 5, y - 6); ctx.lineTo(x - 9, y + 6);
      ctx.stroke();
      ctx.restore();
    }
    drawTypeIcon(ctx, c, id, x + 24, y, 8.5, made ? col : mix(c.bgSurface, c.labelMuted, 0.8));
    pill(ctx, c, CELL_TYPES[patchOf(id)].label, x + 36, y, {
      bg: made ? col : mix(c.bgSurface, c.labelMuted, 0.82),
      size: 14, align: 'left',
    });
  });
}

/** The fifty-try grid: one dot at a time, the successes in the shape of a tadpole. */
export function drawTries(ctx, c, g, o = {}) {
  const { cols, rows, gap } = g;
  const x0 = g.x - ((cols - 1) * gap) / 2;
  const y0 = g.y - ((rows - 1) * gap) / 2;
  const n = o.filled ?? 0;
  for (let i = 0; i < cols * rows; i++) {
    const px = x0 + (i % cols) * gap, py = y0 + Math.floor(i / cols) * gap;
    if (i >= n) {
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.72); ctx.lineWidth = 2; ctx.stroke();
      continue;
    }
    const kind = o.rec?.[i] ?? 'stop';
    const s = i >= n - 1 && o.pulse ? 1 + 0.3 * Math.sin(o.pulse * 8) : 1;
    if (kind === 'stop') {
      ctx.beginPath(); ctx.arc(px, py, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.8); ctx.fill();
    } else if (kind === 'part') {
      ctx.beginPath(); ctx.arc(px, py, 5.4, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning; ctx.lineWidth = 2.5; ctx.stroke();
    } else {
      drawTadpole(ctx, c, px, py, 0.3 * s, o.t ?? 0, {
        g: 1, mood: kind === 'frog' ? 'happy' : 'ok',
        col: kind === 'frog' ? c.s3 : mix(c.bgSurface, c.s1, 0.55), wiggle: 0.45,
      });
    }
  }
}

/** A row of chips chained by measured width, so nothing ever overlaps. */
export function chipRow(ctx, c, items, x, y, o = {}) {
  let px = x;
  for (const [text, col] of items) {
    px += pill(ctx, c, text, px, y, { bg: col, size: o.size ?? 14, align: 'left' }).w + (o.gap ?? 8);
  }
  return px;
}

/** A small disc with its chromatin in it: the same patch, as a list row badge. */
export function drawCoilBadge(ctx, c, x, y, r, loose, col, t, ph = 0) {
  ctx.beginPath(); ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(mix(c.bgSurface, col, 0.28), 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, col, 0.28); ctx.fill();
  drawCoil(ctx, x, y, r * 0.74, loose, darken(col, 0.3), t, ph);
}

/** Where patch k sits on the magnified nucleus. */
export function patchAt(cx, cy, R, k) {
  const a = -Math.PI / 2 + (k / 6) * Math.PI * 2;
  return { x: cx + Math.cos(a) * R * 0.5, y: cy + Math.sin(a) * R * 0.5, a };
}

/**
 * The Lens view of one nucleus: an envelope of two membranes with pores, and
 * the six chromatin patches on the spool inside it. loose is 0..1 per patch.
 */
export function drawNucleusLens(ctx, c, cx, cy, R, loose, t, o = {}) {
  const inner = mix(c.bgSurface, c.s5, 0.18);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy + 5, R, 0, Math.PI * 2);
  ctx.fillStyle = darken(inner, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = inner; ctx.fill();
  ellipse(ctx, cx - R * 0.34, cy - R * 0.4, R * 0.3, R * 0.14, -0.5);
  ctx.fillStyle = lighten(inner, 0.45); ctx.fill();
  for (let k = 0; k < 6; k++) {
    const p = patchAt(cx, cy, R, k);
    const col = typeCol(c, CELL_TYPES[k].id);
    const l = loose[k] ?? 0;
    const pr = R * 0.24;
    ctx.beginPath(); ctx.arc(p.x, p.y + 3, pr, 0, Math.PI * 2);
    ctx.fillStyle = darken(mix(inner, col, 0.22), 0.3); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
    ctx.fillStyle = mix(inner, col, 0.22); ctx.fill();
    drawCoil(ctx, p.x, p.y, pr * 0.82, l, darken(col, 0.28), t, k * 1.7);
    if (o.openPulse === k) {
      const s = 1 + 0.22 * Math.sin(t * 8);
      ctx.beginPath(); ctx.arc(p.x, p.y, pr * s, 0, Math.PI * 2);
      ctx.strokeStyle = lighten(col, 0.4); ctx.lineWidth = 3; ctx.globalAlpha *= 0.8; ctx.stroke();
    }
  }
  // the envelope: two membranes, and pores where the proteins get in
  const glass = mix(c.bgSurface, c.glass, 0.72);
  for (const [rr_, col, wdt] of [[R, glass, 4], [R - 9, darken(glass, 0.3), 2]]) {
    ctx.beginPath(); ctx.arc(cx, cy, rr_, 0, Math.PI * 2);
    ctx.strokeStyle = col; ctx.lineWidth = wdt;
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
    ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = inner; ctx.fill();
    ctx.strokeStyle = glass; ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.restore();
}

// -- Cells, tape gates, a sheep -------------------------------------------------------

/** One gate on the tape: a tight knot while it is silent, an open ring when copied. */
export function drawGate(ctx, c, x, y, r, open, col, t, ph = 0) {
  ctx.save();
  if (open > 0.5) {
    ctx.beginPath(); ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, col, 0.22); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = lighten(col, 0.25); ctx.lineWidth = 3;
    ctx.stroke();
    // copies coming off it
    for (let i = 0; i < 2; i++) {
      const u = (t * 0.6 + i / 2) % 1;
      ctx.beginPath();
      ctx.arc(x + Math.cos(ph + 0.6) * (r + u * 16), y + Math.sin(ph + 0.6) * (r + u * 16), 2.4, 0, Math.PI * 2);
      ctx.fillStyle = alpha(col, 0.75 * (1 - u));
      ctx.fill();
    }
  } else {
    ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s5, 0.45); ctx.fill();
    drawCoil(ctx, x, y, r * 0.78, 0, lighten(c.s5, 0.45), t, ph);
  }
  ctx.restore();
}

/** A stretch of tape with the six cell-type gates along it. */
export function drawTapeRun(ctx, c, x, y, w, h, open, t, o = {}) {
  const wave = (u) => Math.sin(u * Math.PI * 2.2 + t * 0.4) * h * 0.38;
  ctx.save();
  ctx.lineCap = 'round';
  for (const [k, al] of [[0.76, 0.4], [1, 1]]) {
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const px = x + u * w, py = y + wave(u) * k;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.globalAlpha = al;
    ctx.strokeStyle = c.s5;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();
  CELL_TYPES.forEach((k, i) => {
    const u = (i + 0.5) / 6;
    drawGate(ctx, c, x + u * w, y + wave(u), 10, open[i] ? 1 : 0, typeCol(c, k.id), t, i * 1.7);
  });
  if (o.caption) pill(ctx, c, o.caption, x + w / 2, y + h * 1.5, { bg: c.s5, size: 14 });
}

/** A whole cell with its nucleus inside: one patch open, the rest wound tight. */
export function drawCellWithNucleus(ctx, c, x, y, r, loose, t, o = {}) {
  const body = lighten(mix(c.bgSurface, o.col || c.s4, 0.42), 0.3);
  ctx.save();
  blob(ctx, x, y + 4, r, r * 0.92, 8, 0.05, t * 1.2);
  ctx.fillStyle = darken(body, 0.42); ctx.fill();
  blob(ctx, x, y, r, r * 0.92, 8, 0.05, t * 1.2);
  ctx.fillStyle = lighten(body, 0.22); ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.26, r * 0.14, -0.5);
  ctx.fillStyle = lighten(body, 0.55); ctx.fill();
  const nr = r * 0.56;
  const open = loose.findIndex((v) => v);
  const nx = x - r * 0.12, ny = y + r * 0.16;
  ctx.beginPath(); ctx.arc(nx, ny + 3, nr, 0, Math.PI * 2);
  ctx.fillStyle = darken(mix(c.bgSurface, c.s5, 0.24), 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.24); ctx.fill();
  for (let k = 0; k < 6; k++) {
    const p = patchAt(nx, ny, nr * 0.86, k);
    const col = typeCol(c, CELL_TYPES[k].id);
    ctx.beginPath(); ctx.arc(p.x, p.y, nr * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, col, 0.24); ctx.fill();
    drawCoil(ctx, p.x, p.y, nr * 0.26, loose[k], darken(col, 0.25), t, k * 1.7);
  }
  // a face, the way every other cell in this course has one
  for (const sgn of [-1, 1]) {
    const ex = x + sgn * r * 0.34, ey = y - r * 0.44;
    ellipse(ctx, ex, ey, r * 0.15, r * 0.17);
    ctx.fillStyle = lighten(body, 0.85); ctx.fill();
    ellipse(ctx, ex + sgn * r * 0.03, ey + r * 0.02, r * 0.08, r * 0.09);
    ctx.fillStyle = darken(c.bgDeep, 0.1); ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y - r * 0.2, r * 0.2, open >= 0 ? 0.12 * Math.PI : 1.15 * Math.PI, open >= 0 ? 0.88 * Math.PI : 0.85 * Math.PI);
  ctx.strokeStyle = darken(c.bgDeep, 0.15);
  ctx.lineWidth = Math.max(2.5, r * 0.055);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** Dolly's line: a small sheep, woolly body, dark face, four legs. */
export function drawSheep(ctx, c, x, y, s, t) {
  const wool = lighten(c.bgSurface, 0.62);
  const face = mix(c.bgSurface, c.waste, 0.55);
  const R = 20 * s;
  ctx.save();
  for (const [dx, dy] of [[-0.5, 0.8], [-0.15, 0.85], [0.5, 0.8], [0.82, 0.85]]) {
    ctx.beginPath();
    ctx.moveTo(x + R * dx - R * 0.09, y + R * dy);
    ctx.lineTo(x + R * dx + R * 0.09, y + R * dy);
    ctx.lineTo(x + R * dx + R * 0.09, y + R * (dy + 0.5));
    ctx.lineTo(x + R * dx - R * 0.09, y + R * (dy + 0.5));
    ctx.closePath();
    ctx.fillStyle = darken(face, 0.15); ctx.fill();
  }
  for (const [dx, dy, rr] of [[-0.42, -0.34, 0.5], [0.1, -0.5, 0.52], [0.6, -0.3, 0.48], [-0.05, 0.02, 0.55]]) {
    blob(ctx, x + R * dx, y + R * dy, R * rr, R * rr * 0.9, 7, 0.1, t * 1.3 + dx * 3);
    ctx.fillStyle = darken(wool, 0.22); ctx.fill();
  }
  for (const [dx, dy, rr] of [[-0.42, -0.36, 0.46], [0.1, -0.52, 0.48], [0.6, -0.32, 0.44], [-0.05, -0.04, 0.51]]) {
    blob(ctx, x + R * dx, y + R * dy - 3, R * rr, R * rr * 0.9, 7, 0.1, t * 1.3 + dx * 3);
    ctx.fillStyle = wool; ctx.fill();
  }
  const hx = x + R * 0.92, hy = y - R * 0.3;
  ctx.beginPath(); ctx.ellipse(hx, hy + 2, R * 0.3, R * 0.34, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = darken(face, 0.3); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx, hy, R * 0.28, R * 0.32, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = face; ctx.fill();
  for (const sgn of [-1, 1]) {
    ellipse(ctx, hx + sgn * R * 0.1, hy - R * 0.08, R * 0.08, R * 0.09);
    ctx.fillStyle = darken(face, 0.65); ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(hx - R * 0.22, hy - R * 0.2, R * 0.14, R * 0.07, 0.5 - 0.6, 0, Math.PI * 2);
  ctx.fillStyle = darken(face, 0.25); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(hx - R * 0.24, hy + R * 0.22, R * 0.16, R * 0.11, 0.1, 0, Math.PI * 2);
  ctx.fillStyle = darken(face, 0.45); ctx.fill();
  ctx.restore();
}

/** A Nobel medal: a gold disc on a ribbon. */
export function drawMedal(ctx, c, x, y, s, t) {
  const R = 22 * s;
  const ribbon = c.s6;
  ctx.save();
  ctx.translate(0, Math.sin(t * 1.6) * 2 * s);
  for (const sgn of [-1, 1]) {
    ctx.save();
    ctx.translate(x + sgn * R * 0.42, y + R * 0.5);
    ctx.rotate(sgn * 0.22);
    cushion(ctx, () => rrect(ctx, -R * 0.22, 0, R * 0.44, R * 1.3, R * 0.12), ribbon);
    rrect(ctx, -R * 0.22, -2, R * 0.44, R * 1.3, R * 0.12);
    ctx.fillStyle = ribbon; ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(x, y + 4, R, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s2, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.fillStyle = c.s2; ctx.fill();
  ellipse(ctx, x - R * 0.3, y - R * 0.34, R * 0.28, R * 0.15, -0.5);
  ctx.fillStyle = lighten(c.s2, 0.5); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, R * 0.66, 0, Math.PI * 2);
  ctx.strokeStyle = darken(c.s2, 0.3); ctx.lineWidth = 3; ctx.stroke();
  // the profile on the medal, the way it is really struck
  ctx.beginPath();
  ctx.moveTo(x - R * 0.24, y + R * 0.34);
  ctx.lineTo(x - R * 0.24, y - R * 0.06);
  ctx.arc(x, y - R * 0.06, R * 0.24, Math.PI, 0);
  ctx.lineTo(x + R * 0.24, y + R * 0.34);
  ctx.fillStyle = darken(c.s2, 0.22); ctx.fill();
  ctx.restore();
}

// -- The experiment -----------------------------------------------------------------

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ORDER = (donor) => (donor === 'own'
  ? ['ready', 'move', 'grow', 'pop', 'done']
  : ['ready', 'uv', 'move', 'grow', 'pop', 'done']);

/**
 * One transplant, from a loaded pipette to a frog (or, in the gene-discarding
 * world, to a shapeless mass of gut). step(d) returns the name of the phase
 * that just ended: 'uv', 'transplant', 'grown', 'batched'. busy() is true for
 * every phase but 'ready' and 'done', so the loop parks when the bench settles.
 */
export class GurdonRig {
  constructor(o = {}) {
    this.donor = o.donor || 'gut';
    this.world = o.world || 'real';
    this.bare = !!o.bare;      // true: no ultraviolet and no pipette, straight to development
    this.reset();
  }

  order() { return this.bare ? ['ready', 'grow', 'pop', 'done'] : ORDER(this.donor); }

  reset(donor) {
    if (donor) this.donor = donor;
    this.phase = 'ready';
    this.t = 0;
    this.u = 0;                 // development progress, 0..1
    this.frog = 0;              // the frog's pop, 0..1
    this.kept = [];             // cell types built so far
    this.uvK = 0;               // the lamp's cone
    this.ownK = 1;              // the egg's own nucleus, fading under the ultraviolet
    this.pipU = 0;              // the tip: 0 out in the air, 1 in the egg
    this.nucU = 0;              // the donor nucleus: 0 in the pipette, 1 in the egg
    this.record = null;
    this.unwind = -1;           // chromatin loosening inside the egg, -1 = not started
    this.unT = 0;
    return this;
  }

  get moveS() { return this.donor === 'own' ? MOVE_S * 1.5 : MOVE_S; }
  get busy() { return this.phase !== 'ready' && this.phase !== 'done'; }
  get settled() { return this.phase === 'done'; }
  get filled() {
    if (!this.record) return 0;
    if (this.phase !== 'batch') return this.record.length;
    return Math.min(this.record.length, Math.floor((this.t / BATCH_S) * this.record.length));
  }
  get counts() { return countsOf(this.record); }
  /** The only pages open in a donor nucleus, as a loose fraction per patch. */
  get loose() { return startLoose(this.donor); }

  /** Load the pipette and start: ultraviolet (unless the egg is keeping its own), transplant, grow. */
  run() {
    if (this.busy) return false;
    this.u = 0; this.frog = 0; this.kept = []; this.t = 0;
    this.uvK = 0; this.pipU = 0; this.nucU = 0;
    this.phase = this.order()[1];
    return true;
  }

  /** Fifty attempts at once, one dot at a time. */
  batch() {
    if (this.busy) return false;
    this.record = makeRecord(this.donor);
    this.phase = 'batch';
    this.t = 0;
    return true;
  }

  /** Jump straight to the finished result, for a beat that shows the outcome. */
  settle() {
    this.phase = 'pop';
    this.t = POP_S;
    this.u = 1;
    this.frog = this.world === 'lost' ? 0 : 1;
    this.kept = this.world === 'lost' ? ['gut'] : CELL_TYPES.map((k) => k.id);
    this.next();
  }

  /** The egg's proteins taking the chromatin off its spool, one patch at a time. */
  startUnwind() { this.unwind = 0; this.unT = 0; }

  /** Per-patch looseness: 0..1, given how far the egg has reset the donor. */
  looseAt(k, p) {
    if (this.donor === 'own') return 1;
    const base = startLoose(this.donor);
    const u = this.unwind < 0 ? 0 : this.unwind;
    return Math.max(base[p], k < u ? 1 : 0);
  }

  step(d) {
    let ev = null;
    if (this.unwind >= 0 && this.unwind < 1) {
      this.unT += d;
      this.unwind = Math.min(1, this.unT / UNWIND_S);
      if (this.unwind >= 1) ev = 'unwound';
    }
    if (!this.busy) return ev;
    this.t += d;
    if (this.phase === 'uv') {
      const u = this.t / UV_S;
      this.uvK = u < 0.85 ? 1 : Math.max(0, 1 - (u - 0.85) / 0.15);
      this.ownK = Math.max(0, 1 - this.t / (UV_S * 0.5));
      if (this.t >= UV_S) { ev = 'uv'; this.next(); }
    } else if (this.phase === 'move') {
      const u = this.t / this.moveS;
      if (this.donor === 'own') {
        this.pipU = u < 0.25 ? SPAN(0, 1, u / 0.25)
          : u < 0.62 ? 1
            : SPAN(1, 0, (u - 0.62) / 0.38);
        this.nucU = u < 0.28 ? SPAN(0, 1, (u - 0.25) / 0.03)
          : u < 0.55 ? 1
            : SPAN(1, 0, (u - 0.55) / 0.07);
        this.ownK = this.nucU > 0.5 ? 0 : 1;
      } else {
        this.pipU = u < 0.45 ? SPAN(0, 1, u / 0.45)
          : u < 0.66 ? 1
            : SPAN(1, 0, (u - 0.66) / 0.34);
        this.nucU = SPAN(0, 1, (u - 0.45) / 0.2);
        this.ownK = 0;
      }
      if (this.t >= this.moveS) { ev = 'transplant'; this.next(); }
    } else if (this.phase === 'grow') {
      const u = Math.min(1, this.t / GROW_S);
      this.u = u;
      this.uvK = 0;
      const n = this.world === 'lost'
        ? (u > 0.5 ? 1 : 0)
        : Math.max(0, Math.min(CELL_TYPES.length, Math.floor((u - 0.3) / 0.08) + 1));
      if (n > this.kept.length) {
        this.kept = this.world === 'lost'
          ? ['gut']
          : CELL_TYPES.slice(0, n).map((k) => k.id);
      }
      if (this.t >= GROW_S) this.next();
    } else if (this.phase === 'pop') {
      this.frog = clamp01(this.t / POP_S);
      if (this.t >= POP_S) { ev = 'grown'; this.next(); }
    } else if (this.phase === 'batch') {
      if (this.t >= BATCH_S) { ev = 'batched'; this.next(); }
    }
    return ev;
  }

  next() {
    const order = this.order();
    if (this.phase === 'batch') { this.phase = 'done'; this.t = 0; return; }
    const i = Math.max(0, order.indexOf(this.phase));
    this.phase = order[Math.min(order.length - 1, i + 1)];
    this.t = 0;
  }
}

export { drawKabir };
