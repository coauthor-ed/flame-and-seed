/**
 * FourFamiliesScene - blk-l04-08-06-s02 (observe). Ajji's bench: a sample dish
 * under the brass Lens, the Lens walks the sample tagging every molecule by
 * family, and a ledger below fills in one row per sample - fats, sugars,
 * proteins, nucleotide units, RNA, DNA. Every column counts molecules except
 * the fourth, which counts the units the RNA and DNA strands are made of, and
 * is headed 'nucleotide units' so it is never read as a fifth family.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - the walk runs 100 million x faster; one drawn protein stands
 *               for thousands of kinds; folded is told from unfolded by whether
 *               the pocket fits, DNA by whether it zips.
 *   1 Oil     - walk the diya oil. Twenty-four triglycerides and nothing else:
 *               every other column stays at zero.
 *   2 Live    - walk the live seed. Sugars, fats, RNA, DNA - and the proteins
 *               column reads 9, folded. That column is lit.
 *   3 Boiled  - walk the boiled seed. The same numbers in every column, the
 *               proteins column now reads 9, unfolded, and the DNA column
 *               still reads 1, intact.
 *   4 Units   - the boiled ledger again, with the fourth column, RNA and DNA
 *               lit and the arithmetic written under them: 2 x 60 + 1 x 600.
 *
 * Canvas: the Lens sweeping, molecules lighting up as they are tagged and the
 * ledger filling are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, drawCard, pill, popAt, font, alpha, mix, darken, rr,
} from '../shared/StoryKit.js';
import {
  SAMPLES, SAMPLE_BY_KEY, COLUMNS, FAMILIES, WALK_N, WALK_S, SETTLE_S,
  RNA_UNITS, DNA_UNITS,
  Walk, cells, nucStrands, verdict, molCol, drawMolecule, drawDish, drawLens,
  drawLensGlint, drawSampleIcon, drawHelix,
} from './FourFamiliesKit.js';

const S_LENS = 0, S_OIL = 1, S_LIVE = 2, S_BOIL = 3, S_UNITS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_OIL, dwellMs: null }],
  [{ idx: S_LIVE, dwellMs: null }],
  [{ idx: S_BOIL, dwellMs: null }],
  [{ idx: S_UNITS, dwellMs: null }],
];
/** The sample each beat names, in the slide's order. */
const BEAT_SAMPLE = { [S_OIL]: 'oil', [S_LIVE]: 'live', [S_BOIL]: 'boiled', [S_UNITS]: 'boiled' };
/** What each beat tells the learner to look at. */
const BEAT_NOTE = {
  [S_LIVE]: 'note the proteins',
  [S_BOIL]: 'note the proteins and DNA',
  [S_UNITS]: 'the 720 is units, not molecules',
};
/** Which ledger columns a beat lights. */
const BEAT_COLS = { [S_LIVE]: ['prot'], [S_BOIL]: ['prot', 'dna'], [S_UNITS]: ['nuc', 'rna', 'dna'] };

/** Where everything sits on the 680 x 520 design space. */
const LAY = {
  stripY: 42,
  stripX: 20,
  dish: { cx: 140, cy: 160, r: 108 },
  lensR: 86,
  shelfY: 272,
  tally: {
    x: 272, y: 54, w: 392, h: 206, titleY: 78, rowY: [110, 150, 190, 230],
    iconX: 314, nameX: 348, statX: 650,
  },
  led: {
    x: 16, y: 292, w: 648, h: 222, headY: 328, rowY: [366, 408, 450], subDy: 22,
    // colX0/labelX leave room for the wider 'nucleotide units' header chip.
    iconX: 36, labelX: 140, colX0: 156, colGap: 8, panelY: 296, panelH: 190, verdictY: 498,
  },
};

