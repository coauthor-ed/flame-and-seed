/**
 * SugarBankKit - the L05-05-02 family: the sugar bank the liver builds out of
 * one lunch. Glycogenin starts the chain, glycogen synthase adds a bead a coin
 * at a time, the branching enzyme forks it so the tree has many free ends.
 * Holds the tree model (one growing end per chain), the run that spends the
 * coins, and every drawing: the enzyme characters, the coins, the blood-sugar
 * tube, the readouts and the liver cell the granule sits in.
 *
 * Not a scene. Colours come from theme tokens only (StoryKit mixes of them).
 */
import {
  pill, rr, mix, alpha, lighten, darken, blob, ellipse, sparkle, mulberry32,
} from '../shared/StoryKit.js';

// -- the scene's own numbers ---------------------------------------------------
/** The whole lunch: four parathas, 75 beads each, 1 bead = 1 glucose unit. */
export const LUNCH_BEADS = 300;
/** Glycogenin primes itself with four beads and hands them over. */
export const STARTER_BEADS = 4;
/** Residues the brancher carries from a chain end to a fork. */
export const BRANCH_MOVE = 6;
/** A fork every ten beads of the longest chain. */
export const BRANCH_EVERY = 10;
/** A coin per bead the synthase adds, two for a cut and a join. */
export const COIN_BEAD = 1;
export const COIN_BRANCH = 2;
/**
 * Blood sugar just after the meal, and once the lunch is banked (mmol per
 * litre). Just after a big lunch, 12: above the band, and above the renal
 * threshold of about 10, which is why the what-if can say the sugar passes into
 * the urine while the reading sits where it sits.
 */
export const BLOOD_HIGH = 12;
export const BLOOD_LOW = 4.2;
/** The band doctors call normal. */
export const BLOOD_BAND = [4, 8];
/** The hour the blood stays full. */
export const SIM_MINUTES = 60;
/** Auto deposit pace. */
export const DEPOSIT_RATE = 16;
export const BRANCH_SECS = 0.3;
/** Coins one bead gives back when it is burned: about thirty. */
export const REPAY = 30;
/** A real store: about ten thousand beads, so about a thousand ends. */
export const REAL_BEADS = 10000;

export const PITCH = 9;           // px between bead centres
export const BEAD_R = 3.2;        // resting bead
export const FLY_R = 2.4;         // a bead in flight rides smaller, so it never mispairs
export const LINK_A14 = 's1';     // alpha 1,4 link
export const LINK_A16 = 's5';     // alpha 1,6 fork link

// -- layout --------------------------------------------------------------------
export const L = {
  cell: { x: 182, y: 84, w: 288, h: 300 },      // the liver cell panel
  gran: { x: 192, y: 108, w: 268, h: 256 },     // the granule lattice inside it
  tool: { x: 14, y0: 106, w: 162, h: 78, gap: 8 },
  read: { x: 480, y: 84, w: 186, h: 128 },
  blood: { x: 480, y: 224, w: 186, h: 160 },
  purse: { x: 210, y: 346 },
  chipY: [414, 448, 482],
  timerY: 32,
};

/** The three enzymes, in the order the slide names them. */
export const TOOLS = [
  { id: 'starter', chip: 'glycogenin', role: 'starter', col: 's3' },
  { id: 'extender', chip: 'extender', role: 'extends', col: 's4' },
  { id: 'brancher', chip: 'brancher', role: 'forks', col: 's7' },
];
export const TOOL_IDS = TOOLS.map((t) => t.id);
export const toolById = (id) => TOOLS.find((t) => t.id === id) || TOOLS[1];

export function toolRect(i) {
  return { x: L.tool.x, y: L.tool.y0 + i * (L.tool.h + L.tool.gap), w: L.tool.w, h: L.tool.h };
}

/** Which tool card a design-space point lands on, or null. */
export function toolHit(p) {
  for (let i = 0; i < TOOLS.length; i++) {
    const r = toolRect(i);
    if (p.x >= r.x - 6 && p.x <= r.x + r.w + 6 && p.y >= r.y - 6 && p.y <= r.y + r.h + 6) return TOOLS[i].id;
  }
  return null;
}

// -- the tree ------------------------------------------------------------------
const rot = (d, a) => ({ x: d.x * Math.cos(a) - d.y * Math.sin(a), y: d.x * Math.sin(a) + d.y * Math.cos(a) });

