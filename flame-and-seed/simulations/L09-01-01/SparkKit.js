/**
 * SparkKit - the shared world of the L09-01-01 family (SparkACellScene, and its
 * -labelled preset): Ajji's bench for "Spark a cell". No scene class lives here.
 *
 * The lesson's own test for "alive" is the bench's, and the Lens card says so: a
 * bubble passes if its inside stays different from the outside for a hundred
 * hours - it stays above the valley floor - AND it makes a second copy of itself
 * that does too. It is a sim's test, not a law.
 *
 * Every prop is the course's own, imported rather than redrawn (S10.4):
 *   L05-03-01/MacrophageKit.js  drawBilayer + ringPts (the lipid bilayer in
 *        cross-section, two rows of heads), drawProtein (the pumps standing in
 *        the wall, their leaves opening), drawCellFace (the face, in three
 *        moods) - the same cell the macrophage lesson drew.
 *   L05-06-01/StaircaseKit.js   drawWheel, drawEnzyme - Book V.6's staircase and
 *        Book V.4's enzymes.
 *   shared/WaterKit.js          drawGlucose, drawCoin (HillKit's ATP coin).
 *   L06-01-04/HersheyTapeKit.js drawMiniHelix - Book VI.1's tape.
 *   L04-05-01/AminoKit.js       drawBead - a translator's bead.
 *   L04-08-03/ChargaffKit.js    mark - the tick and the cross.
 * The loop's six arrows are AliveKit's (shared/AliveKit.js ARROWS), written out
 * here rather than imported: that kit is a DOM one, and this is a canvas kit.
 *
 * MODEL NUMBERS (this scene's own; every one goes in GENERATION-LOG.md):
 *   HOURS 100      the bench's window, the slide's number
 *   RUN_S 7.0      those hundred hours in seven seconds
 *   COIN_MAX 30    a full till
 *   LEAK  1.0 /h   with no pumps the inside levels in an hour (the slide's number)
 *   PUMP  1.4 /h   what the pumps push back, so a pumped inside holds at 1
 *   WEAR  1/30 /h  machinery nobody replaces is gone in thirty hours
 *   MACH_MIN 0.2   below a fifth of its machinery a bubble cannot hold itself up
 *   BUILD 0.9 /h   what a ribosome with charged translators puts back
 *   COPY_H 30      the copyist's thirty hours for one copy of the tape
 *   FLOOR 0.15     the valley floor: below this, the inside has levelled
 *   ATP_START 6    the six coins the ATP part puts in the till
 *   the fire's income: sugar 4.0 coins an hour, light 2.8
 *   the enzymes add 1.2 an hour: a fire with its enzymes runs faster
 *   what a part costs to run, an hour: the fire 0.6, the pumps 1.0, the
 *   ribosome 0.9 and the charging enzymes 0.4 (only while building), the
 *   copyist 0.8 (only while copying), the receptors 0.7
 * So the seven parts the bench cannot do without - wall, fire, pumps, tape,
 * ribosome, charging enzymes, copyist - cost 3.7 an hour all told (2.9 without
 * the copyist, which only runs while it copies), and the fire earns nothing at
 * all without its enzymes, so the seven alone run at -3.7 and starve on any
 * supply. The enzymes are therefore the eighth: on sugar the eight run at +1.5
 * an hour and there is room for the receptors as well, on light at +0.3 there is
 * not. The ATP part is a six-coin head start and the receptors cost 0.7 an hour
 * for nothing back, so neither is in the smallest set.
 */
import {
  W, H, alpha, mix, lighten, darken, font, rr, ellipse, blob, pill, popAt,
  mulberry32, drawWall, drawShelf, drawCard, sparkle, drawSunbeam,
} from '../shared/StoryKit.js';
import { drawBilayer, ringPts, drawProtein, drawCellFace } from '../L05-03-01/MacrophageKit.js';
import { drawWheel, drawEnzyme } from '../L05-06-01/StaircaseKit.js';
import { drawGlucose, drawCoin } from '../shared/WaterKit.js';
import { drawMiniHelix } from '../L06-01-04/HersheyTapeKit.js';
import { drawBead } from '../L04-05-01/AminoKit.js';
import { mark } from '../L04-08-03/ChargaffKit.js';
export * from '../shared/StoryKit.js';
// Re-exported so a scene imports one module: the cell's own face and bilayer.
export { drawCellFace, drawBilayer, ringPts, drawProtein } from '../L05-03-01/MacrophageKit.js';
export { drawWheel, drawEnzyme } from '../L05-06-01/StaircaseKit.js';
export { drawGlucose, drawCoin } from '../shared/WaterKit.js';
export { drawMiniHelix } from '../L06-01-04/HersheyTapeKit.js';
export { drawBead } from '../L04-05-01/AminoKit.js';
export { mark } from '../L04-08-03/ChargaffKit.js';

// -- The bench's numbers ----------------------------------------------------------------

export const HOURS = 100;
export const RUN_S = 7.0;
export const DH = HOURS / RUN_S;             // bench-hours a second
export const COIN_MAX = 30;
export const LEAK = 1.0;
export const PUMP = 1.4;
export const WEAR = 1 / 30;
export const MACH_MIN = 0.2;
export const BUILD = 0.9;
export const COPY_H = 30;
export const FLOOR = 0.15;
export const ATP_START = 6;
export const MADE_MAX = 8;
export const FIRE_IN = { sugar: 4.0, light: 2.8 };
export const ENZ_IN = 1.2;
export const FIRE_COST = 0.6;
export const PUMP_COST = 1.0;
export const RIBO_COST = 0.9;
export const CHARGE_COST = 0.4;
export const COPY_COST = 0.8;
export const RECEP_COST = 0.7;
export const DEG = String.fromCharCode(176);   // the degree sign, as a code point

