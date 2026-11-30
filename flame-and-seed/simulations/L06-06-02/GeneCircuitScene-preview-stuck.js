/**
 * GeneCircuitScene-preview-stuck - blk-l06-06-02-s05 (what-if). Kabir's
 * sabotage, previewed: the second pocket of the repressor plated over, so
 * nothing can ever fit it. The bath runs with lactose in it either way, and the
 * dial is the only difference - which is the whole point, because the two
 * results do not agree.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the repressor on the site with its second pocket plated, lactose
 *             in the bath, and two cards to commit to before the dial appears.
 *             The cards ask about the plated pocket, which is the state drawn
 *             here, so the dial is forced to the broken side for this beat only.
 *             All controls are hidden on this beat.
 *   1 run   - the dial. Second pocket intact: allolactose fits, the fold bends,
 *             the gene switches on, six cutters and six coins. Second pocket
 *             broken: allolactose bumps the plate and bounces off, the repressor
 *             never lets go, the gene stays off and nothing is made.
 *   2 nails - the result stays up, a takeaway chip pops, the learner's own
 *             prediction is marked against what the plated pocket does, and the
 *             dial stays live so either world can be run again.
 *
 * Canvas: the inducer bumps and rebounds off the plated pocket, and the copyist
 * either moves or does not; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill } from '../shared/StoryKit.js';
import {
  LAY, MESSAGE, REP, SITE_X, colX,
  drawBath, drawTape, drawMessage, drawWriteLink, drawRepressor, drawMotes, mark,
  drawNumbers, drawPockets, drawCopyist, drawRoadblock, drawPredictCard, driftDots, LacRun,
} from './LacKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** The two answers the learner commits to on the setup beat. */
const CARDS = [
  { x: 16, y: LAY.cardA.y, w: 320, h: LAY.cardA.h, text: 'the gene switches on' },
  { x: 352, y: LAY.cardA.y, w: 312, h: LAY.cardA.h, text: 'the gene stays off' },
];
/**
 * What the plated pocket does, which is the state the setup beat draws and the
 * only question the cards ask: this is the truth the pick is marked against.
 * Kabir's sabotage is the given, so the honest pick is that nothing happens.
 */
const REAL_ANSWER = 1;
const RUN_S = 6.2;

