/**
 * NucleusTourScene-labelled - blk-l06-05-01-s03 (explain). The same room as
 * the observe scene, with every part named: the two membranes, the ring of
 * gates in them, the two rooms, and then the two ways the thread can be wound
 * on its spools inside.
 *
 * Beats (the slide's three blocks, splitSteps() counts 3):
 *   0 Door   - the double wall, one pore wheel drawn large, and a live run at
 *              it: a small protein through, a large one stopped, a tagged one
 *              escorted, an mRNA out, DNA never.
 *   1 Inside - the chromatin: the same six spools spread out and packed tight,
 *              with a slider that packs and spreads them under the learner's
 *              hand, and the copyist's reach following the packing.
 *   2 Nails  - the two sentences of the slide as two panels, each naming what
 *              the panel shows, with the wall behind them still running.
 *
 * Canvas: molecules crossing the pore, spools packing and spreading and the
 * copyist landing are motion, so the beats are runs and not stills. Labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, pill, popAt, leader, alpha, mix, ellipse, drawCard, lighten, darken,
} from '../shared/StoryKit.js';
import {
  LAY, PoreBench, Chromatin, drawRoom, drawWall as drawPoreWall, drawRecord,
  drawChromatin, drawPore, drawCopyist, drawNucleoplasm, drawSpool, mark,
} from './NucleusTourKit.js';

const S_DOOR = 0, S_INSIDE = 1, S_NAILS = 2;
/** All seven, in tray order, so every pip on the record card can light and the
 *  sentence the slide makes on this beat is the one the card shows. */
