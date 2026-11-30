/**
 * ReadTheTapeScene - blk-l06-03-03-s02 (observe). The three heads of the three
 * messages are on the wall, and one codon is at the head of all three. Lock the
 * reading frame on it, read the message three letters at a time, look each
 * codon up in the table, and watch the chain come loose at a codon that names
 * no bead. Then read all three messages and type a third-letter typo into one
 * of them, and read it again.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens  - the Lens card: a real gene's message drawn as letters, the real
 *             code, and no machine in the cell to read it for you.
 *   1 Find  - the three message heads and six candidate codons. Find the one
 *             they all start with. Tapping the wrong one says what it does.
 *   2 Read  - the message on the tape, the frame on the start, one bead per
 *             codon, the table of sixty-four underneath, the chain let go at
 *             the codon that names nothing.
 *   3 Typos - all three messages, then a third-letter typo and a second read.
 *             A typo that changes nothing is the find, and it celebrates.
 *
 * Canvas: the frame sliding along the tape, the bead arriving on the chain and
 * the ring jumping to a tile of the same letter are the model; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, font, drawCard, drawWall, drawShelf, W } from '../shared/StoryKit.js';
import {
  TapeRun, MESSAGES, START, OBS, TABLE_COUNTS, SPARE_COUNT,
  drawTape, drawHeads, hitHead, drawTableMap, drawChain, beadAt,
  codonsForBead, aaName, beadOfCodon, isStopCodon, setThird, chainBead, drawCaliper, drawKabir,
  tickPillLeft,
} from './ReadTheTapeKit.js';

const S_LENS = 0, S_FIND = 1, S_READ = 2, S_PLAY = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
  [{ idx: S_READ, dwellMs: null }],
  [{ idx: S_PLAY, dwellMs: null }],
];

/** The six codons the "find the start" beat offers. Only one is at the head of
 *  all three messages; two of the others name no bead at all. */
const CANDIDATES = ['AUG', 'UAA', 'GGC', 'UUC', 'CGA', 'AAA'];

/**
 * A third-letter typo may be typed into the second or third codon of any of the
 * three messages. Never the first: AUG is the frame. Never the last: that one
 * is the stop, and turning a stop into a bead is Book VI.4's business.
 */
const TYPO_PLACES = ['the 2nd codon', 'the 3rd codon'];

const HEADS_BOX = { x: 24, y: 56, w: 632, h: 116 };
const HINT_Y = 206;
const CAND_Y = 252;
const NOTE_Y = 292;
const FOOT_Y = 490;
/** How long a pop or a verdict keeps counting, in seconds. */
const POP_S = 1.8;

export class ReadTheTapeScene extends StoryScene {
  static CONTINUOUS = false;   // a reading and a bead landing: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Three messages of the tape on a wall chart of sixty-four codons. One codon, ' +
    'AUG, is at the head of all three messages, so locking the reading frame on it makes three ' +
    'letters a word. Reading forward from there, each codon is looked up and its bead joins the ' +
    'chain, until a codon that names no bead - UAA, UAG or UGA - lets the chain go. Then any codon ' +
    'except the first and the last can have its third letter changed and the message read again: ' +
    'most of the time the bead does not change at all, because most beads have two to six codons ' +
    'and they differ in the third letter.';

