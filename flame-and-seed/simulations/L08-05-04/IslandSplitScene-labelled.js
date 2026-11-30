/**
 * IslandSplitScene-labelled - blk-l08-05-04-s04 (explain). The species test
 * itself, then the three things that decide it: how far apart the beaks get,
 * how much other difference piles up behind them, and how small the population
 * is. Then where every species comes from.
 *
 * Beats (the slide's paragraphs, splitSteps() counts 5):
 *   0 Species   - can they breed, and are the young fertile? Cabbage and
 *                 cauliflower: one species. Horse and donkey: two, because the
 *                 mule is sterile. Test either pair.
 *   1 Apart     - on the split islands the beaks are pushed apart, and that
 *                 alone is not a species. Run generations and the courtship
 *                 call, the breeding season and the egg proteins pile up too.
 *   2 Drift     - same seeds and many birds, the two stay nearly the same;
 *                 twenty birds, the allele frequency rises and falls by chance.
 *                 Toss the coins again for a different draw.
 *   3 Descent   - every species traced back joins others, down to one line of
 *                 cells. Trace a finch back and watch the joins light up.
 *   4 Nails     - the three takeaway chips, and the test on the bench again.
 *
 * Canvas: pairs mixing, a flock settling, coins in the air, a tree growing.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawCard, pill, popAt, leader, font, mix, darken, alpha, ellipse,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Archipelago, drawSea, drawIsland, drawSeedPatch, drawFinch, drawCreature, drawCoin,
  drawDifference, drawTreeOfLife, drawAlleleBar, drawFertileBar, drawChick, drawMark, makeGauss,
  DIFFERENCES, TIERS, beakMm, clamp,
} from './IslandSplitKit.js';

const S_SPECIES = 0, S_APART = 1, S_DRIFT = 2, S_DESCENT = 3, S_NAILS = 4;
// The slide breaks into six beats: the coin-toss panel carries two of them
// ("identical conditions and a tiny population" and the drift paragraph
// itself), so the map is six long and names S_DRIFT twice rather than
// leaving the sixth slide beat with no stage of its own.
const BEAT_STEP_MAP = [
  [{ idx: S_SPECIES, dwellMs: null }],
  [{ idx: S_APART, dwellMs: null }],
  [{ idx: S_DRIFT, dwellMs: null }],
  [{ idx: S_DRIFT, dwellMs: null }],
  [{ idx: S_DESCENT, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The frame: a main stage on top, a bench card under it that carries the control. */
const MAIN = { x: 14, y: 60, w: 652, h: 300 };
const FOOT = { x: 14, y: 372, w: 652, h: 140 };
/** The two test panels of beat 0. */
const TEST_PAIRS = [
  {
    key: 'veg', tag: 'cabbage + cauliflower', verdict: 'one species', col: 'good',
    a: 'cabbage', b: 'cauli', bLabel: 'cauliflower', young: null, why: 'fertile young',
  },
  {
    key: 'horse', tag: 'horse + donkey', verdict: 'two species', col: 'bad',
    a: 'horse', b: 'donkey', young: 'mule', why: 'the mule is sterile',
  },
];

export class IslandSplitSceneLabelled extends StoryScene {
  static CONTINUOUS = false;             // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What makes a species: two living things can breed together and have fertile young. Cabbage and cauliflower are ' +
    'one species; a horse and a donkey are two, because their child the mule is sterile. On the split islands the ' +
    'beaks are pushed apart by selection, which on its own is not a species: behind it the courtship call, the ' +
    'breeding season and the proteins of egg and sperm pile up as well, and once enough have the two do not mate. ' +
    'With the same seeds on both islands and large populations, the two stay nearly the same. With twenty birds, ' +
    'allele frequency rises and falls by chance alone. Every species traced back joins others, down to one line of ' +
    'cells.';

