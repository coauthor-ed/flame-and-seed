/**
 * LatticeGrowerScene - blk-l02-01-02-s02 (observe). Grow a layer of rock salt
 * ion by ion: drop a sodium, drop a chloride beside it, and the board throws
 * out anything that puts two charges of the same sign side by side. When the
 * square of 25 is full, turn the board, build the layers up, and look at the
 * cube you have made.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens  - ions are two sizes and two colours; the board is one slice; a real
 *             crystal has no edges.
 *   1 Drop  - tap an ion, tap a socket. Two ions are there, one of each.
 *   2 Rule  - keep dropping. The board refuses the ones that do not fit; the
 *             tally on the right says how many went in and how many were thrown off.
 *   3 Grow  - finish the square, turn the board, build the next layer up, and
 *             the five layers come out as a cube.
 *
 * Canvas: ions fly in and are flung off, layers grow in a wave, the block turns.
 * Labels are chips and a tally; the why stays in the slide markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, mix, darken, lighten, drawWall, drawShelf, ellipse,
} from '../shared/StoryKit.js';
import {
  Grower, IONS, LAYERS, ionCol, drawIon, drawBlock, drawCage, drawTray, drawSaucer, drawRunLog, ORIGIN,
} from './LatticeKit.js';

const TAU = Math.PI * 2;
const S_LENS = 0, S_DROP = 1, S_RULE = 2, S_GROW = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_DROP, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_GROW, dwellMs: null }],
];

// Left of the counter: the block, the tally over it and the layer pips.
// Right of the counter: Ajji's saucer, the two verdicts, the ion trays, the hints.
const LOG_X = 140, LOG_W = 300;
const TRAY = { na: { x: 490, y: 330 }, cl: { x: 615, y: 330 } };
const SLOT_OK = 214, SLOT_NO = 246, HINT_1 = 424, HINT_2 = 456;
const CHIP_S = 1.8;              // how long a snap-in / throw-off chip stays up

export class LatticeGrowerScene extends StoryScene {
  static CONTINUOUS = false;    // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Grow a cube of rock salt on a 5 by 5 board. Tap a sodium ion and a socket, ' +
    'then a chloride ion beside it, and the two snap in. Drop a sodium next to a ' +
    'sodium and the board flings it off, because two charges of the same sign ' +
    'will not sit together. Keep going until the square of 25 is full, turn the ' +
    'board, and build the layers up one at a time: five layers of 25 make a cube ' +
    'of 125 ions, each held by six of the opposite kind.';

  static CONTROLS = [
    { type: 'select', id: 'ion', label: 'Drop:', options: [
      { value: 'na', label: 'sodium' }, { value: 'cl', label: 'chloride' },
    ] },
    { type: 'button', id: 'layer', label: 'Build the next layer up' },
    { type: 'button', id: 'turn', label: 'Turn the board' },
    { type: 'button', id: 'clear', label: 'Clear the board' },
  ];

  constructor(container, config) {
    super(container, config);
    this._g = new Grower();
    this._kind = 'na';
    this._okAt = -1;
    this._noAt = -1;
    this._foundAt = -1;
    this._wonAt = -1;
    this._hover = null;
    this._hoverKey = '';
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 9, y - 2, 6, 0, TAU); g.fillStyle = c.s5; g.fill();
        g.beginPath(); g.arc(x + 8, y + 2, 10, 0, TAU); g.fillStyle = c.s3; g.fill();
      }, text: 'ions: two sizes, two colours', sub: 'real ions are not balls' },
      { icon: (g, x, y) => {
        g.beginPath();
        g.moveTo(x, y - 15); g.lineTo(x + 13, y - 4); g.lineTo(x, y + 7); g.lineTo(x - 13, y - 4);
        g.closePath(); g.fillStyle = lighten(c.labelMuted, 0.6); g.fill();
      }, text: 'the pattern is a cube', sub: 'so the grains come out cubes' },
      { icon: (g, x, y) => {
        rr(g, x - 16, y - 11, 32, 22, 5);
        g.strokeStyle = c.accent; g.lineWidth = 2.5; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]);
      }, text: 'the board is one slice', sub: 'inside a crystal there are no edges' },
    ];
  }

  enter() {
    this._g.reset();
    this._kind = 'na';
    this._okAt = -1;
    this._noAt = -1;
    this._foundAt = -1;
    this._wonAt = -1;
    this._hover = null;
    this._hoverKey = '';
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if ((id === 'layer' || id === 'turn') && this.stage !== S_GROW) return true;
    return false;
  }

  isControlDisabled(id) {
    if (this.busy()) return true;
    return id === 'layer' && this._g.finished;
  }

  getControlValue(id) { return id === 'ion' ? this._kind : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'ion' && IONS[value]) this._kind = value;
    else if (id === 'layer') this._layerUp();
    else if (id === 'turn') this._g.turn();
    else if (id === 'clear') { this._g.reset(); this._okAt = -1; this._noAt = -1; }
    this.requestUiUpdate?.();
  }

  _layerUp() {
    if (!this._g.raiseLayer()) return;
    this.requestUiUpdate?.();
  }

  // -- Pointer: the two trays and the board ------------------------------------

  _trayHit(p) {
    for (const kind of ['na', 'cl']) {
      if (Math.hypot(p.x - TRAY[kind].x, p.y - (TRAY[kind].y - 14)) < 54) return kind;
    }
    return null;
  }

  pointerMove(p) {
    if (this.stage === S_LENS || this.busy() || this._g.finished) return false;
    const hit = this._g.block.hit(p, this._g.buildZ, this._g.yaw, 34);
    const key = hit ? `${hit.x},${hit.y}` : '';
    if (key !== this._hoverKey) { this._hoverKey = key; this._hover = hit; }
    return false;
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this.busy()) return;
    const tray = this._trayHit(p);
    if (tray) { this._kind = tray; this.requestUiUpdate?.(); return; }
    if (this._g.finished) return;
    const hit = this._g.block.hit(p, this._g.buildZ, this._g.yaw, 34);
    if (!hit) return;
    const from = { x: TRAY[this._kind].x, y: TRAY[this._kind].y - 30 };
    const res = this._g.drop(hit.x, hit.y, this._kind, from);
    if (res === 'ok') this._okAt = this.clock;
    else if (res === 'like') this._noAt = this.clock;
    this._hover = null;
    this._hoverKey = '';
    this.requestUiUpdate?.();
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    this._g.step(d);
    if (this._okAt >= 0 && this._noAt >= 0 && this._foundAt < 0) this._foundAt = this.clock;
    if (this._g.finished && this._wonAt < 0) {
      this._wonAt = this.clock;
      this.celebrate(ORIGIN.x, ORIGIN.y - 70, 34);
    }
  }

  busy() { return this._g.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const g = this._g;
    drawShelf(ctx, c, 16, 430, 150);
    drawRunLog(ctx, c, LOG_X, 50, LOG_W, 'your board', [
      { text: 'snapped in', n: g.snapped },
      { text: 'thrown off', n: g.rejected },
      { text: 'ions', n: g.shown.na + g.shown.cl },
    ]);
    pill(ctx, c, 'layers up', 120, 178, { bg: c.labelMuted, size: 14 });
    for (let i = 0; i < LAYERS; i++) {
      const on = i < g.shown.layers;
      const x = 218 + i * 36, y = 178;
      rr(ctx, x, y, 26, 11, 5);
      ctx.fillStyle = on ? c.s3 : mix(c.bgSurface, c.labelMuted, 0.35); ctx.fill();
      if (on) { rr(ctx, x, y, 26, 5, 3); ctx.fillStyle = lighten(c.s3, 0.5); ctx.fill(); }
    }
    // The block on its base plate, on the counter.
    ellipse(ctx, ORIGIN.x, 450, 104, 15);
    ctx.fillStyle = darken(c.bgSurface, 0.3); ctx.fill();
    ellipse(ctx, ORIGIN.x, 446, 104, 15);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.3); ctx.fill();
    ellipse(ctx, ORIGIN.x, 442, 88, 9);
    ctx.fillStyle = mix(c.bgSurface, c.glass, 0.5); ctx.fill();
    if (!g.finished) drawCage(ctx, c, g.block, t, { yaw: g.yaw });
    drawBlock(ctx, c, g.block, t, { yaw: g.yaw, socketsZ: g.buildZ, hot: this._hover });
    for (const f of g.flyers) {
      const p = g.flyerPoint(f);
      if (p.a <= 0) continue;
      drawIon(ctx, c, f.kind, p.x, p.y, IONS[f.kind].r, t, { alpha: p.a, mood: p.wince ? 'wince' : 'calm' });
    }
    drawShelf(ctx, c, 16, 430, 460);
    this._drawColumn(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._drawChips(ctx, c, t);
  }

  /** Ajji's saucer and the two trays of ions, down the right of the counter. */
  _drawColumn(ctx, c, t) {
    drawSaucer(ctx, c, 553, 110, 0.85, { n: 9, s: 7 });
    pill(ctx, c, 'tiny cubes', 553, 160, { bg: c.labelMuted, size: 14 });
    drawShelf(ctx, c, 452, 654, 348);
    for (const kind of ['na', 'cl']) {
      const on = this._kind === kind;
      drawTray(ctx, c, TRAY[kind].x, TRAY[kind].y, kind, { on, t });
      pill(ctx, c, IONS[kind].name, TRAY[kind].x, 380, { bg: on ? ionCol(c, kind) : c.labelMuted, size: 14 });
    }
  }

  _drawChips(ctx, c, t) {
    const g = this._g;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    const okAge = this._okAt >= 0 ? this.clock - this._okAt : -1;
    const noAge = this._noAt >= 0 ? this.clock - this._noAt : -1;
    // Two fixed slots, so the two verdicts can never sit on top of each other.
    if (okAge >= 0 && okAge < CHIP_S) {
      const q = popAt(okAge, 0);
      if (q) pill(ctx, c, 'snaps in', 553, SLOT_OK, { bg: c.good, size: 15, ...q });
    }
    if (noAge >= 0 && noAge < CHIP_S) {
      const q = popAt(noAge, 0);
      if (q) pill(ctx, c, 'thrown off', 553, SLOT_NO, { bg: c.bad, size: 15, ...q });
    }
    if (this.stage === S_DROP) {
      pill(ctx, c, 'tap an ion', 553, HINT_1, { bg: c.accent, size: 15, ...pulse });
      pill(ctx, c, 'then a socket', 553, HINT_2, { bg: c.accent, size: 15, ...pulse });
    }
    if (this.stage === S_RULE) {
      if (this._foundAt < 0) {
        pill(ctx, c, 'try the same kind', 553, HINT_1, { bg: c.accent, size: 15, ...pulse });
      } else {
        const q = popAt(this.clock - this._foundAt, 0);
        if (q) pill(ctx, c, 'likes repel', 553, HINT_1, { bg: c.warning, size: 15, ...q });
        pill(ctx, c, 'one of each', 553, HINT_2, { bg: c.good, size: 15 });
      }
    }
    if (this.stage === S_GROW) {
      if (this._wonAt >= 0) {
        const q = popAt(this.clock - this._wonAt, 0.1);
        if (q) pill(ctx, c, 'a cube, like a grain of salt', 553, HINT_1, { bg: c.good, size: 15, ...q });
        pill(ctx, c, '125 ions', 553, HINT_2, { bg: c.s3, size: 15 });
      } else if (g.shown.layers === 0) {
        pill(ctx, c, 'fill the square', 553, HINT_1, { bg: c.accent, size: 15, ...pulse });
        pill(ctx, c, 'then build it up', 553, HINT_2, { bg: c.labelMuted, size: 14 });
      } else {
        const q = popAt(this.age, 0.3);
        if (q) pill(ctx, c, `${g.shown.layers} of ${LAYERS} layers`, 553, HINT_1, { bg: c.s3, size: 15, ...q });
        pill(ctx, c, 'turn the board', 553, HINT_2, { bg: c.accent, size: 15, ...pulse });
      }
    }
  }
}
