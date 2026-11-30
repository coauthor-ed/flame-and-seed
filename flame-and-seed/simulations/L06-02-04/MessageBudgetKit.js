/**
 * MessageBudgetKit - L06-02-04 (Book VI.2, "A tap that cannot shut"): the shared
 * model and the drawings for the two MessageBudgetScene presets. Not a scene: no
 * scene class, no prose from the slides.
 *
 * The one idea: how much of a protein a cell makes is set by how many copies of
 * that gene's message are alive. Copies alive = copies made an hour x how long a
 * copy lasts. Break the second half of that product - make the copies immortal -
 * and the only way left to turn a protein down is to make more of it. The cell
 * can add, and it can never take back.
 *
 * The picture is the cell the last lesson drew, in cross-section: one nucleus
 * with the master tape and three genes, a copyist on the tape, a pore the copies
 * leave by, and a workshop floor with one ribosome per gene. Reused rather than
 * redrawn (the same world, the same props):
 *   L05-03-01/MacrophageKit.js - drawTissue (the field the cell sits in),
 *     drawCellFace (the cell's moods), cytoCol/cytoHi, drawBilayer + ringPts
 *     (the cell wall, drawn as the same lipid bilayer the macrophage lesson
 *     pinched bubbles off).
 *   shared/StoryKit.js - the chips, the confetti, the colours, the maths.
 *
 * Numbers (this scene's own; logged in GENERATION-LOG.md):
 *   a copy of a message lives about an hour (LIFE_H), which is what the course
 *   has been saying since VI.2 L01;
 *   gene B copies at 20 an hour when it is on full, A at 6 and C at 10;
 *   every copy alive makes enzyme at 0.05 units an hour (K_MAKE) and the cell
 *     uses enzyme at 0.8 units an hour (K_USE), so the meal's hour brings
 *     enzyme B to 0.4 (WANT) and 20 immortal copies hold it at 1.25. Above
 *     WANT the enzyme has nothing left to digest and starts on the cell: 0.045
 *     damage an hour per unit above WANT, so a day of it ends near 0.85;
 *   making protein costs coins: one coin a unit, and the cell has 42 for a
 *     day. Gene B alone, immortal (20 copies, 1 unit an hour), spends 24 of them
 *     in a day and still has 18 at the end. All three genes immortal (36 copies,
 *     1.8 units an hour) empties the pile 23 hours in, and a cell with no coins
 *     left can make nothing at all - which is the last beat's punchline, so the
 *     run ends on it;
 *   the clock: the meal is 1 hour in 6.5 s, the cut-and-watch is 3.9 hours in
 *     7 s, and a day is 24 hours in 11 s. Each run says its own scale on a
 *     chip, and the Lens card says the day runs in 11 s.
 *
 * Two honest simplifications, both on the Lens card: an immortal copy is drawn
 * with a heavier backbone, and the enzyme is drawn as a character that chews.
 * Nothing else is faked: the decay is exponential, the copy count is the number
 * on the bar, and the cell's own coins are the ones being spent.
 *
 * The dashed marker on every bar is the same run in the world where copies
 * still fade, computed from the same clock and the same copying rates. So the
 * only thing that differs between the two marks is the one dial.
 */
import {
  W, H, font, mix, alpha, darken, lighten, rr, ellipse, blob, pill, popAt, leader,
  mulberry32, drawCard, sparkle, outBack, drawClockIcon,
} from '../shared/StoryKit.js';
import { drawTissue, drawCellFace, cytoCol, cytoHi, drawBilayer, ringPts } from '../L05-03-01/MacrophageKit.js';

const TAU = Math.PI * 2;

// Glyphs as code points, so the source file stays ASCII whatever writes it.
export const DOT = String.fromCharCode(183);
export const ARROW = String.fromCharCode(8594);
export const UP = String.fromCharCode(8593);
export const TICK = String.fromCharCode(10003);
export const CROSS = String.fromCharCode(10007);
export const TIMES = String.fromCharCode(215);

// -- The numbers -----------------------------------------------------------------

export const LIFE_H = 1;             // hours a copy of a message lasts
export const GENES = [
  { id: 'A', rate: 6, col: 's3' },
  { id: 'B', rate: 20, col: 's4' },
  { id: 'C', rate: 10, col: 's5' },
];
export const B = GENES[1];
export const K_MAKE = 0.05;          // enzyme units made per copy per hour
export const K_USE = 0.8;            // enzyme units the cell uses per hour
export const WANT = 0.4;             // what the meal reached; above it, the enzyme bites
export const DMG = 0.045;            // damage an hour per unit of enzyme above WANT
export const COIN_COST = 1;          // coins per unit of protein made
export const COINS0 = 42;            // the cell's coins for a day
export const FOOD0 = 3;              // chunks in a meal
export const FOOD_RATE = 16;         // chunks digested an hour per unit of enzyme
export const FOOD_IN = 12;           // chunks arriving an hour, at the start of a meal
export const BAR_COPIES = 40;        // full scale of the copies bar
export const BAR_PROT = 1.4;         // full scale of the enzyme bar
export const STRIP_CAP = 9;          // copies drawn drifting in the cytoplasm
/** What a gene left copying at its own base rate still holds after an hour. */
export const LIFE_SNAP = 1 - Math.exp(-LIFE_H);
export const ENZ_CAP = 4;
export const ENZ_SPEED = 80;            // px a second: the enzyme crosses the cell in ~1.5 s

/** The three runs, each with its own compression, which its chip states. */
export const RUNS = {
  meal: { s: 6.5, hps: 1 / 6.5, chip: 'a meal: 6 s' },
  cut: { s: 7, hps: 0.55, chip: '1 h = 2 s' },
  night: { s: 6, hps: 0.5, chip: 'all night: 6 s' },
  day: { s: 11, hps: 24 / 11, chip: 'a day: 11 s' },
  fade: { s: 6, hps: 4 / 6, chip: '4 hours: 6 s' },
};

/** Where everything sits, in the 680 x 520 design space. */
export const LAY = {
  cell: { x: 176, y: 292, rx: 156, ry: 164 },
  card: { x: 348, y: 96, w: 316, h: 236 },
  verdict: { x: 506, y: 372 },
  log: { x: 348, y: 404, w: 316, h: 96 },
  strip: 488,
  top: 30,
  pore: 0.62,                         // radians, on the nucleus rim
  biteA: [-2.85, -2.3, -1.78, -0.24, 0.4, 2.72],   // where the enzyme has been
};

// -- A held readout --------------------------------------------------------------

/**
 * Numbers on the cards are only re-read every `every` seconds, so a value that
 * changes every frame never becomes two different labels in the same place.
 */
export class Readout {
  constructor(every = 0.6) {
    this.every = every;
    this.cur = {};
    this.raw = {};
    this.t = {};                 // the clock each value was last read at
  }

