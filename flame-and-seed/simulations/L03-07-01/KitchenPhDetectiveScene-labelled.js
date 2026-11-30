/**
 * KitchenPhDetectiveScene-labelled - blk-l03-07-01-s03 (explain). The three
 * colour groups, then what is actually in the water: loose hydrogen ions in the
 * acids, hydroxide in the bases, an acid handing one over, a base taking one
 * away, and the indicator molecule changing shape as it gains or loses one.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Groups  - the nine liquids in their three colour groups, each with the
 *               three colour signatures that make it.
 *   1 Cutaway - an acid's water full of loose bright hydrogen ions; a base's
 *               almost none, and water molecules missing a hydrogen instead.
 *   2 Acid    - citric, acetic, lactic each hand a hydrogen ion to a water
 *               molecule; what your tongue calls sour.
 *   3 Base    - soap, chuna, baking soda each take one out of a water molecule,
 *               leaving hydroxide behind; what your fingers call slippery.
 *   4 Shape   - the indicator molecule, straightening as it gains a hydrogen and
 *               red on turmeric, which loses one, inside a halo that spreads
 *               wider with it: the shared electrons, which are what is doing it.
 *   5 Rule    - an acid gives, a base takes; sour and slippery are your own.
 *
 * Canvas: the ions travel, the molecules morph, the loose balls arrive; labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, pill, popAt, drawWall, drawCard, rr, mix, alpha,
} from '../shared/StoryKit.js';
import {
  SHELF, LQ, INDICATORS, GROUP_KEYS, ACID_NAMES, BASE_NAMES, liquidCol, outcome, dishCol,
  ionCount, ionLabel, drawCutaway, drawHBall, drawWaterMol, drawMolChar, drawIndicatorMol,
  drawTasteFace, drawDot, arrow,
} from './KitchenPhKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
  [{ idx: 5, dwellMs: null }],
];
const S_GROUPS = 0, S_CUTAWAY = 1, S_ACID = 2, S_BASE = 3, S_SHAPE = 4, S_RULE = 5;

const COLS = { x: 14, w: 208, y: 52, h: 262 };
const CUTA = { x: 40, y: 82, w: 280, h: 190 };
const CUTB = { x: 360, y: 82, w: 280, h: 190 };
const GIVE_S = 1.7;
const REVEAL_S = 1.5;
const IND_KEYS = ['turmeric', 'hibiscus', 'cabbage'];

/** Where a ball is at u along a handover, with a small arc over the gap. */
function swapIn(u, x1, y1, x2, y2) {
  const k = Math.max(0, Math.min(1, u));
  return { x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k - Math.sin(k * Math.PI) * 34 };
}

/** Chip boxes for a row of name chips chained by measured width. */
function nameChips(names, cx, y) {
  const ws = names.map((n) => n.length * 14 * 0.55 + 24);
  const total = ws.reduce((a, v) => a + v, 0) + 8 * (names.length - 1);
  let x = cx - total / 2;
  return names.map((n, i) => {
    const r = { n, x0: x, x1: x + ws[i], cx: x + ws[i] / 2, y };
    x += ws[i] + 8;
    return r;
  });
}

