/**
 * MitosisScene-labelled - blk-l08-01-03-s03 (explain). The cell cycle as a
 * loop, then the dance itself played out one step at a time with the step that
 * is running named, then the two daughters, then the whole thing summed up.
 *
 * Beats (splitSteps() counts 4):
 *   0 Loop    - grow, copy the tape, grow more, divide, and round again; the
 *               division itself is the short part.
 *   1 Dance   - the whole of paragraph two, played: replication, winding, the
 *               envelope going, the threads attaching and lining the
 *               chromosomes up, the joins cut, one copy of each pulled to each
 *               end, two envelopes, the pinch. "Step on" walks it a step at a
 *               time; "Run the dance" plays it in one go.
 *   2 Two     - the end of it: two nuclei, four chromosomes each, the moong's
 *               twenty-two and Kabir's forty-six. "Divide again" replays it.
 *   3 Sum     - grow, copy, divide; and the six steps of the dance in one
 *               column, the pinch of the cell set below a line as the one
 *               that is not part of mitosis. "Run it once more" plays the
 *               dance again.
 *
 * Canvas: the loop turning, the chromosomes winding and being walked apart, and
 * the cell pinching in two are all motion; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, mix, font, rr } from '../shared/StoryKit.js';
import {
  CELL, LIST, N_CHROM, MitosisRun, CORRECT, DANCE_CHIPS, CYCLE, RING,
  drawField, drawDance, drawDaughters, drawStepList, drawStepBadge, drawBench, drawCycleRing,
  drawStepIcon,
} from './MitosisKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LOOP = 0, S_DANCE = 1, S_TWO = 2, S_SUM = 3;

/** The icon each of the six summary steps borrows from the step list. */
const SUMMON_ICON = ['wind', 'envelope', 'line', 'pull', 'nuclei', 'split'];

const FIELD_R = 160;
const LAP_S = 8;                 // s: one turn of the cell-cycle loop
const WIN_S = 2.4;

