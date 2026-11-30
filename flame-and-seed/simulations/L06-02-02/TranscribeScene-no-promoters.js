/**
 * TranscribeScene-no-promoters - blk-l06-02-02-s05 (what-if). Kabir's tape with
 * the start signs lifted out: the copyist has nowhere to land, so it lands at
 * random, copies random stretches of random strands, and the workshop is fed
 * rubbish. Put the signs back and the same tape gives three clean recipes.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the tape with a dashed gap where the sign was. The dial is hidden
 *             and the learner must commit: with no start signs, then what?
 *   1 run   - the dial appears. Signs removed: eight random landings, one of
 *             which stumbles inside a gene and writes four real letters of it.
 *             Four letters are not a recipe, so the cell fills with tangled junk
 *             all the same. Signs put back: three landings, three recipes.
 *   2 nails - the record stays up, a takeaway chip pops in, and the dial stays
 *             live so either world can be run again.
 *
 * Canvas, driving the folder's SignTape; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, rr, pill, popAt, mix } from '../shared/StoryKit.js';
import {
  LAY, colX, drawTape, drawCopyist, drawCell, drawRnaToken, drawEmptyToken,
  SignTape, mark, markFragment,
} from './TranscribeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const CELL = { x: 548, y: 388, r: 64 };
const CARD = { x: 20, y: 320, w: 430, h: 150 };
const SLOT_X = [40, 142, 244, 346];
const SLOT_Y = [380, 424];
const COPY_Y = 302, COPY_STEP = 24, COPY_R = 8;
const Y_MAIN = 494;

export class TranscribeSceneNoPromoters extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s tape with the promoter signs lifted out. The copyist has nowhere to land, so it lands at random and ' +
    'copies random stretches of random strands. Seven of its eight copies spell nothing. The eighth lands by ' +
    'chance inside a gene and writes four real letters of it, but four letters are not a recipe, so that one is ' +
    'marked apart from a cross and the cell still fills with tangled junk protein. Put the signs back and the same ' +
    'tape gives three clean copies, one for each gene.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Start signs: put back', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Start signs: removed', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';             // the host lights the button whose id matches
    this._tape = new SignTape(5);
    this._dialled = false;
    this._doneAge = -1;
    this._runAge = 0;       // seconds since this run started, for the pop on a new protein
  }

  get _out() { return this.mode === 'on'; }
  _reset() {
    this._doneAge = -1;
    this._runAge = 0;
    this._tape.reset(this._out ? 'out' : 'kept');
  }

  enter(stage) {
    this._dialled = false;
    if (stage === S_NAILS) { this._doneAge = -1; return; }   // the record from the run stays up
    this._reset();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._tape.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') { this.mode = id; this._dialled = true; this._reset(); }
    else if (id === 'again') this._reset();
    this.requestUiUpdate?.();
  }

  update(d) {
    // The setup beat is the learner's prediction. Nothing runs behind it: the
    // tape is held at zero until the dial is turned, so the answer to "with no
    // start signs, then what?" is not already on the canvas.
    if (this.stage !== S_SETUP) {
      this._runAge += d;
      const ended = this._tape.step(d);
      if (ended >= 0) this._tape.made[ended].born = this._runAge;
      if (this._tape.done && this._doneAge < 0) {
        this._doneAge = 0;
        this.requestUiUpdate?.();
        if (this._out) this.celebrate(CELL.x, CELL.y, 26);
      }
    }
    if (this._doneAge >= 0 && this._doneAge < 1.4) this._doneAge += d;
  }

  busy() { return this._tape.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const tape = this._tape;
    const live = tape.live;
    const n = live ? Math.min(live.letters.length, Math.floor(tape.madeN)) : 0;
    const cx = live ? live.x : colX(LAY.start[0] + 2);

    pill(ctx, c, this._out ? 'start signs removed' : 'start signs put back', 16, 28, {
      bg: this._out ? c.bad : c.good, size: 15, align: 'left',
    });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict first', 664, 28, { bg: c.bgSurface, ink: c.label, size: 15, align: 'right' });
    }

    drawTape(ctx, c, 0, {
      gap: this._out || this.stage === S_SETUP,
      marked: !this._out,
      flag: this._out ? c.labelMuted : c.warning,
    });
    pill(ctx, c, this._out ? 'nothing here to grip' : 'start sign', colX(LAY.start[0] + 2.5), LAY.yTag, {
      bg: this._out ? c.labelMuted : c.accent, size: 14,
    });
    pill(ctx, c, 'the gene', (colX(LAY.body[0]) + colX(LAY.body[1] - 1)) / 2, LAY.yTag, { bg: c.s1, size: 14 });
    pill(ctx, c, 'end signal', 610, LAY.yTag, { bg: c.warning, size: 14 });

    drawCopyist(ctx, c, cx, LAY.laneY, LAY.copyR, t, {
      working: n > 0 && n < (live ? live.letters.length : 0) ? 1 : 0,
      grip: this._out ? 0 : 1,
      mood: this._out ? 'sad' : null,
    });
    if (live) this._liveCopy(ctx, c, live.letters, n, live.x);

    this._record(ctx, c);
    drawCell(ctx, c, CELL.x, CELL.y, CELL.r, t, tape.made, this._runAge,
      { mute: this._out ? 0.82 : 0.62, allJunk: this._out });
    pill(ctx, c, 'the cell', CELL.x, 472, { bg: c.bgSurface, ink: c.label, size: 14 });

    if (this.stage === S_NAILS) this._nails(ctx, c);
    else this._callout(ctx, c, t, live);
  }

  /** The copy being written right now, tucked under the tape where the copyist is. */
  _liveCopy(ctx, c, letters, n, x) {
    const mid = Math.max(130, Math.min(548, x));
    const x0 = mid - ((letters.length - 1) * COPY_STEP) / 2;
    for (let i = 0; i < letters.length; i++) {
      if (i < n) drawRnaToken(ctx, c, letters[i], x0 + i * COPY_STEP, COPY_Y, COPY_R, { alpha: 0.4 + 0.6 * (n / letters.length) });
      else drawEmptyToken(ctx, c, x0 + i * COPY_STEP, COPY_Y, COPY_R, c.labelMuted);
    }
  }

  /**
   * The workshop's ledger: one slot per copy. A tick for a recipe the workshop can
   * build from, three dots for a real stretch of a real gene that is still not a
   * recipe, a cross for noise.
   */
  _record(ctx, c) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    const nails = this.stage === S_NAILS;
    pill(ctx, c, nails ? (this._out ? `${this._tape.lucky} of 8 a real sequence` : '3 copies, 3 genes') : 'the workshop',
      36, 340, { bg: c.labelMuted, size: 14, align: 'left' });
    for (let i = 0; i < this._tape.total; i++) {          // one dot per copy, no live text
      ctx.beginPath(); ctx.arc(212 + i * 22, 340, 7, 0, Math.PI * 2);
      const m = this._tape.made[i];
      ctx.fillStyle = m ? (m.usable ? c.good : m.real ? c.warning : c.bad) : mix(c.bgSurface, c.labelMuted, 0.6);
      ctx.fill();
    }
    for (let i = 0; i < this._tape.total; i++) {
      const x = SLOT_X[i % 4], y = SLOT_Y[Math.floor(i / 4)];
      rr(ctx, x, y - 15, 92, 30, 8);
      ctx.fillStyle = mix(c.bgSurface, c.label, 0.1); ctx.fill();
      const m = this._tape.made[i];
      if (!m) continue;
      if (m.usable) mark(ctx, c, x + 16, y, true, 8);
      else if (m.real) markFragment(ctx, c, x + 16, y, 8);
      else mark(ctx, c, x + 16, y, false, 8);
      for (let k = 0; k < Math.min(3, m.letters.length); k++) {
        drawRnaToken(ctx, c, m.letters[k], x + 40 + k * 20, y, 8, { alpha: m.real ? 1 : 0.75 });
      }
    }
    if (this._out && this._tape.lucky > 0) {
      pill(ctx, c, 'three dots: real letters, not a recipe', 235, 456, {
        bg: c.bgSurface, ink: c.label, size: 13,
      });
    }
  }

  _nails(ctx, c) {
    const a = popAt(this.age, 0.2);
    if (a) pill(ctx, c, 'a heading on every page', 300, Y_MAIN, { bg: c.s5, size: 16, ...a });
  }

  /** The one line that says what is happening, per beat. */
  _callout(ctx, c, t, live) {
    let text, col, pop = null;
    if (this.stage === S_SETUP) {
      text = 'with no start signs: ?'; col = c.warning;
      pop = popAt(this.age, 0.4);
    } else if (!this._dialled) {
      text = 'turn the dial: put the signs back'; col = c.accent;
    } else if (live) {
      text = live.real ? 'a piece of a real gene' : 'letters that spell nothing';
      col = live.real ? c.good : c.bad;
    } else if (this._doneAge >= 0) {
      text = this._out ? 'the cell fills with junk' : 'three recipes, no junk';
      col = this._out ? c.bad : c.good;
      pop = popAt(this._doneAge, 0);
    } else {
      text = 'reading'; col = c.accent;
    }
    pill(ctx, c, text, 300, Y_MAIN, {
      bg: col, size: 15, ...(pop || {}),
      scale: pop ? 1 : 1 + 0.04 * Math.sin(t * 5),
    });
  }
}
