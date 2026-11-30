/**
 * SteadySugarKit - the sugar thermostat, broken two ways (Book VII.1, L07-01-04).
 * The day's blood glucose as one drawn line, the pancreas that makes the message,
 * the muscle and fat cell with the receptors that hear it, the three readouts a
 * doctor takes (blood glucose, urine sugar, thirst), and the ten-year damage
 * both kinds share.
 *
 * The units are the ones a lab meter reads in India: mmol/L. All the numbers
 * below are the scene's own, tuned to the real values they stand for - the safe
 * band 3.9 to 7.8 mmol/L, a normal fasting line at 5.0, a renal threshold at
 * 10.0 (above it the kidney spills glucose into urine), and a day compressed
 * into RUN_S seconds.
 *
 * Two sabotages, and only one difference between them: where the message fails.
 *   'nocells'  the insulin cells are gone, so the pancreas makes nothing.
 *   'deaf'     the cells are all there, but the receptors and their relays
 *              answer weakly, so the pancreas makes more and more and nobody
 *              hears it. Residual hearing is 4 per cent, which is why the two
 *              glucose lines sit on top of each other and the insulin lines
 *              do not.
 *
 * Not a scene: nothing here extends StoryScene.
 */
import {
  W, H, rr, stadium, ellipse, blob, pill, popAt, leader, font, alpha, mix, darken, lighten,
  outBack, mulberry32, drawWall, drawCard, drawShelf, drawFlame, drawMicrobe,
} from '../shared/StoryKit.js';

// -- the numbers -----------------------------------------------------------------

export const NUM = {
  G0: 5.0,             // mmol/L: a normal fasting reading, the line starts here
  SET: 5.0,            // the set point the pancreas aims at
  BAND: [3.9, 7.8],    // the safe band a real meter is read against
  RENAL: 10.0,         // mmol/L: above this the kidney spills glucose into urine
  TOP: 14.0,           // the top of the drawn scale
  RUN_S: 13,           // one day, in seconds
  YEARS_S: 11,         // ten years, in seconds
  MEALS: [[6.0, 3.4], [12.5, 3.7], [16.5, 1.9], [19.5, 3.5]],  // [hour, mmol/L added]
  MEAL_W: 0.85,        // hours: how long one meal takes to be absorbed
  BASE_UP: 0.24,       // insulin-independent removal, per hour per mmol/L above the set point
  K_UP: 0.020,         // mmol/L removed per hour, per unit of insulin, per mmol/L above 3.9
  FLOOR: 3.9,          // insulin will not drive the line below this
  LIVER: 0.90,         // the liver's own glucose output per hour, unchecked
  INS_BASE: 5,         // insulin in blood even with nothing to do, in relative units
  INS_GAIN: 20,        // extra insulin per mmol/L the line sits above the set point
  INS_SIL: 34,         // insulin above this and the liver has stopped releasing
  INS_HI: 96,          // the top of the drawn insulin scale, in relative units
  DEAF_HEAR: 0.025,    // what a deaf receptor still lets through: 2.5 per cent
  INJECT: 46,          // the size of one injection, in the same relative units
  INJ_CLEAR: 2.2,      // per hour: how fast the body clears an injected dose
  RENAL_K: 1.2,        // per hour, per mmol/L above the renal threshold: the kidney dumps it
  SPILL_THIRST: 0.9,   // hours over the renal threshold before the body is thirsty
  DAMAGED_AT: 0.45,    // ten years of this line puts the eyes at 0.51 and the
                       // kidneys at 0.44, so the gate has to sit under 0.44 for
                       // the slide's word "damaged" to be true of more than one
};

/** Ten years of uncontrolled sugar, whatever the day it came from. */
export const DAMAGED_AT = NUM.DAMAGED_AT;

/** The two sabotages, and what a doctor would write beside each. */
export const CASES = {
  nocells: {
    key: 'nocells',
    name: 'no insulin cells',
    short: 'no cells',
    col: 's1',
    hear: 1.0,          // the receptors are fine: nobody is left to hear
    gone: true,
    fix: 'inject insulin',
  },
  deaf: {
    key: 'deaf',
    name: 'deaf receptors',
    short: 'deaf',
    col: 's5',
    hear: NUM.DEAF_HEAR,
    gone: false,
    fix: 'a different fix',
  },
};

/** The pancreas's answer to the line, in relative units of insulin in blood. */
function secreted(g, deaf) {
  const up = Math.max(0, g - NUM.SET);
  if (!deaf) return NUM.INS_BASE + NUM.INS_GAIN * up;
  // a deaf body shouts: the pancreas keeps making, and makes more the higher
  // the line goes, because the line is the only thing it can still feel
  return NUM.INS_BASE + NUM.INS_GAIN * up + 22 * up * up;
}

// -- where everything sits on the 680 x 520 board --------------------------------

export const LAY = {
  head: 34,                          // the chip row along the top
  chart: { x: 20, y: 60, w: 640, h: 244 },
  plot: { x: 78, y: 118, x1: 636, y1: 236 },  // the drawing area inside the chart card
  // one background rect for the whole chart body: the legibility check reads the
  // smallest rect around a text as its container, so the gutter and the hour
  // strip have to live inside this one box, not in a second one.
  plate: { x: 28, y: 78, x1: 652, y1: 298 },
  body: { x: 20, y: 300, w: 296, h: 186 },    // pancreas and the cell that hears it
  doc: { x: 328, y: 300, w: 332, h: 186 },    // the readouts, or the ten-year damage
  log: { x: 20, y: 470, w: 640, h: 0 },
};

