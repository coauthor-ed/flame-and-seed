/**
 * AntTrailKit - L07-04-01 ("Ant trail"), the shared model and drawings for the
 * three AntTrailScene presets. Not a scene: no scene class here.
 *
 * The lesson's whole claim is that the shortest route draws itself, and that no
 * ant ever compares two routes. The model is therefore the Deneubourg two-route
 * ant model, run on a floor seen from above, and it obeys three rules and
 * nothing else:
 *
 *   1. an ant carrying food drops a molecule on every cell it walks over;
 *   2. an ant without food reads the three cells just ahead of it, turns toward
 *      the strongest smell if that smell is strong enough to smell at all, and
 *      otherwise wanders;
 *   3. every drop evaporates, everywhere on the floor, at the same rate.
 *
 * An ant going home walks back along its own path, the way a real foraging ant
 * does, so the first trails are whatever route the finder happened to take.
 * Nothing in the model knows a path length. A short route wins only because
 * ants get round it sooner, so it collects more drops per minute, so the ants
 * on it come home sooner still. Turn evaporation up and the trail is erased
 * before it can be reinforced; turn it down and a trail to food that has gone
 * keeps the colony walking to nothing. Every number here is the scene's own and
 * is logged with the batch.
 */
import {
  mix, alpha, darken, lighten, rr, stadium, ellipse, pill, sparkle,
  mulberry32, drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';

const TAU = Math.PI * 2;

// -- The floor ---------------------------------------------------------------------

/** The board the colony walks on. The design space is 680 x 520 (StoryKit). */
export const FLOOR = { x: 20, y: 84, w: 400, h: 368 };
export const CELL = 8;                        // the trail grid
export const GW = FLOOR.w / CELL;             // 50
export const GH = FLOOR.h / CELL;             // 46

/** The nest, bottom left, and the raised tile step that splits the floor. */
export const NEST = { x: 92, y: 400 };
export const KERB = { y: 232, h: 32 };
/** The two ways over the step: one short, one long. Both are wide enough for a
 *  column of ants, so the two routes are a fair fight and not a coin on a gate. */
export const GAPS = [
  { key: 'short', x0: 148, x1: 218, cx: 183 },
  { key: 'long', x0: 310, x1: 380, cx: 345 },
];

/** Where the food can be put. Move the food cycles through these. */
export const FOOD_SPOTS = [
  { x: 216, y: 158 },
  { x: 300, y: 152 },
  { x: 140, y: 130 },
  { x: 250, y: 120 },
];
/** A second source, for the "two sources" option. It sits by the long way, so
 *  the long way is the shorter walk to that one. */
export const FOOD2 = { x: 356, y: 150 };
export const FOOD_WORD = { near: 'one source, near', far: 'one source, far', two: 'two sources' };

// -- Numbers (all the scene's own) -------------------------------------------------

export const ANTS = 48;                       // ants in the colony
export const EVAP = { off: 0, slow: 0.020, medium: 0.11, fast: 3.4 };
export const EVAP_WORD = { off: 'zero', slow: 'slow', medium: 'medium', fast: 'fast' };

export const SPEED_SEARCH = 150;              // px per second, looking for food
export const SPEED_CARRY = 110;              // a loaded ant is a little slower
export const SENSE = 15;                      // how far ahead an ant can smell
export const SENSE_A = 0.55;                  // the two side samples, in radians
export const K_NOISE = 0.15;                  // the smell floor: noise, not trail
export const DETECT = 0.25;                   // below this an ant smells no trail
export const TURN = 4.2;                      // radians per second of turning
export const WANDER = 0.4;                    // radians per second of aimless turn
export const LAY = 0.030;                     // drop laid per pixel walked, loaded
export const P_MAX = 1;                       // a cell cannot hold more than this
export const TRAIL_N = 300;                   // 30 s of breadcrumbs at 0.1 s
export const TRAIL_BACK = 120;                // ... but it only walks back the last 12 s
export const SAMPLE_DT = 0.1;
export const SMELL_FOOD = 150;              // an ant smells the food at this range
export const FOOD_PULL = 0.55;                // how hard that smell pulls, 0..1
export const RUN_S = 20;                      // one run of the colony, on screen
export const TIME_X = 12;                     // 1 s here = 12 s of ant time
export const SHOW = 0.30;                    // the faintest drop the floor shows
export const GAIN = 2.2;                      // how hard a strong drop is drawn
export const STRENGTH_X = 2.0;               // a solid trail reads as full on the bar
export const FADE_T = 24;                      // seconds of ant time a fader shows

// -- Colours -----------------------------------------------------------------------

export const floorCol = (c) => mix(c.bgSurface, c.wood, 0.24);
export const trailCol = (c) => c.s5;          // the molecule, as a fading colour
export const antCol = (c) => darken(c.s6, 0.42);
export const foodCol = (c) => c.broth;
export const kerbCol = (c) => mix(c.bgSurface, c.stroke, 0.6);
export const nestCol = (c) => mix(c.bgSurface, c.stroke, 0.66);

// -- Small maths -------------------------------------------------------------------

function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function polyLen(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return L;
}

function along(pts, u) {
  const total = polyLen(pts);
  let want = u * total, i = 1;
  while (i < pts.length - 1) {
    const seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (want <= seg || i === pts.length - 2) {
      const k = seg > 0 ? want / seg : 0;
      return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k };
    }
    want -= seg;
    i++;
  }
  return pts[pts.length - 1];
}

