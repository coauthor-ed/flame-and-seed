/**
 * IceLatticeScene (preset: labelled) - blk-l02-04-04-s03 (explain). The same jar
 * of water replayed one paragraph at a time: bonds breaking and forming, then
 * four bonds each and hexagonal rings with holes, then fewer molecules in the same
 * box, then every other solid sinking, then the same molecules in more space, then
 * the pond with the fish in the 4 degree water under a floating lid.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Bonds   - liquid: bonds made and broken, the count on the pips; freeze it.
 *   1 Cage    - four bonds each, one hexagonal ring, a hole in the middle.
 *   2 Density - 43 in the box, not 47; an ice block riding on water.
 *   3 Sinks   - a solid sinks in its own melt; only ice, in water, floats.
 *   4 Space   - the same six molecules, loose or locked; same molecules, more space.
 *   5 Fish    - the pond: a floating lid, 4 degrees below it, the fish alive.
 *
 * Canvas: the crowd tumbling then locked, blocks rising and sinking, a pond with
 * fish in it. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, drawShelf, mix, alpha, rr, darken, outBack } from '../shared/StoryKit.js';
import {
  JAR, WaterJar, Pond, drawVessel, drawVesselRim, drawJarContents, drawHexRing, drawHole,
  drawFloatBlock, drawSinkBeaker, drawSpaceCompare,
  N_LIQ, N_ICE, BEND, SHOWS, hbCol, iceCol, waterCol,
} from './IceKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_BONDS = 0, S_CAGE = 1, S_DENSITY = 2, S_SINKS = 3, S_SPACE = 4, S_FISH = 5;

const CARD_X = 462, CARD_W = 200;

/** A soft panel card, for the side notes. */
function panel(ctx, c, x, y, w, h) {
  ctx.save();
  rr(ctx, x, y + 4, w, h, 11);
  ctx.fillStyle = darken(c.bgSurface, 0.32);
  ctx.fill();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export class IceLatticeSceneLabelled extends StoryScene {
  static CONTINUOUS = true;    // water molecules never stop moving, in any of the six beats
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Water in a jar, replayed six ways. Liquid: hydrogen bonds form and break, shown as a row of pips. Frozen: every ' +
    'molecule takes four bonds and rings of six leave a hole in the middle, so 43 molecules fit the marked box where ' +
    '47 fitted before, and an ice block rides on water with only about 8% of itself showing. A solid dropped into its ' +
    'own melt sinks: set ghee in melted ghee, a block of wax in melted wax, a lump of iron in molten iron. Only ice, ' +
    'in water, floats. Six molecules drawn loose and then locked take the same count and more room. A winter pond: ' +
    'the ice lid floats, the deep water stays at 4 degrees, and the fish live in it until spring.';

  static CONTROLS = [
    { type: 'button', id: 'freeze', label: 'Freeze it' },
    { type: 'button', id: 'melt', label: 'Melt it' },
  ];

  constructor(container, config) {
    super(container, config);
    this._jar = new WaterJar(11);
    this._pond = new Pond('open');
    this._runAt = -1;
    this._winAt = -1;
    this._spaceWin = -1;
  }

  enter(stage) {
    this._runAt = -1;
    this._winAt = -1;
    this._spaceWin = -1;
    if (stage === S_CAGE || stage === S_DENSITY) {
      this._jar.freezeNow();
    } else {
      this._jar.reset(11);
    }
    if (stage === S_FISH) { this._pond.reset('open'); this._pond.start(); }
  }

  isControlHidden() { return this.stage >= S_SINKS; }
  isControlDisabled() { return this._jar.mode === 'cooling' || this._jar.mode === 'freezing'; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'freeze') this._jar.cool();
    else if (id === 'melt') this._jar.melt();
    this.requestUiUpdate?.();
  }

  update(d) {
    this._jar.step(d);
    this._pond.step(d);
    if (this.stage === S_BONDS && this._jar.frozen && this._runAt < 0) this._runAt = 0;
    if (this._runAt >= 0 && this._runAt < 4) this._runAt += d;
    if (this.stage === S_FISH && !this._pond.running && this._pond.log.length >= 4 && this._winAt < 0) {
      this._winAt = 0;
      this.celebrate(W / 2, 250, 30);
    }
  }

  pointerUp(p) {
    if (this.stage > S_DENSITY) return;
    const q = this._jar.toLocal(p);
    if (Math.hypot(q.x, q.y) < JAR.r && this._jar.mode === 'liquid') this._jar.cool();
  }

  busy() { return this._jar.busy || this._pond.busy; }

  // -- beats ------------------------------------------------------------------

  _drawBonds(ctx, c, t) {
    const j = this._jar;
    const frozen = j.freeze >= 1;
    drawVessel(ctx, c, { ice: frozen, fill: frozen ? mix(c.bgDeep, c.glass, 0.6) : mix(c.bgSurface, c.water, 0.34) });
    drawJarContents(ctx, c, j, t, { mark: true, holes: false });
    drawVesselRim(ctx, c);
    let on = 0;
    for (const b of j.bonds) on += b;
    panel(ctx, c, CARD_X, 150, CARD_W, 128);
    pill(ctx, c, frozen ? 'four each' : 'made and broken', CARD_X + CARD_W / 2, 176, { bg: frozen ? c.accent : c.warning, size: 15 });
    for (let i = 0; i < 24; i++) {
      const col = i % 4, row = (i / 4) | 0;
      const px = CARD_X + 28 + col * 44, py = 210 + row * 20;
      const lit = frozen || j.bonds[i % j.bonds.length];
      ctx.strokeStyle = lit ? hbCol(c) : alpha(c.stroke, 0.9);
      ctx.lineWidth = 3;
      ctx.setLineDash(lit ? [4, 3] : [1, 5]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px - 9, py);
      ctx.lineTo(px + 9, py);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (frozen) {
      const q = popAt(this.age, 0.2);
      if (q) pill(ctx, c, 'they stop breaking', CARD_X + CARD_W / 2, 320, { bg: c.accent, size: 15, ...q });
    } else {
      pill(ctx, c, 'tap the jar to freeze it', CARD_X + CARD_W / 2, 320, {
        bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  _drawCage(ctx, c, t) {
    const j = this._jar;
    drawVessel(ctx, c, { ice: true, fill: mix(c.bgDeep, c.glass, 0.6) });
    drawJarContents(ctx, c, j, t, { mark: true, holes: true });
    drawVesselRim(ctx, c);
    // The hero: one ring of six, big, with its hole.
    const hx = 560, hy = 176;
    panel(ctx, c, 470, 88, 196, 268);
    drawHexRing(ctx, c, hx, hy, 58, { s: 1.0, alpha: 1 });
    drawHole(ctx, c, hx, hy, 18, { found: true });
    pill(ctx, c, 'a hole', hx, hy + 90, { bg: c.warning, size: 15 });
    pill(ctx, c, 'six in a ring', hx, hy + 116, { bg: c.accent, size: 14 });
    pill(ctx, c, 'four bonds each', hx, hy + 144, { bg: hbCol(c), size: 14 });
    pill(ctx, c, `bent: ${BEND.toFixed(1)} degrees`, W / 2, 492, { bg: c.s6, size: 15 });
  }

  _drawDensity(ctx, c, t) {
    const j = this._jar;
    drawVessel(ctx, c, { ice: true, fill: mix(c.bgDeep, c.glass, 0.6) });
    drawJarContents(ctx, c, j, t, { mark: true, holes: false, excess: true });
    drawVesselRim(ctx, c);
    pill(ctx, c, `${N_ICE} in the marked box`, 240, 462, { bg: c.accent, size: 15 });
    pill(ctx, c, `not ${N_LIQ}`, 400, 462, { bg: c.warning, size: 15 });
    // An ice block on water: 1 - 0.917/1.000 is 0.083, so just over 8% shows.
    const box = { x0: 468, y0: 300, x1: 656, y1: 470 };
    drawFloatBlock(ctx, c, box, SHOWS, { face: true });
    pill(ctx, c, 'ice on water', 562, 276, { bg: c.accent, size: 15 });
    pill(ctx, c, 'just over 8% shows', 562, 500, { bg: c.good, size: 15 });
  }

  _drawSinks(ctx, c, t) {
    // The slide's claim is about a solid sinking in the liquid made of itself, so
    // that is what is drawn: every block goes into its own melt and only the ice
    // is put into water. Each solid starts above the liquid and settles, so the
    // beat shows the sinking and the floating rather than only its end state.
    const u = Math.min(1, this.age / 1.1);
    const drop = 1 - outBack(u);
    const rise = outBack(Math.max(0, (this.age - 0.5) / 1.1));
    const items = [
      {
        name: 'ghee', melt: 'melted ghee', floats: false, show: 0.95 * drop,
        col: mix(c.s2, c.bgDeep, 0.32), liquid: mix(c.s2, c.bgSurface, 0.62),
      },
      {
        name: 'wax', melt: 'melted wax', floats: false, show: 0.95 * drop,
        col: mix(c.label, c.s2, 0.45), liquid: mix(c.bgSurface, c.label, 0.22),
      },
      {
        name: 'iron', melt: 'molten iron', floats: false, show: 0.95 * drop,
        col: mix(c.stroke, c.label, 0.3), liquid: mix(c.s8, c.bgSurface, 0.5),
      },
      { name: 'ice', melt: 'water', floats: true, show: 0.62 * rise, col: iceCol(c), liquid: waterCol(c) },
    ];
    const w = 140, gap = 18;
    const x0 = (W - (items.length * w + (items.length - 1) * gap)) / 2;
    items.forEach((it, i) => {
      const x = x0 + i * (w + gap);
      const box = { x0: x, y0: 146, x1: x + w, y1: 356 };
      drawSinkBeaker(ctx, c, box, it.col, it.show, { liquid: it.liquid });
      pill(ctx, c, it.name, x + w / 2, 376, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, it.melt, x + w / 2, 408, { bg: c.labelMuted, size: 14 });
      const q = popAt(this.age, 0.3 + i * 0.25);
      if (q) {
        pill(ctx, c, it.floats ? 'floats' : 'sinks', x + w / 2, 442, {
          bg: it.floats ? c.good : c.warning, size: 15, ...q,
        });
      }
    });
    const cap = [['each sinks in its own melt', c.labelMuted, 14], ['only ice floats', c.accent, 15]];
    const q = popAt(this.age, 1.5);
    const cw = cap.map(([label, , size]) => label.length * size * 0.55 + 24);
    let cx = (W - (cw[0] + cw[1] + 12)) / 2;
    cap.forEach(([label, bg, size], i) => {
      pill(ctx, c, label, cx + cw[i] / 2, 486, { bg, size, ...(q ?? {}) });
      cx += cw[i] + 12;
    });
  }

  _drawSpace(ctx, c, t) {
    const spread = Math.min(1, this.age / 1.4);
    drawSpaceCompare(ctx, c, { cx: 200, cy: 240, r: 120 }, 0, t, { face: true });
    drawSpaceCompare(ctx, c, { cx: 490, cy: 240, r: 120 }, spread, t, { face: true });
    pill(ctx, c, 'loose', 200, 396, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'locked', 490, 396, { bg: c.accent, size: 15 });
    pill(ctx, c, '6 either way', W / 2, 434, { bg: c.s6, size: 15 });
    const q = popAt(this.age, 1.5);
    if (q) pill(ctx, c, 'same molecules, more space', W / 2, 474, { bg: c.good, size: 15, ...q });
    if (this.age > 1.7 && this._spaceWin < 0) { this._spaceWin = 0; this.celebrate(W / 2, 240, 30); }
  }

  _drawFish(ctx, c, t) {
    const p = this._pond;
    p.draw(ctx, c, t);
    const marks = p.log;
    let px = 24;
    for (let i = Math.max(0, marks.length - 3); i < marks.length; i++) {
      px += pill(ctx, c, marks[i].text, px, 470, { bg: i === marks.length - 1 ? c.accent : c.labelMuted, size: 14, align: 'left' }).w + 8;
    }
    pill(ctx, c, '4 degrees below the lid', W - 24, 506, { bg: c.good, size: 15, align: 'right' });
    if (p.u < 0.02) pill(ctx, c, 'the deep water stays at 4 degrees', W / 2, 428, { bg: c.accent, size: 15 });
    if (p.log.length >= 3) pill(ctx, c, 'the fish live in it', W / 2, 428, { bg: c.good, size: 15 });
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_FISH) return this._drawFish(ctx, c, t);
    if (this.stage === S_BONDS || this.stage === S_CAGE) drawShelf(ctx, c, 24, 656, 470);
    if (this.stage === S_BONDS) this._drawBonds(ctx, c, t);
    else if (this.stage === S_CAGE) this._drawCage(ctx, c, t);
    else if (this.stage === S_DENSITY) this._drawDensity(ctx, c, t);
    else if (this.stage === S_SINKS) this._drawSinks(ctx, c, t);
    else this._drawSpace(ctx, c, t);
  }
}
