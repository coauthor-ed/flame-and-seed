/**
 * SparkACellScene - blk-l09-01-01-s03 (observe). Ajji's bench for "Spark a
 * cell": place the parts a beat at a time, run a hundred bench-hours, and read
 * the bench's own test - the inside stays different from the outside, and a
 * second copy of the bubble does too.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lens   - the Lens card: the parts as their own Books drew them, a hundred
 *              hours in seven seconds, and the bench's own test for alive.
 *   1 Wall   - the bilayer bubble alone. Run it: the inside levels in an hour.
 *   2 Coins  - add the enzymes and the ATP. The coins pile up and nothing spends
 *              them; the inside still levels.
 *   3 Fire   - add the staircase and turbine, sugar outside, and the pumps. The
 *              till fills, the inside is held out - and the machines still wear.
 *   4 Tape   - add a tape, a copyist, and a ribosome with its translators. The
 *              proteins are made, the tape is copied, a second bubble appears,
 *              and the bench says alive.
 *   5 Small  - every part is on the tray now. Take them away one at a time and
 *              find the fewest that still pass.
 *
 * Canvas: coins climbing a staircase, a bubble rising and sinking over the
 * valley floor, a copyist working along a tape, a ribosome taking beads in: all
 * of it is motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, darken, rr, ellipse, drawClockIcon } from '../shared/StoryKit.js';
import {
  Bench, Held, LAY, PARTS, FLOOR, MACH_MIN, FUEL_OPTIONS, PART_OPTIONS,
  bubbleY, bubble2Y, unlockedAt, setForBeat, minimalFor,
  drawBenchRoom, drawBasin, drawWallOf, drawInsideOf, drawPumpsIn, drawFire,
  drawTapeOn, drawRibo, drawTill, drawSupply, drawArrowBetween,
  drawBenchCard, drawBenchLog, drawVerdict, drawTray, trayHit,
  drawFaceOn, drawEnzyme, drawCoin,
} from './SparkKit.js';

const S_LENS = 0, S_WALL = 1, S_COINS = 2, S_FIRE = 3, S_TAPE = 4, S_SMALL = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_WALL, dwellMs: null }],
  [{ idx: S_COINS, dwellMs: null }],
  [{ idx: S_FIRE, dwellMs: null }],
  [{ idx: S_TAPE, dwellMs: null }],
  [{ idx: S_SMALL, dwellMs: null }],
];

/** The hint each beat shows until the learner has run that build. */
const HINTS = {
  [S_WALL]: 'run the hundred hours',
  [S_COINS]: 'run it, and watch the coins',
  [S_FIRE]: 'run it, and watch the inside',
  [S_TAPE]: 'run it: the bench decides',
  [S_SMALL]: 'the bench has all ten parts',
};

export class SparkACellScene extends StoryScene {
  static CONTINUOUS = false;      // a run, and the pops after it, are bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Ajji\'s bench for building a living cell. Place a wall and run a hundred hours: the inside levels within ' +
    'the hour and the bench fails. Add the enzymes and some ATP: the coins pile up and nothing spends them, so ' +
    'the inside still levels. Add the staircase and turbine with sugar outside, and the pumps: the till fills ' +
    'and the inside is held different from the outside, but the machines still wear out, because nothing is ' +
    'replacing them. Add a tape, a copyist, and a ribosome with its translators: proteins are made, the tape is ' +
    'copied at hour thirty, a second bubble appears, and the bench says alive. On the last beat every part is on ' +
    'the tray: take them away one at a time and find the fewest that still pass.';

  static CONTROLS = [
    { type: 'select', id: 'part', label: 'Part:', options: PART_OPTIONS },
    { type: 'button', id: 'put', label: 'Put it on / take it off' },
    { type: 'select', id: 'fuel', label: 'Outside:', options: FUEL_OPTIONS },
    { type: 'button', id: 'run', label: 'Run 100 hours' },
    { type: 'button', id: 'clear', label: 'Empty the bench' },
  ];

