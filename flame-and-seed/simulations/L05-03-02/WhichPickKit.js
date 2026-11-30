/**
 * WhichPickKit - lesson L05-03-02, "Drinking and pickup": one cell wall, one
 * bath, and the bubbles that bud off it.
 *
 * The lesson's whole argument is a contrast between two bubbles off the same
 * wall, so everything here is built around one Surface that can be told to
 * bud bubbles anywhere along the wall (the cell drinking) or only at pits
 * lined with receptor pockets (the cell picking). One model, three layouts:
 *
 *   LAY_OBS     the observe scene: the bath and the wall on the left, two
 *               ledger cards on the right, the cell's own face below the wall
 *   LAY_SIDE    the explain scene: two small panels side by side, drink / pick
 *   LAY_WHATIF  the what-if: a wall across the full width, a cell with a face
 *               and a heap that fills up with what it swallowed
 *
 * Numbers (the scene's own; logged in GENERATION-LOG.md):
 *   the bath holds 100 dissolved things per 100, of which ONE is a cholesterol
 *   packet, so the pits find a thing that is 1 in 100 by bumping into it;
 *   one vesicle is drawn with 9 things in it;
 *   a pit vesicle holds 8 packets and 1 other thing, so 8/9 against 1/100 in
 *   the bath - about 90x more concentrated, which the slide rounds to "a
 *   hundred times";
 *   a bubble off the wall anywhere takes 9 things in the bath's proportions.
 *
 * Not a scene: no class here is a StoryScene. Colours are theme tokens and
 * mixes of them only.
 *
 * Positions inside a vesicle are computed at draw time from a fixed layout, and
 * bath drift is a function of the clock rather than integrated state, so a
 * scene that has come to rest holds still (the freeze probe checks that).
 */
import { rr, ellipse, blob, mix, lighten, darken, alpha, font, pill, mulberry32 } from '../shared/StoryKit.js';

// -- The bath: what is dissolved, and how much of it ------------------------------

/** Per 100 dissolved things in the bath. One of the hundred is a packet. */
export const BATH_MIX = { sugar: 68, salt: 25, junk: 6, packet: 1 };
const BATH_N = 100;
/** Things drawn inside one vesicle. */
export const VES_N = 9;
/** Packets inside a vesicle budded at a sharp pit. */
export const PIT_PACKETS = 8;

/** The four dissolved things, each a different shape (the Lens says so). */
const THING = {
  sugar:  { col: 's1', r: 4.4, shape: 'ball' },
  salt:   { col: 's7', r: 4.8, shape: 'diamond' },
  junk:   { col: 's4', r: 6.0, shape: 'blob' },
  packet: { col: 's2', r: 9.2, shape: 'pill' },
};
export const KIND_KEYS = ['sugar', 'salt', 'junk', 'packet'];
export const thingCol = (c, k) => c[THING[k].col];

// -- The layouts -------------------------------------------------------------------

export const LAY_OBS = {
  bath:  { x: 24, y: 46, w: 388, h: 176 },
  wall:  { x0: 24, x1: 412, top: 224, thick: 36 },
  cell:  { x: 24, y: 260, w: 388, h: 236 },
  restY: 318,             // a free vesicle comes to rest here
  goneY: 372,             // ... and is gone (absorbed) by here
  face:  { x: 92, y: 420, r: 50 },
  cardA: { x: 424, y: 40, w: 236, h: 252 },
  cardB: { x: 424, y: 306, w: 236, h: 194 },
  pits:  [90, 218, 346],
};

export const LAY_WHATIF = {
  bath:  { x: 20, y: 34, w: 640, h: 156 },
  wall:  { x0: 20, x1: 660, top: 190, thick: 40 },
  cell:  { x: 20, y: 230, w: 640, h: 270 },
  restY: 344,
  goneY: 372,
  face:  { x: 340, y: 312, r: 40 },
  heap:  { x: 36, y: 380, w: 608, cols: 18, rows: 4 },
  card:  { x: 40, y: 276, w: 200, h: 74 },
  card2: { x: 440, y: 276, w: 200, h: 74 },
  dial:  { x: 132, y: 210 },
  pits:  [300, 470, 590],
};

// -- Drawing one dissolved thing ---------------------------------------------------

