/**
 * TwoRoomsKit - Ajji's two-room board: twenty people, two rooms, one door that
 * opens both ways. The model, the board, the little people, and the two props the
 * lesson needs (a sealed fizzy bottle, a diya) for every TwoRoomsScene preset.
 * Not a scene: no class here extends StoryScene.
 *
 * The model is the slide's own rule (s01: "every minute, each person in either
 * room has a chance of walking through the door"):
 *     rate(l to r) = KL * door.lr * nLeft    crossings per board-minute
 *     rate(r to l) = KL * door.rl * nRight
 * The part the two sides SHARE is drawn from one accumulator, so once the rates
 * are equal the same number of people set off each way on every tick and the two
 * counts never move. The split it settles on is
 *     nLeft* = 20 * door.rl / (door.lr + door.rl)
 * which is why either starting side reaches the same split, and why a wider door
 * to the right moves the split to 5 and 15. Nothing here is a fraction the eye
 * has to follow: every count on screen is the number of people actually drawn.
 *
 * Proportions: KL 0.4 crossings per person per board-minute per unit of door;
 * one board-minute is 2 s of screen and a crossing takes 0.95 s end to end. The
 * twenty people of the slide settle in three to four board-minutes (7-8 s) and
 * then trade 4 crossings a minute each way for ever, with the counts never moving.
 */
import {
  rr, ellipse, mix, alpha, darken, lighten, font, mulberry32, drawFlame,
} from '../shared/StoryKit.js';

// -- glyphs ---------------------------------------------------------------------
// Built from code points rather than written as escapes, so every file in this
// folder stays plain ASCII and no writing tool can turn one into a real glyph.

export const ARROW_R = String.fromCharCode(0x2192);   // ->
export const ARROW_L = String.fromCharCode(0x2190);   // <-
export const MIDDOT = String.fromCharCode(0xb7);     // -

// -- the model numbers -------------------------------------------------------------

export const PEOPLE = 20;
export const KL = 0.4;          // crossings per person per board-minute, per unit of door
export const MIN_S = 2.0;       // one board-minute on screen, in seconds
/**
 * Approach, door and settle for one crossing. It has to stay under MIN_S /
 * (KL * (door.lr + door.rl)) board-seconds, or the room can fire a second
 * correction while the first one is still in the doorway and hunt around the
 * split instead of coming to rest on it. That bound is 1.25 s for a three-to-one
 * door, so 0.95 s keeps a margin. The exec self-test walks all four doors from
 * all three starts over many seeds to keep that true.
 */
export const WALK_S = 0.95;
export const RUN_CAP_MIN = 40;  // a hard end for every run
export const WATCH_MIN = 5;     // the five minutes s03 asks the learner to follow someone for

/** Starting splits. The slide's own numbers. */
export const SPLITS = {
  left20: { n: 20, label: '20 on the left' },
  right20: { n: 0, label: '20 on the right' },
  even: { n: 10, label: '10 and 10' },
};

/**
 * Door widths. lr / rl are how easy the door is each way; eq is the split the
 * twenty settle on, PEOPLE * rl / (lr + rl), and it is the same from either start.
 */
export const DOORS = {
  even: { lr: 1, rl: 1, label: 'equal both ways' },
  wideR: { lr: 3, rl: 1, label: 'wide to the right' },
  narrowR: { lr: 1, rl: 3, label: 'narrow to the right' },
  oneWay: { lr: 3, rl: 0, label: 'one way only' },
};
// The split twenty people settle on is PEOPLE * rl / (lr + rl): it comes from the
// door, not from where the twenty started, which is the point of s04.
for (const d of Object.values(DOORS)) d.eq = Math.round((PEOPLE * d.rl) / (d.lr + d.rl));

export function doorOf(id) { return DOORS[id] ?? DOORS.even; }

// -- board geometry ----------------------------------------------------------------
// One layout for all three scenes. The board sits high so the strip under it has
// room for the two crossing rates, the caption that says how fast the board clock
// runs, and the beat's own chip.

export const GEO = {
  bx: 26, by: 78, bw: 628, bh: 296, frame: 10,
  wallL: 322, wallR: 358,
  roomL: { x0: 36, x1: 322 }, roomR: { x0: 358, x1: 644 },
  innerTop: 88, floor: 364,
  doorTop: 278, doorBot: 364, lintel: 268, mouth: 350, arrowY: 250,
  slotX0: 70, slotDX: 54, feetY: 358, slotDY: 38, cols: 5, rows: 4,
  pscale: 1.25, cardW: 152, cardH: 72,
};

