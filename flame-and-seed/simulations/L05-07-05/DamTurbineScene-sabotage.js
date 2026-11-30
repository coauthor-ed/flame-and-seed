/**
 * DamTurbineScene (preset: sabotage) - blk-l05-07-05-s02 (observe) and
 * blk-l05-07-05-s03 (what-if). The powerhouse as the previous lesson drew it -
 * the inner wall flat as a dam, the gap as the reservoir above it, the matrix
 * below, the chain's pullers pumping ions up, the turbine spanning the wall -
 * and then the three ways to break it. The learner says which part fails,
 * runs, and reads five read-outs; then the same model runs under a three-way
 * dial so the three failures can be compared side by side.
 *
 * Beats (splitSteps counts 4 on s02, 3 on s03):
 *   0 Lens   - the three marks are a plug, holes and a wedge; the real ones are
 *              cyanide, a leak protein and oligomycin; heat is a thermometer.
 *   1 Block  - the plug. Predict, run, read all five.
 *   2 Holes  - reset, punch holes. Predict, run, read. Notice what stays high.
 *   3 Jam    - reset, jam the turbine. Predict, run, read.
 *   what-if: 0 setup (Kabir's three claims, predict first, controls locked),
 *             1 run (the dial, and the run it starts),
 *             2 nails (the finding held, the dial still live).
 *
 * Canvas: the water level in the dam, the electrons falling, the rotor turning
 * and the heat rising are all continuous motion, and a comparison of three
 * failures has to be seen rather than read. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, pill, popAt, drawWall, drawCard, mix, font, rr, stadium, darken,
} from '../shared/StoryKit.js';
import { drawMito, realTag } from './DamParts.js';
import {
  SabotageRig, RunLog, drawStrip, SABOTAGE, SAB, READOUTS,
  RIG, VERDICT_Y, HINT_Y, RUN_S, MODE_NONE,
} from './DamTurbineKit.js';

const O_LENS = 0, O_BLOCK = 1, O_HOLES = 2, O_JAM = 3;
const W_SETUP = 10, W_RUN = 11, W_NAILS = 12;

/** The observe slide's four beats, in order. */
const MAP_OBSERVE = [
  [{ idx: O_LENS, dwellMs: null }],
  [{ idx: O_BLOCK, dwellMs: null }],
  [{ idx: O_HOLES, dwellMs: null }],
  [{ idx: O_JAM, dwellMs: null }],
];
/** The what-if slide's three STEP beats. Its own stage ids, so one scene file
 *  plays the observe run on one slide and the dial on the other. */
const MAP_WHATIF = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];
/** Which sabotage each observe beat arms. */
const BEAT_SAB = { [O_BLOCK]: 'block', [O_HOLES]: 'holes', [O_JAM]: 'jam' };

/** The learner predicts which PART fails first; the slide's own answer. */
const PARTS = [
  { value: 'chain', label: 'the chain' },
  { value: 'dam', label: 'the dam' },
  { value: 'turbine', label: 'the turbine' },
];
const TRUTH = { block: 'chain', holes: 'dam', jam: 'turbine' };
/** The dial's own words: the three verbs the slide uses, short enough that the
 *  three of them fit clear of the run log. */
const DIAL = { block: 'block it', holes: 'punch holes', jam: 'jam it' };
/** ...and the read-out that shows it, so the strip can tick or cross the pick. */
const PART_READOUT = { chain: 'electrons', dam: 'ions', turbine: 'atp' };

/** A run reports its numbers at four fixed moments, not every frame, so the
 *  strip's text stands still and reads as a log. */
const MARKS = [0, 0.25, 0.5, 0.75, 1].map((u) => u * RUN_S);

/** The mark and its chip, measured as one pair and centred on cx, so the pair
 *  cannot drift off the line the way a centred chip and a floated mark would. */
