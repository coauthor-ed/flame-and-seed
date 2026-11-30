/**
 * PredatorScene-preview-lamarck - blk-l08-05-01-s05 (what-if). Kabir's rule
 * turned on and off: beetles that learn to be brown on dark bark, and pass the
 * learning on to their young. The real world runs beside it the whole time, so
 * the learner can see whether the two worlds are actually different.
 *
 * Beats (the slide's STEP sentinels, splitSteps() counts 3):
 *   0 setup  - the rule on the card, the beetles on dark bark, and the
 *               prediction the learner must make before the dial appears.
 *   1 run    - Kabir's rule OFF or ON, and eight generations. The body darkens
 *               either way; only the dial decides whether the babies are born
 *               dark. The bench keeps the real world running as the reference.
 *   2 nails  - the result stays, with the two chips to keep: the darkening is
 *               not passed on, and the history replay gets a lesson of its own.
 *
 * Canvas: beetles darkening as they live, a bird swooping, and two colour
 * charts moving at once are continuous motion, so this is a canvas scene.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { Pop, drawGround, drawBird, drawStrip, drawTwig, L_RUN, DOT } from './PredatorKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The frame: the ground and the rule card above, the two worlds below. */
const MAIN = { x: 14, y: 58, w: 652, h: 286 };
const FOOT = { x: 14, y: 356, w: 652, h: 150 };
const GROUND = { x: MAIN.x + 16, y: MAIN.y + 46, w: 400, h: 200 };
const FIELD = { x: GROUND.x + 8, y: GROUND.y + 46, w: GROUND.w - 16, h: GROUND.h - 56 };
const CARD = { x: MAIN.x + 432, y: MAIN.y + 46, w: 204, h: 240 };

/** The small population the preview runs, and the light pressure on it. */
const NPOP = 24;
const EAT = 1;
const SEED = 4242;