/** The six arrows of the loop: AliveKit.ARROWS, in this course's own words. */
export const ARROWS = [
  'a wall', 'energy in steps', 'a tape', 'machines from the tape', 'copying', 'a kind that changes',
];

/**
 * The ten parts on the bench, in the order the lesson introduces them.
 * `beat` is the beat that puts it on the tray; `need` marks the seven the
 * bench cannot do without. `tag` is the short form the readout card can say.
 */
export const PARTS = [
  { id: 'wall',   name: 'bilayer wall',   short: 'wall',    tag: 'a wall',   col: 's1',      cost: 0,           beat: 1, need: true },
  { id: 'atp',    name: 'ATP',            short: 'ATP',     tag: 'ATP',      col: 'warning', cost: 0,           beat: 2 },
  { id: 'enz',    name: 'enzymes',        short: 'enzymes', tag: 'enzymes',  col: 's3',      cost: 0,           beat: 2, income: ENZ_IN },
  { id: 'fire',   name: 'staircase and turbine', short: 'fire', tag: 'the fire', col: 's8', cost: FIRE_COST,   beat: 3, need: true },
  { id: 'pumps',  name: 'pumps and channels',   short: 'pumps', tag: 'pumps', col: 's7',   cost: PUMP_COST,   beat: 3, need: true },
  { id: 'tape',   name: 'a tape',         short: 'a tape',  tag: 'a tape',   col: 's5',      cost: 0,           beat: 4, need: true },
  { id: 'ribo',   name: 'a ribosome and its translators', short: 'ribosome', tag: 'a ribosome', col: 's4', cost: RIBO_COST, beat: 4, need: true },
  { id: 'charge', name: 'charging enzymes', short: 'chargers', tag: 'chargers', col: 's6',   cost: CHARGE_COST, beat: 4, need: true },
  { id: 'copy',   name: 'a copyist',      short: 'copyist', tag: 'a copyist', col: 'broth',  cost: COPY_COST,   beat: 4, need: true },
  { id: 'recep',  name: 'receptors',      short: 'senses',  tag: 'senses',   col: 'waste',   cost: RECEP_COST,  beat: 5 },
];
export const PART = Object.fromEntries(PARTS.map((p) => [p.id, p]));
export const PART_IDS = PARTS.map((p) => p.id);
export const PART_OPTIONS = PARTS.map((p) => ({ value: p.id, label: p.short }));
export const FUEL_OPTIONS = [{ value: 'sugar', label: 'sugar' }, { value: 'light', label: 'light' }];
export const ESSENTIAL = PARTS.filter((p) => p.need).map((p) => p.id);

/**
 * The fewest parts that pass. Seven on their own cannot: the fire only earns
 * with its enzymes, so the enzymes are the eighth. What the supply changes is
 * the margin - on sugar the eight run at +1.5 coins an hour and there is room
 * for the receptors as well, on light at +0.3 there is not - so which extra
 * parts fit is the second thing the learner finds.
 */
export function minimalFor() {
  return new Set([...ESSENTIAL, 'enz']);
}
/** Everything the lesson has put on the tray by a given beat. */
export function unlockedAt(stage) { return PARTS.filter((p) => p.beat <= stage).map((p) => p.id); }
/** What a beat starts with: the parts its own paragraph tells the learner to place. */
export function setForBeat(stage) {
  const s = new Set(['wall']);
  for (const p of PARTS) if (p.beat <= stage) s.add(p.id);
  return s;
}

export const REASONS = {
  wall: 'no wall',
  pumps: 'no pumps to hold the inside',
  coins: 'no coins',
  wear: 'machines wear out',
  level: 'the inside levels',
  copy: 'no second copy',
  alive: 'alive',
};

// -- Layout --------------------------------------------------------------------------------
//
// 680 x 520, in rows:
//   26   the header: how many parts, and the hint
//   84   the verdict, or the pulsing hint
//   152-300   the cell the learner is building (and, once it exists, the copy)
//   352   the valley floor; the gully fills 352-368
//   392   the counter's front plank
//   418   the tray's title row
//   452 / 490   two rows of part chips
// The right column, x 402-664, holds the bench's readouts (62-274) and its notes
// (290-382); the -labelled scene puts its legend and its own cards in the same box.

export const LAY = {
  basin: { x0: 20, x1: 392, floor: 352, lip: 368 },
  b1: { x: 196, r: 74 },
  b2: { x: 330, r: 48 },
  rise: 78,            // px the bubble rises when its inside is fully its own
  rise2: 62,
  supply: { x: 56, y: 210 },
  till: { x: 352, y: 390 },
  card: { x: 402, y: 62, w: 262 },
  log: { x: 402, y: 290, w: 262 },
  counter: 392,
  tray: { y0: 452, y1: 490, x0: 26, cols: 5, titleY: 426 },
  head: 26,
  verdict: { x: 207, y: 84 },
  // The -labelled scene's ring, and the rows its own chips use, clear of it.
  ring: { cx: 200, cy: 244, r: 126, R: 26, counterY: 400 },
  ringFoot: 456,        // a beat's own line sits on this row
  ringFoot2: 490,       // ... and its second line here
  legend: { x: 416, y: 62, w: 248, noteY: 266, card2Y: 300, lineY: 300, line2Y: 330 },
};
export function bubbleY(inside) { return LAY.basin.floor - LAY.b1.r - 14 - inside * LAY.rise; }
export function bubble2Y(inside) { return LAY.basin.floor - LAY.b2.r - 10 - inside * LAY.rise2; }
/** A point on the loop's ring. */
export function ringPt(i, n = 6) {
  const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
  return { x: LAY.ring.cx + Math.cos(a) * LAY.ring.r, y: LAY.ring.cy + Math.sin(a) * LAY.ring.r, a };
}

// -- A value holder, so a live number is refreshed and not redrawn every frame ---------------