export class GeneCircuitScenePreviewStuck extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s sabotage, previewed. A repressor is clamped on the short site just past the promoter and the bath is ' +
    'full of lactose, but its second pocket is plated over, so allolactose bumps into the plate and bounces off. The ' +
    'repressor never lets go, the copyist cannot move, no cutters are made and no coins are spent: in a bath full ' +
    'of milk sugar the gene stays off. With the second pocket intact, allolactose fits, the fold bends, the repressor ' +
    'lets go of the DNA, the copyist moves and the gene switches on, making six cutters at six coins. The real ' +
    'repressor has a pocket that fits.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Second pocket: intact', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Second pocket: broken', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new LacRun();
    this._hold = {};
    this._pick = -1;        // -1 none, 0 the gene switches on, 1 the gene stays off
    this._dialled = false;
    this._cheered = false;
    this.mode = 'on';       // the host lights the button whose id matches
  }

  get _broken() { return this.mode === 'on'; }

  // -- the stage the slide is on -------------------------------------------------

  enter(stage) {
    this._hold = {};
    this._cheered = false;
    if (stage === S_SETUP) {
      // the cards ask about the plated pocket, so the setup beat always shows it,
      // whatever side the dial was left on. Scoped to this beat: the run and
      // nails beats keep the side the learner chose.
      this.mode = 'on';
      this._dialled = false;
      this._run.reset({ placed: true, lactose: true, broken: true, span: RUN_S });
      return;
    }
    this._run.reset({ placed: true, lactose: true, broken: this._broken, span: RUN_S });
    // the run beat waits for the dial; the nails beat shows its result already
    if (stage === S_NAILS) { this._dialled = true; this._run.run(); }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._run.running; }   // the dial is free except mid-run

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._cheered = false;
      this._run.reset({ placed: true, lactose: true, broken: this._broken, span: RUN_S });
      this._run.run();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._pick >= 0) return;
    for (let i = 0; i < CARDS.length; i++) {
      const b = CARDS[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        this._pick = i;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- the model ------------------------------------------------------------------

  update(d) {
    const ev = this._run.step(d);
    driftDots(this._run, d, this.clock);
    if ((ev === 'done' || ev === 'msg') && !this._cheered && this.stage !== S_SETUP) {
      this._cheered = true;
      this.celebrate(SITE_X, REP.y - 20, 28);
    }
  }

  busy() { return this._run.busy; }

  _chip(key, want) {
    const w = typeof want === 'string' ? { text: want } : want;
    const prev = this._hold[key];
    if (prev && prev.text === w.text) return prev;
    if (prev && this.clock - prev.at < 0.7) return prev;
    const next = { text: w.text, col: w.col, at: this.clock };
    this._hold[key] = next;
    return next;
  }

  // -- the picture ------------------------------------------------------------------

  draw(ctx, c, t) {
    const r = this._run;
    const broken = this._broken;
    drawBath(ctx, c);
    drawTape(ctx, c, { tags: this.stage !== S_SETUP, marked: true });
    drawMotes(ctx, c, r);
    if (r.t > 0 || r.cutters > 0) drawMessage(ctx, c, r.n);
    else pill(ctx, c, 'one message', (colX(8) + colX(19)) / 2, LAY.msgY, {
      bg: c.bgSurface, ink: c.labelMuted, size: 15,
    });

    this._repressor(ctx, c, t);
    this._copyist(ctx, c, t);
    if (!broken && r.placed && !r.open) drawRoadblock(ctx, c);

    if (this.stage === S_SETUP) {
      CARDS.forEach((b, i) => drawPredictCard(ctx, c, b, b.text, this._pick === i ? 'picked' : 'idle'));
    } else {
      drawNumbers(ctx, c, { coins: r.coins, cutters: r.cutters });
      drawPockets(ctx, c, {
        gripOn: r.grip > 0.5,
        lacOn: r.fill > 0.5,
        broken,
        status: broken ? 'the pocket is plated over' : r.grip > 0.5 ? 'gripping the site' : 'bent off the site',
        statusCol: broken ? c.bad : r.grip > 0.5 ? c.s4 : c.good,
      });
    }
    this._chipRow(ctx, c, t);
  }

  _repressor(ctx, c, t) {
    const r = this._run;
    const broken = this._broken;
    // the inducer bouncing off a plated pocket is drawn off the scene clock, so
    // it is decoration: it freezes with everything else when the bath rests
    const hit = broken && r.lactose ? 0.5 + 0.5 * Math.sin(t * 2.4) : 0;
    drawRepressor(ctx, c, SITE_X, REP.y, REP.r, t, {
      grip: r.grip,
      bend: r.fill,
      docked: r.docked,
      broken,
      hit,
      mood: broken ? 'x' : r.grip > 0.5 ? (r.running && r.phase === 'blocked' ? 'strain' : 'hold') : 'happy',
    });
    if (broken && r.lactose) {
      // a cross on the inducer that will not fit, right where it bounces off
      mark(ctx, c, SITE_X - REP.r * 0.6 - 34 * hit, REP.y - REP.r * 0.64 - 26 * hit, false, 9);
    }
  }

  _copyist(ctx, c, t) {
    const r = this._run;
    drawCopyist(ctx, c, r.cx, LAY.copyY, LAY.copyR, t, {
      working: r.phase === 'write' ? 1 : 0,
      grip: r.open ? 0.15 : 1,
      mood: !r.open && r.running ? 'sad' : null,
    });
    if (r.phase === 'write') drawWriteLink(ctx, c, r.cx, Math.min(MESSAGE.length - 1, Math.floor(r.n)));
  }

  _chipRow(ctx, c, t) {
    const r = this._run;
    const s = this.stage;
    const left = s === S_NAILS
      ? (this._pick < 0 ? { text: 'no prediction', col: c.bgSurface }
        : this._pick === REAL_ANSWER ? { text: 'your pick: right', col: c.good } : { text: 'your pick: wrong', col: c.bad })
      : { text: 'lactose: in the bath', col: c.s6 };
    const l = this._chip('left', left);
    pill(ctx, c, l.text, 16, LAY.chipY, {
      bg: l.col, ink: l.col === c.bgSurface ? c.label : c.bgDeep, size: 15, align: 'left',
    });

    const call = this._chip('call', this._callout(c));
    pill(ctx, c, call.text, 340, LAY.chipY, {
      bg: call.col, size: 15, scale: call.pulse ? 1 + 0.05 * Math.sin(t * 5) : 1,
    });

    pill(ctx, c, r.geneState, 664, LAY.chipY, {
      bg: !r.placed ? c.warning : r.open ? c.good : c.bad, size: 15, align: 'right',
    });
  }

  /** The one line that says what is happening, per beat. */
  _callout(c) {
    const r = this._run;
    if (this.stage === S_SETUP) {
      // Short: the left chip already names the bath, and the centre chip is
      // drawn over it when this runs long ("lactose: in the bath" ends at ~197).
      return { text: this._pick < 0 ? 'predict: pocket broken?' : 'locked in: turn the dial', col: this._pick < 0 ? c.warning : c.accent, pulse: this._pick < 0 };
    }
    if (!this._dialled) return { text: 'turn the dial', col: c.accent, pulse: true };
    if (r.running) {
      if (this._broken) return { text: 'allolactose bumps the plate', col: c.s6 };
      if (r.open) return { text: 'allolactose fits the pocket', col: c.s6 };
      return { text: 'allolactose finds the pocket', col: c.s6 };
    }
    if (this.stage === S_NAILS) {
      return this._broken
        ? { text: 'no pocket, no switch', col: c.bad }
        : { text: 'the real pocket fits', col: c.good };
    }
    return this._broken
      ? { text: 'the gene stays off', col: c.bad }
      : { text: 'the gene switches on', col: c.good };
  }
}
