/**
 * CodebreakerScene-no-synthesis - blk-l06-03-02-s05 (what-if). Kabir's world
 * without made-to-order mRNA: the only messages are the natural ones a cell
 * makes, hundreds of codons long and using all sixty-four, so every experiment
 * gives a long chain of many beads and no way to match codon to bead. Turn the
 * dial and Khorana's chemistry comes back on, and the same bench starts giving
 * answers.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - the tube with a natural message in it, Kabir at the bench, and the
 *             question. Every control is hidden: the prediction comes first.
 *   1 run   - the dial. Off: a natural message streams through, a long chain of
 *             many beads comes out, the table stays empty, and after a year of
 *             experiments Kabir gives up. On: a message of one letter, and the
 *             table takes an answer.
 *   2 nails - the reading stays on screen, the takeaways pop in as chips, and
 *             the dial is still live so the other world can be looked at again.
 *
 * Canvas: the message streaming through the tube, the beads piling onto the
 * chain, the table filling or staying empty. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, mix, alpha, darken, lighten, font, blob, rr, mulberry32, drawWall, drawShelf, W, H,
} from '../shared/StoryKit.js';
import {
  naturalMessage, chainBead, drawKabir, drawTable, setTableCells, LAY, drawCoin,
} from './CodebreakerKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const TUBE = { x: 24, y: 44, w: 632, h: 156 };
const STRIP_Y = 172;
const RIB = { x: 360, y: 172 };
const CHAIN_Y = 254;
const CHAIN_X = 64;
const CHAIN_DX = 44;
const CHAIN_MAX = 13;
const NATURAL_S = 7.5;             // seconds the long natural run plays out
const SHORT_S = 3.4;               // seconds the made-to-order run plays out
const DIAL = { x: 24, y: 300, w: 276, h: 96 };
/** One half of the dial drawn on the bench, in canvas coordinates. The bench
 *  dial is not a mirror: it is the same switch the bar carries, and it is
 *  hit-tested in pointerUp() against exactly these boxes. */
const dialBox = (i) => ({ x: DIAL.x + 26 + i * 130, y: DIAL.y + 54, w: 114, h: 34 });
const CELLS = ['UUU', 'AAA', 'CCC', 'GGG'];
/** The beads a natural message gives: a spread of kinds, so no two codons look
 *  alike and none of them can be picked out of the chain. */
const NATURAL_BEADS = ['A', 'S', 'K', 'D', 'G', 'L', 'V', 'T', 'C', 'E', 'R', 'N', 'I'];