/** The two ways from the nest to a source: down through the short gap, or all
 *  the way right and up through the long one. Returns polylines. */
export function routesTo(src) {
  const short = [NEST, { x: GAPS[0].cx, y: 310 }, { x: GAPS[0].cx, y: 196 }, src];
  const long = [
    NEST, { x: 272, y: 428 }, { x: GAPS[1].cx, y: 428 },
    { x: GAPS[1].cx, y: 194 }, { x: src.x, y: src.y },
  ];
  return { short, long, shortLen: polyLen(short), longLen: polyLen(long) };
}

// -- The colony --------------------------------------------------------------------

/**
 * The whole model. Owns the pheromone field, the ants and the floor they walk
 * on, and knows nothing about routes: it only ever applies the three rules.
 *
 *   reset()          fresh colony, empty floor
 *   step(d)          one frame; returns nothing, reads are on the getters
 *   setFood(spot, two)   put the food down somewhere new
 *   routeStrength()  mean trail along one of the two ways
 */
export class Colony {
  constructor(o = {}) {
    this.seed = o.seed ?? 7;
    this.evapKey = o.evapKey ?? 'medium';
    this.obstacles = o.obstacles ?? 'step';
    this.field = new Float32Array(GW * GH);
    this.ants = [];
    for (let i = 0; i < ANTS; i++) this.ants.push({});
    this.spot = o.spot ?? 0;
    this.two = o.two ?? false;
    this.paused = o.paused ?? false;
    this.reset();
  }

  reset() {
    this.rnd = mulberry32(this.seed);
    this.field.fill(0);
    this.t = 0;
    this.delivered = 0;
    this.onShort = 0;
    this.onLong = 0;
    this.atFood = 0;
    this.trailShort = 0;
    this.trailLong = 0;
    for (let i = 0; i < ANTS; i++) this._spawn(this.ants[i], true);
    this.setFood(this.spot, this.two);
  }

  get evap() { return EVAP[this.evapKey] ?? 0; }
  get sources() { return this._sources; }
  get primary() { return this._sources[0]; }

  setFood(spot, two) {
    this.spot = ((spot % FOOD_SPOTS.length) + FOOD_SPOTS.length) % FOOD_SPOTS.length;
    this.two = !!two;
    this._sources = [FOOD_SPOTS[this.spot]];
    if (this.two) this._sources.push(FOOD2);
    this.routes = routesTo(this._sources[0]);
  }

  /** A fresh ant at the nest mouth. */
  _spawn(an, atNest) {
    const r = this.rnd;
    const a = r() * TAU, d = atNest ? 10 + r() * 26 : 0;
    an.x = NEST.x + Math.cos(a) * d;
    an.y = NEST.y + Math.sin(a) * d;
    an.a = r() * TAU;
    an.carry = false;
    an.gap = null;                 // which way it last crossed the step
    an.ph = r() * TAU;
    an.wob = 0.9 + r() * 0.2;
    an.tn = 0;                    // breadcrumbs taken
    an.wp = 0;                    // where the next crumb goes
    an.hp = -1;                   // where it is walking back to
    an.sc = 0;                    // breadcrumb timer
    an.path = an.path || new Float32Array(TRAIL_N * 2);
    return an;
  }

  // -- the field -------------------------------------------------------------------

  _at(x, y) {
    if (x < 0 || y < 0 || x >= GW || y >= GH) return 0;
    return this.field[y * GW + x];
  }

