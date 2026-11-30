/**
 * PruneKit - Book VII.5, "Prune the tip": the plant with a tip and side buds,
 * the hormone the tip makes that holds those buds asleep, the skin panel with
 * its scattered stem cells, and the drawings the three PruneTheTipScene presets
 * share. Not a scene: no simulation class here.
 *
 * The plant. One seedling on a sill, 5 cm tall on day 0, run for a week (8 days).
 * A shoot grows at its own rate, but every growing tip shares one budget, so a
 * plant with many tips makes little on each of them:
 *
 *     rate(n) = TIP_CM_D / (1 + CROWD * (n - 1))     cm a day, n growing tips
 *     H'      = H - H/TAU_D                          the hormone in the stem
 *     H_at(d) = H * exp(-d / FALLOFF)                d = cm below the tip
 *     a bud sleeps while H_at(its node) > SLEEP_NM, and wakes WAKE_D days after
 *     the node first drops under it
 *
 * A live tip keeps the hormone topped up at TIP_NM; pinch it and the hormone
 * fades with a time constant of TAU_D, and within days every bud under it
 * crosses the line and starts a branch. That single chain is the whole lesson.
 *
 * The animal. A patch of skin, nine cells wide and four deep, with a few stem
 * cells scattered through it. A cut empties a block; the nearest stem cells
 * divide, and the daughters slide into the gap and take on the missing job.
 */
import {
  W, rr, ellipse, pill, drawWall, drawShelf, drawSunbeam,
  alpha, mix, lighten, darken, font, sparkle, outBack,
} from '../shared/StoryKit.js';

// -- The numbers (all the sim's own; see the log) ------------------------------

/** Seconds of screen per day of plant time: a week runs in eight seconds. */
export const DAY_S = 1.0;
/** A week. Every run in this lesson is one week. */
export const RUN_DAYS = 8;
/** The seedling's height on day 0, cm. */
export const START_CM = 5;
/** Canvas px per cm, so a 26 cm plant is 286 px tall. */
export const PX_CM = 11;
/** cm a day a single tip makes, in warm weather. */
export const TIP_CM_D = 2.6;
/** How much a new tip takes off every tip: rate = TIP_CM_D / (1 + CROWD*(n-1)). */
export const CROWD = 0.12;
/** The tip's hormone, in relative units. */
export const TIP_NM = 100;
/** The falloff with distance down the stem, cm (e-folding length). */
export const FALLOFF = 30;
/** Days for the hormone to fade to a third once the tip is gone. */
export const TAU_D = 1.0;
/** A bud sleeps while the hormone at its node is above this. */
export const SLEEP_NM = 30;
/** Days a bud must stay under the line before it wakes. */
export const WAKE_D = 1.4;
/** The same, in a plant whose signal was never there. */
export const WAKE_D_NONE = 0.2;
/** A bud forms every 1.8 cm of new stem. */
export const NODE_CM = 1.8;
/** The buds the seedling already carries on day 0, cm up its stem. */
export const FIRST_BUDS = [0.5, 1.4, 2.3, 3.2, 4.1];
/** On a branch: the first bud at 1.6 cm, then one every 2.4 cm. */
export const BR_BUD0 = 1.6;
export const BR_NODE = 2.4;
/** cm a shoot of depth 0, 1, 2 may reach. */
export const MAXLEN = [1e9, 8, 5.5];
/** Only a depth-1 shoot makes buds of its own, so the plant cannot run away. */
export const BUD_DEPTH = 1;
/** A hard stop on the number of shoots, so one bad week cannot fill the canvas. */
export const MAX_SHOOTS = 40;
/** Degrees a new branch leaves its parent's line. */
export const SPREAD = 55;

// -- The skin panel ------------------------------------------------------------

/** The patch of skin: 9 cells wide, 4 deep. Row 0 is the surface. */
export const SK_COLS = 9;
export const SK_ROWS = 4;
export const SK_CW = 22;
export const SK_CH = 20;
export const SK_GAP = 2;
/** Where the cut lands: three cells wide, two deep, centred on this column. */
export const CUT_COL = 4;
export const CUT_W = 3;
export const CUT_D = 2;
/** Days for one stem cell to pinch in two and send a daughter to the gap. */
export const DIV_D = 0.3;
/** Days a daughter takes to slide into its gap. */
export const FILL_D = 0.7;
/** Days before the next stem cell joins in. */
export const NEXT_D = 0.8;

/** The stem cells, as [col, row] in the skin grid. */
export const STEM_AT = [[1, 2], [4, 3], [7, 2]];