/** The same board at half width, for the beats that put a card beside it. */
export const GEO_N = {
  bx: 26, by: 78, bw: 384, bh: 296, frame: 10,
  wallL: 205, wallR: 231,
  roomL: { x0: 36, x1: 205 }, roomR: { x0: 231, x1: 400 },
  innerTop: 88, floor: 364,
  doorTop: 278, doorBot: 364, lintel: 268, mouth: 350, arrowY: 250,
  slotX0: 46, slotDX: 32, feetY: 358, slotDY: 34, cols: 5, rows: 4,
  pscale: 0.9, cardW: 124, cardH: 64,
};

/** The card beside the narrowed board: the sealed drink, the diya, the two runs. */
export const SIDE_CARD = { x: 426, y: 78, w: 228, h: 296 };

/** Rows of the strip under the board. */
export const STRIP = { caption: 392, rates: 424, chip: 462, chip2: 500 };

/** Feet position of grid slot `slot` (0 = front row, left column) in room `side`. */
export function slotAt(geo, slot, side) {
  const col = slot % geo.cols;
  const row = (slot / geo.cols) | 0;
  const dx = side ? geo.roomR.x0 - geo.roomL.x0 : 0;
  return { x: geo.slotX0 + col * geo.slotDX + dx, y: geo.feetY - row * geo.slotDY };
}

const L0 = 0.34, L1 = 0.72;   // where the approach ends and the door ends, in leg time

// -- the model ---------------------------------------------------------------------

export class TwoRooms {
  constructor(o = {}) {
    this.seed = o.seed ?? 11;
    this.rnd = mulberry32(this.seed);
    this.people = [];
    for (let i = 0; i < PEOPLE; i++) {
      this.people.push({
        id: i, slot: i, side: 0, leg: null, x: 0, y: 0, face: 1, moving: false,
        ph: this.rnd() * 6.283, cross: 0, tagged: false, jx: (this.rnd() - 0.5) * 18, jy: (this.rnd() - 0.5) * 10,
      });
    }
    this.geo = GEO;
    this.reset(o.split ?? 'left20', o.door ?? 'even');
  }

  reset(splitId = 'left20', doorId = 'even') {
    // Reseed on every reset, so a beat looks the same however the learner reached
    // it: without this the stream of draws depends on how many crossings earlier
    // beats made, and a run mounted straight onto a beat crosses different people.
    this.rnd = mulberry32(this.seed);
    this.splitId = splitId;
    this.doorId = doorId;
    this.door = doorOf(doorId);
    const n = SPLITS[splitId]?.n ?? PEOPLE;
    this.minutes = 0;
    this.tick = 0;
    this.arrivals = 0;
    this.running = false;
    this.halt = true;
    this.keepGoing = false;
    this.settled = false;
    this.lastChange = 0;
    this.atRestSince = -1;
    this.watchLeft = 0;
    this.accBase = 0; this.accExL = 0; this.accExR = 0;
    this.crossLR = 0; this.crossRL = 0;
    this.trail = [];
    this.taggedId = -1;
    for (let i = 0; i < PEOPLE; i++) {
      const p = this.people[i];
      p.side = i < n ? 0 : 1;
      p.leg = null; p.moving = false; p.face = 1; p.cross = 0; p.tagged = false;
      const s = slotAt(this.geo, p.slot, p.side);
      p.x = s.x + p.jx; p.y = s.y + p.jy;
    }
    return this;
  }

  /** Put everyone back on one side and start a fresh run. */
  run(splitId, doorId, keepGoing = false) {
    this.reset(splitId ?? this.splitId, doorId ?? this.doorId);
    this.running = true;
    this.halt = false;
    this.keepGoing = keepGoing;
    return this;
  }