  /** What an ant standing here can smell, smoothed between cells. */
  sample(x, y) {
    const gx = (x - FLOOR.x) / CELL - 0.5, gy = (y - FLOOR.y) / CELL - 0.5;
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const fx = gx - x0, fy = gy - y0;
    const a = this._at(x0, y0), b = this._at(x0 + 1, y0);
    const d = this._at(x0, y0 + 1), e = this._at(x0 + 1, y0 + 1);
    return (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
  }

  _drop(x, y, amt) {
    const ix = Math.floor((x - FLOOR.x) / CELL), iy = Math.floor((y - FLOOR.y) / CELL);
    if (ix < 0 || iy < 0 || ix >= GW || iy >= GH) return;
    const k = iy * GW + ix;
    const v = this.field[k] + amt;
    this.field[k] = v > P_MAX ? P_MAX : v;
  }

  /**
   * The trail on the floor. Only a drop strong enough to guide an ant is drawn,
   * and it is drawn bright: the point of the picture is a line, not a stain.
   */
  drawField(ctx, c) {
    const f = this.field;
    const base = floorCol(c);
    const tint = trailCol(c);
    for (let iy = 0; iy < GH; iy++) {
      const y = FLOOR.y + iy * CELL;
      for (let ix = 0; ix < GW; ix++) {
        const p = f[iy * GW + ix];
        if (p < SHOW) continue;
        const k = Math.min(0.95, (p - SHOW) * GAIN);
        // soft round beads, not little squares: they overlap into a ribbon, and
        // a chip drawn on top of them is never mistaken for one of them
        ellipse(ctx, FLOOR.x + ix * CELL + CELL / 2, y + CELL / 2, CELL * 0.72, CELL * 0.72);
        ctx.fillStyle = mix(base, tint, k);
        ctx.fill();
      }
    }
  }

  // -- the floor rules --------------------------------------------------------------

  _inGap(x) {
    for (const g of GAPS) if (x > g.x0 + 2 && x < g.x1 - 2) return g;
    return null;
  }

  /** The way over the step an ant is standing in front of. */
  _nearestGap(x) {
    return Math.abs(x - GAPS[0].cx) <= Math.abs(x - GAPS[1].cx) ? GAPS[0] : GAPS[1];
  }

  blocked(x, y) {
    if (x < FLOOR.x + 6 || x > FLOOR.x + FLOOR.w - 6) return true;
    if (y < FLOOR.y + 6 || y > FLOOR.y + FLOOR.h - 6) return true;
    if (this.obstacles !== 'step') return false;
    if (y < KERB.y || y > KERB.y + KERB.h) return false;
    return !this._inGap(x);
  }

  /**
   * How much trail there is along one of the two ways: at each point along the
   * way, the strongest cell within one step of it, averaged over the way. A
   * trail is a narrow line on the floor, so asking each point is fairer than
   * averaging a whole band and finding most of it bare.
   */
  routeStrength(key) {
    const pts = this.routes[key];
    if (!pts) return 0;
    let sum = 0, n = 0;
    for (let i = 0; i < 25; i++) {
      const pt = along(pts, 0.04 + (i / 24) * 0.92);
      let best = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const v = this._at(
            Math.floor((pt.x + dx * CELL - FLOOR.x) / CELL),
            Math.floor((pt.y + dy * CELL - FLOOR.y) / CELL));
          if (v > best) best = v;
        }
      }
      sum += best;
      n++;
    }
    return n ? Math.min(1, (sum / n) * STRENGTH_X) : 0;
  }

  /** A carrier to put a magnifier on, or null. */
  pickCarrier() {
    let best = null, bd = 1e9;
    for (const an of this.ants) {
      if (!an.carry) continue;
      const d = Math.abs(an.y - (KERB.y + 74));
      if (d < bd) { bd = d; best = an; }
    }
    return best;
  }

  // -- the step ---------------------------------------------------------------------

  step(d) {
    this.t += d;
    if (this.paused) { for (const an of this.ants) this._mill(an, d, this.rnd); return; }
    const f = this.field;
    if (this.evap > 0) {
      const k = this.evap * d;
      for (let i = 0; i < f.length; i++) {
        const v = f[i] - k;
        f[i] = v > 0 ? v : 0;
      }
    }
    const r = this.rnd;
    let onShort = 0, onLong = 0, atFood = 0;
    for (const an of this.ants) {
      this._stepAnt(an, d, r);
      if (an.carry) {
        if (an.gap === 'long') onLong++; else if (an.gap === 'short') onShort++;
      }
      for (const s of this._sources) {
        if (Math.hypot(an.x - s.x, an.y - s.y) < 17) { atFood++; break; }
      }
    }
    this.onShort = onShort;
    this.onLong = onLong;
    this.atFood = atFood;
    this.trailShort = this.routeStrength('short');
    this.trailLong = this.routeStrength('long');
  }

  /** Waiting at the nest: the colony is alive, but nothing is laid or found. */
  _mill(an, d, r) {
    an.a += (r() - 0.5) * 2.6 * d;
    const sp = 26;
    const nx = an.x + Math.cos(an.a) * sp * d;
    const ny = an.y + Math.sin(an.a) * sp * d;
    if (Math.hypot(nx - NEST.x, ny - NEST.y) < 44) { an.x = nx; an.y = ny; }
    else an.a = Math.atan2(NEST.y - an.y, NEST.x - an.x) + (r() - 0.5) * 1.6;
  }

  _stepAnt(an, d, r) {
    const prevY = an.y;

    // which way does it want to go?
    let want = an.a;
    if (an.carry) {
      if (an.hp >= 0) {
        const k = ((an.hp % TRAIL_N) + TRAIL_N) % TRAIL_N;
        want = Math.atan2(an.path[k * 2 + 1] - an.y, an.path[k * 2] - an.x);
      } else if (an.y < KERB.y + KERB.h + 26 && this.obstacles === 'step' && !this._inGap(an.x)) {
        const g = this._nearestGap(an.x);
        want = Math.atan2(KERB.y + KERB.h * 0.5 - an.y, g.cx - an.x);
      } else {
        want = Math.atan2(NEST.y - an.y, NEST.x - an.x);
      }
    } else {
      want = this._smell(an, r);
    }

    // turn toward it, then turn a little for nothing at all
    const turn = TURN * d * (an.carry ? 0.75 : 1);
    an.a += Math.max(-turn, Math.min(turn, angDiff(an.a, want)));
    an.a += (r() - 0.5) * WANDER * d * (an.carry ? 0.35 : 1);

    // walk
    const sp = (an.carry ? SPEED_CARRY : SPEED_SEARCH) * an.wob;
    const nx = an.x + Math.cos(an.a) * sp * d;
    const ny = an.y + Math.sin(an.a) * sp * d;
    if (!this.blocked(nx, ny)) { an.x = nx; an.y = ny; }
    else if (!this.blocked(nx, an.y)) { an.x = nx; an.a += (r() - 0.5) * 1.1; }
    else if (!this.blocked(an.x, ny)) { an.y = ny; an.a += (r() - 0.5) * 1.1; }
    else an.a = Math.PI - an.a;                   // wedged in a corner: turn about

    // the step says which way it came
    if (this.obstacles === 'step' && prevY < KERB.y && an.y >= KERB.y) {
      const g = this._inGap(an.x);
      if (g) an.gap = g.key;
    }

    if (an.carry) this._drop(an.x, an.y, LAY * sp * d);

    // breadcrumbs, so a loaded ant can walk its own path home
    an.sc += d;
    if (an.sc >= SAMPLE_DT) {
      an.sc -= SAMPLE_DT;
      if (!an.carry) {
        an.path[an.wp * 2] = an.x;
        an.path[an.wp * 2 + 1] = an.y;
        an.wp = (an.wp + 1) % TRAIL_N;
        if (an.tn < TRAIL_N) an.tn++;
      } else if (an.hp > 0) an.hp--;
      else if (an.hp === 0) an.hp = -1;
    }

    // the nest, and the food
    if (an.carry && Math.hypot(an.x - NEST.x, an.y - NEST.y) < 15) {
      this.delivered++;
      this._spawn(an, true);
      return;
    }
    if (!an.carry) {
      for (const s of this._sources) {
        if (Math.hypot(an.x - s.x, an.y - s.y) < 16) {
          an.carry = true;
          an.hp = Math.min(an.tn - 1, TRAIL_BACK);
          an.tn = 0;
          an.wp = 0;
          an.gap = null;
          break;
        }
      }
    }
  }

  /**
   * The looking ant's rule: the smell of the food itself if it is close, else
   * the three trail cells ahead of it - strongest wins - else wander.
   */
  _smell(an, r) {
    for (const s of this._sources) {
      const dx = s.x - an.x, dy = s.y - an.y;
      const dd = Math.hypot(dx, dy);
      if (dd < SMELL_FOOD && dd > 1) {
        const toFood = Math.atan2(dy, dx);
        return an.a + angDiff(an.a, toFood) * FOOD_PULL;
      }
    }
    const ang = [an.a - SENSE_A, an.a, an.a + SENSE_A];
    const p = [0, 0, 0];
    for (let i = 0; i < 3; i++) p[i] = this.sample(an.x + Math.cos(ang[i]) * SENSE, an.y + Math.sin(ang[i]) * SENSE);
    const best = Math.max(p[0], p[1], p[2]);
    if (best < DETECT) return an.a + (r() - 0.5) * 2.4;         // too faint to smell: wander
    let tot = 0;
    const w = [0, 0, 0];
    for (let i = 0; i < 3; i++) { w[i] = (p[i] + K_NOISE) ** 2; tot += w[i]; }
    let u = r() * tot;
    for (let i = 0; i < 3; i++) {
      u -= w[i];
      if (u <= 0) return ang[i];
    }
    return ang[1];
  }
}