  constructor(container, config) {
    super(container, config);
    this._fuel = 'sugar';
    this._part = 'wall';
    this._bench = new Bench(setForBeat(S_WALL), this._fuel);
    this._trayRects = [];
    this._shown = new Held(0.55);
    this._verdictAge = -1;
    this._smallAge = -1;
    this._found = false;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { rr(g, x - 17, y - 11, 34, 22, 6); g.fillStyle = c.s1; g.fill(); },
        text: 'parts as their Books drew them' },
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt),
        text: 'a hundred hours in seven seconds' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.good; g.fill(); },
        text: 'alive is the bench\'s own test', sub: 'a sim\'s test, not a law' },
    ];
  }

  enter(stage) {
    this._fuel = 'sugar';
    this._bench = new Bench(stage === S_LENS ? setForBeat(S_WALL) : setForBeat(stage), this._fuel);
    this._shown.reset();
    this._verdictAge = -1;
    this._smallAge = -1;
    this._found = false;
  }

  // -- controls ---------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'fuel') return this.stage < S_FIRE;
    if (id === 'clear') return this.stage < S_SMALL;
    return false;
  }
  isControlDisabled() { return this._bench.on; }
  getControlValue(id) {
    if (id === 'part') return this._part;
    if (id === 'fuel') return this._fuel;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'part') { this._part = value; return; }
    if (id === 'fuel') {
      this._fuel = value;
      this._bench.fuel = value;
      this._bench.reset(this._bench.parts);
      this._shown.reset();
      this._verdictAge = -1;
      this._smallAge = -1;
    } else if (id === 'put') {
      this._toggle(this._part);
    } else if (id === 'run') {
      this._verdictAge = -1;
      this._smallAge = -1;
      this._found = false;
      this._bench.start();
    } else if (id === 'clear') {
      for (const p of [...this._bench.parts]) if (p !== 'wall') this._bench.take(p);
      this._shown.reset();
      this._verdictAge = -1;
      this._smallAge = -1;
      this._found = false;
    }
    this.requestUiUpdate?.();
  }

  _toggle(id) {
    if (id === 'wall' || this._bench.on) return;   // the wall is the bubble: it stays
    this._bench.flip(id);
    this._bench.verdict = null;
    this._shown.reset();
    this._verdictAge = -1;
    this._smallAge = -1;
    this._found = false;
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._bench.on) return;
    const hit = trayHit(this._trayRects, p);
    if (hit) this._toggle(hit);
  }

  // -- the frame ---------------------------------------------------------------------

  update(d) {
    this._shown.tick(d);
    const born = this._bench.step(d);
    if (born === 'copy') this.celebrate(LAY.b2.x, bubble2Y(0.5) - 30, 12);
    if (!this._bench.on && this._bench.verdict && this._verdictAge < 0) {
      this._verdictAge = 0;
      if (this._bench.pass) this.celebrate(LAY.verdict.x, LAY.verdict.y, 30);
      this._shown.reset();
      this.requestUiUpdate?.();
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._bench.smallest && !this._found) {
      this._found = true;
      this._smallAge = 0;
      this.celebrate(LAY.b1.x, LAY.basin.floor - 150, 26);
      this.celebrate(LAY.verdict.x, LAY.verdict.y, 20);
    }
    if (this._smallAge >= 0) this._smallAge += d;
  }

  busy() {
    return this._bench.on
      || (this._verdictAge >= 0 && this._verdictAge < 0.9)
      || (this._smallAge >= 0 && this._smallAge < 0.9);
  }

  // -- the picture ---------------------------------------------------------------------

  draw(ctx, c, t) {
    const b = this._bench;
    const P = b.parts;
    const in1 = b.inside;
    const y1 = bubbleY(in1);
    const in2 = b.second ? b.second.inside : 0;
    const y2 = bubble2Y(in2);

    drawBenchRoom(ctx, c);
    drawBasin(ctx, c, t);
    shadowOn(ctx, c, LAY.b2.x, LAY.basin.floor, in2, LAY.b2.r);
    shadowOn(ctx, c, LAY.b1.x, LAY.basin.floor, in1, LAY.b1.r);

    if (b.second) {
      drawWallOf(ctx, c, { x: LAY.b2.x, y: y2, r: LAY.b2.r, t, on: P.has('wall'), small: true });
      drawInsideOf(ctx, c, { x: LAY.b2.x, y: y2, r: LAY.b2.r - 9, t, h: in2, seed: 21, small: true });
      drawFaceOn(ctx, c, LAY.b2.x, y2 - 12, 14, in2 > FLOOR ? 'full' : 'grip', t);
      pill(ctx, c, 'the copy', LAY.b2.x, y2 - LAY.b2.r - 20, { bg: in2 > FLOOR ? c.good : c.bad, size: 13 });
    }

    const on = P.has('wall');
    drawWallOf(ctx, c, { x: LAY.b1.x, y: y1, r: LAY.b1.r, t, on });
    drawInsideOf(ctx, c, { x: LAY.b1.x, y: y1, r: LAY.b1.r - 11, t, h: in1, seed: 7 });
    this._drawInside(ctx, c, t, b, y1, in1);
    drawPumpsIn(ctx, c, { x: LAY.b1.x, y: y1, r: LAY.b1.r - 3, t, on: b.pumped, n: 3 });
    drawFaceOn(ctx, c, LAY.b1.x, y1 - 28, 22, in1 > FLOOR ? 'full' : 'grip', t);
    if (P.has('recep')) this._drawSenses(ctx, c, t, y1, in1);

    drawSupply(ctx, c, { x: LAY.supply.x, y: LAY.supply.y, fuel: this._fuel, t });
    drawArrowBetween(ctx, c, LAY.supply.x + 22, LAY.supply.y, LAY.b1.x - LAY.b1.r - 6, y1 + 10,
      alpha(c.warning, 0.75));
    drawTill(ctx, c, LAY.till.x, LAY.till.y, b.pileN);

    this._drawReadouts(ctx, c, b);

    if (this.stage === S_LENS) return;

    pill(ctx, c, `${b.parts.size} of ${PARTS.length} parts`, 26, LAY.head, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, b.hourText(), 664, LAY.head, {
      bg: b.on ? c.warning : c.bgSurface, size: 14, align: 'right', ink: b.on ? c.bgDeep : c.labelMuted,
    });

    if (b.verdict) {
      drawVerdict(ctx, c, {
        x: LAY.verdict.x, y: LAY.verdict.y, pass: b.pass,
        text: b.pass ? 'alive: the bench says so' : b.verdict.why,
        pop: popAt(this._verdictAge, 0.1), t,
      });
    } else {
      pill(ctx, c, HINTS[this.stage] ?? 'run it', LAY.verdict.x, LAY.verdict.y, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }

    if (this._smallAge >= 0) {
      const pop = popAt(this._smallAge, 0.15);
      if (pop) {
        pill(ctx, c, `the fewest that pass: ${minimalFor(this._fuel).size} parts`, 196, 116, {
          bg: c.good, size: 15, display: true, ...pop,
        });
      }
    }

    this._trayRects = drawTray(ctx, c, { parts: P, locked: lockedFor(this.stage), t, age: this.age });
    pill(ctx, c, 'the parts bench', 26, LAY.tray.titleY, {
      bg: c.bgSurface, size: 13, ink: c.labelMuted, align: 'left',
    });
    if (this.stage === S_SMALL) {
      pill(ctx, c, 'tap a part to take it away', 664, LAY.tray.titleY, {
        bg: c.accent, size: 14, align: 'right', scale: 1 + 0.03 * Math.sin(t * 4),
      });
    }
  }

  /**
   * Everything the learner has placed inside the bubble, in fixed slots: the
   * face at the top, the tape and the ribosome on the right and the lower left,
   * the fire's staircase along the bottom, the enzymes loose between them.
   */
  _drawInside(ctx, c, t, b, y, inside) {
    const P = b.parts;
    const x = LAY.b1.x;
    if (P.has('fire')) {
      const on = P.has('enz') && !b.starved;
      drawFire(ctx, c, { x: x - 16, y: y + 12, s: 0.8, t, on });
      if (on) {
        // a coin riding each tread, and one coming off the last wheel
        const s = 0.8, dx = 13 * s, dy = 8 * s;
        for (let k = 0; k < 3; k++) {
          drawCoin(ctx, c, x - 16 + (k + 0.5) * dx, y + 12 + k * dy - 6 * s - 3 - 1.4 * Math.sin(t * 6 + k), 5.2 * s);
        }
      }
    }
    if (P.has('tape')) {
      drawTapeOn(ctx, c, x + 34, y - 24, y + 24, 10, b.copying && !b.starved, t);
    }
    if (P.has('ribo')) {
      drawRibo(ctx, c, x - 32, y + 26, 0.85, t, b.building);
    }
    if (P.has('enz')) {
      drawEnzyme(ctx, c, x - 36, y - 2, 8, 0, t, 0);
      drawEnzyme(ctx, c, x + 26, y + 40, 7, 0, t, 1);
    }
    void inside;
  }

  /** The receptors standing in the wall, with a signal arriving at each. */
  _drawSenses(ctx, c, t, y, inside) {
    const x = LAY.b1.x;
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI * 0.86 + i * 0.52;
      const px = x + Math.cos(a) * (LAY.b1.r - 5), py = y + Math.sin(a) * (LAY.b1.r - 5);
      rr(ctx, px - 4, py - 5, 8, 12, 3);
      ctx.fillStyle = darken(c.waste, 0.35);
      ctx.fill();
      rr(ctx, px - 4, py - 8, 8, 12, 3);
      ctx.fillStyle = c.waste;
      ctx.fill();
      if (inside > FLOOR) {
        const u = (t * 0.5 + i * 0.33) % 1;
        ellipse(ctx, px - Math.cos(a) * 13 * u, py - Math.sin(a) * 13 * u, 3, 3);
        ctx.fillStyle = alpha(c.warning, 0.85 * (1 - u));
        ctx.fill();
      }
    }
  }

  _drawReadouts(ctx, c, b) {
    // The live numbers are held and refreshed, never redrawn every frame (S12.3).
    const s = this._shown;
    for (const r of b.rows()) s.set(r.key, r.text);
    const rows = b.rows().map((r) => ({ ...r, text: s.get(r.key) }));
    rows[0].col = b.inside > FLOOR ? c.s1 : c.bad;
    rows[1].col = b.rateShown >= 0 ? c.good : c.bad;
    rows[2].col = b.made > 0 ? c.s4 : c.labelMuted;
    rows[3].col = b.tapes >= 2 ? c.s5 : c.labelMuted;
    rows[4].col = b.second && b.second.inside > FLOOR ? c.good : c.labelMuted;
    rows[5].col = b.mach > MACH_MIN ? c.s3 : c.bad;
    rows[6].col = b.missing() ? c.warning : c.labelMuted;
    drawBenchCard(ctx, c, { x: LAY.card.x, y: LAY.card.y, w: LAY.card.w, rows, title: 'the bench reads' });
    drawBenchLog(ctx, c, { x: LAY.log.x, y: LAY.log.y, w: LAY.log.w, rows: b.log, title: "the bench's notes" });
  }
}

/** A soft shadow on the valley floor under a bubble h of the way up. */
function shadowOn(ctx, c, x, floor, h, r) {
  const k = Math.max(0.15, 1 - h * 0.45);
  ellipse(ctx, x, floor + 2, r * (0.7 + 0.3 * k), r * 0.14 * k);
  ctx.fillStyle = alpha(c.bgDeep, 0.45 * k);
  ctx.fill();
}

/** Which parts the tray has not met yet, on a given beat. */
function lockedFor(stage) {
  const on = unlockedAt(stage);
  return PARTS.map((p) => p.id).filter((id) => !on.includes(id));
}