export class FourFamiliesScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only a walk moves the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'The Lens walks a sample of oil or seed and tags every molecule by family, and a ledger below counts them. ' +
    'The diya oil gives twenty-four fats and nothing else: no sugars, no proteins, no tape. The live seed gives ' +
    '4 fats, 8 sugars, 9 proteins all folded with a pocket for their molecule, 720 nucleotide units, which is the ' +
    '2 short RNA strands and the 1 intact DNA helix counted smaller, and 3 nucleotide chains. The boiled seed ' +
    'gives exactly the same numbers in every column, except that its 9 proteins are all unfolded and tangled, ' +
    'its 2 RNA strands are in pieces, and its DNA is still intact. Same molecules, a difference in shape only.';

  static CONTROLS = [
    {
      type: 'select', id: 'sample', label: 'Sample:', options: [
        { value: 'oil', label: 'diya oil' },
        { value: 'live', label: 'live seed' },
        { value: 'boiled', label: 'boiled seed' },
      ],
    },
    { type: 'button', id: 'walk', label: 'Walk the Lens' },
    { type: 'button', id: 'over', label: 'Start over' },
  ];

  constructor(container, config) {
    super(container, config);
    this._key = 'oil';
    this._rec = {};              // the ledger: sample key -> finished tally
    this._walk = new Walk(this._key);
    this._scanAge = -1;          // seconds into the current walk; -1 when not walking
    this._scanWritten = false;
    this._doneAge = -1;          // seconds since the last walk finished; -1 when none
    this._cheerAge = -1;         // seconds since the two seeds were both read
    this._cheered = false;
    this._shown = null;          // the tally the glossary card is showing
    this._chips = [];            // last frame's strip chip boxes, for hit-testing
    this._cols = null;           // ledger column centres, measured once
  }

  // -- The Lens honesty card ---------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.accent;
          g.fill();
          g.beginPath();
          g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y - 6); g.lineTo(x, y + 8);
          g.closePath();
          g.fillStyle = c.bgDeep;
          g.fill();
          g.beginPath();
          g.arc(x, y, 15, 0, Math.PI * 2);
          g.strokeStyle = c.s2;
          g.lineWidth = 4;
          g.stroke();
        },
        text: 'the walk runs 100 million x',
        sub: `${WALK_N} molecules, one at a time`,
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.ellipse(x, y, 16, 13, 0, 0, Math.PI * 2);
          g.fillStyle = c.s5;
          g.fill();
          g.beginPath();
          g.ellipse(x + 7, y - 1, 6, 5, 0, 0, Math.PI * 2);
          g.fillStyle = darken(c.s5, 0.5);
          g.fill();
          g.beginPath();
          g.ellipse(x + 7, y - 1, 3.5, 3, 0, 0, Math.PI * 2);
          g.fillStyle = c.broth;
          g.fill();
        },
        text: 'one drawn protein = 1000 kinds',
        sub: 'the Lens reads a tiny piece',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 16, y + 9); g.lineTo(x - 10, y - 8); g.lineTo(x + 10, y - 8); g.lineTo(x + 16, y + 9);
          g.closePath();
          g.fillStyle = c.s7;
          g.fill();
          g.beginPath();
          g.moveTo(x - 6, y - 4); g.lineTo(x - 4, y + 3); g.lineTo(x - 1, y - 4);
          g.moveTo(x + 2, y - 4); g.lineTo(x + 5, y + 3); g.lineTo(x + 7, y - 4);
          g.strokeStyle = c.bgDeep;
          g.lineWidth = 2.5;
          g.lineCap = 'round';
          g.stroke();
        },
        text: 'folded or not: does the pocket fit?',
        sub: 'DNA: zipped, so intact',
      },
    ];
  }

  // -- Beats -------------------------------------------------------------------------

  /**
   * The ledger is deliberately NOT cleared here: the three samples are one
   * reading, walked across three beats, and a lesson resumed at beat 3 must
   * still show what beats 1 and 2 found. Only the walk in progress is reset.
   */
  enter(stage) {
    this._scanAge = -1;
    this._scanWritten = false;
    this._doneAge = -1;
    this._shown = null;
    const wanted = BEAT_SAMPLE[stage];
    if (wanted && !this._rec[wanted]) this._setSample(wanted);
    this._walk.reset(this._key);
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------------

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this.walking(); }
  getControlValue(id) { return id === 'sample' ? this._key : undefined; }

  onControlChange(id, value) {
    this.animateFor?.();                 // a walk must not wait for the host's 8 s
    if (!this._guard(id)) return;
    if (id === 'sample') this._setSample(value);
    else if (id === 'walk') this._startWalk();
    else if (id === 'over') { this._rec = {}; this._cheered = false; this._cheerAge = -1; this._setSample(this._key); }
    this.requestUiUpdate?.();
  }

  // -- Model -------------------------------------------------------------------------

  _setSample(key) {
    if (!SAMPLE_BY_KEY[key]) return;
    if (key !== this._key) {
      this._key = key;
      this._scanAge = -1;
      this._scanWritten = false;
      this._doneAge = -1;
      this._shown = null;
    }
    this._walk.reset(this._key);
  }

  _startWalk() {
    this._walk.reset(this._key);
    this._scanAge = 0;
    this._scanWritten = false;
    this._doneAge = -1;
    this._shown = this._walk.tally;
  }

  walking() { return this._scanAge >= 0 && this._scanAge < WALK_S; }

  update(d) {
    // The clock keeps running a beat past the last tag, so the ledger row and
    // its verdict chip land while the loop is still awake.
    if (this._scanAge >= 0 && this._scanAge < WALK_S + SETTLE_S) {
      this._scanAge = Math.min(WALK_S + SETTLE_S, this._scanAge + d);
      if (this._scanAge < WALK_S) {
        this._walk.advance(this._scanAge / WALK_S);
        this._shown = this._walk.tally;
      }
    }
    if (this._scanAge >= WALK_S && !this._scanWritten) {
      this._scanWritten = true;
      this._walk.advance(1);              // the last tag lands on the frame the clock runs out
      this._shown = this._walk.tally;
      this._rec[this._key] = { ...this._walk.tally };
      this._doneAge = 0;
      if (!this._cheered && this._rec.live && this._rec.boiled) {
        this._cheered = true;
        this._cheerAge = 0;
        this.celebrate(340, 430, 34);
      }
      this.requestUiUpdate?.();
    }
    if (this._doneAge >= 0) this._doneAge = Math.min(4, this._doneAge + d);
    if (this._cheerAge >= 0) this._cheerAge = Math.min(4, this._cheerAge + d);
  }

  busy() { return this._scanAge >= 0 && this._scanAge < WALK_S + SETTLE_S; }

  // -- Pointer: a tap on a sample chip, or anywhere in the dish, walks the Lens -------

  pointerUp(p) {
    if (this.stage === S_LENS || this.walking()) return;
    for (const ch of this._chips) {
      if (p.x >= ch.x0 - 6 && p.x <= ch.x0 + ch.w + 6 && Math.abs(p.y - LAY.stripY) < 20) {
        this._setSample(ch.key);
        this.requestUiUpdate?.();
        return;
      }
    }
    if (Math.hypot(p.x - LAY.dish.cx, p.y - LAY.dish.cy) <= LAY.dish.r) this._startWalk();
  }

  // -- Drawing -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, LAY.shelfY);
    this._strip(ctx, c, t);
    this._bench(ctx, c, t);
    this._tally(ctx, c);
    this._ledger(ctx, c, t);
  }

  /** The three sample chips (tappable) and the one instruction the beat gives. */
  _strip(ctx, c, t) {
    this._chips = [];
    let px = LAY.stripX;
    for (const s of SAMPLES) {
      const on = s.key === this._key;
      const w = pill(ctx, c, s.name, px, LAY.stripY, {
        bg: on ? c.accent : muted(c), size: 15, align: 'left',
      });
      this._chips.push({ key: s.key, x0: w.x0, w: w.w });
      px += w.w + 10;
    }
    const note = this._context();
    pill(ctx, c, note.text, 664, LAY.stripY, {
      bg: bgOf(c, note.bg), size: 15, align: 'right', scale: note.pulse ? 1 + 0.05 * Math.sin(t * 5) : 1,
    });
  }

  /**
   * The single instruction on show: the verdict that just landed, else the
   * order to walk, else what the beat tells the learner to note.
   */
  _context() {
    if (this._doneAge >= 0 && this._doneAge < 2.2 && this._rec[this._key]) {
      return { text: verdict(this._key, this._rec[this._key]), bg: 'good' };
    }
    if (!this._rec[this._key]) return { text: `walk the ${SAMPLE_BY_KEY[this._key].name}`, bg: 'accent', pulse: true };
    const note = BEAT_NOTE[this.stage];
    if (note) return { text: note, bg: 'warning' };
    return { text: verdict(this._key, this._rec[this._key]), bg: 'good' };
  }

  /** The dish, the Lens, and the crowd of molecules under it. */
  _bench(ctx, c, t) {
    const d = LAY.dish;
    drawDish(ctx, c, { cx: d.cx, cy: d.cy, r: d.r, key: this._key, t });
    const walking = this.walking();
    const u = this._scanAge < 0 ? 0 : Math.min(1, this._scanAge / WALK_S);
    const done = u;
    const dull = mix(c.labelMuted, c.bgSurface, 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.arc(d.cx, d.cy, LAY.lensR - 2, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < WALK_N; i++) {
      const p = this._walk.pts[i];
      const kind = this._walk.items[i];
      const x = d.cx + p.ax;
      const y = d.cy + p.ay + Math.sin(t * 1.2 + p.ph) * 2.6;
      const s = molSize(kind);
      if (i < this._walk.tagged) {
        const a = this._walk.tagAge(done, i);
        const pop = a < 0.6 ? 1 + 0.4 * Math.exp(-7 * a) : 1;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(pop, pop);
        drawMolecule(ctx, c, kind, 0, 0, s, { t });
        ctx.restore();
        if (a < 0.9) {
          ctx.save();
          ctx.globalAlpha *= 1 - a / 0.9;
          ctx.beginPath();
          ctx.arc(x, y, s * 2, 0, Math.PI * 2);
          ctx.strokeStyle = molCol(c, kind);
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
      } else {
        drawMolecule(ctx, c, kind, x, y, s, { t, col: dull, alpha: 0.85, mood: 'strain' });
      }
    }
    if (this._scanAge >= 0) {
      const sx = d.cx + this._walk.scanX(u);
      ctx.save();
      ctx.globalAlpha *= walking ? 0.9 : 0.3;
      rr(ctx, sx - 15, d.cy - LAY.lensR, 30, LAY.lensR * 2, 8);
      ctx.fillStyle = alpha(c.accent, 0.2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx, d.cy - LAY.lensR); ctx.lineTo(sx, d.cy + LAY.lensR);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    drawLens(ctx, c, { cx: d.cx, cy: d.cy, r: LAY.lensR, t });
    drawLensGlint(ctx, c, d.cx, d.cy, LAY.lensR, t);
  }

  /** What this walk found so far, family by family, each with its own shape. */
  _tally(ctx, c) {
    const k = LAY.tally;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    pill(ctx, c, '100 million x', k.x + 14, k.titleY, { bg: c.s5, size: 14, align: 'left' });
    const stat = this._statusText(c);
    pill(ctx, c, stat.text, k.x + k.w - 14, k.titleY, { bg: stat.bg, size: 14, align: 'right' });
    const t2 = this._shown;
    FAMILIES.forEach((f, i) => {
      const y = k.rowY[i];
      const here = !!t2 && f.n(t2) > 0;
      this._famIcon(ctx, c, f.key, k.iconX, y, here ? c[f.col] : muted(c), here ? 1 : 0.55);
      pill(ctx, c, f.name, k.nameX, y, { bg: here ? c[f.col] : muted(c), size: 14, align: 'left' });
      const word = famWord(f.key, t2);
      const ok = f.key !== 'prot' || !!t2?.folded;
      pill(ctx, c, word, k.statX, y, {
        bg: here ? (ok ? c.good : c.warning) : muted(c), size: 14, align: 'right',
      });
    });
  }

  /** The glossary mark for one family, drawn at glossary size. */
  _famIcon(ctx, c, key, x, y, col, a) {
    if (key === 'fat') { drawMolecule(ctx, c, 'fat', x, y, 13, { col, alpha: a }); return; }
    if (key === 'sugar') { drawMolecule(ctx, c, 'sugar', x, y, 14, { col, alpha: a, n: 2 }); return; }
    if (key === 'prot') { drawMolecule(ctx, c, 'folded', x, y, 14, { col, alpha: a }); return; }
    drawHelix(ctx, c, x, y, { n: 3, half: 11, h: 36, r: 7, letters: 'AGC', col, alpha: a });
  }

  _statusText(c) {
    if (this.walking()) return { text: `tagged ${this._walk.tagged} of ${WALK_N}`, bg: c.accent };
    if (this._scanAge >= 0) return { text: 'walked', bg: c.good };
    if (this._rec[this._key]) return { text: 'read', bg: c.good };
    return { text: 'not read', bg: muted(c) };
  }

  /** The ledger: one row per sample, one column per family, and the shape word. */
  _ledger(ctx, c, t) {
    const k = LAY.led;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    const cols = this._colCentres();
    // The columns the beat tells the learner to note, lit behind the numbers.
    for (const key of BEAT_COLS[this.stage] ?? []) {
      const i = COLUMNS.findIndex((col) => col.key === key);
      if (i < 0) continue;
      const w = this._w(COLUMNS[i].name, 14) + 14;
      rr(ctx, cols[i] - w / 2, k.panelY, w, k.panelH, 10);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.12);
      ctx.fill();
      rr(ctx, cols[i] - w / 2, k.panelY, w, k.panelH, 10);
      ctx.strokeStyle = alpha(c.accent, 0.7);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    COLUMNS.forEach((col, i) => pill(ctx, c, col.name, cols[i], k.headY, { bg: c[col.col], size: 14 }));
    SAMPLES.forEach((s, i) => {
      const y = k.rowY[i];
      const rec = this._rec[s.key];
      const on = s.key === this._key;
      drawSampleIcon(ctx, c, s.key, k.iconX, y, 22, t, { alpha: rec || on ? 1 : 0.5 });
      // The chip colour carries the state: accent = the sample under the Lens,
      // s5 = read, grey = not read. No tick is drawn; the font has no glyph.
      pill(ctx, c, s.row, k.labelX, y, {
        bg: on ? c.accent : (rec ? c.s5 : muted(c)), size: 15, align: 'right',
      });
      const cell = rec ? cells(rec) : null;
      COLUMNS.forEach((col, j) => {
        const v = cell ? cell[col.key] : { n: 0, sub: '' };
        if (v.n > 0) pill(ctx, c, `${v.n}`, cols[j], y, { bg: c[col.col], size: 15 });
        else this._zero(ctx, c, cols[j], y);
        if (v.sub) this._sub(ctx, c, v, col, cols[j], y + k.subDy);
      });
    });
    this._verdict(ctx, c);
  }

  /** A cell the walk found nothing in: plain grey type, no chip. */
  _zero(ctx, c, x, y) {
    ctx.save();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0', x, y + 1);
    ctx.restore();
  }

  /** The shape word under a count, in the colour that state deserves. */
  _sub(ctx, c, v, col, x, y) {
    ctx.save();
    ctx.fillStyle = v.sub === 'unfolded' ? c.warning
      : col.key === 'rna' ? c.s4
        : col.key === 'dna' ? c.good : c[col.col];
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(v.sub, x, y);
    ctx.restore();
  }

  /**
   * The resolve: both seeds read, and the two rows say the same thing. On the
   * last beat the slide is doing the arithmetic instead - where the 720 in the
   * fourth column comes from - so that is what the footer line says.
   */
  _verdict(ctx, c) {
    if (this.stage === S_UNITS) {
      let ux = 150;
      ux += pill(ctx, c, `2 x ${RNA_UNITS}`, ux, LAY.led.verdictY, { bg: c.s4, size: 16, align: 'left' }).w + 8;
      ux += pill(ctx, c, '+', ux, LAY.led.verdictY, { bg: c.labelMuted, size: 16, align: 'left' }).w + 8;
      ux += pill(ctx, c, `1 x ${DNA_UNITS}`, ux, LAY.led.verdictY, { bg: c.s7, size: 16, align: 'left' }).w + 8;
      pill(ctx, c, `= ${RNA_UNITS * 2 + DNA_UNITS} units`, ux, LAY.led.verdictY, { bg: c.s3, size: 16, align: 'left' });
      return;
    }
    if (this._cheerAge < 0) return;
    let x = 150;
    x += pill(ctx, c, 'same molecules', x, LAY.led.verdictY, {
      bg: c.good, size: 16, align: 'left', ...(popAt(this._cheerAge, 0.1) || {}),
    }).w + 10;
    pill(ctx, c, 'a difference in shape', x, LAY.led.verdictY, {
      bg: c.warning, size: 16, align: 'left', ...(popAt(this._cheerAge, 0.35) || {}),
    });
  }

  /** Measured column centres, so the header chips and the counts always line up. */
  _colCentres() {
    if (!this._cols) {
      const out = [];
      let x = LAY.led.colX0;
      for (const col of COLUMNS) {
        const w = this._w(col.name, 14);
        out.push(x + w / 2);
        x += w + LAY.led.colGap;
      }
      this._cols = out;
    }
    return this._cols;
  }

  /** Width a chip of this text and size will take, measured on the real font. */
  _w(text, size = 15) {
    const ctx = this._ctx;
    if (!ctx || !this.colors) return text.length * size * 0.55 + 24;
    ctx.save();
    ctx.font = font(this.colors, 800, size);
    const w = ctx.measureText(text).width + 24;
    ctx.restore();
    return w;
  }
}

// -- Small pure helpers ----------------------------------------------------------------

/** The grey a chip takes when there is nothing to say yet. */
function muted(c) { return c.labelMuted; }

/** Resolve a context chip's background key against the loaded theme. */
function bgOf(c, key) {
  if (key === 'muted') return muted(c);
  return c[key] ?? c.accent;
}

/** The size a molecule is drawn at under the Lens, by kind. */
function molSize(kind) {
  if (kind === 'fat') return 6.5;
  if (kind === 'rna' || kind === 'rna-cut') return 8.5;
  return 8;
}

/**
 * The word under a family count: how many, and in what shape. The fourth
 * family is counted in chains, not units, so it reads the same way as the
 * other three. The chip colour already says "read", so no tick is drawn.
 */
function famWord(key, t) {
  if (!t) return 'not read';
  if (key === 'fat') return t.fat ? String(t.fat) : 'none';
  if (key === 'sugar') return t.sugar ? String(t.sugar) : 'none';
  if (key === 'prot') {
    if (t.folded) return `${t.folded} folded`;
    if (t.loose) return `${t.loose} loose`;
    return 'none';
  }
  const chains = nucStrands(t);
  if (!chains) return 'none';
  return chains === 1 ? '1 strand' : `${chains} strands`;
}