  static CONTROLS = [
    {
      type: 'select', id: 'pair', label: 'Test:',
      options: TEST_PAIRS.map((p) => ({ value: p.key, label: p.tag })),
    },
    { type: 'button', id: 'mix', label: 'Put them together' },
    { type: 'button', id: 'more', label: 'Run more generations' },
    { type: 'button', id: 'toss', label: 'Toss the coins again' },
    { type: 'button', id: 'trace', label: 'Trace one finch back' },
  ];

  constructor(container, config) {
    super(container, config);
    this._arc = new Archipelago(7);
    this._pair = 'veg';
    this._mixT = -1;
    this._gens = 0;
    this._coinSeed = 3;
    this._tossT = -1;
    this._coins = [];
    this._lit = 0;
    this._traceT = -1;
  }

  // -- Beats ---------------------------------------------------------------------------

  enter(stage) {
    this._arc.reset({ seeds: 'split', tiny: stage === S_DRIFT });
    this._mixT = -1;
    this._gens = stage === S_APART ? 0 : 100000;
    this._coinSeed = 3;
    this._tossT = -1;
    this._coins = [];
    this._lit = stage === S_DESCENT || stage === S_NAILS ? TIERS.length : 0;
    this._traceT = stage === S_DESCENT ? 0 : -1;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (id === 'pair' || id === 'mix') return this.stage !== S_SPECIES;
    if (id === 'more') return this.stage !== S_APART;
    if (id === 'toss') return this.stage !== S_DRIFT;
    return this.stage !== S_DESCENT && this.stage !== S_NAILS;
  }