/**
 * A glycogen store as a set of arms radiating out of a granule. Every arm has
 * exactly one growing end, so the number of arms IS the number of free ends -
 * the whole point of the lesson. One arm is a slow coil; a forked store is a
 * sunburst with a tip on every spoke. The brancher takes BRANCH_MOVE beads off
 * the end of the longest arm and reattaches them to a residue four back, as the
 * alpha 1,6 fork.
 *
 * Positions are in cells (float) and converted to pixels on the way out, so an
 * arm can curve without looking like a staircase.
 */
export class GlycogenTree {
  constructor(box = L.gran) {
    this.box = box;
    this.gw = Math.max(6, Math.floor(box.w / PITCH));
    this.gh = Math.max(6, Math.floor(box.h / PITCH));
    this.cx = (this.gw - 1) / 2;
    this.cy = (this.gh - 1) / 2;
    this.ax = this.gw / 2 - 0.5;
    this.ay = this.gh / 2 - 0.5;
    this.pts = [];        // every occupied cell, for the free test
    this.chains = [];     // [{ g: [{x, y}], d: {x, y} }]
    this.forks = [];      // [{ a: {x, y}, b: {x, y} }] alpha 1,6 junctions
    this.root = { x: this.cx, y: this.cy };
    this.cursor = 0;
  }

  get count() { return this.pts.length; }
  /** One growing end per arm. */
  get ends() { return this.chains.length; }
  px(p) { return { x: this.box.x + p.x * PITCH + PITCH / 2, y: this.box.y + p.y * PITCH + PITCH / 2 }; }

  /** Inside the granule: a rounded rectangle, which reads as a particle. */
  _inside(x, y) {
    const u = Math.abs(x - this.cx) / this.ax, v = Math.abs(y - this.cy) / this.ay;
    return u * u * u * u + v * v * v * v <= 1;
  }