/**
 * A readout that changes at most every `every` seconds, so a live number reads
 * as a number and not as flicker. The throttle is a countdown rather than a
 * stamp of the scene clock, so a beat the learner was resumed onto settles to
 * the same holder as a beat they walked to: no clock is kept at all.
 */
export class Held {
  constructor(every = 0.6) { this.every = every; this.cur = {}; this.wait = {}; }
  /** Once a frame, with the seconds since the last one. */
  tick(d) {
    for (const k of Object.keys(this.wait)) {
      if (this.wait[k] > 0) this.wait[k] = Math.max(0, this.wait[k] - d);
    }
  }
  set(key, text) {
    if (this.cur[key] === text) return;
    if (this.wait[key] > 0) return;
    this.cur[key] = text; this.wait[key] = this.every;
  }
  get(key) { return this.cur[key] ?? '-'; }
  reset() { this.cur = {}; this.wait = {}; }
}

// -- The model ---------------------------------------------------------------------------------

/**
 * The bench. Both scenes drive this one model.
 *   place(id) / take(id) / flip(id) / has(id)
 *   start() begins the hundred hours; step(d) advances them and returns 'copy'
 *   when the second bubble is born, else null.
 *   verdict is null while running, then { pass, why }.
 */
export class Bench {
  constructor(parts, fuel = 'sugar') {
    this.fuel = fuel;
    this.reset(parts);
  }

  reset(parts) {
    this.parts = new Set(parts);
    this.coins = this.has('atp') ? ATP_START : 0;
    this.inside = 1;             // a fresh bubble's inside is all its own
    this.mach = 1;
    this.made = 0;               // proteins the ribosome has finished
    this.tapes = 1;              // the original tape
    this.copyT = 0;
    this.second = null;          // { inside, mach, age } once the copy is born
    this.hours = 0;
    this.on = false;
    this.verdict = null;
    this.log = [];
    this.starved = false;
    this.pumped = false;
    this.building = false;
    this.copying = false;
    this.rate = 0;
  }

  has(id) { return this.parts.has(id); }
  place(id) { this.parts.add(id); if (id === 'atp' && this.coins < ATP_START) this.coins = ATP_START; }
  take(id) { this.parts.delete(id); }
  flip(id) { if (this.parts.has(id)) this.take(id); else this.place(id); }

  /**
   * Coins an hour: what comes in, less what runs. The ribosome, the charging
   * enzymes and the copyist only cost while they are working, so `working` says
   * what the bench thinks: true or false for a run in progress, and 'before' to
   * ask the same question of a build that has not started - where each of the
   * three is charged only if it could work at all, and all three need a tape.
   */
  balance(working = this.building || this.copying) {
    let inc = this.has('fire') && this.has('enz') ? FIRE_IN[this.fuel] : 0;
    if (this.has('enz')) inc += ENZ_IN;
    let out = 0;
    const tape = this.has('tape');
    for (const p of PARTS) {
      if (!this.parts.has(p.id) || !p.cost) continue;
      if (p.id === 'ribo' || p.id === 'charge' || p.id === 'copy') {
        if (working === 'before' ? tape : working) out += p.cost;
        continue;
      }
      out += p.cost;
    }
    return inc - out;
  }

  /** Why the bench would fail right now, in causal order. Empty means it passes. */
  why() {
    if (!this.has('wall')) return REASONS.wall;
    if (!this.has('pumps')) return REASONS.pumps;
    if (this.starved) return REASONS.coins;
    if (this.mach <= MACH_MIN) return REASONS.wear;
    if (this.inside <= FLOOR) return REASONS.level;
    if (this.tapes < 2 || !this.second || this.second.inside <= FLOOR) return REASONS.copy;
    return '';
  }
  /**
   * The part to go and fetch, named short for the readout. While the bench is
   * still being built this is the first essential part not yet on it, in the
   * order the lesson introduces them. Once there is a verdict it is the part
   * that verdict names, so the row under the card never sends the learner after
   * a part that would not have saved it.
   */
  missing() {
    if (this.verdict) {
      if (!this.has('wall')) return PART.wall.tag;
      if (!this.has('pumps')) return PART.pumps.tag;
    }
    for (const id of ESSENTIAL) if (!this.parts.has(id)) return PART[id].tag;
    return '';
  }
  get pass() { return this.verdict != null && this.verdict.pass; }
  /** True when the set passes and no part of it can be taken away and still pass. */
  get smallest() {
    if (!this.pass) return false;
    const want = minimalFor(this.fuel);
    if (this.parts.size !== want.size) return false;
    for (const id of want) if (!this.parts.has(id)) return false;
    return true;
  }

  start() {
    this.reset(this.parts);
    this.on = true;
    this.log.push({ h: 0, text: `start: ${this.parts.size} parts, ${this.coins} coins` });
  }