  set(key, text, clock) {
    if (this.raw[key] === text && this.cur[key] !== undefined) return;
    if (this.cur[key] !== undefined && clock - (this.t[key] ?? -9) < this.every) return;
    this.raw[key] = text;
    this.cur[key] = text;
    this.t[key] = clock;
  }

  get(key) { return this.cur[key] ?? '-'; }
  reset() { this.cur = {}; this.raw = {}; this.t = {}; }
}

// -- The model --------------------------------------------------------------------

/**
 * The whole lesson in one model. step(d) advances it; events (names) go into
 * this.events when something the scene should react to has just happened.
 *
 * The model only integrates while state === 'run'. After that it holds still,
 * which is what lets the loop park (S7): the only things still moving are the
 * copies drifting, the enzyme finishing its bite and the crumbs falling, and
 * every one of those has a finite life.
 *
 * o.cx / o.cy / o.rx / o.ry place the cell; o.simple drops the food, the coins,
 * the face and the damage, for the small cell the explain scene draws.
 */
export class ImmortalCell {
  constructor(o = {}) {
    this.cx = o.cx ?? LAY.cell.x;
    this.cy = o.cy ?? LAY.cell.y;
    this.rx = o.rx ?? LAY.cell.rx;
    this.ry = o.ry ?? LAY.cell.ry;
    this.simple = !!o.simple;
    this.seed = o.seed ?? 7;
    this.reset();
  }

  // -- geometry, all derived from the cell's own box ------------------------------

  get nuc() { return { x: this.cx - this.rx * 0.33, y: this.cy - this.rx * 0.42, r: this.rx * 0.39 }; }
  get bench() {
    return { x0: this.cx - this.rx * 0.80, x1: this.cx + this.rx * 0.82, y: this.cy + this.ry * 0.62, h: this.rx * 0.12 };
  }
  get ribs() {
    const b = this.bench;
    return [-0.50, 0.02, 0.54].map((f, i) => ({ id: GENES[i].id, x: this.cx + this.rx * f, y: b.y - this.rx * 0.055 }));
  }
  get pore() {
    const n = this.nuc, a = LAY.pore;
    return { a, x: n.x + Math.cos(a) * n.r, y: n.y + Math.sin(a) * n.r };
  }
  get tape() { const n = this.nuc; return { x: n.x - n.r * 0.16, y0: n.y - n.r * 0.62, y1: n.y + n.r * 0.72 }; }
  geneY(i) { const t = this.tape; return t.y0 + ((i + 0.5) / 3) * (t.y1 - t.y0); }
  get foodPt() { return { x: this.cx + this.rx * 0.37, y: this.cy - this.ry * 0.72 }; }
  get coinPt() { return { x: this.cx + this.rx * 0.68, y: this.cy + this.ry * 0.19 }; }
  get facePt() { return { x: this.cx + this.rx * 0.49, y: this.cy - this.rx * 0.36 }; }
  bitePt(i) {
    const a = LAY.biteA[i % LAY.biteA.length];
    return { x: this.cx + Math.cos(a) * this.rx, y: this.cy + Math.sin(a) * this.ry, a };
  }
  ribFor(id) { return this.ribs.find((r) => r.id === id) ?? this.ribs[1]; }

  // -- state ---------------------------------------------------------------------

  reset() {
    this.state = 'rest';                 // rest | run | done
    this.runKind = null;
    this.tS = 0;                         // screen seconds into the run
    this.t = 0;                          // cell hours into the run
    this.immortal = false;               // gene B's copies never fade
    this.allImmortal = false;            // every gene's copies never fade
    this.food = 0;
    this.foodIn = -1;                    // -1: no meal on its way in
    this.foodAcc = 0;
    this.made = 0;
    this.damage = 0;
    this.coins = COINS0;
    this.m = {};                         // per gene: copies alive, enzyme made
    this.ghost = {};                     // the same run where every copy fades
    for (const g of GENES) {
      this.m[g.id] = { rate: 0, copies: 0, prot: 0 };
      this.ghost[g.id] = { rate: 0, copies: 0, prot: 0 };
    }
    this.strips = [];
    this.gone = [];                      // copies fading out of the picture
    this.enz = [];
    this.crumbs = [];
    this.events = [];
    this.rnd = mulberry32(this.seed);
    this.geneOn = 'B';                   // which gene the copyist is working
    this.copyistT = 0;
    return this;
  }

  /** Set what is on, and for which genes. */
  setRate(id, r) { for (const g of GENES) if (g.id === id) { this.m[id].rate = r; this.ghost[id].rate = r; } }
  setAll(on) {
    this.allImmortal = on;
    for (const g of GENES) this.m[g.id].imm = on ? true : (g.id === 'B' ? this.immortal : false);
  }
  setFate(on) { this.immortal = on; this.m.B.imm = this.allImmortal ? true : on; }

  get rateB() { return this.m.B.rate; }
  get copies() { let s = 0; for (const g of GENES) s += this.m[g.id].copies; return s; }
  get prot() { return this.m.B.prot; }
  /** What the copies row reports: gene B's alone, or all three once they are all immortal. */
  get copiesShown() { return this.allImmortal ? this.copies : this.m.B.copies; }
  get ghostCopies() { return this.ghost.B.copies; }
  get ghostProt() { return this.ghost.B.prot; }
  /** Chunks still on the pile: the model keeps a fraction, the screen a count. */
  get chunks() { return Math.max(0, Math.ceil(this.food - 0.15)); }
  get bites() { return Math.min(LAY.biteA.length, Math.floor(this.damage * LAY.biteA.length + 0.001)); }
  get mood() {
    if (this.damage > 0.55) return 'hunt';
    if (this.damage > 0.12) return 'grip';
    return 'full';
  }
  get spent() { return COINS0 - this.coins; }
  get busy() {
    if (this.state === 'run') return true;
    if (this.gone.length || this.enz.length || this.crumbs.length) return true;
    return this.strips.some((s) => !s.arrived);   // a copy still on its way out
  }
  get moving() { return this.busy; }
  get runChip() { return this.runKind ? RUNS[this.runKind].chip : ''; }
  /** The hour of the run, as a whole number, for the log. */
  get hourNow() { return Math.floor(this.t + 0.0001); }

  /** Start one of the runs. */
  run(kind) {
    this._begin(kind);
    this.events.push('run:' + kind);
    return this;
  }

  /** What a run sets up before it starts, whether it plays or not. */
  _begin(kind) {
    if (kind === 'meal') {
      // a cell eating copies everything it needs, and gene B hardest
      for (const g of GENES) this.setRate(g.id, g.rate);
      this.food = 0;
      this.foodIn = 0;
    }
    this.runKind = kind;
    this.state = 'run';
    this.tS = 0;
    this.t = 0;
    return this;
  }