  _free(x, y) {
    if (!this._inside(x, y)) return false;
    for (const p of this.pts) {
      if ((p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < 0.55) return false;
    }
    return true;
  }

  /**
   * One step on from `from`: the freeest direction, preferring to carry on
   * straight and to keep heading outward, so arms hug the rim instead of
   * curling into a knot. Every angle is tried, so a head in a corner always has
   * somewhere to go.
   */
  _step(from, d) {
    let best = null, bestScore = -1e9;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const nd = rot(d, a);
      const x = from.x + nd.x, y = from.y + nd.y;
      if (!this._free(x, y)) continue;
      const turn = Math.abs(((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      const len = Math.hypot(x - this.cx, y - this.cy) || 1;
      const out = (nd.x * (x - this.cx) + nd.y * (y - this.cy)) / len;
      const score = -turn * 0.9 + out * 0.15;
      if (score > bestScore) { bestScore = score; best = { x, y, d: nd }; }
    }
    return best;
  }

  /** The starter: one arm of n beads hanging off the glycogenin body. n = 0 is none. */
  seed(n = STARTER_BEADS) {
    this.pts = [];
    this.chains = [];
    this.forks = [];
    this.cursor = 0;
    if (n <= 0) return null;
    const ch = { g: [{ x: this.root.x, y: this.root.y }], d: { x: 1, y: 0 } };
    this.pts.push(ch.g[0]);
    for (let i = 1; i < n; i++) {
      const last = ch.g[ch.g.length - 1];
      const s = this._step(last, ch.d);
      if (!s) break;
      const p = { x: s.x, y: s.y };
      ch.g.push(p);
      this.pts.push(p);
      ch.d = s.d;
    }
    this.chains.push(ch);
    return ch;
  }

  /** Add one bead to arm k's free end. Null when there is no room. */
  addBead(k) {
    const ch = this.chains[k];
    if (!ch) return null;
    const last = ch.g[ch.g.length - 1];
    const s = this._step(last, ch.d);
    if (!s) return null;
    const p = { x: s.x, y: s.y };
    ch.g.push(p);
    this.pts.push(p);
    ch.d = s.d;
    return p;
  }

  /** One bead on each end in turn: one arm is a slow coil, many are a sunburst. */
  addRoundRobin() {
    const n = this.chains.length;
    for (let i = 0; i < n; i++) {
      const k = (this.cursor + i) % n;
      const p = this.addBead(k);
      if (p) { this.cursor = (k + 1) % n; return { bead: p, chain: k }; }
    }
    return null;
  }

  /** The longest arm that can spare six beads, or -1. */
  donor() {
    let best = -1, len = 0;
    for (let i = 0; i < this.chains.length; i++) {
      const n = this.chains[i].g.length;
      if (n > len) { len = n; best = i; }
    }
    return len >= 12 ? best : -1;
  }

  /**
   * The brancher: cut BRANCH_MOVE beads off the end of arm k and reattach them
   * to the residue four back from the new end, as a fork. One more free end.
   */
  branch(k) {
    const ch = this.chains[k];
    if (!ch || ch.g.length < 12) return null;
    const len = ch.g.length;
    const anchorIdx = len - BRANCH_MOVE - 5;
    if (anchorIdx < 1) return null;
    const anchor = ch.g[anchorIdx];
    const back = ch.g[anchorIdx - 1];
    const along = { x: anchor.x - back.x, y: anchor.y - back.y };
    const base = { x: along.x, y: along.y };
    // alternate sides so the forks fan out instead of all landing on one flank
    const sgn = this.forks.length % 2 ? 1 : -1;
    for (const spread of [0.9, 1.2, 1.55, 2.1, 2.6].map((m) => sgn * m).concat([0.9, 1.2, 1.55, 2.1, 2.6].map((m) => -sgn * m))) {
      const d = rot(base, spread);
      const run = [];
      let cur = anchor, hd = d, ok = true;
      for (let i = 0; i < BRANCH_MOVE; i++) {
        const s = this._step(cur, hd);   // no skip: the anchor is a whole cell away anyway
        if (!s) { ok = false; break; }
        const p = { x: s.x, y: s.y };
        run.push(p);
        this.pts.push(p);            // register as we go, so the stub cannot fold into itself
        cur = s; hd = s.d;
      }
      if (!ok || run.length < BRANCH_MOVE) {
        this._drop(run);
        continue;
      }
      this._drop(ch.g.splice(len - BRANCH_MOVE, BRANCH_MOVE));
      this.forks.push({ a: { x: anchor.x, y: anchor.y }, b: { x: run[0].x, y: run[0].y } });
      this.chains.push({ g: run, d: hd });
      return { moved: BRANCH_MOVE, at: anchor, tip: run[run.length - 1] };
    }
    return null;
  }

  /** Forget some points (a failed stub, or the six the brancher cut away). */
  _drop(list) {
    for (const p of list) {
      const i = this.pts.indexOf(p);
      if (i >= 0) this.pts.splice(i, 1);
    }
  }

  /** The free end of arm k, in pixels. */
  tipPx(k) { const ch = this.chains[k]; return ch ? this.px(ch.g[ch.g.length - 1]) : null; }
  beadPx(p) { return this.px(p); }

  /** The whole store, as links (a = null marks a free end) for the drawer. */
  each() {
    const out = [];
    for (const ch of this.chains) {
      for (let i = 1; i < ch.g.length; i++) {
        out.push({ a: this.px(ch.g[i - 1]), b: this.px(ch.g[i]), fork: false });
      }
      if (ch.g.length) out.push({ a: null, b: this.px(ch.g[ch.g.length - 1]), fork: false });
    }
    for (const f of this.forks) out.push({ a: this.px(f.a), b: this.px(f.b), fork: true });
    return out;
  }
}

// -- the run --------------------------------------------------------------------
const PHASES = { IDLE: 'idle', FAIL: 'fail', WORK: 'work', DONE: 'done' };

/**
 * One sitting at the bank. The learner picks a tool; every use of the starter,
 * the extender or the brancher changes the tree, the coin count and the blood
 * sugar, and the auto deposit runs the whole lunch at DEPOSIT_RATE.
 * o: { starter, autoBranch, tree, timerLeft }
 */
export class SugarBankRun {
  constructor(o = {}) {
    this.tree = o.tree || new GlycogenTree(o.box || L.gran);
    this.seed = o.seed == null ? 7 : o.seed;
    this.reset(o);
  }

  reset(o = {}) {
    this.starter = o.starter !== false;
    this.autoBranch = !!o.autoBranch;
    this.tree.seed(0);
    this.coins = 0;
    this.forks = 0;
    this.added = 0;              // beads the synthase has added
    this.sinceBranch = 0;
    this.phase = PHASES.IDLE;
    this.t = 0;
    this.timerLeft = o.timerLeft == null ? SIM_MINUTES : o.timerLeft;
    this.fail = 0;               // seconds of the "no chain end" shake left
    this.flies = [];             // beads in flight from the tool to the end
    this.coinFlies = [];
    this.rings = [];             // { x, y, age, col } pops on a cut and on a join
    this.work = 'beads';
    this.workT = 0;
    this.hollow = !!o.hollow;        // the hour runs and nothing can go in
    this.mps = o.mps || 1;            // sim minutes per second, so an hour can be compressed
    this.finished = false;
    this.startered = !this.starter;
    this.evs = [];               // 'starter' | 'bead' | 'branch' | 'fail' | 'done' | ...
    this._rnd = mulberry32(this.seed);
  }

  /**
   * Prefill a beat that opens late, without the learner having to make it. n is
   * the number of beads the beat should open holding, starter beads included.
   * The starter's own beads are free, but every bead past them is one the
   * synthase would have added and been paid for, so it is charged: the coin
   * count still equals the synthase's work, which is what the Lens promises.
   */
  prefill(n) {
    if (n <= 0) return;                     // this beat opens on an empty cell
    if (!this.startered) this.useStarter();
    const more = Math.max(0, n - this.beads);
    for (let i = 0; i < more; i++) this.tree.addRoundRobin();
    this.coins += more * COIN_BEAD;
    this.added = more;
    this.sinceBranch = 0;
  }

  get beads() { return this.tree.count; }
  get ends() { return this.tree.ends; }
  get busy() { return this.phase === PHASES.WORK || this.fail > 0; }
  get started() { return this.tree.count > 0; }
  /** mmol per litre: the store filling pulls the blood back down to fasting. */
  get blood() { return BLOOD_HIGH - (BLOOD_HIGH - BLOOD_LOW) * (this.beads / LUNCH_BEADS); }
  get banked() { return Math.min(1, this.beads / LUNCH_BEADS); }

  /** The learner's tool button. */
  apply(tool) {
    if (this.busy) return null;
    if (tool === 'starter') return this.useStarter();
    if (tool === 'brancher') return this.useBrancher();
    return this.useExtender();
  }

  useStarter() {
    if (this.startered) { this.evs.push('no starter'); return 'no starter'; }
    this.tree.seed(STARTER_BEADS);
    this.startered = true;
    this.evs.push('starter');
    return 'starter';
  }

  /** Glycogenin priming itself, one bead at a time, for the explain replay. */
  useStarterStep() {
    if (this.tree.count >= STARTER_BEADS) return 'no starter';
    if (this.tree.count === 0) this.tree.seed(1);
    else if (!this.tree.addBead(0)) return 'no room';
    this.startered = true;
    this.evs.push('starter');
    return 'starter';
  }

  useExtender() {
    if (!this.started) {                       // the extender cannot start on nothing
      this.phase = PHASES.FAIL;
      this.fail = 0.9;
      this.evs.push('fail');
      return 'fail';
    }
    const got = this.tree.addRoundRobin();
    if (!got) { this.evs.push('no room'); return 'no room'; }
    this.coins += COIN_BEAD;
    this.added++;
    this.sinceBranch++;
    this._fly(got.bead);
    this.evs.push('bead');
    if (this.beads >= LUNCH_BEADS) this._finish();
    return 'bead';
  }

  useBrancher() {
    const k = this.tree.donor();
    if (k < 0) { this.evs.push('too short'); return 'too short'; }
    const made = this.tree.branch(k);
    if (!made) { this.evs.push('no room'); return 'no room'; }
    const before = this.ends;
    this.forks++;
    this.sinceBranch = 0;
    this.coins += COIN_BRANCH;
    this.rings.push({ x: this.tree.px(made.at).x, y: this.tree.px(made.at).y, age: 0, col: 'good' });
    this._coin(made.at);
    this._coin(made.at);
    this.evs.push('branch');
    if (this.beads >= LUNCH_BEADS && before >= LUNCH_BEADS) this._finish();
    return 'branch';
  }

  /** Auto branch: a fork every BRANCH_EVERY beads of the longest chain. */
  _autoBranch() {
    if (!this.autoBranch || this.sinceBranch < BRANCH_EVERY) return false;
    const k = this.tree.donor();
    const before = this.ends;
    const made = k >= 0 && this.useBrancher() === 'branch' && this.ends > before;
    if (!made) this.sinceBranch = BRANCH_EVERY - 4;   // no room for a fork: try again a few beads on
    return made;
  }

  /** The whole lunch, hands off. */
  deposit() {
    if (this.busy || (!this.started && !this.hollow)) return false;
    this.phase = PHASES.WORK;
    this.t = 0;
    this.work = 'beads';
    this.workT = 0;
    this.evs.push('deposit');
    return true;
  }

  _fly(bead) {
    const to = this.tree.beadPx(bead);
    this.flies.push({ x: L.cell.x + 30, y: L.cell.y + L.cell.h - 34, tx: to.x, ty: to.y, age: 0, dur: 0.34 });
  }

  _coin(g) {
    const to = this.tree.px(g);
    this.coinFlies.push({ x: L.purse.x, y: L.purse.y, tx: to.x, ty: to.y, age: 0, dur: 0.42 });
  }

  _finish() {
    this.finished = true;
    this.phase = PHASES.DONE;
    this.evs.push('done');
  }

  step(d) {
    this.t += d;
    if (this.fail > 0) this.fail = Math.max(0, this.fail - d);
    for (const f of this.flies) f.age += d;
    this.flies = this.flies.filter((f) => f.age < f.dur + 0.12);
    for (const f of this.coinFlies) f.age += d;
    this.coinFlies = this.coinFlies.filter((f) => f.age < f.dur + 0.1);
    for (const r of this.rings) r.age += d;
    this.rings = this.rings.filter((r) => r.age < 0.6);
    if (this.fail > 0) return;
    if (this.phase !== PHASES.WORK) return;

    this.timerLeft = Math.max(0, SIM_MINUTES - this.t * this.mps);
    if (this.hollow) {            // no starter, so no chain end: the hour just passes
      if (this.timerLeft <= 0) { this.phase = PHASES.DONE; this.evs.push('done'); }
      return;
    }
    if (this.work === 'branch') {
      this.workT += d;
      if (this.workT >= BRANCH_SECS) { this.work = 'beads'; this.workT = 0; this.sinceBranch = 0; }
      return;
    }
    this.workT += d;
    if (this.workT < 1 / DEPOSIT_RATE) return;
    this.workT = 0;
    if (this._autoBranch()) { this.work = 'branch'; this.workT = 0; return; }
    const got = this.tree.addRoundRobin();
    if (got) {
      this.coins += COIN_BEAD;
      this.added++;
      this.sinceBranch++;
      this._fly(got.bead);
      this.evs.push('bead');
    }
    if (this.beads >= LUNCH_BEADS) { this._finish(); return; }
    if (this.timerLeft <= 0) { this.phase = PHASES.IDLE; this.evs.push('out of time'); }
  }
}

// -- drawing ---------------------------------------------------------------------

/** A filled panel with a cushion, for the readouts and the blood card. */
export function panel(ctx, c, r, tint) {
  rr(ctx, r.x, r.y + 4, r.w, r.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, r.x, r.y, r.w, r.h, 11);
  ctx.fillStyle = tint || c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** The liver cell the store is built inside: wall, membrane, nucleus. */
export function drawCellBackdrop(ctx, c, t) {
  const r = L.cell;
  rr(ctx, r.x, r.y + 5, r.w, r.h, 14);
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  rr(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fillStyle = mix(c.bgSurface, c.s3, 0.1);
  ctx.fill();
  ctx.strokeStyle = alpha(c.s3, 0.5);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // the shape the store will fill, dashed, so an empty granule still reads as one
  ctx.save();
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  const g = L.gran, gcx = g.x + g.w / 2, gcy = g.y + g.h / 2, gx = g.w / 2 - 4, gy = g.h / 2 - 4;
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const px = gcx + gx * Math.sign(ca) * Math.pow(Math.abs(ca), 0.5);
    const py = gcy + gy * Math.sign(sa) * Math.pow(Math.abs(sa), 0.5);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = alpha(c.s3, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  const nx = r.x + 30, ny = r.y + 28, nr = 18 + Math.sin(t * 1.4) * 0.8;
  ctx.beginPath();
  ctx.arc(nx, ny + 2, nr, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.s5, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(nx, ny, nr, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.55);
  ctx.fill();
  ellipse(ctx, nx - 6, ny - 6, 6, 3.5, -0.5);
  ctx.fillStyle = lighten(c.s5, 0.5);
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const bx = r.x + 16 + i * ((r.w - 32) / 8);
    ctx.beginPath();
    ctx.arc(bx, r.y + 8, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s3, 0.45);
    ctx.fill();
  }
}

/** A glucose bead: flat fill, one cushion, one highlight. */
export function drawBead(ctx, c, x, y, r = BEAD_R) {
  ctx.beginPath();
  ctx.arc(x, y + 1.6, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.broth, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.broth;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.4, r * 0.34, r * 0.2, -0.5);
  ctx.fillStyle = lighten(c.broth, 0.55);
  ctx.fill();
}

/** A bead in flight: smaller, so it never pairs with a resting one. */
export function drawFlyingBead(ctx, c, x, y) { drawBead(ctx, c, x, y, FLY_R); }

/** One coin: rim, inner ring, a glint. */
export function drawCoin(ctx, c, x, y, r, t) {
  ctx.beginPath();
  ctx.arc(x, y + 1.6, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.warning, 0.45);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.warning;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
  ctx.strokeStyle = darken(c.warning, 0.35);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (Math.sin(t * 6 + x * 0.1) > 0.55) sparkle(ctx, x + r * 0.4, y - r * 0.45, r * 0.5, lighten(c.warning, 0.5));
}

/** The purse the coins leave from. */
export function drawPurse(ctx, c) {
  const { x, y } = L.purse;
  rr(ctx, x - 22, y - 2, 44, 20, 7);
  ctx.fillStyle = darken(c.warning, 0.5);
  ctx.fill();
  rr(ctx, x - 24, y - 6, 44, 20, 7);
  ctx.fillStyle = mix(c.bgSurface, c.warning, 0.35);
  ctx.fill();
  for (let i = 0; i < 3; i++) drawCoin(ctx, c, x - 12 + i * 12, y - 12, 5, i);
  pill(ctx, c, 'coins', x, y + 24, { bg: c.warning, size: 14 });
}

/**
 * The store itself: links, then beads, then a bright ring on every free end,
 * then the glycogenin body at the root, and whatever is in flight.
 */
export function drawStore(ctx, c, t, tree, o = {}) {
  ctx.lineCap = 'round';
  for (const p of tree.each()) {
    if (!p.a || p.fork) continue;            // forks go on last, over the beads
    ctx.beginPath();
    ctx.moveTo(p.a.x, p.a.y);
    ctx.lineTo(p.b.x, p.b.y);
    ctx.strokeStyle = c[LINK_A14];
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  for (const ch of tree.chains) for (const g of ch.g) { const p = tree.px(g); drawBead(ctx, c, p.x, p.y); }
  for (const p of tree.each()) {
    if (!p.a || !p.fork) continue;
    ctx.beginPath();
    ctx.moveTo(p.a.x, p.a.y);
    ctx.lineTo(p.b.x, p.b.y);
    ctx.strokeStyle = c[LINK_A16];
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  if (o.showEnds !== false) {
    for (let i = 0; i < tree.chains.length; i++) {
      const p = tree.tipPx(i);
      if (!p) continue;
      const pulse = 1 + 0.07 * Math.sin(t * 4 + i * 0.7);
      ctx.beginPath();
      ctx.arc(p.x, p.y, (BEAD_R + 2.6) * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = c.good;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }
  if (o.started) {
    // the starter protein itself, sat just off the root so the chain reads as
    // growing out of it rather than out of thin air
    const rp = tree.px(tree.root);
    drawEnzyme(ctx, c, rp.x - 14, rp.y + 11, 13, 'starter', { t });
  }
}

/** The store, plus everything in flight around it and the fail shake. */
export function drawTree(ctx, c, t, run, o = {}) {
  const tree = run.tree;
  ctx.save();
  if (run.fail > 0) ctx.translate(Math.sin(run.t * 42) * (1 - run.fail) * 5, 0);
  drawStore(ctx, c, t, tree, o);
  for (const r of run.rings) {
    const u = r.age / 0.6;
    ctx.beginPath();
    ctx.arc(r.x, r.y, BEAD_R + 3 + u * 16, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c[r.col], (1 - u) * 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  for (const f of run.coinFlies) {
    const u = Math.min(1, f.age / f.dur);
    const e = 1 - (1 - u) * (1 - u);
    drawCoin(ctx, c, f.x + (f.tx - f.x) * e, f.y + (f.ty - f.y) * e - Math.sin(e * Math.PI) * 26, 7 * (1 - 0.45 * e), t);
  }
  for (const f of run.flies) {
    const u = Math.min(1, f.age / f.dur);
    const e = 1 - (1 - u) * (1 - u);
    drawFlyingBead(ctx, c, f.x + (f.tx - f.x) * e, f.y + (f.ty - f.y) * e - Math.sin(e * Math.PI) * 18);
  }
  ctx.restore();
}

/** One enzyme character: cushion, body, highlight, eyes, mouth, and its tell. */
export function drawEnzyme(ctx, c, x, y, r, kind, o = {}) {
  const tk = toolById(kind);
  const col = c[tk.col];
  const t = o.t || 0;
  const wob = 0.06 + 0.03 * Math.sin(t * 2.6 + r);
  ctx.save();
  if (o.dim) ctx.globalAlpha *= o.dim;
  blob(ctx, x, y + r * 0.16, r, r * 0.92, 6, wob, t * 1.6);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.92, 6, wob, t * 1.6);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.34, y - r * 0.42, r * 0.3, r * 0.18, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // the tell: an active site on the extender, two blades on the brancher
  ctx.lineCap = 'round';
  if (kind === 'extender') {
    ctx.beginPath();
    ctx.arc(x + r * 0.78, y + r * 0.1, r * 0.36, -1.1, 1.1);
    ctx.strokeStyle = darken(col, 0.5);
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (kind === 'brancher') {
    ctx.strokeStyle = darken(col, 0.45);
    ctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * r * 0.4, y + r * 0.86);
      ctx.lineTo(x + s * r * 0.72, y + r * 0.34);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(x + r * 0.74, y + r * 0.28, r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
  }
  const er = r * 0.19, ex = r * 0.34, ey = -r * 0.08;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * ex, y + ey, er, er * 1.15);
    ctx.fillStyle = lighten(col, 0.85);
    ctx.fill();
    ellipse(ctx, x + s * ex + er * 0.3, y + ey + er * 0.2, er * 0.55, er * 0.6);
    ctx.fillStyle = darken(col, 0.75);
    ctx.fill();
  }
  ctx.beginPath();
  if (o.o) ctx.arc(x, y + r * 0.3, r * 0.17, 0, Math.PI * 2);
  else ctx.arc(x, y + r * 0.26, r * 0.24, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.strokeStyle = darken(col, 0.65);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

/** A tool card on the bench. */
export function drawToolCard(ctx, c, t, tool, i, selected) {
  const r = toolRect(i);
  const col = c[tool.col];
  rr(ctx, r.x, r.y + 4, r.w, r.h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.35);
  ctx.fill();
  rr(ctx, r.x, r.y, r.w, r.h, 11);
  ctx.fillStyle = selected ? mix(c.bgSurface, col, 0.26) : c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = selected ? col : alpha(c.stroke, 0.8);
  ctx.lineWidth = selected ? 3 : 2;
  ctx.stroke();
  drawEnzyme(ctx, c, r.x + 32, r.y + 30, 16, tool.id, { t });
  pill(ctx, c, tool.chip, r.x + r.w / 2, r.y + r.h - 16, { bg: col, size: 15 });
}

/** beads / free ends / coins, as pills whose text is held, never ticking. */
export function drawReadouts(ctx, c, shown) {
  const r = L.read;
  panel(ctx, c, r, mix(c.bgSurface, c.broth, 0.06));
  const rows = [
    ['beads', shown.beads, c.broth],
    ['free ends', shown.ends, c.good],
    ['coins', shown.coins, c.warning],
  ];
  rows.forEach((row, i) => {
    const y = r.y + 30 + i * 38;
    pill(ctx, c, row[0], r.x + 14, y, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, String(row[1]), r.x + r.w - 14, y, { bg: row[2], size: 17, align: 'right', display: true });
  });
}

/**
 * The blood-sugar vessel: a tube with the safe band's low and high marks drawn
 * on it and labelled, glucose floating in the part that is filled, and the
 * reading held below. value drives the level, held the printed number.
 */
export function drawBlood(ctx, c, t, value, held) {
  const r = L.blood;
  panel(ctx, c, r, mix(c.bgSurface, c.s6, 0.1));
  pill(ctx, c, 'blood sugar', r.x + r.w / 2, r.y + 18, { bg: c.s6, size: 14 });
  const tx = r.x + 20, tw = r.w - 40, ty = r.y + 36, th = 30;
  rr(ctx, tx, ty, tw, th, 15);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.4);
  ctx.fill();
  // the tube is scaled 2 to 12, so a full column tops out at the mark labelled
  // BLOOD_HIGH rather than short of it. Fasting (4.2) sits just inside the band's
  // low mark; a blood sugar of 12, the reading the hour after the lunch holds,
  // reaches the top of the scale exactly.
  const frac = (v) => Math.max(0, Math.min(1, (v - 2) / 10));
  const w = tw * frac(value);
  rr(ctx, tx + 2, ty + 2, Math.max(8, w - 4), th - 4, 13);
  ctx.fillStyle = c.s6;
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const px = tx + 14 + ((i * 41) % (tw - 28));
    const py = ty + th / 2 + Math.sin(t * 0.5 + i * 0.9) * 7;
    if (px < tx + w - 8) drawFlyingBead(ctx, c, px, py);
  }
  ctx.strokeStyle = mix(c.bgDeep, c.label, 0.35);
  ctx.lineWidth = 2;
  for (const mark of BLOOD_BAND) {
    const mx = tx + tw * frac(mark);
    ctx.beginPath();
    ctx.moveTo(mx, ty + 2);
    ctx.lineTo(mx, ty + th - 2);
    ctx.stroke();
    pill(ctx, c, String(mark), mx, ty + th + 13, { bg: c.labelMuted, size: 14 });
  }
  // the top mark is BLOOD_HIGH itself, so the label cannot drift off the scale
  pill(ctx, c, String(BLOOD_HIGH), tx + tw, ty + th + 13, { bg: c.labelMuted, size: 14 });
  const over = value > BLOOD_BAND[1];
  pill(ctx, c, held.toFixed(1) + ' mmol/L', r.x + r.w / 2, r.y + 108, { bg: over ? c.warning : c.good, size: 17, display: true });
  pill(ctx, c, over ? 'above the band' : 'back in the band', r.x + r.w / 2, r.y + 138, { bg: over ? c.warning : c.good, size: 14 });
}

/** The hour the blood stays full, counting down in minutes. */
export function drawTimer(ctx, c, minutes, running) {
  pill(ctx, c, 'the hour after the lunch', 20, L.timerY, { bg: c.labelMuted, size: 14, align: 'left' });
  pill(ctx, c, `${Math.max(0, Math.ceil(minutes))} min`, 660, L.timerY, {
    bg: running ? c.accent : c.warning, size: 16, align: 'right', display: true,
  });
  const x0 = 552, x1 = 664;
  rr(ctx, x0, L.timerY + 18, x1 - x0, 6, 3);
  ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.35);
  ctx.fill();
  const w = (x1 - x0) * Math.max(0, Math.min(1, minutes / SIM_MINUTES));
  if (w > 3) {
    rr(ctx, x0, L.timerY + 18, w, 6, 3);
    ctx.fillStyle = running ? c.accent : c.warning;
    ctx.fill();
  }
}

/**
 * A dial that mirrors an OFF/ON pair in the control bar: a socket, two travel
 * marks and a knob whose pointer swings between them as the value eases.
 * v runs -1 (off) to 1 (on).
 */
export function drawDial(ctx, c, x, y, r, v, col) {
  ctx.beginPath();
  ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bgDeep, 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.22);
  ctx.fill();
  ctx.strokeStyle = darken(c.bgSurface, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.lineCap = 'round';
  for (const a of [-2.1, 2.1]) {
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.lineTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.strokeStyle = mix(c.bgDeep, c.label, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const a = Math.max(-1, Math.min(1, v)) * 2.1;
  const px = x + Math.cos(a) * (r - 7), py = y + Math.sin(a) * (r - 7);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.16, y - r * 0.18, r * 0.2, r * 0.12, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(px, py);
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(px, py, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = c.bgDeep;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = lighten(col, 0.35);
  ctx.fill();
}

/** A chain of beads laid out along a path, for the explain scene. */
export function drawChain(ctx, c, pts) {
  ctx.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) {
    ctx.beginPath();
    ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
    ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = c[LINK_A14];
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  for (const p of pts) drawBead(ctx, c, p.x, p.y);
}

/** A free-end marker: a bright ring with a glint in the middle. */
export function drawEndMark(ctx, c, p, r = 7, col = 'good') {
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fillStyle = mix(c.bgDeep, c[col], 0.25);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = c[col];
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c[col], 0.4);
  ctx.fill();
}
