/**
 * SexChromosomeScene-no-checkpoint - blk-l08-03-04-s05 (what-if). Kabir takes
 * the line-up checkpoint out of his world and his seeds start to fail. The dial
 * puts it back: with the checkpoint gone the pair almost always fails to part,
 * so every gamete comes out with a pair doubled or missing, half the
 * fertilisations come to nothing, and the birth rate collapses; with it kept
 * the gametes all come out right and ninety-nine in a hundred are born.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir with his seeds, the checkpoint out, and the question the
 *              dial will answer. Controls hidden.
 *   1 run   - turn the dial. The meiosis runs, twelve gametes land in the tray
 *              and every one of them is wrong, six carrying the pair doubled
 *              and six carrying it missing. A hundred fertilisations are then
 *              counted: fifty born, and all fifty carrying three of a pair. With
 *              the checkpoint kept, all but one come through.
 *   2 nails - the same counts, and the three steps of the mother's age, which
 *              is the checkpoint loosening. The dial stays live.
 *
 * Canvas: the pair failing to part, the twelve gametes landing, the bar of a
 * hundred filling and the steps of the staircase rising are the motion; labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawCard, pill, popAt, alpha, mix, rr, mulberry32 } from '../shared/StoryKit.js';
import { drawBench, drawField, drawStepBadge } from '../L08-01-03/MitosisKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawSeed } from '../L00-01-03/SeedKit.js';
import { MeiosisRun, drawGamete, drawRun } from './SexChromKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/**
 * The counts the slide gives, as the scene's own numbers. With the checkpoint
 * out the pair does not part, so all twelve gametes are wrong: six carry the
 * pair doubled, six carry it missing. Of a hundred fertilisations, the fifty
 * made by a doubled gamete carry three of the pair and live; the fifty made by
 * an empty one carry one and do not. The bar therefore halves, and every child
 * on it is a trisomy.
 */
const OFF_WRONG = 12;           // all 12 of the gametes
const OFF_BORN = 50;            // of 100 fertilisations
const OFF_TRIPLE = 50;          // of those born, every one carrying three of a pair
const ON_BORN = 99;
const ON_TRIPLE = 1;
/** The real-body rate, at the young end of STEPS; the bar card is labelled with it. */
const ON_CHIP = 'a few per 100 at twenty';
/** The mother's age: the share of recognised pregnancies carrying an extra
 *  copy, three steps (Hassold and Hunt 2001: about 2-3 in 100, or 1 in 40, in the twenties,
 *  about 1 in 10 at 35, about 1 in 3 over 40). h is the bar's height as a
 *  share of the tallest, so the staircase reads as a rise and the numbers
 *  under it give the size. */