  /** Advance d seconds. Returns 'copy' when the second bubble is born, else null. */
  step(d) {
    if (!this.on) return null;
    const dh = Math.min(d, 0.05) * DH;
    this.hours = Math.min(HOURS, this.hours + dh);

    // The machinery decides what is running: nothing is built without a tape, a
    // ribosome and charged translators, so the cost of building is the cost then.
    this.building = this.has('tape') && this.has('ribo') && this.has('charge') && this.mach < 1;
    this.copying = this.has('copy') && this.has('tape') && this.tapes < 2;
    const bal = this.balance();
    this.rate = bal;
    this.coins = Math.max(0, Math.min(COIN_MAX, this.coins + bal * dh));
    this.starved = this.coins <= 0;

    // The inside: a wall alone leaks; the pumps push back while the till lasts
    // and while there is enough machinery left to work them.
    this.pumped = this.has('wall') && this.has('pumps') && !this.starved && this.mach > MACH_MIN;
    this.inside = Math.max(0, Math.min(1, this.inside + (this.pumped ? PUMP - LEAK : -LEAK) * dh));

    // The machinery: worn every hour, and put back only while it is being built.
    this.mach = Math.max(0, Math.min(1, this.mach + (this.building ? BUILD : -WEAR) * dh));
    if (this.building) this.made = Math.min(MADE_MAX, this.made + (BUILD * dh) / 3.2);

    // The copyist's thirty hours, then a second bubble with its own inside.
    let born = null;
    if (this.copying && !this.starved) {
      this.copyT += dh;
      if (this.copyT >= COPY_H) {
        this.tapes = 2;
        this.second = { inside: 0, mach: 0, age: 0 };
        this.log.push({ h: this.hours, text: `hour ${Math.round(this.hours)}: the tape is copied` });
        born = 'copy';
      }
    }
    if (this.second) {
      const s = this.second;
      s.age += dh;
      s.inside = Math.max(0, Math.min(1, s.inside + (this.pumped ? PUMP - LEAK : -LEAK) * dh));
      s.mach = Math.max(0, Math.min(1, s.mach + (this.building ? BUILD : -WEAR) * dh));
    }

    if (this.hours >= HOURS) {
      this.on = false;
      const why = this.why();
      this.verdict = { pass: why === '', why: why || REASONS.alive };
      this.log.push({ h: HOURS, text: `hour 100: ${this.verdict.pass ? 'the bench says alive' : why}` });
    }
    return born;
  }

  // -- readouts, held by the scene -----------------------------------------------------------
  insideText() { return this.inside > FLOOR ? 'differs' : 'the same'; }
  machText() { return this.mach > 0.7 ? 'fresh' : this.mach > MACH_MIN ? 'worn' : 'gone'; }
  tapeText() { return this.tapes >= 2 ? 'one copy' : 'none'; }
  secondText() {
    if (!this.second) return 'none';
    return this.second.inside > FLOOR ? 'above the floor' : 'at the floor';
  }
  madeText() { return `${Math.floor(this.made)} of ${MADE_MAX}`; }
  /** How many coins to draw in the till, of twelve. */
  get pileN() { return Math.max(0, Math.min(12, Math.round((this.coins / COIN_MAX) * 12))); }
  /**
   * What the till gains in an hour, and the rate the hundred hours will actually
   * run at, not the rate a bench nobody has started would. The unit is the
   * readout row's own label, so the value carries only the sign and the number.
   */
  rateText() {
    const v = this.rateShown;
    return `${v >= 0 ? '+' : '-'}${Math.abs(v).toFixed(1)}`;
  }
  hourText() { return `hour ${Math.round(this.hours)} of ${HOURS}`; }
  /** The rate the readout shows, so its row is coloured by the number beside it. */
  get rateShown() { return this.on ? this.rate : this.balance('before'); }
  /**
   * The seven rows the bench reads out, in the order the stub names them: inside
   * differs from outside, coins recharged, proteins made, tape copied, second
   * copy alive, missing part. `col` is a colour key, filled in by the scene.
   */
  rows() {
    return [
      { key: 'inside', label: 'the inside', text: this.insideText() },
      { key: 'coins', label: 'coins an hour', text: this.rateText() },
      { key: 'made', label: 'proteins made', text: this.madeText() },
      { key: 'tapes', label: 'tape copied', text: this.tapeText() },
      { key: 'second', label: 'second copy', text: this.secondText() },
      { key: 'mach', label: 'machines', text: this.machText() },
      { key: 'missing', label: 'missing part', text: this.missing() || 'none' },
    ];
  }
}

// -- The loop, for the -labelled scene -------------------------------------------------------------

/** What taking each part out does to the loop, in the slide's own four cases. */
export const CUTS = [
  { id: 'tape',  label: 'the tape',    station: 2, why: 'the machines wear out', line: 'the bubble slides to the floor in a day' },
  { id: 'fire',  label: 'the turbine', station: 1, why: 'no coins',             line: 'the inside levels in an hour' },
  { id: 'wall',  label: 'the wall',    station: 0, why: 'no wall',              line: 'nothing is anywhere long enough to work' },
  { id: 'copy',  label: 'the copyist', station: 4, why: 'no second copy',       line: 'one bubble lives its span and there is no second' },
];

/**
 * The ring. A coin goes round it once, lighting each station as it passes; the
 * round ends with every station lit, and holds there. A station with no part is
 * a gap: the coin reaches it and falls off, and the round stops.
 *   step(d) returns 'pass' when a station lights, 'fall' when the coin drops,
 *   and 'round' when the coin comes home.
 */
export class Loop {
  constructor() { this.reset(); }
  reset() {
    this.u = 0;
    this.cutAt = -1;
    this.fallen = false;
    this.fallY = 0;
    this.lit = new Set();
    this.last = -1;
    this.on = false;
    this.turns = 0;
  }
  /** The fewest arrows that can be lit at once: a whole round, or up to a gap. */
  get litN() { return this.lit.size; }
  get busy() { return this.on || (this.fallen && this.fallY < 1); }
  get at() { return Math.min(ARROWS.length - 1, Math.floor(this.u * ARROWS.length)); }
  step(d) {
    this.tickFall(d);
    if (!this.on) return null;
    this.u = Math.min(1, this.u + d / (ARROWS.length * 1.15));
    const at = this.at;
    if (this.cutAt >= 0 && at === this.cutAt && this.u * ARROWS.length > this.cutAt + 0.45) {
      this.on = false;
      this.fallen = true;
      this.fallY = 0;
      return 'fall';
    }
    if (at !== this.last) { this.last = at; this.lit.add(at); return 'pass'; }
    if (this.u >= 1) { this.on = false; this.turns += 1; return 'round'; }
    return null;
  }
  tickFall(d) { if (this.fallen && this.fallY < 1) this.fallY = Math.min(1, this.fallY + d * 1.3); }
}

// -- Drawing: the room and the valley -----------------------------------------------------------