/** cm a number, without a trailing .0 */
export function cm(v) {
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} cm`;
}
/** The hormone as a percentage of the tip's, for a gauge. */
export function pct(v) {
  return `${Math.round(v)}%`;
}

// -- Colours, all from the theme -----------------------------------------------

export const stemCol = (c) => mix(c.s3, c.waste, 0.3);
export const leafCol = (c) => c.s3;
export const tipCol = (c) => mix(c.s3, c.label, 0.34);
export const hornCol = (c) => c.s7;
export const potCol = (c) => mix(c.s8, c.waste, 0.34);
export const soilCol = (c) => darken(c.waste, 0.28);
export const sleepCol = (c) => mix(c.s3, c.bgDeep, 0.5);
export const skinCol = (c) => mix(c.bgSurface, c.s4, 0.34);
export const stemCellCol = (c) => c.s2;

// -- Layout --------------------------------------------------------------------

/** Where things sit in the 680x520 design space. */
export const POT = { x: 250, w: 104, base: 470, rim: 404 };
export const SOIL_Y = 402;
/** The seedling already has START_CM of stem, so the main shoot starts here. */
export const ROOT_Y = SOIL_Y - START_CM * PX_CM;
/** The readout / skin panel on the right of the observe scene. */
export const PANEL = { x: 418, y: 66, w: 246, h: 380 };

/** The sill the pot stands on, and the window behind. */
export const SILL_Y = 470;

// -- The plant ----------------------------------------------------------------

let shootSeq = 0;

function makeShoot(o) {
  return {
    id: ++shootSeq, depth: 0, bx: POT.x, by: ROOT_Y, ang: 0, bend: 0, len: 0,
    maxLen: MAXLEN[0], pruned: false, nextBud: 1e9, side: 1, kids: 0, h: 0, ...o,
  };
}

/** The three rings a scene can hang a "this is the reserve" label on. */
export function drawReserve(ctx, c, x, y, r, col, pulse = 0) {
  const rr2 = r * (1 + 0.07 * pulse);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, rr2, 0, Math.PI * 2);
  ctx.fillStyle = alpha(col, 0.16);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, rr2, 0, Math.PI * 2);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/**
 * One plant. reset() puts it back to day 0; step(dd) advances it by dd days and
 * returns the name of something worth logging the first time it happens; draw()
 * paints it. `wakeDays` is 1.4 days with the tip's signal and 0.2 days in a
 * world that never had one.
 */
export class Plant {
  constructor(o) { this.reset(o); }

  reset(o = {}) {
    shootSeq = 0;
    this.k = o.k ?? PX_CM;                 // canvas px per cm for this plant
    this.soilY = o.soilY ?? SOIL_Y;        // where its stem meets the soil
    this.rootY = this.soilY - START_CM * this.k;
    this.days = o.days ?? RUN_DAYS;
    this.day = 0;
    this.running = false;
    this.signalled = o.signalled !== false;   // false = the tip's signal was removed
    this.wakeDays = o.wakeDays ?? (this.signalled ? WAKE_D : WAKE_D_NONE);
    this.budSide = 1;
    this.firstAwake = -1;     // day the first side bud woke, -1 until it does
    this.shoots = [makeShoot({ bx: o.x ?? POT.x, by: this.rootY, len: 0, bend: o.bend ?? 0.05, h: this.signalled ? TIP_NM : 0 })];
    this.buds = [];
    this._addBuds(this.shoots[0], true);
    this.busy = false;
  }

  /** Start a fresh week. */
  run() { this.day = 0; this.running = true; this.busy = true; }

  /** Pinch a tip: no more signal from it, and it stops growing. id omitted = the leader. */
  pinch(id) {
    const s = id == null ? this.leader() : this.shoots.find((q) => q.id === id);
    if (!s || s.pruned) return null;
    s.pruned = true;
    return s;
  }

  /** The tip nearest the top of the plant: what a "prune a tip" button means. */
  leader() {
    let best = null;
    for (const s of this.shoots) {
      if (s.pruned) continue;
      const p = this.tipOf(s);
      if (!best || p.y < best.y) best = { s, y: p.y };
    }
    return best ? best.s : null;
  }

  _addBuds(s, fresh) {
    const steps = s.depth === 0
      ? (fresh ? FIRST_BUDS.slice() : [])
      : s.depth === BUD_DEPTH ? [BR_BUD0] : [];
    for (const at of steps) {
      this.buds.push({
        s, at, side: s.depth === 0 ? (this.budSide = -this.budSide) : (s.side = -s.side),
        awake: false, cool: 0, born: this.day,
      });
    }
    s.nextBud = s.depth === 0
      ? (fresh ? FIRST_BUDS[FIRST_BUDS.length - 1] + NODE_CM : FIRST_BUDS[0])
      : s.depth === BUD_DEPTH ? BR_BUD0 + BR_NODE : 1e9;
  }

  tipOf(s) { return this.pointAt(s, 1); }
  baseOf(s) { return this.pointAt(s, 0); }

  /** A point on a shoot, u = 0 at its base and 1 at its tip. */
  pointAt(s, u) {
    const L = s.len * this.k;
    const a = s.ang;
    const tx = s.bx + Math.sin(a) * L;
    const ty = s.by - Math.cos(a) * L;
    const mx = s.bx + Math.sin(a) * L * 0.5, my = s.by - Math.cos(a) * L * 0.5;
    const cx = mx + Math.cos(a) * s.bend * L * 0.5;
    const cy = my + Math.sin(a) * s.bend * L * 0.5;
    const k = 1 - u;
    return { x: k * k * s.bx + 2 * k * u * cx + u * u * tx, y: k * k * s.by + 2 * k * u * cy + u * u * ty };
  }

  /** The point on a shoot at `cm` cm from its base. */
  pointAtCm(s, cmv) { return this.pointAt(s, Math.max(0, Math.min(1, cmv / Math.max(0.001, s.len)))); }

  /** How tall the plant is, cm, from the soil to its topmost tip. */
  heightCm() {
    let top = this.soilY;
    for (const s of this.shoots) {
      const p = this.tipOf(s);
      if (p.y < top) top = p.y;
    }
    return (this.soilY - top) / this.k;
  }

  /** The tallest shoot, for the leader chip. */
  topShoot() {
    let best = null;
    for (const s of this.shoots) {
      const p = this.tipOf(s);
      if (!best || p.y < best.y) best = { s, y: p.y };
    }
    return best ? best.s : null;
  }

  branches() { return this.shoots.length - 1; }
  awakeBuds() { let n = 0; for (const b of this.buds) if (b.awake) n += 1; return n; }
  /**
   * The hormone the plant is making now, as a fraction of one tip's. Each tip
   * makes the hormone for its own stem, and a pinched tip is not a tip any more,
   * so this is the strongest of the *live* tips: pinch the leader and the
   * readout must fall to nothing, but pinch that too and the branches the buds
   * have already opened are making hormone of their own.
   */
  signalFrac() {
    let h = 0;
    for (const s of this.shoots) if (!s.pruned) h = Math.max(h, s.h);
    return Math.max(0, Math.min(1, h / TIP_NM));
  }
  signalPct() { return Math.round(this.signalFrac() * 100); }

  /** The topmost sleeping bud on the main stem, for the "watch the buds" chip. */
  highestBud() {
    let best = null;
    for (const b of this.buds) {
      if (b.awake || b.s.depth !== 0) continue;
      if (!best || b.at > best.at) best = b;
    }
    return best;
  }

  /** The hormone at a node `dd` cm below its own shoot's tip. */
  atNode(s, dd) { return s.h * Math.exp(-Math.max(0, dd) / FALLOFF); }

  step(dd) {
    if (!this.running || dd <= 0) return;
    const dt = Math.min(dd, this.days - this.day);
    this.day += dt;
    const k = Math.exp(-dt / TAU_D);
    // Each tip makes the hormone for its own stem: while a tip is there the
    // level at the top of its line is held at TIP_NM; pinch it and it fades.
    for (const s of this.shoots) {
      s.h = s.h * k + (!s.pruned && this.signalled ? TIP_NM * (1 - k) : 0);
    }
    let n = 0;
    for (const s of this.shoots) if (!s.pruned && s.len < s.maxLen) n += 1;
    const rate = n ? TIP_CM_D / (1 + CROWD * (n - 1)) : 0;
    for (const s of this.shoots) {
      if (s.pruned || s.len >= s.maxLen) continue;
      s.len = Math.min(s.maxLen, s.len + rate * dt);
    }
    // New buds, and the buds that have been under the line long enough.
    for (const s of this.shoots) {
      while (s.len >= s.nextBud && this.shoots.length < MAX_SHOOTS) {
        const at = s.nextBud;
        s.nextBud += s.depth === 0 ? NODE_CM : BR_NODE;
        this.buds.push({ s, at, side: s.depth === 0 ? (this.budSide = -this.budSide) : (s.side = -s.side), awake: false, cool: 0, born: this.day, x: 0, y: 0 });
      }
    }
    for (const b of this.buds) {
      if (b.awake) continue;
      const dd2 = Math.max(0, b.s.len - b.at);
      if (this.atNode(b.s, dd2) < SLEEP_NM) b.cool += dt;
      else b.cool = 0;
      if (b.cool >= this.wakeDays && this.shoots.length < MAX_SHOOTS) this._wake(b);
    }
    if (this.day >= this.days - 1e-6) { this.day = this.days; this.running = false; }
    this.busy = this.running;
  }

  _wake(b) {
    b.awake = true;
    if (this.firstAwake < 0) this.firstAwake = this.day;
    const p = this.pointAtCm(b.s, b.at);
    const dir = b.s.ang + b.side * (SPREAD * Math.PI / 180);
    const child = makeShoot({
      depth: b.s.depth + 1, bx: p.x, by: p.y, ang: dir,
      bend: b.side * 0.16, maxLen: MAXLEN[Math.min(2, b.s.depth + 1)],
      h: 0,   // a new tip starts dark and fills its own stem over about a day
    });
    b.kid = child.id;
    b.s.kids += 1;
    this.shoots.push(child);
    this._addBuds(child);
  }

    /** Where each bud sits now, for the drawing. */
  budPoint(b) { return this.pointAtCm(b.s, b.at); }
}

/** Where the skin grid's top-left corner sits; a scene sets it before drawing. */
export const SK = { x0: 0, y0: 0 };
export function setSkinOrigin(x, y) { SK.x0 = x; SK.y0 = y; }

// -- Drawing the room ----------------------------------------------------------

/** The warm room: dotted wall, a window with a sun, a beam, and the sill. */
export function drawRoom(ctx, c, t, o = {}) {
  drawWall(ctx, c);
  const wx = o.winX ?? 36, wy = o.winY ?? 34, ww = o.winW ?? 150, wh = o.winH ?? 128;
  if (o.noWindow) {
    // No window: the light comes from above and off to the right, which is all
    // a scene taller than a window needs.
    drawSunbeam(ctx, c, 210, 640, 30, 660, 0, SILL_Y + 4, 0.8);
    drawShelf(ctx, c, 10, W - 10, SILL_Y);
    return;
  }
  // The pane: sky, sun, a far hedge.
  rr(ctx, wx + 5, wy + 5, ww, wh, 10);
  ctx.fillStyle = darken(mix(c.s1, c.bgDeep, 0.25), 0.3);
  ctx.fill();
  rr(ctx, wx, wy, ww, wh, 10);
  ctx.fillStyle = mix(c.s1, c.bgDeep, 0.18);
  ctx.fill();
  ctx.save();
  rr(ctx, wx, wy, ww, wh, 10);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(wx + ww * 0.68, wy + wh * 0.3, 17, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(wx + ww * 0.68, wy + wh * 0.3, 25, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.warning, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(wx - 4, wy + wh);
  for (let i = 0; i <= 7; i += 1) {
    ctx.quadraticCurveTo(wx + (i + 0.5) * (ww / 7) - 8, wy + wh - 26 - (i % 2) * 9, wx + (i + 1) * (ww / 7), wy + wh - 14);
  }
  ctx.lineTo(wx + ww + 4, wy + wh + 4);
  ctx.lineTo(wx - 4, wy + wh + 4);
  ctx.closePath();
  ctx.fillStyle = mix(c.s3, c.bgDeep, 0.42);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2);
  ctx.stroke();
  ctx.restore();
  drawSunbeam(ctx, c, wx + 8, wx + ww - 8, (o.beamX0 ?? 90) - 120, (o.beamX0 ?? 90) + 150, wy + wh, SILL_Y + 4, 0.85);
  drawShelf(ctx, c, 10, W - 10, SILL_Y);
}

/** A terracotta pot with soil, cushion and highlight. */
export function drawPot(ctx, c, x, o = {}) {
  const w = o.w ?? POT.w, base = o.base ?? POT.base, rim = o.rim ?? POT.rim;
  const top = rim + (o.soilDrop ?? 0);
  ctx.save();
  if (o.dim) ctx.globalAlpha *= 0.45;
  // cushion
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 9, base + 5);
  ctx.lineTo(x + w / 2 - 9, base + 5);
  ctx.lineTo(x + w / 2 - 13, top + 5);
  ctx.lineTo(x - w / 2 + 13, top + 5);
  ctx.closePath();
  ctx.fillStyle = darken(potCol(c), 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.lineTo(x + w / 2, base);
  ctx.lineTo(x + w / 2 - 4, top);
  ctx.lineTo(x - w / 2 + 4, top);
  ctx.closePath();
  ctx.fillStyle = potCol(c);
  ctx.fill();
  // rim band
  rr(ctx, x - w / 2 - 5, top - 12, w + 10, 16, 6);
  ctx.fillStyle = darken(potCol(c), 0.32);
  ctx.fill();
  rr(ctx, x - w / 2 - 5, top - 16, w + 10, 16, 6);
  ctx.fillStyle = lighten(potCol(c), 0.16);
  ctx.fill();
  rr(ctx, x - w / 2 - 3, top - 14, w + 6, 5, 3);
  ctx.fillStyle = lighten(potCol(c), 0.4);
  ctx.fill();
  // soil
  ctx.beginPath();
  ctx.ellipse(x, top - 2, w / 2 - 5, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = soilCol(c);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - 6, top - 4, 12, 4, -0.2, 0, Math.PI * 2);
  ctx.fillStyle = lighten(soilCol(c), 0.3);
  ctx.fill();
  ctx.restore();
}

// -- Drawing the plant --------------------------------------------------------

function shootPts(p, s) {
  const pts = [];
  for (let i = 0; i <= 10; i += 1) pts.push(p.pointAt(s, i / 10));
  return pts;
}

function strokePath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}

function drawLeaf(ctx, c, x, y, ang, len, col) {
  ctx.save();
  ctx.translate(x, y + 3);
  ctx.rotate(ang);
  const blade = (k) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.46, -k * len * 0.44, len, 0);
    ctx.quadraticCurveTo(len * 0.46, k * len * 0.44, 0, 0);
    ctx.closePath();
  };
  blade(1);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ctx.translate(0, -3);
  blade(1);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -len * 0.05);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.2, len * 0.84, -len * 0.02);
  ctx.strokeStyle = lighten(col, 0.45);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.08, 0);
  ctx.lineTo(len * 0.9, 0);
  ctx.strokeStyle = darken(col, 0.42);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawMeristem(ctx, c, x, y, r, col, pulse) {
  ellipse(ctx, x, y + 3, r * 1.15, r * 0.95, 0);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ellipse(ctx, x, y, r * 1.15, r * 0.95, 0);
  ctx.fillStyle = col;
  ctx.fill();
  if (pulse > 0) {
    ctx.beginPath();
    ctx.arc(x, y, r * (1.25 + pulse * 0.75), 0, Math.PI * 2);
    ctx.strokeStyle = alpha(col, 0.4 * (1 - pulse));
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  for (let i = 0; i < 3; i += 1) {
    const a = -0.6 + i * 1.2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.42, r * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  ellipse(ctx, x - r * 0.4, y - r * 0.42, r * 0.3, r * 0.16, -0.5);
  ctx.fillStyle = lighten(col, 0.7);
  ctx.fill();
}

function drawScar(ctx, c, x, y, ang, col, sc = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-ang);
  ctx.beginPath();
  ctx.ellipse(0, 3, 6 * sc, 4 * sc, 0, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, 6 * sc, 4 * sc, 0, 0, Math.PI * 2);
  ctx.fillStyle = mix(col, c.bgDeep, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(4, 0);
  ctx.strokeStyle = darken(col, 0.5);
  ctx.stroke();
  ctx.restore();
}

/** A side bud: a closed nub while it sleeps, two little leaves once it is awake. */
function drawBud(ctx, c, x, y, ang, awake, pop, sc = 1) {
  const col = awake ? tipCol(c) : sleepCol(c);
  const s = 1 + (pop > 0 ? 0.35 * outBack(pop) * (1 - pop * 0.2) : 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (!awake) {
    ellipse(ctx, 0, 3, 6, 4.6, ang);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ellipse(ctx, 0, 0, 6, 4.6, ang);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -1.6, -1.6, 2.2, 1.2, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1.4, -0.2, 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = darken(col, 0.5);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    drawLeaf(ctx, c, 0, 0, ang - 0.42, 11 * sc, col);
    drawLeaf(ctx, c, 0, 0, ang + 0.42, 11 * sc, col);
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw a plant. o: { dim, leaves, signal, beads, t, showTip, tipLabel }
 * `beads` rides on the scene clock so the flow keeps moving while the plant rests.
 */
export function drawPlant(ctx, c, p, t, o = {}) {
  const stem = stemCol(c);
  const sc = o.scale ?? 1;
  const shoots = p.shoots.slice().sort((a, b) => a.len - b.len);
  const main = p.shoots[0];
  ctx.save();
  if (o.dim) ctx.globalAlpha *= 0.4;
  // the stem the seedling already had, from the soil up to where growth starts
  if (main && main.by < p.soilY - 1) {
    const w0 = 8.5 * (o.scale ?? 1);
    for (const pass of [0, 1]) {
      ctx.beginPath();
      ctx.moveTo(main.bx, p.soilY + (pass ? 0 : 3.5));
      ctx.lineTo(main.bx, main.by + (pass ? 0 : 3.5));
      ctx.lineCap = 'round';
      ctx.lineWidth = pass ? w0 : w0 * 0.7;
      ctx.strokeStyle = pass ? stem : darken(stem, 0.35);
      ctx.stroke();
    }
    for (const [lv, sd] of [[1.5, 1], [3.2, -1]]) {
      const u = lv / (main.len + START_CM);
      if (u > 1) continue;
      drawLeaf(ctx, c, main.bx, p.soilY - lv * p.k, sd > 0 ? -(0.5 + u * 0.3) : -(Math.PI - 0.5 - u * 0.3),
        (26 - 11 * u) * sc, leafCol(c));
    }
    const a = Math.max(0, Math.min(1, main.h / TIP_NM)) * 0.4;
    if (o.signal !== false && a > 0.02) {
      ctx.beginPath();
      ctx.moveTo(main.bx, p.soilY);
      ctx.lineTo(main.bx, main.by);
      ctx.lineCap = 'round';
      ctx.lineWidth = w0 + 1;
      ctx.strokeStyle = alpha(hornCol(c), a);
      ctx.stroke();
    }
  }
  // stems: a cushion pass then the fill
  for (const pass of [0, 1]) {
    for (const s of shoots) {
      if (s.len < 0.12) continue;
      const pts = shootPts(p, s);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y + (pass ? 0 : 3.5));
      for (let i = 1; i < pts.length; i += 1) {
        const q = pts[i];
        ctx.lineTo(q.x, q.y + (pass ? 0 : 3.5));
      }
      ctx.lineWidth = (pass ? (s.depth === 0 ? 8.5 : 6.5) : (s.depth === 0 ? 6 : 4.5)) * sc;
      ctx.strokeStyle = pass ? stem : darken(stem, 0.35);
      ctx.stroke();
    }
  }
  // the signal, a fading colour down each stem. Each tip makes the hormone for
  // its own stem, so a stem whose tip is gone carries none and a branch tip
  // carries a full one, however quiet the plant's main stem is.
  if (o.signal !== false) {
    for (const s of shoots) {
      if (s.len < 0.4) continue;
      const fr = Math.max(0, Math.min(1, s.h / TIP_NM));
      if (fr < 0.02) continue;
      const pts = shootPts(p, s);
      for (let i = 0; i < pts.length - 1; i += 1) {
        const dd = (1 - i / (pts.length - 1)) * s.len;
        const a = (fr * 0.34) * Math.exp(-dd / FALLOFF * 2.2);
        if (a < 0.02) continue;
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
        ctx.strokeStyle = alpha(hornCol(c), a);
        ctx.lineWidth = (s.depth === 0 ? 9 : 7) * sc;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
  }
  // leaves: one at every node, a little below the bud that sits in its axil
  if (o.leaves !== false) {
    for (const s of shoots) {
      if (s.len < 1.2) continue;
      const step = s.depth === 0 ? NODE_CM : BR_NODE;
      let i = 0;
      for (let cmv = 1.2; cmv < s.len; cmv += step) {
        i += 1;
        const u = cmv / s.len;
        const q = p.pointAtCm(s, cmv);
        const side = i % 2 ? 1 : -1;
        const ang = side > 0 ? -(0.5 + u * 0.3) : -(Math.PI - 0.5 - u * 0.3);
        drawLeaf(ctx, c, q.x, q.y, ang, (26 - 11 * u) * sc, leafCol(c));
      }
    }
  }
  // buds
  for (const b of p.buds) {
    const q = p.pointAtCm(b.s, b.at);
    const ang = b.s.ang + (b.side > 0 ? 1.05 : -1.05);
    const pop = b.awake ? Math.max(0, Math.min(1, 1 - Math.max(0, p.day - b.born) * 0.9)) : 0;
    if (b.s.depth === 0 || b.s.depth === 1) drawBud(ctx, c, q.x, q.y, ang, b.awake, pop, sc);
  }
  // tips
  for (const s of shoots) {
    if (s.len < 0.3) continue;
    const q = p.tipOf(s);
    if (s.pruned) drawScar(ctx, c, q.x, q.y, s.ang, stem, sc);
    else drawMeristem(ctx, c, q.x, q.y, (s.depth === 0 ? 8 : 6) * sc, tipCol(c), s.depth === 0 ? (o.tipPulse ?? 0) : 0);
  }
  ctx.restore();
}

/** Hormone beads riding the tip's signal down the stem. Pure decoration. */
export function drawBeads(ctx, c, p, t, o = {}) {
  ctx.save();
  ctx.fillStyle = hornCol(c);
  for (const s of p.shoots) {
    if (s.len < 0.5) continue;
    const fr = Math.max(0, Math.min(1, s.h / TIP_NM));
    if (fr < 0.04) continue;
    const n = s.depth === 0 ? 7 : 3;
    for (let i = 0; i < n; i += 1) {
      const u = ((t * 0.22 + i / n) % 1);
      const q = p.pointAt(s, 1 - u);
      const a = fr * (1 - u) * 0.85;
      if (a < 0.03) continue;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 3 * (o.scale ?? 1), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// -- The readout card ----------------------------------------------------------

/** A panel card with a title, a big value and a stack of labelled readings. */
export function drawReadout(ctx, c, box, title, big, rows) {
  drawCardAt(ctx, c, box);
  pill(ctx, c, title, box.x + 14, box.y + 20, { bg: c.labelMuted, size: 14, align: 'left' });
  if (big) {
    ctx.save();
    ctx.font = font(c, 800, 34, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(big.text, box.x + 16, box.y + 60);
    ctx.restore();
    if (big.sub) {
      pill(ctx, c, big.sub.text, box.x + box.w - 16, box.y + 60, { bg: big.sub.bg ?? c.accent, size: 14, align: 'right' });
    }
  }
  let y = box.y + (big ? 104 : 60);
  for (const r of rows) {
    ctx.save();
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.label, box.x + 16, y);
    ctx.restore();
    const pop = r.pop ? 1 + 0.16 * (1 - r.pop) : 1;
    ctx.save();
    ctx.font = font(c, 800, Math.round(19 * pop), true);
    ctx.fillStyle = r.col ?? c.label;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(r.value, box.x + box.w - 16, y);
    ctx.restore();
    y += 34;
  }
  return y;
}

/** The card itself, so a scene can draw one and put its own things inside. */
export function drawCardAt(ctx, c, box, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/** A horizontal gauge with a scale, for the tip's signal. */
export function drawGauge(ctx, c, x, y, w, h, frac, col, o = {}) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.28);
  ctx.fill();
  const fw = Math.max(h, w * Math.max(0, Math.min(1, frac)));
  if (fw > h * 0.6) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, fw, h);
    ctx.clip();
    rr(ctx, x, y, Math.max(fw, h), h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
  if (o.mark != null) {
    const mx = x + w * o.mark;
    ctx.beginPath();
    ctx.moveTo(mx, y - 4);
    ctx.lineTo(mx, y + h + 4);
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

// -- The skin panel -----------------------------------------------------------

/** Cell kind at (col,row) in a fresh patch of skin. */
function freshKind(col, row) {
  for (const [sc, sr] of STEM_AT) if (sc === col && sr === row) return 'stem';
  return 'skin';
}

/**
 * A patch of skin with a few stem cells in it. cut() takes a bite out of the
 * surface; step(dd) runs the divisions and the daughters sliding into the gap.
 * `dividing` counts the stem cells that have pinched in two; `left` is how much
 * of the gap is still empty.
 */
export class Skin {
  constructor() { this.reset(); }

  reset() {
    this.kind = [];
    for (let r = 0; r < SK_ROWS; r += 1) {
      this.kind[r] = [];
      for (let c = 0; c < SK_COLS; c += 1) this.kind[r][c] = freshKind(c, r);
    }
    this.gaps = [];
    this.fillers = [];
    this.dividing = 0;
    this.closedDay = -1;
    this.day = 0;
    this.queued = [];
    this.nextAt = -1;
    this.woken = null;
    this.busy = false;
    this.cutCol = -1;
    this.t = 0;
  }

  /**
   * Take a bite out of the surface. The mending waits for the learner to run it,
   * so nothing happens on screen until they do. False when it is already cut.
   */
  cut(col = CUT_COL) {
    if (this.cutCol >= 0) return false;
    const c0 = Math.max(0, Math.min(SK_COLS - CUT_W, col - ((CUT_W - 1) / 2 | 0)));
    for (let r = 0; r < CUT_D; r += 1) {
      for (let i = 0; i < CUT_W; i += 1) {
        this.kind[r][c0 + i] = 'gone';
        this.gaps.push({ c: c0 + i, r });
      }
    }
    this.cutCol = c0 + ((CUT_W - 1) / 2 | 0);
    this.queued = this.gaps.slice();
    this.woken = this._nearestStem();
    this.nextAt = DIV_D;
    this.day = 0;
    return true;
  }

  left() { return this.queued.length; }

  _nearestStem() {
    let best = null;
    for (let r = 0; r < SK_ROWS; r += 1) {
      for (let c = 0; c < SK_COLS; c += 1) {
        if (this.kind[r][c] !== 'stem') continue;
        const d = Math.abs(c - this.cutCol) + r * 1.5;
        if (!best || d < best.d) best = { c, r, d, stock: 2 };
      }
    }
    return best;
  }

  _nextStem() {
    if (!this.woken || this.woken.stock <= 0) this.woken = this._nearestStem();
    return this.woken && this.woken.stock > 0 ? this.woken : null;
  }

  step(dd) {
    if (!this.running || dd <= 0) return;
    const dt = Math.min(dd, 0.05);
    this.day += dt;
    this.t += dt;
    if (this.nextAt >= 0 && this.day >= this.nextAt) {
      const s = this.queued.length ? this._nextStem() : null;
      if (s) {
        s.stock -= 1;
        this.dividing += 1;
        for (let i = 0; i < 2 && this.queued.length; i += 1) {
          const g = this.queued.shift();
          this.fillers.push({ from: { c: s.c, r: s.r }, to: g, u: 0 });
        }
        this.nextAt = this.day + NEXT_D;
      } else this.nextAt = -1;
    }
    for (const f of this.fillers) f.u = Math.min(1, f.u + dt / FILL_D);
    for (let i = this.fillers.length - 1; i >= 0; i -= 1) {
      const f = this.fillers[i];
      if (f.u >= 1) {
        this.kind[f.to.r][f.to.c] = 'skin';
        this.fillers.splice(i, 1);
      }
    }
    if (!this.queued.length && !this.fillers.length && this.nextAt < 0) {
      this.closedDay = this.day;
      this.running = false;
      this.busy = false;
    }
  }

  cellXY(c, r) {
    return {
      x: SK.x0 + c * (SK_CW + SK_GAP) + SK_CW / 2,
      y: SK.y0 + r * (SK_CH + SK_GAP) + SK_CH / 2,
    };
  }
}

/** One cell of skin: cushion, fill, nucleus, highlight. */
function drawSkinCell(ctx, c, x, y, kind, on) {
  const w = SK_CW, h = SK_CH;
  const col = kind === 'stem' ? stemCellCol(c) : skinCol(c);
  rr(ctx, x - w / 2, y - h / 2 + 3, w, h, 7);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 7);
  ctx.fillStyle = col;
  ctx.fill();
  if (kind === 'stem') {
    rr(ctx, x - w / 2 + 1.5, y - h / 2 + 1.5, w - 3, h - 3, 6);
    ctx.fillStyle = lighten(col, 0.24);
    ctx.fill();
    sparkle(ctx, x, y, 7, alpha(lighten(col, 0.6), on ? 0.9 : 0.5));
  } else {
    ctx.beginPath();
    ctx.arc(x + 1, y + 1, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    rr(ctx, x - w / 2 + 3, y - h / 2 + 3, 7, 3, 1.5);
    ctx.fillStyle = lighten(col, 0.42);
    ctx.fill();
  }
}

/** Draw the skin patch with its hole and any daughters in transit. */
export function drawSkin(ctx, c, sk, t, o = {}) {
  const x0 = SK.x0, y0 = SK.y0;
  const w = SK_COLS * (SK_CW + SK_GAP) - SK_GAP;
  // the body below the skin, so the hole reads as a hole
  rr(ctx, x0 - 2, y0 - 2, w + 4, SK_ROWS * (SK_CH + SK_GAP) + 6, 9);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  for (let r = 0; r < SK_ROWS; r += 1) {
    for (let col = 0; col < SK_COLS; col += 1) {
      const k = sk.kind[r][col];
      if (k === 'gone') {
        const q = sk.cellXY(col, r);
        rr(ctx, q.x - SK_CW / 2, q.y - SK_CH / 2, SK_CW, SK_CH, 7);
        ctx.fillStyle = mix(c.bgDeep, c.bad, 0.2);
        ctx.fill();
        ctx.save();
        ctx.strokeStyle = alpha(c.bad, 0.65);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        continue;
      }
      const q = sk.cellXY(col, r);
      const on = k === 'stem' && sk.running && sk.woken && sk.woken.c === col && sk.woken.r === r;
      drawSkinCell(ctx, c, q.x, q.y, k, on);
    }
  }
  // daughters sliding into the gap
  for (const f of sk.fillers) {
    const a = sk.cellXY(f.from.c, f.from.r);
    const b = sk.cellXY(f.to.c, f.to.r);
    const e = outBack(f.u);
    const x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e;
    const s = 0.55 + 0.45 * Math.min(1, f.u * 2.4);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    drawSkinCell(ctx, c, 0, 0, 'skin', false);
    ctx.restore();
  }
  // the surface line, closing as the gap fills
  if (sk.cutCol >= 0 && sk.queued.length) {
    const q = sk.cellXY(sk.cutCol, 0);
    ctx.beginPath();
    ctx.moveTo(x0 - 2, q.y - SK_CH / 2 - 4);
    ctx.lineTo(q.x - SK_CW / 2 - 3, q.y - SK_CH / 2 - 4);
    ctx.moveTo(q.x + SK_CW / 2 + 3, q.y - SK_CH / 2 - 4);
    ctx.lineTo(x0 + w + 2, q.y - SK_CH / 2 - 4);
    ctx.strokeStyle = alpha(c.bgDeep, 0.5);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  if (o.label) pill(ctx, c, o.label, x0 + w / 2, y0 - 18, { bg: c.labelMuted, size: 14 });
  return { w, h: SK_ROWS * (SK_CH + SK_GAP) - SK_GAP, w2: w };
}

// -- A cutting ----------------------------------------------------------------

/** Seconds for a stem cutting to root and stand up as a plant of its own. */
export const CUT_S = 3.4;

/**
 * A stem cutting: a short piece of stem with two leaves, pushed into a pot of
 * soil. Once it is planted it roots, puts out a shoot, and stands as a plant of
 * its own, because the reserve sits in the tip it kept. `len` is the new shoot's
 * height in cm and `roots` how far the roots have gone, both 0..1 of the way.
 */
export class Cutting {
  constructor() { this.reset(); }

  reset() {
    this.t = -1;
    this.len = 0;
    this.roots = 0;
    this.busy = false;
  }

  start() { this.t = 0; this.busy = true; }

  step(d) {
    if (this.t < 0) return;
    this.t = Math.min(CUT_S, this.t + d);
    this.len = 4.4 * Math.min(1, this.t / (CUT_S - 0.6));
    this.roots = Math.max(0, Math.min(1, (this.t - 0.4) / 1.5));
    if (this.t >= CUT_S) this.busy = false;
  }
}

/** The cutting in its little pot, with the roots shown in a cut-away of soil. */
export function drawCutting(ctx, c, cut, t) {
  const k = cut.len * 8;
  const w = 66;
  drawPot(ctx, c, 0, { w, base: 0, rim: -44, soilDrop: 0 });
  ctx.save();
  ctx.translate(0, -44);
  // the shoot
  const stem = stemCol(c);
  ctx.lineCap = 'round';
  for (const pass of [0, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0 + (pass ? 0 : 2.5));
    ctx.lineTo(0, -k + (pass ? 0 : 2.5));
    ctx.lineWidth = pass ? 6.5 : 4.5;
    ctx.strokeStyle = pass ? stem : darken(stem, 0.35);
    ctx.stroke();
  }
  if (k > 6) {
    drawLeaf(ctx, c, 0, -k * 0.52, -0.5, 16, leafCol(c));
    drawLeaf(ctx, c, 0, -k * 0.52, -(Math.PI - 0.5), 16, leafCol(c));
  }
  drawMeristem(ctx, c, 0, -k - 3, 5.5, tipCol(c), 0.5 + 0.5 * Math.sin(t * 3));
  // roots, in the soil
  if (cut.roots > 0) {
    ctx.strokeStyle = lighten(soilCol(c), 0.55);
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      const s = i % 2 ? 1 : -1;
      const len = 20 * cut.roots;
      ctx.beginPath();
      ctx.moveTo(s * 2, 2);
      ctx.quadraticCurveTo(s * 8, 2 + len * 0.5, s * 5, 2 + len);
      ctx.quadraticCurveTo(s * 12, 2 + len * 0.7, s * 9, 2 + len * 0.95);
      ctx.stroke();
    }
  }
  ctx.restore();
}
