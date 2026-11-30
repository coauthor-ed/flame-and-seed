/**
 * SpoolItScene - blk-l06-01-03-s02 (observe). Ajji's two metres of thread:
 * wind it onto the protein spools, coil the string, fold the rope into loops
 * that fit the nucleus, then pull one marked region back out and read it while
 * every other part stays packed.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens    - the thread is the double helix at true width; the spools are
 *               real proteins; only three levels of coiling; the map is real.
 *   1 Wind    - wind onto spools, 150 letters each, touching. Read the length.
 *   2 Coil    - coil the string of spools into a thicker rope. Read the length.
 *   3 Fold    - fold the rope back and forth. Read. Does it fit?
 *   4 Unwind  - find one region on the map and unwind just that part.
 *
 * Canvas: the thread wrapping, coiling and folding is continuous motion, and
 * the beat-4 strand has to be a drawn helix. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, ellipse, mix, alpha, drawWall, outBack,
} from '../shared/StoryKit.js';
import {
  LEVELS, REGIONS, SPOOL_CHIP, ROOM_UM, THREAD_M,
  weavePath, drawHelix, drawSpool, drawFoldedBody, serpentine,
  drawNucleusInside, drawNucleusRim, drawGenomeMap, regionHit, drawReadings,
  Packing,
} from './SpoolItKit.js';

const S_LENS = 0, S_WIND = 1, S_COIL = 2, S_FOLD = 3, S_UNWIND = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_WIND, dwellMs: null }],
  [{ idx: S_COIL, dwellMs: null }],
  [{ idx: S_FOLD, dwellMs: null }],
  [{ idx: S_UNWIND, dwellMs: null }],
];

const CYT = { x: 14, y: 36, w: 652, h: 364 };
const NUC = { x: 516, y: 150, r: 104 };
const CARD = { x: 26, y: 46, w: 324, h: 204 };
const BAND_Y = 300;
const SPOOLS = 9, SLOT0 = 32, SLOT_STEP = 38, SPOOL_R = 18;
const ROPE = { x: 188, y: 304, step: 34 };
const PACK_AT = { x: 188, y: 300, w: 124, h: 104 };
const IN_BODY = { x: 516, y: 150, w: 84, h: 96 };
const MAP = { x: 20, y: 404, w: 640, h: 112 };
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** The loose thread: a gentle weave running off the left edge. */
function thread(xEnd) {
  return weavePath(-26, BAND_Y, xEnd, BAND_Y, 60, { amp: 20, waves: 4 });
}