  /**
   * Put the twenty straight onto the split this door settles on, without running.
   * For the beat that shows a finished result rather than making it again.
   */
  settle() {
    const eq = this.door.eq;
    for (let i = 0; i < PEOPLE; i++) {
      const p = this.people[i];
      p.side = i < eq ? 0 : 1;
      p.leg = null; p.moving = false; p.face = 1; p.cross = 0; p.tagged = false;
      const s = slotAt(this.geo, p.slot, p.side);
      p.x = s.x + p.jx; p.y = s.y + p.jy;
    }
    this.accBase = 0; this.accExL = 0; this.accExR = 0;
    this.running = false; this.halt = true; this.settled = true;
    this.minutes = 1.5; this.atRestSince = 1.5; this.lastChange = 1.5;
    // A run that was never made has made no crossings; saying so beats inventing
    // a plausible-looking pair of totals.
    this.crossLR = 0; this.crossRL = 0;
    this.trail = []; this.taggedId = -1;
    return this;
  }

  /** Keep the room running for five board-minutes, however little the counts move. */
  watch(minutes = WATCH_MIN) {
    this.watchLeft = minutes;
    this.running = true;
    this.halt = false;
    this.settled = false;
    this.atRestSince = this.nL === this.door.eq ? this.minutes : -1;
    return this;
  }

  /** Tag whoever has crossed most often (used by the explain scene) or a given one. */
  tag(id = -1) {
    if (id >= 0) this.taggedId = id;
    else {
      let best = 0;
      for (const p of this.people) if (p.cross > this.people[best].cross) best = p.id;
      this.taggedId = best;
    }
    for (const p of this.people) p.tagged = p.id === this.taggedId;
    this.trail = [];
    return this.taggedId;
  }

  get nL() { return this.people.reduce((n, p) => n + (p.side === 0 ? 1 : 0), 0); }
  get nR() { return PEOPLE - this.nL; }
  /** Crossings per board-minute right now, each way. */
  get rateLR() { return KL * this.door.lr * this.nL; }
  get rateRL() { return KL * this.door.rl * this.nR; }
  get tagged() { return this.people[this.taggedId] ?? null; }
  get phase() {
    if (this.watchLeft > 0) return 'watching';
    if (this.running) return 'running';
    if (this.settled) return this.door.rl === 0 && this.nL === 0 ? 'left room empty' : 'settled';
    return 'ready';
  }

  /**
   * Advance by d seconds. Returns the name of whatever ended on this frame, or
   * null. Walkers always move; the chemistry only runs while running is true, so
   * a rested scene is a still one and the freeze probe has nothing to catch.
   */
  step(d) {
    const before = this.nL;
    const wasWatching = this.watchLeft > 0;
    this._walk(d);
    let ended = null;
    if (this.watchLeft > 0) {
      this.watchLeft = Math.max(0, this.watchLeft - d / MIN_S);
      if (this.watchLeft === 0) ended = 'watch';
    }
    if (!this.running) return ended;

    const dm = d / MIN_S;
    this.minutes += dm;
    const rLR = this.rateLR, rRL = this.rateRL;
    // The part both sides share comes out of one accumulator, so at equilibrium
    // the same number set off each way on the same tick and the counts never move.
    const base = Math.min(rLR, rRL);
    this.accBase += base * dm;
    const kShared = Math.floor(this.accBase);
    this.accBase -= kShared;
    this.accExL += (rLR - base) * dm;
    this.accExR += (rRL - base) * dm;
    let kLR = kShared;
    let kRL = kShared;
    if (this.accExL >= 1) { kLR += 1; this.accExL -= 1; }
    if (this.accExR >= 1) { kRL += 1; this.accExR -= 1; }
    kLR = Math.min(kLR, this._idle(0));
    kRL = Math.min(kRL, this._idle(1));
    for (let i = 0; i < kLR; i++) this._send(0);
    for (let i = 0; i < kRL; i++) this._send(1);

    if (this.nL !== before) this.lastChange = this.minutes;
    // "Settled" means the counts have reached the split the door sets, not merely
    // that they have paused: near the split the pause can outlast a minute.
    if (this.nL === this.door.eq) { if (this.atRestSince < 0) this.atRestSince = this.minutes; }
    else this.atRestSince = -1;
    const m = Math.floor(this.minutes);
    if (m !== this.tick) this.tick = m;
    this.settled = this.atRestSince >= 0 && (this.minutes - this.atRestSince) >= 0.8;
    const outOfTime = this.minutes >= (this.keepGoing ? RUN_CAP_MIN * 10 : RUN_CAP_MIN);
    // A run ends 1.2 board-minutes after the counts stop changing, with people
    // still in the doorway: the counts standing still is not the room standing still.
    const quiet = !this.keepGoing && !wasWatching && this.settled && this.minutes >= 1.5;
    if (this.watchLeft === 0 && wasWatching) { this.running = false; this.halt = true; return ended ?? 'watch'; }
    if (quiet || outOfTime) {
      this.running = false;
      this.halt = true;
      return ended ?? (this.settled ? 'settled' : 'cap');
    }
    return ended;
  }

