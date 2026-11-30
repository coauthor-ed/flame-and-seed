/**
 * AntTrailScene-no-fade - the colony and the maize panel with the eraser taken
 * away. Attached to blk-l07-04-04-s02 (observe) and blk-l07-04-04-s03 (what-if),
 * which have different beat counts, so the two slides run off BEAT_MAPS.
 *
 * Beats (s02, the observe slide, splitSteps() counts 4):
 *   0 Lens card  - evaporation and spreading set to zero, the plume held, and
 *                  the trail drawn as a colour nobody can see in life.
 *   1 Make a trail - Run until a trail has formed, then move the food. Nothing
 *                  happens until the learner does it.
 *   2 The hour   - run the hour; read the ants on the old trail, the ants at the
 *                  new food, and the colony fed.
 *   3 The panel  - wound plant A once, let the plume stay, run a week, and read
 *                  plant B's defences and its growth.
 *
 * Beats (s03, the what-if slide, STEP ids setup / run / nails):
 *   0 setup - the colony is already out on a trail to a heap that is not there.
 *             Every control is hidden; the question and the two guesses are on
 *             the canvas, so the learner commits before the dial unlocks.
 *   1 run   - the evaporation dial, the hour, and then the panel's week.
 *   2 nails - the plant result stays, the dial stays live, and the two takeaway
 *             chips pop in.
 *
 * Canvas: a pheromone field, forty-four ants walking it, a heap that slides
 * across the floor, and three maize seedlings in pots. Chips only, never a
 * sentence: the why is in the slide's own markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, mix, drawWall, drawShelf } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Colony, PlantPanel, NEST, FOOD_OLD, FOOD_NEW, floorX, floorY,
  WATCH_S, POTS, BENCH_Y, PLANT_H,
  drawFloor, drawNest, drawFood, drawTag, chipRow,
} from './AntTrailKit.js';

// Stages. The two maps carry their own ids, so the what-if's setup beat is not
// the observe slide's Lens beat.
const S_LENS = 0, S_TRAIL = 1, S_WATCH = 2, S_PLANT = 3;
const S_SETUP = 4, S_RUN = 5, S_NAILS = 6;

// The observe slide's map. Named BEAT_STEP_MAP so the kit's beat-check can count
// it statically; the what-if's own map is picked by beat count at run time.
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TRAIL, dwellMs: null }],
  [{ idx: S_WATCH, dwellMs: null }],
  [{ idx: S_PLANT, dwellMs: null }],
];
const BEAT_MAPS_WHATIF = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const READ_Y = 70;
const PHASE_Y = 106;
const BAR_Y = 116;
const ASK_Y = 458;
const FOOT_Y = 500;

export class AntTrailSceneNoFade extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 4: BEAT_STEP_MAP, 3: BEAT_MAPS_WHATIF };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A colony of ants on a floor with the eraser taken off their trail. Run the colony until a trail has formed, ' +
    'move the food, then run an hour. With evaporation at zero the old trail keeps every ant that joined it: ' +
    'about 30 of the 44 go on walking it to the bare floor and back, one or two reach the new food, and the colony ' +
    'ends the hour about 11 percent fed. Turn evaporation on and the trail fades inside the hour, the ants come ' +
    'off it, the new food is found, and the colony ends about 40 percent fed. On the plant panel a wounded maize ' +
    'plant sends up a plume that never disperses: its neighbour keeps its defences on all week, makes bitter ' +
    'chemicals it does not need, and grows half as much as the screened plant, which is warned by nothing.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Evaporation: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Evaporation: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run' },
    { type: 'button', id: 'move', label: 'Move the food' },
    { type: 'button', id: 'plant', label: 'Plant panel' },
    { type: 'button', id: 'floor', label: 'Ant floor' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';                 // read by the host to light the active dial button
    this._colony = new Colony();
    this._pots = new PlantPanel();
    this._panelOn = 'floor';
    this._pred = null;
    this._dialled = false;
    this._verdict = null;
    this._verdictAge = -1;
    this._readT = 0;
    this._switchT = 0;
    this._plantQueued = false;
    this._shown = { old: '0', nw: '0', fed: '0%', fedPct: ' of best', min: '0 min', strong: '0%' };
  }

  /** True when the eraser is put back, i.e. the real world. */
  get erasing() { return this.mode === 'on'; }

  // -- Beats ---------------------------------------------------------------------

  enter(stage) {
    // both models stop first: a stage that shows one panel must not leave the
    // other one running in the background
    this._colony.running = false;
    this._pots.running = false;
    this._colony.setFade(this.erasing);
    this._pots.setFade(this.erasing);
    this._verdict = null;
    this._verdictAge = -1;
    this._readT = 0;
    this._switchT = 0;
    this._plantQueued = false;
    this._panelOn = 'floor';
    if (stage === S_LENS) {
      this._colony.prepare('fresh');
      this._colony.watch(WATCH_S);
    } else if (stage === S_TRAIL) {
      this._colony.prepare('fresh');
    } else if (stage === S_WATCH) {
      this._colony.prepare('moved');
      this._colony.watch(WATCH_S);
    } else if (stage === S_SETUP) {
      this._pred = null;
      this._dialled = false;
      this._colony.prepare('moved');
      this._colony.watch(WATCH_S);
    } else if (stage === S_RUN) {
      this._colony.prepare('moved');
      this._colony.run();
    } else if (stage === S_NAILS) {
      this._panelOn = 'plant';
      this._colony.prepare('starved');
      this._pots.prepare('done');
      this._verdict = { on: this.erasing, plant: true, nails: true };
      this._verdictAge = 0;
    } else if (stage === S_PLANT) {
      this._panelOn = 'plant';
      // the floor is not on screen here, but its model still feeds isControlDisabled()
      // and the readout chips, so it is reset like every other beat's
      this._colony.prepare('fresh');
      this._pots.prepare('fresh');
    }
    this._refresh();
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y - 6, 9, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x - 5, y + 7, 6, 0, Math.PI * 2); g.fillStyle = alpha(c.s2, 0.7); g.fill();
        },
        text: 'evaporation and spreading: zero',
        sub: 'no real pheromone manages that',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 3; i++) {
            g.beginPath(); g.arc(x - 7 + i * 7, y - 5 + i * 5, 3.4, 0, Math.PI * 2);
            g.fillStyle = i === 1 ? c.s6 : alpha(c.s6, 0.6); g.fill();
          }
        },
        text: 'the plume never disperses',
        sub: 'a real one is gone in 30 s of wind',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 15, y - 10, 30, 20, 6);
          g.fillStyle = mix(c.bgDeep, c.s2, 0.55); g.fill();
          for (const [dx, dy] of [[-7, -3], [1, 4], [8, -2]]) {
            g.beginPath(); g.arc(x + dx, y + dy, 2.6, 0, Math.PI * 2);
            g.fillStyle = c.s2; g.fill();
          }
        },
        text: 'the trail is drawn as a colour',
        sub: 'invisible in life',
      },
    ];
  }

  // -- Controls -------------------------------------------------------------------

  _canMove() {
    return this.stage === S_TRAIL && this._panelOn === 'floor' && !this._colony.moved
      && !this._colony.running && this._colony.phase === 'find';
  }

  isControlHidden(id) {
    if (id === 'off' || id === 'on' || id === 'run') return this.stage === S_LENS || this.stage === S_SETUP;
    if (id === 'move') return !this._canMove();
    if (id === 'plant') return this._panelOn === 'plant' || this.stage === S_LENS || this.stage === S_SETUP;
    if (id === 'floor') return this._panelOn === 'floor' || this.stage === S_LENS;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'plant' || id === 'floor') return false;
    if (this._panelOn === 'plant') return this._pots.running;
    // a watch is the colony breathing, not a run: Run must still answer
    return this._colony.inRun || this._pots.running;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._turn();
    } else if (id === 'run') {
      if (this._panelOn === 'plant') this._pots.run();
      else {
        if (this.stage === S_TRAIL) this._colony.prepare('fresh');
        this._colony.run();
      }
    } else if (id === 'move') {
      this._colony.moveFood();
    } else if (id === 'plant') {
      this._panelOn = 'plant';
      this._plantQueued = true;
      this._switchT = 0;
    } else if (id === 'floor') {
      this._panelOn = 'floor';
    }
    this._refresh();
    this.requestUiUpdate?.();
  }

  /** The dial: the same floor and the same pots, with the eraser put back or not. */
  _turn() {
    this._colony.running = false;
    this._pots.running = false;
    this._colony.setFade(this.erasing);
    this._pots.setFade(this.erasing);
    this._verdict = null;
    this._verdictAge = -1;
    this._switchT = 0;
    this._plantQueued = false;
    if (this._panelOn === 'plant') {
      this._pots.prepare('fresh');
      this._pots.wound();
    } else if (this.stage === S_RUN) {
      this._colony.prepare('moved');
      this._colony.run();
    } else if (this.stage === S_WATCH || this.stage === S_SETUP) {
      this._colony.prepare('moved');
      this._colony.watch(WATCH_S);
    } else {
      this._colony.prepare('fresh');
      this._colony.watch(WATCH_S);
    }
    this._refresh();
  }

  // -- Pointer: the heap, the two guesses, and plant A -----------------------------

  pointerUp(p) {
    if (this._panelOn === 'plant') {
      if (this._pots.bitten || this._pots.running) return;
      if (Math.abs(p.x - POTS.a) < 80 && p.y > BENCH_Y - PLANT_H - 30 && p.y < BENCH_Y + 16) {
        this._pots.wound();
        this._refresh();
        this.requestUiUpdate?.();
      }
      return;
    }
    if (this.stage === S_SETUP) {
      if (this._pred || Math.abs(p.y - FOOT_Y) > 22) return;
      if (Math.abs(p.x - 250) < 100) this._pred = 'yes';
      else if (Math.abs(p.x - 470) < 110) this._pred = 'no';
      else return;
      this._refresh();
      this.requestUiUpdate?.();
      return;
    }
    if (this._canMove() && Math.hypot(p.x - floorX(FOOD_OLD.cx), p.y - floorY(FOOD_OLD.cy)) < 46) {
      this._colony.moveFood();
      this._refresh();
      this.requestUiUpdate?.();
    }
  }

  // -- Model ----------------------------------------------------------------------

  busy() {
    // the hand-over from the floor to the pots is part of the run
    return this._colony.running || this._pots.running || this._switchT > 0;
  }

  update(d) {
    const ended = this._colony.step(d);
    if (ended === 'hour') {
      // the what-if's run beat reads the floor's result, then goes on to the pots
      this._settle();
      if (this.stage === S_RUN && this._panelOn === 'floor' && !this._plantQueued) {
        this._plantQueued = true;
        this._switchT = 3.2;
      }
    }
    if (this._switchT > 0) {
      this._switchT -= d;
      if (this._switchT <= 0) {
        this._panelOn = 'plant';
        this._pots.prepare('fresh');
        this._pots.wound();
        this._verdict = null;
        this._verdictAge = -1;
        this.requestUiUpdate?.();
      }
    }
    const pe = this._pots.step(d);
    if (pe === 'bitten' && this.stage === S_RUN) this._pots.run();
    if (pe === 'week') this._settle();
    if (this._verdictAge >= 0) this._verdictAge += d;
    this._readT += d;
    if (this._readT > 1) { this._readT = 0; this._refresh(); }
  }

  /** The hour, or the week, is over: read the result out and mark it. */
  _settle() {
    if (this._verdict) return;
    const plant = this._panelOn === 'plant';
    this._verdict = plant
      ? { on: this.erasing, plant: true }
      : {
        on: this.erasing,
        plant: false,
        fed: `${Math.round(this._colony.fed * 100)}%`,
        nw: `${this._colony.atNew}`,
        strong: `${Math.round(this._colony.trailStrength() * 100)}%`,
      };
    this._verdictAge = 0;
    if (this.erasing) this.celebrate(plant ? POTS.b : 330, plant ? 320 : 250, 26);
    this._refresh();
    this.requestUiUpdate?.();
  }

  _refresh() {
    const k = this._colony;
    this._shown.old = `${k.onOld}`;
    this._shown.nw = `${k.atNew}`;
    this._shown.fed = `${Math.round(k.fed * 100)}%`;
    this._shown.min = `${Math.min(60, Math.round(k.hourK * 60))} min`;
    this._shown.strong = `${Math.round(k.trailStrength() * 100)}%`;
  }

  // -- Draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    // Before the host names the beat there is nothing to label: BEAT_STEP_MAP
    // points at the observe slide's first stage, which is not the what-if's.
    drawWall(ctx, c);
    if (this.beatCount == null) {
      if (this._panelOn === 'plant') this._pots.draw(ctx, c, t);
      else this._colony.drawAnts(ctx, c);
      return;
    }
    if (this._panelOn === 'plant') this._drawPlants(ctx, c, t);
    else this._drawFloor(ctx, c, t);
  }

  _drawFloor(ctx, c, t) {
    const k = this._colony;
    drawFloor(ctx, c);
    k.drawField(ctx, c);
    drawFood(ctx, c, k.oldFood, k.moved ? 0 : k.amount);
    drawNest(ctx, c);
    drawFood(ctx, c, k.food, k.amount);
    if (k.moved) this._drawMoved(ctx, c);
    k.drawAnts(ctx, c);
    this._drawFloorChips(ctx, c, t);
  }

  /** The dashed hop from the heap's old place to its new one. */
  _drawMoved(ctx, c) {
    const x0 = floorX(FOOD_OLD.cx), y0 = floorY(FOOD_OLD.cy);
    const x1 = floorX(FOOD_NEW.cx), y1 = floorY(FOOD_NEW.cy);
    const mx = (x0 + x1) / 2 + 52, my = (y0 + y1) / 2;
    ctx.save();
    ctx.strokeStyle = alpha(c.s2, 0.9);
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(x0, y0 - 30);
    ctx.quadraticCurveTo(mx, my, x1, y1 - 30);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(x1, y1 - 30);
    ctx.rotate(Math.atan2(y1 - 30 - my, x1 - mx));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-14, -8);
    ctx.lineTo(-14, 8);
    ctx.closePath();
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.restore();
  }

  _drawFloorChips(ctx, c, t) {
    const k = this._colony;
    pill(ctx, c, this._title(), 26, 34, { bg: c.s5, size: 15, align: 'left' });
    // The predict beat asks a question the three readout chips would answer, so
    // it shows the question's marks instead: the run has not happened yet.
    const ask = this.stage === S_SETUP;
    chipRow(ctx, c, ask ? [
      { text: 'on the old trail: -', bg: c.labelMuted },
      { text: 'old trail strength: -', bg: c.labelMuted },
      { text: 'fed: -', bg: c.labelMuted },
    ] : [
      { text: `on the old trail: ${this._shown.old}`, bg: c.s1 },
      { text: `old trail strength: ${this._shown.strong}`, bg: c.s4 },
      { text: `fed: ${this._shown.fed}${this._shown.fedPct}`, bg: this._fedBg(c) },
    ], 26, READ_Y);
    pill(ctx, c, this._phaseChip(), 26, PHASE_Y, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, this.erasing ? 'evaporation: real' : 'evaporation: zero', 654, PHASE_Y,
      { bg: this.erasing ? c.good : c.warning, size: 15, align: 'right' });
    if (k.moved) this._drawHourBar(ctx, c);

    drawTag(ctx, c, 'the nest', floorX(NEST.cx), 436, floorX(NEST.cx), floorY(NEST.cy) + 20, c.s5, this.age, 0.1, 'center');
    if (k.moved) {
      drawTag(ctx, c, 'bare floor', floorX(FOOD_OLD.cx), floorY(FOOD_OLD.cy) - 46, floorX(FOOD_OLD.cx), floorY(FOOD_OLD.cy) - 26, c.labelMuted, this.age, 0.2, 'center');
      drawTag(ctx, c, 'the new food', floorX(FOOD_NEW.cx) - 92, floorY(FOOD_NEW.cy) - 48, floorX(FOOD_NEW.cx) - 28, floorY(FOOD_NEW.cy) - 24, c.s2, this.age, 0.45, 'right');
    } else {
      drawTag(ctx, c, 'the food', floorX(FOOD_OLD.cx), floorY(FOOD_OLD.cy) - 46, floorX(FOOD_OLD.cx), floorY(FOOD_OLD.cy) - 26, c.s2, this.age, 0.2, 'center');
    }
    if (k.moved) {
      pill(ctx, c, 'food moved', (floorX(FOOD_OLD.cx) + floorX(FOOD_NEW.cx)) / 2 + 52, (floorY(FOOD_OLD.cy) + floorY(FOOD_NEW.cy)) / 2 - 34,
        { bg: c.warning, size: 14, ...(popAt(this.age, 0.6) || {}) });
    }
    this._drawFoot(ctx, c, t);
  }

  _drawHourBar(ctx, c) {
    const k = this._colony;
    const x = 268, w = 144;
    rr(ctx, x, BAR_Y, w, 8, 4);
    ctx.fillStyle = alpha(c.bgDeep, 0.6);
    ctx.fill();
    const kk = k.phase === 'hour' ? k.hourK : 0;
    if (kk > 0.01) {
      rr(ctx, x, BAR_Y, Math.max(6, w * kk), 8, 4);
      ctx.fillStyle = mix(c.bgSurface, c.s1, 0.8);
      ctx.fill();
    }
  }

  _fedBg(c) {
    const v = this._colony.fed;
    if (v >= 0.5) return c.s3;
    return v >= 0.2 ? c.warning : c.bad;
  }

  _title() {
    if (this.stage === S_LENS) return 'the colony, from above';
    if (this.stage === S_TRAIL) return 'the first trail';
    if (this.stage === S_WATCH) return 'one hour on the floor';
    if (this.stage === S_SETUP) return 'a trail to nowhere';
    return 'the same floor, the eraser back';
  }

  _phaseChip() {
    const k = this._colony;
    if (k.phase === 'find') return 'the colony is searching';
    if (k.phase === 'move') return 'the food moves';
    if (k.phase === 'hour') return k.running ? `one hour: ${this._shown.min}` : 'the hour is done';
    if (k.moved) return 'the food has moved';
    if (k.running) return 'out on the floor';
    return this.stage === S_TRAIL ? 'the colony is at the nest' : 'a trail has formed';
  }

  /** The bottom row: what to do next, or what the run showed. */
  _drawFoot(ctx, c, t) {
    const k = this._colony;
    if (this.stage === S_SETUP) {
      drawKabir(ctx, c, 92, 217, 0.5, 'think', t);
      pill(ctx, c, 'they cannot forget', 196, 274, { bg: c.warning, size: 14, align: 'left' });
      pill(ctx, c, this._pred
        ? (this._pred === 'yes' ? 'your guess: they find it' : 'your guess: they walk in circles')
        : 'when the food moves, do the ants find it?', 340, ASK_Y,
      { bg: this._pred ? c.good : c.warning, size: 15, scale: this._pred ? 1 : 1 + 0.04 * Math.sin(t * 4), ...(popAt(this.age, 0.3) || {}) });
      pill(ctx, c, 'yes, they find it', 250, FOOT_Y, { bg: this._pred === 'yes' ? c.good : c.accent, size: 15 });
      pill(ctx, c, 'no, they walk in circles', 470, FOOT_Y, { bg: this._pred === 'no' ? c.good : c.accent, size: 15 });
      return;
    }
    if (this._verdict && !this._verdict.plant) {
      const v = this._verdict;
      chipRow(ctx, c, [
        { text: v.on ? `the trail fades to ${v.strong}` : `the old trail holds at ${v.strong}`, bg: v.on ? c.good : c.bad, size: 15, pop: popAt(Math.max(0, this._verdictAge), 0.1) },
        { text: v.on ? 'the colony moves house' : 'a loop to nothing', bg: v.on ? c.s2 : c.labelMuted, size: 14, pop: popAt(this._verdictAge, 0.7) },
        { text: v.on ? `fed ${v.fed}` : `${v.nw} ants find it`, bg: v.on ? c.s3 : c.warning, size: 14, pop: popAt(this._verdictAge, 0.9) },
      ], 26, FOOT_Y);
      if (v.on && this._pred) {
        const right = (this._pred === 'yes') === v.on;
        pill(ctx, c, right ? 'your guess: right' : 'your guess: the other way', 340, ASK_Y,
          { bg: right ? c.good : c.bad, size: 15, ...(popAt(this._verdictAge, 1.1) || {}) });
      }
      return;
    }
    if (this.stage === S_TRAIL) {
      if (!k.moved && !k.running) {
        pill(ctx, c, 'now move the food', 340, FOOT_Y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5), ...(popAt(this.age, 0.2) || {}) });
      } else if (k.phase === 'find') {
        pill(ctx, c, 'a trail is forming', 340, FOOT_Y, { bg: c.s5, size: 15, ...(popAt(this.age, 0.2) || {}) });
      } else {
        pill(ctx, c, 'the heap is empty now', 340, FOOT_Y, { bg: c.s1, size: 15, ...(popAt(this.age, 0.2) || {}) });
      }
      return;
    }
    if (this.stage === S_WATCH && !k.running && !this._verdict) {
      pill(ctx, c, 'run the hour', 340, FOOT_Y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5), ...(popAt(this.age, 0.2) || {}) });
    }
  }

  // -- The plant panel --------------------------------------------------------------

  _drawPlants(ctx, c, t) {
    const p = this._pots;
    drawShelf(ctx, c, 20, 660, BENCH_Y + 2);
    p.draw(ctx, c, t);
    pill(ctx, c, 'the maize panel', 26, 34, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, this.erasing ? 'the plume disperses' : 'the plume never disperses', 654, 34,
      { bg: this.erasing ? c.good : c.warning, size: 15, align: 'right' });
    chipRow(ctx, c, [
      { text: p.dayLabel(), bg: c.s4 },
      { text: `B defences: ${p.defLabel()}`, bg: p.defLabel() === 'on' ? c.s3 : c.labelMuted },
      { text: `B growth: ${p.growthLabel()}`, bg: c.s1 },
      { text: `bitter: ${p.drops()}`, bg: p.drops() > 3 ? c.warning : c.labelMuted },
    ], 26, READ_Y);
    const tags = [['a', 'wounded A', c.warning], ['b', 'plant B', c.s3], ['c', 'screened C', c.glass]];
    tags.forEach(([key, text, col], i) => {
      pill(ctx, c, text, POTS[key], 112, { bg: col, size: 15, ...(popAt(this.age, 0.15 + i * 0.12) || {}) });
    });
    if (!p.bitten) {
      pill(ctx, c, 'tap plant A to wound it', 340, FOOT_Y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5), ...(popAt(this.age, 0.3) || {}) });
      return;
    }
    // nothing else competes for the foot row on this panel
    if (p.running) {
      pill(ctx, c, p.phase === 'week' ? 'a week on the pots' : 'the caterpillar bites', 340, FOOT_Y,
        { bg: c.s5, size: 15, ...(popAt(this.age, 0.2) || {}) });
      return;
    }
    if (this._verdict && this._verdict.plant) {
      const v = this._verdict;
      if (v.nails) {
        pill(ctx, c, 'fades: can be updated', 236, FOOT_Y,
          { bg: c.s2, size: 15, ...(popAt(this._verdictAge, 0.3) || {}) });
        pill(ctx, c, 'never: stuck on once', 462, FOOT_Y,
          { bg: c.warning, size: 15, ...(popAt(this._verdictAge, 0.8) || {}) });
        return;
      }
      const p2 = popAt(Math.max(0, this._verdictAge), 0.1);
      const a2 = popAt(this._verdictAge, 0.7);
      const a3 = popAt(this._verdictAge, 0.9);
      chipRow(ctx, c, [
        { text: v.on ? 'the plume went: B grows 0.9x' : 'a warning that never ends', bg: v.on ? c.good : c.bad, size: 15, pop: p2 },
        { text: v.on ? 'defences: on, then off' : 'defences: all week', bg: v.on ? c.s2 : c.warning, pop: a2 },
        { text: v.on ? 'bitter: 2' : 'bitter: 6', bg: v.on ? c.labelMuted : c.warning, pop: a3 },
      ], 26, FOOT_Y);
      return;
    }
    pill(ctx, c, 'run the week', 340, FOOT_Y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5), ...(popAt(this.age, 0.3) || {}) });
  }
}
