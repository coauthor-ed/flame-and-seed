/**
 * MoleCounterScene-labelled - blk-l03-02-02-s04 (explain). The chemist's dozen
 * told out one part at a time: the number in full, a mole weighed on the balance,
 * the name stamped on it, how long the count takes, the bridge from a count to a
 * gram, and a spoon of water to finish on.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 The number - 602,200,000,000,000,000,000,000, written short as 6.022 x 10^23.
 *   1 The weigh  - a mole of hydrogen is 1.0 g, of carbon 12.0 g, of oxygen 16.0 g.
 *   2 The name   - a stamp thumps MOLE on it: one mole of anything.
 *   3 The count  - 19 billion years at a million a second; 21 hours for all of us.
 *   4 The bridge - a count on one side, a balance on the other.
 *   5 The spoon  - a spoon of water is about a mole of molecules.
 *
 * Canvas: the number lit up as a light sweeps over it, atoms flying onto a
 * balance pan, a stamp descending. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, drawCard, pill, popAt, rr, mix, lighten, darken, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  AVOGADRO_ROWS, AVOGADRO_SHORT, ELEMENTS, SPEEDS, drawBalance, drawTimeRow,
  drawStack, drawAtomFace, drawStamp, stampInk, drawWaterMol, drawSpoon, drawTick,
} from './MoleKit.js';

const S_NUMBER = 0, S_WEIGH = 1, S_NAME = 2, S_TIME = 3, S_BRIDGE = 4, S_SPOON = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_NUMBER, dwellMs: null }],
  [{ idx: S_WEIGH, dwellMs: null }],
  [{ idx: S_NAME, dwellMs: null }],
  [{ idx: S_TIME, dwellMs: null }],
  [{ idx: S_BRIDGE, dwellMs: null }],
  [{ idx: S_SPOON, dwellMs: null }],
];
/** How long each beat's own run takes, in seconds. */
const CAP = [2.4, 1.5, 1.5, 2.6, 1.8, 1.4];

const SHELF_Y = 402;
/** The three piles on the weigh beat. */
const PILES = [{ sym: 'H', x: 400 }, { sym: 'C', x: 500 }, { sym: 'O', x: 600 }];
const HONESTY = 'every pile: 6.022 \u00d7 10^23 atoms';