// -- Drawing: the room, the floor, the step -----------------------------------------

/** The warm kitchen wall this course draws behind every bench. */
export function drawRoom(ctx, c) {
  drawWall(ctx, c);
  drawShelf(ctx, c, 10, 670, 466);
}

/** The board the colony walks on: a cushion, the boards, the grain, one lit edge. */
export function drawFloor(ctx, c) {
  const f = FLOOR;
  rr(ctx, f.x - 5, f.y + 7, f.w + 10, f.h + 9, 15);
  ctx.fillStyle = darken(c.bgSurface, 0.5);
  ctx.fill();
  rr(ctx, f.x, f.y, f.w, f.h, 11);
  ctx.fillStyle = floorCol(c);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.rect(f.x, f.y, f.w, f.h);
  ctx.clip();
  ctx.strokeStyle = alpha(darken(floorCol(c), 0.3), 0.6);
  ctx.lineWidth = 2;
  for (let y = f.y + 46; y < f.y + f.h; y += 46) {
    ctx.beginPath();
    ctx.moveTo(f.x + 6, y);
    ctx.lineTo(f.x + f.w - 6, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(f.x + 12, f.y + 2.5);
  ctx.lineTo(f.x + f.w - 12, f.y + 2.5);
  ctx.strokeStyle = alpha(lighten(floorCol(c), 0.45), 0.8);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The raised tile step, drawn as three stretches with a gap at each way over. */
export function drawStep(ctx, c, obstacles) {
  if (obstacles !== 'step') return;
  const f = FLOOR, y = KERB.y, h = KERB.h;
  const cuts = [];
  let x = f.x;
  for (const g of GAPS) { cuts.push([x, g.x0]); x = g.x1; }
  cuts.push([x, f.x + f.w]);
  for (const [x0, x1] of cuts) {
    const w = x1 - x0;
    if (w < 3) continue;
    rr(ctx, x0, y + 4, w, h, 7);
    ctx.fillStyle = darken(kerbCol(c), 0.5);
    ctx.fill();
    rr(ctx, x0, y, w, h, 7);
    ctx.fillStyle = kerbCol(c);
    ctx.fill();
    ctx.strokeStyle = alpha(darken(kerbCol(c), 0.45), 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x0 + 6, y + 2.5);
    ctx.lineTo(x1 - 6, y + 2.5);
    ctx.strokeStyle = alpha(lighten(kerbCol(c), 0.5), 0.85);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.strokeStyle = alpha(darken(kerbCol(c), 0.3), 0.7);
    ctx.lineWidth = 2;
    for (let sx = x0 + 26; sx < x1 - 8; sx += 30) {
      ctx.moveTo(sx, y + 3);
      ctx.lineTo(sx - 5, y + h - 3);
      ctx.stroke();
    }
  }
}

/** A way over the step, tagged. Drawn clear of the ants that walk through it. */
export function drawWayTag(ctx, c, gap, word, col) {
  pill(ctx, c, word, gap.cx, KERB.y + KERB.h + 22, { bg: col, size: 14 });
}

/** The nest: a stone rim round a dark hole. */
export function drawNest(ctx, c) {
  const { x, y } = NEST;
  ctx.beginPath();
  ctx.arc(x, y + 5, 27, 0, TAU);
  ctx.fillStyle = darken(nestCol(c), 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 25, 0, TAU);
  ctx.fillStyle = nestCol(c);
  ctx.fill();
  ctx.strokeStyle = alpha(darken(nestCol(c), 0.45), 0.9);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, TAU);
  ctx.fillStyle = darken(c.bgDeep, 0.82);
  ctx.fill();
  ellipse(ctx, x, y + 5, 12, 7);
  ctx.fillStyle = darken(c.bgDeep, 0.55);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 21, Math.PI * 1.02, Math.PI * 1.48);
  ctx.strokeStyle = alpha(lighten(nestCol(c), 0.55), 0.85);
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** Where the food used to be: a dashed ring the colony keeps walking to. */
export function drawGone(ctx, c, x, y) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 24, 0, TAU);
  ctx.strokeStyle = c.warning;
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19);
    ctx.lineTo(x + Math.cos(a) * 29, y + Math.sin(a) * 29);
    ctx.stroke();
  }
  ctx.restore();
}