  /** How many people in a room are standing still and free to set off. */
  _idle(side) {
    let n = 0;
    for (const p of this.people) if (p.side === side && !p.leg) n++;
    return n;
  }

  /** How many are in the doorway right now, so a run never stops mid-crossing. */
  _transit() {
    let n = 0;
    for (const p of this.people) if (p.leg) n++;
    return n;
  }

  /** Pick someone standing in a room and start their crossing. */
  _send(side) {
    const free = [];
    for (const p of this.people) if (p.side === side && !p.leg) free.push(p);
    if (!free.length) return;
    const p = free[(this.rnd() * free.length) | 0];
    p.leg = { from: side, u: 0, ax: this.geo.wallL - 18, ay: this.geo.mouth, bx: this.geo.wallR + 18, by: this.geo.mouth };
    p.moving = true;
    if (side === 0) this.crossLR++; else this.crossRL++;
  }

  _walk(d) {
    const g = this.geo;
    for (const p of this.people) {
      if (!p.leg) {
        const s = slotAt(g, p.slot, p.side);
        p.x = s.x + p.jx; p.y = s.y + p.jy; p.face = 1; p.moving = false;
        continue;
      }
      p.leg.u += d / WALK_S;
      const u = Math.min(1, p.leg.u);
      const A = slotAt(g, p.slot, p.leg.from);
      const B = { x: p.leg.ax, y: p.leg.ay };
      const C = { x: p.leg.bx, y: p.leg.by };
      const D = slotAt(g, p.slot, 1 - p.leg.from);
      const pt = u < L0 ? lerp(A, B, u / L0) : u < L1 ? lerp(B, C, (u - L0) / (L1 - L0)) : lerp(C, D, (u - L1) / (1 - L1));
      p.face = pt.x < p.x ? -1 : 1;
      p.x = pt.x; p.y = pt.y + p.jy * (u > L0 ? 1 : 0);
      if (u >= 1) {
        p.side = 1 - p.leg.from;
        p.leg = null; p.moving = false; p.cross++;
        this.arrivals++;
        if (p.tagged) this._trail(p);
      }
    }
    if (this.trail.length > 90) this.trail.splice(0, this.trail.length - 90);
  }

  _trail(p) {
    this.trail.push([p.x, p.y, p.side]);
  }

  /** Nearest person standing still to a point in design coordinates, or -1. */
  pick(x, y) {
    let best = -1, bd = 26 * 26;
    for (const p of this.people) {
      if (p.leg) continue;
      const dx = p.x - x, dy = p.y - 15 - y;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = p.id; }
    }
    return best;
  }
}

function lerp(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }

// -- the sealed bottle (s04 beat 3): gas dissolving and escaping, both ways ------------

export const BOTTLE_DOTS = 30;      // fifteen in the water, fifteen in the headspace
const BOTTLE_COLS = 3, BOTTLE_ROWS = 5;
const BOTTLE_SWAP_S = 1.1;          // how long one CO2 molecule takes to swap sides
const BOTTLE_RATE = 3;              // three a second each way, so both are always busy

/**
 * The sealed bottle of s02 and s04: thirty CO2 molecules, fifteen in the water and
 * fifteen in the gas above it, swapping three a second each way for ever. The
 * split is a drawing choice, not a number the slide states; what the slide does
 * state, and what this shows, is that the two numbers stand still while every
 * molecule is on the move.
 */
export class BottleGas {
  constructor(seed = 5) {
    this.rnd = mulberry32(seed);
    this.dots = [];
    for (let i = 0; i < BOTTLE_DOTS; i++) {
      this.dots.push({ side: i < BOTTLE_DOTS / 2 ? 0 : 1, from: 0, p: 0, cell: i % (BOTTLE_COLS * BOTTLE_ROWS), ph: this.rnd() * 6.283 });
    }
    this.accUp = 0; this.accDown = 0;
    this.swaps = 0;
  }

  /** How many are in the water and in the gas above; both always BOTTLE_DOTS / 2. */
  counts() {
    let n = 0;
    for (const d of this.dots) if (d.side === 0) n++;
    return [n, BOTTLE_DOTS - n];
  }