/** One ball / diamond / blob / pill, with a cushion shade and a highlight. */
export function drawThing(ctx, c, k, x, y, s = 1, o = {}) {
  const r = THING[k].r * s;
  const col = o.col || thingCol(c, k);
  const shp = o.shape || THING[k].shape;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.rot) { ctx.translate(x, y); ctx.rotate(o.rot); ctx.translate(-x, -y); }
  const body = (dx, dy, k2) => {
    if (shp === 'ball') { ctx.beginPath(); ctx.arc(x + dx, y + dy, k2, 0, Math.PI * 2); }
    else if (shp === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(x, y + dy - k2 * 1.15); ctx.lineTo(x + dx + k2 * 1.05, y + dy);
      ctx.lineTo(x, y + dy + k2 * 1.15); ctx.lineTo(x + dx - k2 * 1.05, y + dy);
      ctx.closePath();
    } else if (shp === 'blob') {
      blob(ctx, x + dx, y + dy, k2, k2 * 0.92, 6, 0.13, o.phase || 0);
    } else {
      rr(ctx, x + dx - k2, y + dy - k2 * 0.66, k2 * 2, k2 * 1.32, k2 * 0.66);
    }
    ctx.fill();
  };
  ctx.fillStyle = darken(col, 0.34);
  body(0, r * 0.16, r * 1.04);
  ctx.fillStyle = col;
  body(0, 0, r);
  if (shp === 'pill') {
    // a fat in a packet: a band across the middle, so it is not just a ball
    rr(ctx, x - r * 0.34, y - r * 0.62, r * 0.68, r * 1.24, r * 0.3);
    ctx.fillStyle = darken(col, 0.22);
    ctx.fill();
  }
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.17, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.restore();
}

/** A packed grid of things inside a circle, for the inside of a vesicle. */
const IN = [
  [-0.40, -0.34], [0.02, -0.40], [0.42, -0.30],
  [-0.44, 0.06], [0.00, 0.02], [0.44, 0.08],
  [-0.30, 0.42], [0.14, 0.40], [0.46, 0.40],
];
export function drawContents(ctx, c, kinds, cx, cy, R, o = {}) {
  const s = (R / 14) * (o.scale ?? 1);
  kinds.forEach((k, i) => {
    const p = IN[i % IN.length];
    drawThing(ctx, c, k, cx + p[0] * R * 0.86, cy + p[1] * R * 0.86, s, o);
  });
}

// -- The bath panel ------------------------------------------------------------------

/**
 * The soup: `cols` x `rows` things on a jittered grid, with a drift that is a
 * function of the clock (never integrated), so a resting scene still rests.
 * o: { packets: draw the one packet too, ring: mark it, dim }
 */
export function makeBath(rng, box, cols, rows, opts = {}) {
  const items = [];
  const cw = box.w / cols, ch = box.h / rows;
  const packetAt = opts.packetAt ?? 1;
  for (let r0 = 0; r0 < rows; r0++) {
    for (let c0 = 0; c0 < cols; c0++) {
      const x = box.x + (c0 + 0.5) * cw + (rng() - 0.5) * cw * 0.72;
      const y = box.y + (r0 + 0.5) * ch + (rng() - 0.5) * ch * 0.62;
      const roll = rng();
      let k = 'sugar';
      if (roll > 0.94) k = 'junk';
      else if (roll > 0.69) k = 'salt';
      if (r0 * cols + c0 === packetAt) k = 'packet';
      items.push({
        k, x, y, s: 0.78 + rng() * 0.44,
        sp: 0.5 + rng() * 0.9,
        ph: rng() * 6.28,
        ax: 3 + rng() * 6,
        ay: 3 + rng() * 6,
      });
    }
  }
  return items;
}