/** The food: a heap of sugar crumbs, with a cushion and a lit rim. */
export function drawFood(ctx, c, x, y, t, i = 0) {
  const col = foodCol(c);
  const bob = Math.sin(t * 1.6 + i * 2.1) * 0.9;
  ellipse(ctx, x, y + 9, 22, 8);
  ctx.fillStyle = darken(col, 0.5);
  ctx.fill();
  const lump = (dx, dy, r) => {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy + bob, r, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = alpha(darken(col, 0.5), 0.9);
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  lump(-11, 3, 10);
  lump(11, 4, 9.5);
  lump(0, -4, 11.5);
  lump(-3, 9, 5);
  lump(6, 9.5, 4.4);
  ellipse(ctx, x - 4, y - 8 + bob, 4.6, 2.4, -0.5);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  sparkle(ctx, x + 13, y - 12 + bob, 4, lighten(col, 0.3));
}

/** One ant from above: three body lobes, six legs, two antennae, two eyes. */
export function drawAnt(ctx, c, x, y, a, o = {}) {
  const col = o.col ?? antCol(c);
  const s = o.s ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  // legs
  ctx.strokeStyle = darken(col, 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const f of [0.55, 1.0, 1.5]) {
    for (const sg of [-1, 1]) {
      const bx = 1.5 - f * 3.4, by = sg * 1.6;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - 2.4, by + sg * 3.4);
      ctx.lineTo(bx - 1.2, by + sg * 5.4);
    }
  }
  ctx.stroke();
  // antennae
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(6.2, -1.1); ctx.lineTo(9.2, -2.6);
  ctx.moveTo(6.2, 1.1); ctx.lineTo(9.2, 2.6);
  ctx.stroke();
  // cushion, then the three lobes
  const lobe = (dx, dy, rx, ry, off) => {
    ellipse(ctx, dx, dy + off, rx, ry);
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
  };
  lobe(-3.6, 0, 3.5, 2.9, 2.4);
  lobe(0.6, 0, 2.4, 2.0, 2.4);
  lobe(4.6, 0, 2.7, 2.5, 2.4);
  lobe(-3.6, 0, 3.5, 2.9, 0);
  lobe(0.6, 0, 2.4, 2.0, 0);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, 4.6, 0, 2.7, 2.5, 0);
  ctx.fill();
  ellipse(ctx, -4.6, -1.1, 1.5, 0.9, -0.3);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  // eyes
  for (const sg of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(5.2, sg * 1.5, 0.85, 0, TAU);
    ctx.fillStyle = darken(col, 0.75);
    ctx.fill();
  }
  if (o.carry) {
    ctx.beginPath();
    ctx.arc(9.4, 0, 3.4, 0, TAU);
    ctx.fillStyle = darken(foodCol(c), 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(9.4, -1, 2.6, 0, TAU);
    ctx.fillStyle = foodCol(c);
    ctx.fill();
  }
  ctx.restore();
}

