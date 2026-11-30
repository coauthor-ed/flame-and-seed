/**
 * SignalKit - the shared world of the RaceTheSignal family (V.7, "Reset, and
 * the jumps"): a nerve cable drawn as a tube of wall with a row of sodium
 * gates that flip, a wave that runs along it, the lockout that decides whether
 * the wave can turn back, and the myelin sleeve with bare gaps that makes it
 * jump. No scene class lives here.
 *
 * The model is a KINEMATIC wave model, not a cable PDE: a front (position,
 * direction, amplitude) travels at the cable's own conduction velocity, lights
 * the spots it passes, and is killed by the lockout. That reproduces the three
 * things the lesson is about, and they are the real mechanisms, not
 * animations:
 *   - a spot that has just fired is locked for `lock` ms, so the depolarisation
 *     arriving from behind finds it shut and the front dies: the wave is one
 *     way. Undo the lock and the same front, reflected off the end, walks back
 *     over ground it has already crossed and re-fires every spot: the cable
 *     rings.
 *   - a thicker cable carries its flip further before it fades, so its
 *     neighbours fire sooner: thick is fast.
 *   - under the sleeve the gates are covered, so the flip passes as a fading
 *     nudge; at a bare gap it arrives above threshold and refires at full
 *     strength. The wave jumps from gap to gap.
 *
 * Numbers (the scene's own; the speeds are the real measured ones):
 *   The voltages are the course's own from V.2 - resting -70 mV, threshold
 *   -55 mV, peak +40 mV - and are not written into the model: a front's
 *   amplitude 0..1 stands for the depolarisation, and NUDGE_OK below is where
 *   "above threshold" is decided, at 0.42 of full strength.
 *   lockout 1.5 ms - "a millisecond or two", the slide's own figure
 *   drawn length of nerve      10 mm
 *   bare thin  0.01 mm         5 m/s   (a bare nerve ten microns across, the
 *                                       sqrt(d) law's own figure; a metre of
 *                                       one takes a fifth of a second, s01's
 *                                       own line)
 *   bare thick 1 mm (squid)    25 m/s  (the squid escape nerve)
 *   sleeved thin 0.01 mm      50 m/s  (the same ten microns, wrapped in
 *                                       myelin; the slide's "ten times faster
 *                                       than the same cable bare")
 *   So the slide's three claims all hold in the model: thick beats thin 5x,
 *   a sleeved thin cable is 10x a bare thin one of the same thickness, and it
 *   outruns a bare squid nerve a hundred times thicker.
 *   coins per metre: bare 1, sleeved 6, thick bare 100, thick sleeved 130
 *   (a thick cable has a hundred times the wall to keep charged; myelin is
 *   made and maintained by another cell, so the sleeve costs, but it lets a
 *   thin cable be fast - that trade is the last beat of the observe scene)
 *
 * Colours come from theme tokens only, via c.<key> and mix/darken/lighten on
 * those. Labels are chips; the why stays in the slide markdown.
 */
import {
  W, H, font, mix, alpha, darken, lighten, rr, ellipse, pill,
  drawWall, drawShelf, drawCard, sparkle, stadium, leader,
} from '../shared/StoryKit.js';
import { drawMuscle, drawPadlock } from '../L05-03-04/MembraneBudgetKit.js';

const TAU = Math.PI * 2;

// -- Glyphs as escapes, so this file stays pure ASCII --------------------------

export const ARROW_R = String.fromCharCode(8594);   // right arrow
export const ARROW_L = String.fromCharCode(8592);   // left arrow
export const TIMES = String.fromCharCode(215);     // multiplication sign
export const DOT = String.fromCharCode(183);       // middle dot
export const MU = String.fromCharCode(181);        // micro sign

// -- The cable ----------------------------------------------------------------

/** The slide's "a millisecond or two". */
export const LOCKOUT_MS = 1.5;
/** How long a sodium gate stays flipped open, ms. */
export const GATE_MS = 0.9;
/** The length of nerve on screen, mm. Ten gaps, so the sleeve reads. */
export const CABLE_MM = 10;
export const N_SPOT = 41;
export const SPOT_MM = CABLE_MM / (N_SPOT - 1);
/** Bare gaps: one every 2 mm, the slide's "a bare gap every millimetre or two"
 *  at its roomier end, so five internodes read across the panel. */
export const GAP_EVERY = 8;
/** A nudge under the sleeve must still be above threshold at the next gap: a
 *  gap is 2 mm away, so the nudge keeps exp(-2 / 3.4) = 0.55 of its strength.
 *  The decay is charged once per substep, over the distance that substep
 *  covered, so it really is a fade with distance and not a per-spot haircut. */