export class SpoolItScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;     // the learner taps regions on the map
  static ARIA_LABEL =
    'Two metres of thread packed into a nucleus five micrometres across. Wound onto the protein spools it is 0.20 ' +
    'metres, ten times shorter; coiled into a rope it is 0.02 metres, ten times shorter again; folded into loops ' +
    'it fits inside the nucleus with room to spare. Tapping a region on the map unwinds only that stretch: it ' +
    'comes out as a readable double helix and every other part stays packed.';

  static CONTROLS = [
    { type: 'button', id: 'wind', label: 'Wind on spools' },
    { type: 'button', id: 'coil', label: 'Coil the rope' },
    { type: 'button', id: 'fold', label: 'Fold into loops' },
    { type: 'button', id: 'unwind', label: 'Unwind a region' },
    { type: 'button', id: 'reset', label: 'Start again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._pack = new Packing();
    this._mapBoxes = [];
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.save();
          g.translate(x, y);
          g.scale(0.34, 0.34);
          drawHelix(g, c, weavePath(-15, 0, 15, 0, 20, { amp: 6, waves: 2 }), { half: 7, w: 4, rungEvery: 2 });
          g.restore();
        },
        text: 'the thread is the double helix', sub: '2 nm wide, at true scale',
      },
      {
        icon: (g, x, y) => drawSpool(g, c, x, y, 11, 0, {}),
        text: 'the spools are real proteins', sub: '150 letters wound on each',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 11, 0, Math.PI * 2);
          g.strokeStyle = c.labelMuted;
          g.lineWidth = 3;
          g.stroke();
        },
        text: 'three levels of coiling only', sub: 'the map panel is a real genome',
      },
    ];
  }

  enter(stage) {
    // Each beat starts from the state the slide has already described, so a beat
    // mounted on its own (a resumed lesson) still shows the right thing.
    this._pack.reset(Math.max(0, Math.min(3, stage - 1)));
    this._mapBoxes = [];
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'reset') return false;
    if (id === 'wind') return this.stage !== S_WIND;
    if (id === 'coil') return this.stage !== S_COIL;
    if (id === 'fold') return this.stage !== S_FOLD;
    if (id === 'unwind') return this.stage !== S_UNWIND;
    return true;
  }

  isControlDisabled() { return this._pack.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'wind' || id === 'coil' || id === 'fold') this._pack.go();
    else if (id === 'unwind') this._pack.unwind(this._pack.unwound || REGIONS[1].key);
    else if (id === 'reset') this._pack.reset(Math.max(0, this.stage - 1));
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_UNWIND || this._pack.busy || this._pack.level < 3) return;
    const hit = regionHit(this._mapBoxes, p);
    if (hit && this._pack.unwind(hit.key)) this.requestUiUpdate?.();
  }

  update(d) {
    const ev = this._pack.step(d);
    if (ev === 'level' && this._pack.level === 3) this.celebrate(NUC.x, NUC.y + 20, 30);
    if (ev === 'unwound' && !this._pack.found) {
      this._pack.found = true;
      this.celebrate(NUC.x, NUC.y - 40, 20);
    }
  }

  busy() { return this._pack.busy; }

  // -- drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    const p = this._pack;
    const packed = !p.moving && p.level >= 3;
    drawWall(ctx, c);
    this._cytoplasm(ctx, c, t);
    drawNucleusInside(ctx, c, NUC.x, NUC.y, NUC.r, { t });
    this._work(ctx, c, t);
    if (packed) this._packed(ctx, c, t);
    drawNucleusRim(ctx, c, NUC.x, NUC.y, NUC.r, { t, dashed: !packed });
    this._readings(ctx, c);
    this._map(ctx, c);
    if (this.stage === S_LENS) return;
    pill(ctx, c, p.moving ? 'packing' : LEVELS[p.level].name, 26, 22, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, SPOOL_CHIP, 654, 22, { bg: c.labelMuted, size: 14, align: 'right' });
    this._room(ctx, c);
    this._hint(ctx, c, t);
  }

  /** The cell we are looking into: a soft field, drifting dots, a membrane. */
  _cytoplasm(ctx, c, t) {
    rr(ctx, CYT.x, CYT.y, CYT.w, CYT.h, 26);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.14);
    ctx.fill();
    rr(ctx, CYT.x, CYT.y, CYT.w, CYT.h, 26);
    ctx.strokeStyle = alpha(c.s1, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 26; i++) {
      const x = CYT.x + 26 + ((i * 101) % (CYT.w - 52));
      const y = CYT.y + 24 + ((i * 67) % (CYT.h - 48)) + Math.sin(t * 0.5 + i * 1.7) * 4;
      const r = 3 + (i % 3);
      ellipse(ctx, x, y, r, r * 0.86);
      ctx.fillStyle = alpha(mix(c.s1, c.s7, (i % 2) ? 0.55 : 0), 0.3);
      ctx.fill();
    }
  }

  _readings(ctx, c) {
    const p = this._pack;
    const names = ['loose thread', 'wound on spools', 'coiled into a rope', 'looped in the nucleus'];
    const vals = ['2.00 m', '0.20 m', '2 cm', 'fits'];
    const rows = names.map((t, i) => {
      let state = 'todo';
      if (i < p.level) state = 'done';
      else if (i === p.level) state = p.moving && p.level < 3 ? 'working' : 'now';
      else if (p.moving && i === p.level + 1) state = 'working';
      return { t, v: vals[i], state };
    });
    const L = p.level;
    drawReadings(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, {
      val: L === 3 ? 'fits' : vals[L],
      fits: L === 3 ? true : L === 2 ? false : null,
      rows,
      pop: p.settle >= 0 && p.settle < 0.4 ? 1 + 0.2 * (1 - p.settle / 0.4) : 1,
    });
  }

  /** The work band on the left, and the trip of the body into the nucleus. */
  _work(ctx, c, t) {
    const p = this._pack;
    const L = p.moving ? p.level + 1 : p.level;
    if (L === 0) {
      drawHelix(ctx, c, thread(360), { half: 14, w: 5, bases: true, rungEvery: 3 });
      pill(ctx, c, `${THREAD_M} m of thread \u00b7 runs off the page`, 30, 380, { bg: c.s1, size: 15, align: 'left' });
    } else if (L === 1) this._winding(ctx, c, t);
    else if (L === 2) this._rope(ctx, c, t);
    else this._folding(ctx, c, t);
  }

  /** Chips chained by their measured width, so any length of text still fits. */
  _chips(ctx, c, y, parts) {
    let x = 30;
    for (const [text, col] of parts) {
      const box = pill(ctx, c, text, x, y, { bg: col, size: 15, align: 'left' });
      x = box.x0 + box.w + 10;
    }
  }

  /** Level 0 -> 1: the spools come along the thread and the thread wraps on. */
  _winding(ctx, c, t) {
    const p = this._pack;
    const e = p.moving ? outBack(p.p) : 1;
    const last = SLOT0 + (SPOOLS - 1) * SLOT_STEP + SPOOL_R;
    const front = p.moving ? SLOT0 - 46 + e * (last - SLOT0 + 46) : last;
    drawHelix(ctx, c, thread(front), { half: 13, w: 5, bases: true, rungEvery: 3 });
    for (let i = 0; i < SPOOLS; i++) {
      const sx = SLOT0 + i * SLOT_STEP;
      if (sx > front + SPOOL_R) break;
      const wrap = clamp01((front - sx) / SLOT_STEP);
      drawSpool(ctx, c, sx, BAND_Y, SPOOL_R * (0.78 + 0.22 * wrap), t, {
        face: i === 2 || i === 6, mood: wrap < 0.7 ? 'oops' : null,
      });
    }
    if (p.level >= 1) this._chips(ctx, c, 380, [['150 letters per spool', c.s5], [LEVELS[1].chip, c.warning]]);
  }

  /** Level 2: the string of spools wound into a thicker rope, 3 spools wide. */
  _rope(ctx, c, t, fade = 1) {
    const p = this._pack;
    const e = p.moving ? outBack(p.p) : 1;
    const path = serpentine(ROPE.x, ROPE.y, 3, 3, ROPE.step);
    ctx.save();
    ctx.globalAlpha *= fade;
    if (p.moving || p.level >= 2) {
      drawHelix(ctx, c, path, { half: 6 * e, w: 4, turn: 0.34, rungEvery: 0, colA: c.s1, colB: c.s4 });
    }
    for (let i = 0; i < SPOOLS; i++) {
      const b = path[Math.round((i / (SPOOLS - 1)) * (path.length - 1))];
      const sx = SLOT0 + i * SLOT_STEP;
      const x = sx + (b.x - sx) * e;
      const y = BAND_Y + (b.y - BAND_Y) * e;
      drawSpool(ctx, c, x, y, SPOOL_R * (1 - 0.1 * e), t, { face: i === 2 || i === 6 });
    }
    ctx.restore();
    if (p.level >= 2 && fade > 0.5) {
      this._chips(ctx, c, 380, [['a rope, 3 spools wide', c.s5], [LEVELS[2].chip, c.warning]]);
    }
  }

  /** Level 3: the rope folded into a body, which then goes into the nucleus. */
  _folding(ctx, c, t) {
    const p = this._pack;
    if (!p.moving) {
      // The rope stays on the bench, faint: it is the same 2 m, now folded up.
      const path = serpentine(ROPE.x, ROPE.y, 3, 3, ROPE.step);
      drawHelix(ctx, c, path, { half: 6, w: 4, turn: 0.34, rungEvery: 0, colA: c.s1, colB: c.s4 });
      for (let i = 0; i < SPOOLS; i++) {
        const b = path[Math.round((i / (SPOOLS - 1)) * (path.length - 1))];
        drawSpool(ctx, c, b.x, b.y, SPOOL_R * 0.9, t, { face: i === 4, alpha: 0.3 });
      }
      this._chips(ctx, c, 380, [['the same 2 m, folded up', c.labelMuted]]);
      return;
    }
    const go = clamp01((outBack(p.p) - 0.3) / 0.7);
    this._rope(ctx, c, t, 1 - go);
    if (go < 0.98) return;
    drawFoldedBody(
      ctx, c,
      PACK_AT.x + (IN_BODY.x - PACK_AT.x) * go,
      PACK_AT.y + (IN_BODY.y - PACK_AT.y) * go,
      PACK_AT.w + (IN_BODY.w - PACK_AT.w) * go,
      PACK_AT.h + (IN_BODY.h - PACK_AT.h) * go, t,
    );
  }

  /** The body where it lives once packed, with any region pulled out to read. */
  _packed(ctx, c, t) {
    const p = this._pack;
    if (!p.unwound) { drawFoldedBody(ctx, c, IN_BODY.x, IN_BODY.y, IN_BODY.w, IN_BODY.h, t); return; }
    const closing = p.uwMoving && p.prev ? clamp01(1 - p.uw * 2) : 0;
    const opening = p.uwMoving ? clamp01(p.uw * 2 - 1) : 1;
    const k = opening * (1 - closing);
    if (k < 0.03) { drawFoldedBody(ctx, c, IN_BODY.x, IN_BODY.y, IN_BODY.w, IN_BODY.h, t); return; }
    const rg = REGIONS.find((r) => r.key === p.unwound) || REGIONS[1];
    drawFoldedBody(ctx, c, IN_BODY.x, IN_BODY.y + 36 * k, IN_BODY.w * (1 - 0.31 * k), IN_BODY.h * (1 - 0.31 * k), t);
    drawHelix(ctx, c, weavePath(NUC.x - 78, NUC.y - 34 + 20 * k, NUC.x + 78, NUC.y - 34 + 20 * k, 40, { amp: 17 * k, waves: 2.4 }), {
      half: 2 + 9 * k, w: 5, bases: true, rungEvery: 3,
    });
    pill(ctx, c, `${rg.name} \u00b7 unwound`, NUC.x, NUC.y - 80, { bg: c[rg.col], size: 15, alpha: k });
  }

  _room(ctx, c) {
    const p = this._pack;
    const inIt = p.moving ? p.level >= 2 : p.level >= 3;
    pill(ctx, c, inIt ? `the room \u00b7 ${ROOM_UM} \u00b5m` : `the room \u00b7 ${ROOM_UM} \u00b5m, empty`, NUC.x, 232, {
      bg: inIt ? c.good : c.labelMuted, size: 15,
    });
  }

  _map(ctx, c) {
    const p = this._pack;
    this._mapBoxes = drawGenomeMap(ctx, c, MAP.x, MAP.y, MAP.w, MAP.h, {
      active: p.unwound,
      sub: p.level >= 3 ? '6 billion letters' : '2 m of thread, 2 nm wide',
    });
  }

  /** The beat's own call to action, and the tick that replaces it. */
  _hint(ctx, c, t) {
    const p = this._pack;
    const st = this.stage;
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    const tick = (text, col) => {
      const q = popAt(this.age, 0.25);
      if (q) pill(ctx, c, text, NUC.x, 300, { bg: col, size: 15, ...q });
    };
    if (st === S_WIND && p.level === 0 && !p.moving) return pill(ctx, c, 'wind it on the spools', NUC.x, 300, pulse);
    if (st === S_WIND && p.level >= 1) return tick('wound on spools', c.good);
    if (st === S_COIL && p.level === 1 && !p.moving) return pill(ctx, c, 'coil the string', NUC.x, 300, pulse);
    if (st === S_COIL && p.level >= 2) return tick('coiled into a rope', c.good);
    if (st === S_FOLD && p.level === 2 && !p.moving) return pill(ctx, c, 'fold it into loops', NUC.x, 300, pulse);
    if (st === S_FOLD && p.level >= 3) return tick('it fits, with room to spare', c.good);
    if (st !== S_UNWIND) return undefined;
    if (p.level < 3) return pill(ctx, c, 'not packed yet', NUC.x, 300, { bg: c.warning, size: 15 });
    if (!p.unwound) return pill(ctx, c, 'tap a region on the map', NUC.x, 300, pulse);
    return tick('the rest stays packed', c.good);
  }
}