/** The whole colony, food-carrying ants in front. */
export function drawColony(ctx, c, colony) {
  const free = [], loaded = [];
  for (const an of colony.ants) (an.carry ? loaded : free).push(an);
  for (const an of free) drawAnt(ctx, c, an.x, an.y, an.a, { ph: an.ph });
  for (const an of loaded) drawAnt(ctx, c, an.x, an.y, an.a, { carry: true, ph: an.ph });
}

// -- Readout furniture ---------------------------------------------------------------

/** A bar with a cushion, a trough and a fill. Carries no text of its own. */
export function drawBar(ctx, c, x, y, w, h, frac, col, o = {}) {
  const f = Math.max(0, Math.min(1, frac || 0));
  rr(ctx, x, y + 3, w, h, h / 2);
  ctx.fillStyle = darken(c.bgDeep, 0.16);
  ctx.fill();
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.22);
  ctx.fill();
  if (f > 0.012) {
    rr(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * f), h - 4, (h - 4) / 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  if (o.mark != null) {
    const mx = x + 3 + (w - 6) * Math.max(0, Math.min(1, o.mark));
    ctx.beginPath();
    ctx.moveTo(mx, y - 4); ctx.lineTo(mx, y + h + 4);
    ctx.strokeStyle = c.bgDeep; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mx, y - 4); ctx.lineTo(mx, y + h + 4);
    ctx.strokeStyle = c.warning; ctx.lineWidth = 2; ctx.stroke();
  }
}

/** A row of pips: one slot per fixed number of ants, so the count never re-draws text. */
export function drawPips(ctx, c, x, y, n, filled, col) {
  const step = 15, r = 5;
  for (let i = 0; i < n; i++) {
    const px = x + i * step;
    ctx.beginPath();
    ctx.arc(px, y + 2.5, r, 0, TAU);
    ctx.fillStyle = darken(c.bgDeep, 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, y, r, 0, TAU);
    ctx.fillStyle = i < filled ? col : mix(c.bgDeep, c.labelMuted, 0.26);
    ctx.fill();
  }
  return n * step - (step - r * 2);
}

/** A panel with a title chip, and the y where rows can start. */
export function panelTop(ctx, c, box, title, col) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  pill(ctx, c, title, box.x + 11, box.y + 17, { bg: col ?? c.labelMuted, size: 14, align: 'left' });
  return box.y + 40;
}

/** One readout row: a label chip, then a bar filling the rest of the width. */
export function readRow(ctx, c, x, y, w, label, frac, col, o = {}) {
  const lab = pill(ctx, c, label, x, y, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
  const bx = x + lab.w + 9;
  drawBar(ctx, c, bx, y - 7, x + w - bx, 14, frac, col, o);
  return lab.w;
}

/** A log of short state chips, one row per thing the learner set or the run did. */
export function logRow(ctx, c, x, y, w, text, val, col) {
  const lab = pill(ctx, c, text, x, y, { bg: c.bgSurface, size: 14, align: 'left', ink: c.labelMuted });
  pill(ctx, c, val, x + w, y, { bg: col ?? c.s1, size: 14, align: 'right' });
  return lab.w;
}

// -- Callouts ------------------------------------------------------------------------

/** A way from the nest to the food, drawn as a glowing dashed ribbon. */
export function drawRoute(ctx, c, pts, col, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.strokeStyle = col;
  ctx.lineWidth = o.wide ? 7 : 4;
  ctx.setLineDash([]);
  ctx.stroke();
  ctx.strokeStyle = lighten(col, 0.35);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 8]);
  ctx.lineDashOffset = -(o.t ?? 0) * 22;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** A magnifier round one ant, with a filled handle. Rim 4 px, never a thin line. */
export function drawMagnifier(ctx, c, x, y, r, col, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(2.35);
  rr(ctx, r - 3, -4, 26, 8, 4);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, r - 3, -6, 26, 8, 4);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.rotate(-2.35);
  ctx.beginPath();
  ctx.arc(0, 0, r + 2, 0, TAU);
  ctx.strokeStyle = darken(col, 0.4);
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-r * 0.35, -r * 0.35, r * 0.4, Math.PI * 1.05, Math.PI * 1.5);
  ctx.strokeStyle = lighten(col, 0.6);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  void t;
}

