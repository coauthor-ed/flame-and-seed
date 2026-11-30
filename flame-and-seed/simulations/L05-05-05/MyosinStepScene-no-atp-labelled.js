/**
 * MyosinStepScene-no-atp-labelled - blk-l05-05-05-s04 (explain). Replays the two
 * sabotages the observe slide ran, one paragraph at a time: first the bank, with the
 * same 60 beads branched and unbranched running the same sprint side by side; then
 * the muscle, with the two jobs an ATP coin does, and what happens when the supply
 * stops; then the two marks the lesson leaves.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Title  - both panels waiting: the bank and the muscle.
 *   1 Bank   - 1 free end against 200, same 60 beads, same sprint: 0.5 glucose/s and
 *              1.9 s against 100/s and 5.0 s. Both run at once; the flat runner
 *              stops four strides in and the branched one finishes.
 *   2 Muscle - a coin buys the pull, and a coin buys letting go. Cut the supply and
 *              the pull stops and the letting go stops with it: every head stays
 *              bound, and a hand cannot move the fibre.
 *   3 Nails  - few ends pays out slowly; no coins locks. Both panels, both marks.
 *
 * Canvas: the two sprints play out and the heads walk their tracks, so the replay
 * is live rather than a slideshow; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, font, mix, darken, drawWall, drawCard,
} from '../shared/StoryKit.js';
import {
  SPRINT, PAYS_MORE, Sprint, Fibre, endsLabel, drawBank, drawFly, drawRateBars,
  drawFibreField, drawForceCard, drawRunner,
} from './RigorKit.js';

const S_TITLE = 0, S_BANK = 1, S_MUSCLE = 2, S_NAILS = 3;

/** The centre of the canvas, used by the two top-strip chips. */
const W_MID = 340;

/** Leg swing: only while the runner is actually moving. */
function s0(clock, sprint) {
  return sprint.speed > 0.02 ? clock * 9 * Math.max(0.15, sprint.speed) : 0;
}