  /**
   * Put the model where a beat needs it without playing the beats before it, so
   * a lesson resumed at any beat lands on a picture that makes sense (S4.2).
   */
  fastForward(kind) {
    const cfg = RUNS[kind];
    this._begin(kind);
    let left = cfg.s;
    while (left > 0) {
      const d = Math.min(0.05, left);
      this._integ(d * cfg.hps);
      left -= d;
      this.t += d * cfg.hps;
    }
    this.tS = cfg.s;
    this.state = 'done';
    this.events.length = 0;     // a prelude is a setup, not something that happened
    this.gone.length = 0;
    this.enz.length = 0;
    this.crumbs.length = 0;
    this.strips.length = 0;
    this._syncStrips();
    return this;
  }

  _end() {
    this.state = 'done';
    this.events.push('done');
  }

  // -- the step ------------------------------------------------------------------

  step(d) {
    if (this.state === 'run') {
      const cfg = RUNS[this.runKind];
      const h = d * cfg.hps;
      this.tS = Math.min(cfg.s, this.tS + d);
      this.t += h;
      this._integ(h);
      if (this.tS >= cfg.s - 1e-6) this._end();
    }
    this._parts(d);
  }

  /** One cell-hour of the chemistry, for this cell and for the fading world. */
  _integ(h) {
    let made = 0;
    for (const g of GENES) {
      const c = this.m[g.id], h2 = this.ghost[g.id];
      const imm = !!c.imm;
      c.copies = Math.max(0, c.copies + c.rate * h - (imm ? 0 : c.copies * (h / LIFE_H)));
      // protein comes from the copies that are alive, so the cost of making it
      // follows the same product the bars show
      // with the coins gone there is nothing left to power the workshop
      const dProt = this.coins > 0.05 ? c.copies * K_MAKE * h : 0;
      c.prot = Math.max(0, c.prot + dProt - K_USE * c.prot * h);
      made += dProt;
      h2.copies = Math.max(0, h2.copies + h2.rate * h - h2.copies * (h / LIFE_H));
      h2.prot = Math.max(0, h2.prot + h2.copies * K_MAKE * h - K_USE * h2.prot * h);
    }
    this.made = made;
    if (!this.simple) {
      this.coins = Math.max(0, this.coins - made * COIN_COST);
      // a chunk is a whole thing: it goes when the enzyme has digested enough of
      // it, so the pile on the screen and the number in the model are one thing
      // the meal arrives over the first quarter hour, and only ever tops the
      // pile up: what the enzyme has digested is not handed back
      if (this.foodIn >= 0 && this.foodIn < FOOD0) {
        this.foodIn = Math.min(FOOD0, this.foodIn + FOOD_IN * h);
        this.food = Math.min(this.foodIn, this.food + FOOD_IN * h);
      }
      this.foodAcc += this.prot * FOOD_RATE * h;
      while (this.foodAcc >= 1 && this.food > 0) {
        this.foodAcc -= 1;
        this.food -= 1;
        this.events.push('chunk');
      }
      if (this.food <= 0.02 && this.prot > WANT) {
        this.damage = Math.min(1, this.damage + (this.prot - WANT) * DMG * h);
      }
    }
  }

  /** The parts: the copies drifting, the enzyme at work, the crumbs it drops. */
  _parts(d) {
    if (this.state === 'run') this._syncStrips();
    for (const s of this.strips) {
      if (s.arrived) continue;                 // a copy floats where it was let go
      const dx = s.tx - s.x, dy = s.ty - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 5) { s.x = s.tx; s.y = s.ty; s.arrived = true; continue; }
      const k = Math.min(1, (d * 46) / dist);
      s.x += dx * k;
      s.y += dy * k;
    }
    for (const g of this.gone) g.fade -= d / 0.45;
    this.gone = this.gone.filter((g) => g.fade > 0);
    if (this.state === 'run' && !this.simple && this.prot > 0.18 && this.enz.length < ENZ_CAP) {
      if (this.rnd() < d * 2.2) this._spawnEnzyme();
    }
    for (const e of this.enz) {
      const dx = e.tx - e.x, dy = e.ty - e.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 8) {
        e.life -= d;
        e.chew = (e.chew ?? 0) + d;
        if (e.chew > 0.34) {
          e.chew = 0;
          // the model owns the pile; the bite only shows that it is being used
          if (!e.food) this._crumbs(e.x, e.y);
          e.aim();
        }
      } else {
        const step = Math.min(dist, ENZ_SPEED * d);
        e.x += (dx / dist) * step;
        e.y += (dy / dist) * step;
        e.life -= d * 0.5;
      }
    }
    this.enz = this.enz.filter((e) => e.life > 0);
    for (const c of this.crumbs) { c.y += c.vy * d; c.vy += 210 * d; c.life -= d; }
    this.crumbs = this.crumbs.filter((c) => c.life > 0);
  }

  /** Keep the number of drawn copies equal to the number the bars report. */
  _syncStrips() {
    const want = Math.min(STRIP_CAP, Math.round(this.copies));
    while (this.strips.length < want) this.strips.push(this._newStrip());
    while (this.strips.length > want) {
      // a copy of a gene the cell has stopped making goes first
      let i = this.strips.findIndex((s) => this.m[s.gene].copies < 0.5);
      if (i < 0) i = 0;
      const s = this.strips[i];
      this.strips.splice(i, 1);
      s.fade = 1;
      this.gone.push(s);
    }
  }

  /** A copy leaves by the pore and comes to rest somewhere in the cytoplasm. */
  _newStrip() {
    const genes = GENES.filter((g) => this.m[g.id].rate > 0);
    const g = genes.length ? genes[Math.floor(this.rnd() * genes.length) % genes.length] : B;
    const p = this.pore;
    const a = -Math.PI + this.rnd() * Math.PI;
    const k = 0.46 + this.rnd() * 0.4;
    return {
      gene: g.id, imm: !!this.m[g.id].imm, arrived: false,
      x: p.x + (this.rnd() - 0.5) * 10, y: p.y + (this.rnd() - 0.5) * 10,
      tx: this.cx + Math.cos(a) * this.rx * k,
      ty: this.cy + Math.sin(a) * this.ry * k - this.ry * 0.1,
      ph: this.rnd() * TAU,
    };
  }

  _spawnEnzyme() {
    const wantFood = this.food > 0.05;
    const e = {
      x: this.facePt.x - this.rx * 0.1, y: this.facePt.y + this.rx * 0.18,
      tx: 0, ty: 0, food: false, life: 1.6, chew: 0, ph: this.rnd() * TAU,
    };
    e.aim = () => {
      if (wantFood && this.food > 0.05) {
        e.food = true;
        const f = this.foodPt;
        const k = Math.floor(this.rnd() * 3) - 1;
        e.tx = f.x + k * 13;
        e.ty = f.y + Math.abs(k) * 4;
      } else {
        e.food = false;
        const b = this.bitePt(Math.floor(this.rnd() * LAY.biteA.length));
        e.tx = this.cx + (b.x - this.cx) * 0.86;
        e.ty = this.cy + (b.y - this.cy) * 0.86;
      }
    };
    e.aim();
    this.enz.push(e);
  }

  _crumbs(x, y) {
    for (let i = 0; i < 3; i++) {
      this.crumbs.push({
        x: x + (this.rnd() - 0.5) * 12, y: y + (this.rnd() - 0.5) * 8,
        vx: (this.rnd() - 0.5) * 40, vy: -30 - this.rnd() * 40, life: 0.9, r: 3 + this.rnd() * 2,
      });
    }
  }
}

