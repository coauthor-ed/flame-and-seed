/**
 * CrowdScene (preset: reacts, labelled) - blk-l03-06-01-s04 (explain). A
 * lesson-local fork of simulations/shared/CrowdScene-reacts-labelled.js, same
 * five-paragraph explain beat, with the Warmer caption corrected.
 *
 * Why the fork. The shared scene hangs the chip "ten degrees warmer: often
 * double. That is the milk" under two boxes labelled "fridge, 5 C" and
 * "warm, 60 C". Those boxes are 55 degrees apart, not ten, and they measure a
 * gap of about 1.4x, not a doubling. A learner who measures the two boxes
 * under that caption gets a number the caption does not describe.
 *
 * The fix is to make the caption describe the two boxes, rather than to move
 * the boxes. Moving them to 25 C and 35 C, so that ten degrees really is the
 * gap, was measured and rejected: the model's temperature effect over 10 K is
 * about 1.06x, which is not visible at all. Ten degrees really does roughly
 * double a real reaction, but this sim cannot show it, and a caption that
 * overstates the picture is worse than one that describes it. So the boxes
 * stay 55 degrees apart, where the sim has a real, visible gap to show, and
 * the chip now says what that gap is. The rule of thumb itself is not lost: it
 * is on the slide, where it is stated as a fact about milk rather than as a
 * measurement of these two boxes.
 *
 * Beats (five paragraphs, splitSteps() counts 5):
 *   0 Collisions - only hard enough hits react: gold burst for a reaction, grey for a bounce.
 *   1 Warmer     - fridge against warm; the gap these two boxes actually show; the milk.
 *   2 More       - middle red against double red.
 *   3 Surface    - lump against powder; flour dust.
 *   4 Rule       - warmer, more concentrated, more surface: more collisions that count.
 *
 * Canvas: reacting particles; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawHillBackdrop, drawBox, drawParticles, ReactionBox, drawFlashes } from '../shared/CrowdKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_COLL = 0, S_WARM = 1, S_MORE = 2, S_SURF = 3, S_RULE = 4;
const L = { x0: 30, y0: 110, x1: 330, y1: 400 }, R = { x0: 350, y0: 110, x1: 650, y1: 400 };
// Enough reds that a 20 s window is a reading rather than a few scattered hits.
const EA = 2.2, REDS = 60, RUN_S = 20;

export class CrowdSceneReactsLabelledMilk extends StoryScene {
  static CONTINUOUS = true;   // the crowds never stop jiggling
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Red and blue particles react only when they collide hard enough; the number of successful collisions each ' +
    'second is the rate. Warmer boxes, boxes with more red, and blue as powder instead of a lump all react faster, ' +
    'because each gives more collisions that count.';

  constructor(container, config) {
    super(container, config);
    this._pair = [];
    this._seedBase = ((Math.random() * 1e6) | 0);
  }

  enter(stage) {
    const one = (box, o) => new ReactionBox({ ...box, red: REDS, ea: EA, ...o });
    // Same seed in both boxes: the same starting places and directions, only the jiggle differs.
    if (stage === S_COLL || stage === S_RULE) this._pair = [{ label: null, rx: new ReactionBox({ x0: 140, y0: 110, x1: 540, y1: 400, red: 36, ea: EA }) }];
    if (stage === S_WARM) this._pair = [{ label: 'fridge, 5 \u00b0C', rx: one(L, { temp: 5, seed: this._seedBase + 1 }) }, { label: 'warm, 60 \u00b0C', rx: one(R, { temp: 60, seed: this._seedBase + 1 }) }];
    if (stage === S_MORE) this._pair = [{ label: 'middle red', rx: one(L, { seed: this._seedBase + 2 }) }, { label: 'double red', rx: one(R, { red: REDS * 2, seed: this._seedBase + 2 }) }];
    if (stage === S_SURF) this._pair = [{ label: 'a lump', rx: one(L, { seed: this._seedBase + 3 }) }, { label: 'powder', rx: one(R, { powder: true, seed: this._seedBase + 3 }) }];
    this._t = 0;
  }

  update(d) {
    this._t += d;
    for (const p of this._pair) p.rx.step(d);
    if (this._t > RUN_S) this.enter(this.stage);
  }

  draw(ctx, c, t) {
    drawHillBackdrop(ctx, c, t);
    const st = this.stage;
    const say = (txt, bg, at, x = 340, y = 470) => {
      const q = popAt(this.age, at);
      if (q) pill(ctx, c, txt, x, y, { bg, size: 15, ...q });
    };
    for (const p of this._pair) {
      const b = p.rx.box;
      drawBox(ctx, c, b);
      drawParticles(ctx, c, b);
      drawFlashes(ctx, c, p.rx);
      if (p.label) pill(ctx, c, `${p.label}: ${p.rx.count} reacted`, (b.x0 + b.x1) / 2, b.y0 - 24, { bg: c.s5, size: 14 });
    }
    if (st === S_COLL) {
      pill(ctx, c, 'gold: hard enough, it reacts. Grey: a bounce', 340, 60, { bg: c.warning, size: 14 });
      say('successful collisions per second: the rate', c.accent, 1.0);
    }
    if (st === S_WARM) {
      // The first chip drops "more often": collision frequency in this model
      // barely moves with temperature (measured 4.7 meetings/s at 5 C against
      // 5.0 at 90 C), and almost all of the effect is the harder collisions.
      say('moving faster: a larger share of the hits are hard enough', c.bad, 0.5, 340, 440);
      // The second chip now describes the pair the learner can actually see:
      // two boxes 55 degrees apart, and the gap they really show.
      say('these two boxes are 55 degrees apart, and the warm one is well ahead', c.labelMuted, 1.4, 340, 488);
    }
    if (st === S_MORE) say('more red in the same space: blue meets red more often', c.s6, 0.5, 340, 450);
    if (st === S_SURF) {
      say('a lump\'s inside cannot be hit; powder is nearly all surface', c.s1, 0.5, 340, 440);
      say('why flour dust can explode', c.flame, 1.4, 340, 488);
    }
    if (st === S_RULE) {
      pill(ctx, c, 'reactions happen through collisions', 340, 60, { bg: c.accent, size: 15 });
      say('warmer, more concentrated, more surface: more that count', c.good, 0.8);
    }
  }
}
