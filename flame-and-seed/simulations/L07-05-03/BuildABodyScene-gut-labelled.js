/**
 * BuildABodyScene-gut-labelled - blk-l07-05-03-s03 (explain). The same gut
 * wall the learner just built, now named: one paragraph, one tissue, one part
 * of it lit and the rest dimmed. Then the four tissues layered into an organ,
 * and organs chained into a system.
 *
 * Beats (the slide's seven paragraphs, splitSteps() counts 7):
 *   0 Four    - the wall with all four tissues in, unlabelled: four kinds.
 *   1 Epithe  - the lining lit, packed edge to edge, also in skin and a lung.
 *   2 Connec  - connective lit, cells in a mesh, also in bone and blood.
 *   3 Muscle  - both muscle layers lit, circular and along, squeezing.
 *   4 Nerve   - the net lit between the muscle layers, also in brain and cord.
 *   5 Organ   - the four layered into a structure: the stomach and the small gut.
 *   6 System  - organs in a chain: mouth to stomach to small gut to large gut.
 *
 * Canvas: the same cross-section, lit one band at a time, with a wave that can
 * be replayed so the muscle and nerve beats are the motion they describe.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, mix, alpha, darken, lighten, leader, drawCard } from '../shared/StoryKit.js';
import {
  GutWall, TISSUES, tissueOf, WALL, BAND_TISSUE,
  colEpi, colConn, colMuscle, colNerve, colFood,
  drawBench, drawGutWall, drawOrganChain, drawTorso, drawLog, drawMark, chipRow, drawVilli,
  drawEpithelium, drawConnective, drawMuscleOuter, drawNerveNet,
} from './GutKit.js';

const S_FOUR = 0, S_EPITH = 1, S_CONNECT = 2, S_MUSCLE = 3, S_NERVE = 4, S_ORGAN = 5, S_SYSTEM = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_FOUR, dwellMs: null }],
  [{ idx: S_EPITH, dwellMs: null }],
  [{ idx: S_CONNECT, dwellMs: null }],
  [{ idx: S_MUSCLE, dwellMs: null }],
  [{ idx: S_NERVE, dwellMs: null }],
  [{ idx: S_ORGAN, dwellMs: null }],
  [{ idx: S_SYSTEM, dwellMs: null }],
];

/** Which band each naming beat lights up, and the tag it puts on the card. */
const LIT = {
  [S_EPITH]: { key: 'lining', band: 'lining', title: 'epithelial' },
  [S_CONNECT]: { key: 'connective', band: 'connective', title: 'connective' },
  [S_MUSCLE]: { key: 'muscle', band: 'muscle', title: 'muscle' },
  [S_NERVE]: { key: 'nerve', band: 'nerve', title: 'nervous' },
};
/** Where each tissue also lives, as the slide says, one line each. */
const ALSO = {
  epithelial: ['gut lining', 'skin', 'lung lining'],
  connective: ['gut wall', 'every organ', 'bone, cartilage', 'blood'],
  muscle: ['gut wall', 'heart'],
  nervous: ['gut wall', 'brain', 'spinal cord'],
};
const ALSO_AT = { x: 20, y: 424 };
const TAKE = { x: 468, y: 44, w: 196 };
/**
 * The two muscle bands carry the same tissue, so the row would read "muscle"
 * twice. The slide says two layers, one along and one round, and the labels
 * now say the same thing.
 */
const BAND_LABEL = { muscleIn: 'muscle: round', muscleOut: 'muscle: along' };

export class BuildABodySceneGutLabelled extends StoryScene {
  static CONTINUOUS = false;        // the replayed wave is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The four animal tissues, one at a time in a gut wall. Epithelial: sheets of cells packed edge to edge, in the ' +
    'gut lining, the skin and a lung. Connective: cells scattered in a mesh of fibres, under the gut lining, round ' +
    'every organ, and in bone, cartilage and blood. Muscle: two layers round the gut, one running along and one ' +
    'round, squeezing food forward. Nervous: a net in the gut wall that times the squeezes, and the brain and ' +
    'spinal cord. Layered into a structure with a job they make an organ, the stomach and the small gut; organs ' +
    'chained on one task make a system, the digestive system from mouth to large gut.';

