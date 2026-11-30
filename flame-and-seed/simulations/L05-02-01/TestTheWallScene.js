/**
 * TestTheWallScene - blk-l05-02-01-s02 (observe). Test a bare bilayer with the
 * eight substances: add each one to the bath, watch it cross or fail to, and
 * keep a record of every rate. The last beat sorts all eight by crossing rate.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lens card  - times scaled, the wall drawn thick, protein drawn smaller.
 *   1 Oxygen     - one bath, one ball; time it appearing inside.
 *   2 Water, then alcohol - two more runs, and the record card fills.
 *   3 Glucose, then the ions - the record splits into rate bars and crosses.
 *   4 A protein  - a big grey lump that never arrives.
 *   5 Sort       - tap the eight fastest first; the fast ones get a common mark.
 *
 * Canvas: a ball crossing a wall, ions packing against it, and balls flying
 * into eight numbered slots are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, leader, alpha, mix, darken, rr, font } from '../shared/StoryKit.js';
import {
  SUB_IDS, SUBS, subColor, cellGeo, slotPos, bathPos, crossPos, rankOf, RANK_SLOTS,
  drawDish, drawCell, drawBall, hitBall, drawRecord,
} from './WallKit.js';

const S_LENS = 0, S_OXYGEN = 1, S_WATER = 2, S_IONS = 3, S_PROTEIN = 4, S_SORT = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_OXYGEN, dwellMs: null }],
  [{ idx: S_WATER, dwellMs: null }],
  [{ idx: S_IONS, dwellMs: null }],
  [{ idx: S_PROTEIN, dwellMs: null }],
  [{ idx: S_SORT, dwellMs: null }],
];

/** The slide's own instruction on each beat, as a short prompt chip. */
const PROMPT = {
  [S_OXYGEN]: 'add oxygen outside',
  [S_WATER]: 'water, then alcohol',
  [S_IONS]: 'glucose, then the ions',
  [S_PROTEIN]: 'a protein',
};
/** What each beat asks to be measured. */
const ASKS = {
  [S_OXYGEN]: ['oxygen'],
  [S_WATER]: ['water', 'alcohol'],
  [S_IONS]: ['glucose', 'sodium', 'chloride'],
  [S_PROTEIN]: ['protein'],
};
/** What the earlier beats have already measured, so a mid-lesson mount is never blank. */
const SEEDED = {
  [S_LENS]: [],
  [S_OXYGEN]: [],
  [S_WATER]: ['oxygen'],
  [S_IONS]: ['oxygen', 'water', 'alcohol'],
  [S_PROTEIN]: ['oxygen', 'water', 'alcohol', 'glucose', 'sodium', 'chloride'],
  [S_SORT]: SUB_IDS.slice(),
};
/** The mark each one earns once the sort is done. */
const MARK = {
  oxygen: 'small', co2: 'small', alcohol: 'small',
  water: 'polar', glucose: 'bigger',
  sodium: 'charged', chloride: 'charged', protein: 'too big',
};
const FAST = ['oxygen', 'co2', 'alcohol'];

// The sort bench: the cell itself is the tray (it shows what got in and what
// did not), and eight numbered slots wait on the right, fastest first.
const SORT_GEO = cellGeo({ cx: 152, cy: 300, scale: 0.78 });
const SORT_S = 0.85;
const SLOT = { colX: [382, 576], rowY: [150, 228, 306, 384], w: 180, h: 72 };
const slotPosOf = (i) => ({ x: SLOT.colX[i % 2], y: SLOT.rowY[Math.floor(i / 2)] });
const SLOT_X0 = (i) => slotPosOf(i).x - SLOT.w / 2;
const SLOT_Y0 = (i) => slotPosOf(i).y - SLOT.h / 2;

