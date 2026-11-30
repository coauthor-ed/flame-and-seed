/**
 * BuildTheTreeScene-dna-labelled - blk-l08-06-03-s03 (explain). The two trees
 * side by side, with the branches they agree on lit and the two they disagree
 * about lit the other way. Beat by beat: what agrees, what moves, the plants,
 * and the two sentences that hold it together.
 *
 * Beats (splitSteps() counts 4):
 *   0 Agree  - chordates, mammals and flowering plants sit on the same branch
 *              in both trees; the ferns and the mosses are earlier in both.
 *   1 Move   - the whale and the birds are the two that move. Point at any
 *              animal and see where each tree puts it. Replay the move.
 *   2 Plants - flowering plants, then conifers, then ferns, then mosses.
 *   3 Both   - the two takeaway chips, and the confetti.
 *
 * Canvas: both trees have to be on one board, so a branch can light in one and
 * not the other and a link can be drawn from where a branch was to where the
 * tape puts it. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, pill, popAt, mix } from '../shared/StoryKit.js';
import {
  ANIMAL_ORDER, ANIMALS, LOOKS_TREE, DNA_TREE, ANIMAL_MOVED, ANIMAL_FIND,
  PLANT_ORDER, PLANTS, PLANT_TREE,
  layoutTree, drawTree, drawLeafLabel, treePanel, tick, cross, drawToken,
} from './BuildTreeKit.js';

const S_AGREE = 0, S_MOVE = 1, S_PLANTS = 2, S_BOTH = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_AGREE, dwellMs: null }],
  [{ idx: S_MOVE, dwellMs: null }],
  [{ idx: S_PLANTS, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
];

const L = { x: 14, y: 54, w: 322, h: 302 };        // the looks-tree board
const R = { x: 344, y: 54, w: 322, h: 302 };       // the tape's board
const NOTE = { x: 14, y: 358, w: 652, h: 156 };
const AB = { x0: 34, step: 28, tipX: 196, labelX: 206, trunk: 18, y0: 90, pitch: 27, leaf: 12 };
const PB = { x0: 34, step: 32, tipX: 200, labelX: 210, trunk: 18, y0: 92, pitch: 45, leaf: 18 };

const AGREE = ['chordates', 'mammals', 'flowering plants'];
const PLANT_ROWS = [
  { key: 'moong', name: 'moong', tag: 'flowering, with the mango' },
  { key: 'pine', name: 'conifers', tag: 'seeds, no flowers' },
  { key: 'fern', name: 'ferns', tag: 'no seeds' },
  { key: 'moss', name: 'mosses', tag: 'no pipes, from VII.5' },
];
const OFF = (c) => mix(c.bgSurface, c.labelMuted, 0.78);

export class BuildTheTreeSceneDnaLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two trees of the same animals, one sorted by looks and one by DNA, side by side. They agree that every ' +
    'animal with a backbone is a chordate and that the fur-and-milk ones are mammals, and they agree on the ' +
    'plants. They part in two places: the looks-tree puts the whale alone and the bird beside the mammals, ' +
    'while the DNA tree puts the whale beside the hippo among the even-toed hoofed animals and the bird inside ' +
    'the reptiles beside the crocodile. Where looks follow inheritance the two trees agree; where a way of life ' +
    'reshaped a body, they do not.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Replay the move' },
    { type: 'select', id: 'pick', label: 'Point at:', options: [
      { value: 'whale', label: 'the whale' }, { value: 'bird', label: 'the birds' },
      { value: 'hippo', label: 'the hippo' }, { value: 'bat', label: 'the bat' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._sel = 'whale';
    this._moveT = 1;
    this._plantT = 0;
    this._lift = 0;
    this._won = false;
    this._hit = [];
    this._lays = {
      looks: layoutTree(LOOKS_TREE, ANIMAL_ORDER, AB),
      dna: layoutTree(DNA_TREE, ANIMAL_ORDER, AB),
      plant: layoutTree(PLANT_TREE, PLANT_ORDER, PB),
    };
  }

  enter(stage) {
    this._hit = [];
    if (stage === S_MOVE || stage === S_BOTH) this._moveT = 0;
    if (stage === S_AGREE) { this._sel = 'whale'; this._lift = 0; }
    if (stage === S_PLANTS) this._plantT = 0;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (id === 'again') return this.stage < S_MOVE;
    if (id === 'pick') return this.stage === S_PLANTS;
    return true;
  }
  isControlDisabled(id) { return id === 'again' && this._settling(); }
  getControlValue(id) { return id === 'pick' ? this._sel : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'again') this._moveT = 0;
    else if (id === 'pick' && ANIMALS[value]) { this._sel = value; this._lift = 0; }
    this.requestUiUpdate?.();
  }

  _settling() {
    return this._moveT < 0.995 || (this.stage === S_PLANTS && this._plantT < 0.995) || this._lift > 0;
  }

  update(d) {
    this._moveT = Math.min(1, this._moveT + d * 0.55);
    if (this.stage === S_PLANTS) this._plantT = Math.min(1, this._plantT + d * 1.7);
    if (this._lift > 0) this._lift = Math.max(0, this._lift - d * 1.6);
    if (this.stage === S_BOTH && this._moveT > 0.995 && !this._won) {
      this._won = true;
      this.celebrate(W / 2, 470, 30);
    }
  }

  busy() { return this._settling(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, this._title(), W / 2, 26, { bg: c.s5, size: 16 });
    if (this.stage === S_PLANTS) this._drawPlants(ctx, c, t);
    else {
      this._board(ctx, c, t, L, 'from looks', c.s1, this._lays.looks, 0);
      this._board(ctx, c, t, R, 'from the tape', c.s5, this._lays.dna, R.x - L.x);
      this._link(ctx, c);
    }
    this._note(ctx, c, t);
  }

  _title() {
    if (this.stage === S_PLANTS) return 'the plants agree';
    if (this.stage === S_MOVE) return 'where the two trees part';
    if (this.stage === S_BOTH) return 'where looks follow inheritance';
    return 'the two trees, side by side';
  }

  // -- The two boards -----------------------------------------------------------------------

  _board(ctx, c, t, box, title, col, lay, dx) {
    const isTape = dx > 0;
    treePanel(ctx, c, box, { title, col });
    drawTree(ctx, c, lay, { col, a: 1, lw: 3, dx });
    const lit = this._lit(isTape);
    for (const id of lit.ids) {
      const nd = lay.byId.get(id);
      if (!nd) continue;
      ctx.beginPath();
      ctx.arc(dx + nd.x, (nd.y0 + nd.y1) / 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = c[lit.col];
      ctx.fill();
    }
    for (const key of ANIMAL_ORDER) {
      const yy = lay.y.get(key);
      const sel = this._sel === key;
      const pop = sel ? Math.sin(Math.min(1, this._lift) * Math.PI) * 3 : 0;
      if (sel) {
        ctx.beginPath();
        ctx.arc(dx + AB.tipX, yy, AB.leaf + 5 + pop, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = col;
        ctx.stroke();
      }
      drawToken(ctx, c, key, dx + AB.tipX, yy, AB.leaf + pop, { t, col: c[ANIMALS[key].col] });
      drawLeafLabel(ctx, c, key, lay, { col: sel ? col : c.labelMuted, size: 13, dx });
      this._hit.push({ x0: box.x + 4, x1: box.x + box.w - 4, y0: yy - 15, y1: yy + 15, key });
    }
  }

  /**
   * The branches this beat is about, as a dot in the beat's own colour. Amber
   * is this scene's "the two trees part" colour, so the Agree beat gets green
   * and only the branches that move are ever dotted amber.
   */
  _lit(isTape) {
    if (this.stage === S_MOVE || this.stage === S_BOTH) {
      return { ids: isTape ? ['hooves', 'croc', 'mammal'] : ['flippers', 'mammal'], col: 'warning' };
    }
    return { ids: ['backbone', 'mammal'], col: 'good' };
  }

  /** The dashed link from where a branch was to where the tape puts it. */
  _link(ctx, c) {
    if (this.stage !== S_MOVE && this.stage !== S_BOTH) return;
    const k = Math.min(1, this._moveT * 1.2);
    for (const [a, b] of [['flippers', 'hooves'], ['bird', 'croc']]) {
      const from = this._lays.looks.byId.get(a);
      const to = this._lays.dna.byId.get(b);
      if (!from || !to) continue;
      const y0 = (from.y0 + from.y1) / 2;
      const y1 = (to.y0 + to.y1) / 2;
      const dx = R.x - L.x;
      ctx.save();
      ctx.globalAlpha *= k;
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = c.warning;
      ctx.beginPath();
      ctx.moveTo(dx + from.x + 5, y0);
      ctx.lineTo(dx + to.x - 5, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const [px, yy] of [[dx + from.x + 5, y0], [dx + to.x - 5, y1]]) {
        ctx.beginPath();
        ctx.arc(px, yy, 5, 0, Math.PI * 2);
        ctx.fillStyle = c.warning;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // -- The plants ---------------------------------------------------------------------------

  _drawPlants(ctx, c, t) {
    const lay = this._lays.plant;
    const box = { ...L, w: 652 };
    treePanel(ctx, c, box, { title: 'the plants', col: c.s3 });
    drawTree(ctx, c, lay, { col: c.s3, a: this._plantT, lw: 3.5 });
    for (const key of PLANT_ORDER) {
      const yy = lay.y.get(key);
      drawToken(ctx, c, key, PB.tipX, yy, PB.leaf, { t, col: c[PLANTS[key].col] });
      drawLeafLabel(ctx, c, key, lay, { col: c.labelMuted, size: 13 });
    }
    pill(ctx, c, 'both trees agree', W / 2, 330, { bg: c.good, size: 15 });
    const keys = ['no pipes', 'pipes', 'no seeds', 'seeds', 'cones', 'flowers'];
    for (let i = 0; i < keys.length; i++) {
      const p = pill(ctx, c, keys[i], 520, 106 + i * 30, { bg: c.s3, size: 14, align: 'left' });
      tick(ctx, c, p.x0 + p.w + 12, 106 + i * 30, c.good, 7);
    }
  }

  // -- The note card ------------------------------------------------------------------------

  _note(ctx, c, t) {
    treePanel(ctx, c, NOTE, { title: this._noteTitle(), col: this._noteCol(c) });
    const y = NOTE.y + 64;
    if (this.stage === S_AGREE) {
      let x = NOTE.x + 18;
      for (const name of AGREE) {
        const p = pill(ctx, c, name, x, y, { bg: c.s3, size: 15, align: 'left' });
        tick(ctx, c, p.x0 + p.w + 13, y, c.good, 7);
        x += p.w + 30;
      }
      pill(ctx, c, 'ferns and mosses: earlier in both', W / 2, y + 34, { bg: c.s5, size: 15 });
      pill(ctx, c, 'where a feature is inherited, looks and tape agree', W / 2, y + 72, { bg: c.accent, size: 15 });
      return;
    }
    if (this.stage === S_MOVE || this.stage === S_BOTH) {
      const f = ANIMAL_FIND[this._sel];
      const q = popAt(this.age, 0.2);
      const rows = [
        { text: `${f.tag}: was`, bg: c.s1 },
        { text: f.looks, bg: OFF(c) },
        { text: 'tape says', bg: c.s2 },
        { text: f.dna, bg: c.s5 },
      ];
      let x = NOTE.x + 18;
      for (const r of rows) {
        x += pill(ctx, c, r.text, x, y, { bg: r.bg, size: 15, align: 'left', alpha: (q || {}).alpha ?? 1 }).w + 10;
      }
      const moved = ANIMAL_MOVED.includes(this._sel);
      if (moved) cross(ctx, c, x + 12, y, c.warning, 9);
      else tick(ctx, c, x + 12, y, c.good, 9);
      if (this.stage === S_BOTH) {
        const a2 = popAt(this.age, 0.8)?.alpha ?? 1;
        if (a2 > 0) {
          pill(ctx, c, 'same: looks inherited', 210, y + 34, { bg: c.good, size: 16, alpha: a2 });
          pill(ctx, c, 'different: a way of life', 500, y + 34, { bg: c.warning, size: 16, alpha: a2 });
          pill(ctx, c, 'whales: hoofed mammals gone to sea', 210, y + 72, { bg: c.s5, size: 15, alpha: a2 });
          pill(ctx, c, 'birds: living dinosaurs', 500, y + 72, { bg: c.s2, size: 15, alpha: a2 });
        }
      } else {
        pill(ctx, c, moved ? 'a way of life, not a branch' : 'inherited: both trees agree', NOTE.x + 18, y + 34, {
          bg: moved ? c.warning : c.good, size: 15, align: 'left', alpha: (q || {}).alpha ?? 1,
        });
        pill(ctx, c, 'tap a name to see where it sits', NOTE.x + NOTE.w - 18, y + 34, {
          bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
        });
      }
      return;
    }
    let yy = y - 14;
    for (let i = 0; i < PLANT_ROWS.length; i++) {
      const row = PLANT_ROWS[i];
      const q = popAt(this._plantT * 1.5, 0.1 + i * 0.14);
      if (q) drawToken(ctx, c, row.key, NOTE.x + 40, yy, 13, { t, col: c[PLANTS[row.key].col], alpha: q.alpha });
      const p = pill(ctx, c, row.name, NOTE.x + 76, yy, { bg: c.s3, size: 15, align: 'left', alpha: (q || {}).alpha ?? 1 });
      pill(ctx, c, row.tag, p.x0 + p.w + 14, yy, { bg: OFF(c), size: 14, align: 'left', alpha: (q || {}).alpha ?? 1 });
      if (i < PLANT_ROWS.length - 1) {
        pill(ctx, c, 'earlier', NOTE.x + NOTE.w - 20, yy + 15, { bg: OFF(c), size: 13, align: 'right' });
      }
      yy += 28;
    }
  }

  _noteTitle() {
    if (this.stage === S_PLANTS) return 'the plants, in order';
    if (this.stage === S_MOVE) return 'where the two trees part';
    if (this.stage === S_BOTH) return 'the two sentences';
    return 'where the two trees agree';
  }
  _noteCol(c) {
    if (this.stage === S_PLANTS) return c.s3;
    if (this.stage === S_AGREE) return c.s3;
    return c.warning;
  }

  pointerUp(p) {
    if (this.stage === S_PLANTS) return;
    for (const h of this._hit) {
      if (p.x < h.x0 || p.x > h.x1 || p.y < h.y0 || p.y > h.y1) continue;
      this._sel = h.key;
      this._lift = 0;
      this.requestUiUpdate?.();
      return;
    }
  }
}