  static CONTROLS = [
    { type: 'button', id: 'squeeze', label: 'Squeeze again' },
    { type: 'button', id: 'chain', label: 'Run the chain' },
  ];

  constructor(container, config) {
    super(container, config);
    // already the beat-0 wall: every tissue named, nothing run
    this._wall = this._fullWall();
    this._log = [];
    this._squeezed = false;
  }

  /** The wall with all four tissues staffed, which is what every beat draws. */
  _fullWall() {
    const w = new GutWall();
    for (const t of TISSUES) w.place(t.key);
    return w;
  }

  enter(stage) {
    this._wall = this._fullWall();
    this._log = [];
    this._squeezed = false;
    if (stage >= S_MUSCLE) this._wall.squeeze(0);
    this.requestUiUpdate?.();
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_FOUR) return true;
    if (id === 'squeeze') return this.stage !== S_MUSCLE && this.stage !== S_NERVE;
    if (id === 'chain') return this.stage !== S_SYSTEM;
    return false;
  }

  isControlDisabled() { return this._wall.head >= 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'squeeze') {
      this._wall.squeeze(0);
      this._squeezed = true;
      this._log = ['a squeeze, end to end'];
    } else if (id === 'chain') {
      this._log = ['a meal through the chain'];
      this._squeezed = true;
    }
    this.requestUiUpdate?.();
  }

  // -- frame --------------------------------------------------------------------

  update(d) { this._wall.step(d); }

  busy() { return this._wall.head >= 0; }

  // -- draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const st = this.stage;
    if (st >= S_ORGAN) { this._drawOrgan(ctx, c, t); return; }
    const lit = LIT[st];
    drawGutWall(ctx, c, this._wall, { t, dim: lit ? lit.key : null, bolus: false });
    this._drawWallNames(ctx, c, t, lit);
    if (lit) this._drawAlso(ctx, c, t, lit.title);
    else this._drawFour(ctx, c, t);
  }

  /** The five band names along the bottom, one per band, chained by width. */
  _drawWallNames(ctx, c, t, lit) {
    pill(ctx, c, 'gut wall, cross-section', 16, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, '100\u00d7', 664, 30, { bg: c.labelMuted, size: 14, align: 'right' });
    const bands = WALL.bands.slice(0, 5);
    // The leaders land inside the wall, spread across the width it really is.
    // A fixed 96 px stride was wider than the wall is divided into, so the fifth
    // leader left the tube's right end and pointed at blank canvas.
    const first = WALL.x0 + 20, last = WALL.x1 - 20;
    let x = WALL.x0;
    bands.forEach((band, i) => {
      const tissue = tissueOf(BAND_TISSUE[band.key]);
      const on = !lit || lit.key === tissue.key;
      const r = pill(ctx, c, BAND_LABEL[band.key] ?? tissue.name, x, 356, {
        bg: on ? tissue.col(c) : c.labelMuted, size: 14, align: 'left',
        alpha: on ? 1 : 0.45,
      });
      x += r.w + 8;
      leader(ctx, x - r.w / 2, 344, first + ((last - first) * i) / (bands.length - 1), band.y + 2,
        tissue.col(c), on ? 0.75 : 0.2);
    });
    // The band-name row already names the tissue, so the muscle and nerve
    // beats say what the wall is doing instead of naming it a second time.
    if (this.stage === S_MUSCLE || this.stage === S_NERVE) {
      const running = this._wall.head >= 0;
      pill(ctx, c, running ? 'the squeeze is running' : 'squeeze again', 248, 400,
        { bg: running ? c.accent : c.warning, size: 15, scale: running ? 1 : 1 + 0.05 * Math.sin(t * 5) });
    } else if (lit) {
      const q = popAt(this.age, 0.25);
      pill(ctx, c, `${lit.title} tissue`, 248, 400, { bg: tissueOf(lit.key).col(c), size: 15, ...(q ?? {}) });
    }
  }

  /**
   * Where else this tissue lives, as a chained row under the wall: the card
   * never covers the wall it is talking about.
   */
  _drawAlso(ctx, c, t, title) {
    const col = tissueOf(LIT[this.stage].key).col(c);
    const q = popAt(this.age, 0.45);
    if (q) pill(ctx, c, `${title} is also in`, ALSO_AT.x, ALSO_AT.y, { bg: c.labelMuted, size: 14, align: 'left', ...q });
    const items = (ALSO[title] ?? []).map((s, i) => ({ text: s, bg: col, pop: popAt(this.age, 0.7 + i * 0.22) }))
      .filter((it) => it.pop);
    chipRow(ctx, c, items, ALSO_AT.x, ALSO_AT.y + 34, { size: 14, gap: 8 });
  }

  /** The opening beat: four names, four drawings, chained under the wall. */
  _drawFour(ctx, c, t) {
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, 'four kinds', ALSO_AT.x, ALSO_AT.y, { bg: c.accent, size: 14, align: 'left', ...q });
    const by = ALSO_AT.y + 20;
    let bx = ALSO_AT.x;
    TISSUES.forEach((tis, i) => {
      // Each card is as wide as the name it has to hold, and the row advances
      // by that width. A fixed 108 px pitch put "connective" wider than its
      // own card and running into the "muscle" chip beside it.
      const nw = textWidth(ctx, c, tis.name, 800, 14) + 24;
      const cw = 62 + nw;
      drawCard(ctx, c, bx, by, cw, 40);
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx + 8, by + 6, 40, 28);
      ctx.clip();
      if (tis.key === 'lining') drawEpithelium(ctx, c, bx + 8, by + 7, 40, 26, { t });
      else if (tis.key === 'connective') drawConnective(ctx, c, bx + 8, by + 6, 40, 28, { t });
      else if (tis.key === 'muscle') drawMuscleOuter(ctx, c, bx + 8, by + 6, 40, 28, { head: -1 });
      else drawNerveNet(ctx, c, bx + 8, by + 6, 40, 28, { head: -1, t });
      ctx.restore();
      const q2 = popAt(this.age, 0.5 + i * 0.2);
      if (q2) pill(ctx, c, tis.name, bx + 54 + nw / 2, by + 20, { bg: tis.col(c), size: 14, ...q2 });
      bx += cw + 8;
    });
  }

  // -- the organ and system beats -----------------------------------------------

  _drawOrgan(ctx, c, t) {
    const organ = this.stage === S_ORGAN;
    pill(ctx, c, organ ? 'an organ: four tissues, one job' : 'a system: organs in a chain', 16, 30,
      { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, organ ? 'one organ' : 'mouth to large gut', 664, 30,
      { bg: c.labelMuted, size: 14, align: 'right' });
    if (organ) {
      this._drawStomach(ctx, c, t);
      this._drawSmallGut(ctx, c, t);
      this._drawTissueStack(ctx, c, t);
    } else {
      drawTorso(ctx, c, t, { mood: 'ok' });
      drawOrganChain(ctx, c, { t, here: null });
      this._drawChainLabels(ctx, c, t);
      if (this._log.length) drawLog(ctx, c, this._log, '');
      else pill(ctx, c, 'run the chain', 566, 376, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The stomach in cross-section: the same four bands, wrapped round a lumen. */
  _drawStomach(ctx, c, t) {
    const cx = 152, cy = 246;
    let rx = 64, ry = 70;
    const wall = this._wall;
    ctx.save();
    // outside in: serosa, muscle, nerve, connective, lining
    const rings = [
      { w: 24, col: colMuscle(c) },
      { w: 18, col: colNerve(c) },
      { w: 22, col: colConn(c) },
      { w: 18, col: colEpi(c) },
    ];
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 6, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = darkenRing(rings[0].col, 0.36);
    ctx.fill();
    for (const r of rings) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = r.col;
      ctx.fill();
      rx -= r.w * 0.5;
      ry -= r.w * 0.5;
    }
    // the lumen, with the food in it
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.bgDeep, colFood(c), 0.22);
    ctx.fill();
    ctx.strokeStyle = alpha(c.label, 0.4);
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = i * 1.4 + t * 0.3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * rx * 0.45, cy + Math.sin(a) * ry * 0.45, 7, 0, Math.PI * 2);
      ctx.fillStyle = colFood(c);
      ctx.fill();
    }
    // one bright ring: the acid-making lining
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 7, ry + 7, 0, 0, Math.PI * 2);
    ctx.strokeStyle = lighten(colEpi(c), 0.3);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'stomach', cx, cy - ry - 22, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, 'acid lining', cx, cy + ry + 24, { bg: colEpi(c), size: 14 });
  }

  /**
   * The small gut beside the stomach: the same four tissues round a tube, with
   * the lining folded into the villi that make its surface area.
   */
  _drawSmallGut(ctx, c, t) {
    const cx = 300, cy = 246, rx = 52, ry = 60;
    const col = colEpi(c);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 5, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = darken(colMuscle(c), 0.34);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = colMuscle(c);
    ctx.fill();
    // outside in, matching the stomach: muscle, nerve, connective, lining. The
    // two organs are the beat's exemplars of four tissues, so both show four.
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 7, ry - 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = colNerve(c);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 12, ry - 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = colConn(c);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 17, ry - 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.1);
    ctx.fill();
    // the villi, drawn inside the lumen
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 19, ry - 19, 0, 0, Math.PI * 2);
    ctx.clip();
    drawVilli(ctx, c, cx - 40, cy + 34, 80, 1);
    drawVilli(ctx, c, cx - 40, cy - 2, 80, 1);
    ctx.restore();
    // the food in it
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + t * 0.3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 16, cy + Math.sin(a) * 14, 6, 0, Math.PI * 2);
      ctx.fillStyle = colFood(c);
      ctx.fill();
    }
    ctx.restore();
    pill(ctx, c, 'small gut', cx, cy + ry + 22, { bg: colEpi(c), size: 15 });
    pill(ctx, c, 'fingers for area', cx, cy + ry + 46, { bg: c.labelMuted, size: 14 });
  }

  /** Four tissues stacked, drawn as the layers of that stomach. */
  _drawTissueStack(ctx, c, t) {
    const x = 430, y0 = 116;
    pill(ctx, c, 'layered', x + 74, y0 - 20, { bg: c.labelMuted, size: 14 });
    const order = [
      { key: 'muscle', note: 'squeezes' },
      { key: 'nerve', note: 'times it' },
      { key: 'connective', note: 'holds, carries' },
      { key: 'lining', note: 'absorbs' },
    ];
    order.forEach((o, i) => {
      const tis = tissueOf(o.key);
      const y = y0 + 20 + i * 62;
      const q = popAt(this.age, 0.6 + i * 0.2);
      if (!q) return;
      drawCard(ctx, c, x, y, 234, 54);
      ctx.fillStyle = tis.col(c);
      ctx.fillRect(x + 8, y + 10, 10, 34);
      ctx.save();
      ctx.font = font(c, 800, 15);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(tis.name, x + 26, y + 19);
      ctx.font = font(c, 700, 14);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(o.note, x + 26, y + 38);
      ctx.restore();
      drawMark(ctx, c, x + 220, y + 27, 6, true, c.good);
    });
    const q2 = popAt(this.age, 1.5);
    if (q2) pill(ctx, c, 'an organ', 236, 400, { bg: c.good, size: 15, ...q2 });
  }

  /** The chain beat's takeaway, under the chain the kit has just labelled. */
  _drawChainLabels(ctx, c, t) {
    const q = popAt(this.age, 1.2);
    if (q) pill(ctx, c, 'one task: digest the meal', 236, 470, { bg: c.good, size: 15, ...q });
  }
}

/** The cushion shade under a ring: the theme colour taken toward black. */
function darkenRing(col, k) {
  return darken(col, k);
}
/** How wide a piece of text will be at the given weight and size. */
function textWidth(ctx, c, text, weight, size) {
  ctx.save();
  ctx.font = font(c, weight, size);
  const w = ctx.measureText(text).width;
  ctx.restore();
  return w;
}
function beadDot(ctx, c, x, y, col) {
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - 1.6, y - 1.8, 1.8, 1.1, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.label, 0.7);
  ctx.fill();
}