  isControlDisabled(id) { return this._arc.busy || (id === 'more' && this._gens >= 100000); }
  getControlValue(id) { return id === 'pair' ? this._pair : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'pair') { this._pair = String(value); this._mixT = -1; }
    else if (id === 'mix') this._mixT = 0;
    else if (id === 'more') this._more();
    else if (id === 'toss') this._toss();
    else if (id === 'trace') this._traceT = 0;
    this.requestUiUpdate?.();
  }

  /** Beat 1: every press adds a rung of generations, and a rung lights a difference. */
  _litDiff() {
    return this._gens === 0 ? 0 : this._gens === 1000 ? 1 : this._gens === 10000 ? 2 : 3;
  }

  _more() {
    if (this._arc.busy) return;
    const next = this._gens === 0 ? 1000 : this._gens === 1000 ? 10000 : 100000;
    if (next === this._gens) return;
    this._gens = next;
    this._arc.reset({ seeds: 'split', tiny: false });
    this._arc.runTo_(next);
  }

  /** Beat 2: a fresh pair of dice, so the tiny island lands somewhere new. */
  _toss() {
    this._coinSeed += 7;
    this._tossT = 0;
    this._coins = [];
    const g = makeGauss(this._coinSeed * 977);
    for (let i = 0; i < 10; i++) this._coins.push({ i, up: g() > 0, lift: -i * 0.12 });
    this._arc.reset({ seeds: 'same', tiny: true });
    this._arc.runTo_(100000);
  }

  // -- Frame ---------------------------------------------------------------------------

  update(d) {
    if (this._mixT >= 0) this._mixT = Math.min(3.2, this._mixT + d);
    if (this._tossT >= 0) this._tossT = Math.min(2.2, this._tossT + d);
    if (this._traceT >= 0 && this._traceT < TIERS.length * 0.7 + 0.5) {
      this._traceT += d;
      this._lit = Math.min(TIERS.length, Math.floor(this._traceT / 0.7) + 1);
    }
    const e = this._arc.step(d);
    if (e === 'run-done' && this.stage === S_APART && this._gens >= 10000) this.celebrate(W / 2, 210, 22);
  }

  busy() {
    return this._arc.busy || (this._mixT >= 0 && this._mixT < 3.2)
      || (this._tossT >= 0 && this._tossT < 2.2) || (this._traceT >= 0 && this._traceT < TIERS.length * 0.7 + 0.4);
  }

  // -- Draw ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const names = {
      [S_SPECIES]: 'the test', [S_APART]: 'apart, but not yet', [S_DRIFT]: 'drift',
      [S_DESCENT]: 'traced back', [S_NAILS]: 'what it nails',
    };
    pill(ctx, c, names[this.stage] ?? 'the test', 16, 30, { bg: c.s5, size: 14, align: 'left' });
    drawCard(ctx, c, MAIN.x, MAIN.y, MAIN.w, MAIN.h);
    drawCard(ctx, c, FOOT.x, FOOT.y, FOOT.w, FOOT.h);
    if (this.stage === S_SPECIES) this._drawSpecies(ctx, c, t);
    else if (this.stage === S_APART) this._drawApart(ctx, c, t);
    else if (this.stage === S_DRIFT) this._drawDrift(ctx, c, t);
    else if (this.stage === S_DESCENT) this._drawDescent(ctx, c, t);
    else this._drawNails(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  // -- beat 0: the species test ---------------------------------------------------------

  _drawSpecies(ctx, c, t) {
    pill(ctx, c, 'can they breed, and are the young fertile?', MAIN.x + 16, MAIN.y + 20, {
      bg: c.accent, size: 15, align: 'left',
    });
    TEST_PAIRS.forEach((p, k) => {
      const x = MAIN.x + 16 + k * 320;
      const y = MAIN.y + 46;
      const live = p.key === this._pair;
      drawCard(ctx, c, x, y, 300, 236, live ? 1 : 0.62);
      if (live) pill(ctx, c, 'testing this pair', x + 300 - 14, y + 16, { bg: c.accent, size: 13, align: 'right' });
      const gap = this._mixT >= 0 && live ? Math.min(1, this._mixT / 0.9) : 0;
      const cy = y + 66;
      for (const dx of [92 - gap * 22, 208 + gap * 22]) {
        ellipse(ctx, x + dx, cy, 40, 40);
        ctx.fillStyle = darken(mix(c.bgSurface, c.raised, 0.6), 0.3);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + dx, cy - 3, 40, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgSurface, c.raised, 0.6);
        ctx.fill();
      }
      drawCreature(ctx, c, x + 92 - gap * 22, cy, 1.15, p.a, { alpha: live ? 1 : 0.75 });
      drawCreature(ctx, c, x + 208 + gap * 22, cy, 1.15, p.b, { alpha: live ? 1 : 0.75 });
      pill(ctx, c, p.a, x + 92, cy + 40, { bg: c.labelMuted, size: 13, alpha: live ? 1 : 0.6 });
      pill(ctx, c, p.bLabel ?? p.b, x + 208, cy + 40, { bg: c.labelMuted, size: 13, alpha: live ? 1 : 0.6 });
      // the young
      const arrived = this._mixT > 1.3 && live;
      const q = arrived ? popAt(this._mixT, 1.3) : null;
      if (p.young) {
        if (arrived) {
          ctx.save();
          ctx.globalAlpha *= q.alpha;
          ctx.translate(x + 150, cy + 4);
          ctx.scale(q.scale, q.scale);
          drawCreature(ctx, c, 0, 0, 1.15, p.young, { mood: 'x' });
          ctx.restore();
        }
      } else if (arrived) {
        drawChick(ctx, c, x + 150, cy + 4, 1.5 * q.scale, c.good, true, t);
      }
      ctx.strokeStyle = alpha(c.stroke, live ? 0.9 : 0.4);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(x + 92, cy + 62);
      ctx.lineTo(x + 150, cy + 92);
      ctx.lineTo(x + 208, cy + 62);
      ctx.stroke();
      ctx.setLineDash([]);
      pill(ctx, c, arrived ? (p.young ? 'sterile' : 'fertile young') : 'not tested yet',
        x + 150, cy + 100, { bg: arrived ? c[p.col] : c.labelMuted, size: 15, ...(arrived ? popAt(this._mixT, 2.1) : {}) });
      if (arrived) drawMark(ctx, c, x + 282, cy + 100, 13, !p.young, c[p.col]);
      pill(ctx, c, arrived ? p.verdict : 'not yet known', x + 150, y + 216, { bg: arrived ? c[p.col] : c.labelMuted, size: 17 });
    });
  }

  // -- beat 1: apart, and what piles up behind it ----------------------------------------

  _drawApart(ctx, c, t) {
    const genLabel = this._gens === 0 ? 'not run yet' : this._gens >= 100000 ? '100 000' : this._gens === 10000 ? '10 000' : '1 000';
    pill(ctx, c, `generations run: ${genLabel}`, MAIN.x + 16, MAIN.y + 20, { bg: c.accent, size: 15, align: 'left' });
    this._miniIsland(ctx, c, t, MAIN.x + 16, MAIN.y + 46, 'island A', 'hard seeds', this._arc.a, 's4', 'hard', 300, 118);
    this._miniIsland(ctx, c, t, MAIN.x + 336, MAIN.y + 46, 'island B', 'soft seeds', this._arc.b, 's7', 'soft', 300, 118);
    const gapMm = Math.abs(this._arc.mmA - this._arc.mmB);
    pill(ctx, c, gapMm < 0.3 ? 'beaks: the same' : `beaks ${gapMm.toFixed(1)} mm apart`, MAIN.x + MAIN.w / 2, MAIN.y + 186, {
      bg: gapMm < 0.3 ? c.labelMuted : c.warning, size: 16,
    });

    // the three differences that pile up behind the beaks
    const lit = this._litDiff();
    DIFFERENCES.forEach((d, i) => {
      const x = MAIN.x + 118 + i * 180;
      const on = i < lit;
      drawDifference(ctx, c, x, MAIN.y + 228, d.key, on, 1.2);
      pill(ctx, c, d.tag, x, MAIN.y + 274, { bg: on ? c.s3 : c.labelMuted, size: 14 });
    });
  }

  // -- beat 2: many birds against twenty --------------------------------------------------

  _drawDrift(ctx, c, t) {
    pill(ctx, c, 'same seeds, two populations', MAIN.x + 16, MAIN.y + 20, { bg: c.accent, size: 15, align: 'left' });
    const same = { p: 0.5, mm: beakMm(0.5), n: 2000, shown: 0.5 };
    this._miniIsland(ctx, c, t, MAIN.x + 16, MAIN.y + 46, 'island A', '2 000 birds', same, 's4', 'mixed', 300, 118);
    this._miniIsland(ctx, c, t, MAIN.x + 336, MAIN.y + 46, 'island B', '2 000 birds', same, 's7', 'mixed', 300, 118);
    pill(ctx, c, 'the same selection, so the same result', MAIN.x + MAIN.w / 2, MAIN.y + 186, { bg: c.labelMuted, size: 15 });

    // the tiny population: twenty birds, and ten coin tosses
    pill(ctx, c, 'twenty birds: chance alone', MAIN.x + 16, MAIN.y + 222, { bg: c.warning, size: 15, align: 'left' });
    const bx = MAIN.x + 300, bw = 196;
    drawAlleleBar(ctx, c, bx, MAIN.y + 215, bw, 14, this._arc.b.shown);
    pill(ctx, c, `beak ${this._arc.mmB.toFixed(1)} mm`, MAIN.x + MAIN.w - 20, MAIN.y + 252, { bg: c.s7, size: 15, align: 'right' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`allele ${Math.round(this._arc.b.shown * 100)}%`, bx, MAIN.y + 252);
    pill(ctx, c, 'ten tosses, any ratio', MAIN.x + 16, MAIN.y + 252, { bg: c.labelMuted, size: 14, align: 'left' });
    for (let i = 0; i < 10; i++) {
      const coin = this._coins[i];
      const spin = this._tossT >= 0 ? Math.abs(1 - clamp((this._tossT - i * 0.07) / 0.42, 0, 1) * 2) : 0;
      drawCoin(ctx, c, MAIN.x + 26 + i * 22, MAIN.y + 288, 0.95, spin, coin ? coin.up : i % 2 === 0);
    }
    pill(ctx, c, 'chance, not selection', MAIN.x + 300, MAIN.y + 288, { bg: c.warning, size: 15, align: 'left' });
  }

  // -- beat 3: the tree --------------------------------------------------------------------

  _drawDescent(ctx, c, t) {
    pill(ctx, c, 'one root: common descent', MAIN.x + 16, MAIN.y + 20, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'every species joins another', MAIN.x + MAIN.w - 16, MAIN.y + 20, { bg: c.s5, size: 15, align: 'right' });
    const tree = drawTreeOfLife(ctx, c, MAIN.x + 92, MAIN.y + 76, 78, 46, { lit: this._lit });
    tree.nodes.forEach((n, i) => {
      const col = i < this._lit ? c[TIERS[i].col] : c.labelMuted;
      leader(ctx, n.x + 16, n.y, MAIN.x + 420, n.y, col, 0.7);
      pill(ctx, c, TIERS[i].tag, MAIN.x + 430, n.y, { bg: col, size: 15, align: 'left' });
      if (i < this._lit) drawFinch(ctx, c, MAIN.x + MAIN.w - 30, n.y, 0.6, 9, c.s2, t, { flip: true, mood: 'happy' });
    });
    const u = clamp(this._traceT / (TIERS.length * 0.7), 0, 1);
    if (this._traceT >= 0 && u < 1) {
      const k = u * (TIERS.length - 1);
      const i = Math.min(TIERS.length - 2, Math.floor(k));
      const f = k - i;
      const a0 = tree.at(i), a1 = tree.at(i + 1);
      drawFinch(ctx, c, a0[0] + (a1[0] - a0[0]) * f - 22, a0[1] + (a1[1] - a0[1]) * f, 0.8, 9, c.s2, t, { mood: 'happy' });
    }
  }

  // -- beat 4: the takeaway chips ------------------------------------------------------------

  _drawNails(ctx, c, t) {
    pill(ctx, c, 'a species is a group that can interbreed', MAIN.x + 16, MAIN.y + 22, { bg: c.accent, size: 16, align: 'left' });
    const rows = [
      ['separation plus time piles up differences', c.s5],
      ['by selection, or by drift', c.s3],
      ['until two groups cannot', c.warning],
      ['every species traces back to shared ancestors', c.s1],
    ];
    rows.forEach(([text, col], i) => {
      const y = MAIN.y + 76 + i * 46;
      pill(ctx, c, text, MAIN.x + 26, y, {
        bg: col, size: 16, align: 'left', ...(popAt(this.age, 0.2 + i * 0.45) || { scale: 0.7 }),
      });
    });
    drawKabir(ctx, c, MAIN.x + MAIN.w - 96, MAIN.y + 252, 0.88, 'proud', t);
    pill(ctx, c, 'one root', MAIN.x + MAIN.w - 96, MAIN.y + 278, { bg: c.s5, size: 16 });
  }

  // -- the bench card under the stage ---------------------------------------------------------

  _drawFoot(ctx, c, t) {
    const st = this.stage;
    if (st === S_SPECIES) {
      const p = TEST_PAIRS.find((v) => v.key === this._pair);
      drawKabir(ctx, c, FOOT.x + 62, FOOT.y + 128, 0.8, this._mixT >= 0 ? 'proud' : 'think', t);
      pill(ctx, c, 'put them together', FOOT.x + 300, FOOT.y + 30, { bg: c.accent, size: 16 });
      pill(ctx, c, p.tag, FOOT.x + 300, FOOT.y + 66, { bg: c.s5, size: 16 });
      const done = this._mixT > 2.1;
      pill(ctx, c, done ? (p.young ? 'a mule, and it is sterile' : 'young, and fertile') : 'wait for the young', FOOT.x + 300, FOOT.y + 100, {
        bg: done ? c[p.col] : c.labelMuted, size: 15,
      });
      pill(ctx, c, done ? p.verdict : 'the test decides', FOOT.x + 300, FOOT.y + 130, {
        bg: done ? c[p.col] : c.labelMuted, size: 17,
      });
      return;
    }
    if (st === S_APART) {
      pill(ctx, c, 'run the generations', FOOT.x + 300, FOOT.y + 30, { bg: c.accent, size: 16 });
      const lit = this._litDiff();
      pill(ctx, c, `piled up: ${lit} of ${DIFFERENCES.length}`, FOOT.x + 340, FOOT.y + 74, {
        bg: lit >= 3 ? c.bad : c.s3, size: 15,
      });
      pill(ctx, c, lit >= 3 ? 'the two do not mate' : 'beaks alone are not enough', FOOT.x + 340, FOOT.y + 112, {
        bg: lit >= 3 ? c.bad : c.labelMuted, size: 15,
      });
      const gapMm = Math.abs(this._arc.mmA - this._arc.mmB);
      drawFertileBar(ctx, c, FOOT.x + 24, FOOT.y + 40, 190, 14, lit >= 3 ? 2 : gapMm < 0.2 ? 10 : 8);
      pill(ctx, c, gapMm < 0.2 ? 'beaks: the same' : `beaks ${gapMm.toFixed(1)} mm apart`, FOOT.x + 24, FOOT.y + 78, {
        bg: gapMm < 0.2 ? c.labelMuted : c.warning, size: 14, align: 'left',
      });
      pill(ctx, c, lit >= 3 ? 'two species now' : 'still one species', FOOT.x + 24, FOOT.y + 110, { bg: lit >= 3 ? c.bad : c.good, size: 15, align: 'left' });
      return;
    }
    if (st === S_DRIFT) {
      pill(ctx, c, 'toss the coins again', FOOT.x + 300, FOOT.y + 30, { bg: c.accent, size: 16 });
      pill(ctx, c, 'many birds: the two stay the same', FOOT.x + 300, FOOT.y + 74, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, 'twenty birds: the allele bar jumps', FOOT.x + 300, FOOT.y + 112, { bg: c.warning, size: 15 });
      return;
    }
    pill(ctx, c, st === S_DESCENT ? 'trace one finch back' : 'read it again', FOOT.x + 300, FOOT.y + 30, { bg: c.accent, size: 16 });
    pill(ctx, c, st === S_DESCENT ? 'each tier joins the one below' : 'separation, time, and a shared root', FOOT.x + 300, FOOT.y + 74, { bg: c.s5, size: 15 });
    pill(ctx, c, st === S_DESCENT ? 'down to one line of cells' : 'one root', FOOT.x + 300, FOOT.y + 112, { bg: c.s1, size: 15 });
  }

  // -- a small island card, used by beats 1 and 2 ---------------------------------------------

  _miniIsland(ctx, c, t, x, y, name, tag, pop, colKey, seedKind, w, h) {
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, name, x + 14, y + 18, { bg: c[colKey], size: 14, align: 'left' });
    pill(ctx, c, tag, x + w - 14, y + 18, { bg: c.labelMuted, size: 13, align: 'right' });
    const cx = x + w / 2, base = y + h - 38, mw = w - 76, mh = 46;
    drawSea(ctx, c, x + 6, x + w - 6, base - 26, base + 2, t, 0);
    const isl = drawIsland(ctx, c, cx, base, mw, mh, { seed: 7 + Math.round(pop.shown * 10), n: 2 });
    drawSeedPatch(ctx, c, cx - mw / 2 + 22, base - 30, seedKind, 0.8);
    for (let k = 0; k < 2; k++) {
      const dx = (k ? 1 : -1) * 26;
      drawFinch(ctx, c, cx + dx, isl.surface(dx) + mh * 0.46 - 11 + Math.sin(t * 1.7 + k * 2.4) * 1.2, 0.72,
        pop.mm + (k ? 0.5 : -0.5), c[colKey], t, { flip: k === 1 });
    }
    pill(ctx, c, `beak ${pop.mm.toFixed(1)} mm`, x + w / 2, y + h - 15, { bg: c.labelMuted, size: 14 });
  }
}
