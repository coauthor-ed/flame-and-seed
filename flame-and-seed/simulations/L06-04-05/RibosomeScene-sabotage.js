/**
 * RibosomeScene-sabotage - blk-l06-04-05-s02 (observe) and blk-l06-04-05-s03
 * (what-if). Three sabotages of one machine: a tRNA charged with the wrong bead,
 * a letter cut out of the message, and a wedge that fills a slot. The learner
 * runs each one and reads what the cell gets.
 *
 * Beats (the s02 observe slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - the Lens card: both ribosomes drawn as they are, the antibiotic
 *              drawn as a wedge, charging errors forced by hand.
 *   1 Charge - force alanine onto the lysine tRNA, feed it, and watch the
 *              ribosome check the pairing and be satisfied. Alanine goes into
 *              the chain where lysine belonged.
 *   2 Frame  - cut one letter out of the message and run, then cut three and run.
 *              The record holds both chains against the chain as written.
 *   3 Jam    - drop the wedge into the bacterial ribosome and run, then into the
 *              human one and run. One cell gets no chain at all; the other does.
 *
 * Beats (the s03 what-if slide's three STEP blocks, splitSteps() counts 3):
 *   4 Setup  - the three sabotages as three cards, each a question mark, and a
 *              "predict first" chip. No controls: the learner commits first.
 *   5 Run    - the dial: the ribosome checks the bead OFF (as it is) or ON (a
 *              world where it does). Turn it, pick a sabotage, run it, and mark
 *              every result against what was really measured.
 *   6 Nails  - the last result stays on the bench, and the takeaway chips pop.
 *
 * Canvas: the message threading through the two subunits, the clover leaf
 * docking, the check snapping shut, the bead flying to the chain, the wedge
 * falling into a slot and a cell's face going wrong. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, outBack, alpha, drawCard, W } from '../shared/StoryKit.js';
import {
  Saboteur, L, J, CUT_AT, WRONG_ROW, WRONG_BEAD, RIGHT_BEAD, REAL_ERRORS,
  BACT_S, HUMAN_S, writtenBeads, tone,
  drawBench, drawStrip, drawRibosome, drawTrna, drawWedge, drawBottle, drawChainRow,
  drawCheckCard, drawRecord, drawCell, drawTick, drawSabotageCard, drawKabir,
  iconWrongBead, iconCut, iconWedge, slotX, ribXFor, stripHit, codonNameAt,
} from './SabotageKit.js';

const S_LENS = 0, S_CHARGE = 1, S_FRAME = 2, S_JAM = 3;
const W_SETUP = 4, W_RUN = 5, W_NAILS = 6;

const TARGETS = [
  { value: 'bacterium', label: 'bacterium' },
  { value: 'human', label: 'human' },
];
const PICKS = [
  { value: 'wrong', label: 'wrong bead', short: 'wrong' },
  { value: 'one', label: 'one letter', short: '1 letter' },
  { value: 'three', label: 'three letters', short: '3 letters' },
  { value: 'jam', label: 'the wedge', short: 'wedge' },
];

/**
 * Where the wedge sits on a cell's ribosome in the jamming beat. It fills the
 * bacterial A slot; the human slot will not take it, so there it is held clear of
 * the mouth and tilted. A tilt on its own is not a contrast: with the molecule
 * drawn in the slot in both cells, the picture says the opposite of the note
 * under it, and the whole bacterium-against-human contrast rests on one word of
 * text. Mirrors what RibosomeScene-sabotage-labelled does in its shape beat.
 */
function _wedgeSeat(cx, fits) {
  const x = cx + 48 * J.ribS;
  const y = J.ribY + 50 * J.ribS - 10;
  return fits
    ? { x, y, s: 0.62, rot: 0 }
    : { x: x + 44, y: y - 6, s: 0.62, rot: -0.6 };
}

/** The last beat's four takeaways, one for each clause of the bold line. */
const NAILS = [
  { text: 'the bead is never checked', col: 'warning' },
  { text: '1 letter: frame lost', col: 'warning' },
  { text: '3 letters: frame kept', col: 'good' },
  { text: 'their slot, not ours', col: 'good' },
];

/** What was really measured, sabotage by sabotage: the line a result is marked
 *  against when the dial is turned away from the world we live in. */
const REAL = {
  wrong: 'real: the bead goes in anyway',
  one: 'real: the frame shifts, the chain stops',
  three: 'real: 1 bead missing, frame kept',
  jam: 'real: only the bacterium seizes',
};