/** Plot x for an hour of the day (0..24, or 0..10 years). */
export function plotX(h, span) { return LAY.plot.x + (LAY.plot.x1 - LAY.plot.x) * (h / span); }
/** Plot y for a glucose reading. */
export function plotY(g) {
  return LAY.plot.y1 - (LAY.plot.y1 - LAY.plot.y) * Math.max(0, Math.min(1, g / NUM.TOP));
}

// -- the drawing board -------------------------------------------------------------

/** Warm wall, a shelf for the board to sit on, and a soft sunbeam from the left. */
export function drawBoard(ctx, c) {
  drawWall(ctx, c);
  rr(ctx, 0, 0, W, H, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, alpha(c.s1, 0.05));
  g.addColorStop(1, alpha(c.bgDeep, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  drawShelf(ctx, c, 8, 672, 292);
}

/** A card with a heading chip tucked into its top-left corner. */
export function drawPanel(ctx, c, box, title, o = {}) {
  drawCard(ctx, c, box.x, box.y, box.w, box.h, o.alpha ?? 1);
  if (!title) return;
  const p = pill(ctx, c, title, box.x + 14, box.y + 18, {
    bg: o.col ?? c.labelMuted, size: 14, align: 'left',
  });
  return p;
}

// -- the chart ---------------------------------------------------------------------

/** The glucose card: the safe band, the scale, the hour ticks, the meal flags. */
export function drawChartFrame(ctx, c, o = {}) {
  const p = LAY.plot;
  const box = LAY.plate;
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.4);
  rr(ctx, box.x, box.y, box.x1 - box.x, box.y1 - box.y, 9);
  ctx.fill();
  // the safe band, opaque so text on it still reads
  const yb = plotY(NUM.BAND[1]), yt = plotY(NUM.BAND[0]);
  ctx.fillStyle = mix(c.bgSurface, c.good, 0.20);
  rr(ctx, p.x, yt, p.x1 - p.x, yb - yt, 4);
  ctx.fill();
  ctx.strokeStyle = alpha(c.good, 0.6);
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(p.x, yt + 0.5); ctx.lineTo(p.x1, yt + 0.5);
  ctx.moveTo(p.x, yb + 0.5); ctx.lineTo(p.x1, yb + 0.5);
  ctx.stroke();
  ctx.setLineDash([]);
  // the scale: 0, 5, 10, 14 mmol/L
  ctx.font = font(c, 700, 14);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const g of [0, 5, 10, 14]) {
    const y = plotY(g);
    ctx.strokeStyle = alpha(c.stroke, g === 0 ? 0.9 : 0.35);
    ctx.lineWidth = g === 0 ? 2.5 : 2;
    ctx.beginPath();
    ctx.moveTo(p.x, y + 0.5); ctx.lineTo(p.x1, y + 0.5);
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(String(g), p.x - 8, y);
  }
  pill(ctx, c, o.axis ?? 'blood glucose, mmol/L', box.x + 10, box.y + 16, {
    bg: c.bgSurface, ink: c.label, size: 14, align: 'left',
  });
  // the hour ticks, or the years
  const span = o.span ?? 24;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const h of o.ticks ?? []) {
    const x = plotX(h, span);
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, p.y1); ctx.lineTo(x + 0.5, p.y1 + 7);
    ctx.stroke();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(String(h), x, p.y1 + 8);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
}

/** A small flag on the time axis marking a meal. */
export function drawMealFlag(ctx, c, hour, name, span, hot) {
  const x = plotX(hour, span);
  const y = LAY.plot.y1 + 40;
  ctx.save();
  ctx.strokeStyle = hot ? c.s2 : alpha(c.labelMuted, 0.7);
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x + 0.5, LAY.plot.y); ctx.lineTo(x + 0.5, y - 16);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x, y - 15); ctx.lineTo(x + 7, y - 15); ctx.lineTo(x + 7, y - 6);
  ctx.lineTo(x + 3.5, y - 9); ctx.lineTo(x, y - 6);
  ctx.closePath();
  ctx.fillStyle = hot ? c.s2 : mix(c.bgSurface, c.labelMuted, 0.7);
  ctx.fill();
  ctx.restore();
  pill(ctx, c, name, x + 3, y, { bg: hot ? c.s2 : mix(c.labelMuted, c.bgSurface, 0.25), size: 14 });
}

/** The glucose line itself, with a soft under-stroke and a dot at the head. */
export function drawLine(ctx, c, pts, col, o = {}) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = darken(col, 0.45);
  ctx.lineWidth = (o.w ?? 4) + 3;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = o.w ?? 4;
  ctx.stroke();
  if (o.dash) {
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = alpha(c.bgDeep, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/** A filled dot at the end of a line, so the eye knows where the line is now. */
export function drawHead(ctx, c, x, y, col, r = 7) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.25, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.34, r * 0.3, r * 0.2, -0.5);
  ctx.fillStyle = lighten(col, 0.6);
  ctx.fill();
}

