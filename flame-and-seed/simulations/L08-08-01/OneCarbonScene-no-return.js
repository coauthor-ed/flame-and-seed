/**
 * OneCarbonScene-no-return - blk-l08-08-01-s05 (what-if). Kabir shuts the
 * return valve - the volcanoes - and the sim's air runs down over a hundred
 * million years. The learner predicts first, then turns the dial and runs it,
 * and watches the air fall, the leaves make less sugar, the planet cool and
 * life thin out.
 *
 * Beats (the slide's three STEPs, splitSteps counts 3):
 *   0 setup - the world with the valve open. The question, as a chip. Every
 *             control is hidden until the learner has committed.
 *   1 run   - the "Return valve" dial and the run. The air bar falls, the
 *             leaves grey, the thermometer drops, the run clock counts to a
 *             hundred million years.
 *   2 nails - the result stays. Two short takeaways: one-way drain, and
 *             volcanoes are the return valve. The dial stays live.
 *
 * Canvas: the run playing out over the map, the water and the leaves changing:
 * all continuous. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, leader } from '../shared/StoryKit.js';
import {
  PLACES, Drain, DRAIN, drawWorld, drawMolIcon,
} from './OneCarbonKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const READINGS = { x: 16, y: 16, w: 236, h: 126 };

export class OneCarbonSceneNoReturn extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A what-if: the world with the volcanoes - the return valve - shut. Predict, then turn the dial to close the ' +
    'valve and run a hundred million years. The sim starts from pre-industrial air, 280 parts per million of ' +
    'carbon dioxide, and the drain takes it down to 14: the leaves make a twentieth of the sugar they made ' +
    'before, and the sea surface cools from 15 degrees to 4 as life thins. With the valve open the air holds at ' +
    '280 parts per million for the whole run.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Return valve: CLOSED', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Return valve: OPEN', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run 100 million years' },
  ];

  constructor(container, config) {
    super(container, config);
    this._d = new Drain();
    this.mode = 'on';
    this._dialled = false;
    this._ran = false;
    this._endAt = 0;
    this._ranWith = true;
  }

  enter(stage) {
    if (stage !== S_NAILS) {
      this._d.reset(this.mode === 'on');
      this._ran = false;
      this._endAt = 0;
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'run' ? this._d.busy : false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._d.reset(id === 'on');
      this._ran = false;
      this._endAt = 0;
    } else if (id === 'run') {
      // A finished run leaves the button live, so a second press re-arms first.
      if (this._d.done) { this._d.reset(this._d.valve); this._ran = false; this._endAt = 0; }
      this._d.run();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._d.step(d) === 'end') {
      this._ran = true;
      this._ranWith = this._d.valve;
      this._endAt = this.clock;
      const v = PLACES.volcano;
      this.celebrate(v.x, v.y - 30, this._d.valve ? 14 : 30);
    }
  }

  busy() { return this._d.busy; }

  draw(ctx, c, t) {
    const open = this._d.valve;
    const life = this._d.life;
    drawWorld(ctx, c, { t, life, valve: open, coal: life, focus: 'volcano', co2: this._d.shown.ppm / DRAIN.PPM0, sugar: this._d.sugar });

    // The carbon dioxide the air is made of, at the sky's heart.
    if (open) drawMolIcon(ctx, c, 'co2', PLACES.air.x, PLACES.air.y, 0.9, { mark: true });

    if (this.stage === S_SETUP) {
      pill(ctx, c, 'the volcano is the return valve', 668, 196, { bg: open ? c.good : c.bad, size: 15, align: 'right' });
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'predict: the air in 100 million years?', 400, 500, { bg: c.warning, size: 15, ...p });
      return;
    }

    // The three readings: the air, the leaves, the sea surface.
    this._d.drawReadings(ctx, c, { ...READINGS, fresh: this._ran });

    // The run clock, as a history-replay timeline chip.
    const years = this._d.shown.year;
    pill(ctx, c, years >= 1e6 ? `${(years / 1e6).toFixed(0)} million years` : `${years} years`,
      400, 500, { bg: c.s1, size: 15 });

    // The valve itself, named at the volcano.
    pill(ctx, c, open ? 'valve: OPEN' : 'valve: CLOSED', 668, 196, { bg: open ? c.good : c.bad, size: 15, align: 'right' });
    leader(ctx, 520, 196, PLACES.volcano.x + 30, PLACES.volcano.y + 6, alpha(c.label, 0.4));

    // The results, chained so they never collide.
    if (this._ran) {
      const out = this._ranWith
        ? [['280 ppm: pre-industrial air', c.good]]
        : [['one-way drain', c.bad], ['life thins', c.warning]];
      const since = this.clock - (this._endAt ?? this.clock);
      let x = 240;
      out.forEach(([text, col], i) => {
        const p = popAt(since, 0.2 + i * 0.3);
        if (p) x += pill(ctx, c, text, x, 468, { bg: col, size: 15, align: 'left', ...p }).w + 10;
      });
    }
    if (this.stage === S_NAILS) {
      const p = popAt(this.age, 0.7);
      if (p) pill(ctx, c, 'volcanoes are the return valve', 400, 436, { bg: c.accent, size: 15, ...p });
      if (open) {
        const q = popAt(this.age, 1.0);
        if (q) pill(ctx, c, 'without them it starves', 400, 404, { bg: c.bad, size: 15, ...q });
      }
    } else if (this.stage === S_RUN && !this._dialled && !this._d.busy) {
      pill(ctx, c, 'turn the dial, then run', 400, 468, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }

  }
}