export const NUDGE_TAU = 3.4;         // mm
export const NUDGE_OK = 0.42;         // the fraction of full strength a gap needs
export const DT_MAX = 0.002;          // ms: the model's own step
export const SUB_MAX = 160;           // never more than this many steps a frame
/** How long a wave takes to cross the drawn cable when it is being watched for
 *  its mechanism rather than raced: screen seconds. */
export const CROSS_S = 1.8;
/**
 * A race is not run to the far end: it is run for a fixed window of NERVE time
 * on one shared clock, so the real ratio between the lanes is what the learner
 * watches. In RACE_MS of nerve time a 5 m/s thin cable covers about 6 mm of
 * the 10 mm drawn, and the 50 m/s sleeved one is long gone. The window closes
 * and the readouts say how far each got.
 */
export const RACE_MS = 1.2;
export const RACE_S = 3.6;
/** Nerve milliseconds per screen second: what a cable's time-lapse works out to
 *  when its wave is given CROSS_S to cross. Its reciprocal is the factor the
 *  Lens card quotes, "watched 5x slower than life". */
export const timeLapse = (v) => (CABLE_MM / v) / CROSS_S;
/** How many times slower than life a cable at v is being watched: the factor the
 *  Lens card quotes, "watched 9000x slower than life". A wave that really
 *  crosses in 0.2 ms is given CROSS_S seconds to do it. */
export const lapseOf = (v) => (CROSS_S * 1000 * v) / CABLE_MM;
/** One clock for a whole race, so only the speeds differ between the lanes. */
export const raceRate = () => RACE_MS / RACE_S;
/** Two fronts within this distance of each other going opposite ways meet. */
export const MEET_MM = 0.34;
/** No meetings in the first moments after a poke: the two fronts it makes start
 *  on top of each other. */
export const CALM_MS = 0.35;
/** The no-lockout world's run stops here, so the ringing always ends. */
export const RING_FIRES = 220;
export const RING_MS = 26;
/** How long a verdict chip takes to pop and settle, screen seconds. A scene
 *  holds its loop open for this long and then lets it park. */
export const VERDICT_S = 1.7;

/** The four cables the learner can build or race. */
export const CABLES = {
  thin: { id: 'thin', label: 'thin', um: 0.01, v: 5, lam: 0.8, sleeve: false, coins: 1 },
  sleeved: { id: 'sleeved', label: 'sleeved', um: 0.01, v: 50, lam: 0.8, sleeve: true, coins: 6 },
  thick: { id: 'thick', label: 'thick', um: 1, v: 25, lam: 3.2, sleeve: false, coins: 100 },
  thickSleeved: { id: 'thickSleeved', label: 'thick + sleeve', um: 1, v: 30, lam: 3.2, sleeve: true, coins: 130 },
};
export const BUILD_ORDER = ['thin', 'thick', 'sleeved', 'thickSleeved'];

/** "0.01 mm" and the rest, without a subscript glyph. */
export function thickText(spec) {
  return spec.um < 0.1 ? `0.01 mm ${MU}` : `${spec.um} mm`;
}
export function speedText(spec) {
  return `${spec.v} m/s`;
}
export function coinsText(spec) {
  return `${spec.coins} coin${spec.coins === 1 ? '' : 's'}/m`;
}

/** Is this spot a bare gap (no sleeve over it)? */
export function isGap(i) { return i % GAP_EVERY === 0; }
/** The sleeve's stretches, for drawing: [from, to) spot indices. */
export const SLEEVE_RUNS = (() => {
  const runs = [];
  for (let i = 0; i < N_SPOT; i += GAP_EVERY) runs.push([i + 1, Math.min(N_SPOT - 1, i + GAP_EVERY)]);
  return runs;
})();

// -- The model ----------------------------------------------------------------

/**
 * One cable. A front is {x (mm), dir (+1/-1), amp (0..1)}; `slow` says how many
 * screen seconds one millisecond of nerve time takes, so every cable can be
 * watched at a pace that suits it while the readouts stay real.
 */
