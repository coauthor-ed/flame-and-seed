/**
 * CuttingScene-one-clone-field - blk-l08-01-04-s06 (what-if). Kabir's field,
 * planted from cuttings of one plant, dies in a season to one disease. The
 * seed field beside it survives, thinned. The dial asks how much the copier's
 * slips save.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - both fields standing, a key in the air, Kabir claiming that
 *             different is safer. Every control is hidden and the prediction
 *             question sits on the canvas, so the learner commits first.
 *   1 run   - the copier dial and Run the season. The disease walks each field
 *             a column at a time, and every plant whose lock it fits goes.
 *   2 nails - the result stays, the dial stays live, and the two real events
 *             the slide names pop in under the counts.
 *
 * Canvas: the blight crossing a field, plants wilting, one key. Chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, darken, alpha } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  SeasonField, FIELD_N, SEASON_WEEKS, SEASON_SECONDS, LOCK_TINT,
  drawFungus, drawWeekBar, drawLock, drawSmallPlant, drawBenchBackdrop,
} from './CuttingKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const BOXES = {
  clone: { x: 40, y: 120, w: 288, h: 216 },
  seed: { x: 352, y: 120, w: 288, h: 216 },
};
const GUESS = { all: 236, most: 452 };

export class CuttingSceneOneCloneField extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two fields side by side and one disease walking across them. The left field was planted from cuttings of a ' +
    'single plant, so nearly every plant wears the same lock; the right field was grown from seed, so each plant ' +
    'differs. Predict first, then turn the copier dial and run the season. A copier that never slips leaves the ' +
    'clone field with no survivors at all. A copier that slips a little leaves three standing, which are the three ' +
    'plants the slips changed. The seed field loses four and keeps twelve either way. The events behind it are the ' +
    'potato famine of 1845 to 1849, and the banana disease now moving through the world\'s cutting-grown bananas.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'A copier that never slips: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'A copier that slips a little: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the season' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';                 // the host lights the dial button whose id matches
    this._dialled = false;
    this._pred = null;
    // A plant cut from one plant carries one plant's lock. The three plants the
    // copier's slips changed are the dial's contribution, not the field's, so
    // the field they are counted in starts with one lock across all sixteen.
    this._clone = new SeasonField({ clone: true, copierErrs: false });
    this._seed = new SeasonField({ clone: false });
    this._doneAge = -1;
    this._log = [];
    this._celebrated = false;
    this._ranOnce = false;
  }

  /**
   * setup and run both start from a standing field; nails does NOT reset a
   * season the learner has already run, so it is still on screen with its
   * counts when the takeaway chips come in. A resume that lands straight on
   * nails with no season behind it stands both fields up the way the run beat
   * would have left them: the dial is live, and running it fills them.
   */
  enter(stage) {
    if (stage === S_NAILS) {
      if (!this._ranOnce) {
        this._clone.reset();
        this._seed.reset();
        this._clone.setCopier(this.mode === 'on');
        this._doneAge = -1;
        this._celebrated = false;
        this._log = [];
      }
      this.requestUiUpdate?.();
      return;
    }
    // setup is the field as Kabir planted it, one plant cut up, so it stands
    // with one lock across all sixteen: that is the picture the prediction is
    // asked against. The dial decides how much the copier slips, and the dial
    // belongs to the run beat.
    this._clone.setCopier(stage !== S_SETUP && this.mode === 'on');
    this._seed.reset();
    this._doneAge = -1;
    this._celebrated = false;
    this._ranOnce = false;
    if (stage === S_SETUP) { this._pred = null; this._dialled = false; this._log = []; }
    this.requestUiUpdate?.();
  }

  // -- Controls -----------------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }

  isControlDisabled(id) { return id === 'run' ? (this._clone.running || this._seed.running) : false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._clone.setCopier(id === 'on');
      this._doneAge = -1;
      this._log = [];
    } else if (id === 'run') {
      this._clone.reset();
      this._seed.reset();
      this._clone.run();
      this._seed.run();
      this._ranOnce = true;
      this._doneAge = -1;
      this._log = [];
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: the prediction, on the setup beat ---------------------------------------

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pred) return;
    if (Math.abs(p.y - 468) > 24) return;
    if (Math.abs(p.x - GUESS.all) < 96) this._pred = 'all';
    else if (Math.abs(p.x - GUESS.most) < 96) this._pred = 'most';
    else return;
    this.requestUiUpdate?.();
  }

  // -- Model ------------------------------------------------------------------------------

  busy() { return this._clone.running || this._seed.running; }

  update(d) {
    if (this._clone.running) {
      const a = this._clone.step(d);
      this._seed.step(d);
      if (a === 'season') this._land();
    }
    if (this._doneAge >= 0) this._doneAge += d;
  }

  _land() {
    this._log = [
      { text: 'clone field', left: this._clone.left, key: this._clone.left === 0 ? 'bad' : 'warning' },
      { text: 'seed field', left: this._seed.left, key: 'good' },
    ];
    this._doneAge = 0;
    if (!this._celebrated) {
      this._celebrated = true;
      this.celebrate(BOXES.clone.x + BOXES.clone.w / 2, 150, 26);
    }
    this.requestUiUpdate?.();
  }

  // -- Draw --------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBenchBackdrop(ctx, c, t);
    const titles = {
      [S_SETUP]: 'one field of cuttings, one field of seed',
      [S_RUN]: 'one season, one disease',
      [S_NAILS]: 'one season, one disease',
    };
    pill(ctx, c, titles[this.stage] ?? 'the two fields', 340, 30, { bg: c.s5, size: 15 });
    this._drawField(ctx, c, BOXES.clone, this._clone, 'the clone field', 'cut from one plant, again and again', t);
    this._drawField(ctx, c, BOXES.seed, this._seed, 'the seed field', 'every plant a little different', t);
    this._drawWeek(ctx, c, t);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else this._drawRun(ctx, c, t);
  }

  _drawField(ctx, c, box, field, title, sub, t) {
    rr(ctx, box.x, box.y + 4, box.w, box.h, 11);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, box.x, box.y, box.w, box.h, 11);
    ctx.fillStyle = mix(c.bgSurface, c.s3, 0.2);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, title, box.x + box.w / 2, box.y - 20, { bg: c.s3, size: 15 });
    for (let i = 0; i < FIELD_N; i++) {
      const s = field.slot(box, i);
      drawSmallPlant(ctx, c, s.x, s.y, s.s, { t, dead: field.dead[i], face: true });
      drawLock(ctx, c, s.x + 17, s.y - 21, 7.5, field.locks[i], { col: c[LOCK_TINT[field.locks[i]]] });
    }
    if (field.running || field.seasonDone) {
      const u = field.frontU;
      drawFungus(ctx, c, box.x - 12 + u * (box.w - 6), box.y + box.h * 0.52, 19, t);
    }
    pill(ctx, c, sub, box.x + box.w / 2, box.y + box.h + 24, { bg: c.labelMuted, size: 14, ...(popAt(this.age, 0.4) || {}) });
  }

  _drawWeek(ctx, c, t) {
    const week = (this._clone.t / SEASON_SECONDS) * SEASON_WEEKS;
    pill(ctx, c, 'the season', 24, 396, { bg: c.s5, size: 14, align: 'left' });
    drawWeekBar(ctx, c, 130, 396, 290, week, { col: c.warning });
    pill(ctx, c, `week ${Math.min(SEASON_WEEKS, Math.floor(week) + 1)} of ${SEASON_WEEKS}`, 656, 396,
      { bg: this._clone.running ? c.accent : c.labelMuted, size: 14, align: 'right' });
  }

  _drawSetup(ctx, c, t) {
    drawKabir(ctx, c, 74, 108, 0.5, 'proud', t);
    pill(ctx, c, 'different is safer', 168, 70, { bg: c.warning, size: 15, align: 'left' });
    const a = popAt(this.age, 0.4);
    pill(ctx, c, 'what happens to the field?', 340, 424, { bg: c.warning, size: 16, scale: 1 + 0.05 * Math.sin(t * 5), ...(a || {}) });
    pill(ctx, c, 'the clone field dies', GUESS.all, 468, { bg: this._pred === 'all' ? c.good : c.accent, size: 15 });
    pill(ctx, c, 'the seed field dies', GUESS.most, 468, { bg: this._pred === 'most' ? c.good : c.accent, size: 15 });
    if (this._pred) pill(ctx, c, 'prediction locked', 340, 502, { bg: c.good, size: 14 });
  }

  _drawRun(ctx, c, t) {
    const k = this._clone;
    const nails = this.stage === S_NAILS;
    if (!this._dialled && !k.running && k.t === 0) {
      pill(ctx, c, 'turn the dial, then run the season', 340, 424, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (k.running) {
      pill(ctx, c, 'one disease, walking...', 340, 424, { bg: c.mold, size: 16 });
    }
    if (this._doneAge >= 0) {
      const p = popAt(this._doneAge, 0.1);
      const cloneLeft = this._log[0].left;
      const seedLeft = this._log[1].left;
      pill(ctx, c, `clone field: ${cloneLeft} of ${FIELD_N} left`, 236, 424,
        { bg: cloneLeft === 0 ? c.bad : c.warning, size: 15, ...(p || {}) });
      pill(ctx, c, `seed field: ${seedLeft} of ${FIELD_N} left`, 496, 424,
        { bg: c.good, size: 15, ...(p || {}) });
      const on = this.mode === 'on';
      const q = popAt(this._doneAge, 0.5);
      pill(ctx, c, on ? `a few slips: ${cloneLeft} left` : 'a copier that never errs', 340, 464,
        { bg: on ? c.s2 : c.bad, size: 14, ...(q || {}) });
      if (nails) {
        const a = popAt(this.age, 0.3);
        pill(ctx, c, '1845: the potato famine', 236, 502, { bg: c.s6, size: 15, ...(a || {}) });
        const b = popAt(this.age, 0.9);
        pill(ctx, c, 'today: the banana disease', 496, 502, { bg: c.s6, size: 15, ...(b || {}) });
      } else if (this._pred) {
        pill(ctx, c, this._pred === 'all' ? 'your prediction held' : 'the seed field kept most', 340, 502,
          { bg: this._pred === 'all' ? c.good : c.warning, size: 14 });
      }
    }
  }
}