const STEPS = [
  { at: 25, say: '20s: 1 in 40', h: 0.12, col: 's3' },
  { at: 35, say: '35: 1 in 10', h: 0.36, col: 's2' },
  { at: 42, say: '40+: 1 in 3', h: 0.92, col: 's6' },
];
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class SexChromosomeSceneNoCheckpoint extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s world with the line-up checkpoint taken out. Predict first what fraction of gametes would come out with ' +
    'the wrong count, then turn the dial. With the checkpoint out the pair almost always fails to part at the ' +
    'line-up, so all twelve gametes carry a pair doubled or missing, six of each. Of a hundred fertilisations only ' +
    'fifty are born, and every one of those carries three of some chromosome, so the birth rate collapses. With ' +
    'the checkpoint kept the twelve gametes all come out right, ninety-nine of a hundred are born and one carries ' +
    'three of a pair. The checkpoint loosens slowly in eggs held for decades, which is why some conditions rise ' +
    'with the mother\'s age: about two or three pregnancies in a hundred when she is in her twenties, about one in ' +
    'ten at thirty-five and about one in three after forty. The bar of a hundred is counted at twenty, the young ' +
    'end of those three steps.';

  static CONTROLS = [
    { type: 'button', id: 'on', label: 'Line-up checkpoint: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'off', label: 'Line-up checkpoint: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = new MeiosisRun();
  }

  enter(stage) {
    if (stage !== S_NAILS) this.mode = 'on';
    this._dialled = stage === S_NAILS;      // the last beat keeps the result on screen
    this._seq = 0;
    this._t = 0;
    this._t2 = 0;
    this._fill = 0;
    this._run.reset({ a: 'A', b: 'B', ndj: this.mode === 'off' });
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._run.busy || this._seq > 0 && this._seq < 4; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'on' || id === 'off') {
      this.mode = id;
      this._dialled = true;
      this._seq = 0;
      this._t = 0;
      this._t2 = 0;
      this._fill = 0;
    } else if (id === 'again') {
      this._seq = 0;
      this._t = 0;
      this._t2 = 0;
      this._fill = 0;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._t += d;
    if (this._seq === 0 && this._dialled && this._t > 0.35) {
      this._run.start({ a: 'A', b: 'B', ndj: this.mode === 'off' });
      this._seq = 1;
    }
    if (this._seq === 1) {
      const was = this._run.busy;
      this._run.step(d);
      if (was && !this._run.busy) { this._seq = 2; this._t2 = 0; }
    } else if (this._seq === 2) {
      this._t2 += d;
      if (this._t2 > 0.7) { this._seq = 3; this._t2 = 0; }
    } else if (this._seq === 3) {
      this._t2 = Math.min(1.3, this._t2 + d);
      this._fill = clamp01(this._t2 / 1.1);
      if (this._t2 >= 1.3) this._seq = 4;
    }
  }

  busy() {
    return this._run.busy || (this._dialled && this._seq < 4);
  }

  get off() { return this.mode === 'off'; }

  /** Which of the twelve gametes came out wrong, the same way every time. */
  _wrongSlots() {
    if (!this.off) return { two: new Set(), none: new Set() };
    const rnd = mulberry32(7);
    const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    // one meiosis that fails makes four wrong gametes, so six and six is the
    // whole pool: half the pairs travel together, half never travel at all
    const two = new Set(pool.slice(0, 6));
    const none = new Set(pool.slice(6));
    return { two, none };
  }

  // -- draw ------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SETUP) this._setup(ctx, c, t);
    else { this._cell(ctx, c, t); this._panels(ctx, c, t); }
    this._chips(ctx, c, t);
  }

  /** Setup: Kabir, his seeds, and the question. Nothing runs. */
  _setup(ctx, c, t) {
    drawKabir(ctx, c, 94, 424, 0.55, 'oops', t);
    drawBench(ctx, c, 24, 424, 276, 22);
    for (let i = 0; i < 4; i++) {
      const x = 168 + i * 40, y = 414;
      // half of them come through, the same half the bar of a hundred keeps
      const alive = i < 2;
      drawSeed(ctx, c, x, y, 0.95, t, alive
        ? { swell: 1, root: 0.5, shoot: 0.7, ang: -0.2 + i * 0.2 }
        : { ang: -0.2 + i * 0.2 });
      if (!alive) drawStepBadge(ctx, c, x, y - 26, false);
    }
    pill(ctx, c, 'he took the checkpoint out', 152, 344, { bg: c.bad, size: 15 });
    pill(ctx, c, 'half his seeds failed', 130, 306, { bg: c.labelMuted, size: 14 });
    // the question, on its own card
    drawCard(ctx, c, 300, 116, 364, 250);
    pill(ctx, c, 'predict first', 482, 140, { bg: c.warning, size: 16 });
    ctx.fillStyle = c.label;
    ctx.font = `800 92px ${c.fontDisplay}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 482, 232);
    const q = popAt(this.age, 0.4);
    if (q) {
      pill(ctx, c, 'what fraction of gametes', 482, 312, { bg: c.accent, size: 15, ...q });
      pill(ctx, c, 'carry the wrong count?', 482, 348, { bg: c.accent, size: 15, ...q });
    }
    pill(ctx, c, 'the dial comes next', 482, 392, { bg: c.labelMuted, size: 14 });
    // the pair, and what happens to it, as a hint of what is at stake
    drawGamete(ctx, c, 360, 455, { rods: ['A'], r: 22, k: 0.9 });
    drawGamete(ctx, c, 430, 455, { rods: ['A', 'B'], r: 22, k: 0.9 });
    drawGamete(ctx, c, 500, 455, { rods: [], r: 22 });
    pill(ctx, c, 'one', 360, 490, { bg: c.good, size: 14 });
    pill(ctx, c, 'two', 430, 490, { bg: c.warning, size: 14 });
    pill(ctx, c, 'none', 500, 490, { bg: c.warning, size: 14 });
    pill(ctx, c, 'a gamete can come out as', 482, 420, { bg: c.labelMuted, size: 14 });
  }

  _cell(ctx, c, t) {
    const cell = { x: 150, y: 250, r: 88 };
    drawBench(ctx, c, 24, 356, 252, 20);
    drawField(ctx, c, cell.x, cell.y, cell.r, t);
    drawRun(ctx, c, this._run, cell, t);
    const q = popAt(this.age, 0.3);
    if (q) {
      pill(ctx, c, this.off ? 'no line-up checkpoint' : 'the checkpoint holds it', cell.x, 122,
        { bg: this.off ? c.bad : c.good, size: 15, ...q });
    }
    if (this._seq >= 2 && this.off) pill(ctx, c, 'nothing', cell.x + cell.r * 0.52, cell.y, { bg: c.bad, size: 15 });
    pill(ctx, c, 'twenty-first pair', cell.x, 398, { bg: c.s3, size: 15 });
    pill(ctx, c, "one parent's meiosis", cell.x, 430, { bg: c.s5, size: 15 });
  }

  /** The tray of twelve gametes, the bar of a hundred, and the age steps. */
  _panels(ctx, c, t) {
    // card one: twelve gametes
    drawCard(ctx, c, 300, 116, 364, 150);
    pill(ctx, c, 'twelve gametes', 316, 116, { bg: c.labelMuted, size: 14, align: 'left' });
    const { two, none } = this._wrongSlots();
    const landed = this._seq >= 2;
    for (let i = 0; i < 12; i++) {
      const col = i % 6, row = Math.floor(i / 6);
      const x = 342 + col * 56, y = 172 + row * 42;
      if (landed) {
        const p = popAt(this._t2, i * 0.05);
        const rods = two.has(i) ? ['A', 'B'] : none.has(i) ? [] : ['A'];
        const ring = two.has(i) || none.has(i) ? c.warning : null;
        drawGamete(ctx, c, x, y, p
          ? { rods, r: 18, k: 0.9, ring, sc: p.scale, alpha: p.alpha }
          : { rods, r: 18, k: 0.9, ring });
      } else {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.stroke, 0.5); ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }
    }
    if (this._seq >= 3) {
      const wrong = this.off ? OFF_WRONG : 0;
      pill(ctx, c, this.off ? `${wrong} of 12 wrong` : 'none wrong', 316, 250, { bg: this.off ? c.warning : c.good, size: 15, align: 'left' });
      if (!this.off) pill(ctx, c, ON_CHIP, 648, 250, { bg: c.labelMuted, size: 14, align: 'right' });
    } else if (!this._dialled && this._seq === 0) {
      const p = popAt(this.age, 0.4);
      if (p) {
        pill(ctx, c, 'turn the dial', 482, 210, { bg: c.accent, size: 16, ...p, scale: (p.scale ?? 1) * (1 + 0.04 * Math.sin(t * 4)) });
      }
    }
    // card two: a hundred fertilisations
    drawCard(ctx, c, 300, 278, 364, 132);
    pill(ctx, c, 'a hundred fertilisations', 316, 278, { bg: c.labelMuted, size: 14, align: 'left' });
    // the bar counts one age, the young end of the staircase on the next card
    if (!this.off) pill(ctx, c, 'at twenty', 648, 278, { bg: c.labelMuted, size: 14, align: 'right' });
    const BX = 320, BY = 320, BW = 324, BH = 34;
    rr(ctx, BX, BY, BW, BH, 9);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.6); ctx.fill();
    const want = this.off ? OFF_BORN : ON_BORN;
    const f = this._seq >= 4 ? 1 : this._fill;
    const fw = Math.max(0, BW * (want / 100) * f);
    if (fw > 6) {
      rr(ctx, BX, BY, fw, BH, 9);
      ctx.fillStyle = this.off ? c.bad : c.good; ctx.fill();
      rr(ctx, BX + 3, BY + 3, Math.max(0, fw - 6), BH - 6, 6);
      ctx.fillStyle = mix(this.off ? c.bad : c.good, c.bgDeep, 0.25); ctx.fill();
    }
    if (this._seq >= 4) {
      const q = popAt(this._t2, 0.1);
      if (q) {
        ctx.fillStyle = c.label;
        ctx.font = `800 22px ${c.fontDisplay}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${want} of 100 born`, BX + 2, BY - 16);
        const triple = this.off ? OFF_TRIPLE : ON_TRIPLE;
        const verb = triple === 1 ? 'carries' : 'carry';
        const a = pill(ctx, c, `${triple} ${verb} 3 of a pair`, 340, 382, { bg: this.off ? c.warning : c.s5, size: 14, ...q });
        pill(ctx, c, this.off ? 'the rate collapses' : 'the rate holds', a.x0 + a.w + 8, 382,
          { bg: this.off ? c.bad : c.good, size: 14, align: 'left', ...q });
      }
    } else if (this._seq >= 3) {
      pill(ctx, c, 'counting', 482, 382, { bg: c.accent, size: 15, scale: 1 + 0.03 * Math.sin(t * 4) });
    }
    // card three: the mother's age, on the last beat
    if (this.stage === S_NAILS) {
      drawCard(ctx, c, 300, 414, 364, 92);
      const p = this._seq >= 4 ? popAt(this._t2, 0.1) : null;
      if (p) {
        pill(ctx, c, 'as the egg waits, the line-up loosens', 482, 414, { bg: c.s5, size: 14, ...p });
        STEPS.forEach((s, i) => {
          const x = 362 + i * 120;
          // the steps are about 2.5%, 10% and 33%, so a bar drawn to scale would
          // leave the first as a sliver. Stand them on a short base instead: the
          // rise is the point, and the numbers are under them.
          const h = 4 + 40 * s.h;
          rr(ctx, x - 11, 472 - h, 22, h, 5);
          ctx.fillStyle = mix(c.bgDeep, c[s.col], 0.75); ctx.fill();
          rr(ctx, x - 8, 472 - h + 3, 16, Math.max(4, h - 3), 4);
          ctx.fillStyle = c[s.col]; ctx.fill();
          pill(ctx, c, s.say, x, 490, { bg: c.labelMuted, size: 13 });
        });
      }
    }
  }

  _chips(ctx, c, t) {
    pill(ctx, c, this.stage === S_SETUP ? "Kabir's world" : this.off ? 'no checkpoint' : 'checkpoint on', 22, 24,
      { bg: this.off ? c.bad : c.s1, size: 15, align: 'left' });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'one pair, one cell', 664, 24, { bg: c.labelMuted, size: 14, align: 'right' });
      return;
    }
    if (!this._dialled && this._seq === 0) {
      pill(ctx, c, 'predict, then turn the dial', 664, 24, { bg: c.warning, size: 14, align: 'right' });
    } else if (this.stage === S_NAILS) {
      pill(ctx, c, 'the error reaches every cell', 664, 24, { bg: c.s5, size: 14, align: 'right' });
    } else if (this._seq < 4) {
      pill(ctx, c, this.off ? 'counting the wrong ones' : 'counting', 664, 24, { bg: c.accent, size: 14, align: 'right' });
    } else {
      pill(ctx, c, this.off ? 'far above any real rate' : 'a real body: a few per 100 at twenty', 664, 24,
        { bg: c.labelMuted, size: 14, align: 'right' });
    }
    void t;
  }
}