const BEAT_STEP_MAP = [
  [{ idx: S_TITLE, dwellMs: null }],
  [{ idx: S_BANK, dwellMs: null }],
  [{ idx: S_MUSCLE, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The two-up the title and the nails beats use, and the two banks the bank beat uses. */
const LEFT = { x: 16, y: 78, w: 316, h: 424 };
const RIGHT = { x: 348, y: 78, w: 316, h: 424 };
const FULL = { x: 16, y: 44, w: 648, h: 462 };
const HALF_L = { x: 16, y: 60, w: 316, h: 400 };
const HALF_R = { x: 348, y: 60, w: 316, h: 400 };

export class MyosinStepSceneNoAtpLabelled extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The bank and the muscle, side by side. Two banks of the same 60 glucose beads run the same sprint: the one with ' +
    'a single free end pays half a glucose a second and the sprint is over in under two seconds, four strides; the ' +
    'branched one, with 200 free ends, pays 100 a second and finishes the 5 second sprint just as it empties. Two ' +
    'hundred times the payout. Then a muscle: an ATP coin buys two things, the pull and letting go. Cut the supply ' +
    'and the force falls to nothing, but every head stays bound to the track, so the muscle locks instead of going ' +
    'limp. A store with few ends pays out slowly. A muscle with no coins locks.';

  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run it again' },
    { type: 'button', id: 'cut', label: 'Cut the ATP' },
    { type: 'button', id: 'relax', label: 'Try to relax' },
  ];

  constructor(container, config) {
    super(container, config);
    this._flat = new Sprint(SPRINT.ENDS_FLAT);
    this._tree = new Sprint(SPRINT.ENDS_BRANCHED);
    this._fib = new Fibre(5, 24);
    this._shown = '';
    this._locked = false;
    this._done = false;
  }

  // -- Beats ---------------------------------------------------------------------------------

  enter(stage) {
    // Every beat opens on the same two banks and the same field, rebuilt from
    // the stage being entered. The muscle beat does not draw the banks and the
    // nails beat does not step them, so without this a sprint started on an
    // earlier beat is still sitting there - mid-stride or finished - waiting for
    // whoever steps back to the bank.
    this._flat = new Sprint(SPRINT.ENDS_FLAT);
    this._tree = new Sprint(SPRINT.ENDS_BRANCHED);
    this._fib = new Fibre(5, 24);
    this._done = false;
    this._locked = false;
    this._shown = '';
    if (stage === S_TITLE || stage === S_BANK) {
      this._runBoth();
    } else if (stage === S_NAILS) {
      this._fib.cutSupply();
    }
  }

  _runBoth() {
    this._flat.run();
    this._tree.run();
    this._done = false;
  }

  // -- Controls ------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_MUSCLE) return false;
    // The nails beat draws the two marks, not a replay: the sprints are set up but
    // never stepped there, so a `run` button would only switch itself off.
    if (this.stage === S_NAILS) return true;
    return id !== 'run';
  }

  isControlDisabled(id) {
    if (id === 'run') return this.stage === S_MUSCLE ? this._fib.busy : this._flat.busy || this._tree.busy;
    // The till empties by itself after a contraction; that is not the cut the slide
    // asked for, so the button stays live until the learner has actually used it.
    if (id === 'cut') return this._fib.cut;
    if (id === 'relax') return this._fib.push > 0.05;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') {
      if (this.stage === S_MUSCLE) this._fib = new Fibre(5, 24);
      else this._runBoth();
      this._done = false;
      this._locked = false;
    } else if (id === 'cut') {
      this._fib.cutSupply();
    } else if (id === 'relax') {
      this._fib.relax();
      if (this._fib.pushKind === 'locked' && !this._locked) {
        this._locked = true;
        this.celebrate(FULL.x + 324, 300, 30);
      }
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ---------------------------------------------------------------------------------

  _liveBank() { return this.stage === S_BANK || this.stage === S_TITLE; }
  _liveFibre() { return this.stage === S_MUSCLE; }

  update(d) {
    if (this._liveBank()) {
      // Paid beads fly to the runner on the panel that bank is actually drawn on.
      const l = this.stage === S_TITLE ? LEFT : HALF_L;
      const r = this.stage === S_TITLE ? LEFT : HALF_R;
      this._flat.step(d, this._chest(l, this._flat));
      this._tree.step(d, this._chest(r, this._tree));
      if (this._flat.done && this._tree.done && !this._done) {
        this._done = true;
        this.celebrate(FULL.x + 324, 210, 30);
      }
    }
    if (this._liveFibre()) this._fib.step(d);
    const q = this._fib.force > 0.85 ? 'full' : this._fib.force < 0.06 ? 'none' : 'mid';
    if (q !== this._shown) this._shown = q;
  }

  busy() {
    if (this._liveBank() && (this._flat.busy || this._tree.busy)) return true;
    if (this._liveFibre() && this._fib.busy) return true;
    return false;
  }

  _runner(box, sprint) {
    const trackY = box.y + box.h + 10;
    const x0 = box.x + 40, x1 = box.x + box.w - 30;
    return { x: x0 + sprint.x * (x1 - x0), y: trackY, s: 0.5, trackY, x0, x1 };
  }

  _chest(box, sprint) {
    const p = this._runner(box, sprint);
    return { x: p.x, y: p.y - 34 * p.s };
  }

  // -- Drawing --------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_BANK) { this._drawBankBeat(ctx, c, t); return; }
    if (this.stage === S_MUSCLE) { this._drawMuscleBeat(ctx, c, t); return; }
    if (this.stage === S_TITLE) { this._drawTwoUp(ctx, c, t); this._titleStrip(ctx, c, t); return; }
    this._drawTwoUp(ctx, c, t, this._flat);
    this._nailsStrip(ctx, c);
  }

  _titleStrip(ctx, c, t) {
    pill(ctx, c, 'the bank', LEFT.x + LEFT.w / 2, 68, { bg: c.s4, size: 15 });
    pill(ctx, c, 'the muscle', RIGHT.x + RIGHT.w / 2, 68, { bg: c.s4, size: 15 });
    const p = popAt(this.age, 0.3);
    pill(ctx, c, 'two sabotages', W_MID, 28, { bg: c.s4, size: 15, ...(p ?? {}) });
    pill(ctx, c, 'run it', W_MID, 68, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _nailsStrip(ctx, c) {
    const a = popAt(this.age, 0.2);
    const b = popAt(this.age, 0.5);
    pill(ctx, c, 'few ends: slow payout', LEFT.x + LEFT.w / 2, 28, { bg: c.warning, size: 15, ...(a ?? {}) });
    pill(ctx, c, 'no coins: locked', RIGHT.x + RIGHT.w / 2, 28, { bg: c.accent, size: 15, ...(b ?? {}) });
    pill(ctx, c, 'the bank', LEFT.x + LEFT.w / 2, 68, { bg: c.s4, size: 15 });
    pill(ctx, c, 'the muscle', RIGHT.x + RIGHT.w / 2, 68, { bg: c.s4, size: 15 });
  }

  // -- The two-up (title and nails) ------------------------------------------------------------

  _drawTwoUp(ctx, c, t, sprint) {
    const bank = sprint ?? this._tree;
    pill(ctx, c, endsLabel(bank.ends), LEFT.x + LEFT.w / 2, LEFT.y + 16,
      { bg: bank.branched ? c.s3 : c.s6, size: 15 });
    this._smallBank(ctx, c, t, LEFT, bank);
    this._smallMuscle(ctx, c, t, RIGHT);
  }

  _smallBank(ctx, c, t, box, sprint) {
    const cx = box.x + box.w / 2;
    drawBank(ctx, c, sprint, cx, box.y + 150, 84, t);
    drawFly(ctx, c, sprint, cx, box.y + 150, 84, t);
    const r = this._runner({ ...box, h: box.h - 6 }, sprint);
    ctx.strokeStyle = darken(c.wood, 0.3);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(r.x0, r.trackY + 2);
    ctx.lineTo(r.x1 + 20, r.trackY + 2);
    ctx.stroke();
    drawRunner(ctx, c, r.x, r.y, r.s, s0(this.clock, sprint), 'proud', t);
    drawRateBars(ctx, c, box.x + 8, box.y + 240, box.w - 16, sprint);
  }

  _smallMuscle(ctx, c, t, box) {
    const f = this._fib;
    const live = this._liveFibre();
    drawForceCard(ctx, c, box.x + 8, box.y + 16, box.w - 16, 92, f);
    const word = !f.flowing ? (f.cut ? 'supply cut' : 'coins ran out') : live ? 'coins flowing' : 'at rest';
    pill(ctx, c, word, box.x + box.w / 2, box.y + 130,
      { bg: !f.flowing ? c.bad : live ? c.s3 : c.labelMuted, size: 15 });
    const field = drawFibreField(ctx, c, box, f, { headR: 5.5, hopper: false });
    void field;
    if (f.cut && f.stuck === f.heads.length) {
      pill(ctx, c, 'every head locked', box.x + box.w / 2, box.y + box.h - 8, { bg: c.bad, size: 15 });
    }
  }

  // -- Beat 1: the bank, twice ------------------------------------------------------------------

  _drawBankBeat(ctx, c, t) {
    pill(ctx, c, 'no branches', HALF_L.x + HALF_L.w / 2, 28, { bg: c.s6, size: 15 });
    pill(ctx, c, 'branched', HALF_R.x + HALF_R.w / 2, 28, { bg: c.s3, size: 15 });
    this._bankHalf(ctx, c, t, HALF_L, this._flat);
    this._bankHalf(ctx, c, t, HALF_R, this._tree);
    if (this._flat.done && this._tree.done) {
      const p = popAt(this.age, 0.25);
      pill(ctx, c, `${PAYS_MORE}x the payout`, 340, 28, { bg: c.good, size: 15, ...(p ?? {}) });
    } else {
      pill(ctx, c, 'the same sprint', 340, 28, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
    }
  }

  _bankHalf(ctx, c, t, box, sprint) {
    const cx = box.x + box.w / 2;
    const bankY = box.y + 146;
    drawBank(ctx, c, sprint, cx, bankY, 78, t);
    drawFly(ctx, c, sprint, cx, bankY, 78, t);
    const r = this._runner(box, sprint);
    ctx.strokeStyle = darken(c.wood, 0.3);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(r.x0, r.trackY + 2);
    ctx.lineTo(r.x1 + 20, r.trackY + 2);
    ctx.stroke();
    rr(ctx, r.x1 + 14, r.trackY - 34, 9, 36, 4.5);
    ctx.fillStyle = darken(c.wood, 0.3);
    ctx.fill();
    rr(ctx, r.x1 + 14, r.trackY - 36, 9, 36, 4.5);
    ctx.fillStyle = c.wood;
    ctx.fill();
    const full = sprint.sprintS >= SPRINT.FULL_S - 0.2;
    drawRunner(ctx, c, r.x, r.y, r.s, s0(this.clock, sprint), sprint.done ? (full ? 'proud' : 'oops') : 'proud', t);

    // The ends chip while the run is pending, the two numbers once it lands.
    if (sprint.done) {
      const p = popAt(this.age, 0.2);
      pill(ctx, c, full ? 'sprint: 5.0 s' : `sprint: ${sprint.sprintS.toFixed(1)} s \u00b7 ${sprint.strides} strides`,
        cx, 64, { bg: full ? c.good : c.warning, size: 15, ...(p ?? {}) });
    } else {
      pill(ctx, c, endsLabel(sprint.ends), cx, 64,
        { bg: sprint.branched ? c.s3 : c.s6, size: 15 });
    }
    drawRateBars(ctx, c, box.x + 4, box.y + 240, box.w - 8, sprint);
  }

  // -- Beat 2: the muscle, and the two jobs a coin does --------------------------------------------

  _drawMuscleBeat(ctx, c, t) {
    const f = this._fib;
    const box = FULL;
    const field = drawFibreField(ctx, c, box, f, { y0: box.y + 240 });
    drawForceCard(ctx, c, box.x + 20, box.y + 24, 250, 92, f);
    this._stuckCard(ctx, c, box.x + 284, box.y + 24, 186, 92, f);
    pill(ctx, c, f.flowing ? 'coins flowing' : f.cut ? 'supply cut' : 'coins ran out',
      box.x + box.w - 20, box.y + 26,
      { bg: f.flowing ? c.s3 : c.bad, size: 15, align: 'right' });

    // The two jobs, as two short labels side by side.
    const on = f.flowing;
    const a = popAt(this.age, 0.2);
    const b = popAt(this.age, 0.4);
    pill(ctx, c, on ? 'a coin: the pull' : 'no coin: no pull', 200, box.y + 172,
      { bg: on ? c.warning : c.bad, size: 15, ...(a ?? {}) });
    pill(ctx, c, on ? 'a coin: letting go' : 'no coin: no letting go', 480, box.y + 172,
      { bg: on ? c.accent : c.bad, size: 15, ...(b ?? {}) });

    if (on && this._shown === 'full') pill(ctx, c, 'force: full', box.x + 145, box.y + 136, { bg: c.good, size: 15 });
    // The conclusion is the learner's cut, not a till that emptied on its own.
    if (f.cut && this._shown === 'none') {
      pill(ctx, c, 'force: gone', box.x + 145, box.y + 136, { bg: c.bad, size: 15 });
      const p = popAt(this.age, 0.2);
      pill(ctx, c, 'locked, not limp', 340, box.y + box.h - 22, { bg: c.warning, size: 15, ...(p ?? {}) });
    }
    if (f.pushKind === 'locked') pill(ctx, c, 'it will not move', 480, box.y + 136, { bg: c.warning, size: 15 });
    else if (f.pushKind === 'slack') pill(ctx, c, 'it lets go', 480, box.y + 136, { bg: c.good, size: 15 });
    if (f.pushKind === 'none' && f.flowing) {
      pill(ctx, c, 'cut the ATP', box.x + box.w / 2, box.y + 204, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (f.pushKind === 'none' && !f.flowing && f.push < 0.05) {
      pill(ctx, c, 'try to relax it', box.x + box.w / 2, box.y + 204, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    void field;
  }

  _stuckCard(ctx, c, x, y, w, h, f) {
    drawCard(ctx, c, x, y, w, h);
    const bx = x + 14, bw = w - 28;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.fillText('holding on', bx, y + 16);
    rr(ctx, bx, y + 28, bw, 18, 9);
    ctx.fillStyle = c.raised;
    ctx.fill();
    const k = f.stuck / f.heads.length;
    if (k > 0.01) {
      rr(ctx, bx, y + 28, Math.max(12, bw * k), 18, 9);
      ctx.fillStyle = mix(c.warning, c.bad, k);
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      const on = f.stuck > (i * f.heads.length) / 12;
      ctx.beginPath();
      ctx.arc(bx + 5 + i * 13, y + 66, 4, 0, Math.PI * 2);
      ctx.fillStyle = on ? c.bad : c.raised;
      ctx.fill();
    }
  }
}
