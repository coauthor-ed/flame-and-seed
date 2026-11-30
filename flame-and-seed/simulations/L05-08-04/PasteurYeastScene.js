/**
 * PasteurYeastScene - blk-l05-08-04-s03 (observe). Run Pasteur's own week:
 * two flasks of grape juice, one open to air and one corked, weighed at the
 * end. Then divide what each one spent on its sugar by the yeast it grew, and
 * look inside one yeast in each flask to see which pipeline turned.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens    - the Lens card; the two flasks standing ready behind it.
 *   1 Run     - run both flasks a week. The record fills only when the week is
 *               done: the same sugar gone from both, very different yeast.
 *   2 Ratio   - divide by the new yeast: one bar per flask, four times apart.
 *   3 Eyecam  - the Lens on one yeast in each flask; one glucose through both
 *               pipelines: thirty coins against two.
 *   4 Switch  - a sealed flask already running; lift the cork halfway and
 *               watch the sugar per gram of new yeast collapse.
 *
 * Canvas: a week of two flasks breathing, budding and filling, a cork coming
 * off and two pipelines turning, is all continuous motion; the labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, alpha, drawClockIcon, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  LAB, PER_GRAM_AIR, PER_GRAM_SEALED, CARD, TOP, BENCH_Y, FLASK_BASE, AIR_X, SEAL_X,
  Week, Pipeline, drawBench, drawSugarJar, drawFlask, flaskGeom, drawOxygen, drawLightPool,
  drawWeekTrack, drawRecord, drawRatioPanel, drawPipeline, drawEarned, g1, g2, one,
} from './PasteurKit.js';

const S_LENS = 0, S_RUN = 1, S_RATIO = 2, S_EYECAM = 3, S_SWITCH = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_RATIO, dwellMs: null }],
  [{ idx: S_EYECAM, dwellMs: null }],
  [{ idx: S_SWITCH, dwellMs: null }],
];
const EYE = [{ x: AIR_X, y: 206, r: 92 }, { x: SEAL_X, y: 206, r: 92 }];

export class PasteurYeastScene extends StoryScene {
  static CONTINUOUS = false;      // every move is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Pasteur runs two flasks of yeast in grape juice for a week, one open to air and one corked. Both use up ' +
    '6.0 grams of sugar. The open flask turns it into 2.6 grams of new yeast, almost no alcohol and about ' +
    '4 grams of carbon dioxide; the corked one grows only 0.65 grams of new yeast, fills with 2.9 grams of ' +
    'alcohol, and gives off about 2 grams of carbon dioxide. That is 9.2 grams of sugar per gram of new yeast ' +
    'against 2.3, four times as much. Inside a yeast, air runs the powerhouse for thirty coins a glucose and ' +
    'sealed yeast ferments for two. Lift the cork on a running sealed flask and the sugar per gram of new ' +
    'yeast falls as the yeast blooms.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run a week' },
    { type: 'button', id: 'pergram', label: 'Compute per gram' },
    { type: 'button', id: 'glucose', label: 'Run one glucose' },
    { type: 'button', id: 'air', label: 'Lift the cork' },
    { type: 'button', id: 'again', label: 'Run the week again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._week = new Week();
    this._pipes = [new Pipeline(true), new Pipeline(false)];
    this._perGram = false;
    this._shownAt = -1;      // when the record landed
    this._foundAt = -1;      // when the four times was found
    this._pipAt = -1;        // when the two pipelines finished
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => drawClockIcon(g, c, x, y, 1.2), text: 'a week runs in 8 seconds', sub: 'seven days of yeast' },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 13, y + 12); g.lineTo(x - 11, y - 4); g.lineTo(x - 5, y - 12);
          g.lineTo(x + 5, y - 12); g.lineTo(x + 11, y - 4); g.lineTo(x + 13, y + 12);
          g.closePath();
          g.fillStyle = alpha(c.glass, 0.5); g.fill();
          g.lineWidth = 2.5; g.strokeStyle = c.glass; g.stroke();
        },
        text: "flasks and weights like Pasteur's", sub: 'the grams are estimates, drawn to fit',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2);
          g.lineWidth = 3; g.strokeStyle = c.warning; g.stroke();
          g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
        },
        text: 'the yeast is drawn 20,000 times', sub: 'a real one is 8 micrometres wide',
      },
    ];
  }

  /** Every beat opens on the state its own paragraph is about. */
  enter(stage) {
    const w = new Week();
    if (stage === S_RATIO || stage === S_EYECAM) { w.days = LAB.days; w.running = false; }
    if (stage === S_SWITCH) w.start();
    this._week = w;
    this._pipes = [new Pipeline(true), new Pipeline(false)];
    this._perGram = false;
    this._shownAt = -1;
    this._foundAt = -1;
    this._pipAt = -1;
    this.requestUiUpdate?.();
  }

  // -- controls ------------------------------------------------------------------

  isControlHidden(id) {
    const w = this._week;
    if (id === 'run') return this.stage !== S_RUN || w.running;
    if (id === 'pergram') return this.stage !== S_RATIO || this._perGram;
    if (id === 'glucose') return this.stage !== S_EYECAM || this._pipes.some((p) => p.busy);
    if (id === 'air') return this.stage !== S_SWITCH || w.switched || !w.running;
    if (id === 'again') return this.stage !== S_SWITCH || w.running;
    return true;
  }
  isControlDisabled() { return false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run' || id === 'again') { this._week.start(); this._shownAt = -1; }
    else if (id === 'pergram') this._perGram = true;
    else if (id === 'glucose') for (const p of this._pipes) p.run();
    else if (id === 'air') this._week.open();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    const st = this.stage;
    if (st === S_SWITCH && !this._week.switched) {
      const g = flaskGeom(SEAL_X, FLASK_BASE);
      if (Math.abs(p.x - SEAL_X) < g.hw + 20 && p.y > g.top - 40 && p.y < g.base + 6) this._week.open();
    } else if (st === S_RATIO && !this._perGram) {
      if (p.y > CARD.y - 12) this._perGram = true;
    } else if (st === S_EYECAM) {
      for (let i = 0; i < EYE.length; i++) {
        if (Math.hypot(p.x - EYE[i].x, p.y - EYE[i].y) < EYE[i].r + 8) this._pipes[i].run();
      }
    }
  }

  // -- frame ----------------------------------------------------------------------

  update(d) {
    const w = this._week;
    const wasRunning = w.running;
    w.step(d);
    if (wasRunning && !w.running) {
      this._shownAt = this.age;
      if (this.stage === S_RUN || this.stage === S_SWITCH) this.celebrate(W / 2, 268, 24);
    }
    if (this._perGram && this._foundAt < 0) {
      this._foundAt = this.age;
      this.celebrate(W / 2, 300, 28);
    }
    let any = false;
    for (const p of this._pipes) {
      p.step(d);
      if (p.busy) any = true;
    }
    if (this.stage === S_EYECAM && !any && this._pipAt < 0 && this._pipes.every((p) => p.finished)) {
      this._pipAt = this.age;
      this.celebrate(W / 2, 216, 26);
    }
  }

  busy() {
    const w = this._week;
    return w.busy || (w.switched && w.openK < 1) || this._pipes.some((p) => p.busy);
  }

  // -- draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c, t);
    const st = this.stage;
    if (st === S_EYECAM) {
      this._drawEye(ctx, c, t);
    } else {
      drawLightPool(ctx, c, AIR_X, BENCH_Y + 6, 128, 30);
      drawLightPool(ctx, c, SEAL_X, BENCH_Y + 6, 128, 30);
      drawSugarJar(ctx, c, 636, 338, 0.66);
      this._drawFlasks(ctx, c, t);
      drawKabir(ctx, c, 72, 352, 0.5, st === S_SWITCH && this._week.running ? 'think' : 'proud', t);
    }
    if (st === S_LENS) return;
    this._top(ctx, c, t);
    this._card(ctx, c, t);
    this._chips(ctx, c, t);
  }

  /** The two flasks, at whatever the week has reached. */
  _drawFlasks(ctx, c, t) {
    const w = this._week;
    const a = w.air(), s = w.sealed();
    const g = drawFlask(ctx, c, t, {
      cx: AIR_X, base: FLASK_BASE, air: true,
      juice: 1 - a.used / LAB.startSugar, grown: a.grown, alcohol: a.alcohol, co2: a.co2,
    });
    drawOxygen(ctx, c, g, t, 1);
    drawFlask(ctx, c, t, {
      cx: SEAL_X, base: FLASK_BASE, air: false, open: w.openK,
      juice: 1 - s.used / LAB.startSugar, grown: s.grown, alcohol: s.alcohol, co2: s.co2,
    });
    if (w.switched) drawOxygen(ctx, c, flaskGeom(SEAL_X, FLASK_BASE), t, w.openK);
  }

  /** Beat 3: the Lens on one yeast in each flask, with its own pipeline. */
  _drawEye(ctx, c, t) {
    for (let i = 0; i < EYE.length; i++) {
      const b = EYE[i];
      const air = i === 0;
      const p = this._pipes[i];
      drawPipeline(ctx, c, t, p, b);
      const pop = this._pipAt >= 0 ? popAt(this.age - this._pipAt, i * 0.2) : null;
      drawEarned(ctx, c, b, air, air ? LAB.coinsAir : LAB.coinsSealed, pop);
      pill(ctx, c, air ? 'with air' : 'sealed', b.x, b.y - b.r + 34, { bg: air ? c.s1 : c.s5, size: 15 });
      pill(ctx, c, air ? 'powerhouse' : 'fermentation', b.x, b.y + b.r + 18, {
        bg: air ? c.s4 : c.s7, size: 14,
      });
    }
  }

  /** The state chip, the week track, and the two flask names. */
  _top(ctx, c, t) {
    const st = this.stage;
    const name = {
      [S_RUN]: 'Pasteur, 1859', [S_RATIO]: 'one week, both flasks',
      [S_EYECAM]: 'the lens, inside one yeast', [S_SWITCH]: 'the sealed flask, halfway',
    }[st];
    pill(ctx, c, name, 18, TOP, { bg: c.labelMuted, size: 15, align: 'left' });
    if (st !== S_EYECAM) {
      pill(ctx, c, 'one week', 470, TOP, { bg: c.labelMuted, size: 14, align: 'right' });
      drawWeekTrack(ctx, c, 562, TOP, this._week.days);
    }
    if (st !== S_EYECAM) {
      pill(ctx, c, 'with air', AIR_X, 120, { bg: c.s1, size: 15 });
      pill(ctx, c, 'sealed', SEAL_X, 120, { bg: c.s5, size: 15 });
    }
    void t;
  }

  /** The record card, or the two bars that beat is about. */
  _card(ctx, c) {
    const st = this.stage;
    const w = this._week;
    if (st === S_RATIO || st === S_SWITCH) {
      drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
      const a = w.air(), s = w.sealed();
      const rv = (s2) => (s2.grown > 0.02 ? s2.used / s2.grown : 0);
      const reveal = st === S_RATIO ? this._foundAt : this._shownAt;
      const p = reveal >= 0 ? popAt(this.age - reveal, 0.1) : null;
      drawRatioPanel(ctx, c, {
        x: CARD.x + 24, y: CARD.y + 62, w: CARD.w - 48, max: 10,
        title: 'sugar used per gram of new yeast',
        rows: [
          { name: 'with air', col: c.s1, v: rv(a), value: p ? `${one(PER_GRAM_AIR)} g` : null, valueCol: c.s1 },
          {
            name: 'sealed', col: c.s5, v: rv(s),
            value: p ? `${one(rv(s))} g` : null,
            valueCol: w.switched ? c.good : c.s5,
          },
        ],
        chips: st === S_RATIO && p ? [['four times the sugar', c.warning, 292, 74, p]] : [],
      });
      if (st === S_SWITCH && p) {
        const q = popAt(this.age - this._shownAt, 0.3);
        if (q) pill(ctx, c, w.switched ? 'the cork came off halfway' : 'the cork never came off',
          CARD.x + CARD.w / 2, CARD.y + 130, { bg: w.switched ? c.good : c.warning, size: 14, ...q });
      }
      return;
    }
    const show = w.days >= LAB.days || this._shownAt >= 0;
    const a = w.air(), s = w.sealed();
    if (st === S_EYECAM) {
      drawRecord(ctx, c, [
        { label: 'coins per glucose', air: `${LAB.coinsAir}`, sealed: `${LAB.coinsSealed}`, hi: true },
        { label: 'sugar used', air: g1(LAB.used), sealed: g1(LAB.used) },
        { label: 'yeast grown', air: g2(LAB.air.grown), sealed: g2(LAB.sealed.grown) },
        { label: 'alcohol made', air: g1(0), sealed: g1(LAB.sealed.alcohol) },
      ]);
      return;
    }
    drawRecord(ctx, c, [
      { label: 'sugar used', air: show ? g1(a.used) : null, sealed: show ? g1(s.used) : null },
      { label: 'yeast grown', air: show ? g2(a.grown) : null, sealed: show ? g2(s.grown) : null },
      { label: 'alcohol made', air: show ? g1(a.alcohol) : null, sealed: show ? g1(s.alcohol) : null },
      { label: 'carbon dioxide made', air: show ? g1(a.co2) : null, sealed: show ? g1(s.co2) : null },
    ]);
  }

  /** The one chip that says what this beat wants. */
  _chips(ctx, c, t) {
    const st = this.stage;
    const w = this._week;
    const y = TOP + 38;
    if (st === S_RUN) {
      if (!w.running && w.days === 0) {
        pill(ctx, c, 'run both flasks a week', 340, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (w.running) {
        pill(ctx, c, 'the week is running', 340, y, { bg: c.accent, size: 15 });
      } else {
        const p = popAt(this.age - this._shownAt, 0.1);
        if (p) pill(ctx, c, 'the same sugar is gone from both', 340, y, { bg: c.good, size: 15, ...p });
      }
    } else if (st === S_RATIO) {
      if (!this._perGram) {
        pill(ctx, c, 'divide by the new yeast', 340, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
    } else if (st === S_EYECAM) {
      const busy = this._pipes.some((p) => p.busy);
      if (this._pipAt < 0 && !busy) {
        pill(ctx, c, 'run one glucose in each', 340, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (busy) {
        pill(ctx, c, this._pipes[0].busy ? 'the powerhouse turns' : 'fermentation turns', 340, y, { bg: c.accent, size: 15 });
      } else {
        const p = popAt(this.age - this._pipAt, 0.15);
        if (p) pill(ctx, c, 'thirty coins against two', 340, y, { bg: c.good, size: 15, ...p });
      }
    } else if (!w.switched && w.running) {
      pill(ctx, c, 'lift the cork halfway', 340, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (w.switched && w.running) {
      pill(ctx, c, 'the yeast is blooming', 340, y, { bg: c.good, size: 15 });
    } else {
      pill(ctx, c, w.switched ? 'air for half the week' : 'sealed the whole week', 340, y, {
        bg: w.switched ? c.warning : c.labelMuted, size: 15,
      });
    }
  }
}