/** One drop of the trail, drawn big: a soft blob with a lit core. */
export function drawDrop(ctx, c, x, y, r, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  const col = trailCol(c);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = alpha(col, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, 0, TAU);
  ctx.fillStyle = mix(col, c.bgDeep, 0.2);
  ctx.fill();
  ellipse(ctx, x - r * 0.25, y - r * 0.28, r * 0.22, r * 0.14, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
  ctx.restore();
}

/**
 * A laid drop running out of time at one evaporation rate: twelve dots, laid at
 * the left, gone by the right, over FADE_T seconds of ant time. Three of them
 * side by side are the eraser the slide names.
 */
export function drawFader(ctx, c, x, y, w, evap, col) {
  const n = 12, step = w / (n - 1);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const p = Math.max(0, 1 - evap * u * FADE_T);
    if (p <= 0.02) continue;
    const k = p * p;
    ctx.beginPath();
    ctx.arc(x + u * w, y, 3 + 2.4 * k, 0, TAU);
    ctx.fillStyle = mix(c.bgSurface, col, 0.2 + 0.75 * k);
    ctx.fill();
  }
}

// -- Molecule meets receptor -----------------------------------------------------------

/** A pheromone molecule: three bonded beads, at the size a receptor can read. */
export function drawMolecule(ctx, c, x, y, s = 1, col = null) {
  const a = col ?? trailCol(c);
  const b = lighten(a, 0.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-9, 2); ctx.lineTo(9, -4);
  ctx.strokeStyle = darken(a, 0.35);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const [dx, dy, r] of [[-11, 3, 5], [0, -1, 6], [11, -5, 4.4]]) {
    ctx.beginPath();
    ctx.arc(dx, dy + 2, r, 0, TAU);
    ctx.fillStyle = darken(a, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, TAU);
    ctx.fillStyle = r === 6 ? b : a;
    ctx.fill();
    ellipse(ctx, dx - r * 0.3, dy - r * 0.35, r * 0.32, r * 0.2, -0.5);
    ctx.fillStyle = lighten(b, 0.6);
    ctx.fill();
  }
  ctx.restore();
}

/** A receptor: a protein with one notch, waiting for a molecule to drop in. */
export function drawReceptor(ctx, c, x, y, s = 1, o = {}) {
  const col = o.col ?? c.s3;
  const k = s;
  const shut = o.shut ?? 0;
  const away = (3 + 7 * (1 - shut)) * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  rr(ctx, -19, -12, 38, 25, 8);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  rr(ctx, -19, -15, 38, 25, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-away, -15);
  ctx.lineTo(-2, -15);
  ctx.lineTo(-2, -6);
  ctx.lineTo(-8, -2);
  ctx.lineTo(-2, 2);
  ctx.lineTo(-2, 10);
  ctx.lineTo(-away, 10);
  ctx.closePath();
  ctx.fillStyle = darken(c.bgDeep, 0.2);
  ctx.fill();
  ellipse(ctx, -11, -10, 5, 2.6, -0.4);
  ctx.fillStyle = lighten(col, 0.5);
  ctx.fill();
  ctx.restore();
}

/** A moth: broad wings, feathered antennae, a big-eyed head. */
export function drawMoth(ctx, c, x, y, s, t) {
  const col = c.s5;
  const flap = 0.75 + 0.25 * Math.sin(t * 4.2);
  const skin = mix(c.warning, c.bgSurface, 0.35);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const sg of [-1, 1]) {
    ctx.save();
    ctx.rotate(sg * (0.5 - flap * 0.35));
    ellipse(ctx, sg * 16, -6, 17, 10, sg * -0.35);
    ctx.fillStyle = darken(col, 0.4);
    ctx.fill();
    ellipse(ctx, sg * 15, -8, 17, 10, sg * -0.35);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, sg * 13, -10, 12, 5, sg * -0.35);
    ctx.fillStyle = lighten(col, 0.4);
    ctx.fill();
    ellipse(ctx, sg * 10, 9, 11, 7, sg * 0.25);
    ctx.fillStyle = darken(col, 0.2);
    ctx.fill();
    ellipse(ctx, sg * 10, 7, 11, 7, sg * 0.25);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
  ellipse(ctx, 0, 2, 5, 14);
  ctx.fillStyle = darken(skin, 0.35);
  ctx.fill();
  ellipse(ctx, 0, 0, 5, 14);
  ctx.fillStyle = skin;
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(0, -8 + i * 6);
    ctx.lineTo(-5, -8 + i * 6);
    ctx.strokeStyle = darken(skin, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, -16, 8, 0, TAU);
  ctx.fillStyle = darken(skin, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -18, 8, 0, TAU);
  ctx.fillStyle = skin;
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, sg * 3.4, -19, 2.6, 3.2);
    ctx.fillStyle = lighten(skin, 0.9);
    ctx.fill();
    ellipse(ctx, sg * 3.4 + 0.8, -18.4, 1.4, 1.7);
    ctx.fillStyle = darken(skin, 0.7);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sg * 2, -24);
    ctx.quadraticCurveTo(sg * 8, -34, sg * 11, -30);
    ctx.strokeStyle = darken(skin, 0.25);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(sg * (2 + i * 2.2), -25 - i * 1.4);
      ctx.lineTo(sg * (4.4 + i * 2.2), -25 - i * 1.4);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A bee: striped gaster, two clear wings, a big-eyed head. */
