/**
 * TwoCupsScene (preset: fever-labelled) - blk-l03-04-04-s04 (explain). One beat
 * per paragraph: the body as a two-thirds-full vessel of water, then the same
 * heat poured into oil and the fever line crossed, then the ledger of grips and
 * jiggle with the heat pouring into the grips, then the takeaway with a drop of
 * water as the character, and finally the same trick at planet scale - a coast
 * and a desert under one day's sun.
 *
 * Beats (splitSteps() counts 5):
 *   0 water  - a body is about two-thirds water; a lot of heat, a small rise.
 *   1 oil    - the same heat into oil's specific heat capacity: twice as fast. A
 *              sprint makes heat faster than sweat can catch up, so water ends
 *              it at 38.8 and oil passes the fever line (40.3). The race plays
 *              itself, and "Run it again" puts it back on the clock.
 *   2 grips  - the heat goes into the grips, not the jiggle: the bonds loosen and
 *              the sweat evaporates. Tokens pour into the grips bin.
 *   3 nail   - the takeaway, and a drop of water with a face; confetti.
 *   4 world  - one day over a coast and a desert, side by side.
 *
 * Canvas: fluid levels, a day arc, a bin filling - all continuous motion, so
 * canvas. Chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, drawShelf, drawFlame, outBack } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Body, BodyRun, CUP, BENCH_Y, activityById, drawTank, drawFeverLine, drawHeatChips, drawBodyJar,
  drawHeatArrow, drawDroplet, drawDrop, drawMolecule, drawBin, drawToken, drawCoast, drawDesert,
  drawThermometer, drawSun, drawMoon, drawCloud, drawSunPath, tempCol, heatLevel, simulate, SUN_W, BASE_C,
} from './TwoCupsKit.js';

const S_WATER = 0, S_OIL = 1, S_GRIP = 2, S_NAIL = 3, S_WORLD = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_OIL, dwellMs: null }],
  [{ idx: S_GRIP, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
  [{ idx: S_WORLD, dwellMs: null }],
];

// The oil beat races a sprint: the one activity that makes heat faster than
// sweat can carry it, so the fluid decides how high the short burst reaches.
const RACE = 'sprint';

// The evidence row on beat 0, from the model itself: two hours of cricket in
// water, sweating on. In, sweat, air and what is left add up, and what is left
// is the half degree.
const EVIDENCE = (() => {
  const a = activityById('cricket');
  const b = simulate('water', { activity: a.id, mins: a.mins, play: a.play });
  const mj = (j) => j / 1e6;
  return {
    inMJ: mj(b.inJ), sweatMJ: mj(b.sweatJ), dryMJ: mj(b.dryJ),
    leftMJ: mj(b.inJ - b.sweatJ - b.dryJ), rise: b.temp - BASE_C,
  };
})();

const SEQ_S = 8;        // the grips ledger pours for this long, then rests
const DAY_S = 10;       // one day on the world beat

export class TwoCupsSceneFeverLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy() - only the replays move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A body is a vessel about two-thirds full of water. A lot of heat goes in and very little of it moves the ' +
    'temperature: two hours of cricket leaves 0.04 MJ past the thermometer, and the reading only half a degree ' +
    'up, because the hotter you get the more you sweat. Pour the same heat into oil\'s specific heat capacity ' +
    'instead and the temperature climbs twice as fast: a short sprint, before the sweat catches up, takes water ' +
    'to 38.8 but oil past the 39 degree fever line to 40.3. The heat goes into the grips, not the jiggle: bonds loosen and ' +
    'sweat evaporates. That is why a body can run hot chemistry without cooking itself, and why a coast is ' +
    'gentle while a desert swings hard between noon and midnight.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Run it again' }];

  constructor(container, config) {
    super(container, config);
    this._you = new Body('water');
    this._sab = new Body('oil');
    this._run = null;
    this._read = { you: 37, sab: 37, at: 0 };
    this._gripT = 0;
    this._dayT = 0;
    this._verdictAge = -1;
    this._cheered = false;
  }

  // -- Beats ------------------------------------------------------------------

  enter(stage) {
    this._run = null;
    this._verdictAge = -1;
    this._gripT = 0;
    this._dayT = 0;
    this._cheered = false;
    this._read = { you: 37, sab: 37, at: 0 };
    // The two bodies belong to the oil race on S_OIL. Reset here so a mount that
    // arrives straight at a later beat is not carrying a run it never saw.
    this._you.reset('water', 'rest', true);
    this._sab.reset('oil', 'rest', true);
    if (stage === S_OIL) this._race();
  }

  /** The sprint race, from the top. The beat opens on it; so does "Run it again". */
  _race() {
    const a = activityById(RACE);
    this._read = { you: 37, sab: 37, at: 0 };
    this._verdictAge = -1;
    this._run = new BodyRun([this._you, this._sab], { activity: RACE, sweatOn: true, mins: a.mins, play: a.play });
  }

  // Beat 0 is a standing diagram: there is nothing on it to run again, so the
  // button is hidden there rather than left showing and doing nothing.
  isControlHidden() { return this.stage === S_WATER; }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (id !== 'again' || !this._guard(id)) return;
    if (this.stage === S_OIL) this._race();
    if (this.stage === S_GRIP) this._gripT = 0;
    if (this.stage === S_WORLD) this._dayT = 0;
    if (this.stage === S_NAIL) this._cheered = false;
    this.animateFor?.();
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------

  update(d) {
    if (this.stage === S_NAIL && !this._cheered) {
      this._cheered = true;
      this.celebrate(W / 2, 210);
    }
    if (this.stage === S_GRIP && this._gripT < SEQ_S) this._gripT = Math.min(SEQ_S, this._gripT + d);
    if (this.stage === S_WORLD && this._dayT < DAY_S) this._dayT = Math.min(DAY_S, this._dayT + d);
    if (this._run && this._run.busy) {
      this._run.step(d);
      if (!this._run.busy) this._verdictAge = 0;
      this._read = { you: this._you.temp, sab: this._sab.temp, at: this._run.real };
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  busy() {
    if (this._run && this._run.busy) return true;
    if (this.stage === S_GRIP) return this._gripT < SEQ_S;
    if (this.stage === S_WORLD) return this._dayT < DAY_S;
    return false;
  }

  // -- Drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    if (this.stage === S_WATER) this._water(ctx, c, t);
    else if (this.stage === S_OIL) this._oil(ctx, c, t);
    else if (this.stage === S_GRIP) this._grip(ctx, c, t);
    else if (this.stage === S_NAIL) this._nail(ctx, c, t);
    else this._world(ctx, c, t);
  }

  // Beat 0: the body as a vessel two-thirds full of water.
  _water(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 420);
    const heat = heatLevel(activityById('cricket'));
    drawKabir(ctx, c, 540, 418, 0.55, 'think', t);
    pill(ctx, c, 'Kabir', 540, 272, { bg: c.s4, size: 14 });

    for (let i = 0; i < 3; i++) {
      const y = 272 + i * 54;
      const wob = 1 + 0.08 * Math.sin(t * 4 + i);
      drawHeatArrow(ctx, c, 140, y, 100, wob);
    }
    pill(ctx, c, 'muscles: heat in', 16, 220, { bg: c.warning, size: 14, align: 'left' });

    // the sweat comes off him, not off the jar
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.4 + i * 0.2) % 1;
      drawDroplet(ctx, c, 508 + i * 17, 350 - u * 46, 1.4 + 0.7 * u, 0.95 * (1 - u));
    }
    pill(ctx, c, 'sweat: evaporating', 540, 228, { bg: c.glass, size: 14 });

    drawBodyJar(ctx, c, { x: 250, w: 200, y0: 200, y1: 410, t });
    pill(ctx, c, '37.0 \u00b0C', 250, 132, { bg: c.good, size: 22, display: true, ...(popAt(this.age, 0.2) || {}) });
    pill(ctx, c, 'two-thirds water', 250, 166, { bg: c.water, size: 14 });

    // The evidence: a great deal of heat, a very small rise. The row adds up, so
    // it names every sink the model has - 3.0 MJ in, 2.6 MJ of sweat (rising as
    // he warms), 0.4 MJ to the warm air, and the 0.04 MJ left in the body to be
    // the half degree. Numbers from EVIDENCE, so they follow the model.
    const E = EVIDENCE;
    let px = 118;
    for (const [text, bg] of [[`${E.inMJ.toFixed(1)} MJ in`, c.warning], [`${E.sweatMJ.toFixed(1)} MJ sweat`, c.glass],
      [`${E.dryMJ.toFixed(1)} MJ air`, c.labelMuted], [`${E.leftMJ.toFixed(2)} MJ left`, c.s6]]) {
      px += pill(ctx, c, text, px, 468, { bg, size: 15, align: 'left' }).w + 10;
    }
    pill(ctx, c, `+${E.rise.toFixed(1)} \u00b0C in 2 h`, 340, 500, { bg: c.s3, size: 15 });
  }

  // Beat 1: the same heat, but into oil's specific heat capacity.
  _oil(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, BENCH_Y);
    const a = activityById(RACE);
    const heat = heatLevel(a);
    const you = this._read.you;
    const sab = this._read.sab;
    const running = this.busy();

    drawTank(ctx, c, { x: CUP.you.x, fluid: 'water', temp: you, heat, sweat: 1, running, t });
    drawTank(ctx, c, { x: CUP.sab.x, fluid: 'oil', temp: sab, heat, sweat: 1, running, t: t + 3 });
    drawFeverLine(ctx, c, t);
    drawHeatChips(ctx, c, {
      inW: a.watts + SUN_W,
      sweatW: this._you.sweatW,
      sabSweatW: this._sab.sweatW,
      youFever: this._you.hitFever ? this._you.feverAt : null,
      sabFever: this._sab.hitFever ? this._sab.feverAt : null,
      sabName: 'oil',
      same: false,
    });

    pill(ctx, c, 'you', 16, 62, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'your water, swapped for oil', 664, 62, { bg: c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, `water: ${you.toFixed(1)} \u00b0C`, CUP.you.x, 132, { bg: tempCol(c, you), size: 20, display: true, ...(popAt(this.age, 0.15) || {}) });
    pill(ctx, c, `oil: ${sab.toFixed(1)} \u00b0C`, CUP.sab.x, 132, { bg: tempCol(c, sab), size: 20, display: true, ...(popAt(this.age, 0.15) || {}) });
    pill(ctx, c, 'water', CUP.you.x, 164, { bg: c.water, size: 14 });
    pill(ctx, c, 'oil', CUP.sab.x, 164, { bg: c.s2, size: 14 });
    pill(ctx, c, `${a.label} \u00b7 ${a.mins} min in ${a.play} s`, 16, 28, { bg: c.accent, size: 15, align: 'left' });

    if (running) {
      pill(ctx, c, 'same heat, watched', 664, 28, { bg: c.s2, size: 15, align: 'right' });
    } else {
      const q = popAt(this._verdictAge, 0.1);
      pill(ctx, c, 'oil: twice as fast', 664, 28, { bg: c.warning, size: 15, align: 'right', ...(q || {}) });
    }
    pill(ctx, c, `water: +${(you - 37).toFixed(1)} \u00b0C`, CUP.you.x, 466, { bg: c.good, size: 15 });
    pill(ctx, c, `oil: +${(sab - 37).toFixed(1)} \u00b0C`, CUP.sab.x, 466, { bg: c.bad, size: 15 });
  }

  // Beat 2: the ledger. The heat pours into the grips, not the jiggle.
  _grip(ctx, c, t) {
    drawWall(ctx, c);
    const g = this._gripT;
    const u = Math.min(1, g / SEQ_S);
    const G = { x: 70, y: 286, w: 250, h: 124 };
    const Jb = { x: 360, y: 286, w: 250, h: 124 };

    pill(ctx, c, 'the thermometer watches the jiggle bin', 16, 28, { bg: c.labelMuted, size: 14, align: 'left' });
    drawFlame(ctx, c, 340, 156, 1.05 + 0.14 * Math.sin(t * 9), t);
    pill(ctx, c, 'heat from the muscles', 340, 92, { bg: c.warning, size: 15 });

    // the two grip routes: bonds loosening, and sweat turning to vapour
    const loose = Math.min(1, g / 4);
    drawMolecule(ctx, c, 118, 196, 1.7, loose, t);
    drawMolecule(ctx, c, 250, 210, 1.7, loose * 0.8, t + 1.4);
    pill(ctx, c, 'bonds loosen', 178, 136, { bg: c.s1, size: 14 });
    const du = (g * 0.5) % 1;
    drawDroplet(ctx, c, 330, 240 - du * 100, 1.1 + 0.5 * du, 1 - du);
    pill(ctx, c, 'sweat goes off as vapour', 480, 136, { bg: c.glass, size: 14 });

    drawBin(ctx, c, G.x, G.y, G.w, G.h, 'grips', u * 0.86);
    drawBin(ctx, c, Jb.x, Jb.y, Jb.w, Jb.h, 'jiggle', u * 0.12);

    // the tokens: most of them into the grips, a few into the jiggle
    const N = 26;
    for (let i = 0; i < N; i++) {
      const st = (i / N) * 0.62;
      const k = Math.max(0, Math.min(1, (g - st) / 0.3));
      if (k <= 0) continue;
      const toGrips = i % 6 !== 0;
      const bin = toGrips ? G : Jb;
      const bx = bin.x + 18 + (i * 37) % (bin.w - 36);
      const rest = bin.y + 22 + ((i * 23) % 78);
      const e = outBack(k);
      const x = 340 + (bx - 340) * e;
      const y = k < 1 ? 168 + (bin.y + 6 - 168) * k : rest;
      drawToken(ctx, c, x, y, 6.5, toGrips ? c.s2 : c.accent, k * 4 + i);
    }

    pill(ctx, c, 'almost all of it', G.x + G.w / 2, 486, { bg: c.s2, size: 15, ...(popAt(this.age, 0.4) || {}) });
    pill(ctx, c, 'barely any', Jb.x + Jb.w / 2, 486, { bg: c.accent, size: 15, ...(popAt(this.age, 0.7) || {}) });
  }

  // Beat 3: the takeaway, with a drop of water for a character.
  _nail(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 424);
    drawBodyJar(ctx, c, { x: 250, w: 190, y0: 206, y1: 414, t });
    drawDrop(ctx, c, 470, 300, 1.15, t, 'happy');
    pill(ctx, c, 'water', 470, 372, { bg: c.water, size: 15 });
    drawKabir(ctx, c, 600, 422, 0.5, 'proud', t);
    pill(ctx, c, 'Kabir', 600, 340, { bg: c.s4, size: 14 });

    const q = popAt(this.age, 0.15);
    if (q) pill(ctx, c, 'water soaks up heat', 250, 132, { bg: c.water, size: 20, display: true, ...q });
    const q2 = popAt(this.age, 0.5);
    if (q2) pill(ctx, c, 'two-thirds of you', 250, 170, { bg: c.labelMuted, size: 15, ...q2 });
    const q3 = popAt(this.age, 0.9);
    if (q3) pill(ctx, c, 'run hot chemistry, never cook', 340, 468, { bg: c.good, size: 15, ...q3 });
  }

  // Beat 4: one day over a coast and a desert.
  _world(ctx, c, t) {
    drawWall(ctx, c);
    const u = this._dayT / DAY_S;
    const X0 = 96, X1 = 584, ARC_Y = 268, LIFT = 120;
    drawSunPath(ctx, c, X0, X1, ARC_Y, LIFT, c.s2);
    drawCloud(ctx, c, 170, 130, 0.9, 0.5);
    drawCloud(ctx, c, 470, 104, 0.7, 0.4);
    if (u < 0.72) {
      const k = u / 0.72;
      drawSun(ctx, c, X0 + k * (X1 - X0), ARC_Y - Math.sin(k * Math.PI) * LIFT, 26, t);
    } else {
      drawMoon(ctx, c, X0 + ((u - 0.72) / 0.28) * (X1 - X0), 132, 18);
      pill(ctx, c, 'night', 584, 92, { bg: c.labelMuted, size: 14, align: 'right' });
    }
    pill(ctx, c, 'one day', 16, 28, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'the oceans soak up summer', 664, 28, { bg: c.water, size: 15, align: 'right' });

    drawCoast(ctx, c, 60, 300, 250, t);
    drawDesert(ctx, c, 370, 300, 250, t);
    drawShelf(ctx, c, 8, 672, 360);

    const coastT = 22 + 8 * Math.sin(u * Math.PI);
    const desertT = 18 + 20 * Math.sin(u * Math.PI);
    // The desert reads 18 to 38, so it needs a wider scale than the coast's or
    // the column pegs at the top of the tube for most of the day. The swing it
    // draws is then about twice the coast's, which is the point of the beat.
    drawThermometer(ctx, c, 160, 374, 98, coastT, t, 16, 34, { w: 26, nums: [22, 26, 30] });
    drawThermometer(ctx, c, 470, 374, 98, desertT, t, 14, 42, { w: 26 });
    pill(ctx, c, 'coast: gentle', 185, 496, { bg: c.water, size: 15, ...(popAt(this.age, 0.3) || {}) });
    pill(ctx, c, 'desert: a much bigger swing', 495, 496, { bg: c.s2, size: 15, ...(popAt(this.age, 0.6) || {}) });

    if (this._dayT < DAY_S) pill(ctx, c, 'watch the day go', 340, 96, { bg: c.s2, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
