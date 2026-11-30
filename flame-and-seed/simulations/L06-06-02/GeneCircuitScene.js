/**
 * GeneCircuitScene - blk-l06-06-02-s02 (observe). The lac switch as a bath on a
 * warm wall: a stretch of bacterial tape with its promoter, the short switch
 * site just past it and the three genes in a row; the copyist; the two-pocket
 * repressor out of the bin; lactose drifting along the top. Four runs, one per
 * beat, and the coin counter that ties them together.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens  - the Lens card: the tape is drawn flat and its letters are not the
 *             real ones; the copyist is slowed; lactose is drawn 1000x big.
 *   1 Waste - no switch placed, no lactose in the bath. Run it: the copyist
 *             never stops, cutters pile up, six coins spent on nothing.
 *   2 Block - put the repressor on the site just past the promoter, then run it
 *             with no lactose. The copyist lands and cannot move: 0 coins.
 *   3 Bend  - pour in the lactose. Watch it find the second pocket, bend the
 *             fold and let the copyist go. Cutters made, coins spent.
 *   4 Quiet - the bath is running full tilt. Take the lactose out and watch the
 *             repressor straighten, grip the site and stop it dead.
 *
 * Canvas: the copyist travels, the fold bends, lactose drifts and docks;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, mix, drawClockIcon } from '../shared/StoryKit.js';
import {
  LAY, COL, MESSAGE, REP, SITE_X, colX,
  drawBath, drawBathTag, drawTape, drawMessage, drawWriteLink, drawRepressor,
  drawLactose, drawNumbers, drawPockets, drawCopyist, drawRoadblock, driftDots, LacRun, arrow,
} from './LacKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_WASTE = 1, S_BLOCK = 2, S_BEND = 3, S_QUIET = 4;

/** The bin the repressor waits in, and the flight out of it. */
const BIN = { x: LAY.bin.x + LAY.bin.w / 2, y: LAY.bin.y + LAY.bin.h / 2 };