export function drawBee(ctx, c, x, y, s, t) {
  const col = c.s2;
  const stripe = darken(col, 0.5);
  const flap = 0.6 + 0.4 * Math.sin(t * 11);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const sg of [-1, 1]) {
    ellipse(ctx, sg * 13, -8, 11 * flap + 4, 5, sg * -0.5);
    ctx.fillStyle = alpha(lighten(c.glass, 0.55), 0.75);
    ctx.fill();
    ctx.strokeStyle = alpha(darken(c.glass, 0.3), 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ellipse(ctx, 0, 2, 12, 16);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ellipse(ctx, 0, 0, 12, 16);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ellipse(ctx, 0, 0, 12, 16);
  ctx.clip();
  ctx.fillStyle = stripe;
  for (const yy of [-2, 5, 12]) {
    rr(ctx, -13, yy, 26, 4.5, 2);
    ctx.fill();
  }
  ctx.restore();
  ellipse(ctx, 0, -19, 9, 8);
  ctx.fillStyle = darken(stripe, 0.2);
  ctx.fill();
  ellipse(ctx, 0, -20, 9, 8);
  ctx.fillStyle = stripe;
  ctx.fill();
  for (const sg of [-1, 1]) {
    ellipse(ctx, sg * 3.4, -21, 3, 3.4);
    ctx.fillStyle = lighten(col, 0.85);
    ctx.fill();
    ellipse(ctx, sg * 3.4 + 0.9, -20.4, 1.6, 1.8);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sg * 2.4, -26);
    ctx.quadraticCurveTo(sg * 7, -33, sg * 10, -30);
    ctx.strokeStyle = darken(col, 0.6);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(9, -14); ctx.lineTo(15, -6); ctx.lineTo(9, -4);
  ctx.closePath();
  ctx.fillStyle = stripe;
  ctx.fill();
  ctx.restore();
}


/**
 * One card for the paragraph that widens the trail out of the ant world: the
 * animal, a molecule it leaves, and the receptor that reads it.
 * o: { title, kind, chip, col, t, dropX }
 */
export function drawSignalCard(ctx, c, box, o) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h);
  const cx = box.x + box.w / 2;
  pill(ctx, c, o.title, cx, box.y + 20, { bg: o.col ?? c.s5, size: 15 });
  const cy = box.y + 132;
  if (o.kind === 'ant') {
    drawAnt(ctx, c, cx - 34, cy, 0.5, { s: 3.6 });
    for (let i = 0; i < 5; i++) {
      const u = i / 4;
      drawDrop(ctx, c, cx + 24 + u * 44, cy + 16 - u * 30, 7 - u * 1.6, 0.35 + 0.65 * (1 - u));
    }
    drawDrop(ctx, c, cx + 12, cy + 4, 8, 1);
  } else if (o.kind === 'moth') {
    drawMoth(ctx, c, cx, cy - 6, 1.5, o.t ?? 0);
    for (let i = 0; i < 5; i++) {
      const u = i / 4;
      drawDrop(ctx, c, cx - 78 + u * 56, cy + 26 + Math.sin(u * 5) * 7, 6.5 - u * 1.4, 0.3 + 0.7 * u);
    }
  } else {
    drawHive(ctx, c, cx + 46, cy - 18, 0.85);
    drawBee(ctx, c, cx - 30, cy + 6, 1.35, o.t ?? 0);
    for (let i = 0; i < 3; i++) {
      const a = 0.5 + i * 0.5;
      drawDrop(ctx, c, cx + 30 + i * 16, cy - 4 + i * 12, 6, 0.9 - i * 0.2);
      void a;
    }
  }
  pill(ctx, c, 'the drop', cx - 52, box.y + 216, { bg: c.bgSurface, size: 14, ink: c.labelMuted });
  pill(ctx, c, 'receptor', cx + 52, box.y + 216, { bg: c.bgSurface, size: 14, ink: c.labelMuted });
  drawMolecule(ctx, c, cx - 52, box.y + 250, 0.95);
  drawReceptor(ctx, c, cx + 52, box.y + 250, 0.95, { shut: 0.35 });
  pill(ctx, c, o.chip, cx, box.y + box.h - 20, { bg: o.col ?? c.s5, size: 15 });
}

/** A bee's hive: three stacked bands with a dark mouth and a lit lip. */
export function drawHive(ctx, c, x, y, s) {
  const wood = c.wood;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (let i = 2; i >= 0; i--) {
    const w = 46 - i * 6, yy = i * 20;
    rr(ctx, -w / 2 + 3, yy + 4, w, 20, 5);
    ctx.fillStyle = darken(wood, 0.5);
    ctx.fill();
    rr(ctx, -w / 2, yy, w, 20, 5);
    ctx.fillStyle = darken(wood, 0.22);
    ctx.fill();
    rr(ctx, -w / 2 + 4, yy + 2, w - 8, 5, 2.5);
    ctx.fillStyle = lighten(wood, 0.3);
    ctx.fill();
  }
  ellipse(ctx, 0, 4, 9, 7);
  ctx.fillStyle = darken(c.bgDeep, 0.75);
  ctx.fill();
  ctx.restore();
}