const DOOR_RUN = ['water', 'ion', 'small', 'large', 'tagged', 'mrna', 'dna'];
const BEAT_STEP_MAP = [
  [{ idx: S_DOOR, dwellMs: null }],
  [{ idx: S_INSIDE, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/**
 * The three names of the wall, one row each, in a column on the right with a
 * short leader to the thing each names. They land at 0.4 s, 0.8 s and 1.2 s.
 */
function wallLabels(ctx, c, age) {
  const rows = [
    { text: 'inner membrane', x: 40, y: 352, lx: 176, ly: LAY.memI + 14, at: 0.4 },
    { text: 'outer membrane', x: 40, y: 398, lx: 176, ly: LAY.memO + 14, at: 0.8 },
    { text: 'a pore', x: 40, y: 444, lx: 272, ly: LAY.midY + 34, at: 1.2 },
  ];
  for (const r of rows) {
    const p = popAt(age, r.at);
    if (!p) continue;
    pill(ctx, c, r.text, r.x, r.y, { bg: c.s7, size: 14, align: 'left', ...p });
    leader(ctx, r.x + 70, r.y, r.lx, r.ly, alpha(c.s7, 0.85 * p.alpha), p.alpha);
  }
}

export class NucleusTourSceneLabelled extends StoryScene {
  static CONTINUOUS = false;         // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;
  static ARIA_LABEL =
    'The nucleus named part by part. Its wall is two bilayers, and set in both of them at thousands of points are ' +
    'ring-shaped gates of protein, the nuclear pores. Water, ions and small proteins pass through freely; a large ' +
    'protein is stopped unless it carries a short tag that a carrier grips and escorts through; a finished mRNA is ' +
    'escorted out; DNA is never let out at all. Inside, the DNA is wound on protein spools and is called chromatin. ' +
    'Where the spools are loose a copyist can land on a promoter and write; where they are packed tight, spool on ' +
    'spool, no copyist can reach them.';

  static CONTROLS = [
    { type: 'button', id: 'play', label: 'Run the doors again' },
    { type: 'slider', id: 'spread', label: 'The spools:', min: 0, max: 100, step: 5, value: 100 },
    { type: 'button', id: 'again', label: 'Show the two panels again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bench = new PoreBench();
    this._chrom = new Chromatin();
    this._spread = 100;
    this._nailedAt = -1;
  }

  enter(stage) {
    this._nailedAt = -1;
    this._bench.reset(stage === S_DOOR ? DOOR_RUN : []);
    this._chrom.reset();
    this._spread = 100;
    // The slider's declared value is 100, and the bar is built from that
    // declared value, so the bundle has to be spread to match it on arrival
    // or the knob and the drawing disagree until the learner drags.
    if (stage === S_INSIDE) this._chrom.slide(this._spread / 100);
  }

  isControlHidden(id) {
    if (id === 'play') return this.stage !== S_DOOR;
    if (id === 'spread') return this.stage !== S_INSIDE;
    return this.stage !== S_NAILS;
  }

  isControlDisabled() { return this._bench.moving || this._chrom.busy; }

  getControlValue(id) { return id === 'spread' ? this._spread : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'play') this._bench.reset(DOOR_RUN);
    else if (id === 'spread') { this._spread = value; this._chrom.slide(value / 100); }
    // On the nails beat only the two panels are drawn, so this replays them.
    // It used to be called "Tour it again", which promised a tour it never gave.
    else if (id === 'again') { this._nailedAt = 0; this._bench.reset([]); }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._bench.step(d);
    this._chrom.step(d);
    if (this._nailedAt >= 0 && this._nailedAt < 4.4) this._nailedAt += d;
  }

  busy() {
    return this._bench.moving || this._bench.markVisible || this._chrom.busy
      || (this._nailedAt >= 0 && this._nailedAt < 4.4);
  }

  draw(ctx, c, t) {
    if (this.stage === S_INSIDE) { this._drawInside(ctx, c, t); return; }
    drawWall(ctx, c);
    pill(ctx, c, this.stage === S_DOOR ? 'a room with choosy doors' : 'the wall, and what is inside', 22, 26, { bg: c.s5, size: 15, align: 'left' });
    drawRoom(ctx, c, { t, alpha: 0.9 });
    this._drawCyto(ctx, c, t);
    drawPoreWall(ctx, c, { t, open: this._bench.dilate });
    this._bench.draw(ctx, c, t);
    if (this._bench.markVisible) {
      const b = this._bench;
      mark(ctx, c, b.markX, b.markY, false, 14);
      const q = popAt(b.markAt, 0.1);
      if (q) pill(ctx, c, b.markKind === 'never' ? 'never' : 'blocked', b.markX, b.markY - 26, { bg: c.bad, size: 14, ...q });
    }
    if (this.stage === S_NAILS) {
      this._drawNails(ctx, c, t);
      return;
    }
    wallLabels(ctx, c, this.age);
    drawRecord(ctx, c, this._bench.rows, { title: 'through the door' });
    if (!this._bench.rows.length) {
      pill(ctx, c, 'run the doors', 236, 486, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _drawCyto(ctx, c, t) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(16, LAY.memO + 12);
    ctx.lineTo(460, LAY.memO + 12);
    ctx.lineTo(460, 476);
    ctx.quadraticCurveTo(460, 490, 446, 490);
    ctx.lineTo(30, 490);
    ctx.quadraticCurveTo(16, 490, 16, 476);
    ctx.closePath();
    ctx.fillStyle = mix(c.bgSurface, c.s6, 0.1);
    ctx.fill();
    ctx.clip();
    for (const [gx, gy, gr] of [[80, 350, 5], [150, 420, 3.4], [400, 366, 3.6], [410, 440, 4.4]]) {
      ellipse(ctx, gx, gy, gr, gr * 0.86);
      ctx.fillStyle = alpha(c.s6, 0.5);
      ctx.fill();
    }
    ctx.restore();
  }

  /** The second beat: the same two stretches, and a slider that spreads the
   *  bundle so the learner can watch the copyist's reach follow the packing. */
  _drawInside(ctx, c, t) {
    drawNucleoplasm(ctx, c, t, {
      x: 0, y: 0, w: W, h: 500, r: 12, nx: 606, ny: 452, nr: 44,
      hints: [[56, 440, 200], [420, 462, 150]], granules: [[40, 300, 5], [640, 130, 3.6], [30, 200, 3.2]],
    });
    const head = pill(ctx, c, 'chromatin', 22, 26, { bg: c.s3, size: 15, align: 'left' });
    pill(ctx, c, 'the thread on spools', 22 + head.w + 10, 26, { bg: c.s5, size: 14, align: 'left' });
    const spread = this._chrom.u;
    drawChromatin(ctx, c, t, spread, { promoter: spread > 0.55 ? 'tight' : 'loose' });
    const at = this._chrom.copyistAt();
    drawCopyist(ctx, c, at.x, at.y, 18, t, {
      spin: at.working ? t * 3.2 : t * 0.4,
      working: at.working ? 1 : 0,
      mood: at.mood ?? 'happy',
    });
    // what the packing lets the copyist do, named under each stretch
    const loose = pill(ctx, c, 'loose', 24, 92, { bg: c.good, size: 15, align: 'left' });
    const p1 = popAt(this.age, 0.3);
    if (p1) pill(ctx, c, 'a copyist can land', 24 + loose.w + 10, 92, { bg: c.good, size: 14, align: 'left', ...p1 });
    leader(ctx, 40, 106, 120, 146, alpha(c.good, 0.75), 0.75);
    const tight = pill(ctx, c, 'the bundle', 416, 218, { bg: c.labelMuted, size: 15, align: 'left' });
    const open = spread > 0.55;
    const p2 = popAt(this.age, 0.6);
    if (p2) {
      pill(ctx, c, open ? 'spread: a copyist reaches' : 'packed: none can reach', 416, 250, {
        bg: open ? c.good : c.warning, size: 14, align: 'left', ...p2,
      });
    }
    leader(ctx, 446, 232, 470, 276, alpha(c.labelMuted, 0.75), 0.75);
    pill(ctx, c, 'turn the packing', W / 2, 500, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
    void tight;
  }

  /** The last beat: the slide's own two sentences, as two named panels under
   *  the wall, each with a drawing of the thing it names. */
  _drawNails(ctx, c, t) {
    const cards = [
      { head: 'the wall', tag: 'small through, tagged escorted', col: c.s7, at: 0.3, art: 'wall' },
      { head: 'inside', tag: 'loose: read   tight: sealed', col: c.s5, at: 0.9, art: 'spools' },
    ];
    cards.forEach((k, i) => {
      const p = popAt(this._nailedAt, k.at);
      if (!p) return;
      const x = 24 + i * 324, y = 310, w = 300, h = 174;
      ctx.save();
      ctx.globalAlpha *= p.alpha;
      drawCard(ctx, c, x, y, w, h);
      pill(ctx, c, k.head, x + 14, y + 22, { bg: k.col, size: 15, align: 'left' });
      if (k.art === 'wall') {
        drawBilayerStub(ctx, c, x + w / 2, y + 80, k.col);
        drawPore(ctx, c, x + w / 2, y + 80, { t, open: 0.35, alpha: 0.95 });
      } else {
        drawSpool(ctx, c, x + w / 2 - 48, y + 78, 19, t, { col: c.s3, face: true });
        drawSpool(ctx, c, x + w / 2 + 30, y + 70, 19, t, { col: c.warning });
        drawSpool(ctx, c, x + w / 2 + 66, y + 86, 19, t, { col: c.warning });
        pill(ctx, c, 'loose', x + w / 2 - 48, y + 116, { bg: c.good, size: 14 });
        pill(ctx, c, 'spool on spool', x + w / 2 + 48, y + 116, { bg: c.warning, size: 14 });
      }
      pill(ctx, c, k.tag, x + w / 2, y + 150, { bg: k.col, size: 14 });
      ctx.restore();
    });
  }
}

/** A short piece of bilayer, for the nail panel. */
function drawBilayerStub(ctx, c, cx, cy, col) {
  ctx.save();
  for (const side of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const hx = cx + i * 15;
      if (Math.abs(hx - cx) < 26) continue;
      ctx.beginPath();
      ctx.arc(hx, cy + side * 10, 5.4, 0, Math.PI * 2);
      ctx.fillStyle = side < 0 ? mix(col, c.label, 0.15) : col;
      ctx.fill();
    }
  }
  ctx.restore();
}

