/**
 * BuildTheTreeScene-dna - blk-l08-06-03-s02 (observe). Build the animal tree
 * twice, once from the features you can see and once from the tape, lay one
 * over the other, then go and find the four animals the two trees disagree
 * about. Finish on the plants, which the two trees agree about.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens   - the Lens card: looks-tree, tape, overlay. The board is still empty.
 *   1 Looks  - press the key three times; the ladder grows one level each press.
 *   2 Tape   - read the tape; its bars draw over the looks-bars and the two
 *              branches that move flash.
 *   3 Find   - tap the whale, the birds, the hippo or the bat and see where
 *              each one lands in each tree.
 *   4 Plants - file the plants by inheritance or by broad leaves and read the
 *              score: 5 of 5 the same, or 5 that moved into two false groups.
 *
 * Canvas: the ladder growing level by level, the tape's bars sweeping over the
 * looks-bars, and a token lifting to be looked at are all motion, so this is a
 * canvas scene. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, pill, popAt, mix, rr } from '../shared/StoryKit.js';
import {
  ANIMAL_ORDER, ANIMALS, LOOKS_TREE, DNA_TREE, ANIMAL_MOVED, ANIMAL_FIND,
  PLANT_ORDER, PLANTS, PLANT_TREE, PLANT_KEYS, PLANT_GROUPS,
  layoutTree, drawTree, drawLeafLabel, treePanel, tick, cross,
  drawToken, drawTapeStrand, pathOf,
} from './BuildTreeKit.js';

const S_LENS = 0, S_LOOKS = 1, S_TAPE = 2, S_FIND = 3, S_PLANTS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_LOOKS, dwellMs: null }],
  [{ idx: S_TAPE, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
  [{ idx: S_PLANTS, dwellMs: null }],
];

const CARD = { x: 14, y: 56, w: 440, h: 366 };
const KEY = { x: 466, y: 56, w: 200, h: 176 };
const OUT = { x: 466, y: 242, w: 200, h: 180 };
const STRIP = { x: 14, y: 430, w: 652, h: 80 };
const AB = { x0: 52, step: 34, tipX: 268, labelX: 292, trunk: 22, y0: 96, pitch: 34, leaf: 15 };
const PB = { x0: 52, step: 44, tipX: 268, labelX: 292, trunk: 22, y0: 116, pitch: 46, leaf: 21 };
const LOOKS_DEEP = 3;
const KEY_STEPS = ['backbone?', 'gills and legs', 'then teeth and limbs'];
const TAPE_KEYS = ['chordate', 'four limbs', 'land vertebrate'];
const PLANT_CHAIN = ['pipes', 'seeds', 'flowers'];
const FIND_KEYS = ['whale', 'bird', 'hippo', 'bat'];

const OFF = (c) => mix(c.bgSurface, c.labelMuted, 0.78);

export class BuildTheTreeSceneDna extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A ladder tree of ten animals, built twice. Sorted by what you can see it puts the bird beside the mammals ' +
    'and the whale in a corner of its own. Sorted by DNA the bird sits inside the reptiles beside the crocodile, ' +
    `and the whale sits beside the hippo in the even-toed hoofed group. Two branches move, ` +
    `${ANIMAL_ORDER.length - ANIMAL_MOVED.length} do not. The plants, filed by inheritance, agree on all five: ` +
    'mosses, ferns, conifers and flowering plants.';

  static CONTROLS = [
    { type: 'button', id: 'key', label: 'Use the next key' },
    { type: 'button', id: 'tape', label: 'Read the tape' },
    { type: 'select', id: 'find', label: 'Find:', options: [
      { value: 'whale', label: 'the whale' }, { value: 'bird', label: 'the birds' },
      { value: 'hippo', label: 'the hippo' }, { value: 'bat', label: 'the bat' },
    ] },
    { type: 'select', id: 'pkey', label: 'File the plants by:', options: [
      { value: 'inherit', label: 'inheritance' }, { value: 'leaves', label: 'broad leaves' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._keys = 0;
    this._growT = 0;
    this._tape = 0;
    this._tapeT = 0;
    this._plantT = 0;
    this._pkey = 'inherit';
    this._sel = '';
    this._found = {};
    this._lift = 0;
    this._won = false;
    this._bothKeys = false;
    this._seen = { inherit: true };
    this._hit = [];
    this._lays = {
      looks: layoutTree(LOOKS_TREE, ANIMAL_ORDER, AB),
      dna: layoutTree(DNA_TREE, ANIMAL_ORDER, AB),
      plant: layoutTree(PLANT_TREE, PLANT_ORDER, PB),
    };
  }

  // -- Beats ---------------------------------------------------------------------------------

  enter(stage) {
    this._hit = [];
    if (stage === S_LENS || stage === S_LOOKS) { this._keys = 0; this._growT = 0; this._tape = 0; this._tapeT = 0; }
    if (stage === S_TAPE) this._tape = 1;
    if (stage === S_FIND) { this._tape = 1; this._tapeT = 1; this._sel = ''; }
    if (stage === S_PLANTS) {
      this._tape = 0; this._tapeT = 0; this._sel = ''; this._plantT = 0;
      this._seen = { inherit: true };
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ------------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'key') return this.stage !== S_LOOKS;
    if (id === 'tape') return this.stage !== S_TAPE;
    if (id === 'find') return this.stage !== S_FIND;
    if (id === 'pkey') return this.stage !== S_PLANTS;
    return true;
  }

  isControlDisabled(id) {
    if (id === 'key') return this._keys >= KEY_STEPS.length || this._settling();
    if (id === 'tape') return this._settling();
    return false;
  }

  getControlValue(id) {
    if (id === 'find') return this._sel || 'whale';
    if (id === 'pkey') return this._pkey;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'key' && this._keys < KEY_STEPS.length) this._keys++;
    else if (id === 'tape') this._tape = 1;
    else if (id === 'find') this._select(FIND_KEYS.includes(value) ? value : 'whale');
    else if (id === 'pkey') {
      this._pkey = value === 'leaves' ? 'leaves' : 'inherit';
      this._seen[this._pkey] = true;
      this._plantT = 0;
      if (this._seen.inherit && this._seen.leaves && !this._bothKeys) {
        this._bothKeys = true;
        this.celebrate(W / 2, 214, 32);
      }
    }
    this.requestUiUpdate?.();
  }

  _select(key) {
    this._sel = key;
    this._found[key] = true;
    this._lift = 0;
    if (Object.keys(this._found).length === FIND_KEYS.length && !this._won) {
      this._won = true;
      this.celebrate(W / 2, 236, 34);
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------------------

  _settling() {
    return Math.abs(this._keys - this._growT) > 0.01
      || Math.abs(this._tape - this._tapeT) > 0.01
      || (this.stage === S_PLANTS && this._plantT < 0.995)
      || this._lift > 0;
  }

  update(d) {
    const k = Math.min(1, d * 3.4);
    this._growT += (this._keys - this._growT) * k;
    this._tapeT += (this._tape - this._tapeT) * k;
    if (this.stage === S_PLANTS) this._plantT = Math.min(1, this._plantT + d * 1.7);
    if (this._lift > 0) this._lift = Math.max(0, this._lift - d * 1.6);
  }

  busy() { return this._settling(); }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, this._title(), W / 2, 26, { bg: c.s1, size: 16 });
    this._hit = [];
    if (this.stage === S_PLANTS) this._drawPlants(ctx, c, t);
    else this._drawBoard(ctx, c, t);
    this._drawKey(ctx, c, t);
    if (this.stage === S_PLANTS) this._drawPlantOut(ctx, c);
    else this._drawOut(ctx, c);
    this._drawStrip(ctx, c, t);
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => drawEye(g, c, x, y),
        text: 'looks-tree: what you can see', sub: 'one feature can be copied sideways' },
      { icon: (g, x, y) => drawTapeStrand(g, c, x - 17, y, 34, { t: 0, amp: 6, col: c.s5 }),
        text: 'tape: real gene distances', sub: 'between the species shown' },
      { icon: (g, x, y) => {
        g.lineWidth = 3; g.lineCap = 'round'; g.strokeStyle = c.warning;
        g.beginPath(); g.moveTo(x - 18, y + 8); g.lineTo(x + 12, y - 8); g.stroke();
        g.beginPath(); g.moveTo(x - 18, y - 8); g.lineTo(x - 6, y - 8); g.stroke();
        g.beginPath(); g.arc(x + 12, y - 8, 8, 0, Math.PI * 2);
        g.fillStyle = c.s1; g.fill();
      }, text: 'moved branches are highlighted' },
    ];
  }

  // -- The board -----------------------------------------------------------------------------

  _drawBoard(ctx, c, t) {
    if (this.stage === S_LENS) { this._drawEmpty(ctx, c, t); return; }
    const onTape = this.stage === S_TAPE || this.stage === S_FIND;
    const a = this._growT / LOOKS_DEEP;
    const aT = this._tapeT;
    const lay = this._lays.looks;
    treePanel(ctx, c, CARD, { title: onTape ? 'overlay' : 'from looks', col: onTape ? c.s5 : c.s1 });
    drawTree(ctx, c, lay, { col: onTape ? mix(c.bgDeep, c.s1, 0.55) : c.s1, a, lw: onTape ? 2.5 : 3 });
    if (aT > 0.02) drawTree(ctx, c, this._lays.dna, { col: c.s5, a: aT, lw: 3.5 });
    if (aT > 0.5) this._drawMoved(ctx, c, aT);
    this._drawLeaves(ctx, c, t, lay, a, aT, onTape);
  }

  _drawEmpty(ctx, c, t) {
    treePanel(ctx, c, CARD, { title: 'the animal board', col: c.s1 });
    for (const key of ANIMAL_ORDER) {
      const yy = this._lays.looks.y.get(key);
      rr(ctx, AB.tipX - AB.leaf - 2, yy - 17, AB.leaf * 2 + 4, 34, 10);
      ctx.fillStyle = c.raised;
      ctx.fill();
    }
    pill(ctx, c, 'ten animals, waiting', CARD.x + CARD.w / 2, 210, { bg: c.s1, size: 16 });
    drawTapeStrand(ctx, c, CARD.x + 130, 262, 180, { t, amp: 9, col: c.s5 });
    pill(ctx, c, 'one order, two filings', CARD.x + CARD.w / 2, 320, { bg: c.s5, size: 15 });
    pill(ctx, c, 'nothing filed yet', CARD.x + CARD.w / 2, 400, { bg: OFF(c), size: 14 });
  }

  _drawLeaves(ctx, c, t, lay, a, aT, onTape) {
    for (const key of ANIMAL_ORDER) {
      const yy = lay.y.get(key);
      const moved = ANIMAL_MOVED.includes(key);
      const pop = this._sel === key ? Math.sin(Math.min(1, this._lift) * Math.PI) * 4 : 0;
      if (moved && aT > 0.62) {
        ctx.beginPath();
        ctx.arc(AB.tipX, yy, AB.leaf + 5 + pop, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = c.warning;
        ctx.stroke();
      }
      drawToken(ctx, c, key, AB.tipX, yy, AB.leaf + pop, { t, col: c[ANIMALS[key].col] });
      drawLeafLabel(ctx, c, key, lay, {
        col: this._sel === key ? c.accent : moved && aT > 0.62 ? c.warning : c.labelMuted,
      });
      if (this.stage === S_FIND) {
        this._hit.push({ x0: AB.tipX - 22, x1: AB.tipX + 22, y0: yy - 20, y1: yy + 20, key });
      }
    }
    void a; void onTape;
  }

  /** The two branches the tape moves, each with a dashed link from where it was. */
  _drawMoved(ctx, c, aT) {
    const k = Math.min(1, (aT - 0.5) * 2);
    for (const [fromId, toId] of [['flippers', 'hooves'], ['bird', 'croc']]) {
      const from = this._lays.looks.byId.get(fromId);
      const to = this._lays.dna.byId.get(toId);
      if (!from || !to) continue;
      const y0 = (from.y0 + from.y1) / 2;
      const y1 = (to.y0 + to.y1) / 2;
      ctx.save();
      ctx.globalAlpha *= k;
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = c.warning;
      ctx.beginPath();
      ctx.moveTo(from.x, y0);
      ctx.lineTo(to.x - 5, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(to.x, y1, 6, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
      ctx.restore();
    }
  }

  // -- The key panel -------------------------------------------------------------------------

  _drawKey(ctx, c, t) {
    const plants = this.stage === S_PLANTS;
    const sel = this._sel;
    treePanel(ctx, c, KEY, {
      title: sel ? 'where it sits' : 'the key',
      col: sel ? c.accent : plants ? c.s3 : c.s2,
    });
    let yy = KEY.y + 54;
    if (sel) {
      const tree = this.stage === S_TAPE ? LOOKS_TREE : DNA_TREE;
      const path = pathOf(tree, sel).slice(1, 5);
      for (let i = 0; i < path.length; i++) {
        if (i > 0) {
          ctx.beginPath();
          ctx.moveTo(KEY.x + 24, yy - 14);
          ctx.lineTo(KEY.x + 24, yy - 4);
          ctx.lineTo(KEY.x + 30, yy - 4);
          ctx.lineWidth = 2.5;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = c.s2;
          ctx.stroke();
        }
        pill(ctx, c, path[i], KEY.x + 36, yy, {
          bg: i === path.length - 1 ? c.accent : c.s5, size: 14, align: 'left',
        });
        yy += 26;
      }
      const f = ANIMAL_FIND[sel];
      pill(ctx, c, f[this.stage === S_TAPE ? 'looks' : 'dna'], KEY.x + KEY.w / 2, KEY.y + KEY.h - 18, {
        bg: f.moved ? c.warning : c.s3, size: 13,
      });
      return;
    }
    const names = plants ? PLANT_CHAIN : this.stage === S_TAPE || this.stage === S_FIND ? TAPE_KEYS : KEY_STEPS;
    for (let i = 0; i < names.length; i++) {
      const nm = names[i];
      const got = this.stage === S_LOOKS ? this._keys > i : true;
      const p = pill(ctx, c, nm, KEY.x + 14, yy, { bg: got ? c.s2 : OFF(c), size: 14, align: 'left' });
      if (got) tick(ctx, c, p.x0 + p.w + 12, yy, c.good, 7);
      yy += 26;
    }
    if (this.stage === S_FIND) {
      pill(ctx, c, 'tap a name', KEY.x + KEY.w / 2, KEY.y + KEY.h - 18, {
        bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    } else if (this.stage === S_PLANTS) {
      pill(ctx, c, this._pkey === 'leaves' ? 'two false groups' : 'all five agree', KEY.x + KEY.w / 2, KEY.y + KEY.h - 18, {
        bg: this._pkey === 'leaves' ? c.warning : c.good, size: 14,
      });
    } else if (this.stage === S_TAPE && this._tapeT < 0.6) {
      pill(ctx, c, 'read the tape', KEY.x + KEY.w / 2, KEY.y + KEY.h - 18, {
        bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  // -- The readout ---------------------------------------------------------------------------

  _drawOut(ctx, c) {
    const onTape = this.stage === S_TAPE || this.stage === S_FIND;
    treePanel(ctx, c, OUT, { title: onTape ? 'readout' : 'the looks-tree', col: onTape ? c.s5 : c.s1 });
    const moved = onTape ? ANIMAL_MOVED.length : 0;
    pill(ctx, c, 'same branch', OUT.x + 14, OUT.y + 58, { bg: c.s3, size: 14, align: 'left' });
    pill(ctx, c, String(ANIMAL_ORDER.length - moved), OUT.x + 152, OUT.y + 58, { bg: c.good, size: 15 });
    pill(ctx, c, 'moved', OUT.x + 14, OUT.y + 90, { bg: c.s2, size: 14, align: 'left' });
    pill(ctx, c, String(moved), OUT.x + 152, OUT.y + 90, { bg: onTape ? c.warning : OFF(c), size: 15 });
    let x = OUT.x + 16;
    for (const key of ANIMAL_ORDER) {
      const mv = ANIMAL_MOVED.includes(key);
      rr(ctx, x, OUT.y + 114, 12, 20, 4);
      ctx.fillStyle = mv ? (onTape ? c.warning : OFF(c)) : c.good;
      ctx.fill();
      x += 16;
    }
    if (onTape) {
      let cx = OUT.x + 14;
      for (const key of ANIMAL_MOVED) {
        cx += pill(ctx, c, ANIMALS[key].name, cx, OUT.y + 162, { bg: c.warning, size: 14, align: 'left' }).w + 8;
      }
    } else {
      pill(ctx, c, 'sorting by looks', OUT.x + OUT.w / 2, OUT.y + 162, { bg: c.s1, size: 15 });
    }
  }

  _drawPlantOut(ctx, c) {
    const byLeaves = this._pkey === 'leaves';
    const moved = byLeaves ? PLANT_KEYS[1].moved : [];
    treePanel(ctx, c, OUT, { title: 'readout', col: byLeaves ? c.warning : c.good });
    pill(ctx, c, 'same branch', OUT.x + 14, OUT.y + 58, { bg: c.s3, size: 14, align: 'left' });
    pill(ctx, c, `${PLANT_ORDER.length - moved.length} of 5`, OUT.x + 152, OUT.y + 58, { bg: c.good, size: 15 });
    pill(ctx, c, 'moved', OUT.x + 14, OUT.y + 90, { bg: c.s2, size: 14, align: 'left' });
    pill(ctx, c, String(moved.length), OUT.x + 152, OUT.y + 90, { bg: byLeaves ? c.warning : OFF(c), size: 15 });
    let x = OUT.x + 16;
    for (const key of PLANT_ORDER) {
      const mv = moved.includes(key);
      rr(ctx, x, OUT.y + 114, 12, 20, 4);
      ctx.fillStyle = mv ? c.warning : c.good;
      ctx.fill();
      x += 16;
    }
    pill(ctx, c, byLeaves ? 'leaves: a way of life' : 'the tape agrees', OUT.x + OUT.w / 2, OUT.y + 162, {
      bg: byLeaves ? c.warning : c.good, size: 14,
    });
  }

  // -- The strip -----------------------------------------------------------------------------

  _title() {
    if (this.stage === S_PLANTS) return 'five plants, two keys';
    if (this.stage === S_FIND) return 'find the four the trees disagree on';
    if (this.stage === S_TAPE) return 'the tape, drawn over the looks';
    if (this.stage === S_LOOKS) return 'ten animals, sorted by what you can see';
    return 'two filings, one board';
  }

  _stripTitle() {
    if (this.stage === S_FIND) return 'find them';
    if (this.stage === S_PLANTS) return 'the two keys';
    if (this.stage === S_TAPE) return 'what the two trees share';
    return 'the keys used';
  }
  _stripCol(c) {
    if (this.stage === S_FIND) return c.s2;
    if (this.stage === S_PLANTS) return c.s3;
    if (this.stage === S_TAPE) return c.s5;
    return c.s1;
  }

  _drawStrip(ctx, c, t) {
    treePanel(ctx, c, STRIP, { title: this._stripTitle(), col: this._stripCol(c) });
    const y = STRIP.y + 56;
    void t;
    if (this.stage === S_FIND) {
      let x = STRIP.x + 16;
      for (const key of FIND_KEYS) {
        const got = !!this._found[key];
        const p = pill(ctx, c, ANIMAL_FIND[key].tag, x, y, { bg: got ? c.s2 : OFF(c), size: 14, align: 'left' });
        if (got) tick(ctx, c, p.x0 + p.w + 12, y, c.good, 8);
        this._hit.push({ x0: p.x0 - 6, x1: p.x0 + p.w + 22, y0: y - 17, y1: y + 17, key });
        x += p.w + 34;
      }
      const n = Object.keys(this._found).length;
      pill(ctx, c, n >= 4 ? 'all four found' : `found ${n} of 4`, STRIP.x + STRIP.w - 18, y, {
        bg: n >= 4 ? c.good : c.accent, size: 15, align: 'right',
      });
      return;
    }
    if (this.stage === S_PLANTS) {
      let x = STRIP.x + 16;
      for (const k of PLANT_KEYS) {
        const on = this._pkey === k.key;
        const seen = !!this._seen[k.key];
        x += pill(ctx, c, k.label, x, y, {
          bg: on ? c.s3 : seen ? c.s5 : OFF(c), size: 14, align: 'left',
        }).w + 10;
      }
      pill(ctx, c, this._bothKeys ? 'the key decides' : 'try the other key', STRIP.x + STRIP.w - 18, y, {
        bg: this._bothKeys ? c.good : c.accent, size: 15, align: 'right',
        scale: this._bothKeys ? 1 : 1 + 0.05 * Math.sin(t * 5),
      });
      return;
    }
    const y2 = STRIP.y + 56;
    if (this.stage === S_TAPE || this.stage === S_FIND) {
      let x = STRIP.x + 16;
      const same = ANIMAL_ORDER.length - ANIMAL_MOVED.length;
      x += pill(ctx, c, `same branch: ${same}`, x, y2, { bg: c.s3, size: 14, align: 'left' }).w + 10;
      for (const key of ANIMAL_MOVED) {
        x += pill(ctx, c, ANIMALS[key].name, x, y2, { bg: c.s2, size: 14, align: 'left' }).w + 10;
      }
      pill(ctx, c, 'moved: 2', STRIP.x + STRIP.w - 18, y2, { bg: c.warning, size: 15, align: 'right' });
      return;
    }
    const step = this._keys < KEY_STEPS.length ? KEY_STEPS[this._keys] : 'the looks-tree is up';
    pill(ctx, c, step, STRIP.x + 16, y2, { bg: this._keys < KEY_STEPS.length ? c.s2 : c.good, size: 15, align: 'left' });
    pill(ctx, c, `keys used: ${this._keys} of 3`, STRIP.x + STRIP.w - 18, y2, {
      bg: this._keys >= KEY_STEPS.length ? c.good : c.accent, size: 15, align: 'right',
    });
  }

  // -- The plants ---------------------------------------------------------------------------

  _drawPlants(ctx, c, t) {
    const lay = this._lays.plant;
    const byLeaves = this._pkey === 'leaves';
    const moved = byLeaves ? PLANT_KEYS[1].moved : [];
    treePanel(ctx, c, CARD, {
      title: byLeaves ? 'file by broad leaves' : 'file by inheritance',
      col: byLeaves ? c.warning : c.s3,
    });
    const a = this._plantT;
    drawTree(ctx, c, lay, { col: c.s3, a, lw: 3.5 });
    if (byLeaves) this._drawLeafGhosts(ctx, c, a);
    for (const key of PLANT_ORDER) {
      const yy = lay.y.get(key);
      const mv = moved.includes(key);
      if (mv) {
        ctx.beginPath();
        ctx.arc(PB.tipX, yy, PB.leaf + 5, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = c.warning;
        ctx.fillStyle = alphaFill(c, c.warning);
        ctx.fill();
        ctx.stroke();
      }
      drawToken(ctx, c, key, PB.tipX, yy, PB.leaf, { t, col: c[PLANTS[key].col] });
      drawLeafLabel(ctx, c, key, lay, { col: mv ? c.warning : c.labelMuted, alpha: mv ? 0.55 : 1 });
    }
    const q = popAt(a, 0.3);
    if (q) {
      pill(ctx, c, byLeaves ? 'same: 0 of 5' : 'same: 5 of 5', CARD.x + CARD.w / 2, 396, {
        bg: byLeaves ? c.warning : c.good, size: 16, ...q,
      });
    }
  }

  /**
   * The two false groups a broad-leaves filing would draw, each one wrong. The
   * groups interleave on the board, so every member carries its own stub on its
   * own row and a thin rail joins the stubs: a learner counts the stubs, not
   * everything the rail passes over. The rails sit in the empty margin to the
   * right of the names, clear of every branch line the tree draws.
   */
  _drawLeafGhosts(ctx, c, a) {
    const lay = this._lays.plant;
    const railX = [CARD.x + CARD.w - 74, CARD.x + CARD.w - 52];
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.warning;
    for (let g = 0; g < PLANT_GROUPS.length; g++) {
      const ys = PLANT_GROUPS[g].map((k) => lay.y.get(k));
      const y0 = Math.min(...ys), y1 = Math.max(...ys);
      const rx = railX[g];
      // The rail, dashed because it steps over the tips that are not in this
      // group, and a stub at every member so membership is countable.
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(rx, y0);
      ctx.lineTo(rx, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const yy of ys) {
        ctx.beginPath();
        ctx.moveTo(rx - 14, yy);
        ctx.lineTo(rx, yy);
        ctx.stroke();
      }
      // The cross hangs off the foot of the rail, clear of every tip row.
      ctx.beginPath();
      ctx.moveTo(rx, y1);
      ctx.lineTo(rx, y1 + 12);
      ctx.stroke();
      cross(ctx, c, rx, y1 + 22, c.warning, 8);
    }
    ctx.restore();
  }

  // -- Pointer -------------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_FIND) return;
    for (const h of this._hit) {
      if (p.x < h.x0 || p.x > h.x1 || p.y < h.y0 || p.y > h.y1) continue;
      this._select(h.key);
      return;
    }
  }
}

function alphaFill(c, col) { return mix(c.bgSurface, col, 0.35); }

function drawEye(g, c, x, y) {
  g.beginPath();
  g.ellipse(x, y, 15, 9, 0, 0, Math.PI * 2);
  g.fillStyle = c.s1;
  g.fill();
  g.beginPath();
  g.arc(x, y, 5, 0, Math.PI * 2);
  g.fillStyle = c.bgDeep;
  g.fill();
  g.beginPath();
  g.arc(x - 2, y - 2, 2, 0, Math.PI * 2);
  g.fillStyle = c.label;
  g.fill();
}
