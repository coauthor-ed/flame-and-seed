/**
 * CrowdScene (preset: born, labelled) - blk-l02-04-01-s03 (explain). Three live
 * boxes with the words laid on them: temperature is the jiggle, stickiness is the
 * pull, a state is the contest between them, melting points, the
 * Crowd joins the wall, the rule, and ghee on a warm roti.
 *
 * Beats (eleven paragraphs, splitSteps() counts 11):
 *   0 Jiggle     - cold box slow, warm box fast: the average kinetic energy.
 *   1 Pull       - the pull lines between neighbours: H-bonds, dipoles, dispersion.
 *   2 Contest    - three boxes: solid, liquid, gas.
 *   3 Who wins   - each box named in turn.
 *   4 Points     - melting and boiling points; stickier stuff has higher ones.
 *   5 The wall   - the Crowd joins the Hill and the Tug-of-War.
 *   6 Rule       - state = jiggle against stickiness.
 *   7 Ghee       - dispersion forces only, and each tug is weak.
 *   8 Chains     - one long straight chain, lying side by side: many tugs add up.
 *   9 Bent       - a double bond bends the chain, so bent chains cannot lie flat.
 *   10 Tawa      - far above 35 degrees the ghee runs; a cool draught sets it.
 *
 * Canvas: small live particle boxes; labels are chips only.
 */
import { StoryScene } from './StoryScene.js';
import {
  pill, popAt, rr, alpha, drawHillBackdrop, drawCard, drawBox, drawParticles, ParticleBox, STICK,
  STATE_COL, drawMarble,
} from './CrowdKit.js';
import { drawRope } from './TugKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
  [{ idx: 6, dwellMs: null }],
  [{ idx: 7, dwellMs: null }],
  [{ idx: 8, dwellMs: null }],
  [{ idx: 9, dwellMs: null }],
  [{ idx: 10, dwellMs: null }],
];
const S_JIG = 0, S_PULL = 1, S_CONTEST = 2, S_WINS = 3, S_POINTS = 4, S_WALL = 5, S_RULE = 6,
  S_GHEE = 7, S_CHAINS = 8, S_BEND = 9, S_TAWA = 10;
const BOXES = [
  { id: 'solid', x0: 30, stick: 'high', temp: -150 },
  { id: 'liquid', x0: 250, stick: 'middle', temp: 25 },
  { id: 'gas', x0: 470, stick: 'low', temp: 150 },
];
/** Rows of beads: straight chains lying flat (ghee) or kinked ones (cooking oil). */
const CHAIN_ROWS = 4, CHAIN_BEADS = 10;
/** Seconds the tawa box spends hot, then cold. update() and draw() must agree on this. */
const TAWA_PHASE = 6;

function smallBox(x0, stick, temp, seed, n = 34) {
  const b = new ParticleBox({ x0, y0: 110, x1: x0 + 180, y1: 330, gravity: 4, stick: typeof stick === 'number' ? stick : STICK[stick], temp, seed });
  b.fill(n, 7, 0, { x0, y0: 250, x1: x0 + 180, y1: 330 });
  return b;
}

export class CrowdSceneLabelled extends StoryScene {
  static CONTINUOUS = true;   // the crowds never stop jiggling
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Temperature is how hard particles jiggle; stickiness is how hard they pull on each other. A state is the ' +
    'contest: stickiness wins, a solid; enough jiggle to slide, a liquid; jiggle wins, a gas. Stickier stuff melts ' +
    'and boils at higher temperatures. Ghee is held together by dispersion alone, so a warm roti melts it and a cool draught sets it.';

  constructor(container, config) {
    super(container, config);
    this._boxes = [];
  }

  enter(stage) {
    if (stage === S_JIG) this._boxes = [smallBox(90, 'low', -150, 3, 24), smallBox(410, 'low', 150, 4, 24)];
    else if (stage === S_PULL) this._boxes = [smallBox(250, 'middle', 25, 5)];
    else if (stage === S_GHEE) this._boxes = [smallBox(250, 'low', 25, 6, 130)];
    // The tawa box is the same fat, packed hard enough to condense at all: at 34
    // molecules in this box the crowd stayed a dilute liquid at every temperature, so
    // "a cool draught sets it" played over a box that never set. 130 molecules at a
    // stick of 4000 puts it either side of the melting contest - solid at -60, liquid
    // at +60 - which is what the caption claims.
    else if (stage === S_TAWA) this._boxes = [smallBox(250, 4000, 25, 6, 130)];
    else if (stage === S_WALL || stage === S_POINTS || stage === S_CHAINS || stage === S_BEND) this._boxes = [];
    else this._boxes = BOXES.map((d, i) => smallBox(d.x0, d.stick, d.temp, 11 + i));
    this._ghee = 0;
  }