  step(d) {
    this.accUp += BOTTLE_RATE * d;
    while (this.accUp >= 1) { this.accUp -= 1; this._send(0); }
    this.accDown += BOTTLE_RATE * d;
    while (this.accDown >= 1) { this.accDown -= 1; this._send(1); }
    for (const dot of this.dots) {
      if (dot.p <= 0) continue;
      dot.p += d / BOTTLE_SWAP_S;
      if (dot.p >= 1) { dot.p = 0; dot.side = 1 - dot.from; this.swaps++; }
    }
  }

  /** Set off one molecule that is sitting in `side` toward the other side. */
  _send(side) {
    for (const dot of this.dots) {
      if (dot.p > 0 || dot.side !== side) continue;
      dot.from = side; dot.p = 0.0001;
      return;
    }
  }

  /**
   * Draw the thirty inside a bottle whose glass spans x..x+w, y..y+h with its
   * water line at ly. The headspace is the box above the line.
   */
  draw(ctx, c, x, y, w, h, ly, t, dissolved = true) {
    const head = { x, y, w, h: ly - y };
    const water = { x, y: ly, w, h: y + h - 4 - ly };
    const spot = (box, i) => ({
      x: box.x + 16 + (i % BOTTLE_COLS) * ((box.w - 32) / (BOTTLE_COLS - 1)),
      y: box.y + 15 + (((i / BOTTLE_COLS) | 0) % BOTTLE_ROWS) * ((box.h - 26) / (BOTTLE_ROWS - 1)),
    });
    ctx.save();
    for (const dot of this.dots) {
      if (!dissolved && dot.side === 0) continue;   // the one-way world: none left in the water
      const home = spot(dot.side === 0 ? water : head, dot.cell);
      let px = home.x, py = home.y;
      if (dot.p > 0) {
        const other = spot(dot.side === 0 ? head : water, dot.cell);
        const u = dot.p * dot.p * (3 - 2 * dot.p);
        px = home.x + (other.x - home.x) * u;
        py = home.y + (other.y - home.y) * u;
      } else {
        py += Math.sin(t * 1.7 + dot.ph) * 2;
        px += Math.cos(t * 1.3 + dot.ph) * 1.6;
      }
      const r = 4.4;
      ctx.beginPath(); ctx.arc(px, py + 1.5, r + 1.3, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s3, 0.35); ctx.fill();
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = c.s3; ctx.fill();
      ellipse(ctx, px - r * 0.32, py - r * 0.4, r * 0.3, r * 0.2, -0.5);
      ctx.fillStyle = lighten(c.s3, 0.55); ctx.fill();
    }
    ctx.restore();
  }
}

export function drawBottle(ctx, c, x, y, w, h) {
  const neckW = w * 0.34, neckH = h * 0.22, bodyY = y + neckH * 0.7;
  const ly = y + h * 0.46;
  const glass = mix(c.bgSurface, c.glass, 0.3);
  // glass body and neck, one flat fill, a cushion under and a highlight down the side
  ctx.beginPath();
  ctx.moveTo(x + w * 0.28, y);
  ctx.lineTo(x + w * 0.72, y);
  ctx.lineTo(x + w * 0.72, bodyY + 8);
  ctx.quadraticCurveTo(x + w, bodyY + 18, x + w, y + h * 0.5);
  ctx.lineTo(x + w, y + h - 12);
  ctx.quadraticCurveTo(x + w, y + h, x + w - 12, y + h);
  ctx.lineTo(x + 12, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - 12);
  ctx.lineTo(x, y + h * 0.5);
  ctx.quadraticCurveTo(x, bodyY + 18, x + w * 0.28, bodyY + 8);
  ctx.closePath();
  ctx.fillStyle = darken(glass, 0.3);
  ctx.save(); ctx.translate(0, 3); ctx.fill(); ctx.restore();
  ctx.fillStyle = glass;
  ctx.fill();
  // the water, and its surface line
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, ly, w, y + h - 4 - ly);
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.34);
  ctx.fillRect(x, ly, w, y + h - 4 - ly);
  ctx.beginPath();
  ctx.moveTo(x - 2, ly);
  for (let i = 0; i <= 6; i++) {
    const u = i / 6;
    ctx.lineTo(x - 2 + (w + 4) * u, ly + Math.sin(u * 9) * 1.6);
  }
  ctx.strokeStyle = lighten(c.water, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  // highlight down the left of the glass, and the cap
  rr(ctx, x + 8, bodyY + 14, 5, h * 0.42, 2.5);
  ctx.fillStyle = lighten(c.glass, 0.55);
  ctx.fill();
  rr(ctx, x + w * 0.22, y - 7, w * 0.56, 10, 4);
  ctx.fillStyle = darken(c.waste, 0.3);
  ctx.fill();
  rr(ctx, x + w * 0.24, y - 9, w * 0.52, 8, 3);
  ctx.fillStyle = c.waste;
  ctx.fill();
  return ly;
}