function markWithChip(ctx, c, ok, label, cx, y, o) {
  const size = o.size ?? 15;
  ctx.save();
  ctx.font = font(c, 800, size);
  const tw = ctx.measureText(label).width;
  ctx.restore();
  const gap = 8, mh = size + 13, pw = tw + 24;
  const x0 = cx - (mh + gap + pw) / 2;
  const m = mark(ctx, c, ok, x0 + mh / 2, y, { size, ...o });
  pill(ctx, c, label, m.x0 + m.w + gap, y, { align: 'left', size, ...o });
}

/** The tick and the cross, drawn as paths and never typed. The deck's canvas
 *  font stack carries neither U+2713 nor U+2717 on a bare system, and a verdict
 *  pill that spelled them came out as an empty tofu box: the one piece of
 *  feedback the "Predict first" beat exists to deliver, unreadable. Same shape,
 *  and the same options and return, as pill(). */
function mark(ctx, c, ok, x, y, o = {}) {
  const size = o.size ?? 16;
  const bg = o.bg ?? (ok ? c.good : c.bad);
  const ink = o.ink ?? c.bgDeep;
  const h = size + 13, w = h;
  const x0 = x - w / 2, y0 = y - h / 2;
  const s = o.scale ?? 1;
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (s !== 1) {
    ctx.translate(x0 + w / 2, y);
    ctx.scale(s, s);
    ctx.translate(-(x0 + w / 2), y);
  }
  stadium(ctx, x0, y0 + 3, w, h);
  ctx.fillStyle = darken(bg, 0.35);
  ctx.fill();
  rr(ctx, x0, y0, w, h, h / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  const cx = x0 + w / 2, r = h * 0.24;
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(2, h * 0.12);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (ok) {
    ctx.moveTo(cx - r * 1.5, y + r * 0.1);
    ctx.lineTo(cx - r * 0.35, y + r * 1.2);
    ctx.lineTo(cx + r * 1.5, y - r * 1.2);
  } else {
    ctx.moveTo(cx - r, y - r);
    ctx.lineTo(cx + r, y + r);
    ctx.moveTo(cx + r, y - r);
    ctx.lineTo(cx - r, y + r);
  }
  ctx.stroke();
  ctx.restore();
  return { x0, y0, w, h };
}

export class DamTurbineSceneSabotage extends StoryScene {
  static CONTINUOUS = false;      // every run is bounded: see busy()
  /** tools/beat-check reads this one statically, so it stays the observe map. */
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],
    [{ idx: 1, dwellMs: null }],
    [{ idx: 2, dwellMs: null }],
    [{ idx: 3, dwellMs: null }],
  ];
  /** The two slides have different beat counts, so each gets its own map. */
  static BEAT_MAPS = { 4: MAP_OBSERVE, 3: MAP_WHATIF };
  static LENS_STAGE = O_LENS;
  static ARIA_LABEL =
    'A mitochondrion drawn as a dam: the chain pumps hydrogen ions into the gap above the inner wall, and the ' +
    'turbine in the wall lets them flow back into the matrix and turns them into ATP. Block the last puller and ' +
    'no electron reaches oxygen: the chain stops, the dam drains once through the turbine and is never refilled, ' +
    'and no oxygen is used at all. Punch holes in the dam and the electrons still fall and oxygen is used faster ' +
    'than ever, but the ions leak straight back and miss the turbine, so ATP falls and heat takes the whole fall. ' +
    'Jam the turbine and the dam fills to the brim, the chain cannot push against a full dam, and nothing is made.';

  static CONTROLS = [
    { type: 'select', id: 'predict', label: 'Fails first:', options: PARTS },
    { type: 'button', id: 'block', label: 'Block the last puller', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'holes', label: 'Punch holes in the dam', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'jam', label: 'Jam the turbine', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run it' },
    { type: 'button', id: 'reset', label: 'Reset' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new SabotageRig(MODE_NONE);
    this._rig.rest();                 // the first frame shows the same numbers
    this._log = new RunLog();
    this.mode = MODE_NONE;            // read by the host to highlight the dial
    this._pick = null;
    this._verdictAt = -1;
    this._celebrated = -1;
    this._shot = null;
    this._takeShot();
  }

  // -- state -------------------------------------------------------------------------

  _whatIf() { return this.stage >= W_SETUP; }
  _live() { return this.stage === O_BLOCK || this.stage === O_HOLES || this.stage === O_JAM || this.stage === W_RUN || this.stage === W_NAILS; }
  /** On the observe slide the beat itself arms the sabotage; on the what-if the
   *  learner turns the dial and that is the world. */
  _armed() { return this._whatIf() ? this.mode : BEAT_SAB[this.stage] ?? MODE_NONE; }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr2(g, x - 8, y - 11, 16, 22, 4); g.fillStyle = c.bad; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 2.5; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4);
          g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke();
        },
        text: 'three marks: plug, holes, wedge',
        sub: 'really: cyanide, a leak, a toxin',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 6, 8, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
          rr2(g, x - 3, y - 13, 6, 18, 3); g.fillStyle = c.bgSurface; g.fill();
          g.fillStyle = c.s6; g.fillRect(x - 3, y - 4, 6, 9);
        },
        text: 'heat is a thermometer',
        sub: 'the fall that nothing catches',
      },
      {
        icon: (g, x, y) => {
          rr2(g, x - 15, y - 10, 30, 20, 6); g.fillStyle = mix(c.bgDeep, c.s1, 0.35); g.fill();
          g.fillStyle = c.s1; g.fillRect(x - 13, y - 2, 26, 5);
        },
        text: 'the dam, as before',
        sub: 'nine seconds is the whole run',
      },
    ];
  }

  enter(stage) {
    if (stage === W_SETUP) {
      this.mode = MODE_NONE;
      this._rig.rest();
      this._pick = null;
    } else if (BEAT_SAB[stage]) {
      this.mode = MODE_NONE;
      this._rig.arm(BEAT_SAB[stage]);
      // The slide asks "predict, run" once per sabotage, so each beat has to
      // ask again. Keeping the last pick handed the learner the previous
      // beat's cross for free, before they had been asked.
      this._pick = null;
    } else if (stage === W_NAILS) {
      this._rig.rest();
    }
    this._markIx = 0;
    this._verdictAt = -1;
    this._takeShot();
  }

  /** The numbers the strip shows: the last mark the run has passed. */
  _takeShot() {
    this._shot = {
      readouts: this._rig.readouts(),
      values: Object.fromEntries(READOUTS.map((r) => [r.key, this._rig.readoutValue(r.key)])),
      t: this._rig.t,
    };
  }

  // -- controls ------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'predict') return this.stage === O_LENS;
    if (id === 'block' || id === 'holes' || id === 'jam') return !this._whatIf() || this.stage === W_SETUP;
    if (id === 'run' || id === 'reset') return !this._live();
    return true;
  }

  isControlDisabled(id) {
    if (id === 'reset') return false;
    return this._rig.busy;
  }

  getControlValue(id) { return id === 'predict' ? (this._pick ?? '') : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'predict') {
      this._pick = PARTS.some((p) => p.value === value) ? value : null;
    } else if (id === 'block' || id === 'holes' || id === 'jam') {
      this.mode = id;
      this._verdictAt = -1;
      this._markIx = 0;
      this._rig.reset(id);          // the slide's "turn the dial" starts the run
      this._takeShot();
    } else if (id === 'run') {
      if (this._armed() !== MODE_NONE) this._rig.reset(this._armed());
      else return;
      this._markIx = 0;
      this._verdictAt = -1;
      this._takeShot();
    } else if (id === 'reset') {
      this._rig.arm(this._armed());
      this._markIx = 0;
      this._verdictAt = -1;
      this._takeShot();
    }
    this.requestUiUpdate?.();
  }

  // -- the run ---------------------------------------------------------------------------

  update(d) {
    const ev = this._rig.step(d);
    // The strip's text stands still between marks: a read-out that changed
    // every frame would be unreadable, and the legibility check reads live
    // numbers in one place as two labels overlapping.
    if (ev !== 'done' && this._rig.t >= MARKS[this._markIx + 1]) {
      this._markIx++;
      this._takeShot();
    }
    if (ev !== 'done') return;
    const kind = this._armed();
    this._markIx = MARKS.length;
    this._takeShot();
    if (this._log.record(kind, this.age)) this._log.ages[kind] = 0;
    this._verdictAt = this.age;
    this._afterRun(kind);
  }

  /** What happens the moment a run is read. */
  _afterRun(kind) {
    const c = this.colors;
    if (!c) return;
    const truth = TRUTH[kind];
    const right = this._pick === truth;
    if (right) this.celebrate(RIG.x + RIG.w / 2, 210, 24);
    if (this._log.done && this._celebrated < 0) {
      this._celebrated = this.age;
      this.celebrate(W / 2, 240, 34);
    }
  }

  busy() { return this._rig.busy; }

  // -- the frame --------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    const kind = this._armed();
    drawCard(ctx, c, RIG.x, RIG.y, RIG.w, RIG.h);
    const g = drawMito(ctx, c, RIG, this._rig, { t, tag: st !== O_LENS && st !== W_SETUP });
    this._log.draw(ctx, c, t);
    this._strip(ctx, c);
    if (st === O_LENS) return;

    this._header(ctx, c, t, kind, g);
    if (st === W_SETUP) this._setup(ctx, c, t);
    if (st === W_RUN || st === W_NAILS) this._dial(ctx, c, t, kind);
    if (st >= W_SETUP) this._predictionCheck(ctx, c, t, kind);
    this._verdict(ctx, c, t, kind);
    this._hint(ctx, c, t, kind);
  }

  /** The state chip and the real name of the sabotage. */
  _header(ctx, c, t, kind, g) {
    const st = this.stage;
    const col = kind === 'block' ? c.bad : kind === 'holes' ? c.flame : kind === 'jam' ? c.warning : c.good;
    pill(ctx, c, kind === MODE_NONE ? 'a working cell' : `sabotage: ${SAB[kind].label}`, 16, 26, {
      bg: kind === MODE_NONE ? c.good : col, size: 15, align: 'left',
    });
    if (kind !== MODE_NONE && st !== W_SETUP) {
      realTag(ctx, c, kind, g.lastX + g.blockHw * 1.3, RIG.y + 22);
    }
    // The run's clock, held still between marks. Nothing has run yet on the
    // what-if's setup beat, so it reads zero and not a finished nine seconds.
    const shown = st === W_SETUP ? 0 : (this._shot?.t ?? 0);
    pill(ctx, c, `run ${shown.toFixed(0)} s of ${RUN_S}`, 464, 26, { bg: c.labelMuted, size: 14, align: 'right' });
  }

  /** The what-if's setup: Kabir's claim, Ajji's answer, and the question. */
  _setup(ctx, c, t) {
    const mx = RIG.x + RIG.w / 2;
    pill(ctx, c, 'holes in the dam is the flame', mx, 78, { bg: c.flame, size: 14, scale: 1 + 0.03 * Math.sin(t * 3) });
    pill(ctx, c, 'everything burns, nothing is caught', mx, 110, { bg: c.s6, size: 13 });
    const q = popAt(this.age, 0.6);
    if (q) pill(ctx, c, 'predict first: for each, what fails first?', mx, VERDICT_Y, { bg: c.accent, size: 15, display: true, ...q });
    pill(ctx, c, 'a baby has holes too', mx, HINT_Y, { bg: c.warning, size: 14, ...popAt(this.age, 1.1) });
  }

  /** The three-way dial. this.mode lights the button the host highlights. */
  _dial(ctx, c, t, kind) {
    const y = 110;
    pill(ctx, c, 'the dial', 16, y, { bg: c.accent, size: 14, align: 'left' });
    let x = 112;                 // clear of the "the dial" chip, not under it
    for (const s of SABOTAGE) {
      const on = this.mode === s;
      x += pill(ctx, c, DIAL[s], x, y, {
        bg: on ? c[s === 'block' ? 'bad' : s === 'holes' ? 'flame' : 'warning'] : c.labelMuted,
        size: 14, align: 'left',
      }).w + 10;
    }
  }

  /** The tick or the cross on the learner's prediction, drawn beside its chip. */
  _predictionCheck(ctx, c, t, kind) {
    const truth = TRUTH[kind];
    if (this._verdictAt < 0 || this.age - this._verdictAt > 2.4) return;
    const right = this._pick === truth;
    const p = popAt(this.age - this._verdictAt, 0.1);
    const bg = right ? c.good : c.bad;
    if (!this._pick) {
      pill(ctx, c, 'run it, then read', RIG.x + RIG.w / 2, VERDICT_Y, { bg, size: 15, ...(p || {}) });
      return;
    }
    const label = PARTS.find((x) => x.value === this._pick).label
      + (right ? '' : ` \u00b7 first: ${truth}`);
    markWithChip(ctx, c, right, label, RIG.x + RIG.w / 2, VERDICT_Y, { bg, ...(p || {}) });
  }

  /** What the run showed, as a chip under the rig. */
  _verdict(ctx, c, t, kind) {
    const p = popAt(this.age - this._verdictAt, 0.25);
    if (this.stage === W_NAILS) {
      // The prediction check owns the verdict line for a couple of seconds
      // after a run on this beat, and the two sat on top of each other.
      if (this._verdictAt >= 0 && this.age - this._verdictAt <= 2.4) return;
      pill(ctx, c, 'three parts, three jobs', RIG.x + RIG.w / 2, VERDICT_Y, { bg: c.accent, size: 16, display: true, ...(p || {}) });
      return;
    }
    if (this._verdictAt < 0 || this.age - this._verdictAt > 3.5) return;
    pill(ctx, c, FINDING_TEXT[kind], RIG.x + RIG.w / 2, HINT_Y, { bg: c.good, size: 15, ...(p || {}) });
  }

  /** The pulsing ask, until the learner has done the thing the beat wants. */
  _hint(ctx, c, t, kind) {
    const st = this.stage;
    if (this._log.done) {
      // The run that finished the three is also the run whose finding is on
      // the hint line, and the celebration used to print over the top of it.
      // The window matches _verdict()'s, so the two can never share the line.
      if (this._verdictAt >= 0 && this.age - this._verdictAt <= 3.5) return;
      const p = popAt(this.age - this._celebrated, 0.2);
      if (p) pill(ctx, c, 'three failures, three parts', W / 2, HINT_Y, { bg: c.good, size: 16, display: true, ...p });
      return;
    }
    if (st === W_NAILS) return;
    if (this._rig.busy) return;
    if (st === W_SETUP) return;          // the setup beat has its own chips
    if (this._verdictAt >= 0 && this.age - this._verdictAt < 3.5) return;
    let text = null, bg = c.accent;
    if (st === W_RUN) { text = this._pick ? 'turn the dial, then run' : 'turn the dial'; }
    else if (this._verdictAt < 0) { text = this._pick ? 'run it' : 'say which part fails first'; }
    if (!text) return;
    pill(ctx, c, text, W / 2, HINT_Y, { bg, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  /** The five read-outs, with the pick and the truth marked. */
  _strip(ctx, c) {
    const kind = this._armed();
    const shot = this._shot;
    // only mark the truth if the learner actually made a prediction
    const mark = this._verdictAt >= 0 && this._pick ? PART_READOUT[TRUTH[kind]] : null;
    drawStrip(ctx, c, {
      readouts: shot?.readouts,
      values: shot?.values,
      pick: this._pick ? PART_READOUT[this._pick] : null,
      mark,
      markOk: this._pick === TRUTH[kind],
    });
  }
}

/** One short line per run, naming what the world did. Not a sentence. */
const FINDING_TEXT = {
  block: 'electrons stop, oxygen untouched',
  holes: 'the fall still happens, as heat',
  jam: 'the dam fills, the chain stops',
};

function rr2(g, x, y, w, h, r) {
  g.beginPath();
  if (typeof g.roundRect === 'function') g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
}