export class PredatorScenePreviewLamarck extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if about a rule, not a fact. Twenty-four beetles stand on dark bark and, as they live, each body ' +
    'darkens a quarter of the way towards the bark. With Kabir\'s rule off, which is what really happens, a beetle is born the colour its ' +
    'parent was born, so the babies come back pale and the chart of inherited colour wanders instead of settling. With the rule on, ' +
    'each baby is born the colour its parent died, so the whole population is brown by the fourth generation and the ' +
    'chart slides to the dark end and stops. The bench keeps the real world running beside it, so the two can be ' +
    'compared. The honest part is the same in both: what a body does to itself is not passed on, and the history ' +
    'replay of that argument gets a lesson of its own.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's rule: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rule: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'hunt', label: `Hunt ${L_RUN} generations` },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._pop = this._make(false);
    this._real = this._make(false);
    this._dialled = false;
    this._ran = false;
    this._verdictAge = -1;
  }

  _make(lamarck) {
    return new Pop({ n: NPOP, cols: 6, bg: 'bark', mut: 0.35, eatN: EAT, seed: SEED, lamarck, wears: true });
  }

  // -- Beats ---------------------------------------------------------------------------------

  enter(stage) {
    this._dialled = false;
    this._ran = false;
    this._verdictAge = -1;
    this._pop = this._make(this.mode === 'on');
    this._real = this._make(false);
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled() { return this._pop.running; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._pop = this._make(id === 'on');
      this._real = this._make(false);
      this._ran = false;
      this._verdictAge = -1;
    } else if (id === 'hunt') {
      this._pop.run(L_RUN);
      this._real.run(L_RUN);
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------------------

  update(d) {
    const a = this._pop.step(d);
    const b = this._real.step(d);
    if (a === 'run-done' || b === 'run-done') {
      this._ran = true;
      this._verdictAge = 0;
    }
    if (this._verdictAge >= 0) this._verdictAge = Math.min(9, this._verdictAge + d);
  }

  busy() { return this._pop.running || this._real.running || this._pop.puffs.length > 0; }

  // -- Draw ----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const beat = ['Kabir\'s rule', 'the rule, turned', 'the honest answer'][this.stage] ?? 'Kabir\'s rule';
    pill(ctx, c, beat, 16, 30, { bg: this.stage === S_NAILS ? c.s5 : c.s4, size: 14, align: 'left' });
    drawCard(ctx, c, MAIN.x, MAIN.y, MAIN.w, MAIN.h);
    drawCard(ctx, c, FOOT.x, FOOT.y, FOOT.w, FOOT.h);
    drawGround(ctx, c, GROUND, 'bark', t);
    if (!this._pop.running) {
      drawTwig(ctx, c, GROUND.x + 292, GROUND.y - 8, GROUND.x + 392, GROUND.y - 12);
      drawBird(ctx, c, GROUND.x + 360, GROUND.y - 22, 0.58, t, { dir: -1, flap: 0.05 });
    }
    this._pop.draw(ctx, c, FIELD, t, { scale: 0.82 });
    this._drawGroundChips(ctx, c);
    this._drawCard(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  /** Born colour and worn colour, side by side: the whole argument in two chips. */
  _drawGroundChips(ctx, c) {
    const born = Math.round(this._pop.stats().mean * 100);
    const worn = Math.round(this._wornMean() * 100);
    let x = GROUND.x + 14;
    const y = GROUND.y + 20;
    x += pill(ctx, c, `born ${born}% dark`, x, y, { bg: c.s1, size: 14, align: 'left' }).w + 8;
    pill(ctx, c, `wearing ${worn}% dark`, x, y, { bg: c.s4, size: 14, align: 'left' });
  }

  _wornMean() {
    let sum = 0;
    for (const b of this._pop.b) sum += this._pop.worn(b);
    return sum / this._pop.b.length;
  }

  _drawCard(ctx, c, t) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    const on = this.mode === 'on';
    const setup = this.stage === S_SETUP;
    pill(ctx, c, setup ? "Kabir's rule" : (on ? "Kabir's rule: ON" : "Kabir's rule: OFF"),
      CARD.x + 14, CARD.y + 2, { bg: setup ? c.s4 : (on ? c.s4 : c.labelMuted), size: 14, align: 'left' });
    const rows = setup
      ? [['learn to be brown', c.s4], ['while they are alive', c.s4], ['and pass it on', c.s4],
        ['to every baby', c.s4]]
      : [['born: what a baby is', c.s1], ['wearing: what it dies as', c.s4],
        [on ? 'a baby starts dark' : 'a baby starts pale', c.s1]];
    rows.forEach((r, i) => pill(ctx, c, r[0], CARD.x + CARD.w / 2, CARD.y + 56 + i * 44, {
      bg: r[1], size: 14, ...(setup ? (popAt(this.age, 0.3 + i * 0.4) || { scale: 0.7 }) : {}),
    }));
    if (this.stage === S_NAILS) {
      // a pointer, not a count: the replay is one lesson on (L08-05-05), and a
      // number here could not be kept true as the module grew.
      pill(ctx, c, 'the real test of the rule: a whole lesson on', MAIN.x + 20, MAIN.y + 272, {
        bg: c.s5, size: 15, align: 'left', ...(popAt(this.age, 0.4) || {}),
      });
    }
    if (!setup) {
      const q = this._verdictAge >= 0 ? popAt(this._verdictAge, 0.1) : null;
      const live = this._pop.running;
      // The verdict is the rule's, not a threshold on a number. Measuring
      // |born - worn| cannot tell the two worlds apart: hunting on dark bark
      // pulls the real world's born colour dark too, so both read "it sticks"
      // and the card contradicted the bench chip directly beneath it. The dial
      // is what decides the world, so the card reads the dial, as the bench
      // verdict and the card's own "a baby starts dark / pale" rows already do.
      pill(ctx, c, live ? `generation ${this._pop.gens} of ${L_RUN}`
        : this._ran ? (on ? 'born dark: it sticks' : 'born pale: it stops') : 'not hunted yet',
      CARD.x + CARD.w / 2, CARD.y + 212, {
        bg: live ? c.accent : this._ran ? (on ? c.warning : c.good) : c.labelMuted, size: 15, ...(q || {}),
      });
    }
  }

  _drawFoot(ctx, c, t) {
    const tag = ['the prediction', 'the two worlds', 'what this nails'][this.stage] ?? 'the two worlds';
    pill(ctx, c, tag, FOOT.x + 16, FOOT.y + 2, { bg: c.s5, size: 14, align: 'left' });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'beetles that learn to be brown', FOOT.x + 300, FOOT.y + 40, {
        bg: c.s4, size: 16, align: 'left', ...(popAt(this.age, 0.4) || {}),
      });
      pill(ctx, c, 'Ajji: a Frenchman proposed it', FOOT.x + 300, FOOT.y + 70, {
        bg: c.labelMuted, size: 15, align: 'left', ...(popAt(this.age, 0.9) || {}),
      });
      pill(ctx, c, 'and the mice paid for it', FOOT.x + 300, FOOT.y + 100, {
        bg: c.s6, size: 15, align: 'left', ...(popAt(this.age, 1.4) || {}),
      });
      const q = popAt(this.age, 1.9);
      pill(ctx, c, 'predict: does it work, and could you tell?', FOOT.x + 326, FOOT.y + 132, {
        bg: c.warning, size: 15, ...(q || { scale: 0.8 }),
      });
      drawKabir(ctx, c, FOOT.x + 88, FOOT.y + 148, 0.72, 'think', t);
      return;
    }
    // the two worlds, side by side, always
    this._worldChart(ctx, c, 380, "Kabir's world", this._pop, c.s4);
    this._worldChart(ctx, c, 570, 'what really happened', this._real, c.s1);
    if (this._verdictAge >= 0) {
      const on = this.mode === 'on';
      const q = popAt(this._verdictAge, 0.1);
      pill(ctx, c, on ? 'the darkening is inherited' : 'the darkening is not inherited',
        FOOT.x + 330, FOOT.y + 132, { bg: on ? c.bad : c.good, size: 15, ...q });
    } else if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then hunt', FOOT.x + 330, FOOT.y + 132, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    } else {
      pill(ctx, c, 'now hunt the generations', FOOT.x + 330, FOOT.y + 132, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
    if (this.stage === S_NAILS) {
      drawKabir(ctx, c, FOOT.x + 88, FOOT.y + 148, 0.72, 'oops', t);
    } else {
      drawKabir(ctx, c, FOOT.x + 88, FOOT.y + 148, 0.72, 'proud', t);
    }
  }

  /** One world: its name, its chart of inherited colour, and its mean. */
  _worldChart(ctx, c, cx, tag, pop, col) {
    pill(ctx, c, tag, cx, FOOT.y + 30, { bg: col, size: 14 });
    const s = pop.stats();
    drawStrip(ctx, c, cx - 90, FOOT.y + 44, 180, 34, s.bins, s.mean, 'bark');
    const born = Math.round(s.mean * 100);
    const worn = Math.round((pop.b.reduce((a, b) => a + pop.worn(b), 0) / pop.b.length) * 100);
    pill(ctx, c, pop.running ? `generation ${pop.gens}` : `born ${born}% ${DOT} worn ${worn}%`,
      cx, FOOT.y + 100, { bg: pop.running ? c.accent : c.s5, size: 14 });
  }
}