export class CodebreakerSceneNoSynthesis extends StoryScene {
  static CONTINUOUS = true;   // a natural message never ends: it keeps streaming, which is the beat's point
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s world without made-to-order messenger RNA. The only messages are the natural ones a cell makes: ' +
    'hundreds of codons long, using all sixty-four of them, so every experiment gives a long chain of many ' +
    'different beads and there is no way to match one codon to one bead. The codon table stays empty, and a year ' +
    'of experiments later Kabir gives up. Switch Khorana\'s chemistry back on and a message of one letter gives a ' +
    'chain of a single bead, which names that bead, and the table takes its first answer. Cracking the code ' +
    'needed messages simple enough to reason about.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Khorana\'s chemistry: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Khorana\'s chemistry: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Feed the tube' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._natural = naturalMessage(11, 96);
    this._clockT = 0;
    this._runT = -1;            // seconds into the run, -1 when the tube is idle
    this._cells = CELLS.map((codon) => ({ codon, bead: null }));
    this._read = false;
    this._after = 0;
    this._gaveUp = -1;
    this._found = -1;
    LAY.table.y = 400;
    setTableCells(this._cells.length);
  }

  // -- Beats -----------------------------------------------------------------------

  enter(stage) {
    this._runT = -1;
    this._gaveUp = -1;
    this._found = -1;
    if (stage === S_SETUP) {
      this.mode = 'off';
      this._dialled = false;
      this._read = false;
      for (const cell of this._cells) cell.bead = null;
    } else if (stage === S_NAILS) {
      this._run();
    }
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden() {
    return this.stage === S_SETUP;
  }

  isControlDisabled(id) {
    return id === 'run' && this._runT >= 0;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._run();
    } else if (id === 'run') {
      this._run();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    // the dial drawn on the bench turns the same switch the bar's two buttons
    // carry, and it stays live while a run is playing
    for (const [i, id] of ['off', 'on'].entries()) {
      const b = dialBox(i);
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        this.onControlChange(id);
        this.requestUiUpdate?.();
        return;
      }
    }
    if (this._runT >= 0) return;
    if (p.x >= TUBE.x && p.x <= TUBE.x + TUBE.w && p.y >= TUBE.y && p.y <= TUBE.y + TUBE.h) {
      this._run();
      this.requestUiUpdate?.();
    }
  }

  _run() {
    this._runT = 0;
    this._after = 0;
    this._gaveUp = -1;
    this._found = -1;
    this._read = false;
    for (const cell of this._cells) cell.bead = null;
  }

  /** Khorana's chemistry on: a message of one letter, made to order. */
  get _synth() {
    return this.mode === 'on';
  }

  get _msg() {
    return this._synth ? 'UUUUUUUUUUU' : this._natural;
  }

  get _runLen() {
    return this._synth ? SHORT_S : NATURAL_S;
  }

  /** How far the reading has got, 0..1. */
  get _frac() {
    if (this._runT < 0) return this._after;
    return Math.min(1, this._runT / this._runLen);
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    this._clockT += d;
    if (this._runT < 0) return;
    this._runT += d;
    if (this._runT < this._runLen) return;
    this._runT = -1;
    this._after = 1;
    if (this._synth) {
      this._cells[0].bead = 'F';       // the chain that came out was one bead
      this._read = true;
      this._found = 0;
      this.celebrate(CHAIN_X + 40, CHAIN_Y, 28);
      this.requestUiUpdate?.();
    } else {
      this._gaveUp = 0;
      this.requestUiUpdate?.();
    }
  }

  busy() {
    return (this._gaveUp >= 0 && this._gaveUp < 1.6) || (this._found >= 0 && this._found < 1.6);
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, 512);
    this._tube(ctx, c, t);
    this._chain(ctx, c, t);
    this._dial(ctx, c, t);
    drawTable(ctx, c, this._cells, {
      title: 'the table',
      tally: `${this._cells.filter((c0) => c0.bead).length} of ${this._cells.length} named`,
      tallyCol: this._synth ? c.good : c.labelMuted,
      // no cross on the dial-off beats: nothing was refuted, nobody ran the
      // experiment, so the cells stay the dashed "?" the table uses for "not
      // yet known" and the tally beside them still reads 0 of 4
    });

    this._chips(ctx, c, t);
  }

  /** The cell-free tube, with the message running through it. */
  _tube(ctx, c, t) {
    const b = TUBE;
    const y = STRIP_Y;
    // a natural message never stops arriving; a made-to-order one is already made
    const head = this._synth ? 0 : (this._runT >= 0 ? this._runT * 26 : this._clockT * 2.6);
    const msg = this._msg;
    ctx.save();
    rr(ctx, b.x, b.y + 5, b.w, b.h, 20);
    ctx.fillStyle = darken(c.glass, 0.5);
    ctx.fill();
    rr(ctx, b.x, b.y, b.w, b.h, 20);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.35);
    ctx.fill();
    ctx.save();
    rr(ctx, b.x + 7, b.y + 7, b.w - 14, b.h - 14, 14);
    ctx.clip();
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.16);
    ctx.fillRect(b.x, b.y + 8, b.w, b.h);
    this._soup(ctx, c, t);
    const first = RIB.x - 26;
    const at = Math.floor(head / 24);
    for (let j = Math.max(0, at - 3); j < at + b.w / 24 + 2; j++) {
      const x = first + (j - head / 24) * 24;
      if (x < b.x - 8 || x > b.x + b.w - 8) continue;
      const inCodon = j >= at && j < at + 3;
      rr(ctx, x - 8, y - 10, 16, 20, 5);
      ctx.fillStyle = inCodon ? c.accent : c.labelMuted;
      ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, 14, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(msg[j % msg.length], x, y);
    }
    ctx.restore();
    ctx.strokeStyle = alpha(c.glass, 0.85);
    ctx.lineWidth = 4;
    rr(ctx, b.x + 2, b.y + 2, b.w - 4, b.h - 4, 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(b.x + b.w / 2, b.y + 6, b.w / 2 - 14, 11, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = alpha(c.glass, 0.95);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    this._ribosome(ctx, c);
  }

  /** A few free beads and coins drifting in the cell-free soup, placed clear of
   *  the message and the machine. */
  _soup(ctx, c, t) {
    const beads = [['A', 78, 78], ['S', 168, 122], ['K', 262, 70], ['G', 462, 92], ['L', 556, 128], ['D', 618, 66]];
    beads.forEach(([code, bx, by], i) => {
      const ph = i * 1.7;
      chainBead(ctx, c, code, bx + Math.sin(t * 0.4 + ph) * 5, by + Math.cos(t * 0.5 + ph) * 4,
        10, { alpha: 0.85 });
    });
    for (const [bx, by] of [[132, 60], [500, 58], [214, 138]]) {
      drawCoin(ctx, c, bx, by, 9, 3, { alpha: 0.8 });
    }
  }

  _ribosome(ctx, c) {
    const col = c.s5;
    ctx.save();
    blob(ctx, RIB.x, RIB.y - 16, 46, 34, 9, 0.05, 2.4);
    ctx.fillStyle = darken(col, 0.42);
    ctx.fill();
    blob(ctx, RIB.x, RIB.y - 20, 46, 34, 9, 0.05, 2.4);
    ctx.fillStyle = col;
    ctx.fill();
    ellipse2(ctx, RIB.x - 16, RIB.y - 36, 14, 7, -0.5);
    ctx.fillStyle = lighten(col, 0.45);
    ctx.fill();
    for (const s of [-1, 1]) {
      ellipse2(ctx, RIB.x + s * 15, RIB.y - 18, 7.5, 9, 0);
      ctx.fillStyle = lighten(col, 0.75);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(RIB.x + s * 15, RIB.y - 16, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
    ctx.strokeStyle = darken(col, 0.7);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(RIB.x, RIB.y - 2, 7, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  /** The chain that came out: long and many-beaded in Kabir's world, one bead
   *  over and over with the dial on. */
  _chain(ctx, c, t) {
    const f = this._frac;
    const n = Math.max(1, Math.min(this._synth ? 3 : CHAIN_MAX, Math.ceil(f * 18)));
    if (this.stage !== S_NAILS) {
      pill(ctx, c, 'what came out', 24, CHAIN_Y - 36, { bg: c.labelMuted, size: 15, align: 'left' });
    }
    for (let i = 0; i < n; i++) {
      const code = this._synth ? 'F' : NATURAL_BEADS[i % NATURAL_BEADS.length];
      const x = CHAIN_X + i * CHAIN_DX;
      if (i > 0) {
        ctx.save();
        ctx.strokeStyle = alpha(c.stroke, 0.95);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - CHAIN_DX + 16, CHAIN_Y);
        ctx.lineTo(x - 16, CHAIN_Y);
        ctx.stroke();
        ctx.restore();
      }
      const age = f * 2.4 - i * 0.12;
      const pop = age > 0 ? popAt(age, 0) : { scale: 0.01, alpha: 0.01 };
      chainBead(ctx, c, code, x, CHAIN_Y, 16, pop);
    }
    if (!this._synth && n >= CHAIN_MAX) {
      pill(ctx, c, 'and on', CHAIN_X + CHAIN_MAX * CHAIN_DX - 26, CHAIN_Y, { bg: c.labelMuted, size: 15 });
    }
    if (this._synth && f >= 1) {
      pill(ctx, c, 'one bead, over and over', CHAIN_X + 3 * CHAIN_DX + 40, CHAIN_Y,
        { bg: c.good, size: 15 });
    }
  }

  /** The dial on the bench, and Kabir beside it. */
  _dial(ctx, c, t) {
    if (this.stage === S_SETUP) return;          // the dial is hidden until the learner predicts
    rr(ctx, DIAL.x, DIAL.y + 4, DIAL.w, DIAL.h, 12);
    ctx.fillStyle = darken(c.raised, 0.4);
    ctx.fill();
    rr(ctx, DIAL.x, DIAL.y, DIAL.w, DIAL.h, 12);
    ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
    pill(ctx, c, 'Khorana\'s chemistry', DIAL.x + DIAL.w / 2, DIAL.y + 22,
      { bg: c.labelMuted, size: 15 });
    ['off', 'on'].forEach((id, i) => {
      const on = this.mode === id;
      const b = dialBox(i);
      rr(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = on ? darken(c.accent, 0.3) : mix(c.bgSurface, c.stroke, 0.35);
      ctx.fill();
      ctx.fillStyle = on ? c.bgDeep : c.labelMuted;
      ctx.font = font(c, 800, 16);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(id === 'off' ? 'OFF' : 'ON', b.x + b.w / 2, b.y + b.h / 2);
    });
    drawKabir(ctx, c, 644, 356, 0.62, this._gaveUp >= 0 ? 'oops' : 'think', t);
    if (this._gaveUp >= 0 && this.stage === S_RUN) {
      const q = popAt(this._gaveUp, 0);
      pill(ctx, c, 'a year on: still nothing', 460, 330, { bg: c.bad, size: 15, ...(q || {}) });
    }
  }

  _chips(ctx, c, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this.stage === S_SETUP) {
      const q = popAt(this._age, 0.4);
      pill(ctx, c, 'predict: can the code be cracked?', W / 2, 22, { bg: c.warning, size: 17, ...(q || {}) });
      pill(ctx, c, 'no way to make a message to order', W / 2, 252, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, 'only the messages cells make', W / 2, 284, { bg: c.labelMuted, size: 15 });
      return;
    }
    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial, then run', 470, 382, { bg: c.accent, size: 16, scale: pulse });
    }
    if (this._synth) {
      if (this._runT >= 0) pill(ctx, c, 'reading...', 460, 300, { bg: c.accent, size: 16 });
      else if (!this._read) pill(ctx, c, 'feed the tube', 460, 300, { bg: c.accent, size: 16, scale: pulse });
    } else if (this._gaveUp < 0 && this.stage === S_RUN && this._dialled) {
      pill(ctx, c, 'hundreds of codons', 460, 300, { bg: c.bad, size: 15 });
      pill(ctx, c, 'all sixty-four of them', 460, 330, { bg: c.bad, size: 15 });
      pill(ctx, c, 'no bead to match', 460, 360, { bg: c.bad, size: 15 });
    }
    if (this.stage === S_NAILS) {
      const chips = [
        'messages simple enough',
        'made to order',
        'no way in without them',
      ];
      chips.forEach((txt, i) => {
        const p = popAt(this._age, 0.2 + i * 0.3);
        pill(ctx, c, txt, 400, 232 + i * 30, { bg: c.accent, size: 15, ...(p || {}) });
      });
      const p = popAt(this._age, 1.1);
      pill(ctx, c, this._synth ? 'every real reading: made to order' : 'the real way in: Khorana',
        470, 330, { bg: this._synth ? c.good : c.warning, size: 15, ...(p || {}) });
    }
  }
}

function ellipse2(ctx, x, y, rx, ry, rot) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}
