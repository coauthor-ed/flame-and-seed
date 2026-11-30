/**
 * RibosomeScene - blk-l06-04-02-s02 (observe). Load an mRNA, watch the small
 * subunit find AUG and the large one clamp on, place a charged tRNA against the
 * next codon, watch the check and the hand-over, shift one codon at a time to
 * the stop signal, and then run a hundred codons with one tRNA turned low.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens   - the Lens card: the subunits cut open at a million times, the tape
 *              as a strip, charged tRNAs placed by hand, the joining slowed a
 *              thousand times, and the hundred-codon run watched at half speed.
 *   1 Load   - the tape slides in, AUG lights up, the large subunit drops on and
 *              clamps, and a charged tRNA carrying methionine takes the middle
 *              slot.
 *   2 Place  - the next codon waits in the right-hand slot. Three charged tRNAs
 *              drift in; put the one whose anticodon pairs with it in the slot,
 *              watch the check, watch the bead handed across.
 *   3 Shift  - everything moves one codon left, the spent tRNA leaves from the
 *              left-hand slot, a new codon shows on the right. Walk the machine
 *              to the stop signal.
 *   4 Run    - at the stop signal no tRNA fits: a protein slips in, the chain is
 *              released and the two subunits let go. Then run a hundred codons
 *              with the supply of one tRNA turned low, and time it.
 *
 * Canvas: the machine shifts, beads cross between hooks and the chain grows;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  LAY, drawWall, chipBox, popAt, mix, rr,
  drawMachine, drawTape, drawMachineState, drawPool, drawReadout, drawSupplyTank,
  drawReleased, drawCard, hitPool, trnaFor, codonAt, Ribosome, MassRun, W,
} from './RibosomeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_LOAD = 1, S_PLACE = 2, S_SHIFT = 3, S_RUN = 4;

/** Seconds the loading sequence takes. */
const LOAD_S = 3.6;
/** How many presses of the shift button walk the machine to the stop signal. */
const WALK_TO_STOP = 2;

