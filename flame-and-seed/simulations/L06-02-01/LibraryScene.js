/**
 * LibraryScene - blk-l06-02-01-s03 (observe). Ajji's chained master book
 * drawn as a double helix: pick a recipe, watch the copyist find it, unzip
 * it, write the copy beside the recipe's own letters, send the copy out and
 * check the master, then make ten copies and let an hour pass.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens    - the library, the book, the wheel and the strip are all cartoons.
 *   1 Copy    - pick a recipe; the wheel runs to it, opens it, writes five
 *               letters. Read the copy's letters beside the recipe's own.
 *   2 Out     - the copy leaves through the pore. Watch the master: a tick,
 *               a verdict card, and the book unchanged.
 *   3 Many    - ten copies in a row, ten trips out, then an hour at a time
 *               until every one of them has worn out.
 *
 * Canvas: the wheel running down a thread, the unzip bubble opening and
 * closing and copies flying out through a pore are all continuous motion;
 * labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, drawCard, pill, popAt, outBack, alpha, mix, drawMicrobe, rr,
} from '../shared/StoryKit.js';
import {
  NUC, THREAD, RIGHT, PORE_Y, PAGE, FOOT, WHEEL_HOME,
  GENES, GENE_BY_KEY, RECIPES, RECIPE_BY_KEY, GENE_LEN,
  COPIES, HOURS, fadeOf, Copyist, SLOW, FAST, rackSlot,
  drawNucleus, drawBook, drawWheel, drawCopy, drawPairLink, drawPanel, mark,
  drawRnaTile, drawBaseToken, drawEmptyToken, drawBench, drawRack, drawHourRow,
  chipRow,
} from './LibraryKit.js';

const S_LENS = 0, S_PICK = 1, S_OUT = 2, S_MANY = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PICK, dwellMs: null }],
  [{ idx: S_OUT, dwellMs: null }],
  [{ idx: S_MANY, dwellMs: null }],
];

const FLY_S = 0.52;
const HOUR_S = 1.1;
const geneMid = (g) => (g.y0 + g.y1) / 2;

export class LibraryScene extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'One chained book inside a library room. Pick a recipe: the wheel-shaped copyist slides to that gene, opens ' +
    'the double helix there and writes one RNA letter against each DNA letter, so A becomes U, T becomes A, G ' +
    'becomes C and C becomes G. Send the copy out through the pore and the master is unchanged: no letters lost. ' +
    'Then ten copies are made in a row, all ten leave, and an hour at a time they fade, until after five hours ' +
    'every copy has worn out while the master is still whole.';

  static CONTROLS = [
    { type: 'select', id: 'recipe', label: 'Recipe:', options: RECIPES.map((r) => ({ value: r.key, label: r.label })) },
    { type: 'button', id: 'copy', label: 'Copy this recipe' },
    { type: 'button', id: 'out', label: 'Send the copy out' },
    { type: 'button', id: 'ten', label: 'Make ten copies' },
    { type: 'button', id: 'hour', label: 'Let an hour pass' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pick = null;
    this._reset();
  }

  _reset() {
    this._cp = new Copyist(SLOW);
    this._montage = false;
    this._cycle = 0;
    this._flies = [];
    this._made = 0;
    this._out = 0;
    this._sent = false;
    this._sentAt = -9;
    this._hour = 0;
    this._aging = false;
    this._ageT = 0;
    this._celebrated = false;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { rr(g, x - 15, y - 13, 30, 26, 9); g.fillStyle = c.s5; g.fill(); g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fillStyle = c.accent; g.fill(); },
        text: 'the library is a cartoon', sub: 'the nucleus is a bubble' },
      { icon: (g, x, y) => { g.beginPath(); for (let i = 0; i <= 12; i++) { const f = i / 12; const px = x - 15 + f * 30; const py = y + Math.sin(f * 6) * 8; if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); } g.strokeStyle = c.labelMuted; g.lineWidth = 2.5; g.stroke(); },
        text: 'the book is a thread', sub: 'a real one: 2 m, 3 billion letters' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.strokeStyle = c.s5; g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill(); },
        text: 'the copyist is a wheel', sub: 'really a protein with a claw' },
      { icon: (g, x, y) => { for (let i = 0; i < 3; i++) { g.beginPath(); g.rect(x - 13 + i * 10, y - 7, 8, 14); g.fillStyle = [c.s1, c.s5, c.s3][i]; g.fill(); } },
        text: 'the copy is a strip', sub: 'really one single RNA strand' },
    ];
  }

  /** A new beat resets the run, not the recipe. The pick is the learner's:
   *  once they have chosen one, every later beat works on that same recipe,
   *  so the ten copies at beat 3 are ten copies of what they watched being
   *  written. Only a beat reached without a choice yet gets the default. */
  enter(stage) {
    this._reset();
    this._cp = new Copyist(stage === S_MANY ? FAST : SLOW);
    if (stage !== S_LENS && !this._pick) this._pick = 'sprout';
  }

  // -- Controls ------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'recipe') return this.stage === S_OUT;
    if (id === 'copy') return this.stage !== S_PICK;
    if (id === 'out') return this.stage !== S_OUT;
    if (id === 'ten') return this.stage !== S_MANY || this._cp.go || this._out >= COPIES;
    if (id === 'hour' && this._flies.length) return true;
    if (id === 'hour') return this.stage !== S_MANY || this._aging || this._out < COPIES || this._hour >= HOURS;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'copy') return this._cp.go;
    if (id === 'recipe') return this._cp.go;
    return false;
  }

  getControlValue(id) { return id === 'recipe' ? (this._pick ?? RECIPES[0].key) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    this.animateFor();          // a control must wake the loop even if the host does not
    if (id === 'recipe' && RECIPE_BY_KEY[value]) { this._pick = value; this._cp.reset(); }
    else if (id === 'copy') this._startCycle(false);
    else if (id === 'out' && !this._sent) this._flies.push({ t: 0, i: null, to: { x: 510, y: 330 } });
    else if (id === 'ten') this._startCycle(true);
    else if (id === 'hour' && this._out >= COPIES && this._hour < HOURS) { this._aging = true; this._ageT = 0; }
    this.requestUiUpdate?.();
  }

  /** Begin a writing run: one recipe slowly, or ten in a row as a montage. */
  _startCycle(montage) {
    this._montage = montage;
    this._cycle = 0;
    this._made = 0;
    this._cp = new Copyist(montage ? FAST : SLOW);
    this._cp.start();
  }

  pointerDown(p) {
    if (this.stage === S_PICK) {
      for (const g of GENES) {
        if (p.x > 250 && p.x < 344 && Math.abs(p.y - geneMid(g)) < 20) { this._pick = g.key; this._cp.reset(); this.requestUiUpdate?.(); return; }
      }
    }
    if (this.stage === S_OUT && !this._sent && p.x > 300 && p.x < 500 && Math.abs(p.y - PORE_Y) < 44) {
      this._flies.push({ t: 0, i: null, to: { x: 510, y: 330 } });
    }
    if (this.stage === S_MANY && this._out >= COPIES && this._hour < HOURS && !this._aging && p.y > 380 && p.y < 430 && p.x > 380 && p.x < 650) {
      this._aging = true; this._ageT = 0; this.requestUiUpdate?.();
    }
  }

  // -- The model -----------------------------------------------------------------------------

  _cycleEnd() {
    if (this._montage) {
      this._flies.push({ t: 0, i: this._made++, to: rackSlot(this._made - 1) });
      if (++this._cycle >= COPIES) this._cp.stop();
    } else this._cp.stop();
  }

  update(d) {
    for (const f of this._flies) f.t += d;
    const landed = this._flies.filter((f) => f.t >= FLY_S);
    if (landed.length) {
      this._flies = this._flies.filter((f) => f.t < FLY_S);
      for (const f of landed) {
        if (f.i == null) { this._sent = true; this._sentAt = this._clock; } else this._out++;
      }
      this.requestUiUpdate?.();
    }
    if (this._aging) {
      this._ageT += d;
      if (this._ageT >= HOUR_S) { this._aging = false; this._hour++; this.requestUiUpdate?.(); }
    }
    if (this._cp.step(d, this._clock) === 'cycle') this._cycleEnd();
    if (!this._celebrated && this.stage === S_MANY && this._hour >= HOURS && this._out >= COPIES) {
      this._celebrated = true;
      this.celebrate(510, 250, 30);
    }
  }

  busy() { return this._cp.go || this._flies.length > 0 || this._aging; }

  // -- Draw ----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawTags(ctx, c);
    this._drawRoom(ctx, c, t);
    drawShelf(ctx, c, 12, 668, 472);
    if (this.stage === S_LENS) return;
    if (this.stage === S_PICK) this._drawPage(ctx, c, t);
    else if (this.stage === S_OUT) this._drawOut(ctx, c, t);
    else this._drawMany(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  _drawTags(ctx, c) {
    const rows = {
      [S_LENS]: [['the library', c.s5], ['one chained book', c.labelMuted]],
      [S_PICK]: [['master: intact', c.good], [`copy: ${this._lettersNow()} of ${GENE_LEN}`, c.labelMuted], [`recipe: ${this._pick ?? '-'}`, c.labelMuted]],
      [S_OUT]: [['master: intact', c.good], ['copy: out', c.accent], ['letters lost: 0', c.good]],
      [S_MANY]: [['master: intact', c.good], [`copies out: ${this._out} of ${COPIES}`, c.accent], [`left whole: ${this._whole()}`, c.warning]],
    }[this.stage];
    chipRow(ctx, c, rows.map(([text, bg]) => ({ text, bg })), 14, 24, { gap: 10 });
  }

  /** The room: the nucleus, the book inside it, the wheel, and the pore. */
  _drawRoom(ctx, c, t) {
    const flying = this._flies.length > 0;
    drawNucleus(ctx, c, { poreY: PORE_Y, poreOpen: flying ? 1 : 0 });
    const w = this._wheel();
    drawBook(ctx, c, {
      pick: this._pick, head: w.open > 0.02 ? w.y : null, open: w.open, t,
    });
    if (this._pick) {
      const g = GENE_BY_KEY[this._pick];
      for (const gg of GENES) {
        const on = gg.key === this._pick;
        pill(ctx, c, gg.label, NUC.x + NUC.w - 14, geneMid(gg), {
          bg: on ? c[gg.col] : mix(c.bgSurface, c.labelMuted, 0.75), size: 15, align: 'right',
        });
      }
      if (this._sent || this.stage === S_MANY) {
        mark(ctx, c, THREAD.cx + 66, geneMid(g), true, 11);
      }
    }
    if (!w.working) {
      pill(ctx, c, 'the copyist', WHEEL_HOME.x + 44, WHEEL_HOME.y, { bg: c.s5, size: 15, align: 'left' });
    }
    drawWheel(ctx, c, w.x, w.y, 22, t, { mood: w.mood, spin: t * 0.5, claws: w.claws !== false });
  }

  /** Where the wheel is, and how far the helix is open under it. */
  _wheel() { return this._cp.wheel(this._pick ? GENE_BY_KEY[this._pick] : null); }

  /** How many letters of the copy are on the page right now. */
  _lettersNow() { return this._cp.letters; }

  _whole() {
    let n = 0;
    for (let i = 0; i < this._out; i++) if (fadeOf(this._hour, i) < 1) n++;
    return n;
  }

  /** Beat 1: the working page, template over copy, and the copy as one strand. */
  _drawPage(ctx, c, t) {
    drawPanel(ctx, c, 'the page you copied', c.s5);
    const r = this._pick ? RECIPE_BY_KEY[this._pick] : null;
    const x = (k) => PAGE.cx + (k - (GENE_LEN - 1) / 2) * PAGE.step;
    pill(ctx, c, 'DNA: the template', RIGHT.x + 12, 124, { bg: c.labelMuted, size: 15, align: 'left' });
    if (r) {
      for (let k = 0; k < GENE_LEN; k++) drawBaseToken(ctx, c, r.template[k], x(k), PAGE.yT, PAGE.r, t, {});
      const n = this._lettersNow();
      for (let k = 0; k < GENE_LEN; k++) {
        if (k < n) {
          drawPairLink(ctx, c, r.template[k], x(k), PAGE.yT + PAGE.r + 9, PAGE.yC - PAGE.r - 9);
          const p = k === n - 1 && n < GENE_LEN ? Math.min(1, (this._clock - this._cp.shownAt) / 0.22) : 1;
          drawRnaTile(ctx, c, r.mrna[k], x(k), PAGE.yC, PAGE.r * (0.66 + 0.34 * p), { alpha: p });
        } else {
          drawEmptyToken(ctx, c, x(k), PAGE.yC, PAGE.r, c.labelMuted);
        }
      }
      pill(ctx, c, 'mRNA: the copy', RIGHT.x + 12, 300, { bg: n === GENE_LEN ? c.good : c.labelMuted, size: 15, align: 'left' });
      // the same letters, as one strand
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(PAGE.cx, PAGE.yC + PAGE.r + 12); ctx.lineTo(PAGE.cx, 356);
      ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.lineWidth = 2; ctx.setLineDash([4, 5]);
      ctx.stroke(); ctx.restore();
      drawCopy(ctx, c, r.mrna, PAGE.cx, 380, { alpha: n === 0 ? 0.25 : 1, bw: 15, h: 20 });
      pill(ctx, c, 'one strand', PAGE.cx, 412, { bg: c.s5, size: 15 });
      pill(ctx, c, 'then send it out', PAGE.cx, 446, { bg: c.labelMuted, size: 14 });
    }
    if (!this._pick) {
      pill(ctx, c, 'pick a recipe', PAGE.cx, 230, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beat 2: the copy on its way out, and the master, unchanged. */
  _drawOut(ctx, c, t) {
    drawPanel(ctx, c, this._sent ? 'the copy is out' : 'the copy is still inside', c.s5);
    const r = this._pick ? RECIPE_BY_KEY[this._pick] : null;
    const q = this._sent ? popAt(this._sentAt, 0) : null;
    drawCard(ctx, c, RIGHT.x + 12, 92, RIGHT.w - 24, 104);
    if (this._sent) {
      pill(ctx, c, 'master: intact', PAGE.cx, 126, { bg: c.good, size: 17, ...(q || {}) });
      pill(ctx, c, 'letters lost: 0', PAGE.cx, 166, { bg: c.good, size: 15, ...(q || {}) });
    } else {
      pill(ctx, c, 'the master', PAGE.cx, 144, { bg: c.s5, size: 16 });
    }
    // the copy, in the pore and then on its way to the bench
    if (r && this._sent) drawCopy(ctx, c, r.mrna, 510, 330, { bw: 15, h: 20 });
    else if (r) drawCopy(ctx, c, r.mrna, 362, PORE_Y, { alpha: 0.4, bw: 13, h: 18 });
    this._drawFlights(ctx, c, r);
    drawBench(ctx, c, 380, 640, 344);
    drawMicrobe(ctx, 424, 331, 13, c.s3, t, { face: true, ph: 1 });
    drawMicrobe(ctx, 600, 331, 13, c.s7, t, { face: true, ph: 2.4 });
    pill(ctx, c, 'the workshop', 510, 372, { bg: c.labelMuted, size: 15 });
    if (this._sent) {
      pill(ctx, c, 'the book is the same', 510, 424, { bg: c.good, size: 15, ...(q || { scale: 0.7 }) });
    } else {
      pill(ctx, c, 'send the copy out', 510, 250, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beat 3: ten copies on the workshop's shelf, and the hours going by. */
  _drawMany(ctx, c, t) {
    drawPanel(ctx, c, 'ten copies of one recipe', c.s5);
    const r = this._pick ? RECIPE_BY_KEY[this._pick] : null;
    pill(ctx, c, this._pick ? `one recipe: ${this._pick}` : 'ten copies', PAGE.cx, 88, { bg: c.s5, size: 15 });
    if (r) drawRack(ctx, c, r.mrna, this._out, this._hour);
    // Only copies that have actually been made can be worn out, so the tally
    // is over the copies that exist. An empty shelf reads 0 of 0, not 10 of 10.
    pill(ctx, c, `worn out: ${this._out - this._whole()} of ${this._out}`, PAGE.cx, 300,
      { bg: c.warning, size: 15 });
    drawHourRow(ctx, c, this._hour, t);
    this._drawFlights(ctx, c, r);
  }

  /** Every copy on its way out of the pore, at once if need be. */
  _drawFlights(ctx, c, r) {
    if (!r) return;
    for (const f of this._flies) {
      const u = Math.min(1, f.t / FLY_S);
      const x = 362 + (f.to.x - 362) * outBack(u);
      const y = PORE_Y + (f.to.y - PORE_Y) * u;
      drawCopy(ctx, c, r.mrna, x, y, { bw: 13, h: 18 });
    }
  }

  /** The instruction bar under the two panels. */
  _drawFoot(ctx, c, t) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(14, 482); ctx.lineTo(666, 482);
    ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this.stage === S_PICK) {
      const items = [];
      if (!this._pick) items.push({ text: 'pick a recipe', bg: c.accent, size: 15, pop: pulse });
      else if (!this._cp.done) items.push({ text: this._cp.go ? 'watch it write' : 'copy this recipe', bg: c.accent, size: 15, pop: this._cp.go ? 1 : pulse });
      else items.push({ text: 'the copy is ready', bg: c.good, size: 15 });
      chipRow(ctx, c, items, 16, FOOT.y);
    } else if (this.stage === S_OUT) {
      chipRow(ctx, c, this._sent
        ? [{ text: 'the copy left', bg: c.good, size: 15 }, { text: 'the master did not', bg: c.good, size: 15 }]
        : [{ text: 'send the copy out', bg: c.accent, size: 15, pop: pulse }], 16, FOOT.y);
    } else {
      const items = [];
      if (this._out < COPIES) items.push({ text: this._cp.go ? 'ten copies, in a row' : 'make ten copies', bg: c.accent, size: 15, pop: this._cp.go ? 1 : pulse });
      else if (this._hour < HOURS) items.push({ text: this._aging ? 'an hour goes by' : 'let an hour pass', bg: c.accent, size: 15, pop: this._aging ? 1 : pulse });
      else {
        items.push({ text: `all ${COPIES} worn out`, bg: c.warning, size: 15 });
        items.push({ text: 'the master: intact', bg: c.good, size: 15 });
      }
      chipRow(ctx, c, items, 16, FOOT.y);
    }
  }
}