/** The tinted panel the bath sits in: nearly neutral, so the things pop. */
export function drawBathPanel(ctx, c, box, inside = true) {
  const col = mix(c.bgSurface, inside ? c.water : c.raised, inside ? 0.1 : 0.2);
  rr(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = alpha(c.water, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The soup itself. `t` only moves things; it is never stored. */
export function drawBath(ctx, c, items, box, t, o = {}) {
  ctx.save();
  rr(ctx, box.x, box.y, box.w, box.h, 10);
  ctx.clip();
  for (const it of items) {
    if (o.packets === false && it.k === 'packet') continue;
    const x = it.x + Math.sin(t * it.sp + it.ph) * it.ax;
    const y = it.y + Math.cos(t * it.sp * 0.8 + it.ph) * it.ay;
    drawThing(ctx, c, it.k, x, y, it.s, { alpha: o.alpha, phase: it.ph + t });
  }
  ctx.restore();
  if (o.ring) {
    // a soft dashed ring on the one packet, so the eye can find it
    const p = items.find((it) => it.k === 'packet');
    if (p) {
      const x = p.x + Math.sin(t * p.sp + p.ph) * p.ax;
      const y = p.y + Math.cos(t * p.sp * 0.8 + p.ph) * p.ay;
      ctx.save();
      ctx.strokeStyle = c.s2;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

// -- Receptors ----------------------------------------------------------------------

/**
 * A receptor drawn as a pocket in the wall: a cup whose mouth is open to the
 * bath. `blunt` is Kabir's bind-anything pocket - a wide lumpy mouth.
 * `filled` puts a packet down in it.
 */
export function drawReceptor(ctx, c, x, y, w, h, o = {}) {
  const col = o.blunt ? mix(c.s6, c.s2, 0.45) : c.s5;
  const m = o.blunt ? w * 0.9 : w * 0.62;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  // the cup
  ctx.beginPath();
  if (o.blunt) {
    blob(ctx, x, y + h * 0.2, m, h * 0.72, 7, 0.16, o.phase || 0);
  } else {
    ctx.moveTo(x - m, y - h * 0.5);
    ctx.quadraticCurveTo(x - m, y + h * 0.86, x, y + h * 0.86);
    ctx.quadraticCurveTo(x + m, y + h * 0.86, x + m, y - h * 0.5);
    ctx.quadraticCurveTo(x, y + h * 0.06, x - m, y - h * 0.5);
    ctx.closePath();
  }
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  ctx.beginPath();
  if (o.blunt) {
    blob(ctx, x, y + h * 0.1, m * 0.9, h * 0.62, 7, 0.16, (o.phase || 0) + 0.6);
  } else {
    ctx.moveTo(x - m * 0.84, y - h * 0.42);
    ctx.quadraticCurveTo(x - m * 0.84, y + h * 0.66, x, y + h * 0.66);
    ctx.quadraticCurveTo(x + m * 0.84, y + h * 0.66, x + m * 0.84, y - h * 0.42);
    ctx.quadraticCurveTo(x, y - h * 0.2, x - m * 0.84, y - h * 0.42);
    ctx.closePath();
  }
  ctx.fillStyle = col;
  ctx.fill();
  // the mouth, lighter
  ctx.strokeStyle = lighten(col, 0.4);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - m * 0.8, y - h * 0.36);
  ctx.quadraticCurveTo(x, y - h * 0.08, x + m * 0.8, y - h * 0.36);
  ctx.stroke();
  if (o.filled) drawThing(ctx, c, 'packet', x, y + h * 0.22, 0.62, {});
  ctx.restore();
}

// -- A cell, with a face -------------------------------------------------------------

/**
 * The cell: a soft body with a cushion shade, a highlight, a nucleus behind and
 * a face that shows the state.
 * mood: 'watch' (curious), 'happy' (a full store), 'sick' (x eyes, sweat drop)
 */
export function drawCellBody(ctx, c, box, o = {}) {
  const col = mix(c.bgSurface, c.s5, 0.3);
  rr(ctx, box.x, box.y, box.w, box.h, 26);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 26);
  ctx.fillStyle = col;
  ctx.fill();
  // a soft shade under the wall, so the cell reads as a lit pocket
  const g = ctx.createLinearGradient(0, box.y, 0, box.y + 70);
  g.addColorStop(0, alpha(darken(col, 0.55), 0.85));
  g.addColorStop(1, alpha(darken(col, 0.55), 0));
  ctx.fillStyle = g;
  ctx.fillRect(box.x, box.y, box.w, 70);
  ctx.save();
  rr(ctx, box.x, box.y, box.w, box.h, 26);
  ctx.clip();
  // a few things the cell has already swallowed, drifting in the cytoplasm
  for (const s of o.swallowed || []) {
    const x = s.x + Math.sin((o.t || 0) * s.sp + s.ph) * 7;
    const y = s.y + Math.cos((o.t || 0) * s.sp * 0.7 + s.ph) * 5;
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.glass, 0.13);
    ctx.fill();
    drawThing(ctx, c, s.k, x, y, s.r / 9, { alpha: 0.55 });
  }
  ctx.restore();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2.5;
  rr(ctx, box.x, box.y, box.w, box.h, 26);
  ctx.stroke();
}

/** The face alone, at (x, y) with radius r. */
export function drawCellFace(ctx, c, x, y, r, mood, t) {
  const blink = Math.sin(t * 1.1) > 0.965 ? 0.16 : 1;
  const ink = darken(c.s5, 0.55);
  ctx.save();
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.42, ey = y - r * 0.12, er = r * 0.24;
    if (mood === 'sick') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - er, ey - er); ctx.lineTo(ex + er, ey + er);
      ctx.moveTo(ex + er, ey - er); ctx.lineTo(ex - er, ey + er);
      ctx.stroke();
    } else {
      ellipse(ctx, ex, ey, er, er * 1.1 * blink);
      ctx.fillStyle = lighten(c.glass, 0.35);
      ctx.fill();
      ellipse(ctx, ex + er * 0.22, ey + er * 0.16, er * 0.52, er * 0.6 * blink);
      ctx.fillStyle = ink;
      ctx.fill();
    }
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'sick') ctx.arc(x, y + r * 0.44, r * 0.2, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'happy') ctx.arc(x, y + r * 0.22, r * 0.24, 0.12 * Math.PI, 0.88 * Math.PI);
  else ctx.arc(x, y + r * 0.3, r * 0.16, 0.15 * Math.PI, 0.7 * Math.PI);
  ctx.stroke();
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * r * 0.66, y + r * 0.26, r * 0.15, r * 0.09);
    ctx.fillStyle = alpha(c.bad, mood === 'sick' ? 0.5 : 0.3);
    ctx.fill();
  }
  if (mood === 'sick') {
    ctx.beginPath();
    ctx.moveTo(x + r * 0.8, y - r * 0.7);
    ctx.quadraticCurveTo(x + r * 0.98, y - r * 0.44, x + r * 0.9, y - r * 0.3);
    ctx.quadraticCurveTo(x + r * 0.78, y - r * 0.36, x + r * 0.78, y - r * 0.48);
    ctx.quadraticCurveTo(x + r * 0.78, y - r * 0.58, x + r * 0.8, y - r * 0.7);
    ctx.fillStyle = lighten(c.s1, 0.4);
    ctx.fill();
  }
  ctx.restore();
}