export class MoleCounterSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() covers each beat's short run
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The chemist\'s dozen, told out. First the number itself: 602,200,000,000,000,000,000,000, which is 6.022 ' +
    'times ten to the twenty-three, Avogadro\'s number. Then a mole weighed: a mole of hydrogen atoms is 1 gram, ' +
    'of carbon 12 grams, of oxygen 16 grams. Then the name: one mole of anything is this many of that thing. ' +
    'Counting a mole at a million a second takes 19 billion years, longer than the universe so far, and 21 hours ' +
    'if everyone on Earth counts at a billion a second. Then the bridge: a count on one side, a balance on the ' +
    'other. And a spoon of water, which is about a mole of molecules.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run it again' },
    { type: 'select', id: 'element', label: 'Atom:', options: [
      { value: 'H', label: 'hydrogen' },
      { value: 'C', label: 'carbon' },
      { value: 'O', label: 'oxygen' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._p = 0;
    this._cap = CAP[0];
    this._pick = 'H';
    this._weighed = new Set();
    this._fired = {};
  }

  enter(stage) {
    this._p = 0;
    this._cap = CAP[stage] ?? 2.4;
    this._fired = {};
    // The ticks are the weigh beat's own record of what landed on the pan.
    // Leaving the beat takes them with it, or a lesson resumed further on
    // arrives carrying three weighings that nobody did here.
    if (stage !== S_WEIGH) this._weighed.clear();
  }

  isControlHidden(id) { return id === 'element' && this.stage !== S_WEIGH; }
  isControlDisabled() { return false; }
  getControlValue(id) { return id === 'element' ? this._pick : undefined; }

  /** Replay this beat's run from the top. */
  _replay() {
    this._p = 0;
    this._fired = {};
    this.requestUiUpdate?.();
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'again') this._replay();
    else if (id === 'element') {
      this._pick = value;
      this._replay();
    }
  }

  pointerUp(p) {
    if (this.stage === S_WEIGH) {
      const hit = PILES.find((q) => Math.abs(p.x - q.x) < 55 && p.y > 300 && p.y < 448);
      if (hit) {
        this._pick = hit.sym;
        this._replay();
        return;
      }
    }
    if (p.y > 250) this._replay();
  }

  update(d) {
    const before = this._p;
    this._p = Math.min(this._cap, this._p + d);
    const once = (k) => {
      if (before < k && this._p >= k && !this._fired[k]) {
        this._fired[k] = true;
        return true;
      }
      return false;
    };
    const st = this.stage;
    if (st === S_NUMBER && once(2.2)) this.celebrate(340, 200, 16);
    else if (st === S_WEIGH && once(1.05)) {
      this._weighed.add(this._pick);
      if (this._weighed.size === 3) this.celebrate(170, 260, 28);
      this.requestUiUpdate?.();
    } else if (st === S_NAME && once(0.9)) this.celebrate(340, 296, 26);
    else if (st === S_BRIDGE && once(1.1)) this.celebrate(570, 300, 22);
    else if (st === S_SPOON && once(1.25)) this.celebrate(250, 320, 20);
  }

  busy() { return this._p < this._cap; }

  // -- Beat 0: the number in full ------------------------------------------------------

  _beatNumber(ctx, c, t) {
    const k = Math.min(1, this._p / 2.2);
    drawCard(ctx, c, 90, 96, 500, 204);
    AVOGADRO_ROWS.forEach((rowText, i) => {
      const y = 186 + i * 60;
      const lit = Math.max(0, Math.min(1, k * 2 - i));
      if (lit > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(100, y - 26, 480 * lit, 52);
        ctx.clip();
        rr(ctx, 100, y - 26, 480, 52, 9);
        // Nearly the full warning tone, not a wash of it: the lit ink is
        // c.bgDeep, which is near-black in the dark theme and near-white in the
        // light one, and it needs a chip of its own strength under it. A 0.3 mix
        // put white on pale tan in the light theme - 1.3:1, on the one number
        // the whole beat is about.
        ctx.fillStyle = mix(c.warning, c.bgSurface, 0.2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = lit > 0.6 ? c.bgDeep : c.label;
      ctx.font = font(c, 800, 40, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rowText, 340, y);
    });
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, "the chemist's dozen", 340, 40, { bg: c.s2, size: 17, ...q });
    pill(ctx, c, AVOGADRO_SHORT, 260, 336, { bg: c.accent, size: 16 });
    pill(ctx, c, "Avogadro's number", 520, 336, { bg: c.s5, size: 15 });
    drawKabir(ctx, c, 108, 402, 0.55, k > 0.9 ? 'proud' : 'think', t);
  }

  // -- Beat 1: a mole weighed ------------------------------------------------------------

  _beatWeigh(ctx, c, t) {
    const fly = Math.min(1, this._p / 1.05);
    const rel = ELEMENTS[this._pick].rel;
    const landed = this._p >= 1.05;
    const from = PILES.find((q) => q.sym === this._pick);
    // The nine atoms of the chosen pile, in the air between pile and pan.
    for (let i = 0; i < 9; i++) {
      const row = i % 3, col = (i / 3) | 0;
      const ax = 170 + (col - 1) * 30, ay = 330 - row * 20 - 13;
      const k = Math.max(0, Math.min(1, fly * 1.2 - i * 0.025));
      const x = from.x + (ax - from.x) * k;
      const y = 396 + (ay - 396) * k - Math.sin(k * Math.PI) * 56;
      drawAtomFace(ctx, c, this._pick, x, y, 12, t, { mood: k > 0.6 ? 'happy' : 'sad' });
    }
    drawBalance(ctx, c, 170, 330, landed ? rel : 0);
    const rp = popAt(this._p, 1.05);
    if (rp) pill(ctx, c, `${ELEMENTS[this._pick].name}: ${rel.toFixed(1)} g`, 170, 244, { bg: c.good, size: 17, ...rp });
    else pill(ctx, c, 'tap a pile to weigh it', 170, 244, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
    // The piles still waiting on the bench, with the record under each.
    PILES.forEach((q) => {
      const done = this._weighed.has(q.sym);
      if (q.sym !== this._pick || fly < 1) drawStack(ctx, c, q.x, 396, q.sym, 9, 12, t, { seed: 7 });
      pill(ctx, c, ELEMENTS[q.sym].name, q.x, 430, { bg: done ? c.s1 : c.labelMuted, size: 14 });
      if (done) {
        drawTick(ctx, c, q.x - 54, 430, 8, c.good);
        pill(ctx, c, `${ELEMENTS[q.sym].rel.toFixed(1)} g`, q.x, 458, { bg: c.good, size: 14 });
      }
    });
    pill(ctx, c, HONESTY, 16, 36, { bg: c.s5, size: 14, align: 'left' });
  }

  // -- Beat 2: the name -------------------------------------------------------------------

  _beatName(ctx, c, t) {
    drawCard(ctx, c, 120, 100, 440, 230);
    pill(ctx, c, 'a dozen, for atoms', 140, 124, { bg: c.s2, size: 15, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 24, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1 mole = 6.022 \u00d7 10^23', 340, 164);
    if (this._p >= 0.9) stampInk(ctx, c, 340, 296, this._p - 0.9);
    drawStamp(ctx, c, 340, 270, Math.min(1, this._p / 0.85));
    // Three piles, each one mole: what "of anything" means.
    [[200, 'H'], [340, 'C'], [480, 'O']].forEach(([x, sym]) => {
      drawStack(ctx, c, x, 396, sym, 6, 10, t, { seed: 5 });
      pill(ctx, c, '1 mole', x, 428, { bg: c.s1, size: 14 });
    });
    const q = popAt(this._p, 0.9);
    if (q) pill(ctx, c, 'of anything at all', 340, 470, { bg: c.accent, size: 15, ...q });
  }

  // -- Beat 3: how long the count takes -----------------------------------------------------

  _beatTime(ctx, c, t) {
    drawCard(ctx, c, 150, 130, 490, 250);
    pill(ctx, c, 'how long a mole takes to count', 164, 146, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'band = the universe', 626, 146, { bg: c.s5, size: 14, align: 'right' });
    // A river of atoms crossing the card between the two rows.
    for (let i = 0; i < 20; i++) {
      const u = (t * 0.2 + i / 20) % 1;
      ctx.beginPath();
      ctx.arc(176 + u * 440, 282 + Math.sin(i * 1.7) * 15, 4, 0, Math.PI * 2);
      ctx.fillStyle = i % 4 ? mix(c.s1, c.bgSurface, 0.3) : c.s2;
      ctx.fill();
    }
    [SPEEDS[1], SPEEDS[3]].forEach((sp, i) => {
      drawTimeRow(ctx, c, {
        x: 170, y: 224 + i * 88, w: 450, sp, done: this._p >= (i === 0 ? 0.35 : 1.5), t, col: c.s1,
      });
    });
    drawKabir(ctx, c, 96, 402, 0.58, this._p > 1.5 ? 'oops' : 'think', t);
  }

  // -- Beat 4: the bridge ---------------------------------------------------------------------

  _beatBridge(ctx, c, t) {
    // A dozen of beads above: the count we already have a name for.
    for (let i = 0; i < 12; i++) {
      const x = 262 + i * 15, y = 112;
      ctx.beginPath();
      ctx.arc(x, y + 2, 8, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.s2, 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = c.s2;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 2.4, y - 2.6, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(c.s2, 0.6);
      ctx.fill();
    }
    pill(ctx, c, 'a dozen \u00b7 12', 340, 142, { bg: c.s2, size: 15 });
    // The arch itself: a count on one side, grams on the other.
    const stone = mix(c.labelMuted, c.bgSurface, 0.35);
    ctx.beginPath();
    ctx.moveTo(210, 400);
    ctx.lineTo(210, 300);
    ctx.arc(340, 300, 130, Math.PI, 0);
    ctx.lineTo(470, 400);
    ctx.lineTo(430, 400);
    ctx.lineTo(430, 300);
    ctx.arc(340, 300, 90, 0, Math.PI, true);
    ctx.lineTo(250, 400);
    ctx.closePath();
    ctx.fillStyle = darken(stone, 0.3);
    ctx.fill();
    ctx.fillStyle = stone;
    ctx.fill();
    rr(ctx, 322, 176, 36, 26, 5);
    ctx.fillStyle = darken(stone, 0.35);
    ctx.fill();
    rr(ctx, 320, 172, 36, 26, 5);
    ctx.fillStyle = lighten(stone, 0.3);
    ctx.fill();
    pill(ctx, c, 'count \u2192 grams', 340, 218, { bg: c.accent, size: 15 });
    // Atoms crossing under the arch: the count on its way to the balance.
    for (let i = 0; i < 9; i++) {
      const u = (t * 0.12 + i / 9) % 1;
      const x = 168 + u * 300;
      const y = 356 - Math.sin(u * Math.PI) * 74;
      drawAtomFace(ctx, c, 'H', x, y, 7, t, {});
    }
    // A mole of hydrogen on the shelf, and the balance that reads it.
    drawStack(ctx, c, 120, 396, 'H', 9, 12, t, { seed: 11 });
    pill(ctx, c, '1 mole', 120, 428, { bg: c.s1, size: 15 });
    pill(ctx, c, AVOGADRO_SHORT, 120, 458, { bg: c.s5, size: 14 });
    const landed = this._p >= 1.1;
    for (let i = 0; i < 9; i++) {
      const row = i % 3, col = (i / 3) | 0;
      drawAtomFace(ctx, c, 'H', 570 + (col - 1) * 26, 330 - row * 18 - 11, 11, t, { mood: landed ? 'happy' : 'sad' });
    }
    drawBalance(ctx, c, 570, 330, landed ? 1 : 0, { s: 0.85 });
    const q = popAt(this._p, 1.1);
    if (q) pill(ctx, c, '1 mole of H \u2192 1.0 g', 570, 442, { bg: c.good, size: 15, ...q });
    else pill(ctx, c, 'weighing\u2026', 570, 442, { bg: c.accent, size: 15 });
  }

  // -- Beat 5: a spoon of water ----------------------------------------------------------------

  _beatSpoon(ctx, c, t) {
    const fill = Math.min(1, this._p / 1.2);
    drawSpoon(ctx, c, 250, 340, 1.2, t, { fill: 0.12 + 0.88 * fill });
    drawSpoon(ctx, c, 500, 364, 0.72, t, { fill: 0.25 + 0.75 * fill });
    pill(ctx, c, '1 tablespoon \u2248 0.8 mole', 250, 442, { bg: c.s1, size: 15 });
    pill(ctx, c, '1 teaspoon \u2248 0.3 mole', 500, 442, { bg: c.s7, size: 15 });
    drawWaterMol(ctx, c, 596, 158, 26, t, { face: true });
    pill(ctx, c, 'H2O \u00b7 18 g a mole', 596, 232, { bg: c.s3, size: 15 });
    const q = popAt(this._p, 1.05);
    if (q) pill(ctx, c, 'moles, or a tiny fraction of one', W / 2, 490, { bg: c.warning, size: 15, ...q });
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 12, 668, SHELF_Y);
    if (this.stage === S_NUMBER) this._beatNumber(ctx, c, t);
    else if (this.stage === S_WEIGH) this._beatWeigh(ctx, c, t);
    else if (this.stage === S_NAME) this._beatName(ctx, c, t);
    else if (this.stage === S_TIME) this._beatTime(ctx, c, t);
    else if (this.stage === S_BRIDGE) this._beatBridge(ctx, c, t);
    else this._beatSpoon(ctx, c, t);
  }
}
