/**
 * GeneCircuitScene-stuck - blk-l06-06-05-s02 (observe) and blk-l06-06-05-s03
 * (what-if). The lesson's two sabotages, in one file: a cell with every switch
 * thrown on, and a bacterium whose repressor has no second pocket.
 *
 * The file is on two slides with two different beat counts, so it carries two
 * maps (S4.4). The stage ids are one namespace: 0-3 are the observe beats, and
 * 4-6 are the what-if beats, so the Lens card on stage 0 belongs to the observe
 * slide only and the what-if never shows one.
 *
 * Beats (blk-l06-06-05-s02, the observe, splitSteps() counts 4):
 *   0 Lens   - the Lens card over yesterday's map with every switch on, the
 *              till of 42 coins, and the second pocket plated over.
 *   1 All on - the quiet cell, and the hour: run it, watch 7 regions throw on,
 *              the till empty to its last coin, the acid cutters wake and open
 *              the wall, and the cell finish broke.
 *   2 Stuck  - the bacteria's second pocket, plated. Run the bath with no
 *              lactose, then with lactose. Enzyme made in each: both zero.
 *   3 Race   - the stuck bacterium beside a normal one in one dish of milk
 *              sugar. Run the hour and watch which grows. Tap either cell to
 *              move the stuck one to that side.
 *
 * Beats (blk-l06-06-05-s03, the what-if, STEP ids setup / run / nails):
 *   0 setup - both sabotages shown, two questions, and the learner commits to
 *              both before anything unlocks. Every control is hidden.
 *   1 run   - the dial. OFF: a cell with housekeeping and one type on, and a
 *              second pocket that fits. ON: all seven regions on, the till
 *              empty, the cutters at the wall, and a gene that cannot switch
 *              on in a bath full of milk sugar.
 *   2 nails - the results stay up, the two predictions are marked against what
 *              really happened, and the dial stays live.
 *
 * Canvas: the switches throw on, the coins leave the till one at a time, the
 * acid cutters chew the wall open, lactose bumps off a plated pocket, and one
 * bacterium pinches itself into three. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  REGIONS, REG_N, N_TYPED, GENE_N, COINS0, CELL_COST, GENES_PER, LA, ON_S, ON_END,
  HOUR_S, HOUR_X, REAL_GENES, R, WRONG,
  AllOnCell, LacRace, LacRun, enzymeMade, foodEaten, cellsMade,
  drawPlantCell, drawAcidCutters, drawTill, drawMiniSwitch,
  drawRaceDish, raceSpot, drawRaceCell, drawRaceCol, drawCellPanel, drawBactPanel,
  drawLogRow, drawPredictPanel, predictHit, wrongLumps,
  makeMotes, driftMotes,
  drawWall, pill, popAt, drawCard, rr, mix, mark, leader, W, DOT,
  drawRegion, drawRail, drawTapeLabels, drawCopyist,
  drawTape, drawMessage, drawWriteLink, drawRepressor, drawRoadblock, drawBath,
  driftDots, drawLacMotes, LACY, REP, SITE_X, PROMOTER_X,
} from './SabotageKit.js';

const S_LENS = 0, S_CELL = 1, S_STUCK = 2, S_RACE = 3;
const S_SETUP = 4, S_WRUN = 5, S_NAILS = 6;

/** The what-if map: setup / run / nails, as the slide's STEP ids. */
const MAP_WHATIF = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_WRUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The two questions of the what-if setup beat, and which answer is the real one. */
const PREDICT = [
  { key: 'coins', q: 'what runs out first?', options: ['the coins', 'the room'], right: 0 },
  { key: 'stuck', q: 'in a bath of milk sugar?', options: ['it grows', 'it starves'], right: 1 },
];

/** Where the two bacteria sit, and the box the dish of milk sugar is drawn in. */
const SPOT = [raceSpot(LA.dish, 0), raceSpot(LA.dish, 1)];
const MOTE_BOX = { x: LA.dish.x + 14, y: LA.dish.y + 14, w: LA.dish.w - 28, h: LA.dish.h - 28 };