// -- Ledger card bits ----------------------------------------------------------------

/** Text inside a card, left aligned. */
export function cardText(ctx, c, x, y, text, o = {}) {
  ctx.font = font(c, o.weight || 700, o.size || 15, o.display);
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = o.col || c.label;
  ctx.fillText(text, x, y);
}

/**
 * A share bar: a track with a filled part, for "1 in 100" against "8 of 9".
 * fill must be 0..1 and is held by the caller, not recomputed per frame.
 */
export function drawShareBar(ctx, c, x, y, w, h, fill, col, o = {}) {
  const track = mix(c.bgDeep, c.raised, 0.6);
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(track, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = track;
  ctx.fill();
  const f = Math.max(0, Math.min(1, fill));
  if (f > 0) {
    rr(ctx, x, y, Math.max(h, w * f), h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  if (o.ticks) {
    ctx.strokeStyle = alpha(c.labelMuted, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 1; i < o.ticks; i++) {
      const tx = x + (w * i) / o.ticks;
      ctx.moveTo(tx, y + 1); ctx.lineTo(tx, y + h - 1);
    }
    ctx.stroke();
  }
}

// -- The surface ----------------------------------------------------------------------

const FILL_S = 0.85;    // the dimple deepening
const CUT_S = 1.5;      // ... and pinching off
const GIVEUP_S = 1.4;   // a pit with nothing to collect gives up and flattens
const REST_S = 1.0;     // a free vesicle sitting still before it is absorbed
const FADE_S = 0.7;
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) * (1 - u));

/**
 * The wall and the bubbles on it.
 * o: { wall: {x0,x1,top,thick}, pits: [x], dimpleW, dimpleD, restY, goneY,
 *      bath: box, bathCols, bathRows, bathItems, face }
 * Fields the scene may set at any time: `packets` (is the thing the pits
 * collect still in the bath?) and `blunt` (receptors that bind anything).
 */
export class Surface {
  constructor(rng, o) {
    this.rng = rng;
    this.seed = o.seed ?? null;   // the number behind `rng`, for reseeding
    this.wall = o.wall;
    this.pitX = o.pits || [];
    this.dimpleW = o.dimpleW || 42;
    this.dimpleD = o.dimpleD || 26;
    this.pitsPerDimple = o.pitsPerDimple || 3;   // receptor cups across one dimple
    this.pocketScale = o.pocketScale || 1;
    this.restY = o.restY;
    this.goneY = o.goneY;
    this.bath = o.bath || null;
    this.bathItems = o.bathItems || [];
    this.face = o.face || null;
    this.inside = o.inside || null;      // the cell body box, drawn under the wall
    this.packets = true;
    this.blunt = false;
    this.hold = false;        // a vesicle that stays put instead of fading
    this.ring = true;         // mark the bath's one packet with a dashed ring
    this.vesR = o.vesR || 16;  // how big a pinched-off vesicle is drawn
    this.live = true;                    // bud new bubbles on a cadence
    this.spawnT = 0.3;
    this.cadence = 1.25;
    this.scriptLeft = 0;                 // a scripted run: vesicles still to bud
    this.scriptPit = false;
    this.buds = [];
    this.ves = [];
    this.events = [];
    // what the cell has already swallowed, drifting in the cytoplasm
    this.swallowed = [];
    if (this.inside) {
      const b = this.inside;
      for (let i = 0; i < 12; i++) {
        this.swallowed.push({
          k: KIND_KEYS[Math.floor(rng() * 3)],
          x: b.x + 26 + rng() * (b.w - 52),
          y: b.y + 70 + rng() * (b.h - 104),
          r: 7 + rng() * 4,
          sp: 0.3 + rng() * 0.5,
          ph: rng() * 6.28,
        });
      }
    }
  }

  /** Wipe the wall and start again. `seed` re-arms the scripted run. */
  reset(o = {}) {
    if (o.pits != null) this.pitX = o.pits;
    if (o.packets != null) this.packets = o.packets;
    if (o.blunt != null) this.blunt = o.blunt;
    this.buds = [];
    this.ves = [];
    this.events = [];
    this.spawnT = 0.15;
    this.scriptLeft = 0;
    this.scriptPit = false;
  }

  /** A scripted run of n vesicles, at pits if there are any. */
  start(n, pit, cadence) {
    this.reset();
    this.scriptLeft = n;
    this.scriptPit = pit;
    if (cadence) this.cadence = cadence;
    this.spawnT = 0.2;
  }

  /** One bubble, now: 'pit' or 'anywhere'. */
  one(kind) {
    const x = kind === 'pit' && this.pitX.length
      ? this.pitX[Math.floor(this.rng() * this.pitX.length)]
      : this._freeX();
    this._bud(x, kind === 'pit');
  }

  /** Take the thing out of the bath: pit buds flatten instead of pinching. */
  dropPackets() {
    this.packets = false;
    this.buds = this.buds.filter((b) => !b.pit);
  }

  _freeX() {
    const m = this.dimpleW * 0.9;
    return this.wall.x0 + m + this.rng() * (this.wall.x1 - this.wall.x0 - 2 * m);
  }

  _bud(x, pit) {
    if (pit && !this.packets) {
      // nothing to collect: the pit dimples and then flattens again
      this.buds.push({ x, pit: true, t: 0, depth: 0, w: this.dimpleW, items: [], got: 0, empty: true });
      return;
    }
    const items = [];
    if (pit && !this.blunt) {
      // the packets drift down into the pit mouth from just above the wall
      for (let i = 0; i < PIT_PACKETS; i++) {
        items.push({ k: 'packet', pos: [x + (this.rng() - 0.5) * this.dimpleW * 1.5, this.wall.top - 26 - this.rng() * 18] });
      }
      items.push({ k: this._bathItem(), pos: [x + (this.rng() - 0.5) * this.dimpleW, this.wall.top - 22] });
    } else {
      // anywhere on the wall, or a pocket that binds anything: the bath's own mix
      for (let i = 0; i < VES_N; i++) {
        items.push({ k: this._bathItem(), pos: this._bathNear(x) });
      }
    }
    this.buds.push({ x, pit, t: 0, depth: 0, w: this.dimpleW, items, got: 0 });
  }

  /** A spot in the bath close to x, so a bubble takes what is next to it. */
  _bathNear(x) {
    const b = this.bath;
    if (!b) return [x, this.wall.top - 20];
    const dx = (this.rng() - 0.5) * 130;
    return [
      Math.max(b.x + 8, Math.min(b.x + b.w - 8, x + dx)),
      b.y + 12 + this.rng() * (b.h - 24),
    ];
  }

  /** One thing from the bath, in the bath's proportions (mulberry32, deterministic). */
  _bathItem(force) {
    const r = this.rng();
    let acc = 0;
    for (const k of KIND_KEYS) {
      acc += BATH_MIX[k] / BATH_N;
      if (r <= acc) return force || k;
    }
    return force || 'sugar';
  }

  /** Where a thing sits in the bath before it is taken in (drift is draw-time). */
  _bathPos() {
    const b = this.bath;
    if (!b) return [0, 0];
    return [b.x + this.rng() * b.w, b.y + this.rng() * b.h];
  }

  /** Advance. Returns the events since the last call. */
  advance(d) {
    this.events = [];
    if (this.live || this.scriptLeft > 0) {
      this.spawnT -= d;
      if (this.spawnT <= 0) {
        if (this.scriptLeft > 0) {
          this.scriptLeft -= 1;
          this.spawnT = this.cadence;
          this.one(this.scriptPit ? 'pit' : 'anywhere');
        } else {
          this.spawnT = this.cadence * (0.8 + this.rng() * 0.5);
          this.one(this.pitX.length && this.rng() < 0.45 ? 'pit' : 'anywhere');
        }
      }
    }
    const top = this.wall.top;
    for (const b of this.buds) {
      b.t += d;
      if (b.empty) {
        // a pit with nothing to collect: it deepens, finds nothing, flattens
        b.depth = Math.sin(Math.min(1, b.t / GIVEUP_S) * Math.PI) * 0.5;
        if (b.t >= GIVEUP_S) { this.events.push({ type: 'gaveup', x: b.x }); this.buds.splice(this.buds.indexOf(b), 1); }
        continue;
      }
      const u = Math.min(1, b.t / FILL_S);
      b.depth = ease(u) * (b.pit ? 0.78 : 1);
      b.got = b.pit ? Math.min(PIT_PACKETS, Math.floor(((b.t - FILL_S) / (CUT_S - FILL_S)) * PIT_PACKETS + 1e-6)) : 0;
      if (b.t >= CUT_S) {
        this.buds.splice(this.buds.indexOf(b), 1);
        const sharp = b.pit && !this.blunt;
        const contents = b.items.map((it) => it.k);
        this.ves.push({
          x: b.x, y: this.wall.top + this.wall.thick + 2, vy: 26, t: 0, rest: 0, alpha: 1,
          contents, pit: b.pit, sharp, tag: null, gone: false,
        });
        this.events.push({ type: 'pinch', x: b.x, pit: b.pit, sharp, contents });
        if (b.wanted) {
          this.ves[this.ves.length - 1].tag = true;
          this.events.push({ type: 'tagged', x: b.x, pit: b.pit, sharp, contents: this.ves[this.ves.length - 1].contents });
        }
      }
    }
    for (const v of this.ves) {
      if (v.gone) continue;
      v.t += d;
      if (v.y < this.restY) {
        v.y = Math.min(this.restY, v.y + v.vy * d);
        v.vy = Math.min(120, v.vy + 130 * d);
      } else if (!v.tag && !this.hold) {
        // sitting still for a moment, then the cell takes it in
        v.vy = 0;
        v.rest += d;
        v.alpha = Math.max(0, 1 - (v.rest - REST_S) / FADE_S);
        if (v.alpha <= 0) { v.gone = true; this.events.push({ type: 'absorb', x: v.x, contents: v.contents }); }
      } else {
        // held for the learner to read: nothing about it changes any more
        v.vy = 0;
      }
    }
    this.ves = this.ves.filter((v) => !v.gone);
    return this.events;
  }

  /** Anything still moving that matters. */
  get busy() {
    if (this.buds.length > 0) return true;
    return this.ves.some((v) => v.y < this.restY || (!this.hold && v.alpha < 1));
  }

  /**
   * Empty the wall without touching how it is set up.
   * `fresh` also puts the generator back to its seed, so a wall rebuilt here
   * buds the same bubbles however long the beats before it were watched.
   */
  clear(fresh = false) {
    this.buds = [];
    this.ves = [];
    this.events = [];
    if (fresh && this.seed !== null) this.rng = mulberry32(this.seed);
  }

  /** The apparatus with nothing budding, but any result it already has. */
  drawStill(ctx, c, t) {
    if (this.inside) drawCellBody(ctx, c, this.inside, { t, swallowed: this.swallowed });
    if (this.bath) {
      drawBathPanel(ctx, c, this.bath);
      drawBath(ctx, c, this.bathItems, this.bath, t, { packets: this.packets, ring: false });
    }
    this.drawWall(ctx, c);
    this.drawPits(ctx, c, t);
    this.drawVesicles(ctx, c, t);
  }

  /** Free vesicles not yet absorbed, newest last. */
  get open() { return this.ves; }

  /** The vesicle the learner would tag at (x, y), or null. */
  vesicleNear(x, y, r = 36) {
    let hit = null;
    for (const v of this.ves) {
      const d = Math.hypot(v.x - x, v.y - y);
      if (d < r && (!hit || v.t > hit.t)) hit = v;
    }
    return hit;
  }

  /**
   * A tap on the wall: tag a bubble that is already free, or mark a dimple so
   * the bubble it is about to bud is tagged when it pinches off.
   * Returns { kind: 'tagged' | 'armed', ... } or null.
   */
  tapAt(x, y) {
    const v = this.vesicleNear(x, y);
    if (v) {
      for (const o of this.ves) if (o !== v) o.tag = null;
      v.tag = true;
      v.alpha = 1;
      return { kind: 'tagged', x: v.x, pit: v.pit, sharp: v.sharp, contents: v.contents.slice() };
    }
    for (const b of this.buds) {
      if (Math.abs(b.x - x) > this.dimpleW * 0.8) continue;
      b.wanted = true;
      return { kind: 'armed', x: b.x, pit: b.pit };
    }
    return null;
  }

  /** How deep the wall is dimpled at x, in px. */
  depthAt(x) {
    let d = 0;
    for (const b of this.buds) {
      const u = (x - b.x) / b.w;
      if (u > -1 && u < 1) { const k = 1 - u * u; d += b.depth * k * k; }
    }
    return d * this.dimpleD;
  }

  /** The wall band, with every live dimple cut into its outer face. */
  drawWall(ctx, c) {
    bilayer(ctx, c, this.wall, (x) => this.depthAt(x));
  }

  /** Every receptor cup in a live dimple, and whether it holds a packet. */
  pocketPositions() {
    const out = [];
    const n = this.pitsPerDimple;
    for (const bx of this.pitX) {
      if (this.depthAt(bx) < 5) continue;
      const bud = this.buds.find((b) => b.pit && Math.abs(b.x - bx) < 1);
      for (let i = 0; i < n; i++) {
        const u = (i / (n - 1) - 0.5) * 1.5;
        const rx = bx + u * this.dimpleW * 0.62;
        const ry = this.wall.top + this.depthAt(rx) + 2;
        out.push({
          x: rx,
          y: ry + 6 + 7.5 * this.pocketScale,   // the cup sits in the tail band, mouth at the surface
          filled: !!(bud && !bud.empty && !this.blunt && i < bud.got),
        });
      }
    }
    return out;
  }

  /** Receptor cups sitting in the live dimples, with what is stuck in them. */
  drawPits(ctx, c, t) {
    const spots = this.pocketPositions();
    spots.forEach((s, i) => {
      drawReceptor(ctx, c, s.x, s.y, 13 * this.pocketScale, 15 * this.pocketScale, {
        blunt: this.blunt, filled: s.filled, phase: t * 0.8 + i, alpha: 0.95,
      });
    });
  }

  /** The things a live dimple is taking in, converging on the pit mouth. */
  drawBudContents(ctx, c, t) {
    for (const b of this.buds) {
      const u = Math.min(1, b.t / CUT_S);
      const d = b.depth * this.dimpleD;
      for (let i = 0; i < b.items.length; i++) {
        const it = b.items[i];
        // at a sharp pit only the chosen thing lands; the rest keep drifting
        if (b.pit && i < b.got) continue;
        const [bx, by] = it.pos;
        const e = ease(Math.min(1, Math.max(0, (u - i * 0.035) / 0.72)));
        const x = bx + (b.x - bx) * e;
        const y = by + (this.wall.top + d - by) * e;
        const s = b.pit ? 0.85 : 0.85 * (1 - 0.22 * e);
        drawThing(ctx, c, it.k, x, y, s, { alpha: b.pit ? 0.95 * (1 - 0.8 * e) + 0.2 : 0.95, phase: t });
      }
    }
  }

  /** A ring on a dimple the learner has marked to watch. */
  drawArmed(ctx, c, t) {
    for (const b of this.buds) {
      if (!b.wanted) continue;
      const y = this.wall.top + this.depthAt(b.x) + 4;
      ctx.save();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.ellipse(b.x, y, this.dimpleW * 0.92, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Free vesicles: a bubble of wall with its nine things inside. */
  drawVesicles(ctx, c, t) {
    const head = mix(c.s2, c.bgSurface, 0.3);
    for (const v of this.ves) {
      const R = this.vesR;
      ctx.save();
      ctx.globalAlpha *= v.alpha;
      // the pocket of cytoplasm the bubble carries
      ctx.beginPath();
      ctx.arc(v.x, v.y + 3, R, 0, Math.PI * 2);
      ctx.fillStyle = darken(mix(c.bgDeep, c.s5, 0.2), 0.25);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(v.x, v.y, R, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.s5, 0.24);
      ctx.fill();
      drawContents(ctx, c, v.contents, v.x, v.y, R - 3);
      // the rim is a ring of lipid heads: this was a piece of the wall
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2;
        const hx = v.x + Math.cos(a) * (R - 2), hy = v.y + Math.sin(a) * (R - 2);
        ctx.beginPath(); ctx.arc(hx, hy + 1.4, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = darken(head, 0.34); ctx.fill();
        ctx.beginPath(); ctx.arc(hx, hy, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = head; ctx.fill();
      }
      if (v.tag) {
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.arc(v.x, v.y, R + 8 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /** Everything, in the right order. */
  draw(ctx, c, t) {
    if (this.inside) drawCellBody(ctx, c, this.inside, { t, swallowed: this.swallowed });
    if (this.bath) {
      drawBathPanel(ctx, c, this.bath);
      drawBath(ctx, c, this.bathItems, this.bath, t, { packets: this.packets, ring: this.ring && this.packets });
    }
    this.drawBudContents(ctx, c, t);
    this.drawWall(ctx, c);
    this.drawPits(ctx, c, t);
    this.drawArmed(ctx, c, t);
    this.drawVesicles(ctx, c, t);
    if (this.face) drawCellFace(ctx, c, this.face.x, this.face.y, this.face.r, this.face.mood || 'watch', t);
  }
}

/**
 * The wall as a bilayer: two rows of lipid heads with an oily band between,
 * and a dimple cut into it where depthAt(x) says so. The same drawing serves
 * the live wall, the magnified pit and the stub the big pocket sits in.
 */
function bilayer(ctx, c, wall, depthAt) {
  const { x0, x1, top, thick } = wall;
  const bot = top + thick;
  const oy = (x) => top + depthAt(x);
  const iy = (x) => top + depthAt(x) + thick - 7;
  const head = mix(c.s2, c.bgSurface, 0.3);
  const tail = darken(mix(c.s2, c.bgDeep, 0.55), 0.25);
  ctx.beginPath();
  ctx.moveTo(x0, bot + 6);
  for (let x = x0; x <= x1; x += 4) ctx.lineTo(x, oy(x) + 6);
  ctx.lineTo(x1, bot + 6);
  ctx.closePath();
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 4) ctx.lineTo(x, oy(x) + 5);
  for (let x = x1; x >= x0; x -= 4) ctx.lineTo(x, iy(x) - 3);
  ctx.closePath();
  ctx.fillStyle = tail;
  ctx.fill();
  for (const row of [oy, iy]) {
    for (let x = x0 + 8; x < x1; x += 16) {
      const y = row(x);
      ctx.beginPath(); ctx.arc(x, y + 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = darken(head, 0.34); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = head; ctx.fill();
      ellipse(ctx, x - 2.2, y - 2.4, 2.4, 1.5, -0.5);
      ctx.fillStyle = lighten(head, 0.55); ctx.fill();
    }
  }
}

/** A flat piece of wall, for the stub a magnified pocket sits in. */
export function drawWallStub(ctx, c, x0, x1, top, thick) {
  bilayer(ctx, c, { x0, x1, top, thick }, () => 0);
}
