/**
 * LibraryScene-labelled - blk-l06-02-01-s04 (explain). Transcription in five
 * beats: the copyist working down the book, the copy leaving for the
 * workshop, ten copies in a row and a hundred copyists at once, the copies
 * wearing out, and the rule itself. Every beat has its own little live
 * control, so none of them is a slideshow.
 *
 * Beats (splitSteps() counts 5):
 *   0 Work   - RNA polymerase on the template strand: unzips ahead, zips
 *              shut behind, five letters written, and it lets go at the end.
 *   1 Name   - the copy leaves for the workshop: transcription, writing
 *              across, and an mRNA is a messenger.
 *   2 Master - the helix has zipped shut, every letter in place. Ten copies
 *              in a row, then a hundred copyists on different genes at once.
 *   3 Fade   - the copies are short-lived. An hour at a time, each one fades.
 *   4 Rule   - the five parts of the rule, and the whole thing replayed.
 *
 * Canvas: the wheel running down the thread, copies flying out through the
 * pore and a rack of copies fading are continuous motion; labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  drawWall, drawShelf, drawCard, pill, popAt, outBack, alpha, drawMicrobe,
} from '../shared/StoryKit.js';
import {
  NUC, THREAD, RIGHT, PORE_Y, PAGE, FOOT, WHEEL_HOME,
  GENE_BY_KEY, RECIPE_BY_KEY, GENE_LEN,
  COPIES, HOURS, fadeOf, Copyist, SLOW,
  drawNucleus, drawBook, drawWheel, drawCopy, drawPairLink, drawPanel,
  drawRnaTile, drawBaseToken, drawEmptyToken, drawBench,
  drawRack, drawHourRow, drawMiniWheels, chipRow, mark,
} from './LibraryKit.js';

const S_WORK = 0, S_NAME = 1, S_MASTER = 2, S_FADE = 3, S_RULE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_WORK, dwellMs: null }],
  [{ idx: S_NAME, dwellMs: null }],
  [{ idx: S_MASTER, dwellMs: null }],
  [{ idx: S_FADE, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
];

const FLY_S = 0.9;
const HOUR_S = 1.0;
const RECAP_S = 4.4;          // beat 4's replay: 1.7 s out, then 2.7 s fading
const geneMid = (g) => (g.y0 + g.y1) / 2;
const RECIPE = 'sprout';
const R = RECIPE_BY_KEY[RECIPE];
const GENE = GENE_BY_KEY[RECIPE];

export class LibrarySceneLabelled extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Transcription. A wheel-shaped enzyme, RNA polymerase, runs to a gene, opens the double helix there and ' +
    'reads one strand, the template, writing one RNA letter against each DNA letter: U across from A, A across ' +
    'from T, C across from G and G across from C. It unzips ahead of itself and zips shut behind, and lets go at ' +
    'the end of the gene. The copy is a single strand of messenger RNA, mRNA, and it leaves the nucleus for the ' +
    'workshop. The master is untouched: the helix has zipped shut with every letter in place, ten copies can be ' +
    'made in a row and a hundred copyists can work on different genes at once. The copies do not last: an hour at ' +
    'a time each one fades, and after five hours every copy has worn out while the master is still whole.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Copy it again' },
    { type: 'button', id: 'out', label: 'Send the copy out' },
    { type: 'button', id: 'ten', label: 'Ten copies in a row' },
    { type: 'button', id: 'hundred', label: 'A hundred copyists' },
    { type: 'button', id: 'hour', label: 'Let an hour pass' },
    { type: 'button', id: 'recap', label: 'Play it once more' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cp = new Copyist(SLOW);
    this._pick = RECIPE;
    this._reset();
  }

  _reset() {
    this._cp = new Copyist(SLOW);
    this._flies = [];
    this._out = 0;
    this._made = 0;
    this._sent = false;
    this._sentAt = -9;
    this._hour = 0;
    this._aging = false;
    this._ageT = 0;
    this._ten = 0;          // 0..1, the ten-in-a-row strip playing
    this._tenGo = false;
    this._grid = 0;         // 0..1, the hundred-copyist grid playing
    this._gridGo = false;
    this._recap = -1;
    this._recapGo = false;
  }

  enter(stage) {
    this._reset();
    if (stage === S_WORK || stage === S_NAME) this._cp.start();
    if (stage === S_MASTER) { this._tenGo = true; this._gridGo = true; }
    if (stage === S_FADE) this._out = COPIES;
    if (stage === S_RULE) this._recapGo = true;
  }

  // -- Controls ------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_WORK) return id !== 'again';
    if (this.stage === S_NAME) return id !== 'out';
    if (this.stage === S_MASTER) return id !== 'ten' && id !== 'hundred';
    if (this.stage === S_FADE) return id !== 'hour' || this._aging || this._hour >= HOURS;
    if (this.stage === S_RULE) return id !== 'recap';
    return true;
  }

  isControlDisabled(id) {
    if (id === 'again' || id === 'ten' || id === 'hundred') return this._cp.go || this._tenGo || this._gridGo;
    if (id === 'out') return this._sent;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this.animateFor();
    if (id === 'again') { this._cp = new Copyist(SLOW); this._cp.start(); this._flies = []; }
    else if (id === 'out' && !this._sent) this._flies.push({ t: 0, i: null, to: { x: 510, y: 336 } });
    else if (id === 'ten') { this._tenGo = true; this._ten = 0; }
    else if (id === 'hundred') { this._gridGo = true; this._grid = 0.12; }
    else if (id === 'hour' && this._hour < HOURS) { this._aging = true; this._ageT = 0; }
    else if (id === 'recap') { this._recap = 0; this._recapGo = true; }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (this.stage === S_WORK && p.x > 366 && p.x < 654 && p.y > 330 && p.y < 420) {
      this._cp = new Copyist(SLOW); this._cp.start(); this.requestUiUpdate?.();
    }
    if (this.stage === S_NAME && !this._sent && p.x > 300 && p.x < 460 && Math.abs(p.y - PORE_Y) < 44) {
      this._flies.push({ t: 0, i: null, to: { x: 510, y: 336 } });
    }
    if (this.stage === S_FADE && this._hour < HOURS && !this._aging && p.x > 390 && p.x < 640 && p.y > 380 && p.y < 430) {
      this._aging = true; this._ageT = 0; this.requestUiUpdate?.();
    }
    if (this.stage === S_RULE && p.x > 366 && p.x < 654 && p.y > 320 && p.y < 420) {
      this._recap = 0; this._recapGo = true; this.requestUiUpdate?.();
    }
  }

  // -- Model ---------------------------------------------------------------------------------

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
    if (this._tenGo) {
      this._ten += d / 1.6;
      if (this._ten >= 1) { this._ten = 1; this._tenGo = false; }
    }
    if (this._gridGo) {
      this._grid += d / 2.2;
      if (this._grid >= 1) { this._grid = 1; this._gridGo = false; }
    }
    if (this._recapGo) {
      this._recap += d;
      if (this._recap >= RECAP_S) { this._recapGo = false; this._recap = -1; }
    }
    // this.age, not this._clock: age restarts on every beat change, so the
    // stamp on the newest letter is the same however long earlier beats ran.
    if (this._cp.step(d, this.age) === 'cycle') this._cycleEnd();
  }

  _cycleEnd() { this._cp.stop(); }

  busy() {
    return this._cp.go || this._flies.length > 0 || this._aging || this._tenGo || this._gridGo || this._recapGo;
  }

  _whole() {
    let n = 0;
    for (let i = 0; i < this._out; i++) if (fadeOf(this._hour, i) < 1) n++;
    return n;
  }

  // -- Draw ----------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawTags(ctx, c);
    this._drawRoom(ctx, c, t);
    drawShelf(ctx, c, 12, 668, 472);
    if (this.stage === S_WORK) this._drawWork(ctx, c, t);
    else if (this.stage === S_NAME) this._drawName(ctx, c, t);
    else if (this.stage === S_MASTER) this._drawMaster(ctx, c, t);
    else if (this.stage === S_FADE) this._drawFade(ctx, c, t);
    else this._drawRule(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  _drawTags(ctx, c) {
    const rows = {
      [S_WORK]: [['the copyist: RNA polymerase', c.s5], ['template strand', c.labelMuted], ['writes by pairing', c.accent]],
      [S_NAME]: [['the copy is one strand', c.s5], ['mRNA: messenger', c.accent], ['master: intact', c.good]],
      [S_MASTER]: [['master: intact', c.good], ['letters in place', c.labelMuted], ['no copy is the master', c.s5]],
      [S_FADE]: [['master: intact', c.good], [`copies out: ${COPIES}`, c.accent], [`left whole: ${this._whole()}`, c.warning]],
      [S_RULE]: [['transcription', c.accent], ['the master stays in', c.good], ['the copy wears out', c.warning]],
    }[this.stage];
    chipRow(ctx, c, rows.map(([text, bg]) => ({ text, bg })), 14, 24, { gap: 10 });
  }

  _drawRoom(ctx, c, t) {
    const flying = this._flies.length > 0;
    drawNucleus(ctx, c, { poreY: PORE_Y, poreOpen: flying ? 1 : 0 });
    const w = this._cp.wheel(GENE);
    const master = this.stage === S_MASTER || this.stage === S_FADE || this.stage === S_RULE;
    drawBook(ctx, c, { pick: this._pick, head: w.open > 0.02 ? w.y : null, open: w.open, t });
    pill(ctx, c, this._pick, NUC.x + NUC.w - 14, geneMid(GENE), { bg: c[RECIPE_BY_KEY[this._pick].col], size: 15, align: 'right' });
    if (this.stage === S_WORK) {
      pill(ctx, c, 'RNA polymerase', NUC.x + NUC.w - 14, 64, { bg: c.s5, size: 15, align: 'right' });
    }
    if (!w.working) pill(ctx, c, 'the copyist', WHEEL_HOME.x + 44, WHEEL_HOME.y, { bg: c.s5, size: 15, align: 'left' });
    if (master) mark(ctx, c, THREAD.cx + 66, geneMid(GENE), true, 11);
    drawWheel(ctx, c, w.x, w.y, 22, t, { mood: w.mood, spin: t * 0.5, claws: w.claws !== false });
  }

  /** The five letters of the working page, big enough to read. */
  _drawPageRows(ctx, c, t) {
    const x = (k) => PAGE.cx + (k - (GENE_LEN - 1) / 2) * PAGE.step;
    for (let k = 0; k < GENE_LEN; k++) drawBaseToken(ctx, c, R.template[k], x(k), PAGE.yT, PAGE.r, t, {});
    const n = this._cp.letters;
    for (let k = 0; k < GENE_LEN; k++) {
      if (k < n) {
        drawPairLink(ctx, c, R.template[k], x(k), PAGE.yT + PAGE.r + 9, PAGE.yC - PAGE.r - 9);
        const p = k === n - 1 && n < GENE_LEN ? Math.min(1, (this.age - this._cp.shownAt) / 0.22) : 1;
        drawRnaTile(ctx, c, R.mrna[k], x(k), PAGE.yC, PAGE.r * (0.66 + 0.34 * p), { alpha: p });
      } else {
        drawEmptyToken(ctx, c, x(k), PAGE.yC, PAGE.r, c.labelMuted);
      }
    }
  }

  /** Beat 0: the copyist at work, and the four pairings it uses. */
  _drawWork(ctx, c, t) {
    drawPanel(ctx, c, 'the copyist at work', c.s5);
    pill(ctx, c, 'DNA: the template', RIGHT.x + 12, 124, { bg: c.labelMuted, size: 15, align: 'left' });
    this._drawPageRows(ctx, c, t);
    pill(ctx, c, 'mRNA: the copy', RIGHT.x + 12, 300,
      { bg: this._cp.letters === GENE_LEN ? c.good : c.labelMuted, size: 15, align: 'left' });
    chipRow(ctx, c, ['A:U', 'T:A', 'G:C', 'C:G'].map((s) => ({ text: s, bg: c.s5 })), RIGHT.x + 12, 348);
    chipRow(ctx, c, [
      { text: 'unzips ahead', bg: c.accent, size: 14 },
      { text: 'zips shut behind', bg: c.labelMuted, size: 14 },
    ], RIGHT.x + 12, 392);
    pill(ctx, c, "lets go at the gene's end", PAGE.cx, 436, {
      bg: c.warning, size: 15, ...(this._cp.done ? popAt(this._clock, 0) : { scale: 0.7 }),
    });
  }

  /** Beat 1: the copy is a messenger, and it goes out to the workshop. */
  _drawName(ctx, c, t) {
    drawPanel(ctx, c, this._sent ? 'the copy is out' : 'the copy is on its way', c.s5);
    pill(ctx, c, 'transcription', PAGE.cx, 112, { bg: c.accent, size: 20, display: true });
    pill(ctx, c, 'writing across', PAGE.cx, 152, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'one strand, not two', PAGE.cx, 192, { bg: c.s5, size: 15 });
    pill(ctx, c, 'mRNA: messenger', PAGE.cx, 236, { bg: c.accent, size: 16, ...(this._sent ? popAt(this._sentAt, 0) : { scale: 0.8 }) });
    if (this._sent) drawCopy(ctx, c, R.mrna, 510, 330, { bw: 15, h: 20 });
    else drawCopy(ctx, c, R.mrna, 362, PORE_Y, { alpha: 0.4, bw: 13, h: 18 });
    for (const f of this._flies) {
      const u = Math.min(1, f.t / FLY_S);
      const x = 362 + (f.to.x - 362) * outBack(u);
      const y = PORE_Y + (f.to.y - PORE_Y) * u;
      drawCopy(ctx, c, R.mrna, x, y, { bw: 13, h: 18 });
    }
    drawBench(ctx, c, 380, 640, 344);
    drawMicrobe(ctx, 424, 331, 13, c.s3, t, { face: true, ph: 1 });
    drawMicrobe(ctx, 600, 331, 13, c.s7, t, { face: true, ph: 2.4 });
    pill(ctx, c, 'the workshop', 510, 372, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'to the workshop', 510, 414, { bg: c.accent, size: 15 });
    pill(ctx, c, 'the master stayed in', 510, 452, { bg: c.good, size: 15 });
    if (!this._sent) {
      pill(ctx, c, 'send the copy out', 510, 300, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** Beat 2: the master zipped shut, ten copies in a row, a hundred copyists. */
  _drawMaster(ctx, c, t) {
    drawPanel(ctx, c, 'the master does not move', c.s5);
    pill(ctx, c, 'ten copies in a row', RIGHT.x + 12, 96, { bg: c.s5, size: 15, align: 'left' });
    for (let i = 0; i < 10; i++) {
      const x = 392 + i * 28;
      const on = this._ten >= (i + 0.5) / 10;
      if (!on) continue;
      const a = Math.min(1, (this._ten - i / 10) / 0.1);
      ctx.save();
      ctx.globalAlpha *= a;
      drawMiniWheels(ctx, c, x, 132, 1, 1, 0, 9, c.s5, t + i);
      drawCopy(ctx, c, R.mrna, x, 161, { bw: 4, h: 11, step: 5 });
      ctx.restore();
    }
    pill(ctx, c, 'the book is used ten times over', PAGE.cx, 200, { bg: c.good, size: 15 });
    pill(ctx, c, 'a hundred copyists', RIGHT.x + 12, 238, { bg: c.s5, size: 15, align: 'left' });
    const cols = 20, rows = 5, pitch = 13;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * cols + i;
        if (this._grid < (k + 0.5) / (cols * rows)) continue;
        const a = Math.min(1, (this._grid * cols * rows - k) / 1);
        ctx.save();
        ctx.globalAlpha *= a;
        drawMiniWheels(ctx, c, 396 + i * pitch, 264 + j * 18, 1, 1, 0, 5, c.s5, t + k * 0.4);
        ctx.restore();
      }
    }
    pill(ctx, c, 'each one on a different gene', PAGE.cx, 388, { bg: c.s5, size: 15 });
    pill(ctx, c, 'a hundred at once', PAGE.cx, 428, { bg: c.accent, size: 15 });
    pill(ctx, c, 'the copy is not the master', PAGE.cx, 456, { bg: c.labelMuted, size: 14 });
  }

  /** Beat 3: ten copies on the shelf, and the hours going by. */
  _drawFade(ctx, c, t) {
    drawPanel(ctx, c, 'the copies wear out', c.s5);
    pill(ctx, c, 'all ten of one recipe', PAGE.cx, 88, { bg: c.s5, size: 15 });
    drawRack(ctx, c, R.mrna, this._out, this._hour);
    pill(ctx, c, `worn out: ${COPIES - this._whole()} of ${COPIES}`, PAGE.cx, 300,
      { bg: c.warning, size: 15 });
    drawHourRow(ctx, c, this._hour, t);
  }

  /** Beat 4: the rule in five parts, then the whole thing once more. */
  _drawRule(ctx, c, t) {
    drawPanel(ctx, c, 'transcription', c.s5);
    drawCard(ctx, c, RIGHT.x + 12, 92, RIGHT.w - 24, 200);
    const rows = [
      ['reads one strand', c.s5],
      ['writes an mRNA copy', c.accent],
      ['the master stays in', c.good],
      ['the copy goes out', c.labelMuted],
      ['the copy wears out', c.warning],
    ];
    rows.forEach(([text, bg], i) => {
      const q = popAt(this.age, 0.15 + i * 0.28);
      if (!q) return;
      pill(ctx, c, text, PAGE.cx, 118 + i * 35, { bg, size: 15, ...q });
    });
    // the replay: the copy goes out, then wears out
    const on = this._recap >= 0;
    const f = this._recap <= 1.7 ? 0 : Math.min(1, (this._recap - 1.7) / 1.5);
    drawBench(ctx, c, 380, 640, 360);
    if (on) {
      const u = Math.min(1, this._recap / 1.7);
      drawCopy(ctx, c, R.mrna, 362 + (510 - 362) * outBack(u), PORE_Y + (352 - PORE_Y) * u,
        { alpha: 1 - f * 0.9, bw: 14, h: 19 });
    } else {
      drawCopy(ctx, c, R.mrna, 510, 352, { alpha: 0.35, bw: 14, h: 19 });
    }
    if (f > 0.55) pill(ctx, c, 'worn out', 510, 320, { bg: c.stroke, size: 15 });
    drawMicrobe(ctx, 424, 347, 13, c.s3, t, { face: true, ph: 1 });
    drawMicrobe(ctx, 600, 347, 13, c.s7, t, { face: true, ph: 2.4 });
    pill(ctx, c, 'the workshop', 510, 388, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, on ? (f > 0.55 ? 'worn out in hours' : 'the copy goes out') : 'a copy, worn out in hours',
      510, 430, { bg: on && f > 0.55 ? c.warning : c.accent, size: 15 });
  }

  _drawFoot(ctx, c, t) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(14, 482); ctx.lineTo(666, 482);
    ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const items = {
      [S_WORK]: [{ text: this._cp.go ? 'unzip, write, zip' : 'copy it again', bg: c.accent, size: 15, pop: this._cp.go ? 1 : pulse }],
      [S_NAME]: [{ text: this._sent ? 'the copy is out' : 'send the copy out', bg: this._sent ? c.good : c.accent, size: 15, pop: this._sent ? 1 : pulse }],
      [S_MASTER]: [{ text: 'ten in a row', bg: c.s5, size: 15 }, { text: 'a hundred at once', bg: c.accent, size: 15 }],
      [S_FADE]: [{ text: this._hour >= HOURS ? 'every copy has worn out' : this._aging ? 'an hour goes by' : 'let an hour pass', bg: this._hour >= HOURS ? c.warning : c.accent, size: 15, pop: this._aging || this._hour >= HOURS ? 1 : pulse }],
      [S_RULE]: [{ text: 'the master stays in, the copy wears out', bg: c.good, size: 15 },
        { text: this._recapGo ? 'playing it once more' : 'play it once more', bg: c.accent, size: 15, pop: this._recapGo ? 1 : pulse }],
    }[this.stage];
    chipRow(ctx, c, items, 16, FOOT.y);
  }
}
