/**
 * TranscribeScene - blk-l06-02-02-s02 (observe). Find the start signs on the
 * master tape, work out which strand the copyist must read, transcribe the three
 * genes and check the copies, then race the cell's own copyist.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens   - the Lens card: the tape is two rows of letters, not a twisted
 *              helix; only one kind of start sign is drawn; the copyist is
 *              shown at a tenth of the speed a cell really runs it.
 *   1 Mark   - three rounds, one gene each: find the short T-and-A-rich run that
 *              sits just before the gene. Tap it, or use the button.
 *   2 Strand - the copyist moves one way only. Tap the strand it must read; the
 *              other one faces the wrong way.
 *   3 Copy   - the copyist writes all three genes at 5 letters a second, one
 *              letter wrong in each. Compare each copy with the strand above it
 *              and tap the wrong letter to set it right.
 *   4 Race   - the cell's own copyist runs at 50 letters a second. Tap to write
 *              a copy of your own and watch how far behind you are.
 *
 * Canvas: the copyist travels, the copy is written letter by letter and the race
 * tracks fill; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawCard, rr, pill, popAt, font, mix, alpha } from '../shared/StoryKit.js';
import {
  LAY, GENES, SIM_RATE, SHOWN_RATE, RACE_LETTERS, colX, mrnaX, colAt, rowAt, mrnaAt,
  geneOf, goodCopy, writtenCopy, inStartSign, drawTape, drawCopyStrip, drawCopyist, mark,
  drawRnaToken, drawEmptyToken,
} from './TranscribeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_LENS = 0, S_MARK = 1, S_STRAND = 2, S_COPY = 3, S_RACE = 4;

const LETTER_S = 1 / SHOWN_RATE;   // one letter every 0.2 s, the watched speed
const GENE_HOLD_S = 0.6;            // pause between genes so the eye can follow
const NEXT_GENE_S = 0.8;            // pause after a start sign is marked
const RACE_SEQ = 'AUGCAUGCAU';     // the ten letters the race track shows

export class TranscribeScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;
  static ARIA_LABEL =
    'A stretch of DNA as two rows of letters running opposite ways. A short T and A rich run sits just before each ' +
    'of three genes, and those are the start signs. The copyist moves one way only, so it must read the strand that ' +
    'faces three-prime to five-prime, and the copy it writes matches the other strand letter for letter with U for ' +
    'T. It writes all three genes with one wrong letter in each, and comparing each copy with the strand above it ' +
    'finds all three. The cell\'s own copyist then runs at fifty letters a second, and a hundred and fifty letters ' +
    'take it three seconds.';

  static CONTROLS = [
    { type: 'button', id: 'mark', label: 'Mark the start sign' },
    { type: 'button', id: 'top', label: 'Read the top strand' },
    { type: 'button', id: 'bottom', label: 'Read the bottom strand' },
    { type: 'button', id: 'check', label: 'Ring one wrong letter' },
    { type: 'button', id: 'copy', label: 'Copy it again' },
    { type: 'button', id: 'letter', label: 'Write a letter' },
    { type: 'button', id: 'race', label: 'Race again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._gi = 0;             // the gene being looked at / marked
    this._found = [false, false, false];
    this._markAge = -1;       // seconds since the last start sign was marked
    this._picked = -1;        // -1 none, 0 the top strand, 1 the bottom strand
    this._giCopy = 0;         // the gene being written
    this._n = 0;              // its letters written so far
    this._hold = 0.7;         // the bind pause before the first letter
    this._writing = false;
    this._copyDone = false;
    this._fixed = [false, false, false];
    this._squashAge = -1;     // the learner tapped a letter that was already right
    this._ringAge = -1;       // the 'ring one' hint, ten seconds long
    this._ringAt = -1;
    this._wrongAge = -1;      // the learner tapped a column that is not a start sign
    this._wrongAt = -1;
    this._popAge = -1;        // the moment the last slip was set right
    this._celebrated = false;
    this._simN = 0;           // letters the cell's copyist has written in the race
    this._youN = 0;           // letters the learner has written in the race
    this._simDone = false;
    this._youDone = false;
    this._raceAge = -1;       // the moment the cell's copyist crossed the line
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          arrow(g, mix(c.bgSurface, c.accent, 0.85), x - 17, x + 17, y - 8, 4);
          arrow(g, mix(c.bgSurface, c.accent, 0.4), x - 17, x + 17, y + 8, 4);
        },
        text: 'two rows of letters, not a helix',
        sub: 'the strands run opposite ways',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 19, y - 12, 38, 24, 8);
          g.fillStyle = mix(c.bgSurface, c.s2, 0.45); g.fill();
          g.fillStyle = c.bgDeep;
          g.font = font(c, 800, 14, true);
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('TA', x, y + 1);
        },
        text: 'one kind of start sign',
        sub: 'not every gene has this one',
      },
      {
        icon: (g, x, y) => drawCopyist(g, c, x, y, 12, 0, {}),
        text: 'the copyist: 5 letters a second',
        sub: 'a cell\'s own copyist runs at 50',
      },
    ];
  }

  enter(stage) {
    // Every beat resets every model, not only its own: a beat mounted cold (a
    // resumed lesson) must not inherit a run an earlier beat left half-written.
    if (stage !== S_MARK) { this._gi = 0; this._found = [false, false, false]; this._markAge = -1; this._wrongAge = -1; }
    if (stage !== S_STRAND) this._picked = -1;
    this._restartCopy();
    this._restartRace();
  }

  _restartCopy() {
    this._giCopy = 0; this._n = 0; this._hold = 0.7; this._writing = false;
    this._copyDone = false; this._fixed = [false, false, false];
    this._squashAge = -1; this._ringAge = -1; this._ringAt = -1;
    this._popAge = -1; this._celebrated = false;
  }

  _restartRace() {
    this._simN = 0; this._youN = 0; this._simDone = false; this._youDone = false; this._raceAge = -1;
  }

  isControlHidden(id) {
    const s = this.stage;
    if (id === 'mark') return s !== S_MARK;
    if (id === 'top' || id === 'bottom') return s !== S_STRAND;
    if (id === 'check' || id === 'copy') return s !== S_COPY;
    if (id === 'letter' || id === 'race') return s !== S_RACE;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'mark') return this._allFound();
    if (id === 'check') return this._openSlip() < 0;
    if (id === 'letter') return this._youDone;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'mark') this._markAt(LAY.start[0] + 2);
    else if (id === 'top') this._pickStrand(0);
    else if (id === 'bottom') this._pickStrand(1);
    else if (id === 'check') { this._ringAt = this._openSlip(); this._ringAge = 0; }
    else if (id === 'copy') this._restartCopy();
    else if (id === 'letter') this._addLetter();
    else if (id === 'race') this._restartRace();
    this.requestUiUpdate?.();
  }

  // -- What the learner does -----------------------------------------------------------

  _allFound() { return this._found.every(Boolean); }

  _markAt(i) {
    if (this.stage !== S_MARK || this._found[this._gi] || this._allFound()) return;
    if (!inStartSign(i)) { this._wrongAt = i; this._wrongAge = 0; return; }
    this._found[this._gi] = true;
    this._markAge = 0;
    if (this._allFound()) this.celebrate(W / 2, 210, 28);
  }

  /** The strand the copyist can read: the one that faces three-prime to five-prime. */
  _pickStrand(row) {
    if (this.stage !== S_STRAND) return;
    this._picked = row;
    if (row === 1) this.celebrate(W / 2, 248, 22);
  }

  /** The one wrong letter still open in the copy in front of the learner, or -1. */
  _openSlip() {
    if (this.stage !== S_COPY || !this._copyDone || this._fixed[this._giCopy]) return -1;
    return geneOf(this._giCopy).slip;
  }

  _fixAt(i) {
    if (this.stage !== S_COPY || !this._copyDone || this._fixed[this._giCopy]) return;
    if (i !== geneOf(this._giCopy).slip) { this._squashAge = 0; return; }
    this._fixed[this._giCopy] = true;
    this._ringAt = -1; this._ringAge = -1;
    if (this._fixed.every(Boolean) && !this._celebrated) {
      this._celebrated = true; this._popAge = 0; this.celebrate(W / 2, LAY.yMrna, 32);
    }
  }

  _addLetter() {
    if (this.stage !== S_RACE || this._youDone) return;
    this._youN++;
    if (this._youN >= RACE_LETTERS) { this._youN = RACE_LETTERS; this._youDone = true; }
  }

  pointerDown(p) {
    if (this.stage === S_MARK) {
      if (p.y < LAY.band.y0 || p.y > LAY.band.y1) return;
      const i = colAt(p);
      if (i >= 0) this._markAt(i);
    } else if (this.stage === S_STRAND) {
      const r = rowAt(p);
      if (r >= 0) this._pickStrand(r);
    } else if (this.stage === S_COPY) {
      const i = mrnaAt(p);
      if (i >= 0) this._fixAt(i);
    } else if (this.stage === S_RACE && p.y > 208 && p.y < 356) {
      this._addLetter();
    }
  }

  // -- The model ------------------------------------------------------------------------

  update(d) {
    if (this.stage === S_MARK && this._markAge >= 0) {
      this._markAge += d;
      if (this._markAge > NEXT_GENE_S && !this._allFound() && this._gi < GENES.length - 1) {
        this._gi++; this._markAge = -1;
      }
    }
    if (this.stage === S_COPY) {
      if (!this._copyDone) {
        if (this._hold > 0) { this._hold -= d; this._writing = false; }
        else {
          this._writing = true;
          this._n += d / LETTER_S;
          const len = geneOf(this._giCopy).body.length;
          if (this._n >= len) { this._n = len; this._writing = false; this._copyDone = true; }
        }
      } else if (this._fixed[this._giCopy]) {
        this._hold -= d;
        if (this._hold <= 0 && this._giCopy < GENES.length - 1) {
          this._giCopy++; this._n = 0; this._hold = GENE_HOLD_S; this._copyDone = false;
        }
      }
      for (const k of ['_squashAge', '_ringAge', '_wrongAge', '_popAge']) {
        if (this[k] >= 0) { this[k] += d; if (this[k] > 1.1) this[k] = -1; }
      }
    }
    if (this.stage === S_MARK && this._wrongAge >= 0) {
      this._wrongAge += d;
      if (this._wrongAge > 1.1) this._wrongAge = -1;
    }
    if (this.stage === S_RACE && !this._simDone) {
      this._simN += d * SIM_RATE;
      if (this._simN >= RACE_LETTERS) {
        this._simN = RACE_LETTERS; this._simDone = true; this._raceAge = 0;
        this.celebrate(W / 2, 130, 28);
      }
    }
    if (this.stage === S_RACE && this._raceAge >= 0) {
      this._raceAge += d;
      if (this._raceAge > 1.1) this._raceAge = -1;
    }
  }

  busy() {
    if (this.stage === S_COPY) return this._writing;
    if (this.stage === S_RACE) return !this._simDone;
    if (this.stage === S_MARK) return this._markAge >= 0 && !this._allFound();
    return false;
  }

  // -- The picture -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_RACE) this._drawRace(ctx, c, t);
    else if (this.stage === S_LENS) this._drawLens(ctx, c, t);
    else this._drawTapeBeat(ctx, c, t);
  }

  _drawLens(ctx, c, t) {
    drawTape(ctx, c, 0, { flag: c.labelMuted });
    pill(ctx, c, 'one stretch of the master tape', 16, 28, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'nothing found yet', 664, 28, { bg: c.labelMuted, size: 15, align: 'right' });
  }

  /** The state chip at the top left, and one dot per gene at the top right. */
  _chrome(ctx, c, label, col) {
    pill(ctx, c, label, 16, 28, { bg: col, size: 15, align: 'left' });
    const cur = this.stage === S_COPY ? this._giCopy : this._gi;
    for (let i = 0; i < GENES.length; i++) {
      const on = this.stage === S_COPY ? this._fixed[i] : this._found[i];
      ctx.beginPath(); ctx.arc(600 + i * 22, 28, 8, 0, Math.PI * 2);
      ctx.fillStyle = on ? c.good : i === cur ? c.accent : mix(c.bgSurface, c.labelMuted, 0.5);
      ctx.fill();
    }
  }

  _drawTapeBeat(ctx, c, t) {
    const marking = this.stage === S_MARK;
    const copying = this.stage === S_COPY;
    const gi = copying ? this._giCopy : this._gi;
    const g = geneOf(gi);
    const found = marking ? this._found[gi] : true;
    this._chrome(ctx, c, marking ? 'find the start sign' : copying ? 'write, then check' : 'which strand is read?',
      marking ? c.accent : copying ? c.s2 : c.s5);

    // the copyist: parked on the start sign, or running along the body
    if (!marking) {
      let cx = colX(LAY.start[0] + 2);
      let working = 0.25, grip = 1;
      if (copying) {
        const n = Math.floor(this._n);
        if (n > 0) { cx = mrnaX(Math.min(g.body.length - 1, n - 1)); grip = 0.1; }
        working = this._writing ? 1 : 0;
      }
      drawCopyist(ctx, c, cx, LAY.laneY, LAY.copyR, t, { working, grip });
      if (copying && this._n > 0) {
        const tip = mrnaX(Math.min(g.body.length - 1, Math.floor(this._n) - 1));
        ctx.save();
        ctx.strokeStyle = alpha(c.s5, 0.7); ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(cx, LAY.laneY + LAY.copyR * 1.15);
        ctx.quadraticCurveTo(cx, (LAY.laneY + LAY.yMrna) / 2, tip, LAY.yMrna - 16);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawTape(ctx, c, gi, {
      marked: found,
      pick: this._picked,
      arrow: !marking,
      arrowLabel: 'the copyist moves one way',
    });

    // the part tags above the tape. On the marking beat the start-sign tag only
    // appears once it has been found, so it never gives the answer away.
    if (!marking || found) {
      pill(ctx, c, 'start sign', colX(LAY.start[0] + 2.5), LAY.yTag, { bg: c.accent, size: 14 });
    }
    pill(ctx, c, 'the gene', (colX(LAY.body[0]) + colX(LAY.body[1] - 1)) / 2, LAY.yTag, { bg: c.s1, size: 14 });
    pill(ctx, c, 'end signal', 610, LAY.yTag, { bg: c.warning, size: 14 });
    if (marking && this._wrongAge >= 0) {
      mark(ctx, c, colX(this._wrongAt), (LAY.yTop + LAY.yBot) / 2, false, 12);
    }

    // the copy strip, x-aligned with the strand above it
    drawCard(ctx, c, LAY.mCard.x, LAY.mCard.y, LAY.mCard.w, LAY.mCard.h);
    for (let i = 0; i < GENES.length; i++) {
      const done = copying ? this._fixed[i] : this._found[i];
      const cur = copying ? i === this._giCopy : i === gi;
      ctx.beginPath(); ctx.arc(58 + i * 92, LAY.yMrnaTag, 7, 0, Math.PI * 2);
      ctx.fillStyle = done ? c.good : cur ? (copying ? c.s2 : c.accent) : c.labelMuted;
      ctx.fill();
      pill(ctx, c, geneOf(i).name, 72 + i * 92, LAY.yMrnaTag, { bg: c.bgSurface, ink: c.label, size: 14, align: 'left' });
    }
    pill(ctx, c, 'the copy', 646, LAY.yMrnaTag, { bg: c.bgSurface, ink: c.label, size: 14, align: 'right' });

    if (copying) this._drawCopyBeat(ctx, c, t, g);
    else {
      drawCopyStrip(ctx, c, goodCopy(g), LAY.yMrna, { shown: 0 });
      if (marking) {
        pill(ctx, c, 'tap the short run before the gene', 340, 440, {
          bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
        });
        pill(ctx, c, 'long, and made of T and A', 340, 476, { bg: c.labelMuted, size: 14 });
      } else {
        pill(ctx, c, 'tap the strand the copyist reads', 340, 440, {
          bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
        });
        if (this._picked === 1) {
          pill(ctx, c, 'template: read 3\' to 5\'', 340, 476, { bg: c.good, size: 15 });
        } else if (this._picked === 0) {
          pill(ctx, c, 'that one faces 5\' to 3\'', 340, 476, { bg: c.bad, size: 15 });
        } else {
          pill(ctx, c, 'the arrow shows which way it goes', 340, 476, { bg: c.labelMuted, size: 14 });
        }
      }
    }
  }

  _drawCopyBeat(ctx, c, t, g) {
    const open = this._openSlip();
    const letters = this._fixed[this._giCopy] ? goodCopy(g) : writtenCopy(g);
    drawCopyStrip(ctx, c, letters, LAY.yMrna, {
      shown: Math.max(0, Math.floor(this._n)),
      ringAt: this._ringAge >= 0 ? this._ringAt : -1,
      worn: open >= 0 ? [g.slip] : null,
    });
    for (let i = 0; i < GENES.length; i++) {
      if (this._fixed[i]) mark(ctx, c, 58 + i * 92, LAY.yMrna, true, 8);
    }
    if (this._squashAge >= 0) {
      pill(ctx, c, 'that one matches', 340, 440, { bg: c.labelMuted, size: 15 });
    } else if (open >= 0) {
      pill(ctx, c, this._ringAge >= 0 ? 'here: tap it to fix it' : 'one of these is wrong', 340, 440, {
        bg: c.accent, size: 15, scale: this._ringAge >= 0 ? 1 : 1 + 0.05 * Math.sin(t * 5),
      });
    } else if (this._writing) {
      pill(ctx, c, 'writing', 340, 440, { bg: c.s2, size: 15 });
    } else if (!this._copyDone) {
      pill(ctx, c, 'next gene', 340, 440, { bg: c.s2, size: 15 });
    }
    if (this._popAge >= 0) {
      const p = popAt(this._popAge, 0);
      pill(ctx, c, 'three copies, no slips left', 340, 476, { bg: c.good, size: 16, ...p });
    } else {
      pill(ctx, c, 'check it against the strand above', 340, 476, { bg: c.labelMuted, size: 14 });
    }
  }

  _drawRace(ctx, c, t) {
    const simU = Math.min(1, this._simN / RACE_LETTERS);
    const youU = Math.min(1, this._youN / RACE_LETTERS);
    pill(ctx, c, 'race the copyist', 16, 28, { bg: c.s5, size: 15, align: 'left' });

    drawCard(ctx, c, 20, 52, 640, 144);
    pill(ctx, c, "the cell's own copyist", 36, 76, { bg: c.s2, size: 15, align: 'left' });
    this._lane(ctx, c, 44, 112, 580, simU, c.s2, this._simDone, 158);
    drawCopyist(ctx, c, 44 + 580 * simU, 158, 24, t, { working: this._simDone ? 0 : 1, grip: 0.2, col: c.s2 });

    drawCard(ctx, c, 20, 208, 640, 144);
    pill(ctx, c, 'your copy', 36, 232, { bg: c.accent, size: 15, align: 'left' });
    this._lane(ctx, c, 44, 268, 580, youU, c.accent, this._youDone, 314);
    drawCopyist(ctx, c, 44 + 580 * youU, 314, 24, t, { working: 0, grip: 0.2, col: c.accent });

    drawCard(ctx, c, 20, 364, 640, 92);
    rr(ctx, 152, 382, 76, 44, 10);
    ctx.fillStyle = mix(c.bgSurface, c.s2, 0.2); ctx.fill();
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 30, true);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(SIM_RATE), 190, 405);
    pill(ctx, c, 'letters a second', 320, 390, { bg: c.bgSurface, ink: c.label, size: 16 });
    pill(ctx, c, `${RACE_LETTERS} letters: ${(RACE_LETTERS / SIM_RATE).toFixed(1)} s`, 320, 424, {
      bg: c.bgSurface, ink: c.label, size: 14,
    });

    if (this._raceAge >= 0) {
      const p = popAt(this._raceAge, 0);
      pill(ctx, c, 'it was ten in before you were one', 340, 480, { bg: c.warning, size: 15, ...p });
    } else if (this._youN === 0) {
      pill(ctx, c, 'tap the lower track to write too', 340, 480, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    } else if (!this._youDone) {
      pill(ctx, c, 'keep writing', 340, 480, { bg: c.labelMuted, size: 14 });
    }
  }

  /**
   * One race track: ten letter slots that light as the letters arrive, a bar
   * underneath, and a flag at the finish line.
   */
  _lane(ctx, c, x, y, w, u, col, done, copyY) {
    const n = 10;
    const step = w / n;
    for (let i = 0; i < n; i++) {
      const lx = x + step * (i + 0.5);
      if (u >= (i + 1) / n) {
        drawRnaToken(ctx, c, RACE_SEQ[i], lx, y, 10, { alpha: 0.35 + 0.65 * u });
      } else {
        drawEmptyToken(ctx, c, lx, y, 10, c.labelMuted);
      }
    }
    const by = copyY + 32;
    rr(ctx, x, by, w, 10, 5);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.16); ctx.fill();
    if (u > 0.002) {
      rr(ctx, x + 2, by + 2, Math.max(8, (w - 4) * u), 6, 3);
      ctx.fillStyle = col; ctx.fill();
    }
    ctx.save();
    ctx.strokeStyle = c.labelMuted; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w + 12, y + 20); ctx.lineTo(x + w + 12, y - 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w + 12, y - 20); ctx.lineTo(x + w + 30, y - 11); ctx.lineTo(x + w + 12, y - 2);
    ctx.closePath();
    ctx.fillStyle = done ? c.good : c.labelMuted; ctx.fill();
    ctx.restore();
  }
}

/** A small filled arrow, for the Lens card icon. */
function arrow(g, col, x0, x1, y, w) {
  g.beginPath();
  g.moveTo(x0, y - w / 2); g.lineTo(x1 - 8, y - w / 2); g.lineTo(x1 - 8, y - 7);
  g.lineTo(x1, y); g.lineTo(x1 - 8, y + 7); g.lineTo(x1 - 8, y + w / 2);
  g.lineTo(x0, y + w / 2); g.closePath();
  g.fillStyle = col; g.fill();
}