export class MitosisSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The cell cycle as a loop of four steps: grow, copy the tape, grow more, divide, and round again. Most of the ' +
    'cycle is growing and copying; the division itself is short, and it is the dance. The dance is then played out: ' +
    'every chromosome is copied and the two copies stay joined at one point; each winds itself tight into a short ' +
    'rod; the nuclear envelope dissolves; threads grow from the two ends of the cell, attach to each chromosome at ' +
    'its joined point, and walk every one of them to the middle; the joins are cut and one copy of each is pulled to ' +
    'each end; two envelopes form; the cell pinches in two. Each daughter ends with exactly the parent\'s four ' +
    'chromosomes, the same tape whole in both, as twenty-two in a moong and forty-six in Kabir.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Turn the loop again' },
    { type: 'button', id: 'dance', label: 'Run the dance' },
    { type: 'button', id: 'step', label: 'Step on' },
    { type: 'button', id: 'once', label: 'Run it once more' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new MitosisRun(CORRECT, CELL);
  }

  enter(stage) {
    this._lap = 0;
    this._doneAt = -1;
    this._fired = false;
    this._run.reset(CORRECT, CELL);
    if (stage === S_DANCE || stage === S_SUM) this._run.start(1);
    if (stage === S_TWO) this._run.finish(CORRECT);
  }

  isControlHidden(id) {
    if (id === 'again') return this.stage !== S_LOOP;
    if (id === 'step') return this.stage !== S_DANCE;
    if (id === 'dance') return this.stage !== S_DANCE;
    if (id === 'once') return this.stage < S_TWO;
    return false;
  }
  isControlDisabled() { return this._run.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this._lap = 0;
    else if (id === 'dance' || id === 'once') { this._doneAt = -1; this._run.start(1); }
    else if (id === 'step') {
      this._doneAt = -1;
      if (this._run.busy) this._run.u = 1;
      else this._run.start(1);
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._lap = Math.min(LAP_S, this._lap + d);
    const was = this._run.busy;
    this._run.step(d);
    this._run.advance(d * this._run.pace);
    if (this._run.sinceEnd != null) this._run.sinceEnd = Math.min(4, this._run.sinceEnd + d);
    if (was && !this._run.busy && this._stageWins()) {
      this._doneAt = 0;
      this.celebrate(CELL.x, CELL.y - CELL.ry * 0.4, 34);
      this._fired = true;
      this.requestUiUpdate?.();
    }
    if (this._doneAt >= 0) this._doneAt = Math.min(WIN_S, this._doneAt + d);
  }

  /** The dance and the summary celebrate; the loop and the plain replay do not. */
  _stageWins() { return this.stage === S_TWO || this.stage === S_SUM; }

  busy() {
    if (this.stage === S_LOOP) return this._lap < LAP_S;
    return this._run.busy || (this._doneAt >= 0 && this._doneAt < WIN_S);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawBench(ctx, c, 16, 386, 360, 44);
    drawField(ctx, c, CELL.x, CELL.y, FIELD_R, t);
    drawDance(ctx, c, this._run, t);
    drawDaughters(ctx, c, this._run, t);
    pill(ctx, c, `${N_CHROM} chromosomes`, 30, 28, { bg: c.s1, size: 15, align: 'left' });
    if (this._run.busy && this.stage !== S_LOOP) {
      pill(ctx, c, this._run.phase.chip, 196, 408, { bg: c.warning, size: 16 });
    } else {
      pill(ctx, c, this._benchChip(), 196, 408,
        { bg: c.accent, size: 16, scale: 1 + 0.03 * Math.sin(t * 4) });
    }
    if (this.stage === S_LOOP) drawCycleRing(ctx, c, this._lap / LAP_S);
    else if (this.stage === S_DANCE) drawStepList(ctx, c, {
      ...LIST, order: CORRECT, steps: this._run.steps.length ? this._run.steps : null,
      sel: -1, cur: this._run.busy ? Math.min(this._run.i, 6) : -1,
    });
    else if (this.stage === S_SUM) this._drawSum(ctx, c);
    this._drawReading(ctx, c);
  }

  _benchChip() {
    if (this.stage === S_LOOP) return 'most of it: growing';
    if (this.stage === S_DANCE) return this._run.busy ? '' : 'step on, or run it';
    if (this.stage === S_TWO) return 'same tape, whole, in both';
    return 'two daughters, one tape each';
  }

  /** The numbers the slide states: the counts here, and a moong's and Kabir's. */
  _drawReading(ctx, c) {
    const r = this._run.result;
    const q = this._doneAt >= 0 ? popAt(this._doneAt, 0) : null;
    if (this.stage === S_TWO) {
      if (!r) return;
      const good = r.good;
      pill(ctx, c, good ? 'four each' : `${r.a} and ${r.b}`, CELL.x, 452,
        { bg: good ? c.good : c.bad, size: 17, ...(q || {}) });
      let x = 118;
      for (const s of ['moong 22', 'Kabir 46']) {
        x += pill(ctx, c, s, x, 492, { bg: c.s5, size: 15, align: 'left', ...(q || {}) }).w + 10;
      }
      return;
    }
    if (this.stage === S_SUM) {
      const p = popAt(this.age, 0.3);
      if (p) pill(ctx, c, 'same tape, whole, in both', CELL.x, 452, { bg: c.good, size: 16, ...p });
    }
  }

  /** Beat 3: the cycle in three words, then the dance, then the pinch that is not part of it. */
  _drawSum(ctx, c) {
    drawCard(ctx, c, LIST.x, 56, LIST.w, 404);
    pill(ctx, c, 'the cell cycle', LIST.x + 16, 74, { bg: c.s2, size: 15, align: 'left' });
    let x = LIST.x + 18;
    const three = ['grow', 'copy', 'divide'];
    for (let i = 0; i < 3; i++) {
      x += pill(ctx, c, three[i], x, 110,
        { bg: c[CYCLE[[0, 1, 3][i]].col], size: 15, align: 'left' }).w + 10;
    }
    this._rule(ctx, c, 140);
    pill(ctx, c, 'mitosis: the dance', LIST.x + 16, 172, { bg: c.s1, size: 15, align: 'left' });
    // The last chip is the pinch of the cell itself, not a step of mitosis. The
    // slide draws that line, so this column has to draw it too.
    const nMitosis = DANCE_CHIPS.length - 1;
    DANCE_CHIPS.slice(0, nMitosis).forEach((s, i) => {
      const p = popAt(this.age, 0.5 + i * 0.12);
      if (!p) return;
      const y = 202 + i * 36;
      drawStepIcon(ctx, c, SUMMON_ICON[i], LIST.x + 36, y, c.s7);
      pill(ctx, c, s, LIST.x + LIST.w / 2 + 16, y, { bg: c.s5, size: 15, ...p });
    });
    this._rule(ctx, c, 370);
    pill(ctx, c, 'not mitosis', LIST.x + 16, 390, { bg: c.warning, size: 15, align: 'left' });
    const tail = popAt(this.age, 0.5 + nMitosis * 0.12);
    if (tail) {
      drawStepIcon(ctx, c, SUMMON_ICON[nMitosis], LIST.x + 36, 424, c.s7);
      pill(ctx, c, DANCE_CHIPS[nMitosis], LIST.x + LIST.w / 2 + 16, 424, { bg: c.s5, size: 15, ...tail });
    }
  }

  _rule(ctx, c, y) {
    ctx.save();
    ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(LIST.x + 18, y);
    ctx.lineTo(LIST.x + LIST.w - 18, y);
    ctx.stroke();
    ctx.restore();
  }
}