// -- a diya, for the what-if (s06: the oil never comes back) ---------------------------

export function drawDiya(ctx, c, x, y, s, t) {
  const clay = mix(c.waste, c.s8, 0.45);
  ellipse(ctx, x, y + 5 * s, 30 * s, 11 * s);
  ctx.fillStyle = darken(clay, 0.4); ctx.fill();
  ellipse(ctx, x, y + 2 * s, 30 * s, 11 * s);
  ctx.fillStyle = clay; ctx.fill();
  ellipse(ctx, x, y - 1 * s, 22 * s, 7 * s);
  ctx.fillStyle = darken(clay, 0.18); ctx.fill();
  ellipse(ctx, x - 9 * s, y - 2 * s, 8 * s, 2.6 * s, -0.1);
  ctx.fillStyle = lighten(clay, 0.45); ctx.fill();
  // the spout
  ctx.beginPath();
  ctx.moveTo(x + 26 * s, y - 1 * s);
  ctx.quadraticCurveTo(x + 42 * s, y - 5 * s, x + 40 * s, y + 2 * s);
  ctx.quadraticCurveTo(x + 34 * s, y + 3 * s, x + 26 * s, y + 3 * s);
  ctx.closePath();
  ctx.fillStyle = clay; ctx.fill();
  // wick and flame
  ctx.beginPath();
  ctx.moveTo(x - 2 * s, y - 2 * s); ctx.lineTo(x - 4 * s, y - 9 * s);
  ctx.strokeStyle = darken(c.waste, 0.5); ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.stroke();
  drawFlame(ctx, c, x - 4 * s, y - 9 * s, 0.42 * s, t);
}

// -- the board ------------------------------------------------------------------------

export function drawBoard(ctx, c, o) {
  const g = o.geo;
  const wood = darken(c.wood, 0.26);
  // the frame: a darker cushion under it, a highlight along its top edge
  rr(ctx, g.bx, g.by + 5, g.bw, g.bh, 14);
  ctx.fillStyle = darken(wood, 0.45); ctx.fill();
  rr(ctx, g.bx, g.by, g.bw, g.bh, 14);
  ctx.fillStyle = wood; ctx.fill();
  rr(ctx, g.bx + 4, g.by + 4, g.bw - 8, 5, 2.5);
  ctx.fillStyle = lighten(wood, 0.32); ctx.fill();
  // the board face
  rr(ctx, g.bx + g.frame, g.by + g.frame, g.bw - 2 * g.frame, g.bh - 2 * g.frame, 7);
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4); ctx.fill();
  // the two rooms, each washed in its own colour so the split reads at a glance
  for (const side of [0, 1]) {
    const r = side ? g.roomR : g.roomL;
    rr(ctx, r.x0, g.innerTop, r.x1 - r.x0, g.floor - g.innerTop, 6);
    ctx.fillStyle = side ? mix(c.bgSurface, c.s2, 0.2) : mix(c.bgSurface, c.s1, 0.2);
    ctx.fill();
    rr(ctx, r.x0, g.innerTop, r.x1 - r.x0, 4, 2);
    ctx.fillStyle = side ? alpha(c.s2, 0.6) : alpha(c.s1, 0.6); ctx.fill();
    // the floor each room stands on
    rr(ctx, r.x0, g.floor - 24, r.x1 - r.x0, 24, 5);
    ctx.fillStyle = darken(wood, 0.46); ctx.fill();
    rr(ctx, r.x0 + 3, g.floor - 23, r.x1 - r.x0 - 6, 4, 2);
    ctx.fillStyle = darken(wood, 0.1); ctx.fill();
  }
  // the wall between them, in two pieces with the doorway between
  const wx = g.wallL, ww = g.wallR - g.wallL;
  rr(ctx, wx, g.innerTop, ww, g.lintel - g.innerTop, 2);
  ctx.fillStyle = darken(wood, 0.4); ctx.fill();
  rr(ctx, wx, g.doorBot, ww, g.floor - g.doorBot, 2);
  ctx.fillStyle = darken(wood, 0.4); ctx.fill();
  // the doorway: light coming through, a frame round it, a lintel over it and a
  // threshold under it, so it reads as an opening rather than a slot
  rr(ctx, wx, g.lintel + 10, ww, g.doorBot - g.lintel - 10, 2);
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.3); ctx.fill();
  rr(ctx, wx, g.lintel + 10, ww, 5, 2);
  ctx.fillStyle = alpha(c.warning, 0.55); ctx.fill();
  for (const jx of [wx - 3, g.wallR - 1]) {
    rr(ctx, jx, g.lintel + 8, 4, g.doorBot - g.lintel - 8, 2);
    ctx.fillStyle = darken(wood, 0.58); ctx.fill();
  }
  rr(ctx, wx - 6, g.lintel, ww + 12, 11, 3);
  ctx.fillStyle = darken(wood, 0.52); ctx.fill();
  rr(ctx, wx - 6, g.doorBot - 6, ww + 12, 6, 2.5);
  ctx.fillStyle = lighten(wood, 0.22); ctx.fill();
  // the door, drawn as big as it is easy each way
  doorArrows(ctx, c, (g.wallL + g.wallR) / 2, g.arrowY, o.oneWay, o.doorAnim ?? 0, o.door);
}