/** The warm wall, and the counter the parts tray sits on unless `bare`. */
export function drawBenchRoom(ctx, c, o = {}) {
  drawWall(ctx, c);
  if (!o.bare) drawShelf(ctx, c, 8, W - 8, o.counterY ?? LAY.counter);
}

/**
 * The valley: a shallow gully with a flat floor, its shoulders rising to the
 * left and right, and the floor itself drawn as a dashed level line. A bubble
 * that has levelled with the outside comes to rest on that line.
 */
export function drawBasin(ctx, c, t) {
  const b = LAY.basin;
  const y = (x) => {
    const u = Math.max(0, Math.min(1, (x - b.x0) / (b.x1 - b.x0)));
    const k = Math.min(1, Math.abs(u - 0.5) * 2.3);
    return b.floor - 46 * k * k * (1 + 0.015 * Math.sin(t * 0.6));
  };
  const x0 = b.x0 - 12, x1 = b.x1 + 12;
  // the gully: the curve down to the floor, and the ground under it
  ctx.beginPath();
  ctx.moveTo(x0, y(x0));
  for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, y(x));
  ctx.lineTo(x1, b.lip);
  ctx.lineTo(x0, b.lip);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.s5, 0.22);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0, y(x0));
  for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, y(x));
  ctx.strokeStyle = c.s5;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  // two contour lines inside the gully, so it reads as ground and not a slab
  ctx.save();
  ctx.strokeStyle = alpha(c.s5, 0.75);
  ctx.lineWidth = 2;
  for (const k of [0.5, 0.78]) {
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 8) {
      const u = Math.max(0, Math.min(1, (x - b.x0) / (b.x1 - b.x0)));
      const kk = Math.min(1, Math.abs(u - 0.5) * 2.3) * k;
      ctx.lineTo(x, b.floor - 46 * kk * kk + 9);
    }
    ctx.stroke();
  }
  ctx.restore();
  // the floor line itself
  ctx.save();
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = alpha(c.labelMuted, 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, b.floor);
  ctx.lineTo(x1, b.floor);
  ctx.stroke();
  ctx.restore();
  pill(ctx, c, 'valley floor', x0 + 4, b.floor - 15, { bg: c.bgSurface, size: 13, ink: c.labelMuted, align: 'left' });
  return y;
}

function shadow(ctx, c, x, floor, h, r) {
  const k = Math.max(0.12, 1 - h * 0.5);
  ellipse(ctx, x, floor + 3, r * (0.72 + 0.28 * k), r * 0.15 * k);
  ctx.fillStyle = alpha(c.bgDeep, 0.42 * k);
  ctx.fill();
}

/** Solute: what "the inside is its own" looks like. `n` of twelve are still in. */
function solute(ctx, c, x, y, r, n, t, seed) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < 12; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (r - 9);
    const wob = 1.7 * Math.sin(t * 1.3 + i * 1.7);
    const px = x + Math.cos(a) * d + wob;
    const py = y + Math.sin(a) * d * 0.88 + wob * 0.6;
    ctx.beginPath();
    ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = i < n ? c.s1 : alpha(c.labelMuted, 0.35);
    ctx.fill();
  }
}

/** The wobbled outline of a bubble of radius r, so it is not a drawn circle. */
function bubblePts(x, y, r, t, n = 40) {
  const pts = ringPts(x, y, r, n);
  for (let i = 0; i < pts.length; i++) {
    const a = (i / pts.length) * Math.PI * 2;
    const k = 1 + 0.02 * Math.sin(a * 3 + t * 0.8) + 0.014 * Math.sin(a * 5 - t * 0.55);
    pts[i].x = x + Math.cos(a) * r * k;
    pts[i].y = y + Math.sin(a) * r * k;
  }
  return pts;
}

/** The wall: the course's lipid bilayer, two rows of heads, or a dashed ghost. */
export function drawWallOf(ctx, c, o) {
  const { x, y, r, t, on } = o;
  const pts = bubblePts(x, y, r, t, o.small ? 32 : 40);
  if (on) {
    drawBilayer(ctx, c, pts, {
      band: o.small ? 8 : 11, bead: o.small ? 2.5 : 3.2, pitch: o.small ? 10 : 13,
      head: mix(c.s1, c.glass, 0.35),
    });
  } else {
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.6);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  return pts;
}

/** The inside of a bubble: its own colour while it is its own. */
export function drawInsideOf(ctx, c, o) {
  const { x, y, r, t, h, seed } = o;
  const pts = bubblePts(x, y, r, t, o.small ? 32 : 40);
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = h > FLOOR ? mix(c.bgDeep, c.s7, 0.44 * h) : mix(c.bgDeep, c.labelMuted, 0.2);
  ctx.fill();
  solute(ctx, c, x, y, r, Math.round(12 * h), t, seed);
  if (!o.small) {
    ellipse(ctx, x - r * 0.33, y - r * 0.38, r * 0.24, r * 0.14, -0.6);
    ctx.fillStyle = alpha(lighten(c.glass, 0.4), 0.35);
    ctx.fill();
  }
}

/**
 * A bubble's face: the course's own drawCellFace, on a pale plate, so the face's
 * dark ink reads against a cytoplasm the scene has tinted for the inside level.
 * mood: 'full' while it is holding its inside out, 'grip' once it has levelled.
 */
export function drawFaceOn(ctx, c, x, y, s, mood, t) {
  ellipse(ctx, x, y + s * 0.14, s * 1.05, s * 0.86);
  ctx.fillStyle = mix(c.s7, c.label, mood === 'grip' ? 0.12 : 0.42);
  ctx.fill();
  ellipse(ctx, x - s * 0.3, y - s * 0.2, s * 0.5, s * 0.26, -0.4);
  ctx.fillStyle = alpha(lighten(c.label, 0.5), 0.35);
  ctx.fill();
  drawCellFace(ctx, c, x, y, s, mood, t);
}