// -- The field the cell sits in -----------------------------------------------------

/** Tissue, as the macrophage lesson drew it; at night the same field, unlit. */
export function drawField(ctx, c, o = {}) {
  const night = o.night === true;
  if (o.plain) {
    // the same field without the fibres, for a diagram that is not a cell
    ctx.fillStyle = mix(c.bgDeep, c.s6, 0.13);
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) {
      ellipse(ctx, 110 + i * 190, 200 + (i % 2) * 170, 250, 150, 0.3);
      ctx.fillStyle = alpha(i % 2 ? c.s4 : c.s2, 0.035);
      ctx.fill();
    }
  } else drawTissue(ctx, c);
  if (!night) return;
  ctx.fillStyle = alpha(mix(c.bgDeep, c.s5, 0.35), 0.82);
  ctx.fillRect(0, 0, W, H);
  const rnd = mulberry32(5);
  ctx.fillStyle = alpha(lighten(c.s7, 0.5), 0.7);
  for (let i = 0; i < 26; i++) {
    const x = 20 + rnd() * (W - 40), y = 14 + rnd() * (H - 40);
    if (Math.hypot(x - 96, y - 74) < 44) continue;
    sparkle(ctx, x, y, 2.4 + rnd() * 1.6, alpha(lighten(c.s7, 0.6), 0.35 + rnd() * 0.5));
  }
  drawMoon(ctx, c, 96, 74, 26);
}

/** A crescent moon, flat tones and one crater. */
export function drawMoon(ctx, c, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y + 3, r, 0, TAU);
  ctx.fillStyle = alpha(c.bgDeep, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.s2, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - r * 0.22, y - r * 0.1, r * 0.86, 0.55 * Math.PI, 1.45 * Math.PI);
  ctx.lineTo(x + r * 0.1, y - r * 0.5);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.35);
  ctx.fill();
  ellipse(ctx, x + r * 0.3, y + r * 0.25, r * 0.17, r * 0.13, 0.4);
  ctx.fillStyle = alpha(darken(c.s2, 0.3), 0.5);
  ctx.fill();
}

// -- The cell --------------------------------------------------------------------

/** Cytoplasm, wall, and the bites the cell's own enzyme has taken out of it. */
export function drawCellBody(ctx, c, m, t) {
  const { cx, cy, rx, ry } = m;
  const hurt = m.simple ? 0 : m.damage;
  ctx.save();
  blob(ctx, cx, cy + 5, rx, ry, 9, 0.016, t * 0.25);
  ctx.fillStyle = alpha(c.bgDeep, 0.55);
  ctx.fill();
  blob(ctx, cx, cy, rx, ry, 9, 0.016, t * 0.25);
  ctx.fillStyle = mix(cytoCol(c), hurt > 0.05 ? c.bad : c.s5, hurt * 0.5);
  ctx.fill();
  ctx.restore();
  ellipse(ctx, cx - rx * 0.36, cy - ry * 0.42, rx * 0.3, ry * 0.15, -0.42);
  ctx.fillStyle = alpha(cytoHi(c), 0.5);
  ctx.fill();
  // the wall: the same bilayer the macrophage lesson drew
  drawBilayer(ctx, c, ringPts(cx, cy, rx + 1, 34), {
    closed: true, band: 15, bead: 3.4, pitch: 21, head: mix(c.s1, c.bgSurface, 0.34),
  });
  if (hurt > 0.02) {
    const n = m.bites;
    for (let i = 0; i < n; i++) {
      const p = m.bitePt(i);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 15, p.a - 0.55, p.a + 0.55);
      ctx.lineTo(p.x - Math.cos(p.a) * 20, p.y - Math.sin(p.a) * 20);
      ctx.closePath();
      ctx.fillStyle = mix(cytoCol(c), c.bad, 0.62);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x - Math.cos(p.a) * 3, p.y - Math.sin(p.a) * 3, 8, p.a - 0.46, p.a + 0.46);
      ctx.strokeStyle = alpha(darken(c.bad, 0.35), 0.85);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
}

/** The nucleus: a bubble with its own rim and its own highlight. */
export function drawNucleus(ctx, c, m, t) {
  const n = m.nuc;
  ctx.beginPath();
  ctx.arc(n.x, n.y + 4, n.r, 0, TAU);
  ctx.fillStyle = alpha(c.bgDeep, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(n.x, n.y, n.r, 0, TAU);
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.3);
  ctx.fill();
  ellipse(ctx, n.x - n.r * 0.34, n.y - n.r * 0.4, n.r * 0.34, n.r * 0.17, -0.5);
  ctx.fillStyle = alpha(lighten(mix(c.bgSurface, c.s5, 0.3), 0.4), 0.6);
  ctx.fill();
  // the pore, the gap in the rim the copies leave by
  const p = m.pore;
  ctx.beginPath();
  ctx.arc(n.x, n.y, n.r, p.a - 0.3, p.a + 0.3);
  ctx.strokeStyle = mix(c.bgSurface, c.s1, 0.34);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.stroke();
  drawTape(ctx, c, m, t);
}