  update(d) {
    for (const b of this._boxes) b.step(d);
    // The Tawa beat is the ghee box driven hot and cold: it runs and then sets. The
    // 6 s phase is the time the crowd actually needs to re-order after a swing; on the
    // old 2.5 s the particles changed speed but never changed their arrangement, so
    // the box was a liquid under the caption "a cool draught sets it" throughout. The
    // Ghee beat itself is the same box held packed, so the two beats say different
    // things about the same fat.
    if (this.stage === S_TAWA) {
      this._ghee += d;
      const warm = Math.floor(this._ghee / TAWA_PHASE) % 2 === 1;
      this._boxes[0].temp = warm ? 60 : -60;
    }
  }

  draw(ctx, c, t) {
    drawHillBackdrop(ctx, c, t);
    const st = this.stage;
    const say = (txt, bg, at, x = 340, y = 470) => {
      const q = popAt(this.age, at);
      if (q) pill(ctx, c, txt, x, y, { bg, size: 15, ...q });
    };
    for (const b of this._boxes) {
      drawBox(ctx, c, b);
      drawParticles(ctx, c, b, { heat: st === S_JIG });
    }
    if (st === S_JIG) {
      pill(ctx, c, 'cold: slow', 180, 80, { bg: c.s1, size: 15 });
      pill(ctx, c, 'warm: fast', 500, 80, { bg: c.bad, size: 15 });
      say('temperature = how hard they jiggle', c.accent, 0.4, 340, 400);
      say('the average kinetic energy, nothing more', c.labelMuted, 1.2);
    }
    if (st === S_PULL) {
      const b = this._boxes[0];
      ctx.strokeStyle = alpha(c.s5, 0.8);
      ctx.lineWidth = 2;
      for (let i = 0; i < b.p.length; i++) for (let j = i + 1; j < b.p.length; j++) {
        const a = b.p[i], q = b.p[j];
        if ((a.x - q.x) ** 2 + (a.y - q.y) ** 2 < 22 * 22) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
      pill(ctx, c, 'stickiness = how hard they pull', 340, 80, { bg: c.s5, size: 15 });
      say('H-bonds, dipole forces, dispersion: one dial', c.labelMuted, 0.8, 340, 400);
    }
    if (st === S_CONTEST || st === S_WINS || st === S_RULE) {
      BOXES.forEach((d, i) => {
        const on = st !== S_WINS || Math.floor(this.age / 1.6) % 3 === i;
        pill(ctx, c, d.id, d.x0 + 90, 360, { bg: STATE_COL(c, d.id), size: 16, alpha: on ? 1 : 0.35 });
      });
      if (st === S_CONTEST) say('a state is a contest: jiggle against stickiness', c.accent, 0.4, 340, 80);
      if (st === S_WINS) {
        const i = Math.floor(this.age / 1.6) % 3;
        const txt = ['stickiness wins: they jiggle in place', 'enough jiggle to slide, not escape', 'jiggle wins: they fill any box'][i];
        pill(ctx, c, txt, 340, 80, { bg: STATE_COL(c, BOXES[i].id), size: 15 });
      }
      if (st === S_RULE) {
        say('temperature is the jiggle', c.bad, 0.3, 340, 70);
        say('the pulls between molecules: the stickiness', c.s5, 0.9, 340, 420);
      }
    }
    if (st === S_POINTS) this._drawPoints(ctx, c, say);
    if (st === S_WALL) this._drawWall(ctx, c, t, say);
    if (st === S_GHEE) {
      pill(ctx, c, 'ghee: dispersion forces only, no O-H', 340, 70, { bg: c.s5, size: 15 });
      const q = popAt(this.age, 0.7);
      if (q) pill(ctx, c, 'each tug on its own is weak', 340, 400, { bg: c.labelMuted, size: 15, ...q });
    }
    if (st === S_CHAINS || st === S_BEND) this._drawChains(ctx, c, st === S_BEND);
    if (st === S_TAWA) {
      const warm = Math.floor(this._ghee / TAWA_PHASE) % 2 === 1;
      pill(ctx, c, 'a tawa is far above 35 degrees', 340, 70, { bg: c.warning, size: 15 });
      pill(ctx, c, warm ? 'the ghee runs' : 'a cool draught sets it', 340, 400, { bg: warm ? c.flame : c.s1, size: 15 });
    }
  }

  /**
   * Ghee's molecules: long straight chains lying side by side, so the weak tugs add up
   * over a lot of contact. Cooking oil's are the same chains with a double bond in the
   * middle, so they kink and cannot lie flat - the rows pull apart and never pack.
   */
  _drawChains(ctx, c, bent) {
    const x0 = 80, step = 58, r = 11, yTop = 160, rowGap = 74;
    const col = bent ? c.s5 : c.broth;
    for (let row = 0; row < CHAIN_ROWS; row++) {
      const y = yTop + row * rowGap + (bent ? row * 14 : 0);
      const pts = [];
      for (let i = 0; i < CHAIN_BEADS; i++) {
        // The bend: a single kink in the middle lifts one link clear of the row.
        const k = bent && i === Math.floor(CHAIN_BEADS / 2) ? 30 : 0;
        pts.push([x0 + i * step, y + k]);
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach(([x, yy], i) => (i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy)));
      ctx.stroke();
      for (const [x, yy] of pts) {
        ctx.beginPath();
        ctx.arc(x, yy, r, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      }
    }
    pill(ctx, c, bent ? 'a double bond bends it' : 'one long straight chain', 340, 70, { bg: bent ? c.s5 : c.accent, size: 15 });
    const q = popAt(this.age, 0.7);
    if (q) {
      pill(ctx, c, bent ? 'bent chains cannot lie flat: the tugs never add up' : 'side by side: a great many tugs, all adding up',
        340, 492, { bg: bent ? c.labelMuted : c.good, size: 15, ...q });
    }
  }

  /**
   * One temperature axis, two pulls, and the melting mark each one actually shows.
   *
   * The marks are measured off this model, not asserted: a box of 130 molecules in the
   * same 180x220 box as the boxes above, held 30 s at each temperature, scored by
   * `ParticleBox.state()`, four seeds each. A pull of 2000 is solid at -150 and liquid
   * at -125; a pull of 4000 is solid at -100 and liquid at 0. So the marks read about
   * -140 and about -40, and the ordering the slide claims - stickier stuff melts
   * higher - is the ordering the sim gives.
   *
   * There is deliberately no boiling mark. Every pull that has a solid phase at all
   * stays liquid from its melting point to the top of the ladder: nothing on this axis
   * ever boils, so any boiling number here would be a number the scene cannot show or
   * measure. The old row said "melts above 200 \u00b0C" for a stiff pull, which was both
   * unsupportable and backwards - a stiffer pull melts lower down the ladder, not off
   * the end of it.
   */
  _drawPoints(ctx, c, say) {
    const x0 = 80, x1 = 600;
    const X = (C) => x0 + ((C + 273) / 473) * (x1 - x0);
    const rows = [{ label: 'looser pulls', melt: -140, y: 290 }, { label: 'tighter pulls', melt: -40, y: 400 }];
    rows.forEach((r) => {
      rr(ctx, x0, r.y - 7, x1 - x0, 14, 7);
      ctx.fillStyle = c.raised;
      ctx.fill();
      pill(ctx, c, r.label, x0, r.y + 26, { bg: c.s5, size: 14, align: 'left' });
      ctx.beginPath();
      ctx.arc(X(r.melt), r.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = c.water;
      ctx.fill();
      pill(ctx, c, `melts ~${r.melt} \u00b0C`, X(r.melt), r.y - 26, { bg: c.water, size: 14 });
    });
    // Centred under both rows: right-aligned at the end of the lower row it sat on
    // top of that row's own melting mark.
    pill(ctx, c, 'nothing on this ladder boils', 340, 470, { bg: c.labelMuted, size: 14 });
    say('melting point: the solid loses the contest', c.water, 0.4, 340, 70);
    say('tighter pulls, higher melting points', c.s5, 1.4, 340, 108);
    say('a boiling point is higher still: off this ladder', c.s2, 1.9, 340, 146);
  }

  /** The wall of models: the Hill, the Tug-of-War, and now the Crowd. */
  _drawWall(ctx, c, t, say) {
    const frames = [
      { x: 60, title: 'the Hill', draw: (x, y) => { ctx.beginPath(); ctx.moveTo(x - 60, y + 30); ctx.quadraticCurveTo(x - 10, y - 50, x + 60, y + 30); ctx.strokeStyle = c.s3; ctx.lineWidth = 6; ctx.stroke(); drawMarble(ctx, c, x - 30 + Math.sin(t) * 20, y - 6, 10, c.s4, {}); } },
      { x: 260, title: 'the Tug-of-War', draw: (x, y) => drawRope(ctx, c, x - 60, x + 60, y, Math.sin(t) * 0.5, t) },
      { x: 460, title: 'the Crowd', draw: (x, y) => { for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(x - 40 + (i % 3) * 40 + Math.sin(t * 3 + i) * 6, y - 30 + Math.floor(i / 3) * 30 + Math.cos(t * 2 + i) * 6, 8, 0, Math.PI * 2); ctx.fillStyle = c.s7; ctx.fill(); } } },
    ];
    frames.forEach((f, i) => {
      const p = popAt(this.age, 0.2 + i * 0.5);
      if (!p) return;
      ctx.save();
      ctx.globalAlpha *= p.alpha;
      drawCard(ctx, c, f.x, 120, 170, 170);
      f.draw(f.x + 85, 200);
      ctx.restore();
      pill(ctx, c, f.title, f.x + 85, 312, { bg: i === 2 ? c.s7 : c.labelMuted, size: 15, alpha: p.alpha });
    });
    say('the Crowd joins the wall', c.accent, 1.6, 340, 80);
  }
}