export class KitchenPhDetectiveSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'What the three kitchen groups are made of. In the acids a few hydrogen atoms have left their molecules and ' +
    'float loose in the water as bare hydrogen ions, a proton with no electron, drawn as bright balls though in the ' +
    'glass each one rides on a water molecule: vinegar carries about twenty-eight of them in a million water ' +
    'molecules. In the bases there are almost none, and instead a water molecule that has lost a hydrogen floats as ' +
    'a hydroxide ion. An acid gives hydrogen ions to water, which is citric, acetic and lactic acid, and sour is ' +
    'what your tongue calls one. A base takes hydrogen ions out of water and leaves hydroxide, and slippery is what ' +
    'your fingers call hydroxide. An indicator is a molecule that shares its electrons differently once it gains or ' +
    'loses a hydrogen ion, and a different sharing of electrons means a different colour; the shape changes too, and ' +
    'that is the part you can see.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Show it again' },
    { type: 'button', id: 'give', label: 'Give it a H+' },
    { type: 'button', id: 'take', label: 'Take the H+ back' },
  ];

  constructor(container, config) {
    super(container, config);
    this._acid = 0;
    this._base = 0;
    this._giveT = 0;
    this._takeT = 0;
    this._cutAge = 0;
    this._cutPick = { acid: 'vinegar', base: 'soap' };
    this._u = 0;
    this._uTo = 0;
    this._shaped = false;
    this._done = false;
    this._pick = null;
  }

  enter(stage) {
    if (stage === S_CUTAWAY) { this._cutAge = 0; this._cutPick = { acid: 'vinegar', base: 'soap' }; }
    if (stage === S_ACID) { this._acid = 0; this._giveT = 0; }
    if (stage === S_BASE) { this._base = 0; this._takeT = 0; }
    if (stage === S_SHAPE) { this._u = 0; this._uTo = 0; this._shaped = false; this._done = false; }
    if (stage === S_GROUPS) this._pick = null;
    if (stage === S_RULE) this.celebrate(340, 300, 26);
  }

  isControlHidden(id) {
    if (id === 'again') return ![S_CUTAWAY, S_ACID, S_BASE].includes(this.stage);
    return this.stage !== S_SHAPE;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      if (this.stage === S_CUTAWAY) this._cutAge = 0;
      else if (this.stage === S_ACID) this._giveT = 0;
      else this._takeT = 0;
    } else if (id === 'give') { this._uTo = 1; this._shaped = true; }
    else if (id === 'take') { this._uTo = -1; this._shaped = true; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    const st = this.stage;
    if (st === S_CUTAWAY) {
      for (const [g, box] of [['acid', CUTA], ['base', CUTB]]) {
        if (p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h) {
          const pool = SHELF.filter((l) => l.group === g);
          const at = pool.findIndex((l) => l.key === this._cutPick[g]);
          this._cutPick[g] = pool[(at + 1) % pool.length].key;
          this._cutAge = 0;
          return;
        }
      }
    } else if (st === S_GROUPS) {
      for (let i = 0; i < GROUP_KEYS.length; i++) {
        const x = COLS.x + i * (COLS.w + 11);
        const list = SHELF.filter((l) => l.group === GROUP_KEYS[i]);
        for (let j = 0; j < list.length; j++) {
          const y = COLS.y + 108 + j * 32;
          if (p.x >= x + 10 && p.x <= x + 150 && p.y > y - 16 && p.y < y + 16) { this._pick = list[j].key; return; }
        }
      }
    } else if (st === S_ACID) {
      const hit = this._hitName(p, nameChips(ACID_NAMES, 180, 74));
      if (hit >= 0) { this._acid = hit; this._giveT = 0; return; }
      if (p.x > 440 && p.y > 150 && p.y < 270) this._giveT = 0;
    } else if (st === S_BASE) {
      const hit = this._hitName(p, nameChips(BASE_NAMES, 180, 74));
      if (hit >= 0) { this._base = hit; this._takeT = 0; return; }
      if (p.x > 440 && p.y > 150 && p.y < 270) this._takeT = 0;
    } else if (st === S_SHAPE) {
      if (p.x > 250 && p.x < 430 && p.y > 110 && p.y < 270) {
        this._uTo = this._uTo > 0 ? 0 : 1;
        this._shaped = true;
      }
    }
  }

  _hitName(p, chips) {
    for (let i = 0; i < chips.length; i++) {
      if (p.x >= chips[i].x0 && p.x <= chips[i].x1 && p.y > chips[i].y - 17 && p.y < chips[i].y + 17) return i;
    }
    return -1;
  }

  update(d) {
    const st = this.stage;
    if (st === S_CUTAWAY) this._cutAge += d;
    if (st === S_ACID && this._giveT < GIVE_S) this._giveT += d;
    if (st === S_BASE && this._takeT < GIVE_S) this._takeT += d;
    if (st === S_SHAPE) {
      const before = this._u;
      this._u += (this._uTo - this._u) * Math.min(1, d * 3.4);
      if (Math.abs(this._uTo - this._u) < 0.004) this._u = this._uTo;
      if (this._shaped && this._u === this._uTo && before !== this._u && !this._done) {
        this._done = true;
        this.celebrate(340, 200, 22);
      }
    }
  }

  busy() {
    const st = this.stage;
    if (st === S_CUTAWAY) return this._cutAge < REVEAL_S;
    if (st === S_ACID) return this._giveT < GIVE_S;
    if (st === S_BASE) return this._takeT < GIVE_S;
    if (st === S_SHAPE) return this._u !== this._uTo;
    return false;
  }

  // -- Draw ----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    if (st === S_GROUPS) { this._drawGroups(ctx, c, t); return; }
    if (st === S_CUTAWAY) { this._drawCutaway(ctx, c, t); return; }
    if (st === S_ACID) { this._drawAcid(ctx, c, t); return; }
    if (st === S_BASE) { this._drawBase(ctx, c, t); return; }
    if (st === S_SHAPE) { this._drawShape(ctx, c, t); return; }
    this._drawRule(ctx, c, t);
  }

  _drawGroups(ctx, c, t) {
    INDICATORS.forEach((ind, i) => {
      const cx = 160 + i * 180;
      drawDot(ctx, c, cx - 52, 30, 7, dishCol(c, ind));
      pill(ctx, c, ind.name, cx - 34, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    });
    for (let i = 0; i < GROUP_KEYS.length; i++) {
      const g = GROUP_KEYS[i];
      const x = COLS.x + i * (COLS.w + 11);
      drawCard(ctx, c, x, COLS.y, COLS.w, COLS.h);
      for (let k = 0; k < 3; k++) {
        const col = outcome(c, IND_KEYS[k], g).col;
        const sx = x + COLS.w / 2 - 62 + k * 42;
        rr(ctx, sx, COLS.y + 22, 34, 26, 7);
        ctx.fillStyle = g === 'none' ? mix(c.bgSurface, c.labelMuted, 0.34) : mix(c.bgSurface, col, 0.5);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(sx + 12, COLS.y + 35);
        ctx.lineTo(sx + 16, COLS.y + 40);
        ctx.lineTo(sx + 23, COLS.y + 29);
        ctx.strokeStyle = g === 'none' ? c.label : c.bgDeep;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      const q = popAt(this.age, 0.2 + i * 0.25);
      const list = SHELF.filter((l) => l.group === g);
      pill(ctx, c, `${list.length} of 9`, x + COLS.w / 2, COLS.y + 68, {
        bg: g === 'acid' ? c.meat : g === 'base' ? c.mold : c.labelMuted, size: 14, ...(q || { scale: 0.8 }),
      });
      list.forEach((liq, j) => {
        const cy = COLS.y + 108 + j * 32;
        const on = this._pick === liq.key;
        const q2 = popAt(this.age, 0.5 + i * 0.25 + j * 0.12);
        pill(ctx, c, liq.name, x + 38, cy, { bg: on ? c.accent : c.labelMuted, size: 14, align: 'left', ...(q2 || { scale: 0.8 }) });
        drawDot(ctx, c, x + 27, cy, 5, liquidCol(c, liq));
      });
      const q3 = popAt(this.age, 1.3 + i * 0.25);
      pill(ctx, c, g === 'none' ? 'nothing much' : 'colours change', x + COLS.w / 2, COLS.y + COLS.h - 22, {
        bg: c.s2, size: 14, ...(q3 || { scale: 0.8 }),
      });
    }
    if (this._pick) {
      const liq = LQ[this._pick];
      const n = ionLabel(liq);
      const q = popAt(this.age, 0.05);
      pill(ctx, c, `${liq.name}: ${n === 'none' ? 'nothing loose' : `${n} ${liq.group === 'base' ? 'OH-' : 'H+'} in a million waters`}`,
        340, 366, { bg: c.s1, size: 15, ...(q || { scale: 0.8 }) });
      pill(ctx, c, 'tap another', 340, 408, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 4) });
    } else {
      const q = popAt(this.age, 2.1);
      if (q) pill(ctx, c, 'three colour behaviours, nothing else', 340, 366, { bg: c.good, size: 16, ...q });
      pill(ctx, c, 'tap a name to count its ions', 340, 408, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
    }
  }

  _drawCutaway(ctx, c, t) {
    const rev = Math.max(0, Math.min(1, this._cutAge / REVEAL_S));
    const boxes = [['acid', CUTA], ['base', CUTB]];
    for (const [g, box] of boxes) {
      const liq = LQ[this._cutPick[g]];
      drawCard(ctx, c, box.x - 10, box.y - 34, box.w + 20, box.h + 96);
      pill(ctx, c, g === 'acid' ? 'an acid' : 'a base', box.x + box.w / 2, box.y - 16, {
        bg: g === 'acid' ? c.meat : c.mold, size: 15,
      });
      drawCutaway(ctx, c, box, liq, { count: ionCount(liq), reveal: rev });
      const n = ionLabel(liq);
      const q = popAt(this._cutAge, REVEAL_S - 0.05);
      pill(ctx, c, `${n} ${g === 'acid' ? 'H+' : 'OH-'} in a million`, box.x + box.w / 2, box.y + box.h + 24, {
        bg: g === 'acid' ? c.s1 : c.warning, size: 14, ...(q || { scale: 0.8 }),
      });
      pill(ctx, c, liq.name, box.x + box.w / 2, box.y + box.h + 52, { bg: c.labelMuted, size: 14 });
      drawDot(ctx, c, box.x + box.w / 2 - 52, box.y + box.h + 52, 5, liquidCol(c, liq));
    }
    drawHBall(ctx, c, 116, 424, 8);
    pill(ctx, c, 'hydrogen ion, drawn loose', 140, 424, { bg: c.s1, size: 14, align: 'left' });
    drawWaterMol(ctx, c, 400, 424, 1.4, true, c.warning);
    pill(ctx, c, 'hydroxide ion, drawn loose', 420, 424, { bg: c.warning, size: 14, align: 'left' });
    const q = popAt(this._cutAge, REVEAL_S + 0.5);
    if (q) pill(ctx, c, 'H+ is a proton riding on a water molecule', W / 2, 470, { bg: c.accent, size: 15, ...q });
    pill(ctx, c, 'tap a panel for another liquid', W / 2, 508, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
  }

  _nameRow(ctx, c, names, at, cx) {
    nameChips(names, cx, 74).forEach((r, i) => {
      const q = popAt(this.age, 0.25 + i * 0.12);
      pill(ctx, c, r.n, r.cx, r.y, { bg: i === at ? c.s2 : c.labelMuted, size: 14, ...(q || { scale: 0.7 }) });
    });
  }

  _drawAcid(ctx, c, t) {
    const u = Math.max(0, Math.min(1, (this._giveT - 0.4) / 0.85));
    const here = drawMolChar(ctx, c, 200, 236, 1.9, c.s4, u > 0.45 ? 1 : 0);
    drawWaterMol(ctx, c, 496, 236, 2.8, false);
    pill(ctx, c, 'the acid', 200, 312, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'water', 496, 312, { bg: c.labelMuted, size: 14 });
    this._nameRow(ctx, c, ACID_NAMES, this._acid, 200);
    if (u > 0.02) {
      const p = swapIn(u, here.x, here.y, 522, 226);
      drawHBall(ctx, c, p.x, p.y, 9);
      if (u > 0.8) {
        const q = popAt(this._giveT, 1.08);
        pill(ctx, c, 'H+ in water', 566, 158, { bg: c.s1, size: 14, ...(q || { scale: 0.7 }) });
      }
    }
    if (u > 0.02) arrow(ctx, 276, 152, 276 + 170 * Math.min(1, u * 1.6), 152, alpha(c.s1, 0.9), 4);
    const qs = popAt(this._giveT, 0.05);
    pill(ctx, c, 'an acid gives H+ to water', 420, 404, { bg: c.good, size: 16, ...(qs || { scale: 0.8 }) });
    drawTasteFace(ctx, c, 86, 386, 24, 'sour', t);
    pill(ctx, c, 'sour', 86, 432, { bg: c.warning, size: 14 });
  }

  _drawBase(ctx, c, t) {
    const u = Math.max(0, Math.min(1, (this._takeT - 0.4) / 0.85));
    // The socket is empty while the hydrogen is still in flight and full once it
    // has landed, so the base ends the beat holding the one it took, not two.
    const there = drawMolChar(ctx, c, 496, 236, 1.9, c.s3, u > 0.92 ? 0 : 1);
    pill(ctx, c, 'water', 200, 312, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'the base', 496, 312, { bg: c.labelMuted, size: 14 });
    this._nameRow(ctx, c, BASE_NAMES, this._base, 200);
    // The water that loses its hydrogen IS the hydroxide: it leaves the glass
    // spot and floats, rather than a second deficient molecule appearing.
    if (u <= 0.45) {
      drawWaterMol(ctx, c, 200, 236, 2.8, false);
    } else {
      const k = Math.min(1, (u - 0.45) / 0.5);
      const hx = 200 - 62 * k, hy = 236 - 62 * k;
      ctx.beginPath();
      ctx.arc(hx, hy, 26, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.warning, 0.2);
      ctx.fill();
      drawWaterMol(ctx, c, hx, hy, 2.4, true, c.warning);
      const q = popAt(this._takeT, 0.8);
      pill(ctx, c, 'OH-', hx, hy - 42, { bg: c.warning, size: 14, ...(q || { scale: 0.7 }) });
    }
    if (u > 0.02) {
      const p = swapIn(u, 214, 236, there.x, 236);
      drawHBall(ctx, c, p.x, p.y, 9);
    }
    if (u > 0.02) arrow(ctx, 424, 152, 424 - 170 * Math.min(1, u * 1.6), 152, alpha(c.s3, 0.95), 4);
    const qs = popAt(this._takeT, 0.05);
    pill(ctx, c, 'a base takes H+ from water', 420, 404, { bg: c.good, size: 16, ...(qs || { scale: 0.8 }) });
    drawTasteFace(ctx, c, 594, 386, 24, 'smiley', t);
    pill(ctx, c, 'slippery', 594, 432, { bg: c.mold, size: 14 });
  }

  _drawShape(ctx, c, t) {
    const u = this._u;
    const col = u > 0 ? mix(c.s5, c.meat, Math.abs(u)) : mix(c.s5, c.mold, Math.abs(u));
    pill(ctx, c, 'an indicator molecule', 340, 48, { bg: c.s2, size: 15 });
    drawIndicatorMol(ctx, c, 150, 180, -1, c.mold);
    drawIndicatorMol(ctx, c, 530, 180, 1, c.meat);
    pill(ctx, c, 'lost H+', 150, 240, { bg: c.mold, size: 14 });
    pill(ctx, c, 'gained H+', 530, 240, { bg: c.meat, size: 14 });
    drawIndicatorMol(ctx, c, 340, 180, u, col);
    pill(ctx, c, 'this one', 340, 240, { bg: c.s5, size: 14 });
    if (Math.abs(u) > 0.02) {
      const q = popAt(Math.abs(u), 0.05);
      pill(ctx, c, u > 0 ? 'straight, pink' : 'folded, green', 340, 288, {
        bg: u > 0 ? c.meat : c.mold, size: 14, ...(q || { scale: 0.8 }),
      });
    } else {
      pill(ctx, c, 'give it a H+', 340, 288, { bg: c.accent, size: 14, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    rr(ctx, 212, 344, 104, 58, 9);
    ctx.fillStyle = c.wood;
    ctx.fill();
    rr(ctx, 364, 344, 104, 58, 9);
    ctx.fillStyle = c.s6;
    ctx.fill();
    pill(ctx, c, 'turmeric', 264, 428, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'turns red', 416, 428, { bg: c.s6, size: 14 });
    arrow(ctx, 322, 373, 358, 373, c.labelMuted, 4);
    const q = popAt(this.age, 0.3);
    pill(ctx, c, 'a wider spread of shared electrons', W / 2, 478, { bg: c.warning, size: 15, ...(q || { scale: 0.8 }) });
  }

  _drawRule(ctx, c, t) {
    for (const [i, key, verb] of [[0, 'acid', 'gives'], [1, 'base', 'takes']]) {
      const x = 40 + i * 320;
      drawCard(ctx, c, x, 74, 280, 200);
      const q = popAt(this.age, 0.15 + i * 0.35);
      pill(ctx, c, `an ${key}`, x + 140, 106, { bg: key === 'acid' ? c.meat : c.mold, size: 16, ...(q || { scale: 0.8 }) });
      const u = popAt(this.age, 0.5 + i * 0.35);
      if (key === 'acid') {
        drawMolChar(ctx, c, x + 96, 180, 1.1, c.s4, 1);
        drawHBall(ctx, c, x + 186, 170, 8);
        drawWaterMol(ctx, c, x + 212, 180, 1.5);
      } else {
        drawWaterMol(ctx, c, x + 76, 180, 1.5, true, c.warning);
        drawHBall(ctx, c, x + 128, 170, 8);
        drawMolChar(ctx, c, x + 196, 180, 1.1, c.s3, 0);
      }
      pill(ctx, c, `${verb} H+`, x + 140, 238, { bg: c.good, size: 15, ...(u || { scale: 0.8 }) });
    }
    const q = popAt(this.age, 1.3);
    if (q) pill(ctx, c, 'your body carries two of its own', W / 2, 320, { bg: c.labelMuted, size: 15, ...q });
    drawTasteFace(ctx, c, 250, 396, 24, 'sour', t);
    pill(ctx, c, 'sour = H+', 250, 440, { bg: c.warning, size: 15, ...(q || { scale: 0.8 }) });
    drawTasteFace(ctx, c, 430, 396, 24, 'smiley', t);
    pill(ctx, c, 'slippery = OH-', 430, 440, { bg: c.mold, size: 15, ...(q || { scale: 0.8 }) });
    pill(ctx, c, 'give and take', W / 2, 488, { bg: c.s2, size: 15, ...(q || { scale: 0.8 }) });
  }
}