/** The pumps standing in the wall, their leaves opening on a coin. */
export function drawPumpsIn(ctx, c, o) {
  const { x, y, r, t, on, n = 3 } = o;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * 0.78 + (i / (n - 1)) * Math.PI * 1.56;
    const k = on ? (0.5 + 0.5 * Math.sin(t * 3 + i * 1.9)) : 0.2;
    drawProtein(ctx, c, x + Math.cos(a) * r, y + Math.sin(a) * r, a + Math.PI / 2,
      { col: mix(c.s7, c.glass, 0.25), close: k, w: 6, h: 10 });
  }
}

/** The fire: three steps catch the fall and a wheel turns a coin out. */
export function drawFire(ctx, c, o) {
  const { x, y, s, t, on } = o;
  const dx = 13 * s, dy = 8 * s, steps = 3;
  const w = steps * dx;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 0; i < steps; i++) {
    ctx.lineTo(x + (i + 1) * dx, y + i * dy);
    ctx.lineTo(x + (i + 1) * dx, y + (i + 1) * dy);
  }
  ctx.lineTo(x + w, y + steps * dy + 5 * s);
  ctx.lineTo(x, y + steps * dy + 5 * s);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.s8, 0.34);
  ctx.fill();
  ctx.strokeStyle = on ? c.s8 : mix(c.s8, c.bgSurface, 0.5);
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
  for (let i = 0; i < steps; i++) {
    drawWheel(ctx, c, x + (i + 0.5) * dx, y + i * dy - 6 * s, 5.4 * s, on ? t * 4 + i * 1.3 : i, on);
  }
  if (on) {
    const u = (t * 0.65) % 1;
    drawCoin(ctx, c, x + w + 6 * s + u * 15 * s, y + steps * dy - 7 * s - u * 13 * s, 4.4 * s);
  }
  return { w, h: steps * dy };
}

/** The tape on its helix, with the copyist working along it. */
export function drawTapeOn(ctx, c, x, yTop, yBot, half, copying, t) {
  drawMiniHelix(ctx, c, x, yTop, yBot, half);
  if (copying) {
    const u = (t * 0.4) % 1;
    const px = x - half * Math.cos(u * 5.2);
    const py = yTop + (yBot - yTop) * u;
    const col = c.broth;
    const r = half * 0.95;
    blob(ctx, px, py + r * 0.25, r, r * 0.9, 6, 0.1, 0);
    ctx.fillStyle = darken(col, 0.32); ctx.fill();
    blob(ctx, px, py, r, r * 0.9, 6, 0.1, 0);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, px - r * 0.3, py - r * 0.34, r * 0.3, r * 0.18, -0.5);
    ctx.fillStyle = lighten(col, 0.5); ctx.fill();
    ellipse(ctx, px + r * 0.28, py + r * 0.05, r * 0.16, r * 0.19);
    ctx.fillStyle = darken(col, 0.7); ctx.fill();
  }
}

/** The ribosome: two lobes, and its translators bringing beads in. */
export function drawRibo(ctx, c, x, y, s, t, on) {
  const col = c.s4;
  const lobe = (dx, dy, r) => {
    blob(ctx, x + dx, y + dy + r * 0.28, r * 1.04, r * 0.9, 6, 0.08, t * 0.7 + dx);
    ctx.fillStyle = darken(col, 0.32); ctx.fill();
    blob(ctx, x + dx, y + dy, r * 1.04, r * 0.9, 6, 0.08, t * 0.7 + dx);
    ctx.fillStyle = col; ctx.fill();
    ellipse(ctx, x + dx - r * 0.3, y + dy - r * 0.34, r * 0.28, r * 0.16, -0.5);
    ctx.fillStyle = lighten(col, 0.5); ctx.fill();
  };
  lobe(-6.5 * s, -4.5 * s, 10 * s);
  lobe(5.5 * s, 5.5 * s, 7.4 * s);
  if (on) {
    const u = (t * 0.5) % 1;
    const tx = x - 24 * s + u * 18 * s;
    const ty = y - 12 * s - Math.sin(u * Math.PI) * 7 * s;
    ctx.strokeStyle = darken(c.s6, 0.15);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty + 8 * s); ctx.lineTo(tx, ty - 2 * s);
    ctx.moveTo(tx - 4.5 * s, ty - 2 * s); ctx.lineTo(tx + 4.5 * s, ty - 2 * s);
    ctx.stroke();
    drawBead(ctx, c, tx, ty - 5.5 * s, 3.2 * s, { col: c.s6, t, ph: 1.1, bob: true });
  }
}

/** A jar of coins on the bench, filled to the till's level. */
export function drawTill(ctx, c, x, y, n) {
  const col = c.warning;
  rr(ctx, x - 21, y - 27, 42, 32, 7);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, x - 21, y - 31, 42, 32, 7);
  ctx.fillStyle = mix(c.bgSurface, col, 0.22);
  ctx.fill();
  ctx.strokeStyle = alpha(col, 0.85);
  ctx.lineWidth = 2;
  ctx.stroke();
  const rows = [4, 4, 4];
  let k = 0;
  for (let rI = rows.length - 1; rI >= 0; rI--) {
    for (let i = 0; i < rows[rI]; i++) {
      if (k >= n) break;
      drawCoin(ctx, c, x - 14 + i * 14, y - 8 - rI * 8, 6, false);
      k++;
    }
  }
  pill(ctx, c, 'the till', x, y + 22, { bg: c.bgSurface, size: 13, ink: c.labelMuted });
}

// -- Drawing: the cards ---------------------------------------------------------------------------

/** The bench's readouts. rows: [{ label, text, col }]. Returns the card height. */
export function drawBenchCard(ctx, c, o) {
  const { x, y, w, rows, title } = o;
  const h = 26 + rows.length * 26;
  drawCard(ctx, c, x, y, w, h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, x + 12, y + 17);
  rows.forEach((r, i) => {
    const ry = y + 40 + i * 26;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText(r.label, x + 12, ry);
    ctx.fillStyle = r.col ?? c.label;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.fillText(r.text, x + w - 12, ry);
  });
  return h;
}