export class Wave {
  constructor(o = {}) {
    const spec = CABLES[o.spec ?? 'thin'];
    this.spec = spec;
    this.v = o.v ?? spec.v;                 // mm per ms == m/s
    this.lam = o.lam ?? spec.lam;           // mm: how far the flip carries
    this.sleeve = o.sleeve ?? spec.sleeve;
    this.lock = o.lock ?? LOCKOUT_MS;       // ms; 0 is the no-lockout world
    // Nerve milliseconds per screen second. Chosen so a wave crosses the drawn
    // cable in about CROSS_S, which means the 10x between a bare thin cable and
    // a sleeved one is spent watching rather than hidden. `lapse` is the
    // reciprocal, for the Lens card: "watched Nx slower than life".
    this.rate = o.rate ?? timeLapse(this.v);
    // how much slower than life this cable is being watched, for the Lens card
    this.lapse = lapseOf(this.v);
    // Nerve-time budget, ms. A race gives both lanes the same window and closes
    // it; a cable watched on its own runs until the wave is done.
    this.limit = o.limit ?? 0;
    this.reset();
  }

  reset() {
    this.lockT = new Float32Array(N_SPOT);
    this.gate = new Float32Array(N_SPOT);   // 0 shut .. 1 open
    this.lit = new Float32Array(N_SPOT);    // 0 rest .. 1 just fired
    this.spawned = new Uint8Array(N_SPOT);
    this.fronts = [];
    this.fires = 0;
    this.t = 0;
    this.running = false;
    this.calm = 0;
    this.collideAt = -1;
    this.collideAge = 9;
    this.ended = 0;                         // 0 running, 1 the far end, -1 the lockout killed it
    this.stopped = 0;                       // 1 the no-lockout world ran out of time
    this.peak = 0;                          // furthest mm that has ever fired
  }

  /** Poking the middle of the cable sets off one front each way. */
  poke(x = CABLE_MM / 2) {
    const i = Math.round(x / SPOT_MM);
    this.fronts = [{ x, dir: 1, amp: 1, last: i }, { x, dir: -1, amp: 1, last: i }];
    this.running = true;
    this.ended = 0;
    this.stopped = 0;
    this.calm = CALM_MS;
    this._fire(i);
    return true;
  }

  /** A single front, from one end: what a real message does. */
  send(x = 0.3, dir = 1) {
    this.fronts = [{ x, dir, amp: 1, last: dir > 0 ? Math.floor(x / SPOT_MM) : Math.ceil(x / SPOT_MM) }];
    this.running = true;
    this.ended = 0;
    this.stopped = 0;
    this.calm = CALM_MS;
    this._fire(Math.round(x / SPOT_MM));
    return true;
  }

  get busy() { return this.running; }
  /** True while the cable is still ringing, not just finishing a single sweep. */
  get ringing() { return this.running && this.fronts.length > 2; }
  /**
   * True while a gate is still swinging shut or a spot is still locked. The
   * run is over when the front is spent, but the cable is still visibly moving
   * for a moment afterwards, so a scene holds its loop open until this is false.
   */
  get settling() {
    if (this.running) return true;
    for (let i = 0; i < N_SPOT; i++) {
      if (this.lockT[i] > 0.01 || this.gate[i] > 0.02 || this.lit[i] > 0.02) return true;
    }
    return false;
  }

  /** Advance by d screen seconds. */
  step(d) {
    let left = Math.min(d * this.rate, DT_MAX * SUB_MAX);
    while (left > 1e-9) {
      const h = Math.min(DT_MAX, left);
      this._advance(h);
      left -= h;
    }
  }

  _fire(i) {
    if (i < 0 || i >= N_SPOT) return;
    this.fires++;
    this.gate[i] = 1;
    this.lit[i] = 1;
    this.lockT[i] = this.lock;
    // the high-water mark, which unlike `reached` never fades: it is the one
    // figure that can still say how far this cable got after the trail is gone
    this.peak = Math.max(this.peak, Math.min(CABLE_MM, i * SPOT_MM));
  }