/** A tick or a cross in a filled disc, for a marked answer. */
export function drawMark(ctx, c, x, y, r, ok) {
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(ok ? c.good : c.bad, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = ok ? c.good : c.bad;
  ctx.fill();
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(x - r * 0.45, y + r * 0.05);
    ctx.lineTo(x - r * 0.1, y + r * 0.42);
    ctx.lineTo(x + r * 0.5, y - r * 0.42);
  } else {
    ctx.moveTo(x - r * 0.4, y - r * 0.4);
    ctx.lineTo(x + r * 0.4, y + r * 0.4);
    ctx.moveTo(x + r * 0.4, y - r * 0.4);
    ctx.lineTo(x - r * 0.4, y + r * 0.4);
  }
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export {
  rr, stadium, ellipse, blob, pill, popAt, leader, font, alpha, mix, darken, lighten,
  outBack, mulberry32, drawCard, drawWall, drawShelf, drawFlame, drawMicrobe, W, H,
};

// -- the model: one day of blood glucose -------------------------------------------

const DT = 0.08;            // hours between stored points of the trace
const HOURS = 24;

/**
 * One day of blood glucose under one setup. The only thing a setup changes is
 * where the message fails: 'healthy' cells present and hearing, 'nocells' the
 * insulin cells gone (nothing is secreted), 'deaf' the cells all there but the
 * receptors answer at 4 per cent.
 *
 *   start()    begin the day from the fasting reading
 *   step(d)    advance d seconds of scene time; returns 'end' on the frame the
 *              day finishes, so the scene can log the readouts and settle
 *   finish()   run the rest of the day at once, for a beat landed on directly
 *   inject()   one injection into the blood; the line answers if anyone hears
 *   trace      [[hour, mmol/L], ...] up to the playhead
 *   read()     the four things a doctor reads
 */
export class DayRun {
  constructor(kind = 'nocells', seed = 917) {
    this.kind = kind;
    this.rnd = mulberry32(seed);
    this.hear = kind === 'deaf' ? NUM.DEAF_HEAR : 1;
    this.gone = kind === 'nocells';
    this.healthy = kind === 'healthy';
    this.start();
  }

  start() {
    this.hour = 0;
    this.g = NUM.G0;
    this.ins = this.healthy ? 6 : 0;
    this.injected = 0;
    this.shotHour = null;
    this.shotDone = true;
    this.done = false;
    this.playing = false;
    this.trace = [[0, this.g]];
    this.insTrace = [[0, this.ins]];
    this.acc = 0;
    // the readouts a doctor takes
    this.peaks = { nocells: 0, deaf: 0, healthy: 0 };  // highest line in the day, per kind
    this.spillH = 0;        // hours the kidney spent spilling glucose
    this.shout = 0;         // highest insulin in blood
    this.sinceShot = 99;    // hours since the last injection
  }

  /** Run the whole day at once, so a beat reached directly is already complete. */
  finish() {
    let guard = 0;
    while (!this.done && guard++ < 4000) if (this.step(0.05) === 'end') break;
    this.playing = false;
    return this;
  }

  /** Begin the day. injectHour, if given, is the hour the injection lands. */
  play(injectHour = null) {
    this.start();
    this.shotHour = injectHour;
    this.shotDone = injectHour == null;
    this.playing = true;
  }

  inject() {
    this.injected += NUM.INJECT;
    this.sinceShot = 0;
  }

  /** What the meal at hour h adds to the blood this hour, in mmol/L per hour. */
  _meal(h) {
    let v = 0;
    for (const [mh, amount] of NUM.MEALS) {
      const u = (h - mh) / NUM.MEAL_W;
      v += amount * Math.exp(-0.5 * u * u);
    }
    return v;
  }

  /** The pancreas's answer to the line, in the same relative units. */
  _secrete() {
    return secreted(this.g, !this.healthy && this.kind === 'deaf');
  }

  step(d) {
    if (this.done || !this.playing) return null;
    const dh = (d / NUM.RUN_S) * HOURS;      // scene seconds -> hours of the day
    this.hour += dh;
    if (!this.shotDone && this.hour >= this.shotHour) { this.inject(); this.shotDone = true; }
    this.sinceShot += dh;
    const meal = this._meal(this.hour);
    if (this.healthy) {
      // the pancreas answers within minutes, so it lags the line a little
      this.ins += (this._secrete() - this.ins) * Math.min(1, dh / 0.3);
    } else if (!this.gone) {
      this.ins += (this._secrete() - this.ins) * Math.min(1, dh / 0.8);
    }
    // an injected dose is in the blood too, and the body clears it over hours
    this.injected = Math.max(0, this.injected - dh * NUM.INJ_CLEAR);
    const work = Math.min(NUM.INS_HI, this.ins + this.injected);
    // The liver keeps releasing until insulin tells it to stop, and the liver
    // has receptors too: it is silenced by the signal that is actually HEARD,
    // not by insulin merely being in the blood. This is why the two sabotages
    // put the line in nearly the same place while the insulin in the blood
    // reads zero in one and high in the other.
    const heard = work * this.hear;
    const liver = NUM.LIVER * Math.max(0, 1 - heard / NUM.INS_SIL);
    // uptake: a little without insulin, the rest through the receptors
    const basal = NUM.BASE_UP * Math.max(0, this.g - NUM.SET);
    const via = NUM.K_UP * heard * Math.max(0, this.g - NUM.FLOOR);
    // above the renal threshold the kidney dumps the excess into the urine.
    // This is what puts a ceiling under the diabetic line, and it is the same
    // glucose a doctor reads off the dipstick.
    const dumped = NUM.RENAL_K * Math.max(0, this.g - NUM.RENAL);
    this.g = Math.max(NUM.FLOOR - 0.6,
      Math.min(NUM.TOP, this.g + (meal + liver - basal - via - dumped) * dh));
    this.ins = Math.max(0, Math.min(NUM.INS_HI, this.ins));
    this.shout = Math.max(this.shout, work);
    this.peaks[this.kind] = Math.max(this.peaks[this.kind], this.g);
    if (this.g > NUM.RENAL) this.spillH += dh;
    this.acc += dh;
    while (this.acc >= DT) {
      this.acc -= DT;
      this.trace.push([this.hour, this.g]);
      this.insTrace.push([this.hour, work]);
    }
    if (this.hour >= HOURS) {
      this.hour = HOURS;
      this.done = true;
      this.playing = false;
      return 'end';
    }
    return null;
  }

  /** The four readouts, in a doctor's words, plus the numbers behind them. */
  read() {
    const top = this.peaks[this.kind];
    const urine = this.spillH > 0.05;
    const thirst = this.spillH > NUM.SPILL_THIRST;
    const work = Math.min(NUM.INS_HI, this.ins + this.injected);
    return {
      top,
      bandText: top > NUM.BAND[1] ? 'above the band' : 'in the band',
      high: top > NUM.BAND[1],
      urine,
      urineText: urine ? `sugar, ${this.spillH.toFixed(1)} h` : 'none',
      thirst,
      thirstText: thirst ? 'thirsty all day' : 'none',
      end: this.trace.length ? this.trace[this.trace.length - 1][1] : NUM.G0,
      ins: work,
      insText: `${Math.round(work)}`,
      insHigh: work > 40,
      insZero: work < 1,
      spillH: this.spillH,
      hours: this.hour,
      done: this.done,
    };
  }

  moving() { return this.playing && !this.done; }
}

/** The hour the scene gives the injection: just after the breakfast peak. */
export const SHOT_HOUR = 8.5;

/** A run's trace as plot points, up to the playhead. */
export function points(run, span = 24, upto = 1) {
  const n = run.trace.length;
  const last = Math.max(1, Math.floor(n * upto));
  const out = [];
  for (let i = 0; i < last; i++) out.push([plotX(run.trace[i][0], span), plotY(run.trace[i][1])]);
  return out;
}

/** The healthy reference day: the line the lesson has been holding all along. */
export function healthyDay() {
  const r = new DayRun('healthy', 917);
  r.play();
  return r.finish();
}

// -- the ten years ------------------------------------------------------------------

export const ORGANS = [
  { key: 'vessel', name: 'vessels', col: 's6' },
  { key: 'eye', name: 'eyes', col: 's1' },
  { key: 'kidney', name: 'kidneys', col: 's2' },
  { key: 'nerve', name: 'nerves', col: 's5' },
];

/**
 * Ten years of sugar too high. Damage grows with the years, and how fast it
 * grows is set by how far above the band the line sat. The same route in both
 * kinds, which is the point of the beat: the sign was the same all along.
 */
export class TenYears {
  constructor() { this.reset(); }

  reset() {
    this.years = 0;
    this.excess = 0;      // how far above the band the line sat, averaged
    this.damage = { vessel: 0, eye: 0, kidney: 0, nerve: 0 };
    this.playing = false;
  }

  /**
   * Start the long run. mean is the day's AVERAGE line in mmol/L (pass the
   * mean, not the excess: the excess above the band is worked out here, and a
   * mean already inside the band correctly does no damage at all).
   */
  play(mean) {
    this.reset();
    this.excess = Math.max(0, mean - NUM.BAND[1]);
    this.playing = true;
  }

  finish() {
    let guard = 0;
    while (this.playing && guard++ < 3000) this.step(0.05);
    return this;
  }

  step(d) {
    if (!this.playing) return null;
    this.years += (d / NUM.YEARS_S) * 10;
    // each organ has its own rate: the eyes and the kidneys go first
    const rate = { vessel: 0.055, eye: 0.075, kidney: 0.065, nerve: 0.05 };
    for (const o of ORGANS) {
      this.damage[o.key] = Math.min(1, this.damage[o.key] + rate[o.key] * this.excess * 0.34 * (d / NUM.YEARS_S) * 10);
    }
    const shown = Math.min(1, this.years / 10);
    if (this.years >= 10) {
      this.years = 10;
      this.playing = false;
      return 'end';
    }
    return null;
  }

  worst() {
    return ORGANS.reduce((w, o) => (this.damage[o.key] > this.damage[w.key] ? o : w), ORGANS[0]);
  }

  moving() { return this.playing; }
}

// -- the pancreas: the gland that makes the message ---------------------------------

/**
 * The pancreas, with its insulin cells inside. o:
 *   gone     true   the cells have been destroyed: empty sockets, and a x-eyed ghost
 *   making  0..1    how hard the remaining cells are working (the deaf case shouts)
 *   face     mood for the gland
 *   label    chip under it
 */
export function drawPancreas(ctx, c, x, y, s, o = {}) {
  const t = o.t ?? 0;
  const col = c.meat;
  const ph = 0.7;
  const R = 34 * s;
  const pulse = 1 + 0.03 * Math.sin(t * 2.2);
  ctx.save();
  ctx.translate(x, y);
  // the gland: a lobulated soft body, cushion shade then flat fill
  blob(ctx, 0, 5 * s, R * 1.16, R * 0.86, 9, 0.05, ph);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.save();
  ctx.scale(pulse, 2 - pulse);
  blob(ctx, 0, 0, R * 1.16, R * 0.86, 9, 0.05, ph);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  ellipse(ctx, -R * 0.42, -R * 0.4, R * 0.34, R * 0.16, -0.35);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // the duct, running out of the gland
  ctx.beginPath();
  ctx.moveTo(R * 0.9, R * 0.2);
  ctx.quadraticCurveTo(R * 1.5, R * 0.3, R * 1.72, -R * 0.34);
  ctx.strokeStyle = darken(col, 0.2);
  ctx.lineWidth = 7 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = lighten(col, 0.3);
  ctx.lineWidth = 3 * s;
  ctx.stroke();
  ctx.restore();
  // the insulin cells, packed inside
  const spots = [[-0.5, 0.05], [-0.1, -0.3], [0.34, 0.1], [0.05, 0.36], [0.5, -0.2], [-0.32, -0.3]];
  spots.forEach(([ux, uy], i) => {
    const cx = x + ux * R * 1.5, cy = y + uy * R * 1.3;
    if (o.gone) {
      // an empty socket where a cell used to be
      ctx.beginPath();
      ctx.arc(cx, cy + 1.5 * s, 7.5 * s, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.42);
      ctx.fill();
      ctx.strokeStyle = alpha(c.bgDeep, 0.5);
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    const work = o.making ?? 0;
    const r = (6.6 + work * 2.4) * s * (1 + 0.06 * Math.sin(t * 5 + i * 1.7));
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.28, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s2, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ellipse(ctx, cx - r * 0.3, cy - r * 0.34, r * 0.3, r * 0.2, -0.5);
    ctx.fillStyle = lighten(c.s2, 0.6);
    ctx.fill();
    // face: eyes always, and an open shouting mouth when the gland is working hard
    for (const sgn of [-1, 1]) {
      ellipse(ctx, cx + sgn * r * 0.34, cy - r * 0.1, r * 0.16, r * 0.2);
      ctx.fillStyle = darken(c.bgDeep, 0.1);
      ctx.fill();
    }
    ctx.beginPath();
    if (work > 0.45) ctx.arc(cx, cy + r * 0.2, r * 0.3, 0.05 * Math.PI, 0.95 * Math.PI);
    else ctx.arc(cx, cy + r * 0.34, r * 0.26, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.strokeStyle = darken(c.bgDeep, 0.1);
    ctx.lineWidth = 1.8 * s;
    ctx.lineCap = 'round';
    ctx.stroke();
    // a shouting cell gets sound arcs
    if (work > 0.45) {
      for (let k = 1; k <= 2; k++) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + k * 4.5 * s, -0.9, -0.1);
        ctx.strokeStyle = alpha(c.s2, 0.75 - k * 0.22);
        ctx.lineWidth = 2 * s;
        ctx.stroke();
      }
    }
  });
  if (o.gone) {
    // the cells that were destroyed, shown as a little heap outside the gland
    for (let i = 0; i < 3; i++) {
      const dx = x - R * 1.5 - i * 11 * s, dy = y + R * 0.5 + i * 5 * s;
      ctx.beginPath();
      ctx.arc(dx, dy + 2, 5.4 * s, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.waste, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(dx, dy, 5.4 * s, 0, Math.PI * 2);
      ctx.fillStyle = c.waste;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(dx - 2.6 * s, dy - 2.6 * s); ctx.lineTo(dx + 2.6 * s, dy + 2.6 * s);
      ctx.moveTo(dx + 2.6 * s, dy - 2.6 * s); ctx.lineTo(dx - 2.6 * s, dy + 2.6 * s);
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 1.8 * s;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
  if (o.label) pill(ctx, c, o.label, x, y + R + 22, { bg: o.labelBg ?? darken(col, 0.05), size: 14 });
}

// -- the cell that has to hear it ----------------------------------------------------

/**
 * A muscle cell, with three receptors on its wall. o:
 *   hear    0..1   how much of the message gets through
 *   taking  0..1   how full the cell is of glucose right now
 *   mood    'ok' | 'strain' | 'x'
 */
export function drawCell(ctx, c, x, y, s, o = {}) {
  const t = o.t ?? 0;
  const col = o.col ?? c.s1;
  const R = 30 * s;
  const hear = o.hear ?? 1;
  const take = o.taking ?? 0;
  ctx.save();
  ctx.translate(x, y);
  blob(ctx, 0, 5 * s, R * 1.12, R, 8, 0.05, 2.1);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  blob(ctx, 0, 0, R * 1.12, R, 8, 0.05, 2.1);
  ctx.fillStyle = col;
  ctx.fill();
  ellipse(ctx, -R * 0.4, -R * 0.44, R * 0.34, R * 0.16, -0.3);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // glucose taken in, filling the cell
  for (let i = 0; i < 7; i++) {
    const n = Math.ceil(take * 7);
    if (i >= n) break;
    const a = (i / 7) * Math.PI * 2 + 0.6;
    const gx = Math.cos(a) * R * 0.5, gy = Math.sin(a) * R * 0.42;
    ctx.beginPath();
    ctx.arc(gx, gy, 4.4 * s, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
  }
  // the nucleus
  ctx.beginPath();
  ctx.arc(R * 0.34, R * 0.2, R * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.25);
  ctx.fill();
  // face
  for (const sgn of [-1, 1]) {
    if (o.mood === 'x') {
      ctx.beginPath();
      ctx.moveTo(sgn * R * 0.2 - R * 0.12, -R * 0.24 - R * 0.12);
      ctx.lineTo(sgn * R * 0.2 + R * 0.12, -R * 0.24 + R * 0.12);
      ctx.moveTo(sgn * R * 0.2 + R * 0.12, -R * 0.24 - R * 0.12);
      ctx.lineTo(sgn * R * 0.2 - R * 0.12, -R * 0.24 + R * 0.12);
      ctx.strokeStyle = darken(c.bgDeep, 0.05);
      ctx.lineWidth = 2.6 * s;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else if (o.mood === 'strain') {
      ctx.beginPath();
      ctx.moveTo(sgn * R * 0.2 - R * 0.13, -R * 0.18);
      ctx.lineTo(sgn * R * 0.2 + R * 0.13, -R * 0.3);
      ctx.strokeStyle = darken(c.bgDeep, 0.05);
      ctx.lineWidth = 2.6 * s;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ellipse(ctx, sgn * R * 0.2, -R * 0.24, R * 0.11, R * 0.15);
      ctx.fillStyle = lighten(c.bgDeep, 0.85);
      ctx.fill();
      ellipse(ctx, sgn * R * 0.2 + R * 0.04, -R * 0.22, R * 0.06, R * 0.09);
      ctx.fillStyle = darken(c.bgDeep, 0.05);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (o.mood === 'x') {
    ctx.moveTo(-R * 0.16, R * 0.12);
    ctx.lineTo(R * 0.16, R * 0.12);
  } else if (o.mood === 'strain') {
    ctx.arc(0, R * 0.28, R * 0.16, 1.15 * Math.PI, 1.85 * Math.PI);
  } else {
    ctx.arc(0, R * 0.06, R * 0.2, 0.18 * Math.PI, 0.82 * Math.PI);
  }
  ctx.strokeStyle = darken(c.bgDeep, 0.05);
  ctx.lineWidth = 2.6 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  // the three receptors on the wall, on the side the message arrives from
  [-0.42, 0, 0.42].forEach((uy, i) => {
    const rx = x - R * 1.02, ry = y + uy * R * 1.7;
    const open = hear * (0.35 + 0.65 * take);
    ctx.save();
    ctx.strokeStyle = darken(col, 0.45);
    ctx.lineWidth = 4.5 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (open > 0.45) {                       // a receptor that has taken the message: a wide C
      ctx.arc(rx, ry, 7.5 * s, 0.5 * Math.PI, 1.5 * Math.PI);
    } else {                                 // shut: a flat line, and deaf ears get a cross
      ctx.moveTo(rx - 6 * s, ry);
      ctx.lineTo(rx + 6 * s, ry);
    }
    ctx.stroke();
    ctx.strokeStyle = lighten(col, 0.35);
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    if (hear < 0.3) {
      ctx.beginPath();
      ctx.moveTo(rx - 5 * s, ry - 5 * s); ctx.lineTo(rx + 5 * s, ry + 5 * s);
      ctx.moveTo(rx + 5 * s, ry - 5 * s); ctx.lineTo(rx - 5 * s, ry + 5 * s);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2.6 * s;
      ctx.stroke();
    }
    ctx.restore();
    void i; void t;
  });
}

/**
 * Insulin crossing the gap between the gland and the cell. flow is 0..1: how
 * much message is on its way. A deaf receptor lets a dot bounce back off.
 */
export function drawMessage(ctx, c, x0, x1, y, flow, hear, t) {
  const n = Math.round(flow * 5);
  const dir = x1 > x0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.34 + i / 5) % 1);
    const mx = x0 + (x1 - x0) * u;
    const my = y + Math.sin(u * 6 + i) * 5;
    const bounced = hear < 0.3 && u > 0.72;
    const px = bounced ? x1 - (x1 - x0) * (u - 0.72) * 1.5 : mx;
    ctx.save();
    if (bounced) ctx.globalAlpha = Math.max(0, 1 - (u - 0.72) * 3);
    ctx.beginPath();
    ctx.arc(px + dir * 2, my + 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.s2, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, my, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ellipse(ctx, px - 2, my - 2.2, 1.9, 1.3, -0.5);
    ctx.fillStyle = lighten(c.s2, 0.6);
    ctx.fill();
    ctx.restore();
  }
}

// -- the four readouts a doctor takes -----------------------------------------------

/** A glucose meter: a case, a screen, and the number it reads. */
export function drawMeter(ctx, c, x, y, s, o = {}) {
  const w = 34 * s, h = 26 * s;
  const col = o.col ?? c.bgSurface;
  rr(ctx, x - w / 2 + 2, y - h / 2 + 3, w, h, 6 * s);
  ctx.fillStyle = darken(col, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 6 * s);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, x - w / 2 + 5 * s, y - h / 2 + 4 * s, w - 10 * s, 11 * s, 3 * s);
  ctx.fillStyle = mix(c.bgDeep, o.high ? c.bad : c.good, 0.34);
  ctx.fill();
  rr(ctx, x + w / 2 - 8 * s, y + h / 2 - 7 * s, 4.5 * s, 4 * s, 1.5 * s);
  ctx.fillStyle = alpha(c.labelMuted, 0.8);
  ctx.fill();
}

/** A urine dipstick: a flat stick with one pad, which changes when sugar is there. */
export function drawDip(ctx, c, x, y, s, o = {}) {
  const col = o.sugar ? c.s2 : mix(c.bgSurface, c.good, 0.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  rr(ctx, -3 * s + 2, -15 * s + 2, 6 * s, 30 * s, 3 * s);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, -3 * s, -15 * s, 6 * s, 30 * s, 3 * s);
  ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
  ctx.fill();
  rr(ctx, -3 * s, -2 * s, 6 * s, 11 * s, 2 * s);
  ctx.fillStyle = col;
  ctx.fill();
  rr(ctx, -3 * s, -13 * s, 6 * s, 5 * s, 2 * s);
  ctx.fillStyle = o.sugar ? c.bad : c.labelMuted;
  ctx.fill();
  ctx.restore();
}

/** A glass of water, and how far down it has gone. */
export function drawGlass(ctx, c, x, y, s, o = {}) {
  const level = o.level ?? 1;
  const w = 26 * s, h = 30 * s;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 3 * s, y - h / 2 + 2 * s);
  ctx.lineTo(x + w / 2 - 3 * s + 2 * s, y - h / 2 + 2 * s);
  ctx.lineTo(x + w / 2 - 1 * s, y + h / 2 + 2 * s);
  ctx.lineTo(x - w / 2 + 1 * s, y + h / 2 + 2 * s);
  ctx.closePath();
  ctx.fillStyle = darken(c.bgSurface, 0.28);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 3 * s, y - h / 2);
  ctx.lineTo(x + w / 2 - 3 * s, y - h / 2);
  ctx.lineTo(x + w / 2 - 1 * s, y + h / 2);
  ctx.lineTo(x - w / 2 + 1 * s, y + h / 2);
  ctx.closePath();
  ctx.clip();
  const top = y + h / 2 - h * level;
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.45);
  ctx.fillRect(x - w, top, w * 2, h);
  ctx.beginPath();
  ctx.ellipse(x, top, w / 2 - 1.5 * s, 2.4 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.glass, 0.85);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 3 * s, y - h / 2);
  ctx.lineTo(x + w / 2 - 3 * s, y - h / 2);
  ctx.lineTo(x + w / 2 - 1 * s, y + h / 2);
  ctx.lineTo(x - w / 2 + 1 * s, y + h / 2);
  ctx.closePath();
  ctx.strokeStyle = alpha(c.glass, 0.75);
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

/** A vial of insulin with a level in it, and how much of it is left. */
export function drawVial(ctx, c, x, y, s, o = {}) {
  const level = o.level ?? 0;
  const w = 15 * s, h = 27 * s;
  rr(ctx, x - w / 2 + 2, y - h / 2 + 3, w, h, 5 * s);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 5 * s);
  ctx.fillStyle = mix(c.bgSurface, c.glass, 0.12);
  ctx.fill();
  ctx.save();
  rr(ctx, x - w / 2, y - h / 2, w, h, 5 * s);
  ctx.clip();
  const top = y + h / 2 - (h - 4 * s) * level;
  ctx.fillStyle = c.s2;
  ctx.fillRect(x - w, top, w * 2, h);
  ctx.beginPath();
  ctx.ellipse(x, top, w / 2 - 1 * s, 2 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = lighten(c.s2, 0.35);
  ctx.fill();
  ctx.restore();
  rr(ctx, x - w / 2, y - h / 2, w, h, 5 * s);
  ctx.strokeStyle = alpha(c.glass, 0.8);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  rr(ctx, x - w / 2 + 2 * s, y - h / 2 - 4 * s, w - 4 * s, 5 * s, 2 * s);
  ctx.fillStyle = alpha(c.labelMuted, 0.9);
  ctx.fill();
}

/**
 * One row of the doctor's card: a small instrument, what it is called, and what
 * it read. The instrument is drawn at (x, y); the label and value are chips.
 */
export function readoutRow(ctx, c, box, o) {
  const y = box.y;
  o.icon?.(ctx, c, box.x + 20, y, 0.92);
  // the label is a chip, so its own plate is its container and the ink is the
  // dark one that reads on every fill in both themes
  const lp = pill(ctx, c, o.label, box.x + 40, y, {
    bg: mix(c.labelMuted, c.bgSurface, 0.25), size: 14, align: 'left',
  });
  pill(ctx, c, o.value, box.x + box.w, y, { bg: o.bg ?? c.labelMuted, size: 15, align: 'right' });
  return lp;
}

// -- the ten years --------------------------------------------------------------------

/** One organ, and how much of it ten years of high sugar has taken. o: { kind, damage } */
export function drawOrgan(ctx, c, x, y, r, o) {
  const k = o.damage ?? 0;
  const col = c[o.col ?? 's1'];
  ctx.save();
  ctx.translate(x, y);
  if (o.kind === 'vessel') {
    // a tube seen end-on, its wall thickening and its bore closing up
    ctx.beginPath();
    ctx.arc(0, 3, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r * (1 - 0.5 * k), 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
    ctx.fill();
    ellipse(ctx, -r * 0.4, -r * 0.5, r * 0.24, r * 0.12, -0.5);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    for (let i = 0; i < Math.round(k * 4); i++) {
      const a = 0.6 + i * 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
      ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else if (o.kind === 'eye') {
    ctx.beginPath();
    ctx.arc(0, 3, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.glass, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, c.s6, 0.35 + 0.4 * k);
    ctx.fill();
    for (let i = 0; i < Math.round(k * 5); i++) {
      const a = i * 1.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
      ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
      ctx.strokeStyle = alpha(c.warning, 0.85);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (o.kind === 'kidney') {
    ctx.beginPath();
    ctx.moveTo(0, -r - 1);
    ctx.bezierCurveTo(r + 3, -r, r + 3, r * 0.4, 0, r + 3);
    ctx.bezierCurveTo(-r - 3, r * 0.4, -r - 3, -r, 0, -r - 1);
    ctx.closePath();
    ctx.fillStyle = darken(col, 0.32);
    ctx.fill();
    ctx.save();
    ctx.translate(0, -2);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r + 2, -r + 1, r + 2, r * 0.4, 0, r + 2);
    ctx.bezierCurveTo(-r - 2, r * 0.4, -r - 2, -r + 1, 0, -r);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ellipse(ctx, -r * 0.34, -r * 0.4, r * 0.26, r * 0.13, -0.4);
    ctx.fillStyle = lighten(col, 0.5);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < Math.round(k * 5); i++) {
      const a = 0.9 + i * 1.25;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.5, 3 + i * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.s6, 0.5);
      ctx.fill();
    }
  } else {
    // a nerve fibre: one strand that frays into a bundle as the damage grows
    ctx.beginPath();
    ctx.moveTo(-r - 3, 0);
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const spread = k * 9 * Math.sin(u * Math.PI);
      ctx.lineTo(-r + u * (r * 2), Math.sin(u * 7) * (1.5 + spread) * 0.5);
      ctx.lineTo(-r + u * (r * 2), Math.sin(u * 7) * (1.5 + spread) * 0.5 - spread);
    }
    ctx.lineTo(r + 3, 0);
    ctx.strokeStyle = darken(col, 0.3);
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.restore();
  if (k > 0.5) {
    // the face the organ wears once it is badly hurt
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * 5 - 3, y - 1);
      ctx.lineTo(x + s * 5 + 3, y + 5);
      ctx.moveTo(x + s * 5 + 3, y - 1);
      ctx.lineTo(x + s * 5 - 3, y + 5);
      ctx.strokeStyle = c.bgDeep;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }
}

/** A damage bar, filled to k, with the word the organ's own state would use. */
export function damageBar(ctx, c, x, y, w, k, o = {}) {
  const h = 11;
  rr(ctx, x, y - h / 2 + 2, w, h, h / 2);
  ctx.fillStyle = darken(c.bgSurface, 0.3);
  ctx.fill();
  rr(ctx, x, y - h / 2, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.22);
  ctx.fill();
  const fill = Math.max(0, Math.min(1, k)) * (w - 4);
  if (fill > 3) {
    rr(ctx, x + 2, y - h / 2 + 2, fill, h - 4, (h - 4) / 2);
    ctx.fillStyle = k > 0.6 ? c.bad : k > 0.3 ? c.warning : c.good;
    ctx.fill();
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = font(c, 800, 14);
  ctx.fillStyle = c.label;
  ctx.fillText(o.text ?? `${Math.round(k * 100)}%`, x + w + 42, y);
  ctx.textAlign = 'left';
}

/**
 * The body panel both scenes share: the gland on the left, the cell that has to
 * hear it on the right, the message crossing between, and three chips. Keeping
 * one layout here is what stops the two scenes drifting apart.
 * o: { title, col, gone, making, hear, taking, mood, ins, cellsLabel, hearLabel,
 *      insLabel, insBg, t }
 */
export function drawBodyPanel(ctx, c, box, o) {
  drawPanel(ctx, c, box, o.title ?? 'where it fails', { col: o.col });
  const artY = box.y + 76;
  const px = box.x + 70, cx = box.x + box.w - 60;
  const t = o.t ?? 0;
  const hear = o.hear ?? 1;
  drawPancreas(ctx, c, px, artY, 0.72, { gone: o.gone, making: o.making, t, label: null });
  drawCell(ctx, c, cx, artY, 0.72, {
    t, hear, taking: o.taking ?? (hear > 0.3 ? 0.85 : 0.1), mood: o.mood ?? (hear > 0.3 ? 'ok' : 'x'),
  });
  if ((o.ins ?? 0) > 1) drawMessage(ctx, c, px + 32, cx - 28, artY, Math.min(1, o.ins / 60), hear, t);
  pill(ctx, c, o.cellsLabel ?? (o.gone ? 'cells: none' : 'cells: shouting'), px, artY + 64, {
    bg: o.gone ? c.bad : c.warning, size: 14,
  });
  pill(ctx, c, o.hearLabel ?? (hear > 0.3 ? 'they hear' : 'no hearing'), cx, artY + 64, {
    bg: hear > 0.3 ? c.good : c.bad, size: 14,
  });
  pill(ctx, c, o.insLabel ?? '', box.x + box.w / 2, box.y + box.h - 16, { bg: o.insBg ?? c.bgSurface, size: 15 });
}