/** The run log: what the bench wrote down. */
export function drawBenchLog(ctx, c, o) {
  const { x, y, w, rows, title } = o;
  const h = 26 + Math.max(1, rows.length) * 22;
  drawCard(ctx, c, x, y, w, h);
  ctx.fillStyle = c.labelMuted;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(rows.length ? title : 'nothing run yet', x + 12, y + 17);
  rows.slice(-3).forEach((r, i, a) => {
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.fillText(r.text, x + 12, y + 39 + i * 22);
    void a;
  });
  return h;
}

/** The verdict: one big chip with a tick or a cross beside it. */
export function drawVerdict(ctx, c, o) {
  const { x, y, pass, text, pop, t } = o;
  const w = pill(ctx, c, text, x, y, { bg: pass ? c.good : c.warning, size: 16, display: true, ...(pop || {}) });
  mark(ctx, c, x - w.w / 2 - 24, y, pass, 12);
  if (pass) {
    for (let i = 0; i < 3; i++) {
      const a = t * 2 + i * 2.1;
      sparkle(ctx, x + w.w / 2 + 18 + 7 * Math.sin(a), y + 7 * Math.cos(a * 1.3), 4, c.warning);
    }
  }
  return w;
}

// -- The parts tray ---------------------------------------------------------------------------------

/**
 * A part's chip fill, from its own theme key. `waste` is too dark to carry the
 * chip's own ink (4.0:1, under the 4.5:1 legibility floor), so the grey is
 * lifted toward the label colour; every other key is used straight.
 */
export function partCol(c, key) {
  return key === 'waste' ? mix(c.waste, c.label, 0.42) : (c[key] ?? c.accent);
}

/**
 * The parts on the bench's tray, two rows, each row chained by measured width so
 * a long name never lands on its neighbour. A part on the bench is drawn in its
 * own colour; a part still to come is drawn dim; both are chips. Returns one
 * rect per placed-or-available part so the scene can hit-test a tap.
 */
export function drawTray(ctx, c, o) {
  const { parts, locked, t, age } = o;
  const { y0, y1, x0, cols } = LAY.tray;
  const out = [];
  const rows = [y0, y1];
  for (let rI = 0; rI < rows.length; rI++) {
    let x = x0;
    PARTS.forEach((p, i) => {
      if (Math.floor(i / cols) !== rI) return;
      const on = parts.has(p.id);
      const isLocked = locked.includes(p.id);
      const pop = !isLocked && !on ? popAt(age, 0.1 + (i % cols) * 0.07) : null;
      const q = isLocked
        ? { bg: c.bgSurface, ink: c.labelMuted, size: 14, alpha: 0.55 }
        : on
          ? { bg: partCol(c, p.col), size: 14, scale: 1 + 0.025 * Math.sin(t * 2 + i) }
          : { bg: c.labelMuted, size: 14, ...(pop || {}) };
      // measure first, so the next chip starts past this one whatever its length
      ctx.save();
      ctx.font = font(c, 800, 14);
      const w = ctx.measureText(p.short).width + 24;
      ctx.restore();
      const r = pill(ctx, c, p.short, x + w / 2, rows[rI], q);
      if (!isLocked) out.push({ id: p.id, x0: r.x0, y0: r.y0, w: r.w, h: r.h });
      x += w + 9;
    });
  }
  return out;
}

/** Which part a tap on the tray landed on. */
export function trayHit(rects, p) {
  for (const r of rects) {
    if (p.x >= r.x0 - 4 && p.x <= r.x0 + r.w + 4 && p.y >= r.y0 - 4 && p.y <= r.y0 + r.h + 4) return r.id;
  }
  return null;
}

// -- The outside supply -------------------------------------------------------------------------------

/** Sugar or light outside the bubble, and the arrow that brings it in. */
export function drawSupply(ctx, c, o) {
  const { x, y, fuel, t } = o;
  if (fuel === 'sugar') {
    const bob = Math.sin(t * 1.5) * 3;
    drawGlucose(ctx, c, x, y + bob, false);
    pill(ctx, c, 'sugar', x, y + 32 + bob, { bg: c.broth, size: 14 });
  } else {
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.warning, c.label, 0.4);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.22;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20);
      ctx.lineTo(x + Math.cos(a) * 28, y + Math.sin(a) * 28);
      ctx.strokeStyle = alpha(c.warning, 0.85);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    pill(ctx, c, 'light', x, y + 36, { bg: c.warning, size: 14 });
    drawSunbeam(ctx, c, x - 30, x + 30, x - 86, x + 86, y + 12, y + 130, 0.9);
  }
}

/** A short arrow, from one thing to another. */
export function drawArrowBetween(ctx, c, x1, y1, x2, y2, col) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(a) * 9, y2 - Math.sin(a) * 9);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.5) * 11, y2 - Math.sin(a - 0.5) * 11);
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a + 0.5) * 11, y2 - Math.sin(a + 0.5) * 11);
  ctx.stroke();
  ctx.restore();
}

// -- The loop ring, for the -labelled scene ------------------------------------------------------------

