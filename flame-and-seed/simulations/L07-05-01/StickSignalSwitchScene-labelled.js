/**
 * StickSignalSwitchScene-labelled - blk-l07-05-01-s04 (explain). One beat per
 * paragraph: the clump, then the clump that warns itself, then the body with
 * its three kinds of cell, then where multicellularity came from, then what a
 * body is. Every part the paragraph names is tagged on the drawing, and
 * "Watch it again" replays the moment that beat is about.
 *
 * Beats (splitSteps counts 5):
 *   0 Clump   - stick alone. Tagged: a clump, every cell does every job, the
 *               core starved by the surface rule, no whole response.
 *   1 Warn    - stick and signal. A dry edge sends a warning across; the tag
 *               says how long it took. Still every cell does everything.
 *   2 Jobs    - all three. Three tags with leaders: surface makes the coat,
 *               inside stores, base grips the soil.
 *   3 Origins - plants, animals, fungi and seaweed each did it on their own.
 *   4 Body    - the three dials lit, and what they add up to.
 *
 * Canvas: the cells pack, the warning ring crosses, the caterpillar bites and
 * the tip regrows. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, mix, font } from '../shared/StoryKit.js';
import {
  Colony, PANEL, COL_X, GROUND, BODY_H, BALL_R, MOONG,
  drawVerandah, drawMoong, drawScalePair, drawPanelCard, drawLineageMark, tagTo,
} from './StickSignalSwitchKit.js';

const S_CLUMP = 0, S_WARN = 1, S_JOBS = 2, S_ORIGINS = 3, S_BODY = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_CLUMP, dwellMs: null }],
  [{ idx: S_WARN, dwellMs: null }],
  [{ idx: S_JOBS, dwellMs: null }],
  [{ idx: S_ORIGINS, dwellMs: null }],
  [{ idx: S_BODY, dwellMs: null }],
];
const POWERS = {
  [S_CLUMP]: { stick: true, signal: false, switches: false },
  [S_WARN]: { stick: true, signal: true, switches: false },
  [S_JOBS]: { stick: true, signal: true, switches: true },
  [S_ORIGINS]: { stick: true, signal: true, switches: true },
  [S_BODY]: { stick: true, signal: true, switches: true },
};
const LINEAGES = [
  { id: 'plant', text: 'plants' }, { id: 'animal', text: 'animals' },
  { id: 'fungus', text: 'fungi' }, { id: 'seaweed', text: 'seaweed' },
];

export class StickSignalSwitchSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The same colony, one paragraph at a time. Stick alone makes a clump of identical cells, one millimetre across, ' +
    'whose core is starved because only the surface gets anything. Adding signal lets a drying edge warn the far ' +
    'side in about two seconds, but the clump is no bigger. Adding different switches grows a body twelve ' +
    'millimetres tall: coat cells at the surface, store cells inside, grip cells at the base. Plants, animals, ' +
    'fungi and seaweed each built such a body on their own. All three abilities together are what a body is.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Watch it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._colony = new Colony();
    this._verdict = null;
    this._verdictAge = -1;
    this._cheered = false;
  }

  enter(stage) {
    this._colony.reset(POWERS[stage]);
    this._verdict = null;
    this._verdictAge = -1;
    this._cheered = false;
  }

  isControlHidden() { return this.stage === S_ORIGINS || this.stage === S_BODY; }
  isControlDisabled() { return this._colony.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') this._colony.startTest(this.stage === S_JOBS || this.stage === S_BODY ? 'cat' : 'dry');
    this.requestUiUpdate?.();
  }

  busy() { return this._colony.busy; }

  update(d) {
    const ev = this._colony.step(d);
    if (ev === 'dry:warn') {
      this._verdict = this._colony.signal
        ? { text: 'far side warned in 2 s', bg: 'good' }
        : { text: 'nothing crossed', bg: 'bad' };
      this._verdictAge = 0;
    } else if (ev === 'dry:end') {
      this._verdict = this._colony.switches
        ? { text: 'the coat holds', bg: 'good' }
        : { text: 'the core is dead', bg: 'bad' };
      this._verdictAge = 0;
      if (this._colony.switches) this._cheer(GROUND - BODY_H * 0.5);
    } else if (ev === 'cat:bite') {
      this._verdict = this._colony.switches
        ? { text: 'the coat holds it off', bg: 'good' }
        : { text: 'the edge is chewed', bg: 'bad' };
      this._verdictAge = 0;
    } else if (ev === 'cat:end') {
      this._verdict = this._colony.switches
        ? { text: 'the tip regrew it', bg: 'good' }
        : { text: 'no new growth', bg: 'bad' };
      this._verdictAge = 0;
      if (this._colony.switches) this._cheer(GROUND - BODY_H - 20);
    }
    // beat 3's word is the find, so it gets its own moment
    if (this.stage === S_ORIGINS && !this._cheered && this.age > 0.6) this._cheer(200);
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  /** One celebration per stage, at the point the paragraph's idea lands. */
  _cheer(y) {
    if (this._cheered) return;
    this._cheered = true;
    this.celebrate(COL_X, y, 24);
  }

  // -- Draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    const k = this._colony;
    drawVerandah(ctx, c, t, { sun: k.test?.kind === 'dry' ? 1 : k.dryK });
    drawMoong(ctx, c, MOONG.x, GROUND - 4, MOONG.s, t);
    if (this.stage < S_ORIGINS) drawScalePair(ctx, c, t);
    k.draw(ctx, c, t);
    if (this.stage === S_ORIGINS) { this._drawOrigins(ctx, c, t); return; }
    if (this.stage === S_BODY) { this._drawBody(ctx, c, t); return; }
    if (this.stage === S_CLUMP) this._drawClumpTags(ctx, c, t);
    else if (this.stage === S_WARN) this._drawWarnTags(ctx, c, t);
    else this._drawJobTags(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  _drawClumpTags(ctx, c, t) {
    const a = this.age;
    const y = GROUND - BALL_R;
    const n = popAt(a, 0.2);
    if (n) pill(ctx, c, 'a clump', COL_X, 250, { bg: c.s2, size: 16, ...n });
    tagTo(ctx, c, { text: 'every cell: every job', bg: c.mold }, 300, 320, COL_X + BALL_R * 0.55, y - 4, a, 0.5, c.mold);
    tagTo(ctx, c, { text: 'starved inside', bg: c.labelMuted }, 302, 388, COL_X - 6, y + 2, a, 0.8, c.labelMuted);
    const p = popAt(a, 1.1);
    if (p) pill(ctx, c, 'no whole response', 226, 462, { bg: c.bad, size: 15, ...p });
  }

  _drawWarnTags(ctx, c, t) {
    const a = this.age;
    const y = GROUND - BALL_R;
    const n = popAt(a, 0.2);
    if (n) pill(ctx, c, 'a clump again', COL_X, 250, { bg: c.s2, size: 16, ...n });
    tagTo(ctx, c, { text: 'this edge dries', bg: c.warning }, 300, 320, COL_X - BALL_R * 0.6, y - 6, a, 0.5, c.warning);
    tagTo(ctx, c, { text: 'this edge is told', bg: c.accent }, 300, 388, COL_X + BALL_R * 0.6, y, a, 0.8, c.accent);
    const p = popAt(a, 1.1);
    if (p) pill(ctx, c, 'still every cell does everything', 226, 462, { bg: c.s2, size: 15, ...p });
  }

  _drawJobTags(ctx, c, t) {
    const a = this.age;
    const coat = c.s3, store = c.s2, grip = c.s5;
    tagTo(ctx, c, { text: 'surface: coat', bg: coat }, 306, 250, COL_X + 34, GROUND - BODY_H * 0.7, a, 0.25, coat);
    tagTo(ctx, c, { text: 'inside: store', bg: store }, 306, 330, COL_X, GROUND - BODY_H * 0.45, a, 0.55, store);
    tagTo(ctx, c, { text: 'base: grip', bg: grip }, 306, 402, COL_X - 4, GROUND - 13, a, 0.85, grip);
    const p = popAt(a, 1.2);
    if (p) pill(ctx, c, 'each cell does one thing well', 226, 462, { bg: c.good, size: 15, ...p });
  }

  /** Beat 3: four separate origins, one mark each. */
  _drawOrigins(ctx, c, t) {
    const x = PANEL.x, w = PANEL.w;
    const a = this.age;
    drawPanelCard(ctx, c, x, 56, w, 272, 'each one on its own');
    LINEAGES.forEach((l, i) => {
      const gx = x + 14 + (i % 2) * 100, gy = 108 + Math.floor(i / 2) * 112;
      const p = popAt(a, 0.2 + i * 0.18);
      rr(ctx, gx, gy, 88, 96, 10);
      ctx.fillStyle = mix(c.bgSurface, c.s5, 0.16);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      drawLineageMark(ctx, c, l.id, gx + 44, gy + 40, 1.25, t);
      pill(ctx, c, l.text, gx + 44, gy + 78, { bg: c.s5, size: 14, ...(p || {}) });
    });
    drawPanelCard(ctx, c, x, 338, w, 132, 'where they came from');
    const rows = [
      ['stick', 'stays put'], ['signal', 'warns'], ['switches', 'chooses'],
    ];
    rows.forEach(([k2, v], i) => {
      const p = popAt(a, 1.0 + i * 0.2);
      pill(ctx, c, k2, x + 12, 372 + i * 30, { bg: c.s3, size: 14, align: 'left', ...(p || {}) });
      pill(ctx, c, v, x + w - 12, 372 + i * 30, { bg: c.accent, size: 15, align: 'right' });
    });
    const word = popAt(a, 0.5);
    // the word the paragraph defines, above the body rather than over it
    if (word) pill(ctx, c, 'multicellular', 226, 156, { bg: c.good, size: 20, display: true, ...word });
    this._foot(ctx, c, t, 'four times over, the same three', 226, 494, c.s5);
  }

  /** Beat 4: the three dials, lit, and what they add up to. */
  _drawBody(ctx, c, t) {
    const x = PANEL.x, w = PANEL.w;
    const a = this.age;
    const rows = [
      ['stick', c.mold], ['signal', c.accent], ['switches', c.s3],
    ];
    rows.forEach(([id, col], i) => {
      const p = popAt(a, 0.25 + i * 0.25);
      rr(ctx, x, 66 + i * 66, w, 56, 10);
      ctx.fillStyle = mix(c.bgSurface, col, 0.22);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = font(c, 800, 18);
      ctx.fillStyle = c.label;
      ctx.fillText(id, x + 16, 94 + i * 66);
      const p2 = popAt(a, 0.42 + i * 0.2);
      if (p2) pill(ctx, c, 'on', x + w - 40, 94 + i * 66, { bg: col, size: 16, ...p2 });
    });
    const p = popAt(a, 1.1);
    rr(ctx, x, 264, w, 156, 11);
    ctx.fillStyle = mix(c.bgSurface, c.good, 0.16);
    ctx.fill();
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 3;
    ctx.stroke();
    pill(ctx, c, 'a body', x + 12, 266, { bg: c.good, size: 15, align: 'left' });
    const take = ['a plant', 'a fungus', 'you'];
    take.forEach((s, i) => {
      const q = popAt(a, 1.05 + i * 0.14);
      if (q) pill(ctx, c, s, x + w / 2, 322 + i * 36, { bg: c.s3, size: 17, display: true, ...q });
    });
    this._foot(ctx, c, t, 'stick alone is only a clump', 226, 494, c.bad);
  }

  _foot(ctx, c, t, text, x, y, col) {
    const p = popAt(this.age, 1.2);
    if (p) pill(ctx, c, text, x, y, { bg: col, size: 15, ...p });
  }

  _drawFoot(ctx, c, t) {
    if (this._verdict) {
      const p = popAt(Math.max(0, this._verdictAge), 0.1);
      pill(ctx, c, this._verdict.text, 226, 506, { bg: c[this._verdict.bg], size: 15, ...(p || {}) });
      return;
    }
    if (this._colony.busy) { pill(ctx, c, 'watching', 226, 506, { bg: c.accent, size: 15 }); return; }
    const msg = this.stage === S_JOBS || this.stage === S_BODY ? 'tap: watch it again' : 'tap: try a dry day';
    pill(ctx, c, msg, 226, 506, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  pointerUp(p) {
    if (this.stage >= S_ORIGINS || this._colony.busy || p.y < 470) return;
    this._colony.startTest(this.stage === S_JOBS ? 'cat' : 'dry');
    this.requestUiUpdate?.();
  }
}