export class GeneCircuitSceneStuck extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  /** The observe map. Written out here, because beat-check reads this literal. */
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_CELL, dwellMs: null }],
    [{ idx: S_STUCK, dwellMs: null }],
    [{ idx: S_RACE, dwellMs: null }],
  ];
  /** One file, two slides: the host's beat count picks the map (S4.4). */
  static BEAT_MAPS = { 4: this.BEAT_STEP_MAP, 3: MAP_WHATIF };
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Two sabotages in one plant cell and one bacterium. Throw every switch on in the plant cell and run an hour: the '
    + 'seven regions of the genome map copy at once, all 21 genes of it, a real cell has tens of thousands, the till '
    + 'of 42 coins empties to the last coin, the acid cutters the cell made for its acid bag start on its own wall, '
    + 'and the cell ends broke. Then the bacterium: plate over the second pocket of its repressor, run the bath with '
    + 'no lactose and again with lactose, and the enzyme made is zero in both. Put that bacterium beside a normal one '
    + 'in a dish of milk sugar and run the hour: the normal one makes enzyme, eats and grows from one cell to three, '
    + 'while the stuck one makes nothing, eats nothing and stays one cell with food all round it.';

  static CONTROLS = [
    { type: 'button', id: 'alloff', label: 'All genes OFF' },
    { type: 'select', id: 'pocket', label: 'Second pocket:', options: [
      { value: 'whole', label: 'whole' }, { value: 'plated', label: 'plated over' },
    ] },
    { type: 'select', id: 'bath', label: 'Bath:', options: [
      { value: 'none', label: 'no lactose' }, { value: 'lac', label: 'lactose' },
    ] },
    { type: 'button', id: 'run', label: 'Run' },
    { type: 'button', id: 'off', label: 'Kabir\'s sabotage: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Kabir\'s sabotage: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new AllOnCell(REG_N);
    this._race = new LacRace();
    this._lac = new LacRun();
    // every drifting field lives under one name the freeze probe reads as
    // decoration, so the loop can park with the milk sugar still where it is
    this.dots = this._seedMotes();
    this._bath = 'lac';
    this._pocket = 'plated';
    this._logs = [];              // the two baths of the stuck beat, newest by name
    this._pick = {};
    this._dialled = false;
    this._cheered = false;
    this._verdictAt = -9;
    this._onAt = false;           // has the all-on cell's verdict landed, once
    this._t = 0;                 // seconds since the run on the clock started
    this._shownCoins = COINS0;    // the till's reading, held so it is not redrawn live
    this.mode = 'on';
  }

  get _sabotage() { return this.mode === 'on'; }
  /** Cell hours into whatever run is on the clock. */
  get _hours() { return Math.max(0, Math.min(1, this._t / HOUR_S)); }
  get _MOTE_PANEL() { return { x: LA.pBact.x + 20, y: LA.pBact.y + 48, w: LA.pBact.w - 40, h: 104 }; }
  get _MOTE_SAB() { return { x: LA.sabotage.x + 352, y: LA.sabotage.y + 40, w: 276, h: 80 }; }

  /**
   * The three drifting milk-sugar fields, laid out afresh. Seeded on every beat
   * as well as at construction: the fields drift for as long as the scene is up,
   * so a learner who sat on an earlier beat would arrive here with them spread
   * differently from one who opened straight onto it. They are decoration and
   * hold no count, so a beat may start them from the same place every time.
   */
  _seedMotes() {
    return {
      race: makeMotes(12, MOTE_BOX, 23),
      panel: makeMotes(7, this._MOTE_PANEL, 41),
      sab: makeMotes(6, this._MOTE_SAB, 53),
    };
  }

  // -- the Lens, three rows, one fact each -----------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9, y - 6); g.stroke();
        },
        text: `the hour runs ${HOUR_X}x fast`, sub: 'a real hour is 3600 s',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 3; i++) {
            g.beginPath(); g.arc(x - 10 + i * 10, y + 2 - i * 2, 7, 0, Math.PI * 2);
            g.fillStyle = mix(c.warning, c.wood, 0.3); g.fill();
            g.beginPath(); g.arc(x - 10 + i * 10, y - i * 2, 7, 0, Math.PI * 2);
            g.fillStyle = mix(c.warning, c.wood, 0.3); g.fill();
          }
        },
        // the coin is IV.6's and really is ATP; the count of them is this
        // course's own, and IV.6's till holds a hundred
        text: 'the till is our own', sub: `${COINS0} coins, ${CELL_COST} a region`,
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2);
          g.fillStyle = c.s5; g.fill();
          g.beginPath(); g.arc(x - 5, y - 5, 5, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgSurface, c.labelMuted, 0.75); g.fill();
          g.fillStyle = c.bgDeep;
          for (let i = 0; i < 4; i++) {
            const a = Math.PI / 4 + (i * Math.PI) / 2;
            g.beginPath(); g.arc(x - 5 + Math.cos(a) * 2.8, y - 5 + Math.sin(a) * 2.8, 1.4, 0, Math.PI * 2);
            g.fill();
          }
        },
        text: 'the second pocket is plated over', sub: 'no lactose can ever fit it',
      },
    ];
  }

  // -- beats ----------------------------------------------------------------------

  enter(stage) {
    this._cheered = false;
    this._verdictAt = -9;
    this._onAt = false;
    this._shownCoins = COINS0;
    this._t = 0;
    this.dots = this._seedMotes();
    // Each beat names the bath and the pocket it is about, and only one of them
    // is the Stuck beat's. Both are the scene's own state and both drive a
    // select, so both are stated here rather than left over from the last beat:
    // a learner who came to the race beat by way of the stuck beat would
    // otherwise carry that beat's bath into it.
    this._bath = 'lac';
    this._pocket = 'plated';
    // Every path below returns early, so the control bar is told about the
    // change here rather than at the end: this beat sets the pocket and the
    // bath, and the two dropdowns must not keep showing what the last beat had.
    this.requestUiUpdate?.();
    if (stage === S_LENS) {
      this._cell.nOn = REG_N;
      this._cell.reset();
      this._cell.t = ON_END * 0.999;      // the Lens line: every switch already on
      this._lac.reset({ placed: true, lactose: true, broken: true, span: HOUR_S });
      return;
    }
    if (stage === S_CELL) {
      this._cell.nOn = REG_N;
      this._cell.reset();
      this._lac.reset({ placed: true, lactose: false, broken: true, span: HOUR_S });
      return;
    }
    if (stage === S_STUCK) {
      this._logs = [];
      this._bath = 'none';
      this._cell.nOn = REG_N;
      this._cell.reset();
      this._lac.reset({ placed: true, lactose: false, broken: true, span: HOUR_S });
      return;
    }
    if (stage === S_RACE) {
      this._race.reset({ stuckAt: 0 });
      this._cell.reset();
      this._lac.reset({ placed: true, lactose: true, broken: true, span: HOUR_S });
      return;
    }
    // the what-if's three beats
    this._logs = [];
    this._cell.reset();
    this._lac.reset({ placed: true, lactose: true, broken: this._sabotage, span: HOUR_S });
    if (stage === S_SETUP) {
      this._pick = {};
      this._dialled = false;
      this.mode = 'on';
      return;
    }
    this._dialled = true;
    this._cell.nOn = this._sabotage ? REG_N : 2;
    if (stage === S_NAILS) this._finishHour();
    else { this._cell.run(); this._lac.run(); }
  }

  /**
   * The nails beat keeps the result on screen, so the hour is played out at once
   * when that beat is reached: the learner arrives at the end of the run, not at
   * the start of another one.
   */
  _finishHour() {
    this._cell.run();
    let guard = 0;
    while (this._cell.running && guard++ < 600) this._cell.step(1 / 60);
    this._lac.reset({ placed: true, lactose: true, broken: this._sabotage, span: HOUR_S });
    this._lac.run();
    guard = 0;
    while (this._lac.running && guard++ < 600) this._lac.step(1 / 60);
    this._lac.step(0);
    this._t = HOUR_S;
    this._shownCoins = this._cell.coins;
    this.celebrate(LA.tillCard.x + 120, LA.tillCard.y + 60);
    this._cheered = true;
  }

  // -- controls ---------------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    if (s === S_LENS || s === S_SETUP) return true;
    if (s === S_CELL) return id !== 'alloff' && id !== 'run';
    if (s === S_STUCK) return id !== 'pocket' && id !== 'bath' && id !== 'run';
    if (s === S_RACE) return id !== 'run';
    return id !== 'off' && id !== 'on' && id !== 'run';     // the what-if's dial
  }

  /**
   * Only the model this beat is about can lock the control bar. The other two
   * are parked off-stage, and one of them still eases for a moment after it is
   * switched off - which must never make Run look unavailable.
   */
  get _modelBusy() {
    const s = this.stage;
    if (s === S_CELL) return this._cell.busy;
    if (s === S_STUCK) return this._lac.running;
    if (s === S_RACE) return this._race.busy;
    return this._cell.busy || this._lac.running;
  }

  isControlDisabled() { return this._modelBusy; }

  getControlValue(id) {
    if (id === 'bath') return this._bath;
    if (id === 'pocket') return this._pocket;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    // the host grants its own 8 s on a control change; this one keeps the run
    // alive when the scene is driven directly (a preview harness, a test)
    this.animateFor();
    if (id === 'alloff') {
      this._cell.nOn = REG_N;
      this._cell.reset();
      this._t = 0;
    } else if (id === 'pocket') {
      this._pocket = value === 'plated' ? 'plated' : 'whole';
      this._lac.setBroken(this._pocket === 'plated');
    } else if (id === 'bath') {
      this._bath = value === 'lac' ? 'lac' : 'none';
      this._lac.setLactose(this._bath === 'lac');
    } else if (id === 'run') {
      this._startRun();
    } else if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._cheered = false;
      this._startRun();
    }
    this.requestUiUpdate?.();
  }

  /** Pressing Run plays whatever this beat is about. */
  _startRun() {
    this.animateFor();
    this._cheered = false;
    this._verdictAt = -9;
    this._t = 0;
    if (this.stage === S_CELL) {
      this._cell.nOn = REG_N;
      this._cell.run();
      return;
    }
    if (this.stage === S_STUCK) {
      this._lac.reset({
        placed: true, lactose: this._bath === 'lac',
        broken: this._pocket === 'plated', span: HOUR_S,
      });
      this._lac.run();
      return;
    }
    if (this.stage === S_RACE) {
      this._race.run();
      return;
    }
    // the what-if: the same hour in both panels, in the world the dial picked
    this._cell.nOn = this._sabotage ? REG_N : 2;
    this._cell.run();
    this._lac.reset({ placed: true, lactose: true, broken: this._sabotage, span: HOUR_S });
    this._lac.run();
  }

  // -- taps --------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_SETUP) {
      for (let i = 0; i < PREDICT.length; i++) {
        const q = PREDICT[i];
        const box = i === 0 ? LA.predA : LA.predB;
        const hits = predictHit(box, q.key);
        for (let j = 0; j < hits.length; j++) {
          const h = hits[j];
          if (p.x >= h.x0 && p.x <= h.x1 && p.y >= h.y0 && p.y <= h.y1) {
            // one answer to a question, and changing your mind takes the old
            // one back. A prediction is graded on the answer the learner
            // finally gave, not on one they tapped and then abandoned.
            const pick = { ...this._pick, [`${q.key}:${j}`]: true };
            delete pick[`${q.key}:${1 - j}`];
            this._pick = pick;
            this.requestUiUpdate?.();
            return;
          }
        }
      }
      return;
    }
    // beat 3: a tap on either cell moves the stuck one to that side
    if (this.stage !== S_RACE || this._race.busy) return;
    for (let i = 0; i < 2; i++) {
      const s = SPOT[i];
      if (Math.hypot(p.x - s.x, p.y - s.y) < 62) {
        if (this._race.stuckAt !== i) {
          this._race.reset({ stuckAt: i });
          this.animateFor();
          this.requestUiUpdate?.();
        }
        return;
      }
    }
  }

  // -- the clock ----------------------------------------------------------------------

  update(d) {
    this._t += d;
    driftMotes(this.dots.race, d, this.clock, MOTE_BOX);
    driftMotes(this.dots.panel, d, this.clock, this._MOTE_PANEL);
    driftMotes(this.dots.sab, d, this.clock, this._MOTE_SAB);

    // every model is stepped every frame, running or not: LacRun's easing has
    // to reach its target after the run ends, or busy() would never go false
    const cellEv = this._cell.step(d);
    if (this._cell.coins !== this._shownCoins) this._shownCoins = this._cell.coins;
    // a latch, not a time: the scene clock has run for a different length of
    // time depending on how the learner reached this beat, and nothing here
    // needs to know when the cell went broke.
    if (this._cell.broke && !this._onAt) this._onAt = true;
    if (cellEv === 'done') this._celebrate(LA.tillCard.x + 120, LA.tillCard.y + 60);
    if (this._race.step(d) === 'done') this._celebrate(SPOT[1].x, SPOT[1].y - 40);
    const lacEv = this._lac.step(d);
    driftDots(this._lac, d, this.clock);
    if (lacEv === 'done') this._onLacDone();
  }

  busy() { return this._cell.busy || this._race.busy || this._lac.busy; }

  /** One burst per run, at the moment the result lands. */
  _celebrate(x, y) {
    if (this._cheered || this.stage === S_LENS || this.stage === S_SETUP) return;
    this._cheered = true;
    this.celebrate(x, y, 24);
  }

  /** A bath finished: its enzyme reading joins the log, and the race is judged. */
  _onLacDone() {
    if (this.stage !== S_STUCK) return;
    const enz = this._lac.open ? enzymeMade(1, true) : 0;
    const name = this._bath === 'lac' ? 'with lactose' : 'no lactose';
    const row = { name, enz, at: this.clock, key: this._bath };
    const i = this._logs.findIndex((r) => r.key === this._bath);
    if (i >= 0) this._logs[i] = row; else this._logs.push(row);
    if (this._logs.length === 2) this._celebrate(W / 2, 200);
    this.requestUiUpdate?.();
  }

  // -- the frame ------------------------------------------------------------------------

  draw(ctx, c, t) {
    if (this.stage <= S_LENS) return this._drawLens(ctx, c, t);
    if (this.stage === S_CELL) return this._drawCellBeat(ctx, c, t);
    if (this.stage === S_STUCK) return this._drawStuckBeat(ctx, c, t);
    if (this.stage === S_RACE) return this._drawRaceBeat(ctx, c, t);
    return this._drawWhatIf(ctx, c, t);
  }

  /**
   * Beat 0: yesterday's map with every switch already on, dimmed behind the Lens
   * card. Nothing but the map is drawn: this file is also the what-if's scene,
   * and the host renders its first beat before it knows which slide it is on, so
   * any label on this beat would be measured against the what-if's setup beat.
   */
  _drawLens(ctx, c, t) {
    drawWall(ctx, c);
    const M = LA.map;
    drawRail(ctx, c, M.rail);
    const loose = REGIONS.map(() => 1);
    for (let k = 0; k < REG_N; k++) drawRegion(ctx, c, k, { loose, factors: loose, t });
  }

  /** The genome map on its rail, with the learner's switches lit. */
  _map(ctx, c, t, on) {
    const M = LA.map;
    drawRail(ctx, c, M.rail);
    pill(ctx, c, 'the plant cell', 20, LA.head, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `${GENE_N} genes ${DOT} ${REG_N} groups`, 660, LA.head, {
      bg: c.s8, size: 14, align: 'right',
    });
    const loose = REGIONS.map((_, k) => (k < on ? 1 : 0));
    for (let k = 0; k < REG_N; k++) {
      drawRegion(ctx, c, k, { loose, factors: loose, t });
      // the proteins this region just threw out of the tape
      if (k >= on) continue;
      const age = (this._t - k * ON_S) / 0.45;
      if (age < 0) continue;
      const bx = M.tape.x + (k + 0.5) * (M.tape.w / REG_N);
      for (let i = 0; i < GENES_PER; i++) {
        const q = popAt(age, i * 0.14);
        if (!q) continue;
        const px = bx - 20 + i * 20, py = M.tape.y + 26;
        ctx.save();
        ctx.globalAlpha *= q.alpha;
        ctx.beginPath(); ctx.arc(px, py, 5.5 * q.scale, 0, Math.PI * 2);
        ctx.fillStyle = c[REGIONS[k].col]; ctx.fill();
        ctx.restore();
      }
    }
    // the copyist, riding whichever region is throwing on, and stopping when the till is empty
    if (on > 0) {
      const k = Math.min(REG_N - 1, Math.max(0, on - 1));
      const bx = M.tape.x + (k + 0.5) * (M.tape.w / REG_N);
      // the copyist works while there is money in the till, and stops dead when
      // the last coin goes: the map is set up before the hour, so on the Lens
      // beat it stands there content, not yet spent
      const spent = this._cell.t > 0 && this._cell.coins <= 0;
      const working = this._cell.running && !spent;
      drawCopyist(ctx, c, bx, M.copyY, 19, t, {
        col: c.s8, working: working ? 1 : 0, grip: spent ? 0.2 : 0.9,
        spin: working ? t * 9 : t * 0.6, mood: spent ? 'sad' : 'happy',
      });
    }
    drawTapeLabels(ctx, c, { loose }, M.labels, t);
  }

  /** The cell card: the cell itself, and the three things it should not be making. */
  _cellCard(ctx, c, t) {
    const B = LA.cellCard;
    const cell = this._cell;
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'the cell', B.x + 14, B.y + 20, { bg: c.accent, size: 14, align: 'left' });
    // its own line under the header: the count is a long one, and on the
    // header row it would run back into the card's own name
    pill(ctx, c, `a real cell: ${REAL_GENES}`, B.x + B.w - 14, B.y + 44, {
      bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
    });
    const cx = B.x + 88, cy = B.y + 138, r = 74;
    drawPlantCell(ctx, c, cx, cy, r, t, {
      col: c.s3, chew: cell.chew, cuts: cell.cutCount,
      mood: cell.broke ? 'x' : cell.chew > 0 ? 'strain' : 'ok',
      patches: REGIONS.slice(0, N_TYPED).map((_, i) => i < cell.regionsOn),
      lumps: wrongLumps(cell),
    });
    drawAcidCutters(ctx, c, cx, cy, r, t, { n: cell.cutCount, chew: cell.chew });
    // the three mis-made proteins, in the colours they are drawn inside the cell
    const rows = [B.y + 76, B.y + 124, B.y + 172];
    WRONG.forEach((w, i) => {
      const y = rows[i];
      const done = cell.regionsOn > i + 1;
      const q = done ? popAt(this._t, i * 0.5) : null;
      pill(ctx, c, w.label, B.x + 196, y, {
        bg: done ? c[w.col] : mix(c.bgSurface, c[w.col], 0.24),
        ink: done ? c.bgDeep : c.label, size: 15, align: 'left', ...(q || {}),
      });
      if (!done) return;
      // a short dashed line to the cell's own edge, on this row's height
      const dy = y - cy, dx = Math.sqrt(Math.max(0, r * r - dy * dy));
      leader(ctx, B.x + 188, y, cx + dx, cy + dy, c[w.col], 0.8);
    });
    pill(ctx, c, 'wrong protein, wrong place', B.x + B.w / 2, B.y + B.h - 22, {
      bg: cell.regionsOn > 2 ? c.warning : mix(c.bgSurface, c.labelMuted, 0.35),
      ink: cell.regionsOn > 2 ? c.bgDeep : c.label, size: 15,
    });
  }

  /** The till card: 42 coins, emptying a region at a time. */
  _tillCard(ctx, c) {
    const cell = this._cell;
    drawTill(ctx, c, LA.tillCard, {
      coins: this._shownCoins, regionsOn: cell.regionsOn, broke: cell.broke,
      condition: this._cell.running || cell.done ? cell.condition : '',
      conditionCol: c[cell.conditionCol],
    });
  }

  /** Beat 1: the all-on hour. */
  _drawCellBeat(ctx, c, t) {
    drawWall(ctx, c);
    this._map(ctx, c, t, this._cell.regionsOn);
    this._cellCard(ctx, c, t);
    this._tillCard(ctx, c);
    this._chips(ctx, c, t);
  }

  /** Beat 2: the stuck second pocket, and the enzyme made in each bath. */
  _drawStuckBeat(ctx, c, t) {
    const lac = this._lac;
    const broken = this._pocket === 'plated';
    drawBath(ctx, c);
    drawTape(ctx, c, { tags: true, marked: true });
    drawLacMotes(ctx, c, lac);
    if (lac.t > 0 || lac.n > 0) drawMessage(ctx, c, lac.n);
    else pill(ctx, c, 'one message', (PROMOTER_X + 480) / 2, LACY.msgY, {
      bg: c.bgSurface, ink: c.labelMuted, size: 15,
    });
    // the lactose that will not fit bounces off the plate, so it is drawn off
    // the scene clock: decoration, and it freezes with everything else at rest
    const hit = broken && lac.lactose ? 0.5 + 0.5 * Math.sin(t * 2.4) : 0;
    drawRepressor(ctx, c, SITE_X, REP.y, REP.r, t, {
      grip: lac.grip, bend: lac.fill, docked: lac.docked, broken, hit,
      mood: broken ? 'x' : lac.grip > 0.5 ? 'hold' : 'happy', col: c.s5,
    });
    if (!broken && lac.placed && !lac.open) drawRoadblock(ctx, c);
    drawCopyist(ctx, c, lac.cx, LACY.copyY, LACY.copyR, t, {
      working: lac.phase === 'write' ? 1 : 0, grip: lac.open ? 0.15 : 1,
      mood: !lac.open && lac.running ? 'sad' : null,
    });
    if (lac.phase === 'write') drawWriteLink(ctx, c, lac.cx, Math.min(11, Math.floor(lac.n)));
    if (broken && lac.lactose) {
      mark(ctx, c, SITE_X - REP.r * 0.6 - 34 * hit, REP.y - REP.r * 0.64 - 26 * hit, false, 9);
    }
    this._stuckReadout(ctx, c);
    this._chips(ctx, c, t);
  }

  /** The record of the two baths: how much enzyme each one made. */
  _stuckReadout(ctx, c) {
    const B = LA.stuckCard;
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'enzyme made in each bath', B.x + 14, B.y + 20, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, `one cell hour: ${HOUR_X}x fast`, B.x + B.w - 14, B.y + 20, {
      bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
    });
    const names = [['none', 'no lactose'], ['lac', 'with lactose']];
    names.forEach(([key, label], i) => {
      const row = this._logs.find((r) => r.key === key);
      const y = B.y + 56 + i * 38;
      if (!row) {
        pill(ctx, c, label, B.x + 14, y, { bg: mix(c.bgSurface, c.labelMuted, 0.35), ink: c.label, size: 15, align: 'left' });
        pill(ctx, c, 'not run yet', B.x + B.w - 14, y, { bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right' });
        return;
      }
      drawLogRow(ctx, c, { x: B.x + 14, y, w: B.w - 28 }, {
        name: label, value: row.enz.toFixed(1), done: true,
        note: row.enz > 0 ? 'units of enzyme' : 'no enzyme', noteCol: row.enz > 0 ? c.good : c.bad,
      });
    });
  }

  /** Beat 3: the two bacteria in one dish of milk sugar. */
  _drawRaceBeat(ctx, c, t) {
    drawWall(ctx, c);
    const inner = drawRaceDish(ctx, c, LA.dish, this.dots.race, t);
    for (let i = 0; i < 2; i++) drawRaceCell(ctx, c, SPOT[i], this._race, i, t);
    const B = LA.raceCard;
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'one hour, side by side', B.x + 14, B.y + 18, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, `tap a cell to move the stuck one ${DOT} ${R.X}x fast`, B.x + B.w - 14, B.y + 18, {
      bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
    });
    const cols = [{ x: B.x + 16, w: 288 }, { x: B.x + 344, w: 288 }];
    for (let i = 0; i < 2; i++) drawRaceCol(ctx, c, { x: cols[i].x, y: B.y + 50, w: cols[i].w }, this._race, i);
    this._chips(ctx, c, t);
  }

  // -- the what-if ---------------------------------------------------------------------

  _drawWhatIf(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SETUP) return this._drawSetup(ctx, c, t);
    const open = this._lac.open;
    const enz = enzymeMade(this._hours, open);
    const food = foodEaten(this._hours, open);
    const cells = cellsMade(food);
    drawCellPanel(ctx, c, LA.pCell, { cell: this._cell, t });
    drawBactPanel(ctx, c, LA.pBact, {
      t, dots: this.dots.panel,
      state: {
        broken: this._sabotage, grip: this._lac.grip, docked: this._lac.docked,
        geneWord: open ? 'on' : 'off', enzyme: enz, enzymeWord: `${enz.toFixed(1)} units`,
        cells, cellWord: `${cells}`,
      },
    });
    this._whatifLog(ctx, c, enz, cells);
    this._chips(ctx, c, t);
  }

  /** Setup: the two sabotages, the two questions, and a locked control bar. */
  _drawSetup(ctx, c, t) {
    const S = LA.sabotage;
    drawCard(ctx, c, S.x, S.y, S.w, S.h);
    pill(ctx, c, "Kabir's two sabotages", S.x + 14, LA.sabHeadY, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, 'nothing has run', S.x + S.w - 14, LA.sabHeadY, {
      bg: c.warning, size: 14, align: 'right',
    });
    drawPlantCell(ctx, c, LA.sabCell.x, LA.sabCell.y, LA.sabCell.r, t, {
      col: c.s3, chew: 0, cuts: 0, mood: 'strain',
      patches: [1, 1, 1, 1, 1, 1], lumps: wrongLumps({ regionsOn: 3 }),
    });
    pill(ctx, c, 'all seven switches on', LA.sabCell.x, LA.sabTagY, { bg: c.bad, size: 14 });
    const sw = LA.sabSwitch;
    ctx.save();
    rr(ctx, sw.x - 6, sw.y - 4, sw.w + 12, sw.h + 8, 9);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.1);
    ctx.fill();
    ctx.clip();
    drawMiniSwitch(ctx, c, sw, {
      broken: true, lactose: true, grip: 1, docked: 0, dots: this.dots.sab, t, r: 18, mood: 'x',
    });
    ctx.restore();
    pill(ctx, c, 'no keyhole in the lock', sw.x + sw.w / 2, LA.sabTagY, { bg: c.bad, size: 14 });
    PREDICT.forEach((p, i) => {
      drawPredictPanel(ctx, c, i === 0 ? LA.predA : LA.predB, { ...p, pick: this._pick });
    });
    this._chips(ctx, c, t);
  }

  /** The two results, one line each, so the world and the prediction can be read together. */
  _whatifLog(ctx, c, enz, cells) {
    const B = LA.whatifLog;
    const cell = this._cell;
    const nails = this.stage === S_NAILS;
    drawCard(ctx, c, B.x, B.y, B.w, B.h);
    pill(ctx, c, 'the hour, both sides', B.x + 14, B.y + 20, { bg: c.accent, size: 14, align: 'left' });
    pill(ctx, c, `one cell hour: ${HOUR_X}x fast`, B.x + B.w - 14, B.y + 20, {
      bg: c.bgSurface, ink: c.labelMuted, size: 14, align: 'right',
    });
    drawLogRow(ctx, c, { x: B.x + 14, y: B.y + 56, w: B.w - 28 }, {
      name: 'all genes on', value: `${cell.coins} coins`, done: true,
      note: cell.condition, noteCol: c[cell.conditionCol],
      verdict: nails ? this._verdictOf(0) : null,
    });
    drawLogRow(ctx, c, { x: B.x + 14, y: B.y + 92, w: B.w - 28 }, {
      name: 'stuck switch', value: `${enz.toFixed(1)} enzyme`, done: true,
      note: `${cells} cell${cells === 1 ? '' : 's'}`, noteCol: cells > 1 ? c.good : c.bad,
      verdict: nails ? this._verdictOf(1) : null,
    });
  }

  /** 'right', 'wrong', or null when the learner never committed to that question. */
  _verdictOf(i) {
    const p = PREDICT[i];
    if (this._pick[`${p.key}:0`]) return p.right === 0 ? 'right' : 'wrong';
    if (this._pick[`${p.key}:1`]) return p.right === 1 ? 'right' : 'wrong';
    return null;
  }

  // -- the chip row, one line per beat ---------------------------------------------------

  _chips(ctx, c, t) {
    if (this.stage === S_LENS) return;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const at = LA.chipY;
    const call = this._callout(c, t);
    pill(ctx, c, call.left, 16, at, {
      bg: call.leftCol, ink: call.leftCol === c.bgSurface ? c.label : c.bgDeep, size: 15, align: 'left',
    });
    pill(ctx, c, call.mid, 340, at, { bg: call.midCol, size: 15, scale: call.pulse ? pulse : 1 });
    pill(ctx, c, call.right, 664, at, {
      bg: call.rightCol, ink: call.rightCol === c.bgSurface ? c.label : c.bgDeep, size: 15, align: 'right',
    });
  }

  /** The three chips of the chip row, per beat. Never a sentence of prose. */
  _callout(c, t) {
    const s = this.stage;
    if (s === S_CELL) {
      const cell = this._cell;
      const left = cell.running || cell.done ? `hour: ${Math.round(this._hours * 60)} min` : 'one cell hour';
      const leftCol = cell.running || cell.done ? c.s2 : c.bgSurface;
      let mid = { text: 'run the hour', col: c.accent, pulse: true };
      if (cell.running) {
        if (cell.phase === 'on') mid = { text: 'the switches throw on', col: c.accent, pulse: false };
        else if (cell.phase === 'till') mid = { text: 'the till empties', col: c.warning, pulse: false };
        else if (cell.phase === 'cut') mid = { text: 'the acid cutters chew', col: c.bad, pulse: false };
      } else if (cell.done) {
        mid = { text: cell.broke ? 'broke, and out of coins' : 'coins left: fine', col: cell.broke ? c.bad : c.good, pulse: false };
      }
      return { left, leftCol, mid: mid.text, midCol: mid.col, pulse: mid.pulse, right: cell.condition, rightCol: c[cell.conditionCol] };
    }
    if (s === S_STUCK) {
      const lac = this._lac;
      const left = this._pocket === 'plated' ? 'pocket: plated over' : 'pocket: whole';
      const leftCol = this._pocket === 'plated' ? c.bad : c.good;
      let mid = { text: 'run the bath', col: c.accent, pulse: true };
      if (lac.running) {
        mid = this._pocket === 'plated'
          ? (this._bath === 'lac' ? { text: 'lactose bumps the plate', col: c.s6 } : { text: 'repressor grips', col: c.s5 })
          : (this._bath === 'lac' ? { text: 'a lactose fits the pocket', col: c.s6 } : { text: 'repressor grips', col: c.s5 });
      } else if (this._logs.length === 2) {
        mid = { text: '0 enzyme in a full bath', col: c.bad };
      }
      return { left, leftCol, mid: mid.text, midCol: mid.col, pulse: mid.pulse ?? true, right: lac.open ? 'gene on' : 'gene off', rightCol: lac.open ? c.good : c.bad };
    }
    if (s === S_RACE) {
      const race = this._race;
      const stuck = race.stuckAt;
      let mid = { text: 'run the bath', col: c.accent, pulse: true };
      if (race.running) mid = { text: 'one hour in the milk sugar', col: c.s6, pulse: false };
      else if (race.done) mid = { text: 'the normal one grows', col: c.good, pulse: false };
      return {
        left: 'milk sugar bath', leftCol: c.s6,
        mid: mid.text, midCol: mid.col, pulse: mid.pulse,
        right: `stuck: ${stuck === 0 ? 'left' : 'right'}`, rightCol: c.bad,
      };
    }
    // the what-if
    if (s === S_SETUP) {
      const both = PREDICT.every((p) => this._pick[`${p.key}:0`] || this._pick[`${p.key}:1`]);
      return {
        left: 'controls locked', leftCol: mix(c.bgSurface, c.labelMuted, 0.8),
        mid: both ? 'locked in: turn the dial' : 'predict: both, first', midCol: both ? c.accent : c.warning,
        pulse: !both, right: 'nothing has run', rightCol: c.bgSurface,
      };
    }
    const cell = this._cell;
    const enz = enzymeMade(this._hours, this._lac.open);
    let mid = { text: 'turn the dial', col: c.accent, pulse: true };
    if (!this._dialled) mid = { text: 'turn the dial', col: c.accent, pulse: true };
    else if (this._cell.running || this._lac.running) {
      mid = this._sabotage
        ? { text: 'every switch on, no pocket', col: c.bad, pulse: false }
        : { text: 'a regulated cell at work', col: c.good, pulse: false };
    } else if (s === S_NAILS) {
      mid = this._sabotage
        ? { text: 'bankrupt, and locked out', col: c.bad, pulse: false }
        : { text: 'switches keep it alive', col: c.good, pulse: false };
    } else {
      mid = this._sabotage
        ? { text: 'coins gone, gene off', col: c.bad, pulse: false }
        : { text: 'coins hold, gene on', col: c.good, pulse: false };
    }
    return {
      left: this._dialled ? (this._sabotage ? 'sabotage: ON' : 'sabotage: OFF') : 'sabotage: OFF',
      leftCol: this._sabotage ? c.bad : c.good,
      mid: mid.text, midCol: mid.col, pulse: mid.pulse,
      right: this._dialled ? `${enz.toFixed(1)} enzyme` : 'not run',
      rightCol: enz > 0 ? c.good : c.bgSurface,
    };
  }
}
