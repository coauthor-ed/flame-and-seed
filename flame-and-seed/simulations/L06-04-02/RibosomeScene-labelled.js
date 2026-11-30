/**
 * RibosomeScene-labelled - blk-l06-04-02-s03 (explain). Put a name to every
 * part of the machine, watch one whole cycle run with the three slots named,
 * show that the joining is done by the large subunit's RNA, and finish at the
 * stop signal, where a protein takes the place of a tRNA and the chain is let go.
 *
 * Beats (splitSteps() counts 5):
 *   0 Parts  - the two subunits named and named for what they do, with the RNA
 *              folds inside the large one and the proteins round the outside.
 *              "Point at the RNA" lights the folds and greys the proteins.
 *   1 Slots  - the three slots named side by side: the new one on the right, the
 *              one holding the chain in the middle, the one the spent tRNA leaves
 *              by on the left. One whole cycle runs - check, join, shift - and
 *              every step it takes goes into a log on the bench.
 *   2 RNA    - the joining is made by the large subunit's RNA, not by a protein.
 *              The three who mapped it, and the year it was done, are on the bench.
 *   3 Stop   - twenty beads a second in a bacterium; at the stop signal no tRNA
 *              fits, a protein slips in, the chain is released, the subunits let go.
 *   4 Nails  - the three things the machine is, as chips.
 *
 * Canvas: one cycle of the machine plays out on every beat that names a step;
 * labels are chips and leaders only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  LAY, drawWall, chipBox, pill, popAt, leader, mix, sparkle,
  drawMachine, drawTape, drawMachineState, drawReadout, drawCard, trnaFor, Ribosome, W,
} from './RibosomeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_PARTS = 0, S_SLOTS = 1, S_RNA = 2, S_STOP = 3, S_NAILS = 4;

/** All five the same length: a centred chip that changes width between beats is
 *  measured against the smallest panel left over from an earlier beat. */
const TOPIC = ['the parts', 'the slots', 'the bonds', 'the stops', 'the nails'];
const SLOT_TAGS = ['exit', 'chain', 'new'];
/** Two rows, so no chip runs off the band: [text, width, row]. */
const NAILS = [
  ['two subunits, three slots', 250, 0, 's5'], ['check, join, shift', 190, 0, 'accent'],
  ['the join is made by RNA', 220, 1, 'good'], ['the tape builds the machines', 250, 1, 's2'],
];