export class RibosomeScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A ribosome cut open: a small subunit holding the tape and a large one with three slots. The tape slides in, ' +
    'the small subunit finds the start sign AUG and the large subunit clamps on, and a charged tRNA carrying ' +
    'methionine takes the middle slot. Three charged tRNAs drift in; the one whose three letters pair with the next ' +
    'codon is placed in the right-hand slot, the check passes, and the bead on the middle hook is handed across by a ' +
    'peptide bond. Everything then shifts one codon left, the spent tRNA leaves, and the machine walks to the stop ' +
    'signal, where no tRNA fits: a protein slips in, the chain of three beads is released and the subunits let go. ' +
    'Finally a hundred codons are run, watched at half speed: ten beads a second with every tRNA in stock, and ' +
    'about five a second, taking nineteen and a half seconds, with the supply of one tRNA turned low. A cell does ' +
    'twenty a second.';

  static CONTROLS = [
    { type: 'button', id: 'place', label: 'Place the tRNA' },
    { type: 'button', id: 'shift', label: 'Shift one codon' },
    { type: 'button', id: 'torun', label: 'Run to the stop' },
    { type: 'select', id: 'supply', label: 'tRNA-Ala supply:', options: [
      { value: 'full', label: 'in stock' },
      { value: 'low', label: 'turned low' },
    ] },
    { type: 'button', id: 'run', label: 'Run 100 codons' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rib = new Ribosome();
    this._loadT = 0;
    this._pool = [trnaFor('UUC'), trnaFor('GCU'), trnaFor('AUG')];
    this._used = [false, false, false];
    this._shifts = 0;
    this._walk = false;
    this._massOn = false;
    this._supply = 'full';
    this._run = new MassRun();
    this._long = null;
    this._shownRate = 0;
    this._rateAt = 0;
    this._badAge = -1;          // the tRNA the learner chose did not pair
    this._joinedAge = -1;       // the bead was handed across
    this._released = false;      // the chain has been let go
    this._releasedAge = -1;     // and when
    this._verdictAge = -1;      // the hundred-codon run finished
    this._verdict = '';
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 19, y - 13, 38, 26, 8);
          g.fillStyle = mix(c.bgSurface, c.s5, 0.55); g.fill();
          g.beginPath(); g.arc(x, y + 3, 7, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgDeep, c.s5, 0.35); g.fill();
        },
        text: 'the subunits, cut open',
        sub: 'a real one is a dense knot of RNA',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 20, y - 7, 40, 14, 6);
          g.fillStyle = mix(c.bgSurface, c.s3, 0.5); g.fill();
        },
        text: 'the tape, drawn as a strip',
        sub: 'you place the charged tRNAs yourself',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.warning; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y); g.lineTo(x, y - 9);
          g.moveTo(x, y); g.lineTo(x + 7, y + 4);
          g.stroke();
        },
        text: 'the joining, 1000x slower',
        sub: 'in a cell: a thousandth of a second',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 19, y - 13, 38, 26, 8);
          g.fillStyle = mix(c.bgSurface, c.s5, 0.55); g.fill();
          rr(g, x - 15, y - 9, 16, 18, 5);
          g.fillStyle = c.accent; g.fill();
        },
        text: 'the long run, at half speed',
        sub: 'a cell does twenty a second',
      },
    ];
  }

  enter(stage) {
    if (stage === S_LOAD) { this._loadT = 0; this._rib = new Ribosome(); }
    if (stage === S_PLACE) {
      this._rib = new Ribosome();
      this._used = [false, false, false];
      this._badAge = -1;
    }
    if (stage === S_SHIFT) { this._shifts = 0; }
    if (stage === S_RUN) {
      this._walk = false;
      this._massOn = false;
      this._run = new MassRun();
      this._shownRate = 0;
      this._released = false;
      this._releasedAge = -1;
      this._verdictAge = -1;
      this._verdict = '';
    }
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    if (id === 'place') return s !== S_PLACE || !this._canPlace();
    if (id === 'shift') return !(s === S_PLACE || s === S_SHIFT) || !this._rib.armed;
    if (id === 'torun') return s !== S_RUN || this._released;
    if (id === 'supply' || id === 'run') return s !== S_RUN || !this._released;
    return false;
  }

  isControlDisabled(id) {
    if (this._rib.busy) return true;
    if (id === 'shift') return this.stage === S_SHIFT && this._shifts >= WALK_TO_STOP;
    if (id === 'torun') return this._walk || this._rib.done;
    if (id === 'run') return this._run.busy;
    return false;
  }

  getControlValue(id) { return id === 'supply' ? this._supply : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'place') { if (this._canPlace()) this._place(1); }
    else if (id === 'shift') this._shift();
    else if (id === 'torun') this._walk = true;
    else if (id === 'supply') {
      this._supply = value;
      this._run.reset();
      this._massOn = false;
      this._verdictAge = -1;
    } else if (id === 'run') {
      this._run.start(this._supply === 'low');
      this._massOn = true;
      this._shownRate = 0;
      this._rateAt = this.clock;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_PLACE || !this._canPlace()) return;
    const i = hitPool(p);
    if (i >= 0) this._place(i);
  }

  // -- What the learner does --------------------------------------------------------

  _canPlace() {
    const rib = this._rib;
    return rib.phase === 'idle' && !rib.stopped && !rib.done && !this._used[1];
  }

  _place(i) {
    if (i < 0 || i > 2 || this._used[i]) return;
    this._rib.place(this._pool[i], { x: LAY.poolX[i], y: LAY.poolY + 18 });
  }

  _shift() {
    if (this._rib.busy) return;
    if (this.stage === S_SHIFT && this._shifts >= WALK_TO_STOP) return;
    this._rib.advance({ x: 700, y: 300 });
  }

  // -- The model --------------------------------------------------------------------

  update(d) {
    const rib = this._rib;
    if (this.stage === S_LOAD && this._loadT < LOAD_S) this._loadT = Math.min(LOAD_S, this._loadT + d);
    if (this.stage === S_RUN && this._walk && !rib.busy && !rib.done) {
      if (rib.stopped) { this._walk = false; rib.release(); }
      else rib.advance({ x: 700, y: 300 });
    }
    if (rib.busy) {
      const ev = rib.step(d);
      if (ev === 'rejected') this._badAge = 0;
      if (ev === 'joined') {
        this._joinedAge = 0;
        this._used = [true, this._used[1], this._used[2]];
        if (this._used[1]) this._used[1] = true;
      }
      if (ev === 'shifted' && this.stage === S_SHIFT) this._shifts += 1;
      if (ev === 'released') {
        this._released = true;
        this._releasedAge = 0;
        this.celebrate(W / 2, 250, 30);
      }
    }
    if (this._massOn && this._run.busy) {
      if (this._run.step(d)) {
        this._verdictAge = 0;
        this._verdict = `100 beads in ${this._run.t.toFixed(1)} s`;
      }
      if (this.clock - this._rateAt > 1) {
        this._rateAt = this.clock;
        this._shownRate = this._run.rate;
      }
    }
    for (const k of ['_badAge', '_joinedAge', '_releasedAge', '_verdictAge']) {
      if (this[k] >= 0) { this[k] += d; if (this[k] > 4) this[k] = -1; }
    }
  }

  busy() {
    if (this.stage === S_LOAD && this._loadT < LOAD_S) return true;
    if (this.stage === S_RUN && (this._walk || this._massOn || this._run.busy)) return true;
    return this._rib.busy;
  }

  // -- The picture -------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const rib = this._rib;
    const loading = this.stage === S_LOAD;
    const u = loading ? this._loadT / LOAD_S : 1;
    // the large subunit drops on and clamps, and the first tRNA takes its slot
    const clamp = loading ? clampU(u) : 1;
    const seat = loading ? seatU(u) : 1;
    const releasing = !this._massOn && (rib.released > 0 || this._releasedAge >= 0);

    drawMachine(ctx, c, {
      n: 3, split: rib.split, read: this._readSlot(), capLift: (1 - clamp) * -170,
    });
    const view = this._view();
    drawTape(ctx, c, {
      msg: view.msg, read: view.read, slip: view.slip, n: 3,
      readSlot: this._readSlot(), slideIn: loading ? Math.min(1, u / 0.22) : 1,
      ringAt: loading && u > 0.22 && u < 0.45 ? 1 : -1,
      ringCol: c.warning,
    });
    if (!releasing) {
      drawMachineState(ctx, c, view, {
        t, seat: loading ? seat : 1,
        codes: this._massOn ? this._run.beads : view.chain,
        holdBeads: this._massOn,
      });
    }

    if (this._massOn) this._drawRun(ctx, c, t);
    else if (releasing) this._drawReleased(ctx, c, t);
    else this._drawPool(ctx, c, t);
    this._drawChips(ctx, c, t);
  }

  /** The machine on screen: the guided one, or the long run's own. */
  _view() {
    if (!this._massOn) return this._rib;
    if (!this._long) this._long = new Ribosome(this._run.codons.join(''));
    const v = this._long;
    v.read = Math.max(1, this._run.made);
    v.slots[0] = null;
    v.slots[1] = trnaFor(codonAt(v.msg, v.read - 1));
    v.slots[2] = this._run.stall > 0 ? trnaFor(codonAt(v.msg, v.read)) : null;
    v.checked = null;
    return v;
  }

  _readSlot() {
    const rib = this._view();
    return (rib.phase === 'check' || rib.phase === 'join' || rib.phase === 'shift') ? 2 : -1;
  }

  _drawPool(ctx, c, t) {
    const rib = this._rib;
    drawPool(ctx, c, { tris: this._pool, used: this._used, t });
    if (this.stage === S_PLACE && this._canPlace()) {
      chipBox(ctx, c, `which pairs with ${rib.aCodon}?`, 500, 472, 230, { bg: c.accent });
    } else if (this.stage === S_SHIFT) {
      chipBox(ctx, c, `${this._shifts} of ${WALK_TO_STOP} shifts`, 500, 472, 230, { bg: c.s5 });
    } else {
      chipBox(ctx, c, 'A pairs with U', 500, 460, 180, { bg: c.bgSurface, ink: c.label });
      chipBox(ctx, c, 'C pairs with G', 500, 494, 180, { bg: c.bgSurface, ink: c.label });
    }
  }

  _drawReleased(ctx, c, t) {
    const rib = this._rib;
    const b = LAY.band;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    chipBox(ctx, c, 'what came out', 110, b.y + 24, 170, { bg: c.bgSurface, ink: c.label, size: 14 });
    drawReleased(ctx, c, { x: 190, y: b.y + 48, r: 24, t, u: Math.max(0.1, rib.released) });
    chipBox(ctx, c, `${rib.chain.length} beads, one chain`, 460, b.y + 48, 280, {
      bg: c.good, size: 16, pop: popAt(this._releasedAge, 0),
    });
  }

  _drawRun(ctx, c, t) {
    const b = LAY.band;
    const run = this._run;
    drawReadout(ctx, c, 24, b.y, 150, b.h, 'beads', String(run.made), { chip: c.s5 });
    drawReadout(ctx, c, 184, b.y, 170, b.h, 'tRNAs waited for', String(run.waits), { chip: c.warning });
    drawReadout(ctx, c, 364, b.y, 150, b.h, 'beads a second', this._shownRate.toFixed(1), { chip: c.accent });
    drawSupplyTank(ctx, c, 578, b.y + b.h / 2, {
      low: this._supply === 'low', filled: this._supply === 'low' ? 1 : 6, of: 6,
    });
    chipBox(ctx, c, this._supply === 'low' ? 'tRNA-Ala: low' : 'tRNA-Ala: in stock', 592, b.y + 12, 150, {
      bg: this._supply === 'low' ? c.warning : c.good, size: 14,
    });
    if (run.waiting >= 0) {
      chipBox(ctx, c, 'waiting for tRNA-Ala', 330, 54, 250, {
        bg: c.warning, pop: { scale: 1 + 0.05 * Math.sin(t * 6), alpha: 1 },
      });
    }
  }

  _drawChips(ctx, c, t) {
    const rib = this._rib;
    const s = this.stage;
    let left = 'the machine', col = c.s5;
    if (s === S_PLACE) { left = 'place a tRNA'; col = c.accent; }
    if (s === S_SHIFT) { left = 'shift one codon'; col = c.s5; }
    if (s === S_RUN) { left = this._massOn ? 'a hundred codons' : 'to the stop signal'; col = c.good; }
    let right = 'idle', rcol = c.bgSurface;
    if (rib.phase === 'fly') { right = 'arriving'; rcol = c.s2; }
    if (rib.phase === 'check') { right = 'the check'; rcol = c.accent; }
    if (rib.phase === 'join') { right = 'the join'; rcol = c.s2; }
    if (rib.phase === 'shift') { right = 'the shift'; rcol = c.s5; }
    if (rib.stopped) { right = 'stop signal'; rcol = c.warning; }
    if (this._massOn) { right = this._run.done ? 'a hundred beads' : 'running'; rcol = this._run.done ? c.good : c.accent; }
    if (this._released && !this._massOn) { right = 'chain released'; rcol = c.good; }
    chipBox(ctx, c, left, 100, 28, 200, { bg: col });
    chipBox(ctx, c, right, 570, 28, 190, { bg: rcol, ink: rcol === c.bgSurface ? c.label : c.bgDeep });

    if (s === S_LENS) return;
    if (s === S_LOAD) {
      const u = this._loadT / LOAD_S;
      const what = u < 0.22 ? 'the tape slides in' : u < 0.45 ? 'it reads AUG'
        : u < 0.72 ? 'the large subunit clamps' : 'methionine takes the slot';
      chipBox(ctx, c, what, 330, 54, 250, { bg: c.s7 });
      return;
    }
    if (s === S_PLACE) {
      if (this._canPlace()) {
        chipBox(ctx, c, 'tap the tRNA that pairs', 330, 54, 250, { bg: c.accent, pop: pulse(t) });
      } else if (rib.busy) {
        chipBox(ctx, c, 'watch the check', 330, 54, 250, { bg: c.accent });
      } else {
        chipBox(ctx, c, 'the bead has crossed', 330, 54, 250, { bg: c.good, pop: popAt(this._joinedAge, 0) });
      }
      return;
    }
    if (s === S_SHIFT) {
      if (rib.stopped) chipBox(ctx, c, 'no tRNA fits', 330, 54, 250, { bg: c.warning });
      else if (rib.busy) chipBox(ctx, c, 'one codon at a time', 330, 54, 250, { bg: c.s5 });
      else chipBox(ctx, c, 'shift again', 330, 54, 250, { bg: c.accent, pop: pulse(t) });
      return;
    }
    if (!this._released) chipBox(ctx, c, 'to the stop signal', 330, 54, 250, { bg: c.s5 });
    else if (this._verdictAge >= 0) chipBox(ctx, c, this._verdict, 330, 54, 250, { bg: c.good, pop: popAt(this._verdictAge, 0) });
    else if (this._massOn) chipBox(ctx, c, this._supply === 'low' ? 'one tRNA turned low' : 'every tRNA in stock', 330, 54, 250, { bg: c.accent });
    else chipBox(ctx, c, 'then run a hundred', 330, 54, 250, { bg: c.accent, pop: pulse(t) });
  }
}

/** A chip that breathes, to say "this is the thing to do". */
function pulse(t) {
  return { scale: 1 + 0.05 * Math.sin(t * 5), alpha: 1 };
}

/** The large subunit's drop: it is most of the way down by half of the load. */
function clampU(u) {
  return Math.max(0, Math.min(1, (u - 0.42) / 0.28));
}
/** The first tRNA settling into the middle slot, over the last of the load. */
function seatU(u) {
  return Math.max(0, Math.min(1, (u - 0.7) / 0.3));
}