/** The master: one tape, three genes, the copyist working along it. */
export function drawTape(ctx, c, m, t) {
  const tp = m.tape, n = m.nuc;
  const col = mix(c.s1, c.bgSurface, 0.18);
  ctx.save();
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(tp.x + s * 7, tp.y0);
    ctx.lineTo(tp.x + s * 7, tp.y1);
    ctx.strokeStyle = darken(col, 0.25);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const y = tp.y0 + 5 + (i * (tp.y1 - tp.y0 - 10)) / 6;
    ctx.beginPath();
    ctx.moveTo(tp.x - 7, y);
    ctx.lineTo(tp.x + 7, y);
    ctx.strokeStyle = alpha(lighten(col, 0.35), 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // the three genes, as thicker blocks
  GENES.forEach((g, i) => {
    const y = m.geneY(i);
    const live = m.m[g.id].rate > 0 || m.m[g.id].copies > 0.5;
    rr(ctx, tp.x - 13, y - 9, 26, 18, 6);
    ctx.fillStyle = darken(mix(c[g.col], c.bgSurface, 0.2), 0.3);
    ctx.fill();
    rr(ctx, tp.x - 13, y - 11, 26, 18, 6);
    ctx.fillStyle = live ? mix(c[g.col], c.bgSurface, 0.12) : mix(c.bgSurface, c[g.col], 0.22);
    ctx.fill();
  });
  // the copyist, on whichever gene is being worked
  const gi = Math.max(0, GENES.findIndex((g) => g.id === m.geneOn));
  const cy2 = m.geneY(gi) + Math.sin(t * 2.2) * 2.4;
  drawCopyist(ctx, c, tp.x + 24, cy2, 1, t);
  ctx.restore();
  void n;
}

/**
 * The copyist: a wheel with a slot down one face and a lip that grips the tape.
 * No eyes on purpose - the cell has the only face in the picture.
 */
export function drawCopyist(ctx, c, x, y, s, t) {
  const col = mix(c.s2, c.bgSurface, 0.14);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0);
  ctx.beginPath();
  ctx.arc(0, 3 * s, 16 * s, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 16 * s, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -5 * s, -6 * s, 5.4 * s, 3.4 * s, -0.5);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // the slot, turning as it works
  ctx.beginPath();
  ctx.arc(0, 0, 8.5 * s, t * 2.2, t * 2.2 + 2.4);
  ctx.strokeStyle = darken(col, 0.6);
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 8.5 * s, t * 2.2 + Math.PI, t * 2.2 + Math.PI + 2.4);
  ctx.stroke();
  // the lip that holds the strand
  ctx.beginPath();
  ctx.moveTo(11 * s, -7 * s);
  ctx.lineTo(20 * s, -3 * s);
  ctx.lineTo(20 * s, 3 * s);
  ctx.lineTo(11 * s, 7 * s);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10 * s, -8 * s);
  ctx.lineTo(19 * s, -4 * s);
  ctx.lineTo(19 * s, 2 * s);
  ctx.lineTo(10 * s, 6 * s);
  ctx.closePath();
  ctx.fillStyle = lighten(col, 0.18);
  ctx.fill();
  ctx.restore();
}

/** The workshop floor: the same bench the macrophage lesson drew. */
export function drawBench(ctx, c, m) {
  const b = m.bench;
  const wood = darken(c.wood, 0.34);
  rr(ctx, b.x0, b.y + 5, b.x1 - b.x0, b.h, 7);
  ctx.fillStyle = darken(wood, 0.35);
  ctx.fill();
  rr(ctx, b.x0, b.y, b.x1 - b.x0, b.h, 7);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(b.x0 + 8, b.y + 3.5);
  ctx.lineTo(b.x1 - 8, b.y + 3.5);
  ctx.strokeStyle = lighten(wood, 0.3);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A ribosome: two lobes with a groove between them, and a bead for the eye. */
export function drawRibosome(ctx, c, x, y, s, work, t) {
  const col = mix(c.s5, c.bgSurface, 0.06);
  const lift = work ? Math.abs(Math.sin(t * 3.4)) * 1.8 : 0;
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + sg * 8.4 * s, y + 3.4 * s + lift, 10.4 * s, 8.6 * s, sg * 0.2);
    ctx.fillStyle = darken(col, 0.38);
    ctx.fill();
    ellipse(ctx, x + sg * 8.4 * s, y + 1.4 * s + lift, 10.4 * s, 8.6 * s, sg * 0.2);
    ctx.fillStyle = sg < 0 ? lighten(col, 0.12) : col;
    ctx.fill();
  }
  ellipse(ctx, x - 3.4 * s, y - 4 * s + lift, 4 * s, 2.6 * s, -0.4);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, x + sg * 3.6 * s, y - 1.6 * s + lift, 1.9 * s, 2.2 * s);
    ctx.fillStyle = darken(col, 0.74);
    ctx.fill();
  }
}

/**
 * The furniture of a cytoplasm that is doing nothing else at this moment: one
 * mitochondrion, a few granules and a nucleolus. Drawn from the cell's own box,
 * so the picture is the same picture on every beat.
 */
export function drawCytoplasm(ctx, c, m, t) {
  const { cx, cy, rx, ry } = m;
  const col = mix(c.s6, cytoCol(c), 0.45);
  // granules
  const rnd = mulberry32(31);
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU, k = 0.3 + rnd() * 0.6;
    const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
    if (Math.hypot(x - m.nuc.x, y - m.nuc.y) < m.nuc.r + 8) continue;
    if (y > m.bench.y - 16) continue;
    ellipse(ctx, x, y + 1.5, 3.2, 2.8);
    ctx.fillStyle = alpha(darken(cytoHi(c), 0.2), 0.5);
    ctx.fill();
    ellipse(ctx, x, y, 3.2, 2.8);
    ctx.fillStyle = alpha(lighten(cytoHi(c), 0.2), 0.55);
    ctx.fill();
  }
  // the mitochondrion, low and left, clear of the bench
  const mx = cx - rx * 0.52, my = cy + ry * 0.30;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(-0.42);
  ellipse(ctx, 0, 3, 26, 13);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  ellipse(ctx, 0, 0, 26, 13);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = alpha(darken(col, 0.45), 0.9);
  ctx.lineWidth = 2.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 11 - 5, -8);
    ctx.quadraticCurveTo(i * 11 + 3, 0, i * 11 - 5, 8);
    ctx.stroke();
  }
  ellipse(ctx, -12, -5, 7, 3.4, -0.4);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.7);
  ctx.fill();
  ctx.restore();
  // the nucleolus, in the nucleus but off the tape
  const n = m.nuc;
  ellipse(ctx, n.x - n.r * 0.44, n.y + n.r * 0.5, 9, 7.6, 0.3);
  ctx.fillStyle = alpha(darken(mix(c.bgSurface, c.s5, 0.3), 0.3), 0.85);
  ctx.fill();
  ellipse(ctx, n.x - n.r * 0.44, n.y + n.r * 0.5 - 1.4, 7, 5.8, 0.3);
  ctx.fillStyle = alpha(mix(c.s7, c.bgSurface, 0.4), 0.8);
  ctx.fill();
  void t;
}