export class RibosomeSceneSabotage extends StoryScene {
  static CONTINUOUS = false;   // a run, a wedge falling, a verdict popping: see busy()
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_CHARGE, dwellMs: null }],
    [{ idx: S_FRAME, dwellMs: null }],
    [{ idx: S_JAM, dwellMs: null }],
  ];
  /** The same scene also plays the s03 what-if, whose slide has three beats. */
  static BEAT_MAPS = {
    4: [
      [{ idx: S_LENS, dwellMs: null }],
      [{ idx: S_CHARGE, dwellMs: null }],
      [{ idx: S_FRAME, dwellMs: null }],
      [{ idx: S_JAM, dwellMs: null }],
    ],
    3: [
      [{ idx: W_SETUP, dwellMs: null }],
      [{ idx: W_RUN, dwellMs: null }],
      [{ idx: W_NAILS, dwellMs: null }],
    ],
  };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A message of eighteen letters is threaded through a ribosome drawn as two subunits with three slots, ' +
    'with a card beside it showing the codon above the anticodon and the bead the ribosome never looks at. ' +
    'Force alanine onto the lysine tRNA and run: the pairing is right, the ribosome is satisfied, and the ' +
    'chain comes out with alanine where lysine belonged. Cut one letter and run: the frame shifts, two beads ' +
    'are wrong and the chain stops after three. Cut three letters and run: one bead is missing and the rest ' +
    'are correct. Drop the wedge into a bacterial ribosome and run: it seizes and the cell gets no chain. ' +
    'Drop the same wedge into a human ribosome and run: it does not fit, and the cell carries on.';

  static CONTROLS = [
    { type: 'button', id: 'wrong', label: 'Force the wrong bead' },
    { type: 'button', id: 'one', label: 'Cut one letter' },
    { type: 'button', id: 'three', label: 'Cut three letters' },
    { type: 'button', id: 'undo', label: 'Put the letters back' },
    { type: 'select', id: 'target', label: 'Ribosome:', options: TARGETS },
    { type: 'button', id: 'jam', label: 'Add the jamming molecule' },
    { type: 'button', id: 'run', label: 'Run the ribosome' },
    { type: 'button', id: 'off', label: 'The ribosome checks the bead: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'The ribosome checks the bead: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'select', id: 'pick', label: 'Sabotage:', options: PICKS },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new Saboteur();
    this._mode = 'off';          // the what-if dial, which the host highlights
    this._dialled = false;
    this._pick = 'wrong';
    this._forced = false;        // the wrong bead is on the tRNA
    this._wedged = {};           // which ribosomes the wedge is already in
    this._wedge = -1;            // the cell the wedge is falling into now
    this._wedgeT = -1;           // seconds since it fell
    this._seen = {};             // what has been run on this beat
    this._lines = [];
    this._found = -1;            // seconds since the celebration
  }

  lensRows() {
    const c = this.colors;
    return [
      {
        icon: (g, x, y) => {
          for (const [dx, r] of [[-8, 11], [9, 13]]) {
            g.beginPath();
            g.ellipse(x + dx, y, r, r * 0.7, 0, 0, Math.PI * 2);
            g.fillStyle = dx < 0 ? alpha(c.s5, 0.55) : c.s5;
            g.fill();
          }
        },
        text: 'both ribosomes drawn as they are',
        sub: 'the human one is a little bigger',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 14, y - 6);
          g.lineTo(x + 14, y - 6);
          g.lineTo(x + 6, y + 8);
          g.lineTo(x - 6, y + 8);
          g.closePath();
          g.fillStyle = c.wood;
          g.fill();
        },
        text: 'the jamming molecule is real',
        sub: 'an antibiotic, drawn as a wedge',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 11, 0, Math.PI * 2);
          g.fillStyle = c.warning;
          g.fill();
          g.strokeStyle = c.bgDeep;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x - 5, y - 5);
          g.lineTo(x + 5, y + 5);
          g.moveTo(x + 5, y - 5);
          g.lineTo(x - 5, y + 5);
          g.stroke();
        },
        text: 'charging errors forced by you',
        sub: `real enzymes: ${REAL_ERRORS}`,
      },
    ];
  }

  // -- Beats -----------------------------------------------------------------

  enter(stage) {
    const app = this._app;
    this._found = -1;
    this._lines = [];
    this._wedged = {};
    this._wedge = -1;
    this._wedgeT = -1;
    this._forced = false;
    this._seen = {};
    switch (stage) {
      case S_LENS:
        app.reset();
        break;
      case S_CHARGE:
        app.arm('wrong');
        break;
      case S_FRAME:
        app.arm(null);
        app.cut(0, CUT_AT);
        break;
      case S_JAM:
        app.arm('jam');
        app.setTarget('bacterium');
        break;
      case W_SETUP:
        app.reset();
        this._mode = 'off';
        this._dialled = false;
        this._pick = 'wrong';
        break;
      case W_RUN:
        app.arm(this._pick);
        this._mode = 'off';
        this._dialled = false;
        break;
      case W_NAILS:
        // a fresh mount has no result to keep on screen, so the last sabotage is
        // put straight to its end state: the nails always have a chain in front
        app.setLookAtBead(this._mode === 'on');
        app.settle(this._lastPick ?? 'wrong');
        this._seen = { ...(this._lastSeen ?? {}) };
        this._found = 0;
        break;
      default:
        break;
    }
  }

  // -- Controls --------------------------------------------------------------

  isControlHidden(id) {
    switch (this.stage) {
      case S_CHARGE:
        return id !== 'wrong' && id !== 'run';
      case S_FRAME:
        return id !== 'one' && id !== 'three' && id !== 'undo' && id !== 'run';
      case S_JAM:
        return id !== 'target' && id !== 'jam' && id !== 'run';
      case W_RUN:
        // the wedge needs a cell to go into and a way in, exactly as the
        // jamming beat does: the pick asks what breaks, and the wedge is one of
        // the things it can break
        return id !== 'off' && id !== 'on' && id !== 'pick' && id !== 'run'
          && id !== 'target' && id !== 'jam';
      default:
        return true;
    }
  }

  isControlDisabled(id) {
    if (this._app.busy) return true;
    if (id === 'jam') return !!this._wedged[this._app.target];
    if (id === 'undo') return this._app.cutN === 0;
    if (id === 'wrong') return this._forced;
    if (id === 'run') return !this._canRun();
    return false;
  }

  getControlValue(id) {
    if (id === 'target') return this._app.target;
    if (id === 'pick') return this._pick;
    return undefined;
  }

  _canRun() {
    if (this._app.busy) return false;
    if (this.stage === S_CHARGE) return this._forced;
    if (this.stage === S_FRAME) return this._app.cutN > 0;
    if (this.stage === S_JAM) return !!this._wedged[this._app.target];
    // the wedge cannot run until it is in a cell, and "their slot, not ours" is
    // only earned once it has been tried on both
    if (this.stage === W_RUN) {
      return this._dialled && (this._pick !== 'jam' || !!this._wedged[this._app.target]);
    }
    return false;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    switch (id) {
      case 'wrong':
        this._forced = true;
        this._app.forced = true;
        break;
      case 'one':
        this._cut(1, this._app.cutN ? this._app.cutAt : CUT_AT);
        break;
      case 'three':
        this._cut(3, this._app.cutN ? this._app.cutAt : CUT_AT);
        break;
      case 'undo':
        this._cut(0, CUT_AT);
        break;
      case 'target':
        this._app.setTarget(value);
        break;
      case 'jam':
        this._wedged[this._app.target] = true;
        this._wedge = this._app.target === 'bacterium' ? 0 : 1;
        this._wedgeT = 0;
        break;
      case 'run':
        if (this._canRun()) this._app.run();
        break;
      case 'off':
      case 'on':
        this._mode = id;
        this._dialled = true;
        this._app.setLookAtBead(id === 'on');
        this._app.forced = this._forced;
        break;
      case 'pick':
        if (PICKS.some((p) => p.value === value)) {
          this._pick = value;
          this._app.arm(value);
          this._forced = value === 'wrong';
          this._app.forced = this._forced;
        }
        break;
      default:
        break;
    }
    this.requestUiUpdate?.();
  }

  /**
   * Cut the message. The record keeps the runs already made: that comparison is
   * the whole point of the beat, so a new cut must not wipe it.
   */
  _cut(n, at) {
    this._app.arm(null);
    this._app.cut(n, n ? at : CUT_AT);
  }

  // -- Pointer ---------------------------------------------------------------

  pointerUp(p) {
    if (this._app.busy) return;
    if (this.stage === S_FRAME) {
      const j = stripHit(p);
      if (j >= 0) {
        this._cut(1, j);
        this.requestUiUpdate?.();
      }
      return;
    }
    if (this.stage === S_JAM) {
      if (p.y < 145) {
        if (!this._wedged[this._app.target]) {
          this._wedged[this._app.target] = true;
          this._wedge = this._app.target === 'bacterium' ? 0 : 1;
          this._wedgeT = 0;
        }
        this.requestUiUpdate?.();
        return;
      }
      for (let k = 0; k < 2; k++) {
        const b = J.cards[k];
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          this._app.setTarget(k === 0 ? 'bacterium' : 'human');
          this.requestUiUpdate?.();
          return;
        }
      }
    }
  }

  // -- Frame -----------------------------------------------------------------

  update(d) {
    if (this._app.step(d) === 'stop') this._logRun();
    if (this._wedgeT >= 0) {
      this._wedgeT = Math.min(1.4, this._wedgeT + d);
      if (this._wedgeT >= 1.2) {
        this._wedge = -1;
        this._wedgeT = -1;
      }
    }
    if (this._found >= 0 && this._found < 1.8) this._found += d;
  }

  /** What a finished run puts on the log card, and whether the beat is done. */
  _logRun() {
    const app = this._app;
    if (!app.done) return;
    const tag = this._tag();
    const tally = app.tally();
    this._seen[tag] = {
      tally,
      beads: app.beads.map((b) => ({ code: b.code, wrong: b.wrong })),
      jammed: app.jammed,
    };
    this._lines = this._lines.filter((l) => l.tag !== tag);
    this._lines.push(this._line(tag));
    this._lines = this._lines.slice(-3);
    this._lastSeen = { ...this._seen };
    this._lastPick = this.stage === W_RUN ? this._pick : tag;
    if (this._beatDone() && this._found < 0) {
      this._found = 0;
      this.celebrate(...this._confetti());
    }
    this.requestUiUpdate?.();
  }

  _tag() {
    if (this.stage === S_CHARGE) return 'wrong';
    if (this.stage === S_FRAME) return this._app.cutN === 3 ? 'three' : 'one';
    if (this.stage === S_JAM) return this._app.target;
    // the wedge run is recorded against the cell it was tried in, the same two
    // keys the jamming beat uses, so a mark survives switching the pick
    if (this.stage === W_RUN && this._pick === 'jam') return this._app.target;
    return this._pick;
  }

  /** One line for the log card: what this run showed, in four words or fewer. */
  _line(tag) {
    const c = this.colors;
    const same = tag !== 'wrong' || this._matches(tag);
    const tone_ = (n) => tone(c, n);
    switch (tag) {
      case 'wrong':
        return { tag, text: same ? 'ribosome satisfied' : REAL.wrong, col: tone_(same ? 'warning' : 'bad') };
      case 'one':
        return { tag, text: '1 cut: frame lost', col: tone_('warning') };
      case 'three':
        return { tag, text: '3 cut: frame kept', col: tone_('good') };
      case 'bacterium':
        return { tag, text: 'bacterium: no chain', col: tone_('bad') };
      case 'human':
        return { tag, text: 'human: chain made', col: tone_('good') };
      default:
        return { tag, text: same ? 'as measured' : REAL[tag], col: tone_(same ? 'good' : 'bad') };
    }
  }

  _beatDone() {
    if (this.stage === S_CHARGE) return true;
    if (this.stage === S_FRAME) return !!(this._seen.one && this._seen.three);
    if (this.stage === S_JAM) return !!(this._seen.bacterium && this._seen.human);
    if (this.stage === W_RUN) {
      // the wedge counts once it has been run on both cells: one cell seizing
      // on its own would not show whose slot it was
      return PICKS.every((p) => (p.value === 'jam'
        ? !!(this._seen.bacterium && this._seen.human)
        : !!this._seen[p.value]));
    }
    return false;
  }

  _confetti() {
    if (this.stage === S_JAM) return [W / 2, 250];
    if (this.stage === S_FRAME) return [W / 2, L.chain.y];
    return [slotX(ribXFor(Math.max(0, this._app.i)), 2), L.strip.y - 96];
  }

  busy() {
    return this._app.busy
      || (this._wedgeT >= 0 && this._wedgeT < 0.8)
      || (this._found >= 0 && this._found < 1.8);
  }

  // -- Drawing ---------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    if (this.stage === S_LENS) {
      // the Lens card covers the middle of the bench, so only the corners of the
      // story are set out behind it: a bacterium, the medicine, a human cell
      drawCell(ctx, c, { x: 84, y: 430, kind: 'bacterium', mood: 'ok', s: 0.56 });
      drawBottle(ctx, c, { x: 340, y: 434, tipped: false });
      drawCell(ctx, c, { x: 596, y: 430, kind: 'human', mood: 'ok', s: 0.56 });
      return;
    }
    if (this.stage === W_SETUP) {
      this._drawSetup(ctx, c, t);
      return;
    }
    if (this.stage === S_JAM) {
      this._drawJam(ctx, c, t);
      return;
    }
    this._drawMachine(ctx, c, t);
    if (this.stage === W_NAILS) this._drawNails(ctx, c, t);
    else this._drawChips(ctx, c, t);
  }

  /** The bench: the machine, the message through it, the chain, and the cards. */
  _drawMachine(ctx, c, t) {
    const app = this._app;
    // the machine first, then the message threaded through it, then what rides
    // in the slot: that order is the only one where the letters stay readable
    this._drawRibosome(ctx, c);
    drawStrip(ctx, c, { app, focus: this._focus() });
    this._drawLoaded(ctx, c);
    this._drawWedgeHere(ctx, c);
    this._drawChain(ctx, c);
    drawCheckCard(ctx, c, this._check(c));
    if (this.stage === W_NAILS) {
      drawRecord(ctx, c, {});
      return;
    }
    drawRecord(ctx, c, {
      want: writtenBeads(),
      tally: app.beads.length ? app.tally() : null,
      chain: app.beads.length,
      lines: this._lines,
    });
  }

  /** The chain on the bench, and the empty sockets it will be made in. */
  _drawChain(ctx, c) {
    const app = this._app;
    const n = app.beads.length;
    if (!n) {
      for (let i = 0; i < 5; i++) {
        const x = L.chain.x + i * L.chain.pitch;
        ctx.save();
        ctx.strokeStyle = alpha(c.s4, 0.4);
        ctx.lineWidth = 2.5;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.arc(x, L.chain.y, L.chain.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }
    drawChainRow(ctx, c, {
      x: L.chain.x, y: L.chain.y, r: L.chain.r, pitch: L.chain.pitch, beads: app.beads,
    });
  }

  /** Where the ribosome stands, and the row of the chain it is reading. */
  _row() {
    const app = this._app;
    const k = app.i >= 0 ? app.at : this._focus();
    return { k, row: app.rows[k], ribX: ribXFor(k) };
  }

  _drawRibosome(ctx, c) {
    const app = this._app;
    const { ribX } = this._row();
    drawRibosome(ctx, c, {
      x: ribX,
      s: 1,
      jam: app.jammed,
      mood: app.jammed ? 'oops' : app.busy ? 'think' : 'ok',
    });
  }

  /** The clover leaf in the A slot, the check snapping, the tunnel to the chain. */
  _drawLoaded(ctx, c) {
    const app = this._app;
    const { row, ribX } = this._row();
    if (!row) return;
    const bead = app.beadFor(this._row().k);
    let tx = slotX(ribX, 2);
    if (app.phase === 'dock') tx += 96 * (1 - outBack(app.u));
    else if (app.phase === 'shift') tx -= 58 * app.u;
    else if (app.phase === 'stop') tx -= 58;
    if (app.phase !== 'stop' && !this._wedgedHere()) {
      drawTrna(ctx, c, {
        x: tx,
        y: L.strip.y,
        anti: row.anti,
        antiPitch: L.strip.pitch,
        bead: bead ? bead.code : null,
        wrong: !!(bead && bead.wrong),
      });
    }
    if (app.phase === 'check') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, app.u * 2.2);
      ctx.strokeStyle = c.good;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const x = tx - L.strip.pitch + i * L.strip.pitch;
        ctx.beginPath();
        ctx.moveTo(x, L.strip.y + 19);
        ctx.lineTo(x, L.strip.y + 32);
        ctx.stroke();
      }
      ctx.restore();
      if (app.u > 0.3) drawTick(ctx, c, tx + 62, L.strip.y - 34, true, 12);
    }
    // the tunnel the finished chain leaves by, down to the newest bead
    if (app.beads.length) {
      const n = app.beads.length;
      const ex = slotX(ribX, 0);
      const cx = L.chain.x + (n - 1) * L.chain.pitch;
      ctx.save();
      ctx.strokeStyle = alpha(c.s4, 0.5);
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(ex, L.strip.y + 34);
      ctx.quadraticCurveTo(ex - 10, L.chain.y - 34, cx, L.chain.y - L.chain.r - 5);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Is the wedge standing in the machine's A slot, so no clover leaf is there? */
  _wedgedHere() {
    return this._app.sabotage === 'jam' && !!this._wedged[this._app.target];
  }

  /**
   * The wedge in the machine view, so that pressing "Add the jamming molecule"
   * puts something on the bench. It fills the bacterial A slot and is held clear
   * of the human one, the same contrast the two-cell beat draws, so the chip and
   * the picture cannot disagree. It rides on the top lip of the slot, which keeps
   * it off the letters of the message running through it.
   */
  _drawWedgeHere(ctx, c) {
    if (!this._wedgedHere()) return;
    const { ribX } = this._row();
    const fits = this._app.target === 'bacterium';
    drawWedge(ctx, c, {
      x: slotX(ribX, 2) + (fits ? 0 : 44),
      y: L.rib.y + 34,
      s: 0.62,
      rot: fits ? 0 : -0.6,
    });
  }

  /** Which row of the chain the scene is talking about right now. */
  _focus() {
    const stage = this.stage;
    if (stage === S_CHARGE || (stage >= W_RUN && this._pick === 'wrong')) return WRONG_ROW;
    if (stage === S_FRAME) return 0;
    return 0;
  }

  /** What the check card shows. */
  _check(c) {
    const app = this._app;
    const focus = app.i >= 0 ? app.at : this._focus();
    const row = app.rows[focus] ?? app.rows[0];
    if (!row) return { codon: 'AAA', anti: 'UUU', ok: true, bead: null, wrong: false, reject: false };
    const bead = app.beadFor(focus);
    return {
      codon: row.codon,
      anti: row.anti,
      // the pairing is satisfied either way: the dial changes the bead, not the pair
      ok: true,
      bead: bead ? bead.code : null,
      wrong: !!(bead && bead.wrong),
      reject: !!(app.lookAtBead && this._isWrongRow(focus)),
    };
  }

  /** Is this the row the charging enzyme got wrong? */
  _isWrongRow(k) {
    const app = this._app;
    return (this.stage === S_CHARGE || this.stage >= W_RUN) && app.sabotage === 'wrong' && k === WRONG_ROW;
  }

  /** Does what just happened match the real measurement? */
  _matches(pick) {
    if (pick === 'wrong') return this._mode === 'off';
    return true;
  }

  // -- Chips, hints and the what-if's marks -----------------------------------

  _drawChips(ctx, c, t) {
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    let x = 24;
    const state = this._state(c);
    x += pill(ctx, c, state.text, x, L.chipY, { bg: state.col, size: 14, align: 'left' }).w + 10;
    if (this.stage === W_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial, then run', x, L.chipY, { bg: c.accent, size: 15, align: 'left', scale: pulse });
        x += 999;
      } else {
        x = this._drawMarks(ctx, c, x);
      }
    }
    if (this.stage === W_RUN && this._dialled && this._found >= 0) x += 999;
    const hint = this._hint();
    if (hint && x < 460) {
      const q = this._beatDone() && this._found >= 0 ? popAt(this._found, 0) : null;
      pill(ctx, c, hint.text, x, L.chipY, {
        bg: hint.done ? tone(c, 'good') : c.accent,
        size: 15,
        align: 'left',
        ...(q || { scale: pulse }),
      });
    }
    drawKabir(ctx, c, L.kabir.x, L.kabir.y, L.kabir.s, this._mood(), t);
  }

  /** Every sabotage run so far, each marked against the real measurement. */
  _drawMarks(ctx, c, x) {
    for (const p of PICKS) {
      // the wedge's mark is the pair of cells, so it stays a question mark until
      // the learner has tried it on both
      const seen = p.value === 'jam'
        ? !!(this._seen.bacterium && this._seen.human)
        : this._seen[p.value];
      const same = this._matches(p.value);
      const bg = seen ? (same ? tone(c, 'good') : tone(c, 'bad')) : c.labelMuted;
      const r = pill(ctx, c, seen ? p.short : `${p.short}: ?`, x, L.chipY, { bg, size: 14, align: 'left' });
      if (seen) drawTick(ctx, c, x + r.w + 11, L.chipY, same, 8);
      x += r.w + (seen ? 30 : 10);
    }
    return x;
  }

  _drawNails(ctx, c, t) {
    const rows = [[0, [0, 1]], [1, [2, 3]]];
    for (const [row, idx] of rows) {
      const y = L.record.y + 26 + row * 34;
      let x = L.record.x + 16;
      for (const i of idx) {
        const q = popAt(this._found, 0.3 + i * 0.4);
        if (!q) continue;
        x += pill(ctx, c, NAILS[i].text, x, y, { bg: tone(c, NAILS[i].col), size: 15, align: 'left', ...q }).w + 10;
      }
    }
    pill(ctx, c, 'what this run showed', 24, L.chipY, { bg: c.labelMuted, size: 14, align: 'left' });
    drawKabir(ctx, c, L.kabir.x, L.kabir.y, L.kabir.s, 'proud', t);
  }

  _state(c) {
    const app = this._app;
    if (this.stage === S_CHARGE) {
      return this._forced
        ? { text: `${WRONG_BEAD} on a ${RIGHT_BEAD} tRNA, by force`, col: tone(c, 'warning') }
        : { text: 'a lysine tRNA waits in the A slot', col: c.labelMuted };
    }
    if (this.stage === S_FRAME) {
      return app.cutN
        ? {
          text: `cut: ${app.cutN} letter${app.cutN === 1 ? '' : 's'} from ${codonNameAt(app.cutAt)}`,
          col: tone(c, 'warning'),
        }
        : { text: 'the message, all 18 letters', col: c.labelMuted };
    }
    if (this.stage === S_JAM) {
      return this._wedged[app.target]
        ? { text: `the wedge is in the ${app.target} ribosome`, col: tone(c, 'warning') }
        : { text: 'the medicine bottle, unopened', col: c.labelMuted };
    }
    if (this.stage === W_RUN) {
      // the bead-check dial says nothing about the wedge, so while the wedge is
      // the pick the chip names the cell it is standing in instead
      if (this._pick === 'jam') {
        const inCell = !!this._wedged[app.target];
        return {
          text: `${app.target}: wedge ${inCell ? 'added' : 'not added'}`,
          col: inCell ? tone(c, 'warning') : c.labelMuted,
        };
      }
      return {
        text: this._dialled ? `bead check: ${this._mode.toUpperCase()}` : 'the dial is still OFF',
        col: this._dialled ? c.accent : c.labelMuted,
      };
    }
    if (this.stage === W_NAILS) return { text: 'three sabotages, three answers', col: c.labelMuted };
    return { text: 'the message', col: c.labelMuted };
  }

  _hint() {
    const app = this._app;
    if (this._found >= 0 && this._beatDone()) return null;
    if (this.stage === S_CHARGE) {
      if (app.busy) return { text: 'watch the check', done: false };
      if (!this._forced) return { text: 'force the wrong bead', done: false };
      if (!app.done) return { text: 'run the ribosome', done: false };
      return { text: 'the ribosome is satisfied', done: true };
    }
    if (this.stage === S_FRAME) {
      if (app.busy) return { text: 'reading the chain', done: false };
      if (app.cutN === 0) return { text: 'tap a letter to cut it', done: false };
      if (!this._seen.one) return { text: 'run, then cut three and run', done: false };
      if (!this._seen.three) return { text: 'now cut three and run', done: false };
      return { text: 'one loses the frame, three keep it', done: true };
    }
    if (this.stage === W_RUN) {
      if (app.busy) return { text: 'reading the chain', done: false };
      if (this._pick === 'jam' && !this._wedged[app.target]) {
        return { text: 'add the wedge to this cell', done: false };
      }
      if (!app.done) return { text: 'run this sabotage', done: false };
      if (this._pick === 'jam' && !(this._seen.bacterium && this._seen.human)) {
        return { text: 'now the other cell', done: false };
      }
      return null;
    }
    return null;
  }

  _mood() {
    if (this._app.jammed) return 'oops';
    if (this._found >= 0) return 'proud';
    return 'think';
  }

  // -- The prediction beat of the what-if -------------------------------------

  _drawSetup(ctx, c, t) {
    const cards = [
      { title: 'wrong bead', col: tone(c, 'warning'), icon: iconWrongBead },
      { title: 'one letter', col: c.accent, icon: iconCut },
      { title: 'the wedge', col: c.s5, icon: iconWedge },
    ];
    for (let i = 0; i < 3; i++) {
      drawSabotageCard(ctx, c, {
        box: { x: 24 + i * 216, y: 150, w: 200, h: 206 },
        title: cards[i].title,
        col: cards[i].col,
        mark: '?',
        icon: cards[i].icon,
      });
    }
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    pill(ctx, c, 'predict first: what breaks, and where?', W / 2, 400, { bg: c.accent, size: 16, scale: pulse });
    pill(ctx, c, 'three sabotages', 24, L.chipY, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'nothing has run yet', 656, L.chipY, { bg: c.labelMuted, size: 14, align: 'right' });
    drawKabir(ctx, c, L.kabir.x, L.kabir.y, L.kabir.s, 'think', t);
  }

  // -- The jamming beat ------------------------------------------------------

  _drawJam(ctx, c, t) {
    const app = this._app;
    drawBottle(ctx, c, { x: 340, y: J.bottleY, tipped: this._wedgeT >= 0 && this._wedgeT < 0.35 });
    pill(ctx, c, 'the medicine box', 340, J.bottleY + 30, { bg: c.labelMuted, size: 14 });
    const kinds = ['bacterium', 'human'];
    for (let k = 0; k < 2; k++) {
      const b = J.cards[k];
      const cx = b.x + b.w / 2;
      const rec = this._seen[kinds[k]];
      const tried = !!rec;
      const dead = !!(rec && rec.jammed);
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      pill(ctx, c, k === 0 ? 'bacterium 70S' : 'human 80S', cx, J.titleY, {
        bg: k === 0 ? tone(c, 'warning') : c.accent, size: 15,
      });
      // the cell, with its face
      drawCell(ctx, c, {
        x: cx, y: J.cellY, kind: kinds[k], mood: dead ? 'dead' : 'ok', s: J.cellS,
      });
      if (tried) {
        pill(ctx, c, dead ? 'cell dead' : 'cell alive', cx + 88, J.cellY, {
          bg: dead ? tone(c, 'bad') : tone(c, 'good'),
          size: 14,
        });
      }
      // a dashed line down to the ribosome inside it
      ctx.save();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.moveTo(cx, J.cellY + 34);
      ctx.lineTo(cx, J.ribY - 34);
      ctx.stroke();
      ctx.restore();
      // and the ribosome inside it, cut open
      const s = (k === 0 ? BACT_S : HUMAN_S) * J.ribS;
      drawRibosome(ctx, c, {
        x: cx,
        y: J.ribY,
        s,
        jam: dead,
        fold: k === 0 ? 'bacterium' : 'human',
        mood: dead ? 'oops' : 'ok',
      });
      const falling = this._wedge === k && this._wedgeT >= 0;
      if (this._wedged[kinds[k]] && !falling) {
        drawWedge(ctx, c, _wedgeSeat(cx, k === 0));
      }
      // and the chain that came out of it
      if (tried && rec.beads.length) {
        drawChainRow(ctx, c, { x: b.x + 56, y: J.chainY, r: 11, pitch: 26, beads: rec.beads });
      } else {
        for (let i = 0; i < 5; i++) {
          const x = b.x + 56 + i * 26;
          ctx.save();
          ctx.strokeStyle = alpha(c.s4, tried ? 0.2 : 0.4);
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.arc(x, J.chainY, 11, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      const note = !tried
        ? 'not tried yet'
        : dead
          ? 'the wedge fits: no chain'
          : 'the wedge does not fit';
      pill(ctx, c, note, cx, J.noteY, {
        bg: !tried ? c.labelMuted : dead ? tone(c, 'bad') : tone(c, 'good'),
        size: 14,
      });
    }
    // the wedge, falling into whichever cell it was dropped into
    if (this._wedge >= 0) {
      const b = J.cards[this._wedge];
      const cx = b.x + b.w / 2;
      const fits = this._wedge === 0;
      // it falls to the place it will stay: the slot that takes it, or the
      // clear space beside the one that does not
      const home = _wedgeSeat(cx, fits);
      const tx = home.x;
      const ty = home.y;
      const e = outBack(Math.min(1, this._wedgeT / 0.55));
      const sx = 340;
      const sy = J.bottleY + 20;
      ctx.save();
      ctx.globalAlpha = this._wedgeT < 1.1 ? 1 : Math.max(0, 1 - (this._wedgeT - 1.1) / 0.5);
      if (this._wedgeT < 1.1) {
        ctx.strokeStyle = alpha(c.wood, 0.4);
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
      drawWedge(ctx, c, {
        x: sx + (tx - sx) * e,
        y: sy + (ty - sy) * e,
        s: 0.8,
        rot: fits ? 0 : -0.6,
      });
    }
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    let x = 24;
    const state = this._state(c);
    x += pill(ctx, c, state.text, x, L.chipY, { bg: state.col, size: 14, align: 'left' }).w + 10;
    if (!this._wedged[app.target]) {
      pill(ctx, c, 'add the wedge, then run', x, L.chipY, { bg: c.accent, size: 15, align: 'left', scale: pulse });
    } else if (!app.done && !app.busy) {
      pill(ctx, c, 'run the ribosome', x, L.chipY, { bg: c.accent, size: 15, align: 'left', scale: pulse });
    } else if (this._found >= 0) {
      const q = popAt(this._found, 0);
      pill(ctx, c, 'their slot, not ours', x, L.chipY, { bg: tone(c, 'good'), size: 15, align: 'left', ...(q || {}) });
    }
    drawKabir(ctx, c, L.kabir.x, L.kabir.y, L.kabir.s, this._mood(), t);
  }
}