export class GeneCircuitScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'The lac switch in a bath. A tape of DNA with a promoter, a short switch site just past it and three genes in ' +
    'a row. With no switch placed the copyist never stops: two messages, six cutters and six coins spent in a bath ' +
    'with no lactose to cut. Put the two-pocket repressor on the site and the copyist lands on the promoter and ' +
    'cannot move, so nothing is made and no coins are spent. Pour lactose in and a piece of it finds the repressor\'s ' +
    'second pocket, bends the fold, the repressor lets go of the DNA and the gene switches on: six cutters, six ' +
    'coins. Take the lactose out and the repressor straightens, grips the site again and the gene goes quiet.';

  static CONTROLS = [
    { type: 'button', id: 'place', label: 'Place the repressor' },
    { type: 'button', id: 'run', label: 'Run the bath' },
    { type: 'button', id: 'in', label: 'Pour in the lactose' },
    { type: 'button', id: 'out', label: 'Take the lactose out' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new LacRun();
    this._hold = {};       // chip text latches, so a chip never changes mid-frame
    this._cheered = false;  // the switch-on moment is celebrated once
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          arrow(g, mix(c.bgSurface, c.accent, 0.85), x - 18, x + 18, y - 6, 3);
          arrow(g, mix(c.bgSurface, c.accent, 0.45), x - 18, x + 18, y + 6, 3);
        },
        text: 'the tape is drawn flat',
        sub: 'a real cell packs it tight',
      },
      {
        icon: (g, x, y) => drawClockIcon(g, c, x, y, 0),
        text: 'the copyist: 5 letters a second',
        sub: 'a cell copies in milliseconds',
      },
      {
        icon: (g, x, y) => drawLactose(g, c, x, y, 9, {}),
        text: 'lactose drawn 1000\u00d7 big',
        sub: 'the site letters are not the real ones',
      },
    ];
  }

  // -- the stage the slide is on -------------------------------------------------

  enter(stage) {
    this._hold = {};
    this._cheered = false;
    if (stage === S_LENS || stage === S_WASTE || stage === S_BLOCK) { this._run.reset({}); return; }
    if (stage === S_BEND) { this._run.reset({ placed: true }); return; }
    if (stage === S_QUIET) { this._run.reset({ placed: true, lactose: true }); this._run.run(); }
  }

  isControlHidden(id) {
    const s = this.stage;
    if (id === 'place') return s !== S_BLOCK;
    if (id === 'in') return s !== S_BEND;
    if (id === 'out') return s !== S_QUIET;
    if (id === 'run') return s === S_LENS;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'out') return !this._run.lactose;      // the one control that may interrupt a run
    if (this._run.busy) return true;
    if (id === 'place') return this._run.placed;
    if (id === 'run') return this.stage === S_BLOCK && !this._run.placed;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'place') this._place();
    else if (id === 'run') this._go();
    else if (id === 'in') this._pour();
    else if (id === 'out') this._drain();
    this.requestUiUpdate?.();
  }

  // -- what the learner does ------------------------------------------------------

  _place() {
    if (this.stage !== S_BLOCK || this._run.placed) return;
    this._run.place();
  }
  _go() {
    if (this.stage === S_LENS || this._run.busy) return;
    if (this.stage === S_BLOCK && !this._run.placed) return;
    this._run.clearTally();
    this._run.run();
  }
  _pour() {
    if (this.stage !== S_BEND) return;
    if (this._run.lactose && !this._run.busy) { this._run.reset({ placed: true }); this._run.setLactose(true); return; }
    this._run.setLactose(true);
  }
  _drain() {
    if (this.stage !== S_QUIET) return;
    this._run.setLactose(false);
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (this.stage !== S_QUIET && this._run.busy) return;
    const d = LAY.dish;
    if (p.x < d.x || p.x > d.x + d.w || p.y < d.y || p.y > d.y + d.h) return;
    if (this.stage === S_BLOCK) this._place();
    else if (this.stage === S_WASTE) this._go();
    else if (this.stage === S_BEND) this._pour();
    else if (this.stage === S_QUIET) this._drain();
  }

  // -- the model ------------------------------------------------------------------

  update(d) {
    const ev = this._run.step(d);
    driftDots(this._run, d, this.clock);
    // beat 3 is one action: once the lactose has bent the fold, the bath runs itself
    if (this.stage === S_BEND && this._run.lactose && this._run.open
      && !this._run.running && !this._run.done) this._run.run();
    if (ev === 'on' && this.stage === S_BEND && !this._cheered) {
      this._cheered = true;
      this.celebrate(SITE_X, REP.y - 20, 30);
    }
  }

  busy() { return this._run.busy; }

  /**
   * A chip that only changes its wording every HOLD_S, so its text can never be
   * two different things inside one frame. `want` is the callout object.
   */
  _chip(key, want) {
    const w = typeof want === 'string' ? { text: want } : want;
    const prev = this._hold[key];
    if (prev && prev.text === w.text) return prev;
    if (prev && this.clock - prev.at < 0.7) return prev;
    const next = { text: w.text, col: w.col, pulse: w.pulse, at: this.clock };
    this._hold[key] = next;
    return next;
  }

  // -- the picture ------------------------------------------------------------------

  draw(ctx, c, t) {
    const r = this._run;
    drawBath(ctx, c);
    drawTape(ctx, c, { tags: true, marked: this.stage !== S_LENS });
    if (r.t > 0 || r.cutters > 0) drawMessage(ctx, c, r.n);
    else if (this.stage !== S_LENS) {
      pill(ctx, c, 'one message', (colX(COL.g1[0]) + colX(COL.g3[1] - 1)) / 2, LAY.msgY, {
        bg: c.bgSurface, ink: c.labelMuted, size: 15,
      });
    }
    if (this.stage === S_LENS) {
      drawBathTag(ctx, c, 'the bath', c.raised);
      this._chipRow(ctx, c, t, 'nothing placed yet');
      return;
    }

    this._repressor(ctx, c, t);
    this._copyist(ctx, c, t);
    drawNumbers(ctx, c, { coins: r.coins, cutters: r.cutters });
    drawPockets(ctx, c, {
      gripOn: r.placed && r.grip > 0.5,
      lacOn: r.fill > 0.5,
      broken: r.broken,
      status: !r.placed ? 'waiting in the bin'
        : r.broken ? 'the pocket is plated over'
          : r.grip > 0.5 ? 'gripping the site' : 'bent off the site',
      statusCol: !r.placed ? null : r.broken ? c.bad : r.grip > 0.5 ? c.s4 : c.good,
    });
    this._chipRow(ctx, c, t, null);
  }

  /** The three chips along the top: the bath, what is happening, the gene. */
  _chipRow(ctx, c, t, fixed) {
    const r = this._run;
    const bath = this._chip('bath', r.lactose ? 'lactose: in the bath' : 'lactose: none');
    pill(ctx, c, bath.text, 16, LAY.chipY, {
      bg: r.lactose ? c.s6 : c.bgSurface, ink: r.lactose ? c.bgDeep : c.label, size: 15, align: 'left',
    });

    const call = this._chip('call', fixed ?? this._callout(c));
    const pulsing = call.pulse && !r.busy;
    pill(ctx, c, call.text, 340, LAY.chipY, {
      bg: call.col, size: 15, scale: pulsing ? 1 + 0.05 * Math.sin(t * 5) : 1,
    });

    const gene = this._chip('gene', r.geneState);
    pill(ctx, c, gene.text, 664, LAY.chipY, {
      bg: !r.placed ? c.warning : r.open ? c.good : c.bad, size: 15, align: 'right',
    });
  }

  /** The repressor: in the bin, or clamped on the switch site. */
  _repressor(ctx, c, t) {
    const r = this._run;
    const u = r.fly;
    const x = BIN.x + (REP.x - BIN.x) * u;
    const y = BIN.y + (REP.y - BIN.y) * u - 46 * Math.sin(Math.PI * u);
    const mood = r.broken ? 'x'
      : r.grip > 0.5 ? (r.running && r.phase === 'blocked' ? 'strain' : 'hold')
        : 'happy';
    drawRepressor(ctx, c, x, y, REP.r, t, {
      grip: r.grip,
      bend: r.fill,
      docked: r.docked,
      broken: r.broken,
      hit: r.hit,
      mood,
      pop: u < 1 ? Math.min(1, u * 1.5) : 1,
      spin: 0.22 * Math.sin(Math.PI * u),
    });
    if (r.placed && u >= 1 && r.grip > 0.5) drawRoadblock(ctx, c);
  }

  /** The copyist, on the promoter or moving along the genes. */
  _copyist(ctx, c, t) {
    const r = this._run;
    const blocked = r.placed && !r.open;
    drawCopyist(ctx, c, r.cx, LAY.copyY, LAY.copyR, t, {
      working: r.phase === 'write' ? 1 : 0,
      grip: r.open ? 0.15 : 1,
      mood: blocked && r.running ? 'sad' : null,
    });
    if (r.phase === 'write') drawWriteLink(ctx, c, r.cx, Math.min(MESSAGE.length - 1, Math.floor(r.n)));
  }

  /** The one line that says what is happening, per beat. */
  _callout(c) {
    const r = this._run;
    const s = this.stage;
    if (s === S_WASTE) {
      if (r.coins === 0 && !r.running) return { text: 'run the bath', col: c.accent, pulse: true };
      if (r.running) return { text: r.phase === 'gap' ? 'one message made' : 'the copyist moves', col: c.s5 };
      return { text: 'nothing to cut', col: c.warning };
    }
    if (s === S_BLOCK) {
      if (!r.placed) return { text: 'place the repressor', col: c.accent, pulse: true };
      if (r.coins === 0 && !r.running) return { text: 'now run it', col: c.accent, pulse: true };
      if (r.running) return { text: 'the copyist lands', col: c.s5 };
      return { text: 'the road is blocked', col: c.bad };
    }
    if (s === S_BEND) {
      if (!r.lactose) return { text: 'pour in the lactose', col: c.accent, pulse: true };
      if (r.open && r.running) return { text: r.phase === 'gap' ? 'one message made' : 'the copyist moves', col: c.s5 };
      if (r.open) return { text: 'the gene is on', col: c.good };
      if (r.dock >= 0) return { text: 'a piece of it fits the pocket', col: c.s6 };
      if (r.fill > 0.05) return { text: 'the fold bends', col: c.s6 };
      return { text: 'lactose in the bath', col: c.s6 };
    }
    if (s === S_QUIET) {
      if (r.lactose) return { text: 'take the lactose out', col: c.accent, pulse: true };
      if (r.pour > 0.02) return { text: 'the lactose drains away', col: c.labelMuted };
      if (r.grip < 0.99 && r.fill < 0.99) return { text: 'the repressor straightens', col: c.s4 };
      return { text: 'the gene goes quiet', col: c.bad };
    }
    return { text: 'the lac switch', col: c.s5 };
  }
}