  _advance(h) {
    this.t += h;
    // gates shut on their own after about a millisecond; the lit trail fades
    for (let i = 0; i < N_SPOT; i++) {
      if (this.gate[i] > 0) this.gate[i] = Math.max(0, this.gate[i] - h / GATE_MS);
      if (this.lit[i] > 0) this.lit[i] = Math.max(0, this.lit[i] - h / (this.lock > 0 ? 2.6 : 1.1));
      if (this.lockT[i] > 0) this.lockT[i] = Math.max(0, this.lockT[i] - h);
    }
    this.collideAge = Math.min(4, this.collideAge + h);
    if (this.calm > 0) this.calm = Math.max(0, this.calm - h);
    if (!this.running) return;

    const next = [];
    for (const f of this.fronts) {
      const travel = this.v * h;                    // mm
      f.x += f.dir * travel;
      let amp = f.amp;
      // under the sleeve the flip travels as a nudge, and it fades with the
      // distance it has covered: charged once per substep, so a 2 mm internode
      // really does cost exp(-2 / NUDGE_TAU) of the strength it set off with
      if (this.sleeve) amp *= Math.exp(-travel / NUDGE_TAU);
      // every spot strictly between the last one this front reached and its new
      // position. `last` is carried on the front, not recomputed from x, so the
      // spot a front has just fired is never re-read as a fresh one.
      for (let n = 1; n <= 2; n++) {
        const i = f.last + f.dir * n;
        if (i < 0 || i >= N_SPOT) break;
        if (f.dir > 0 ? i * SPOT_MM > f.x : i * SPOT_MM < f.x) break;
        f.last = i;
        if (this.lockT[i] > 0) { amp = 0; this.ended = -1; break; }   // locked out: the front dies
        if (!this.sleeve || isGap(i)) {
          if (amp >= NUDGE_OK) { amp = 1; this._fire(i); }              // a gap refires at full strength
          else { amp = 0; this.ended = -1; break; }                     // the nudge faded short of it
        } else if (this.lock === 0 && !this.spawned[i]) {               // nothing locked: the
          this.spawned[i] = 1;                                          // spot behind refires too
          next.push({ x: i * SPOT_MM, dir: -f.dir, amp: 1, last: i });
        }
      }
      if (amp <= 0) continue;
      if (f.x < 0 || f.x > CABLE_MM) {
        // with a lockout the wave cannot turn back at the end: it is done
        if (this.lock > 0) { this.ended = 1; continue; }
        f.x = Math.max(0, Math.min(CABLE_MM, f.x));
        f.dir = -f.dir;
        f.last = f.dir > 0 ? Math.floor(f.x / SPOT_MM) : Math.ceil(f.x / SPOT_MM);
      }
      f.amp = amp;
      next.push(f);
    }
    // two fronts meeting head on: both die, in a spark
    if (this.calm <= 0) {
      for (let a = 0; a < next.length; a++) {
        for (let b = a + 1; b < next.length; b++) {
          const p = next[a], q = next[b];
          if (p.dir === q.dir) continue;
          if (Math.abs(p.x - q.x) < MEET_MM) { p.dead = 1; q.dead = 1; this.collideAt = (p.x + q.x) / 2; this.collideAge = 0; }
        }
      }
    }
    this.fronts = next.filter((f) => !f.dead).slice(0, 2 * N_SPOT);
    // the no-lockout world has to end somewhere, or it never comes to rest
    if (this.lock === 0 && (this.fires > RING_FIRES || this.t > RING_MS)) {
      this.fronts = [];
      this.stopped = 1;
    }
    // a race window closing: the run ends wherever each lane happens to be
    if (this.limit > 0 && this.t >= this.limit) {
      this.fronts = [];
      this.stopped = 1;
    }
    if (!this.fronts.length) { this.running = false; this.ended = this.ended || 1; }
  }

  /** How far the wave has got, mm, for the speed readouts. */
  get reached() {
    let m = 0;
    for (let i = 0; i < N_SPOT; i++) if (this.lit[i] > 0.02) m = i * SPOT_MM;
    return m;
  }
  /** The front nearest the far end, for drawing the arrow. */
  get lead() {
    let best = null;
    for (const f of this.fronts) if (!best || f.x > best.x) best = f;
    return best;
  }
}

// -- Bench geometry ------------------------------------------------------------

/** Where the cables sit on the bench. */
export const BENCH_Y = 496;
export const LANE_X0 = 104;
export const LANE_X1 = 612;
export const LANE_W = LANE_X1 - LANE_X0;
export const LANE_H = 34;
export const PX_PER_MM = LANE_W / CABLE_MM;

export const mmX = (mm) => LANE_X0 + mm * PX_PER_MM;
export const spotX = (i) => LANE_X0 + i * SPOT_MM * PX_PER_MM;