/** One station: a small icon in a disc, lit or dark, with its number beside it. */
export function drawStation(ctx, c, i, o) {
  const { lit, t, label, cut } = o;
  const p = ringPt(i);
  const gone = cut === i;
  const col = gone ? c.bad : lit ? c.good : mix(c.bgSurface, c.labelMuted, 0.34);
  const R = LAY.ring.R;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 3, R, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ctx.translate(p.x, p.y);
  const ink = darken(col, 0.74);
  const k = R / 27;                   // every glyph scales with the disc
  if (i === 0) {                     // a wall: a short bilayer band
    rr(ctx, -20 * k, -11 * k, 40 * k, 5 * k, 2);
    ctx.fillStyle = darken(col, 0.45); ctx.fill();
    rr(ctx, -20 * k, 6 * k, 40 * k, 5 * k, 2);
    ctx.fillStyle = darken(col, 0.45); ctx.fill();
    rr(ctx, -20 * k, -4 * k, 40 * k, 8 * k, 4);
    ctx.fillStyle = ink; ctx.fill();
  } else if (i === 1) {              // energy caught in steps
    for (let j = 0; j < 3; j++) {
      rr(ctx, (-16 + j * 12) * k, (7 - j * 7) * k, 12 * k, 4 * k, 2);
      ctx.fillStyle = ink; ctx.fill();
    }
    drawCoin(ctx, c, -15 * k, -10 * k, 7.5 * k);
  } else if (i === 2) {              // a tape
    drawMiniHelix(ctx, c, 0, -17 * k, 17 * k, 12 * k);
  } else if (i === 3) {              // machines built from the tape
    drawWheel(ctx, c, -10 * k, 5 * k, 10 * k, t * 3, lit);
    drawWheel(ctx, c, 12 * k, -4 * k, 7 * k, -t * 3, lit);
  } else if (i === 4) {              // copying: two tapes
    drawMiniHelix(ctx, c, -11 * k, -15 * k, 15 * k, 7 * k);
    drawMiniHelix(ctx, c, 12 * k, -15 * k, 15 * k, 7 * k);
  } else {                            // a kind that changes
    ellipse(ctx, 0, 4 * k, 12 * k, 9 * k);
    ctx.fillStyle = ink; ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -3 * k); ctx.quadraticCurveTo(1 * k, -16 * k, 11 * k, -19 * k);
    ctx.stroke();
  }
  ctx.restore();
  // the number, tucked on the inside of the ring so it never meets a chip
  const lx = p.x - Math.cos(p.a) * (R + 16);
  const ly = p.y - Math.sin(p.a) * (R + 16);
  pill(ctx, c, label, lx, ly, {
    bg: lit ? c.good : c.bgSurface, size: 13, ink: lit ? c.bgDeep : c.labelMuted,
  });
}

/** The ring's track, dashed and red where it is broken. */
export function drawTrack(ctx, c, cut, lit) {
  const n = ARROWS.length;
  for (let i = 0; i < n; i++) {
    const a0 = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const a1 = -Math.PI / 2 + ((i + 1) / n) * Math.PI * 2;
    const col = i === cut ? c.bad : lit.has(i) ? c.good : alpha(c.stroke, 0.9);
    ctx.beginPath();
    ctx.arc(LAY.ring.cx, LAY.ring.cy, LAY.ring.r, a0, a1);
    ctx.strokeStyle = col;
    ctx.lineWidth = i === cut ? 3.5 : 6;
    ctx.lineCap = 'round';
    if (i === cut) ctx.setLineDash([8, 7]); else ctx.setLineDash([]);
    ctx.stroke();
    ctx.setLineDash([]);
    const ax = LAY.ring.cx + Math.cos(a1) * LAY.ring.r;
    const ay = LAY.ring.cy + Math.sin(a1) * LAY.ring.r;
    const d = a1 + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - Math.cos(d - 0.5) * 13, ay - Math.sin(d - 0.5) * 13);
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - Math.cos(d + 0.5) * 13, ay - Math.sin(d + 0.5) * 13);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

/** The coin going round the ring. */
export function drawCoinOnRing(ctx, c, o) {
  const { u, t } = o;
  const { cx, cy, r } = LAY.ring;
  const a = -Math.PI / 2 + u * Math.PI * 2;
  for (let i = 0; i < 3; i++) {
    const b = (t * 0.7 + i / 3) % 1;
    const ba = a - b * 0.26;
    drawCoin(ctx, c, cx + Math.cos(ba) * r, cy + Math.sin(ba) * r, 6, true);
  }
  drawCoin(ctx, c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 12);
}

/**
 * The coin off the gap, dropping away and out. Drawn after the cell in the
 * middle of the ring, so it falls in front of it and never vanishes behind it.
 */
export function drawFallenCoin(ctx, c, o) {
  const { cut, fallY } = o;
  if (cut < 0) return;
  const p = ringPt(cut);
  const x = p.x + fallY * 30;
  const y = p.y + 26 + fallY * fallY * 170;
  ctx.save();
  ctx.globalAlpha = 0.5 * (1 - fallY);
  ctx.strokeStyle = c.bad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + 16, p.y + 18);
  ctx.lineTo(x, y - 10);
  ctx.stroke();
  ctx.restore();
  drawCoin(ctx, c, x, y, 11, true);
}

/** The bubble in the middle of the ring, with a face. mood: 'work' | 'open' | 'gone'. */
export function drawRingBubble(ctx, c, o) {
  const { t, mood, lit } = o;
  const { cx, cy } = LAY.ring;
  const r = 54;
  drawWallOf(ctx, c, { x: cx, y: cy, r, t, on: true, small: true });
  drawInsideOf(ctx, c, { x: cx, y: cy, r: r - 10, t, h: mood === 'gone' ? 0.1 : 0.9, seed: 11, small: true });
  drawFaceOn(ctx, c, cx, cy - 10, 15, mood === 'gone' ? 'grip' : 'full', t);
  for (let i = 0; i < 3; i++) {
    const a = t * 1.6 + (i / 3) * Math.PI * 2;
    ellipse(ctx, cx + Math.cos(a) * 32, cy + Math.sin(a) * 22, 3.4, 3.4);
    ctx.fillStyle = lit ? alpha(c.good, 0.85) : alpha(c.labelMuted, 0.6);
    ctx.fill();
  }
  // the tape and a ribosome, so the middle reads as the cell at work
  drawMiniHelix(ctx, c, cx - 22, cy - 6, cy + 24, 7);
  drawRibo(ctx, c, cx + 20, cy + 18, 0.5, t, lit);
}
