/**
 * PolarityCheckerScene-sorted - blk-l02-03-01-s03 (explain). Replays one observed
 * result a beat at a time: a fair share, a leaning cloud, the two partial charges
 * at the ends, the name for it, and then the three bonds the slide names - water,
 * ammonia and oil - side by side.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Fair    - carbon and hydrogen: the two pull bars are nearly the same length and
 *               the cloud sits centred. A fair share.
 *   1 Lean    - oxygen and hydrogen: the bars differ clearly, the cloud leans, and the
 *               share bar shows the oxygen past the halfway tick and hydrogen short
 *               of it. Not stolen.
 *   2 Partial - the same bond with a small delta on each end. More electrons at one
 *               end is slightly negative, fewer at the other slightly positive: a
 *               fraction of a charge. The Bond select opens here.
 *   3 Named   - the deltas, and a bar magnet: a bond with partial charges at its ends
 *               is a polar bond, which means two poles.
 *   4 Three   - water, ammonia and oil as three small panels. Tap one and the big
 *               bond above becomes that one; the take-away chip lands.
 *
 * Canvas: the cloud slides between the atoms, the share bar refills, the pull bars
 * move with the bond; continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, font, drawCardBox, drawMiniTable, drawShelf,
  drawBench, drawCloudBond, drawShareBar, drawPullBar, drawDelta, drawMagnet,
  bondOpts, findBond, diff, pileOf, polCol, leanFor,
} from './PolarityKit.js';

const S_FAIR = 0, S_LEAN = 1, S_PART = 2, S_NAMED = 3, S_THREE = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_FAIR, dwellMs: null }],
  [{ idx: S_LEAN, dwellMs: null }],
  [{ idx: S_PART, dwellMs: null }],
  [{ idx: S_NAMED, dwellMs: null }],
  [{ idx: S_THREE, dwellMs: null }],
];

// The bond each beat argues about: a fair share, then the leaning O-H cloud, and
// the same O-H bond carried through the partial charges and the naming. Beats 2
// and 3 must name a bond of their own, or the beat inherits whatever the learner
// happened to leave on the stand and says it in a different key after a resume.
const BEAT_BOND = ['C-H', 'O-H', 'O-H', 'O-H', 'O-H'];
const L = {
  ax0: 200, ax1: 480, ay: 170,
  barA: { x: 140, y: 100, w: 120 }, barB: { x: 420, y: 100, w: 120 },
  share: { x: 150, y: 258, w: 320, noteRight: true },
  deltaY: 64,
  magnet: { x: 340, y: 316 },
  table: { x: 16, y: 310, w: 200, h: 148 },
  panels: { y: 290, h: 186, w: 208, xs: [16, 236, 456] },
};
/** The three bonds the slide names, with the words it gives them. */
const THREE = [
  { key: 'O-H', name: 'water', word: 'strongly polar', col: 's6' },
  { key: 'N-H', name: 'ammonia', word: 'polar', col: 's2' },
  { key: 'C-H', name: 'oil', word: 'not polar', col: 'labelMuted' },
];

/** The slide's own word for a bond, from the three piles. */
function verdict(d) {
  if (d < 0.4) return { text: 'not polar', bg: 'labelMuted' };
  if (d < 1.7) return { text: 'polar', bg: 's2' };
  return { text: 'stolen: ions', bg: 's6' };
}