/** Ajji's bench: the warm wall, the shelf, and a soft lamp pool on the wood. */
export function drawBench(ctx, c, t) {
  drawWall(ctx, c);
  const g = ctx.createRadialGradient(340, BENCH_Y - 40, 20, 340, BENCH_Y - 40, 330);
  g.addColorStop(0, alpha(c.s2, 0.13));
  g.addColorStop(1, alpha(c.s2, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawShelf(ctx, c, 8, 672, BENCH_Y);
  if (t !== undefined) {
    ctx.save();
    ctx.globalAlpha = 0.05 + 0.02 * Math.sin(t * 0.8);
    ctx.fillStyle = c.s2;
    ctx.beginPath();
    ctx.ellipse(340, BENCH_Y + 7, 300, 12, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * The cushion shade under a panel: the same rounded rect, offset down, one
 * darker tone. It is traced with moveTo/arcTo rather than roundRect on
 * purpose. The legibility check treats the smallest rect/roundRect followed by
 * a fill as a piece of text's container, and a cushion drawn that way gets
 * picked instead of the panel itself, which then reads as low contrast against
 * its own shadow. pill() draws its lift the same way for the same reason.
 */
export function cushion(ctx, x, y, w, h, r, col) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}

/**
 * A readout card: a label and a small note on the top line, a big number
 * below. The two lines are held far enough apart that a 14px label and a 26px
 * number never touch, and the note never sits on the number.
 *   flat  true: the caller has already drawn the panel, so no card is added
 *   ink   the colour of the label and the note (defaults to the full label)
 * Cards want h >= 74 for a 26px value; shorter is for small values only.
 */
export function drawReadout(ctx, c, x, y, w, h, o) {
  if (!o.flat) drawCard(ctx, c, x, y, w, h);
  const col = o.col ?? c.accent;
  const big = o.big ?? 26;
  ctx.fillStyle = o.ink ?? c.label;
  ctx.font = font(c, 800, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.label, x + 16, y + 17);
  if (o.sub) {
    ctx.textAlign = 'right';
    ctx.fillText(o.sub, x + w - 16, y + 17);
  }
  ctx.fillStyle = col;
  ctx.font = font(c, 800, big, true);
  ctx.textAlign = o.align ?? 'left';
  ctx.fillText(o.value, o.align === 'right' ? x + w - 16 : x + 16, y + h - 19);
  // a second figure sharing the value's line, for a pair of readings side by side
  if (o.right) {
    ctx.fillStyle = o.rightCol ?? o.ink ?? c.labelMuted;
    ctx.font = font(c, 800, o.rightSize ?? 15);
    ctx.textAlign = 'right';
    ctx.fillText(o.right, x + w - 16, y + h - 19);
  }
}

/**
 * A speed bar: the four cables' speeds share one scale, so the ratio is the
 * shape of the bar, not just a number.
 */
export function drawSpeedBar(ctx, c, x, y, w, h, v, o = {}) {
  const top = 50;
  const u = Math.max(0, Math.min(1, v / top));
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.5);
  ctx.fill();
  if (u > 0.002) {
    const col = o.col ?? c.s1;
    rr(ctx, x, y, Math.max(h, w * u), h, h / 2);
    ctx.fillStyle = col;
    ctx.fill();
    rr(ctx, x + 4, y + 3, Math.max(h - 8, w * u - 8), h * 0.28, h * 0.14);
    ctx.fillStyle = alpha(lighten(col, 0.55), 0.5);
    ctx.fill();
  }
}

// -- The cable, drawn ----------------------------------------------------------

const tubeCol = (c, spec) => (spec.sleeve ? mix(c.bgSurface, c.s1, 0.16) : mix(c.bgSurface, c.s5, 0.2));
const tubeHi = (c, spec) => lighten(tubeCol(c, spec), 0.2);
const sleeveCol = (c) => c.s2;
const gapCol = (c) => c.s1;

/** The axon body: cushion, flat fill, a highlight arc, a darker wall line. */
function drawTube(ctx, c, y, spec) {
  const base = tubeCol(c, spec);
  rr(ctx, LANE_X0, y + 4, LANE_W, LANE_H, LANE_H / 2);
  ctx.fillStyle = darken(base, 0.4);
  ctx.fill();
  rr(ctx, LANE_X0, y, LANE_W, LANE_H, LANE_H / 2);
  ctx.fillStyle = base;
  ctx.fill();
  rr(ctx, LANE_X0 + 8, y + 4, LANE_W - 16, LANE_H * 0.3, LANE_H * 0.15);
  ctx.fillStyle = tubeHi(c, spec);
  ctx.fill();
  ctx.save();
  stadium(ctx, LANE_X0, y, LANE_W, LANE_H);
  ctx.clip();
  ctx.strokeStyle = alpha(darken(base, 0.55), 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(LANE_X0, y + 1.5);
  ctx.lineTo(LANE_X1, y + 1.5);
  ctx.moveTo(LANE_X0, y + LANE_H - 1.5);
  ctx.lineTo(LANE_X1, y + LANE_H - 1.5);
  ctx.stroke();
  ctx.restore();
}

/** The lit trail behind the front: how far this cable's flip carries. */
function drawTrail(ctx, c, y, spec, wave) {
  if (spec.sleeve) return;                  // the sleeve draws its own stretch
  const band = Math.max(14, Math.min(LANE_W, spec.lam * PX_PER_MM));
  for (let i = 0; i < N_SPOT; i++) {
    const l = wave.lit[i];
    if (l < 0.03) continue;
    const x = spotX(i);
    const w = SPOT_MM * PX_PER_MM;
    const a = 0.18 + 0.6 * l;
    rr(ctx, x - w / 2, y + 6, w + 0.5, LANE_H - 12, 6);
    ctx.fillStyle = alpha(mix(c.s1, c.warning, 0.35), a);
    ctx.fill();
  }
  if (band > 20) {
    ctx.save();
    rr(ctx, LANE_X0, y + 4, LANE_W, LANE_H - 8, 8);
    ctx.clip();
    for (const f of wave.fronts) {
      const g = ctx.createLinearGradient(mmX(f.x - spec.lam), 0, mmX(f.x), 0);
      g.addColorStop(0, alpha(c.s1, 0));
      g.addColorStop(1, alpha(c.s1, 0.3));
      ctx.fillStyle = g;
      ctx.fillRect(mmX(f.x - spec.lam), y + 4, spec.lam * PX_PER_MM, LANE_H - 8);
    }
    ctx.restore();
  }
}

/**
 * A sodium gate: a channel protein sitting in the wall, its two lips swung
 * apart when the spot is above threshold and shut flat when it is not. A locked
 * spot gets a red cross over it, so the lockout is a thing you can see.
 */
function drawGate(ctx, c, x, y, open, locked) {
  const h = LANE_H - 6;          // the protein's height across the wall
  const lip = 3.6;
  ctx.save();
  ctx.translate(x, y + LANE_H / 2);
  if (locked) {
    rr(ctx, -4.4, -h / 2, 8.8, h, 3);
    ctx.fillStyle = mix(c.bgDeep, c.bad, 0.3);
    ctx.fill();
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2.6, -3.6);
    ctx.lineTo(2.6, 3.6);
    ctx.moveTo(2.6, -3.6);
    ctx.lineTo(-2.6, 3.6);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // the body: two cushions either side of the pore
  const body = mix(c.s2, c.bgDeep, 0.22);
  for (const s of [-1, 1]) {
    rr(ctx, s > 0 ? 1.2 : -5.2, -h / 2, 4, h, 2);
    ctx.fillStyle = darken(body, 0.3);
    ctx.fill();
    rr(ctx, s > 0 ? 1.2 : -5.2, -h / 2, 4, h - 1.5, 2);
    ctx.fillStyle = body;
    ctx.fill();
  }
  // the lips swing apart as the gate opens
  const a = open * 0.95;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s > 0 ? 1.6 : -1.6, 0);
    ctx.rotate(s * a);
    rr(ctx, -lip / 2, -h / 2 + 1, lip, h - 2, 1.5);
    ctx.fillStyle = open > 0.08 ? mix(c.s2, c.label, open * 0.55) : lighten(body, 0.2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Sodium pouring through an open gate: three plus-dots on their way in. */
function drawFlood(ctx, c, x, y, u) {
  for (let k = 0; k < 3; k++) {
    const p = ((u * 1.6 + k * 0.33) % 1);
    const yy = y + (k - 1) * 4.4;
    const a = 0.85 * (1 - p) * (1 - p);
    if (a < 0.05) continue;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.beginPath();
    ctx.arc(x, yy + (p - 0.5) * 4, 2.6, 0, TAU);
    ctx.fillStyle = c.s1;
    ctx.fill();
    ctx.strokeStyle = darken(c.s1, 0.55);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 1.5, yy + (p - 0.5) * 4);
    ctx.lineTo(x + 1.5, yy + (p - 0.5) * 4);
    ctx.moveTo(x, yy + (p - 0.5) * 4 - 1.5);
    ctx.lineTo(x, yy + (p - 0.5) * 4 + 1.5);
    ctx.stroke();
    ctx.restore();
  }
}

/** The myelin sleeve: a wrapping cell's own wall, layer on layer, with a face. */
function drawSleeve(ctx, c, y, spec, wave, t) {
  if (!spec.sleeve) return;
  const top = y - 12, h = LANE_H + 24;
  for (const [a, b] of SLEEVE_RUNS) {
    const x0 = spotX(a) - 5, x1 = spotX(b) + 5;
    const w = x1 - x0;
    const col = sleeveCol(c);
    rr(ctx, x0, top + 5, w, h, 11);
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
    rr(ctx, x0, top, w, h, 11);
    ctx.fillStyle = col;
    ctx.fill();
    // layer on layer, from the wrapping cell's own wall
    ctx.save();
    rr(ctx, x0, top, w, h, 11);
    ctx.clip();
    for (let k = 1; k <= 3; k++) {
      ctx.strokeStyle = alpha(darken(col, 0.3), 0.55 - k * 0.08);
      ctx.lineWidth = 2.5;
      const inset = 3.5 * k;
      rr(ctx, x0 + inset, top + inset, w - inset * 2, h - inset * 2, 9);
      ctx.stroke();
    }
    ctx.restore();
    rr(ctx, x0 + 7, top + 3, w - 14, 6, 3);
    ctx.fillStyle = alpha(lighten(col, 0.5), 0.75);
    ctx.fill();
  }
  // the wrapping cell itself, on the first stretch, with a face
  const cx = (spotX(1) + spotX(GAP_EVERY - 1)) / 2;
  drawWrapCell(ctx, c, cx, top - 15, 1, t);
}

/** The glia that winds the sleeve: a plump cell hugging the cable, awake. */
function drawWrapCell(ctx, c, x, y, k, t) {
  const col = mix(c.s2, c.label, 0.25);
  const r = 13 * k;
  ctx.save();
  ctx.translate(x, y);
  ellipse(ctx, 0, r * 0.2, r * 1.05, r * 0.82, 0);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, 0, 0, r * 1.05, r * 0.82, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -r * 0.38, -r * 0.34, r * 0.34, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  // arms, reaching round to hold the sleeve
  ctx.strokeStyle = darken(col, 0.18);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * r * 0.85, r * 0.2);
    ctx.quadraticCurveTo(s * r * 1.25, r * 1.15, s * r * 0.5, r * 1.5);
    ctx.stroke();
  }
  const ink = darken(col, 0.7);
  for (const s of [-1, 1]) {
    ellipse(ctx, s * r * 0.34, -r * 0.05, r * 0.15, r * 0.19);
    ctx.fillStyle = lighten(col, 0.8);
    ctx.fill();
    ellipse(ctx, s * r * 0.34 + r * 0.05, -r * 0.02, r * 0.08, r * 0.1);
    ctx.fillStyle = ink;
    ctx.fill();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, r * 0.24, r * 0.24, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** The front itself: a bright cap with a spark, and a nudge glow under the sleeve. */
function drawFronts(ctx, c, y, spec, wave, t) {
  for (const f of wave.fronts) {
    const x = mmX(f.x);
    const col = spec.sleeve ? mix(c.s2, c.label, 0.35) : c.warning;
    const r = 9 + 2.5 * Math.sin(t * 14 + f.x);
    ctx.save();
    ctx.globalAlpha = 0.28 + 0.5 * f.amp;
    ctx.beginPath();
    ctx.arc(x, y + LANE_H / 2, r, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
    if (f.amp > 0.55) sparkle(ctx, x, y + LANE_H / 2, 8, mix(col, c.label, 0.5));
  }
  if (wave.collideAge < 0.4) {
    const u = 1 - wave.collideAge / 0.4;
    ctx.save();
    ctx.globalAlpha = u;
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mmX(wave.collideAt), y + LANE_H / 2, 6 + 22 * (1 - u), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * The whole lane: bench, tube, sleeve, gates, trail, front, and the two chips
 * that name it (above) and its speed (below). o: { wave, showName, showSpeed,
 * tag, tagBg, dim }
 */
export function drawLane(ctx, c, y, spec, wave, t, o = {}) {
  drawTube(ctx, c, y, spec);
  drawTrail(ctx, c, y, spec, wave);
  drawSleeve(ctx, c, y, spec, wave, t);
  // the bare gaps, with their gates
  // bare walls carry a gate every other spot; a sleeved cable shows its gates
  // only at the bare gaps, which is the whole point of the sleeve
  const stride = spec.sleeve ? 1 : 2;
  for (let i = 0; i < N_SPOT; i += 1) {
    const gap = !spec.sleeve || isGap(i);
    if (gap && (spec.sleeve || i % stride === 0)) {
      const x = spotX(i);
      const open = wave.gate[i];
      drawGate(ctx, c, x, y, open, wave.lockT[i] > 0);
      if (open > 0.15) drawFlood(ctx, c, x, y + LANE_H / 2, (t * 2.4 + i * 0.17) % 1);
    }
  }
  drawFronts(ctx, c, y, spec, wave, t);
  // the ends: a cap each, so the cable is not a bare bar
  for (const [x, s] of [[LANE_X0, -1], [LANE_X1, 1]]) {
    ctx.beginPath();
    ctx.arc(x, y + LANE_H / 2, LANE_H * 0.44, 0, TAU);
    ctx.fillStyle = darken(tubeCol(c, spec), 0.25);
    ctx.fill();
  }
  if (o.showName !== false) {
    pill(ctx, c, `${spec.label} ${DOT} ${thickText(spec)}`, LANE_X0, y - 26, { bg: c.labelMuted, size: 14, align: 'left' });
  }
  if (o.showSpeed !== false) {
    const col = o.tagBg ?? c.s1;
    pill(ctx, c, speedText(spec), LANE_X1, y - 26, { bg: col, size: 15, align: 'right' });
  }
  if (o.tag) pill(ctx, c, o.tag, LANE_X1, y + LANE_H + 20, { bg: o.tagBg ?? c.accent, size: 14, align: 'right', alpha: o.tagAlpha ?? 1 });
}


// -- The muscle at the end of the cable (the same one V.3's block scene used) --

/**
 * box: { x0, x1, y0, y1 }  where the fibre sits.
 * o:   { contract 0..1, arrived, wave (-1 or 0..1), mood, seized }
 * 'seized' is the what-if world's ending: the fibre will not let go.
 * The fibre is V.3's own muscle, drawn once more here, so a muscle looks the
 * same wherever it appears; it is lifted a little against this bench, which is
 * darker than the tissue it was first drawn on.
 */
export function drawMuscleFibre(ctx, c, box, o, t) {
  const G = { musX0: box.x0, musX1: box.x1, musY0: box.y0, musY1: box.y1 };
  const fake = {
    contract: o.contract, arrived: o.arrived, wave: o.wave, muscleMood: o.mood,
    // drawMuscle centres the fibre on this x, so it is the middle, not the end
    x: (box.x0 + box.x1) / 2,
  };
  // a local palette with a brighter muscle, so it reads on the dark bench
  const tone = {
    ...c,
    s4: lighten(c.s4, 0.22),
    bgSurface: mix(c.bgDeep, c.s4, 0.3),
  };
  drawMuscle(ctx, tone, G, fake, t);
  if (o.seized) {
    const cx = (box.x0 + box.x1) / 2;
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 11);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cx, (box.y0 + box.y1) / 2, Math.min(box.x1 - box.x0, box.y1 - box.y0) * 0.62, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

// -- Small shared pieces --------------------------------------------------------

/**
 * A record row: a mark, a name, and a value, chained by measured width.
 *   'cross' a locked-out mark, the same one a shut gate wears
 *   'less'  a short bar: this one is the smaller of a pair, not a wrong one
 *   default a tick
 * A pair of rows should not carry a tick against a cross unless one of them
 * really has failed: the marks are states, not verdicts.
 */
export function drawRecordRow(ctx, c, x, y, w, o) {
  drawCard(ctx, c, x, y, w, 30, 0.96);
  const col = o.col ?? c.s1;
  ctx.beginPath();
  ctx.arc(x + 17, y + 15, 8, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (o.mark === 'cross') {
    ctx.moveTo(x + 14, y + 12); ctx.lineTo(x + 20, y + 18);
    ctx.moveTo(x + 20, y + 12); ctx.lineTo(x + 14, y + 18);
  } else if (o.mark === 'less') {
    ctx.moveTo(x + 13, y + 15); ctx.lineTo(x + 21, y + 15);
  } else {
    ctx.moveTo(x + 13, y + 15); ctx.lineTo(x + 16, y + 19); ctx.lineTo(x + 21, y + 11);
  }
  ctx.stroke();
  ctx.fillStyle = c.label;
  ctx.font = font(c, 800, 15);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.text, x + 32, y + 16);
  if (o.value) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'right';
    ctx.fillText(o.value, x + w - 14, y + 16);
  }
}

/** The pulse for a chip that asks the learner to do the next thing. */
export const hintPulse = (t) => 1 + 0.05 * Math.sin(t * 5);

/** The padlock V.3's block scene used, re-exported so a locked spot looks the
 *  same wherever it is named. */
export { drawPadlock };