export class RibosomeSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The same cut-open ribosome, with every part named. The small subunit holds the tape and checks the codons; ' +
    'the large one joins the beads; both are mostly folded RNA, with proteins tucked round the outside, and in a ' +
    'bacterium about three fifths of the machine by mass is RNA. The three ' +
    'slots stand side by side: the right one takes a new charged tRNA, the middle one holds the chain so far, and ' +
    'the left one lets the spent tRNA out. One whole cycle runs - the anticodon is checked against the codon, the ' +
    'bead is handed from the middle hook to the right one, and everything shifts one codon left. The joining is made ' +
    'by the large subunit\'s RNA and not by a protein, mapped atom by atom by Ramakrishnan, Yonath and Steitz by the ' +
    'year 2000. A cell\'s own ribosome puts on twenty beads a second, and at a stop signal no tRNA fits: a protein ' +
    'slips in, the chain is released and the two subunits let go.';

  static CONTROLS = [
    { type: 'button', id: 'rna', label: 'Point at the RNA' },
    { type: 'button', id: 'cycle', label: 'Run the cycle again' },
    { type: 'button', id: 'stop', label: 'Run to the stop signal' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rib = new Ribosome();
    this._folds = false;          // the RNA folds lit, the proteins greyed
    this._cyc = 0;                // cycles still to run on the beat that runs one
    this._walk = false;
    this._log = [];
    this._joinAge = -1;
    this._releasedAge = -1;
    this._nailAge = -1;
  }

  enter(stage) {
    // the walk belongs to the stop beat alone: a run started there must not be
    // still walking when the learner moves on, or a fast beat change strands it.
    this._walk = false;
    if (stage === S_SLOTS) { this._rib = new Ribosome(); this._cyc = 1; this._log = []; }
    if (stage === S_RNA) { this._rib = new Ribosome(); this._cyc = 1; this._log = []; this._joinAge = -1; }
    if (stage === S_STOP) { this._rib = new Ribosome(); this._walk = true; this._log = []; this._releasedAge = -1; }
    if (stage === S_NAILS) { this._rib = new Ribosome(); this._cyc = 0; this._log = []; this._nailAge = 0; }
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'rna') return this.stage !== S_PARTS;
    if (id === 'cycle') return this.stage !== S_SLOTS;
    if (id === 'stop') return this.stage !== S_STOP || this._releasedAge >= 0;
    return false;
  }

  isControlDisabled(id) {
    if (this._rib.busy) return true;
    if (id === 'stop') return this._walk || this._rib.done;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'rna') this._folds = !this._folds;
    else if (id === 'cycle') { this._rib = new Ribosome(); this._cyc = 1; this._log = []; }
    else if (id === 'stop') this._walk = true;
    this.requestUiUpdate?.();
  }

  // -- The model --------------------------------------------------------------------

  update(d) {
    const rib = this._rib;
    const running = this.stage === S_SLOTS || this.stage === S_RNA;
    if (running && this._cyc > 0 && !rib.busy && !rib.done) {
      if (!rib.slots[2]) rib.place(trnaFor(rib.aCodon), { x: 540, y: 40 }, true);
      else rib.shiftNow();
    }
    if (this.stage === S_STOP && this._walk && !rib.busy && !rib.done) {
      if (rib.stopped) { this._walk = false; rib.release(); }
      else rib.advance({ x: 540, y: 40 });
    }
    if (rib.busy) {
      const ev = rib.step(d);
      if (ev === 'checked-ok') this._log.push('the three letters pair');
      if (ev === 'joined') {
        this._log.push('the bead is handed across');
        if (this.stage === S_RNA) this._joinAge = 0;
      }
      if (ev === 'shifted') {
        this._log.push('one codon left');
        if (this._cyc > 0) this._cyc -= 1;
      }
      if (ev === 'released') {
        this._releasedAge = 0;
        this._log.push('the chain is let go');
        this.celebrate(W / 2, 250, 30);
      }
    }
    for (const k of ['_joinAge', '_releasedAge', '_nailAge']) {
      if (this[k] >= 0) { this[k] += d; if (this[k] > 6) this[k] = -1; }
    }
  }

  busy() {
    if (this.stage === S_SLOTS || this.stage === S_RNA) return this._cyc > 0 || this._rib.busy;
    if (this.stage === S_STOP) return this._walk || this._rib.busy;
    return this._rib.busy;
  }

  // -- The picture -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const rib = this._rib;
    const releasing = rib.released > 0 || this._releasedAge >= 0;
    drawMachine(ctx, c, {
      n: 3, split: rib.split, read: this._readSlot(), t,
      rna: this._folds || this.stage === S_RNA,
    });
    drawTape(ctx, c, { msg: rib.msg, read: rib.read, slip: rib.slip, n: 3, readSlot: this._readSlot() });
    if (!releasing) drawMachineState(ctx, c, rib, { t });
    this._drawLabels(ctx, c, t);
    this._drawBand(ctx, c, t);
    this._drawChrome(ctx, c, t);
  }

  _readSlot() {
    const rib = this._rib;
    return (rib.phase === 'check' || rib.phase === 'join' || rib.phase === 'shift') ? 2 : -1;
  }

  /** The names of the parts, one beat at a time. */
  _drawLabels(ctx, c, t) {
    const s = this.stage;
    if (s === S_PARTS) {
      chipBox(ctx, c, 'large subunit', 574, 104, 180, { bg: c.s5 });
      chipBox(ctx, c, 'joins the beads', 574, 136, 180, { bg: c.s5 });
      leader(ctx, 516, 104, 476, 128, mix(c.bgSurface, c.s5, 0.9));
      leader(ctx, 516, 136, 500, 152, mix(c.bgSurface, c.s5, 0.9));
      chipBox(ctx, c, 'small subunit', 92, 248, 172, { bg: c.s7 });
      chipBox(ctx, c, 'holds the tape', 92, 282, 172, { bg: c.s7 });
      leader(ctx, 180, 248, 148, 368, mix(c.bgSurface, c.s7, 0.9));
      leader(ctx, 180, 282, 168, 396, mix(c.bgSurface, c.s7, 0.9));
      const lit = this._folds;
      chipBox(ctx, c, 'mostly RNA', 582, 28, 170, {
        bg: lit ? c.accent : c.bgSurface, ink: lit ? c.bgDeep : c.label,
      });
      chipBox(ctx, c, 'proteins outside', 98, 28, 164, {
        bg: lit ? c.bgSurface : c.accent, ink: lit ? c.label : c.bgDeep,
      });
      leader(ctx, 520, 32, 496, 146, mix(c.bgSurface, c.s5, 0.85));
      leader(ctx, 92, 32, 166, 116, mix(c.bgSurface, c.s1, 0.85));
      return;
    }
    if (s === S_SLOTS) {
      for (let k = 0; k < 3; k++) {
        const x = LAY.slotX[k];
        chipBox(ctx, c, SLOT_TAGS[k], x, 54, 96, { bg: k === 1 ? c.good : c.accent });
        leader(ctx, x, 68, x, 98, mix(c.bgSurface, k === 1 ? c.good : c.accent, 0.85));
      }
      return;
    }
    if (s === S_RNA) {
      const p = popAt(this._joinAge, 0);
      chipBox(ctx, c, 'the peptide bond', 340, 54, 210, { bg: c.good, pop: p });
      leader(ctx, 340, 68, 392, 174, mix(c.bgSurface, c.good, 0.85));
      if (this._rib.bond >= 0) this._joinFlash(ctx, c, 400, 184, this._rib.bond);
      chipBox(ctx, c, 'made by RNA', 574, 104, 180, { bg: c.accent });
      chipBox(ctx, c, 'not by a protein', 574, 136, 180, { bg: c.s5 });
      leader(ctx, 520, 112, 470, 138, mix(c.bgSurface, c.accent, 0.85));
      return;
    }
    if (s === S_STOP) {
      const p = popAt(this._releasedAge, 0);
      chipBox(ctx, c, 'no tRNA fits', 460, 54, 180, { bg: c.warning, pop: p });
      leader(ctx, 460, 68, 460, 158, mix(c.bgSurface, c.warning, 0.85));
    }
    void t;
  }

  _drawBand(ctx, c, t) {
    const b = LAY.band;
    const s = this.stage;
    if (s === S_STOP) {
      drawReadout(ctx, c, b.x + 4, b.y, 200, b.h, 'a cell: beads a second', '20', { chip: c.accent });
      if (this._releasedAge >= 0) {
        this._row(ctx, c, b.x + 226, b.y + b.h / 2,
          [[`${this._rib.chain.length} beads, released`, c.good, null, popAt(this._releasedAge, 0), 260]]);
      } else {
        this._row(ctx, c, b.x + 226, b.y + b.h / 2, [['walking to the stop signal', c.s5, null, true, 260]]);
      }
      return;
    }
    let items;
    if (s === S_PARTS) {
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      items = [['folded RNA inside', c.s5, null, true, 180], ['a knot, not a helix', c.s1, null, true, 200],
        ['proteins outside', c.bgSurface, c.label, true, 190]];
    } else if (s === S_SLOTS) {
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      items = [['the cycle', c.accent, null, true, 130]];
      for (const line of this._log) items.push([line, c.bgSurface, c.label, true, 230]);
      if (!this._log.length) items.push(['watch one codon', c.bgSurface, c.labelMuted, true, 180]);
    } else if (s === S_RNA) {
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      items = [['Ramakrishnan', c.s5, null, true, 160], ['Yonath', c.s5, null, true, 100],
        ['Steitz', c.s5, null, true, 100], ['by 2000', c.good, null, true, 130]];
    } else {
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      NAILS.forEach(([text, w, row, tone], i) => {
        this._nail(ctx, c, b, text, w, row, i, c[tone], popAt(this._nailAge, i * 0.45));
      });
      return;
    }
    this._row(ctx, c, b.x + 20, b.y + b.h / 2, items);
    void t;
  }

  /** One nail chip, on its own row of the band. */
  _nail(ctx, c, b, text, w, row, idx, tone, pop) {
    if (!pop) return;
    let x = b.x + 20;
    for (let i = 0; i < idx; i++) if (NAILS[i][2] === row) x += NAILS[i][1] + 14;
    chipBox(ctx, c, text, x + w / 2, row ? b.y + b.h - 22 : b.y + 22, w, { bg: tone, pop });
  }

  /** A row of chips, each one starting where the last one ended. */
  _row(ctx, c, x0, y, items) {
    let x = x0;
    for (const [text, bg, ink, extra, w] of items) {
      if (!extra) continue;
      const r = chipBox(ctx, c, text, x + w / 2, y, w, { bg, ink: ink ?? c.bgDeep, pop: extra });
      x += r.w + 10;
    }
  }

  _drawChrome(ctx, c, t) {
    chipBox(ctx, c, TOPIC[this.stage], 340, 28, 130, { bg: c.bgSurface, ink: c.label });
    const rib = this._rib;
    let right = 'the machine', col = c.bgSurface, ink = c.label;
    if (rib.phase === 'check') { right = 'the check'; col = c.accent; ink = c.bgDeep; }
    if (rib.phase === 'join') { right = 'the join'; col = c.good; ink = c.bgDeep; }
    if (rib.phase === 'shift') { right = 'the shift'; col = c.s5; ink = c.bgDeep; }
    if (rib.stopped) { right = 'stop signal'; col = c.warning; ink = c.bgDeep; }
    if (this._releasedAge >= 0) { right = 'released'; col = c.good; ink = c.bgDeep; }
    const showState = right !== 'the machine' && this.stage !== S_PARTS && this.stage !== S_NAILS;
    if (showState) chipBox(ctx, c, right, 570, 28, 190, { bg: col, ink });
    void t;
  }

  /** The ring of light that flashes where the bond is made. */
  _joinFlash(ctx, c, x, y, age) {
    if (age > 0.6) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age / 0.6);
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 10 + age * 22, 0, Math.PI * 2);
    ctx.stroke();
    sparkle(ctx, x, y, 9, c.good);
    ctx.restore();
  }
}