/** One copy of a message: a strip of letters on a backbone. */
export function drawCopy(ctx, c, p, t, o = {}) {
  const fade = o.fade ?? 1;
  const imm = !!o.imm;
  const col = mix(imm ? c.s6 : c.s1, c.bgSurface, imm ? 0.06 : 0.2);
  const L = imm ? 30 : 26, h = imm ? 6.5 : 4.5;
  const bob = Math.sin(t * 2 + (p.ph ?? 0)) * 2.4;
  const x = p.x, y = p.y + bob;
  ctx.save();
  ctx.globalAlpha *= fade;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - L / 2, y);
  ctx.lineTo(x + L / 2, y);
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = h + 2.5;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = h;
  ctx.stroke();
  const n = imm ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const bx = x - L / 2 + 5 + (i * (L - 10)) / (n - 1);
    ellipse(ctx, bx, y, h * 0.78, h * 0.78);
    ctx.fillStyle = darken(col, 0.45);
    ctx.fill();
    ellipse(ctx, bx, y - 0.6, h * 0.6, h * 0.6);
    ctx.fillStyle = lighten(col, imm ? 0.5 : 0.35);
    ctx.fill();
  }
  if (imm) {
    // the heavier backbone: two end caps, so an immortal copy reads at a glance
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * (L / 2 + 3), y - 8);
      ctx.lineTo(x + s * (L / 2 + 3), y + 8);
      ctx.strokeStyle = c.s6;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A chain of enzyme coming off a ribosome. */
export function drawChain(ctx, c, x, y, col, n, t, o = {}) {
  const a = o.a ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  for (let i = 0; i < n; i++) {
    const bx = 12 + i * 11, by = Math.sin(t * 3 + i * 0.9) * 2.2;
    ctx.beginPath();
    ctx.moveTo(bx - 5.5, by);
    ctx.lineTo(bx + 5.5, by);
    ctx.strokeStyle = alpha(darken(col, 0.4), 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
    ellipse(ctx, bx, by + 2, 5.4, 5);
    ctx.fillStyle = darken(col, 0.35);
    ctx.fill();
    ellipse(ctx, bx, by, 5.4, 5);
    ctx.fillStyle = i % 2 ? lighten(col, 0.22) : col;
    ctx.fill();
    ellipse(ctx, bx - 1.6, by - 1.6, 1.8, 1.4, -0.4);
    ctx.fillStyle = lighten(col, 0.6);
    ctx.fill();
  }
  ctx.restore();
}

/** Enzyme B: a character with a pair of shears for a mouth. */
export function drawEnzyme(ctx, c, x, y, s, chew, t) {
  const col = c.s4;
  const open = chew > 0 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 9)) : 0.18;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(0, 3, 14, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, 0, 0, 14, 13, 7, 0.07, t * 3);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -5, -5, 4.4, 2.8, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, sg * 5.2, -2.4, 3.1, 3.5);
    ctx.fillStyle = lighten(col, 0.85);
    ctx.fill();
    ellipse(ctx, sg * 5.2 + 0.7, -2, 1.6, 1.9);
    ctx.fillStyle = darken(col, 0.75);
    ctx.fill();
  }
  // the shears: two blades that open and shut
  for (const sg of [-1, 1]) {
    ctx.save();
    ctx.translate(sg * 2.4, 5.4);
    ctx.rotate(sg * open);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sg * 3, 9);
    ctx.lineTo(sg * 8, 8);
    ctx.closePath();
    ctx.fillStyle = mix(c.s7, c.bgDeep, 0.15);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** A chunk of food: a warm blob with a shine. */
export function drawFood(ctx, c, x, y, r, t) {
  const col = mix(c.broth, c.flame, 0.3);
  blob(ctx, x, y + 3, r, r * 0.86, 6, 0.1, t * 1.6 + x);
  ctx.fillStyle = darken(col, 0.32);
  ctx.fill();
  blob(ctx, x, y, r, r * 0.86, 6, 0.1, t * 1.6 + x);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
}

/** A coin: a flat disc with a rim and a glint. */
export function drawCoin(ctx, c, x, y, r, spent = false) {
  const col = spent ? mix(c.bgSurface, c.wood, 0.3) : mix(c.warning, c.wood, 0.3);
  ctx.beginPath();
  ctx.arc(x, y + 2.5, r, 0, TAU);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, TAU);
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, x - r * 0.3, y - r * 0.3, r * 0.26, r * 0.16, -0.5);
  ctx.fillStyle = alpha(lighten(col, 0.6), 0.8);
  ctx.fill();
}

/** The cell's own pile of coins, emptying as it spends them. */
export function drawCoinStack(ctx, c, m) {
  const p = m.coinPt;
  const n = Math.max(0, Math.round((m.coins / COINS0) * 8));
  for (let i = 0; i < 8; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawCoin(ctx, c, p.x + col * 21 - 10, p.y - row * 9, 9, i >= n);
  }
}

// -- The cards on the right --------------------------------------------------------