export class TestTheWallScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A round cell floating in a bath of water, its wall drawn as a ring of oily lipid heads. Add a substance to ' +
    'the bath and watch whether it crosses. Oxygen and carbon dioxide cross at once, alcohol quickly, water more ' +
    'slowly, glucose hardly at all, and the two ions and a protein never arrive. A record card fills in with each ' +
    'measured rate, and the eight can be sorted from fastest crossing to slowest.';

  static CONTROLS = [
    {
      type: 'select', id: 'sub', label: 'Substance:',
      options: SUB_IDS.map((id) => ({ value: id, label: SUBS[id].name })),
    },
    { type: 'button', id: 'add', label: 'Add outside' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sub = 'oxygen';
    this._runId = null;
    this._runT = -1;
    this._moving = false;
    this._since = 0;
    this._measured = {};        // what this mount has actually tested; survives beat changes
    this._done = {};
    this._order = new Array(8).fill(null);
    this._shake = null;
    this._foundT = -1;
    this._allIn = false;
    this._result = null;
    this._geo = cellGeo();
    this._balls = {};
    for (const id of SUB_IDS) {
      const p = bathPos(this._geo, id);
      this._balls[id] = { x: p.x, y: p.y, a: 1 };
    }
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y, t) => {
          g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 6) * 8, y + Math.sin(t * 6) * 8);
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 0.5) * 5, y + Math.sin(t * 0.5) * 5);
          g.stroke();
        },
        text: 'crossing times: scaled', sub: 'to fit, from real measurements',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2);
          g.fillStyle = c.s2; g.fill();
          g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgSurface, c.water, 0.3); g.fill();
        },
        text: 'the wall is drawn thick', sub: 'so you can see it',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 6, y + 2, 5, 0, Math.PI * 2); g.fillStyle = c.s7; g.fill();
          g.beginPath(); g.arc(x + 8, y - 2, 11, 0, Math.PI * 2);
          g.fillStyle = mix(c.bgSurface, c.labelMuted, 0.7); g.fill();
        },
        text: 'protein drawn smaller', sub: 'than life',
      },
    ];
  }

  // -- Beats ----------------------------------------------------------------------------
  enter(stage) {
    const sorting = stage === S_SORT;
    const g = sorting ? SORT_GEO : this._geo;
    this._runId = null;
    this._runT = -1;
    this._order = new Array(8).fill(null);
    this._shake = null;
    this._foundT = -1;
    this._result = null;
    this._delay = {};
    // measured in this mount wins; otherwise show what the earlier beats did
    const known = SEEDED[stage] || [];
    known.forEach((id) => { if (!this._measured[id]) this._measured[id] = SUBS[id].fits ? 'in' : 'out'; });
    SUB_IDS.forEach((id) => {
      this._done[id] = this._measured[id] || '';
      this._delay[id] = known.indexOf(id) < 0 ? 0 : known.indexOf(id) * 0.22;
    });
    // anything not measured waits in the bath, invisible until it is added
    SUB_IDS.forEach((id) => {
      const p = this._done[id] === 'in' && !sorting ? slotPos(g, id) : bathPos(g, id);
      this._balls[id] = { x: p.x, y: p.y, a: this._done[id] || sorting ? 1 : 0 };
    });
  }

  // -- Controls --------------------------------------------------------------------------
  isControlHidden() { return this.stage === S_LENS || this.stage === S_SORT; }
  isControlDisabled() { return this._runId != null; }
  getControlValue(id) { return id === 'sub' ? this._sub : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sub') this._sub = value;
    else if (id === 'add') this._begin(this._sub);
    this.requestUiUpdate?.();
  }

  _begin(id) {
    if (this._runId != null) return;
    this._runId = id;
    this._runT = 0;
  }

  // -- Pointer: a tap on a ball or on the bath adds it; on the sort beat it places it ----
  pointerUp(p) {
    if (this.stage === S_SORT) { this._sortTap(p); return; }
    if (this.stage === S_LENS || this._runId != null) return;
    for (const id of SUB_IDS) {
      const b = this._balls[id];
      if (b.a < 0.6) continue;
      if (hitBall(p, id, b.x, b.y, 1, 6)) { this._begin(id); return; }
    }
    const g = this._geo;
    if (Math.hypot(p.x - g.cx, p.y - g.cy) < g.dish) this._begin(this._sub);
  }

  _sortTap(p) {
    if (this._order.every(Boolean)) return;
    // a placed ball goes back to where it came from
    for (let i = 0; i < 8; i++) {
      const id = this._order[i];
      if (!id) continue;
      const r = slotPosOf(i);
      if (hitBall(p, id, r.x, r.y, SORT_S, 8)) { this._order[i] = null; this._foundT = -1; this.requestUiUpdate?.(); return; }
    }
    for (const id of SUB_IDS) {
      if (this._order.includes(id)) continue;
      const b = this._balls[id];
      if (hitBall(p, id, b.x, b.y, SORT_S, 14)) { this._place(id); return; }
    }
  }

  /** Slot i holds the (i+1)-th fastest. The three that never cross tie. */
  _place(id) {
    const i = this._order.indexOf(null);
    if (i < 0) return;
    if (rankOf(id) !== Math.min(i, RANK_SLOTS)) {
      this._shake = { id, t: 0 };
      this.requestUiUpdate?.();
      return;
    }
    this._order[i] = id;
    if (!this._order.includes(null)) {
      this._foundT = 0;
      this.celebrate(420, 260, 30);
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------------------
  update(d) {
    if (this._runId != null) {
      this._runT += d;
      if (this._runT >= SUBS[this._runId].run) {
        const id = this._runId;
        this._done[id] = SUBS[id].fits ? 'in' : 'out';
        this._measured[id] = this._done[id];
        this._runId = null;
        this._runT = -1;
        this._result = { id, t: 0 };
        if (!this._allIn && SUB_IDS.every((k) => this._done[k])) {
          this._allIn = true;
          this.celebrate(this._geo.cx, this._geo.cy, 18);
        }
        this.requestUiUpdate?.();
      }
    }
    if (this._result) {
      this._result.t += d;
      if (this._result.t > 2.4) this._result = null;
    }
    if (this._foundT >= 0 && this._foundT < 2.4) this._foundT += d;
    if (this._shake) {
      this._shake.t += d;
      if (this._shake.t > 0.55) this._shake = null;
    }

    const sorting = this.stage === S_SORT;
    const g = sorting ? SORT_GEO : this._geo;
    let moving = false;
    for (const id of SUB_IDS) {
      const b = this._balls[id];
      let tx, ty, ta = 1;
      if (this._runId === id) {
        const p = crossPos(g, id, Math.min(1, this._runT / SUBS[id].run));
        tx = p.x; ty = p.y; ta = p.a;
      } else if (sorting) {
        const slot = this._order.indexOf(id);
        const p = slot >= 0 ? slotPosOf(slot) : (this._done[id] === 'in' ? slotPos(g, id) : bathPos(g, id));
        tx = p.x; ty = p.y;
      } else if (this._done[id] === 'in') {
        const p = slotPos(g, id);
        tx = p.x; ty = p.y;
        ta = 1;
      } else {
        const p = bathPos(g, id);
        tx = p.x; ty = p.y;
        ta = this._done[id] ? 1 : 0;
      }
      const k = Math.min(1, d * 8);
      b.x += (tx - b.x) * k;
      b.y += (ty - b.y) * k;
      b.a += (ta - b.a) * k;
      if (Math.abs(tx - b.x) + Math.abs(ty - b.y) > 0.4 || Math.abs(ta - b.a) > 0.01) moving = true;
    }
    this._moving = moving;
  }

  busy() { return this._moving || this._runId != null; }

  // -- Painting -----------------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 10, 670, 452);
    if (this.stage === S_SORT) this._drawSort(ctx, c, t);
    else this._drawTest(ctx, c, t);
  }

  _drawTest(ctx, c, t) {
    const g = this._geo;
    const b = this._balls;
    drawDish(ctx, c, g, t);
    // the three that never get in float in the bath
    for (const id of ['sodium', 'chloride', 'protein']) {
      if (this.vis(id) < 0.05) continue;
      drawBall(ctx, c, id, b[id].x, b[id].y, this.vis(id), { t });
    }
    drawCell(ctx, c, g, t);
    for (const id of SUB_IDS) {
      if (this.vis(id) < 0.05) continue;
      if (this._runId === id || this._done[id] !== 'in') continue;
      drawBall(ctx, c, id, b[id].x, b[id].y, this.vis(id), { t });
    }
    if (this._runId != null) {
      const id = this._runId;
      drawBall(ctx, c, id, b[id].x, b[id].y, b[id].a, { t, inWall: this._inWall(g, id) });
    }
    // the two regions, named once, from outside the dish with dashed leaders
    pill(ctx, c, 'in the bath', 140, 190, { bg: c.glass, size: 14 });
    leader(ctx, 156, 202, 178, 224, alpha(c.glass, 0.8), 0.8);
    pill(ctx, c, 'inside', 300, 190, { bg: c.accent, size: 14 });
    leader(ctx, 282, 202, 244, 250, alpha(c.accent, 0.9), 0.9);

    drawRecord(ctx, c, SUB_IDS.map((id) => ({ id, state: this._done[id] || '' })), { running: this._runId });

    const st = this.stage;
    pill(ctx, c, 'bilayer bubble', 24, 30, { bg: c.s5, size: 15, align: 'left' });
    if (PROMPT[st]) {
      if (!(ASKS[st] || []).every((id) => this._done[id])) {
        pill(ctx, c, PROMPT[st], 24, 78, { bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
      } else {
        const q = popAt(this.age, 0.3);
        if (q) pill(ctx, c, 'timed', 24, 78, { bg: c.good, size: 15, align: 'left', ...q });
      }
    }
    if (this._result) {
      const id = this._result.id;
      const q = popAt(this._result.t, 0);
      const r = resultOf(c, id);
      if (q) pill(ctx, c, r.text, g.cx, 96, { bg: r.bg, size: 15, ...q });
    }
  }

  _inWall(g, id) {
    const b = this._balls[id];
    const rad = Math.hypot(b.x - g.cx, b.y - g.cy);
    return rad < g.rOut + 2 && rad > g.rIn - 2;
  }

  /** How visible a ball is: its own fade, held back by its arrival delay. */
  vis(id) {
    const k = Math.max(0, Math.min(1, (this.age - (this._delay[id] || 0)) / 0.5));
    return this._balls[id].a * k;
  }

  // -- The sort bench -------------------------------------------------------------------------
  _drawSort(ctx, c, t) {
    const g = SORT_GEO;
    const b = this._balls;
    const nIn = SUB_IDS.filter((id) => this._done[id] === 'in').length;
    drawDish(ctx, c, g, t);
    // the balls still to sort, where the last four beats left them: the ones
    // the wall stopped are drawn behind the ring, the ones that got in in front
    for (const id of SUB_IDS) {
      if (this._order.includes(id) || b[id].a < 0.05) continue;
      if (this._done[id] === 'in') continue;
      const sh = this._shake && this._shake.id === id
        ? Math.sin(this._shake.t * 46) * (1 - this._shake.t / 0.55) * 8 : 0;
      drawBall(ctx, c, id, b[id].x + sh, b[id].y, 1, { t, s: SORT_S });
    }
    drawCell(ctx, c, g, t);
    for (const id of SUB_IDS) {
      if (this._order.includes(id) || this._done[id] !== 'in') continue;
      drawBall(ctx, c, id, b[id].x, b[id].y, 1, { t, s: SORT_S });
    }
    let cx = g.cx - 89;
    cx += pill(ctx, c, `${nIn} got in`, cx, 130, { bg: c.good, size: 14, align: 'left' }).w + 8;
    pill(ctx, c, `${8 - nIn} stopped`, cx, 130, { bg: c.bad, size: 14, align: 'left' });
    pill(ctx, c, 'your order: fastest first', 24, 30, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, '1 = fastest', 24, 96, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._foundT < 0) {
      const q = popAt(this.age, 0.3);
      if (q) pill(ctx, c, 'tap the fastest, then the next', 340, 74, { bg: c.accent, size: 15, ...q });
    }

    for (let i = 0; i < 8; i++) {
      const id = this._order[i];
      const x0 = SLOT_X0(i), y0 = SLOT_Y0(i);
      rr(ctx, x0, y0 + 4, SLOT.w, SLOT.h, 10);
      ctx.fillStyle = darken(c.bgSurface, 0.35);
      ctx.fill();
      rr(ctx, x0, y0, SLOT.w, SLOT.h, 10);
      ctx.fillStyle = id ? mix(c.bgSurface, c.accent, 0.18) : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.9);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = id ? c.accent : c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), x0 + 14, y0 + 20);
      if (!id) {
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(x0 + 56, y0 + 42, 17, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.stroke, 0.85);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      } else {
        drawBall(ctx, c, id, x0 + 56, y0 + 42, 1, { t, s: 0.78 });
        pill(ctx, c, SUBS[id].tag, x0 + 168, y0 + 22, { bg: subColor(c, id), size: 14, align: 'right' });
        const mk = this._foundT >= 0 ? popAt(this._foundT, 0.25 + i * 0.09) : null;
        if (mk) pill(ctx, c, MARK[id], x0 + 168, y0 + 54, { bg: FAST.includes(id) ? c.good : c.labelMuted, size: 14, align: 'right', ...mk });
      }
    }

    if (this._shake) pill(ctx, c, 'not that order', g.cx, 202, { bg: c.bad, size: 14 });
    if (this._foundT >= 0) {
      const q2 = popAt(this._foundT, 1.0);
      if (q2) pill(ctx, c, 'fast: small and uncharged', 232, 490, { bg: c.good, size: 15, ...q2 });
      const q3 = popAt(this._foundT, 1.5);
      if (q3) pill(ctx, c, 'stopped: charged or big', 468, 490, { bg: c.warning, size: 15, ...q3 });
    }
  }
}

function resultOf(c, id) {
  const s = SUBS[id];
  if (!s.fits) return { text: `${s.tag}: ${s.word}`, bg: c.bad };
  return { text: `${s.tag}: ${s.word}`, bg: s.word === 'crossed' ? c.good : c.warning };
}