/** The door drawn as two arrows: which way it opens, and how easily, is the lesson. */
export function doorArrows(ctx, c, cx, y, oneWay, anim = 0, door = null) {
  const sL = door ? Math.max(0.5, Math.min(1.9, door.lr)) : 1;
  const sR = door ? Math.max(0.5, Math.min(1.9, door.rl)) : 1;
  const gap = 16;
  arrowMark(ctx, cx - gap, y, 1, c.s1, anim, sL);
  if (oneWay || sR < 0.6) {
    arrowMark(ctx, cx + gap, y, -1, c.bad, 0, sR);
    ctx.save();
    ctx.strokeStyle = c.bad; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + gap - 9, y - 9); ctx.lineTo(cx + gap + 9, y + 9);
    ctx.stroke();
    ctx.restore();
  } else {
    arrowMark(ctx, cx + gap, y, -1, c.s2, -anim, sR);
  }
}

function arrowMark(ctx, x, y, dir, col, grow, scale = 1) {
  const s = (1 + 0.12 * Math.sin(grow * 4)) * scale;
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - dir * 20 * s, y); ctx.lineTo(x - dir * 7 * s, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + dir * 9 * s, y);
  ctx.lineTo(x - dir * 5 * s, y - 6 * s);
  ctx.lineTo(x - dir * 5 * s, y + 6 * s);
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.restore();
}

// -- the little people ---------------------------------------------------------------

/**
 * One of the twenty: two shoes, a gown-shaped body, a head with a cushion under it
 * and a highlight on it, two eyes and a mouth. Feet at (x, y). At the sizes this
 * board uses that is the whole character: anything more turns to mush.
 */