/** A level bar: the cell's own value solid, the fading world as a dashed mark. */
export function levelBar(ctx, c, x, y, w, h, u, col, o = {}) {
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.raised, c.stroke, 0.45);
  ctx.fill();
  const f = Math.max(0, Math.min(1, u));
  if (f > 0.004) {
    const fw = Math.max(h, w * f);
    rr(ctx, x, y, fw, h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + fw - h / 2, y + h / 2, h * 0.32, 0, TAU);
    ctx.fillStyle = lighten(col, 0.55);
    ctx.fill();
  }
  // the two marks go on top of the fill, or a full bar hides the very thing the
  // bar is being compared with
  if (o.mark != null && o.mark > 0.004) {
    const mx = x + Math.max(h, w * Math.min(1, o.mark));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mx, y - 5);
    ctx.lineTo(mx, y + h + 5);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.restore();
  }
  if (o.want != null && o.want > 0.004) {
    const wx = x + Math.max(h, w * Math.min(1, o.want));
    ctx.beginPath();
    ctx.moveTo(wx, y - 2);
    ctx.lineTo(wx, y + h + 2);
    ctx.strokeStyle = alpha(c.warning, 0.95);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

export function caption(ctx, c, txt, x, y, size = 14, col = null, align = 'left') {
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col ?? c.labelMuted;
  ctx.font = font(c, 800, size);
  ctx.fillText(txt, x, y);
}

/**
 * The three numbers the slide names, plus the coins. Labels are set left, the
 * reading right, the bar under both: so a bar can never sit on its own number.
 */
export function drawReadouts(ctx, c, m, r, o = {}) {
  const L = LAY.card;
  drawCard(ctx, c, L.x, L.y, L.w, L.h);
  const x0 = L.x + 16, x1 = L.x + L.w - 16, bw = x1 - x0;
  // the run's own progress, so the clock is a picture and not a number
  const cfg = m.runKind ? RUNS[m.runKind] : null;
  const u = cfg ? m.tS / cfg.s : 0;
  rr(ctx, x0, L.y + 14, bw, 5, 2.5);
  ctx.fillStyle = mix(c.raised, c.stroke, 0.5);
  ctx.fill();
  if (u > 0.004) {
    rr(ctx, x0, L.y + 14, Math.max(5, bw * Math.min(1, u)), 5, 2.5);
    ctx.fillStyle = u >= 1 ? c.warning : c.s5;
    ctx.fill();
  }
  const rows = [
    { key: 'copies', label: o.copiesLabel ?? 'copies alive', n: r.get('copies'), u: m.copies / BAR_COPIES, mark: m.ghostCopies / BAR_COPIES, col: c.s1 },
    { key: 'prot', label: 'enzyme B', n: r.get('prot'), u: m.prot / BAR_PROT, mark: m.ghostProt / BAR_PROT, want: WANT / BAR_PROT, col: c.s4 },
    { key: 'damage', label: 'damage', n: r.get('damage'), u: m.damage, col: c.bad },
    { key: 'coins', label: 'coins left', n: r.get('coins'), u: m.coins / COINS0, col: c.warning },
  ];
  rows.forEach((row, i) => {
    const y = L.y + 50 + i * 44;
    caption(ctx, c, row.label, x0, y, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 20, true);
    ctx.fillText(row.n, x1, y);
    levelBar(ctx, c, x0, y + 9, bw, 13, row.u, row.col, { mark: row.mark, want: row.want });
  });
  caption(ctx, c, 'dashed: if the copies still faded', x0, L.y + L.h - 20, 14);
}

/** The record the learner is building, in a card of its own. */
export function drawLogCard(ctx, c, lines) {
  const L = LAY.log;
  drawCard(ctx, c, L.x, L.y, L.w, L.h);
  caption(ctx, c, 'your record', L.x + 16, L.y + 20, 14);
  const show = lines.slice(-3);
  show.forEach((s, i) => {
    caption(ctx, c, s, L.x + 16, L.y + 42 + i * 22, 14, c.label);
  });
}

/**
 * A tick or a cross, drawn rather than typed: the body font has neither glyph,
 * so a chip that carries one comes out as an empty box. It goes just outside
 * the chip's left edge, so the chip's own text is never crowded.
 */
export function drawMark(ctx, c, box, kind, col, dx = -9) {
  const x = box.x0 + dx + 5, y = box.y0 + box.h / 2;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (kind === 'tick') {
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x - 1.5, y + 5);
    ctx.lineTo(x + 6.5, y - 5);
  } else {
    ctx.moveTo(x - 5, y - 5);
    ctx.lineTo(x + 5, y + 5);
    ctx.moveTo(x + 5, y - 5);
    ctx.lineTo(x - 5, y + 5);
  }
  ctx.stroke();
  ctx.restore();
  return box;
}

// -- The ratchet (the explain scene, beat 0) -----------------------------------------

export const RATCHET = {
  x0: 74, stepW: 96, rise: 40, base: 424, n: 5,
  ballR: 17, demand: [2, 4, 1, 3, 4, 2], hold: 2.2,
  runS: 6 * 2.2,
};

/**
 * A staircase with a ball on it and a demand that moves. With the pawl out the
 * ball follows the demand down as well as up; with the pawl in it can only ever
 * climb, and every level it ever reached is one it keeps. That is the whole of
 * "every level ratchets up and never down", in one moving picture.
 */
export class Ratchet {
  constructor() { this.reset(); }

  reset() {
    this.state = 'rest';
    this.t = 0;
    this.stepI = 0;
    this.pawl = true;
    this.level = 0;
    this.locked = false;
    this.events = [];
    return this;
  }

  setPawl(on) {
    this.pawl = on;
    this.level = on ? Math.max(this.level, this.want) : this.want;
    this.locked = false;
    return this;
  }

  get want() { return RATCHET.demand[this.stepI % RATCHET.demand.length]; }
  get busy() { return this.state === 'run'; }
  get top() { return RATCHET.n - 1; }

  run() { this.state = 'run'; this.t = 0; this.stepI = 0; this.events.push('run'); return this; }

  step(d) {
    if (this.state !== 'run') return;
    this.t += d;
    const i = Math.min(RATCHET.demand.length - 1, Math.floor(this.t / RATCHET.hold));
    if (i !== this.stepI) {
      this.stepI = i;
      const w = this.want;
      if (this.pawl) {
        if (w > this.level) { this.level = w; this.events.push('up'); }
        else this.events.push('held');
      } else {
        this.level = w;
      }
      if (this.level >= this.top && this.want < this.top) this.locked = true;
    }
    if (this.t >= RATCHET.runS) { this.state = 'done'; this.events.push('done'); }
  }
}

export function drawRatchet(ctx, c, rt, t) {
  const R = RATCHET;
  // the ground the stair stands on
  rr(ctx, R.x0 - 10, R.base + 2, R.n * R.stepW + 20, 12, 6);
  ctx.fillStyle = darken(c.wood, 0.34);
  ctx.fill();
  for (let i = 0; i < R.n; i++) {
    const x = R.x0 + i * R.stepW, top = R.base - (i + 1) * R.rise;
    const col = mix(c.bgSurface, i % 2 ? c.s5 : c.s1, 0.14 + i * 0.06);
    rr(ctx, x + 4, top + 5, R.stepW - 8, R.base - top, 7);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, x + 4, top, R.stepW - 8, R.base - top, 7);
    ctx.fillStyle = col;
    ctx.fill();
    // the tread the ball stands on: wood, lit along its front edge
    rr(ctx, x + 4, top, R.stepW - 8, 12, 5);
    ctx.fillStyle = mix(c.wood, c.bgSurface, 0.28);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, top + 3.5);
    ctx.lineTo(x + R.stepW - 16, top + 3.5);
    ctx.strokeStyle = alpha(lighten(c.wood, 0.3), 0.85);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // the demand, on its own post, so it is never confused with the ball
  const wx = R.x0 + R.n * R.stepW + 46;
  const wy = R.base - (rt.want + 1) * R.rise;
  ctx.beginPath();
  ctx.moveTo(wx, R.base);
  ctx.lineTo(wx, wy);
  ctx.strokeStyle = darken(c.labelMuted, 0.1);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(wx, wy - 4);
  ctx.lineTo(wx + 26, wy + 5);
  ctx.lineTo(wx, wy + 14);
  ctx.closePath();
  ctx.fillStyle = c.warning;
  ctx.fill();
  // the pawl: a hinged flap at the top of the stair
  const px = R.x0 + (R.n - 1) * R.stepW + R.stepW - 12, py = R.base - R.n * R.rise - 6;
  ctx.beginPath();
  ctx.arc(px, py, 5, 0, TAU);
  ctx.fillStyle = c.labelMuted;
  ctx.fill();
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(rt.pawl ? 1.05 : 0.12);
  rr(ctx, 0, -4, 34, 8, 4);
  ctx.fillStyle = darken(c.s6, 0.3);
  ctx.fill();
  rr(ctx, 0, -6, 34, 8, 4);
  ctx.fillStyle = rt.pawl ? c.s6 : mix(c.s6, c.bgSurface, 0.55);
  ctx.fill();
  ctx.restore();
  // the ball: the cell's level, on the step it has reached
  const bx = R.x0 + rt.level * R.stepW + R.stepW / 2;
  const by = R.base - (rt.level + 1) * R.rise - R.ballR;
  const col = rt.pawl ? c.s4 : c.s3;
  ctx.beginPath();
  ctx.arc(bx, by + 4, R.ballR, 0, TAU);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, R.ballR, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, bx - 6, by - 7, 5.6, 3.4, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, bx + sg * 5.4, by - 1.6, 3, 3.4);
    ctx.fillStyle = lighten(col, 0.9);
    ctx.fill();
    ellipse(ctx, bx + sg * 5.4 + 0.7, by - 1.2, 1.5, 1.8);
    ctx.fillStyle = darken(col, 0.78);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(bx, by + 4, 6.4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = darken(col, 0.65);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
  void t;
}