export class PolarityCheckerSceneSorted extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Carbon and hydrogen pull almost the same, so the shared cloud sits centred and each atom gets a fair half. ' +
    'Oxygen pulls much harder than hydrogen, so the cloud leans toward the oxygen: not stolen, but the oxygen ' +
    'end has more than its fair half of the electrons and the hydrogen end less. More electrons at one end ' +
    'makes that end slightly negative and fewer at the other slightly positive, a partial charge. A bond with ' +
    'partial charges at its ends is a polar bond, which means two poles, like a magnet. The oxygen-hydrogen ' +
    'bond in water is strongly polar, the nitrogen-hydrogen bond in ammonia is polar, and the carbon-hydrogen ' +
    'bond in oil pulls only 0.35, under the 0.4 line, so we call it non-polar.';

  static CONTROLS = [
    { type: 'select', id: 'bond', label: 'Bond:', options: bondOpts() },
  ];

  constructor(container, config) {
    super(container, config);
    this._bond = 'C-H';
    this._lean = 0;
    this._leanTo = 0;
    this._vis = {};
    this._touched = false;
    this._seen = 0;
    this._at = -1;
  }

  get _b() { return findBond(this._bond); }

  enter(stage) {
    // A learner's own pick survives every beat; until they make one, the bond is
    // the one this beat argues about, so the beat reads the same however the
    // learner arrived at it.
    if (!this._touched) this._bond = BEAT_BOND[stage] ?? BEAT_BOND[S_THREE];
    this._leanTo = leanFor(this._b);
  }

  pick(key) {
    if (!findBond(key)) return;
    this._bond = key;
    this._touched = true;
    this._leanTo = leanFor(this._b);
  }

  isControlHidden() { return this.stage < S_PART; }
  getControlValue(id) { return id === 'bond' ? this._bond : undefined; }
  onControlChange(id, value) {
    if (!this._guard(id) || id !== 'bond') return;
    this.pick(value);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_THREE) return;
    for (let i = 0; i < THREE.length; i++) {
      const x = L.panels.xs[i];
      if (p.x >= x && p.x <= x + L.panels.w && p.y >= L.panels.y && p.y <= L.panels.y + L.panels.h) {
        this.pick(THREE[i].key);
        if (!this._vis[THREE[i].key]) {
          this._vis[THREE[i].key] = true;
          this._seen += 1;
          if (this._seen === THREE.length) {
            this._at = this.clock;
            this.celebrate(340, 396, 26);
          }
        }
      }
    }
  }

  update(d) {
    this._lean += (this._leanTo - this._lean) * Math.min(1, d * 3.2);
    if (this._at >= 0) this._at += d;
  }
  busy() { return Math.abs(this._leanTo - this._lean) > 0.002; }

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const b = this._b;
    const st = this.stage;
    const d = diff(b);
    drawCloudBond(ctx, c, b.a, b.b, this._lean, t, { x0: L.ax0, x1: L.ax1, y: L.ay });
    const fair = pileOf(d) === 'fair';
    if (st >= S_PART) {
      const negA = this._leanTo < -0.16;          // a is negative when b pulls harder
      const q = popAt(this.age, 0.3);
      if (fair) {
        // A fair bond is two things: identical atoms, which have no poles at
        // all, and a near-match like carbon-hydrogen, which has poles far too
        // small to draw. Saying "no poles" of the second would contradict the
        // slide's 0.35.
        pill(ctx, c, d < 0.02 ? 'no poles here' : 'poles too small to matter', 340, L.deltaY,
          { bg: c.labelMuted, size: 15 });
      } else {
        drawDelta(ctx, c, L.ax0, L.deltaY, negA, q ? { scale: q.scale, alpha: q.alpha } : {});
        drawDelta(ctx, c, L.ax1, L.deltaY, !negA, q ? { scale: q.scale, alpha: q.alpha } : {});
      }
    }
    if (st < S_THREE) {
      drawPullBar(ctx, c, L.barA.x, L.barA.y, L.barA.w, b.a, { ref: b.b });
      drawPullBar(ctx, c, L.barB.x, L.barB.y, L.barB.w, b.b, { ref: b.a });
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('pull score', 350, L.barA.y - 24);
      drawShareBar(ctx, c, L.share.x, L.share.y, L.share.w, this._lean, b.a, b.b, { noteRight: L.share.noteRight });
      this._drawTable(ctx, c, b);
      if (st === S_LEAN) {
        pill(ctx, c, 'more than its half', L.ax0, 288, { bg: polCol(c, b.a), size: 14 });
        pill(ctx, c, `${b.b} still has a share`, L.ax1, 288, { bg: polCol(c, b.b), size: 14 });
      }
      if (st === S_NAMED) {
        drawMagnet(ctx, c, L.magnet.x, L.magnet.y, 1.4, this._leanTo < 0);
        pill(ctx, c, 'two poles, like a magnet', 352, 372, { bg: c.accent, size: 15 });
      }
    } else {
      THREE.forEach((ex, i) => this._panel(ctx, c, t, i, ex));
    }
    // The chips: the pull difference, what this beat says, and the verdict word.
    pill(ctx, c, `pull difference ${d.toFixed(2)}`, 16, 30, { bg: c.s2, size: 15, align: 'left' });
    const ex = st === S_THREE ? THREE.find((q) => q.key === this._bond) : null;
    const v = st === S_FAIR ? { text: 'a fair share', bg: c.good }
      : st === S_LEAN ? { text: 'not stolen', bg: c.warning }
        : ex ? { text: ex.word, bg: c[ex.col] } : verdict(d);
    pill(ctx, c, v.text, 664, 30, { bg: typeof v.bg === 'string' ? c[v.bg] : v.bg, size: 15, align: 'right' });
    if (st === S_THREE) {
      const q = popAt(this._at < 0 ? this.age : this._at, this._at < 0 ? 0.5 : 0.1);
      if (q) pill(ctx, c, 'unequal share, polar bond', 340, 30, { bg: c.good, size: 15, ...q });
      if (this._at < 0) {
        pill(ctx, c, 'tap a panel to see it big', 340, 498, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
    } else {
      pill(ctx, c, this._say(st, fair), 340, 30, { bg: c.accent, size: 15 });
    }
  }

  /** The headline chip for this beat, honest about the bond the learner has picked. */
  _say(st, fair) {
    if (st === S_FAIR) return 'cloud centred';
    if (st === S_LEAN) return 'cloud leaning';
    if (st === S_PART) return fair ? 'a fair share' : 'a fraction of a charge';
    return fair ? 'not a polar bond' : 'polar bond';
  }

  _drawTable(ctx, c, b) {
    const T = L.table;
    drawCardBox(ctx, c, T.x, T.y, T.w, T.h);
    drawMiniTable(ctx, c, T.x + 12, T.y + 12, { s: 26, sel: [b.a, b.b] });
    drawShelf(ctx, c, T.x - 4, T.x + T.w + 4, T.y + T.h + 4);
    pill(ctx, c, `${b.a} . ${b.b}`, T.x + T.w / 2, T.y + T.h + 34, { bg: c.labelMuted, size: 14 });
  }

  /** Beat 4: the three bonds the slide names, as small tappable panels. */
  _panel(ctx, c, t, i, ex) {
    const x = L.panels.xs[i];
    const cx = x + L.panels.w / 2;
    const b = findBond(ex.key);
    const on = ex.key === this._bond;
    const seen = !!this._vis[ex.key];
    drawCardBox(ctx, c, x, L.panels.y, L.panels.w, L.panels.h);
    const fair = pileOf(diff(b)) === 'fair';
    pill(ctx, c, ex.name, cx, L.panels.y + 20, { bg: c[ex.col], size: 15 });
    if (fair) {
      pill(ctx, c, diff(b) < 0.02 ? 'no poles' : 'tiny pull gap', cx, L.panels.y + 50,
        { bg: c.labelMuted, size: 14 });
    } else {
      const negA = leanFor(b) < -0.16;
      drawDelta(ctx, c, cx - 52, L.panels.y + 50, negA);
      drawDelta(ctx, c, cx + 52, L.panels.y + 50, !negA);
    }
    drawCloudBond(ctx, c, b.a, b.b, leanFor(b), t, { x0: cx - 52, x1: cx + 52, y: L.panels.y + 92, s: 0.5 });
    pill(ctx, c, ex.word, cx, L.panels.y + 162, { bg: on ? c.accent : c.labelMuted, size: 15 });
    if (on) {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      rr(ctx, x - 4, L.panels.y - 4, L.panels.w + 8, L.panels.h + 8, 12);
      ctx.stroke();
    }
    if (seen) this._seenTick(ctx, c, x + L.panels.w - 16, L.panels.y + 20);
  }
  /** A small drawn tick (never a glyph: the harness font has no U+2713). */
  _seenTick(ctx, c, x, y) {
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = c.good;
    ctx.fill();
    ctx.strokeStyle = c.bgDeep;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 4.5, y);
    ctx.lineTo(x - 1, y + 3.5);
    ctx.lineTo(x + 5, y - 4);
    ctx.stroke();
  }

}
