/**
 * TwoCupsScene (preset: fever) - blk-l03-04-04-s02 (observe) and
 * blk-l03-04-04-s03 (what-if). The two-cups experiment of L03-04-01 turned on a
 * body: two glass tanks of fluid fed exactly the same heat. The left one holds
 * your real water, the right one holds whatever the learner dials in. The fluid
 * level in a tank IS its core temperature, so the whole lesson is the level.
 *
 * Beats (the two slides split differently, so BEAT_MAPS keys on the count):
 *   s02, four beats:
 *     0 Lens card  - a tank with a heater is a cartoon; the heat is realistic;
 *                     the sessions are compressed; the sweating can be switched off.
 *     1 Cricket    - water, two hours, sweating on: the level barely moves. The
 *                     run plays by itself; the learner can play it again.
 *     2 No sweat   - the same spell with the sweating off: the level races up and
 *                     the run stops at 41.5. That is the find.
 *     3 Sabotage   - the learner dials the body fluid (water, oil, sand) and the
 *                     activity, then runs; the fever line decides the run.
 *   s03, three STEP beats:
 *     4 setup - oil's capacity under a sprint, and that sprint is run: the
 *               sabotage tank climbs past the 40 the slide names, and only then
 *               does the predict question appear. Every control hidden, so the
 *               guess is committed before the dial opens.
 *     5 run   - the dial, the activity, the run; the result the slide names.
 *     6 nails - the result held; three takeaway chips.
 *
 * Model (TwoCupsKit): sweat rises with temperature, so the activity sets where a
 * tank settles and the fluid only sets how fast it gets there. Cricket settles
 * at 37.5 in every fluid; only a sprint outruns the sweat (water 38.8, oil 40.3).
 *
 * Canvas: two fluid levels climbing, flames under them, sweat off the rims and
 * a fever line cutting across both - continuous motion, so canvas. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawLensCard, mix, rr, drawClockIcon } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Body, BodyRun, CUP, BENCH_Y, LOG, ACTIVITIES, activityById,
  drawTank, drawFeverLine, drawHeatChips, drawLog, fluidCol, tempCol,
  mmSS, heatLevel, SUN_W, FEVER_C, DANGER_C,
} from './TwoCupsKit.js';

// Stage 0 serves both slides' opening beat: the Lens card on the observe map,
// the predict-first setup on the what-if map. Sharing the stage keeps the first
// frame this scene ever draws (the engine draws one before onBeatChange) on the
// stage the slide actually opens on, which is what the legibility check
// compares. The two maps still open differently, because s02's Lens card names
// the cricket session it times and s03's first line names the sprint; the setup
// is chosen per map, and onBeatChange() re-arms the stage once the slide is
// known, which is where the what-if runs its sprint and earns the 40.
const S_OPEN = 0, S_CRICKET = 1, S_NOSWEAT = 2, S_SABOTAGE = 3;
const W_RUN = 4, W_NAILS = 5;

const BEAT_STEP_MAP = [
  [{ idx: S_OPEN, dwellMs: null }],
  [{ idx: S_CRICKET, dwellMs: null }],
  [{ idx: S_NOSWEAT, dwellMs: null }],
  [{ idx: S_SABOTAGE, dwellMs: null }],
];
const WHATIF_MAP = [
  [{ idx: S_OPEN, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

const NAILS = ['a great heat sponge', 'two-thirds water', 'sweat: evaporation'];
const SHOW_IN = 0.8;      // seconds between refreshes of a live reading

// When Kabir looks alarmed: past 40, which the model's own oil-under-a-sprint
// reading (40.3) clears and water's sprint (38.8) never reaches.
const KABIR_ALARM = 40.0;

const minsLabel = (m) => (m >= 60 ? `${Math.round(m / 60)} h` : `${m} min`);
const sign = (v) => (Number(v) >= 0 ? `+${v}` : `${v}`);

export class TwoCupsSceneFever extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 4: BEAT_STEP_MAP, 3: WHATIF_MAP };
  static LENS_STAGE = -1;      // the card is drawn by hand, so the what-if can share this stage
  static CONTINUOUS = false;      // comes to rest: see busy() - only a run moves
  static ARIA_LABEL =
    'Two glass tanks of fluid take exactly the same heat. The left tank is your real water: two hours of ' +
    'cricket with sweating on lifts it from 37.0 to 37.5 degrees and holds it there, because the hotter it ' +
    'gets the more it sweats. Switch the sweating off and the water tank races past the 39 degree fever line ' +
    'and stops at 41.5. Dial the body fluid to oil and cricket climbs faster but settles at the same 37.5. ' +
    'A sprint makes heat faster than sweat can catch up: water ends at 38.8, under the fever line, while oil ' +
    'passes 40. Dial it to sand and the sprint stops the run at 41.5.';

  static CONTROLS = [
    { type: 'button', id: 'water', label: 'Body fluid: water', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'oil', label: 'Body fluid: oil', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'sand', label: 'Body fluid: sand', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'act', label: 'Activity:', options: ACTIVITIES.map((a) => ({ value: a.id, label: a.label })) },
    { type: 'select', id: 'sweat', label: 'Sweating:', options: [{ value: 'on', label: 'on' }, { value: 'off', label: 'off' }] },
    { type: 'button', id: 'run', label: 'Run it' },
  ];

  constructor(container, config) {
    super(container, config);
    this._you = new Body('water');
    this._sab = new Body('water');
    this._fluid = 'water';
    this._act = 'cricket';
    this._sweat = 'on';
    this._session = { mins: 120, play: 16 };
    this._run = null;
    this._log = [];
    this._showIn = 0;
    this._read = { you: 37, sab: 37, at: 0 };
    this._verdictAge = -1;
    this._found = false;
    this._foundAge = -1;
    this._dialled = false;
    this.mode = 'water';
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 15, y - 15, 30, 30, 6);
          g.fillStyle = mix(c.bgSurface, c.glass, 0.3);
          g.fill();
          g.fillStyle = c.water;
          g.fillRect(x - 13, y - 2, 26, 15);
        },
        text: 'a tank with a heater in it', sub: 'a cartoon of a body, not a body',
      },
      {
        icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t),
        text: 'sessions are sped up', sub: 'two hours of cricket in 16 s',
      },
      {
        icon: (g, x, y) => {
          for (const [dx, dy] of [[-7, -8], [7, -8], [0, 8]]) {
            g.beginPath();
            g.arc(x + dx, y + dy, 4.5, 0, Math.PI * 2);
            g.fillStyle = c.glass;
            g.fill();
          }
        },
        text: 'sweating can be switched off', sub: 'the heat is realistic for a child',
      },
    ];
  }

  // -- Beats ------------------------------------------------------------------

  enter(stage) {
    this._run = null;
    this._verdictAge = -1;
    this._foundAge = -1;
    // The fever crossing is a verdict on the run this beat started, so it does
    // not survive into the next one: a resumed mount shows what it is watching.
    this._found = false;
    this._showIn = 0;
    this._dialled = false;
    if (stage === S_OPEN) {
      this._openBeat();
    } else if (stage === S_CRICKET) {
      this._tune('water', 'cricket', 'on');
      this._log = [];
      this._start({ mins: 120, play: 16 });
    } else if (stage === S_NOSWEAT) {
      this._tune('water', 'cricket', 'off');
      this._log = [];
      this._start({ mins: 20, play: 10 });
    } else if (stage === S_SABOTAGE) {
      this._tune('water', 'cricket', 'on');
      this._log = [];
    } else if (stage === W_RUN) {
      this._tune('oil', 'cricket', 'on');
      this._log = [];
    }
  }

  /**
   * The shared opening stage. On the what-if map oil's capacity under a sprint is
   * what puts Kabir at the 41 s03's first line names, so that map runs the sprint
   * here: the 41 on the tank is a reading the learner watches arrive, not a
   * constant laid over the frame while its own chips say something else. s02
   * opens on the same stage under its own Lens card, which times two hours of
   * cricket, so its strip keeps saying cricket and nothing runs behind the card.
   */
  _openBeat() {
    const whatIf = this.beatCount === 3;
    this._tune('oil', whatIf ? 'sprint' : 'cricket', 'on');
    this._log = [];
    if (whatIf) this._start();
  }

  // The engine enters stage 0 once from setup(), before it has said which slide
  // this is, so re-arm the beat now that it knows. The _run guard keeps a beat
  // change that lands on stage 0 mid-sprint from starting the run twice.
  onBeatChange(beatIndex, beatCount) {
    super.onBeatChange(beatIndex, beatCount);
    if (this.stage === S_OPEN && this._run === null) this._openBeat();
  }

  /** Put both cups back to 37.0 and adopt a new setup. */
  _tune(fluid, act, sweat) {
    this.animateFor?.();
    this._fluid = fluid;
    this._act = act;
    this._sweat = sweat;
    this.mode = fluid;
    this._you.reset('water', act, sweat === 'on');
    this._sab.reset(fluid, act, sweat === 'on');
    this._session = this._sessionFor(act);
    this._read = { you: 37, sab: 37, at: 0 };
  }

  _sessionFor(act) {
    // With the sweating off the level races up, so that beat watches a shorter
    // spell of cricket rather than two hours; the clock chip says which.
    if (this.stage === S_NOSWEAT && act === 'cricket') return { mins: 20, play: 10 };
    const a = activityById(act);
    return { mins: a.mins, play: a.play };
  }

  _start(session) {
    this.animateFor?.();
    if (session) this._session = session;
    this._run = new BodyRun([this._you, this._sab], {
      activity: this._act, sweatOn: this._sweat === 'on', mins: this._session.mins, play: this._session.play,
    });
    this._showIn = 0;
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_OPEN) return true;
    if (st === S_CRICKET || st === S_NOSWEAT) return id !== 'run';
    return false;
  }

  isControlDisabled(id) { return id !== 'run' && this.busy(); }

  getControlValue(id) {
    if (id === 'act') return this._act;
    if (id === 'sweat') return this._sweat;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'water' || id === 'oil' || id === 'sand') {
      this._dialled = true;
      this._tune(id, this._act, this._sweat);
    } else if (id === 'act') {
      this._tune(this._fluid, value, this._sweat);
    } else if (id === 'sweat') {
      this._tune(this._fluid, this._act, value);
    } else if (id === 'run') {
      this._start();
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------

  update(d) {
    if (this._run && this._run.busy) {
      this._run.step(d);
      // the find is the sabotaged tank crossing the line, not the real one
      if (this._sab.hitFever && !this._found && this._fluid !== 'water') {
        this._found = true;
        this._foundAge = 0;
        this.celebrate(CUP.sab.x, CUP.y0 + 70);
        this.requestUiUpdate?.();
      }
      if (!this._run.busy) this._logRun();
      this._showIn -= d;
      if (this._showIn <= 0) {
        this._showIn = SHOW_IN;
        this._read = { you: this._you.temp, sab: this._sab.temp, at: this._run.real };
      }
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._foundAge >= 0) this._foundAge += d;
  }

  _logRun() {
    const a = activityById(this._act);
    const dYou = (this._you.temp - 37).toFixed(1);
    const dSab = (this._sab.temp - 37).toFixed(1);
    const word = this._sab.temp >= DANGER_C ? 'stop' : this._sab.temp >= FEVER_C ? 'fever' : 'fine';
    this._log.unshift({
      text: `${a.chip} ${minsLabel(this._session.mins)}  \u00b7  you ${sign(dYou)}  \u00b7  ${this._fluid} ${sign(dSab)}  \u00b0C`,
      word,
    });
    if (this._log.length > 3) this._log.length = 3;
    this._verdictAge = 0;
    this._read = { you: this._you.temp, sab: this._sab.temp, at: this._run.real };
    this.requestUiUpdate?.();
  }

  busy() { return !!(this._run && this._run.busy); }

  // -- Drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, BENCH_Y);
    const a = activityById(this._act);
    const heat = heatLevel(a);
    const whatIf = this.beatCount === 3;
    // The engine's very first frame, drawn from setup() before the host has said
    // which slide this is. The two slides open on different activities, so
    // nothing that names one is drawn until beatCount is in: the chip column and
    // the top strip stay off it rather than claim an activity a frame later.
    const known = this.beatCount != null;
    const you = this._read.you;
    // Both tanks draw what the model produced. The 41 s03's first line names is
    // the sprint the what-if setup beat runs, so the picture and the chips beside
    // it can never say opposite things.
    const sab = this._read.sab;
    const sweat = this._sweat === 'on' ? 1 : 0;
    const running = this.busy();

    drawKabir(ctx, c, 36, 374, 0.44, sab >= KABIR_ALARM ? 'oops' : 'think', t);

    drawTank(ctx, c, { x: CUP.you.x, fluid: 'water', temp: you, heat, sweat, running, t });
    drawTank(ctx, c, { x: CUP.sab.x, fluid: this._fluid, temp: sab, heat, sweat, running, t: t + 3 });
    drawFeverLine(ctx, c, t);
    if (known) {
      drawHeatChips(ctx, c, {
        inW: a.watts + SUN_W,
        sweatW: this._you.sweatW,
        sabSweatW: this._fluid === 'water' ? null : this._sab.sweatW,
        youFever: this._you.hitFever ? this._you.feverAt : null,
        sabFever: this._sab.hitFever ? this._sab.feverAt : null,
        sabName: this._fluid,
        same: this._fluid === 'water' && !sab.hitFever,
      });
    }

    this._headers(ctx, c, you, sab, t, whatIf);
    this._topStrip(ctx, c, a, t, whatIf);
    drawLog(ctx, c, this._log, this.busy() ? this._run.progress : 0);
    if (this.stage === W_NAILS) this._nails(ctx, c);
    if (this.stage === S_OPEN && !whatIf) drawLensCard(ctx, c, { age: this.age, t, dim: true, rows: this.lensRows(c) });
  }

  /** Column headers and the two big readings (the readings only on the what-if). */
  _headers(ctx, c, you, sab, t, whatIf) {
    if (this.stage !== W_NAILS) {
      pill(ctx, c, 'you', 16, 62, { bg: c.labelMuted, size: 14, align: 'left' });
      pill(ctx, c, 'sabotage', 664, 62, { bg: c.labelMuted, size: 14, align: 'right' });
    }
    const p = popAt(this.age, 0.15);
    if (whatIf) {
      pill(ctx, c, `${you.toFixed(1)} \u00b0C`, CUP.you.x, 146, { bg: tempCol(c, you), size: 20, display: true, ...(p || {}) });
    }
    pill(ctx, c, 'water', CUP.you.x, 176, { bg: c.water, size: 14 });
    pill(ctx, c, this._fluid, CUP.sab.x, 176, { bg: fluidCol(c, this._fluid), size: 14 });
  }

  /** The strip along the top: what is running, what it found, what to do. */
  _topStrip(ctx, c, a, t, whatIf) {
    if (this.beatCount == null) return;   // the engine's very first frame, before the slide is known
    pill(ctx, c, `${a.chip} \u00b7 ${minsLabel(this._session.mins)}`, 16, 28, { bg: c.accent, size: 15, align: 'left' });
    const on = this._sweat === 'on';
    pill(ctx, c, on ? `sweat ${this._you.sweatLph.toFixed(1)} L/h` : 'no sweat', 664, 28, {
      bg: on ? c.glass : c.bad, size: 15, align: 'right',
    });
    const ask = this._ask(c, t, whatIf);
    if (ask) {
      pill(ctx, c, ask.text, 340, 28, { bg: ask.bg, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this.busy()) {
      pill(ctx, c, `${mmSS(this._read.at)} of ${minsLabel(this._session.mins)}`, 340, 28, { bg: c.s2, size: 15 });
      return;
    }
    if (this._found && this._foundAge >= 0 && this._foundAge < 6) {
      const q = popAt(this._foundAge, 0.1);
      pill(ctx, c, "that is water's doing", 340, 28, { bg: c.good, size: 15, ...(q || {}) });
      return;
    }
    if (this._verdictAge >= 0) {
      const cross = this._read.sab >= FEVER_C;
      const q = popAt(this._verdictAge, 0.1);
      pill(ctx, c, cross ? 'fever line: crossed' : 'fever line: clear', 340, 28, {
        bg: cross ? c.warning : c.good, size: 15, ...(q || {}),
      });
      return;
    }
    pill(ctx, c, `${minsLabel(this._session.mins)} in ${this._session.play} s`, 340, 28, { bg: c.labelMuted, size: 15 });
  }

  /** What this beat wants the learner to do, or null when the beat is running. */
  _ask(c, t, whatIf) {
    const st = this.stage;
    if (this.busy()) return null;
    if (st === S_OPEN) return whatIf ? { text: 'predict: how long before a fever?', bg: c.warning } : null;
    if (this._verdictAge >= 0) return null;
    if (st === S_SABOTAGE) return { text: 'pick a fluid, then run it', bg: c.accent };
    if (st === W_RUN && !this._dialled) return { text: 'turn the dial, then run it', bg: c.accent };
    if (st === W_RUN) return { text: 'pick an activity, then run', bg: c.accent };
    return null;
  }

  /** The three takeaway chips, in the header row, on the nails beat. */
  _nails(ctx, c) {
    let px = 92;
    for (let i = 0; i < NAILS.length; i++) {
      const q = popAt(this.age, 0.25 + i * 0.3);
      if (q) px += pill(ctx, c, NAILS[i], px, 62, { bg: c.good, size: 15, align: 'left', ...q }).w + 8;
    }
  }
}