export function drawPerson(ctx, c, x, y, o) {
  const s = o.s ?? 1;
  const col = o.col ?? c.s1;
  const legH = 4 * s, bodyH = 15 * s, bodyW = 13 * s, headR = 5.6 * s;
  const bob = o.moving ? Math.abs(Math.sin(o.walk * 7)) * 1.5 * s : Math.sin(o.walk) * 0.6 * s;
  const footY = y + bob;
  const bodyTop = footY - legH - bodyH;
  const headY = bodyTop - headR + 1.6 * s;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.tagged) {
    ellipse(ctx, x, footY + 2 * s, 12 * s, 4.2 * s);
    ctx.fillStyle = alpha(c.warning, 0.32); ctx.fill();
  }
  // shoes, swinging apart while the person is walking
  const sw = o.moving ? Math.sin(o.walk * 9) * 2.6 * s : 0;
  for (const sg of [-1, 1]) {
    rr(ctx, x + sg * 4.2 * s - 2.6 * s + sg * sw, footY - legH, 5.2 * s, legH + 1.6 * s, 2.2 * s);
    ctx.fillStyle = darken(col, 0.5); ctx.fill();
  }
  // body: one darker cushion, then the flat fill
  rr(ctx, x - bodyW / 2, bodyTop + 1.8 * s, bodyW, legH + bodyH, 6 * s);
  ctx.fillStyle = darken(col, 0.38); ctx.fill();
  rr(ctx, x - bodyW / 2, bodyTop, bodyW, legH + bodyH, 6 * s);
  ctx.fillStyle = col; ctx.fill();
  // head: cushion, fill, then one highlight
  ctx.beginPath(); ctx.arc(x, headY + 1.5 * s, headR, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.38); ctx.fill();
  ctx.beginPath(); ctx.arc(x, headY, headR, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - headR * 0.36, headY - headR * 0.4, headR * 0.32, headR * 0.19, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  // eyes and a mouth: the face is what makes them people
  const ex = o.face < 0 ? -headR * 0.12 : headR * 0.12;
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + ex + sg * headR * 0.34, headY - headR * 0.04, Math.max(0.6, headR * 0.2), 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.8); ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x + ex, headY + headR * 0.3, headR * 0.3, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.strokeStyle = darken(col, 0.7); ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The tagged person's footprints, fading out behind them. */
export function drawTrail(ctx, c, trail) {
  if (trail.length < 2) return;
  ctx.save();
  for (let i = 0; i < trail.length; i++) {
    const [x, y] = trail[i];
    const u = i / trail.length;
    ctx.beginPath();
    ctx.arc(x, y - 1, 2.4 + 1.6 * u, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.12 + 0.6 * u);
    ctx.fill();
  }
  ctx.restore();
}

/** The twenty, back row first so the front row overlaps the one behind it. */
export function drawCrowd(ctx, c, rooms, t) {
  const g = rooms.geo;
  drawTrail(ctx, c, rooms.trail);
  const order = rooms.people.slice().sort((a, b) => a.y - b.y);
  for (const p of order) {
    drawPerson(ctx, c, p.x, p.y, {
      col: p.tagged ? c.warning : c.s1,
      s: g.pscale * (p.tagged ? 1.18 : 1),
      face: p.face,
      moving: p.moving,
      walk: p.leg ? p.leg.u * 4 + p.ph : t * 1.4 + p.ph,
      tagged: p.tagged,
    });
  }
}

// -- the readouts ---------------------------------------------------------------------

/**
 * The head of each room: the count, big, over the word for what that room is.
 * label may be null to leave the word off.
 */
export function drawCountCard(ctx, c, geo, side, n, tint, label) {
  const r = side ? geo.roomR : geo.roomL;
  const cx = (r.x0 + r.x1) / 2, cy = geo.innerTop + 40;
  const w = geo.cardW, h = geo.cardH;
  const face = mix(c.bgSurface, tint, 0.2);
  rr(ctx, cx - w / 2, cy - h / 2 + 4, w, h, 11);
  ctx.fillStyle = darken(face, 0.32); ctx.fill();
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 11);
  ctx.fillStyle = face; ctx.fill();
  ctx.fillStyle = alpha(tint, 0.85);
  rr(ctx, cx - w / 2 + 10, cy - h / 2 + 5, w - 20, 4, 2);
  ctx.fill();
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(c, 800, 28, true);
  ctx.fillText(String(n), cx, cy - (label ? 11 : 0));
  if (label) {
    ctx.font = font(c, 800, 14);
    ctx.fillText(label, cx, cy + 19);
  }
}

/**
 * A small record of one run's finish: what it started from, the bar it settled
 * into, and the two numbers. The numbers sit on the card, not on the bar, so
 * they keep their contrast in both themes.
 */
export function drawSplitCard(ctx, c, x, y, w, h, title, nL, nR, tintL, tintR) {
  rr(ctx, x, y + 4, w, h, 10);
  ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = c.bgSurface; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 12, y + 15);
  const bw = w - 24, by = y + 28, bh = 22;
  const lw = Math.round((bw * nL) / (nL + nR));
  rr(ctx, x + 12, by, lw, bh, 6);
  ctx.fillStyle = tintL; ctx.fill();
  rr(ctx, x + 12 + lw, by, bw - lw, bh, 6);
  ctx.fillStyle = tintR; ctx.fill();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'center';
  ctx.fillText(`${nL} and ${nR}`, x + w / 2, y + h - 14);
}