// -- The one oxygen (the explain scene, beat 1) ----------------------------------------

export const SUGAR = { x0: 30, y0: 132, w: 292, h: 246, gap: 36 };

/**
 * A sugar ring with the group that makes the difference on it: RNA carries the
 * hydroxyl that lets its own backbone cut it, DNA has one oxygen fewer and
 * cannot. o.oh true puts the -OH on this ring, so the same two drawings can be
 * shown the other way round, which is the counterfactual the slide asks about.
 */
export function drawSugar(ctx, c, x, y, o = {}) {
  const R = 34;
  const ring = mix(c.s2, c.bgSurface, 0.08);
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 6;
    pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R * 0.94]);
  }
  // the ring as two filled hexagons, not as a fat outline: the card is the
  // colour that shows through the middle
  const hex = (k, dy) => {              // dy is the cushion shadow under it
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 6;
      const px = x + Math.cos(a) * k, py = y + dy + Math.sin(a) * k * 0.94;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  };
  hex(R + 8, 4);
  ctx.fillStyle = darken(ring, 0.4);
  ctx.fill();
  hex(R + 5, 0);
  ctx.fillStyle = ring;
  ctx.fill();
  hex(R - 7, 0);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  for (const p of pts) {
    ellipse(ctx, p[0], p[1], 5, 4.6);
    ctx.fillStyle = darken(ring, 0.34);
    ctx.fill();
    ellipse(ctx, p[0], p[1] - 0.8, 5, 4.6);
    ctx.fillStyle = lighten(ring, 0.3);
    ctx.fill();
  }
  // the group on the two-prime carbon, right of the ring
  const gx = x + R + 22, gy = y + 2;
  const grp = o.oh ? { col: c.s6, label: '-OH' } : { col: mix(c.bgSurface, c.s7, 0.4), label: '-H' };
  ctx.beginPath();
  ctx.moveTo(x + R * 0.7, y - R * 0.2);
  ctx.lineTo(gx, gy);
  ctx.strokeStyle = darken(grp.col, 0.3);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ellipse(ctx, gx, gy + 3, 13, 12);
  ctx.fillStyle = darken(grp.col, 0.32);
  ctx.fill();
  ellipse(ctx, gx, gy, 13, 12);
  ctx.fillStyle = grp.col;
  ctx.fill();
  ellipse(ctx, gx - 4, gy - 4, 4.6, 3, -0.5);
  ctx.fillStyle = lighten(grp.col, 0.5);
  ctx.fill();
  return { gx, gy, col: grp.col, label: grp.label };
}

/**
 * The backbone below a sugar. left 1 is the whole strip; as it falls the cut
 * opens at one bond and the piece beyond it drifts away and goes pale - the
 * message coming apart, and the two pieces both staying on the card.
 */
export function drawBackbone(ctx, c, x, y, w, left, o = {}) {
  const n = 5, gap = w / (n - 1);
  const idx = Math.max(0, Math.min(n - 1, Math.round(left * (n - 1))));
  const drift = o.cut ? (1 - left) * 34 : 0;
  for (let i = 0; i < n; i++) {
    const gone = o.cut && i > idx;
    const bx = x + i * gap + (gone ? drift : 0);
    const by = y + (gone ? (o.drop ?? 0) * 16 * (i - idx) : 0);
    ctx.save();
    if (gone) ctx.globalAlpha = 0.4;
    if (i > 0 && !(o.cut && i === idx + 1)) {
      ctx.beginPath();
      ctx.moveTo(x + (i - 1) * gap, y);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = alpha(darken(c.s1, 0.3), 0.9);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ellipse(ctx, bx, by + 2, 8, 7);
    ctx.fillStyle = darken(c.s1, 0.4);
    ctx.fill();
    ellipse(ctx, bx, by, 8, 7);
    ctx.fillStyle = gone ? mix(c.bgSurface, c.s1, 0.35) : mix(c.s1, c.bgSurface, 0.18);
    ctx.fill();
    ellipse(ctx, bx - 2.4, by - 2.4, 2.6, 1.8, -0.4);
    ctx.fillStyle = alpha(lighten(c.s1, 0.6), 0.8);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * A pair of shears, closing on the bond beside the group. close 0 is open and
 * wide, 1 is shut; the handles are drawn as two loops so it reads as shears and
 * not as a bow tie.
 */
export function drawShears(ctx, c, x, y, close, t) {
  const open = (1 - close) * 0.62;
  const col = mix(c.s7, c.bgSurface, 0.1);
  for (const sg of [-1, 1]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sg * (0.16 + open));
    // the blade
    ctx.beginPath();
    ctx.moveTo(sg * 6, 3);
    ctx.lineTo(sg * 26, 2);
    ctx.lineTo(sg * 30, 9);
    ctx.lineTo(sg * 8, 12);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.36);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sg * 6, 0);
    ctx.lineTo(sg * 25, -1);
    ctx.lineTo(sg * 29, 6);
    ctx.lineTo(sg * 8, 9);
    ctx.closePath();
    ctx.fillStyle = lighten(col, 0.22);
    ctx.fill();
    // the handle loop
    ctx.beginPath();
    ctx.ellipse(-sg * 13, 6, 9, 6.4, sg * 0.3, 0, TAU);
    ctx.strokeStyle = sg < 0 ? darken(col, 0.2) : darken(col, 0.34);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(x, y + 1, 4.4, 0, TAU);
  ctx.fillStyle = darken(c.s7, 0.5);
  ctx.fill();
  void t;
}

export { drawTissue, drawCellFace, cytoCol, cytoHi, drawCard, pill, popAt, leader, drawClockIcon, outBack, W, H };