  static CONTROLS = [
    {
      type: 'select', id: 'start', label: 'Start codon:',
      options: CANDIDATES.slice(0, 3).map((c) => ({ value: c, label: c })),
    },
    {
      type: 'select', id: 'message', label: 'Message:',
      options: MESSAGES.map((m) => ({ value: m.key, label: m.tag })),
    },
    {
      type: 'select', id: 'typo', label: 'Change:',
      options: TYPO_PLACES.map((label, i) => ({ value: String(i + 1), label })),
    },
    {
      type: 'select', id: 'base', label: 'Third letter:',
      options: ['U', 'C', 'A', 'G'].map((l) => ({ value: l, label: l })),
    },
    { type: 'button', id: 'read', label: 'Read the tape' },
    { type: 'button', id: 'typoGo', label: 'Type the typo' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new TapeRun('a');
    this._land = [];             // seconds since bead i joined the chain
    this._read = {};             // which messages have been read to the stop
    this._found = -1;            // age of the celebration
    this._verdict = null;        // { text, col } after a typo has been read
    this._start = null;          // the codon the learner locked the frame on
    this._startCodon = 'AUG';   // what the Start codon control shows
    this._look = null;           // the candidate being looked up
    this._hot = -1;              // the head lit on the find beat
    this._typoPlace = 1;
    this._typoBase = 'A';
    this._wait = 0;
  }

  // -- The Lens ----------------------------------------------------------------

  lensRows() {
    const c = this.colors;
    return [
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 3; i++) {
            miniRR(g, x - 22 + i * 16, y - 11, 13, 22, 4);
            g.fillStyle = [c.s2, c.s7, c.s3][i];
            g.fill();
          }
        },
        text: 'one real gene\u2019s message',
        sub: 'drawn as four kinds of letter',
      },
      {
        icon: (g, x, y) => {
          for (let r = 0; r < 2; r++) {
            for (let i = 0; i < 2; i++) {
              miniRR(g, x - 20 + i * 21, y - 18 + r * 19, 18, 16, 4);
              g.fillStyle = r === 0 && i === 0 ? c.accent : mix(c.bgSurface, c.stroke, 0.6);
              g.fill();
            }
          }
        },
        text: 'the table is the real code',
        sub: 'sixty-four codons, twenty beads',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.warning;
          g.lineWidth = 4;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          g.moveTo(x - 20, y + 12); g.lineTo(x - 20, y - 10);
          g.lineTo(x + 20, y - 10); g.lineTo(x + 20, y + 12);
          g.stroke();
        },
        text: 'no machine here: you read it',
        sub: 'in a cell a machine does, tomorrow',
      },
    ];
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    this._land = [];
    this._read = {};
    this._found = -1;
    this._verdict = null;
    this._hot = -1;
    // hit-test geometry for the find beat only; cleared so a beat mounted
    // straight does not carry a cache the find beat would have drawn
    this._headBoxes = null;
    this._chipBoxes = null;
    this._wait = stage === S_READ ? 0.5 : 0;
    this._start = stage === S_FIND ? null : START;
    this._run.reset(this._run.key);
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    const s = this.stage;
    if (s === S_LENS) return true;
    if (id === 'start') return s !== S_FIND;
    if (id === 'message' || id === 'read') return s < S_READ;
    return s !== S_PLAY;
  }

  isControlDisabled(id) {
    if (this._run.going) return true;
    if (id === 'start') return this._start === this._startCodon;
    if (id === 'typoGo') return !this._typoReady();
    return false;
  }

  getControlValue(id) {
    if (id === 'start') return this._startCodon;
    if (id === 'message') return this._run.key;
    if (id === 'typo') return String(this._typoPlace);
    if (id === 'base') return this._typoBase;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'start') this._pickStart(value);
    else if (id === 'message') this._setMessage(value);
    else if (id === 'typo') this._typoPlace = Number(value);
    else if (id === 'base') this._typoBase = value;
    else if (id === 'read') this._readTape();
    else if (id === 'typoGo') this._makeTypo();
    this.requestUiUpdate?.();
  }

  /** Can this codon and this letter make a typo in the message on the tape? */
  _typoReady() {
    const cd = this._run.codons[this._typoPlace];
    return !!cd && this._typoBase !== cd[2];
  }

  /** The codon a typo would be typed into right now. */
  get _typoCodon() {
    return this._run.codons[this._typoPlace] ?? '';
  }

  _setMessage(key) {
    if (!MESSAGES.some((m) => m.key === key)) return;
    this._run.reset(key);
    this._land = [];
    this._verdict = null;
    this._found = -1;
    this._wait = this.stage === S_READ ? 0.4 : 0;
  }

  _readTape() {
    if (this._run.going) return;
    this._land = [];
    this._verdict = null;
    this._run.start();
  }

  /** Lock the frame on a candidate, and say what that codon does. */
  _pickStart(codon) {
    if (!CANDIDATES.includes(codon)) return;
    this._startCodon = codon;
    this._look = codon;
    if (codon === START) {
      if (this._start !== START) {
        this._start = START;
        this._hot = 0;
        this.celebrate(W / 2, 130, 14);
      }
    } else {
      this._start = null;
    }
  }

  _makeTypo() {
    if (!this._typoReady()) return;
    this._land = [];
    this._verdict = null;
    this._run.typo(this._typoPlace, this._typoBase);
  }

  // -- Pointer -----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    if (this.stage === S_FIND) {
      const head = hitHead(this._headBoxes ?? [], p);
      if (head >= 0) { this._pickStart(START); return; }
      const chip = this._chipHit(p);
      if (chip) this._pickStart(chip);
      return;
    }
    if (this._run.going) return;
    const t = OBS.tape;
    if (p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h) this._readTape();
  }

  /** Which candidate chip a tap at (x, y) lands on, or null. */
  _chipHit(p) {
    for (const b of this._chipBoxes ?? []) {
      if (p.x >= b.x0 && p.x <= b.x0 + b.w && p.y >= b.y0 && p.y <= b.y0 + b.h) return b.codon;
    }
    return null;
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._wait > 0) {
      this._wait -= d;
      if (this._wait <= 0) this._run.start();
    }
    const ev = this._run.step(d);
    if (ev === 'bead') this._land[this._land.length] = 0;
    if (ev === 'stop' || ev === 'end') this._landed();
    // the clocks stop once their pop is over, so the model really comes to rest
    for (let i = 0; i < this._land.length; i++) {
      if (this._land[i] < POP_S) this._land[i] += d;
    }
    if (this._run.finishedAt >= 0 && this._run.finishedAt < POP_S) this._run.finishedAt += d;
    if (this._found >= 0 && this._found < POP_S) this._found += d;
  }

  /** The run is over: record the message, and judge a typo that has been read. */
  _landed() {
    const run = this._run;
    if (this.stage === S_PLAY && run.edit) {
      if (run.sameChain()) {
        this._verdict = { text: 'same chain: the bead did not change', col: this.colors.good };
        if (this._found < 0) {
          this._found = 0;
          this.celebrate(W / 2, 300, 28);
        }
      } else {
        const i = run.edit.i;
        this._verdict = {
          text: `${run.msg.codons[i]} ${aaName(beadOfCodon(run.msg.codons[i]))}, now `
            + `${run.codons[i]} ${aaName(beadOfCodon(run.codons[i]))}`,
          col: this.colors.warning,
        };
      }
      return;
    }
    if (this.stage === S_READ || this.stage === S_PLAY) {
      this._read[run.key] = true;
      if (this.stage === S_PLAY && Object.keys(this._read).length === MESSAGES.length) {
        if (this._found < 0) {
          this._found = 0;
          this.celebrate(W / 2, 300, 22);
        }
      }
    }
  }

  busy() {
    return this._run.busy() || this._wait > 0 || (this._found >= 0 && this._found < POP_S);
  }

  // -- Drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, W - 14, OBS.benchY);
    if (this.stage === S_FIND) this._find(ctx, c, t);
    else this._bench(ctx, c, t);
    this._chips(ctx, c, t);
  }

  /** The find-the-start beat: the three heads and the six candidates. */
  _find(ctx, c, t) {
    this._headBoxes = drawHeads(ctx, c, { box: HEADS_BOX, hot: this._start === START ? 'all' : this._hot });
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this._start !== START) {
      const q = popAt(this.age, 0.3);
      pill(ctx, c, 'one codon is at the head of all three', W / 2, HINT_Y,
        { bg: c.accent, size: 16, scale: pulse, ...(q || {}) });
    } else {
      pill(ctx, c, 'AUG: begin here', W / 2, HINT_Y, { bg: c.good, size: 17 });
    }
    // the candidates, chained by measured width so no two chips can touch
    const boxes = [];
    let total = 0;
    for (const cd of CANDIDATES) total += cd.length * 16 * 0.55 + 24 + 10;
    let x = (W - total) / 2;
    for (const cd of CANDIDATES) {
      const r = pill(ctx, c, cd, x, CAND_Y, {
        bg: this._look === cd ? (cd === START ? c.good : c.bad) : c.labelMuted,
        size: 16, align: 'left', display: true,
      });
      x = r.x0 + r.w + 10;
      boxes.push({ codon: cd, x0: r.x0, y0: r.y0, w: r.w, h: r.h });
    }
    this._chipBoxes = boxes;
    // what the codon they picked does, said in one chip
    const look = this._look;
    if (look && look !== START) {
      const stop = isStopCodon(look);
      pill(ctx, c, stop ? `${look} \u2192 no bead` : `${look} \u2192 ${aaName(beadOfCodon(look))}`,
        W / 2, NOTE_Y, { bg: stop ? c.bad : c.warning, size: 15 });
    } else if (look) {
      pill(ctx, c, 'AUG \u2192 begin here, and methionine', W / 2, NOTE_Y, { bg: c.good, size: 15 });
    }
    drawTableMap(ctx, c, {
      hi: look && look !== START ? look : null,
      also: look && !isStopCodon(look) ? codonsForBead(beadOfCodon(look)) : [],
      tag: 'the whole table',
      note: `${TABLE_COUNTS.named} of ${TABLE_COUNTS.total} name a bead`,
    });
    drawShelf(ctx, c, 566, 662, 304);
    drawKabir(ctx, c, 614, 304, 0.56, this._start === START ? 'proud' : 'think', t);
  }

  /** The reading beat and the typo beat: the same bench. */
  _bench(ctx, c, t) {
    const run = this._run;
    const tape = drawTape(ctx, c, run, {});
    // what the codon under the frame names, floating under it
    const frame = run.going ? run.at : run.released ? run.codons.length - 1 : 0;
    const cx = tape.x0 + frame * 3 * OBS.tile.pitch + OBS.tile.pitch * 1.5;
    const cur = run.going ? run.current : (run.last ?? null);
    if (run.released) drawCaliper(ctx, c, tape.x0 + frame * 3 * OBS.tile.pitch, tape.y, OBS.tile, 0.5);
    if (run.going && cur) {
      const bead = beadOfCodon(cur);
      if (bead) {
        const carry = run.carrying();
        chainBead(ctx, c, bead, cx, OBS.codonY, 17, { glow: true, ...(carry ? { scale: carry.pop } : {}) });
      } else {
        pill(ctx, c, 'no bead', cx, OBS.codonY, { bg: c.bad, size: 15 });
      }
    } else if (run.released && run.last) {
      const bead = beadOfCodon(run.last);
      if (bead) chainBead(ctx, c, bead, cx, OBS.codonY, 17, {});
      else pill(ctx, c, 'no bead', cx, OBS.codonY, { bg: c.bad, size: 15 });
    }
    pill(ctx, c, 'the chain', 36, OBS.rowY, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, this._stateText(), W - 24, OBS.rowY, { bg: this._stateCol(c), size: 15, align: 'right' });
    drawChain(ctx, c, { chain: run.chain, ageAt: (i) => this._land[i] ?? 1, n: 3 });
    // the name under each bead, so the chain reads as words. Only while the
    // chain is short: at four beads the names would touch each other.
    if (run.chain.length <= 3) {
      for (let i = 0; i < run.chain.length; i++) {
        const p = beadAt(i, Math.max(run.chain.length, 3));
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 800, 14);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(aaName(run.chain[i]), p.x, OBS.chain.y + 24);
      }
    }
    this._readings(ctx, c, t);
    // after a typo the ring follows the letter that was changed, so the map
    // shows the bead it names and the other codons that name the same bead
    const hi = run.edit ? run.codons[run.edit.i] : (run.going ? run.current : run.last);
    drawTableMap(ctx, c, {
      hi,
      also: hi && beadOfCodon(hi) ? codonsForBead(beadOfCodon(hi)) : [],
      tag: 'the whole table',
      note: run.edit
        ? `typo: ${run.msg.codons[run.edit.i]} \u2192 ${run.codons[run.edit.i]}`
        : `${SPARE_COUNT} of 20 beads have spare words`,
      noteCol: run.edit ? c.warning : c.accent,
    });
  }

  /** The reading record: one cell per codon, filled in as the frame goes by. */
  _readings(ctx, c, t) {
    const r = OBS.readings;
    drawCard(ctx, c, r.x, r.y, r.w, r.h);
    pill(ctx, c, 'the reading', r.x + 12, r.y + 20, { bg: c.labelMuted, size: 15, align: 'left' });
    const run = this._run;
    const codons = run.codons;
    for (let i = 0; i < codons.length; i++) {
      const cd = codons[i];
      const cx = r.x + 12 + i * r.cw + r.cw / 2;
      const live = run.going && run.at === i;
      const done = run.at > i;
      pill(ctx, c, cd, cx, r.y + 40, {
        bg: live ? c.accent : done ? c.labelMuted : mix(c.bgSurface, c.stroke, 0.55),
        ink: live ? c.bgDeep : c.label,
        size: 16, display: true,
      });
      if (!done && !live) continue;
      const bead = beadOfCodon(cd);
      const pop = popAt(this._land[i] ?? 1, 0);
      if (bead) {
        chainBead(ctx, c, bead, cx, r.y + 74, 16, pop || {});
      } else {
        pill(ctx, c, 'no bead', cx, r.y + 74, { bg: c.bad, size: 14 });
      }
    }
  }

  /** Which of the three messages have been read to the stop, on the top row
   *  so nothing on the bench has to move for it. */
  _tracker(ctx, c) {
    let x = W - 24;
    for (let i = MESSAGES.length - 1; i >= 0; i--) {
      const m = MESSAGES[i];
      const done = !!this._read[m.key];
      const r = done
        ? tickPillLeft(ctx, c, m.tag, x, OBS.chipsY, { bg: c.good, size: 14 })
        : pill(ctx, c, m.tag, x, OBS.chipsY, { bg: c.labelMuted, size: 14, align: 'right' });
      x = r.x0 - 10;
    }
  }

  _stateText() {
    const run = this._run;
    if (run.going) return 'reading';
    if (run.released) return run.noStop ? 'no stop left: the chain runs out' : 'the chain lets go';
    return 'nothing read yet';
  }

  _stateCol(c) {
    const run = this._run;
    if (run.going) return c.accent;
    return run.released ? c.good : c.labelMuted;
  }

  // -- Chips -------------------------------------------------------------------

  _chips(ctx, c, t) {
    const run = this._run;
    if (this.stage === S_LENS) {
      pill(ctx, c, 'the tape, the code, and you', 24, OBS.chipsY,
        { bg: c.labelMuted, size: 15, align: 'left' });
      pill(ctx, c, 'Book VI.3', W - 24, OBS.chipsY, { bg: c.labelMuted, size: 14, align: 'right' });
      return;
    }
    const msg = run.msg;
    pill(ctx, c, `${msg.tag}: ${run.tape}`, 24, OBS.chipsY, { bg: c.labelMuted, size: 15, align: 'left' });
    if (this.stage === S_PLAY) {
      this._tracker(ctx, c);
    } else {
      const read = Math.min(run.at, run.codons.length);
      pill(ctx, c, `${read} of ${run.codons.length} codons read`, W - 24, OBS.chipsY,
        { bg: read > 0 ? c.accent : c.labelMuted, size: 15, align: 'right' });
    }
    if (this.stage === S_FIND) return;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this.stage === S_READ) {
      if (!run.released) {
        pill(ctx, c, 'tap the tape, or press Read the tape', W / 2, FOOT_Y, { bg: c.accent, size: 16, scale: pulse });
      } else {
        pill(ctx, c, 'read all three, then type a typo', W / 2, FOOT_Y, { bg: c.labelMuted, size: 16 });
      }
      return;
    }
    // the typo beat: what is left to do, or what the last typo did
    if (this._verdict) {
      const q = popAt(this._found >= 0 ? this._found : this.age, 0);
      pill(ctx, c, this._verdict.text, W / 2, FOOT_Y, { bg: this._verdict.col, size: 15, ...(q || {}) });
      return;
    }
    const n = Object.keys(this._read).length;
    if (run.edit) {
      const i = run.edit.i;
      pill(ctx, c, `typo in the tape: ${run.msg.codons[i]} \u2192 ${run.codons[i]}`,
        W / 2, FOOT_Y, { bg: c.warning, size: 15 });
    } else if (n < MESSAGES.length) {
      pill(ctx, c, `read all three: ${n} of 3 done`, W / 2, FOOT_Y, { bg: c.accent, size: 16, scale: pulse });
    } else if (this._typoReady()) {
      pill(ctx, c, `${this._typoCodon} \u2192 ${setThird(this._typoCodon, this._typoBase)}`,
        W / 2, FOOT_Y, { bg: c.accent, size: 16, scale: pulse });
    } else {
      pill(ctx, c, 'pick a third letter that differs', W / 2, FOOT_Y, { bg: c.labelMuted, size: 15 });
    }
  }
}

function miniRR(g, x, y, w, h, r) {
  g.beginPath();
  if (typeof g.roundRect === 'function') g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
}
