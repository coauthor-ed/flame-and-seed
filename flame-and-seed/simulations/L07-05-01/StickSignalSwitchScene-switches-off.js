/**
 * StickSignalSwitchScene-switches-off - blk-l07-05-01-s06 (what-if). Kabir's
 * all-alike colony: stick and signal are on, but every cell is forced to keep
 * the same switches. The learner commits a size first, then turns the dial and
 * watches which of the two worlds comes true.
 *
 * Beats (splitSteps counts 3, STEP ids setup / run / nails):
 *   0 setup - Kabir's two pictures, a green ball and a root with a leaf, and the
 *             prediction question. Every control stays hidden until the learner
 *             has committed a number.
 *   1 run   - the dial. OFF: a ball of identical cells, every cell doing every
 *             job, the core starved, 1.0 mm, and the first drought kills it.
 *             ON: three jobs, 12 mm, a body that lives. The drought follows
 *             either way, because that is what the two worlds are judged on.
 *   2 nails - the result stays, and two takeaway chips pop over it.
 *
 * Canvas: the clump packs or the body grows, the sun comes out, the cells go
 * grey. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, alpha, mix, font } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Colony, PANEL, COL_X, GROUND, BODY_H, MOONG, CLUMP_MM, BODY_MM,
  drawVerandah, drawMoong, drawScalePair, drawPanelCard, drawRow, drawSeed,
  mmText, countText, cellCount,
} from './StickSignalSwitchKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
const PICKS = [
  { key: 'mm1', text: '1 mm', mm: 1 },
  { key: 'mm10', text: '1 cm', mm: 10 },
  { key: 'cm10', text: '10 cm', mm: 100 },
];
const BIG = { x: 464, y0: 118, dy: 52, w: 188, h: 44 };
const ROW = { x: 464, y0: 344, dy: 30, w: 188, h: 26 };
const ON = { stick: true, signal: true, switches: true };
const OFF = { stick: true, signal: true, switches: false };

export class StickSignalSwitchSceneSwitchesOff extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A colony of the moong\'s cells with stick and signal on and every cell forced to keep the same switches. ' +
    'Predict how big it can get, then turn the dial. With different switches off the colony grows into a ball of ' +
    'identical cells: every cell tries to photosynthesise, grip the soil and keep a coat, the inner cells starve in ' +
    'the dark of the ball, and it stops at one millimetre and dies at the first drought. With the dial on, the cells ' +
    'take different jobs and the colony grows into a body of twelve millimetres that lives through the dry day. ' +
    'One cell doing one job well is what lets a body get large.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Different switches: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Different switches: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._pick = null;
    this._colony = new Colony();
    this._verdict = null;
    this._verdictAge = -1;
    this._burstAge = -1;
    this._shown = { mm: '1.0 mm', n: countText(cellCount(OFF)) };
  }

  enter(stage) {
    this._verdict = null;
    this._verdictAge = -1;
    this._burstAge = -1;
    if (stage === S_NAILS) {
      // a direct landing here still has to read: show the world the slide names
      if (!this._dialled) {
        this.mode = 'on';
        this._dialled = true;
        this._colony.reset(ON);          // already grown: this beat is the summary
        this._refresh();
      }
      return;
    }
    if (stage === S_SETUP) this._pick = null;
    // setup and run both open on Kabir's world, with the dial still to turn
    this.mode = 'off';
    this._dialled = false;
    this._colony.reset(OFF);
    this._refresh();
  }

  // -- Controls ---------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP && !this._pick; }
  isControlDisabled() { return this._colony.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._verdict = null;
      this._verdictAge = -1;
      this._colony.reset(id === 'on' ? ON : OFF, true);
      this._refresh();
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer: commit a prediction, or turn the dial on the colony itself ---------

  pointerUp(p) {
    if (this._colony.busy) return;
    const lay = this.stage === S_SETUP ? BIG : ROW;
    PICKS.forEach((k, i) => {
      const y = lay.y0 + i * lay.dy;
      if (p.x >= lay.x - 8 && p.x <= lay.x + lay.w + 8 && p.y >= y - 8 && p.y <= y + lay.h + 8) {
        this._pick = k.key;
        this._verdict = null;
        this.requestUiUpdate?.();
      }
    });
    if (this.stage === S_SETUP || this._dialled) return;
    if (p.x > 40 && p.x < 440 && p.y > 150 && p.y < 430) {
      this.mode = this.mode === 'off' ? 'on' : 'off';
      this._dialled = true;
      this._colony.reset(this.mode === 'on' ? ON : OFF, true);
      this._refresh();
      this.requestUiUpdate?.();
    }
  }

  // -- Model ---------------------------------------------------------------------

  busy() { return this._colony.busy; }

  update(d) {
    const ev = this._colony.step(d);
    if (ev === 'grown') {
      this._refresh();
      this._verdict = this._judge();
      this._verdictAge = 0;
      if (this.mode === 'on') { this._burstAge = 0; this.celebrate(COL_X, GROUND - BODY_H * 0.55, 26); }
      this._colony.startTest('dry');      // the drought is what judges both worlds
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._burstAge >= 0) this._burstAge += d;
  }

  _judge() {
    if (!this._pick) return null;
    const pick = PICKS.find((k) => k.key === this._pick);
    if (!pick) return null;
    const truth = this.mode === 'on' ? BODY_MM : CLUMP_MM;
    const ratio = pick.mm / truth;
    if (ratio >= 0.6 && ratio <= 1.6) return { mark: 'good', text: `yes: ${pick.text}` };
    const times = ratio > 1 ? Math.round(ratio) : Math.round(1 / ratio);
    return { mark: 'bad', text: `${pick.text}: ${times}\u00d7 off` };
  }

  _refresh() {
    // both readouts come from the kit's own numbers, so a cell size that moves
    // in StickSignalSwitchKit.js cannot leave this panel quoting the old one
    const p = this._colony.powers;
    this._shown.mm = mmText(p);
    this._shown.n = countText(cellCount(p));
  }

  // -- Draw -------------------------------------------------------------------------

  draw(ctx, c, t) {
    const k = this._colony;
    drawVerandah(ctx, c, t, { sun: k.test?.kind === 'dry' || k.dryK > 0 ? 1 : 0 });
    if (this.stage === S_SETUP) { this._drawSetup(ctx, c, t); return; }
    drawMoong(ctx, c, MOONG.x, GROUND - 4, MOONG.s, t);
    drawScalePair(ctx, c, t);
    k.draw(ctx, c, t);
    this._drawStage(ctx, c, t);
    this._drawPanel(ctx, c, t);
  }

  /** Beat 0: Kabir's two colonies, and the question he cannot answer. */
  _drawSetup(ctx, c, t) {
    // no moong on the verandah here: Kabir's seedling IS one, drawn below
    drawKabir(ctx, c, 62, GROUND - 56, 0.85, 'think', t);
    pill(ctx, c, "Kabir's two colonies", 250, 244, { bg: c.s5, size: 16 });
    // his first one: a ball in which every cell is the same
    const bx = 180, by = GROUND - 48;
    ctx.beginPath();
    ctx.arc(bx, by + 4, 34, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.mold, c.bgDeep, 0.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, 34, 0, Math.PI * 2);
    ctx.fillStyle = c.mold;
    ctx.fill();
    for (let i = 0; i < 7; i += 1) {
      const ang = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(bx + Math.cos(ang) * 16, by + Math.sin(ang) * 16, 9, 0, Math.PI * 2);
      ctx.strokeStyle = mix(c.mold, c.bgDeep, 0.3);
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    pill(ctx, c, 'all alike', bx, GROUND - 100, { bg: c.mold, size: 15 });
    // his second one: a root and a leaf
    drawSeed(ctx, c, 320, GROUND - 58, 1.9, t, { root: 1, shoot: 1, crack: 0.9, ang: -0.15 });
    pill(ctx, c, 'different jobs', 320, GROUND - 148, { bg: c.s3, size: 15 });
    this._drawPickCard(ctx, c, t, true);
    drawPanelCard(ctx, c, PANEL.x, 320, PANEL.w, 150, 'what Kabir says');
    const rows = [['all alike', 'a green ball'], ['jobs', 'a root and a leaf']];
    rows.forEach(([k2, v], i) => {
      drawRow(ctx, c, PANEL.x + 14, 360 + i * 32, PANEL.w - 28, k2, v, c.s3, 14);
    });
    // the second half of the question stays a question until the dial is turned
    pill(ctx, c, 'and what kills it?', PANEL.x + PANEL.w / 2, 438,
      { bg: c.warning, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
  }

  _drawPickCard(ctx, c, t, big) {
    const x = PANEL.x, w = PANEL.w;
    const lay = big ? BIG : ROW;
    drawPanelCard(ctx, c, x, big ? 60 : 320, w, big ? 240 : 150, 'your prediction');
    if (big) {
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = font(c, 700, 14);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('tap one: how big?', x + 14, 92);
    }
    PICKS.forEach((k, i) => {
      const y = lay.y0 + i * lay.dy;
      const on = this._pick === k.key;
      const p = big ? popAt(this.age, 0.45 + i * 0.12) : null;
      rr(ctx, lay.x, y, lay.w, lay.h, 9);
      ctx.fillStyle = on ? mix(c.bgSurface, c.warning, 0.3) : mix(c.bgSurface, c.s5, 0.16);
      ctx.fill();
      ctx.strokeStyle = on ? c.warning : alpha(c.stroke, 0.9);
      ctx.lineWidth = on ? 3 : 2;
      ctx.stroke();
      pill(ctx, c, k.text, lay.x + lay.w / 2, y + lay.h / 2,
        { bg: on ? c.warning : c.labelMuted, size: big ? 17 : 15, display: big, ...(p || {}) });
    });
    if (big && this._pick) {
      const q = popAt(this.age, 0.9);
      pill(ctx, c, 'turn the dial now', x + w / 2, 272, { bg: c.accent, size: 15, ...(q || {}) });
    }
    if (!big) {
      if (this._verdict) {
        const p = popAt(Math.max(0, this._verdictAge), 0.1);
        pill(ctx, c, this._verdict.text, x + w / 2, 452, { bg: c[this._verdict.mark], size: 16, ...(p || {}) });
      } else {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = font(c, 700, 15);
        ctx.fillStyle = c.labelMuted;
        ctx.fillText(this._pick ? 'turn the dial' : 'no prediction yet', x + w / 2, 452);
      }
    }
  }

  /** Beats 1 and 2: the colony, and the chips that name what happened to it. */
  _drawStage(ctx, c, t) {
    const k = this._colony;
    const a = this.age;
    const q = popAt(a, 0.2);
    let top;
    if (k.growing) top = ['growing', c.accent];
    else if (k.dead) top = ['dead in the drought', c.bad];
    else if (k.dryK > 0.01) top = ['dry day', c.warning];
    else top = this.mode === 'on' ? ['three jobs', c.s3] : ['all alike', c.mold];
    pill(ctx, c, top[0], 226, 30, { bg: top[1], size: 15, ...(q || {}) });
    if (!k.busy && !this._dialled) {
      pill(ctx, c, 'turn the dial', 226, 64, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    const lines = [];
    if (k.dead) {
      lines.push(['every cell: all three jobs', c.mold]);
      lines.push(['the core is starved', c.labelMuted]);
      lines.push(['1.0 mm, and no further', c.warning]);
    } else if (k.switches) {
      lines.push(['surface: coat', c.s3]);
      lines.push(['inside: store', c.s2]);
      lines.push(['base: grip', c.s5]);
    } else {
      lines.push(['a ball of identical cells', c.mold]);
      lines.push(['every cell: all three jobs', c.warning]);
    }
    lines.forEach(([txt, col], i) => {
      const p = popAt(a, 0.5 + i * 0.25);
      if (p) pill(ctx, c, txt, 226, 444 + i * 26, { bg: col, size: 15, ...p });
    });
    if (this.stage === S_NAILS) {
      const n1 = popAt(a, 0.4);
      const n2 = popAt(a, 0.7);
      const n3 = popAt(a, 1.0);
      if (n1) pill(ctx, c, 'one job, done well', 150, 108, { bg: c.good, size: 16, ...n1 });
      if (n2) pill(ctx, c, 'the jobs add up', 150, 144, { bg: c.s3, size: 16, ...n2 });
      if (n3) pill(ctx, c, '12 mm is only the start', 226, 184, { bg: c.s5, size: 15, ...n3 });
    }
  }

  _drawPanel(ctx, c, t) {
    const x = PANEL.x, w = PANEL.w;
    const k = this._colony;
    drawPanelCard(ctx, c, x, 60, w, 130, 'the colony now');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 30, true);
    ctx.fillStyle = k.switches ? c.good : c.warning;
    ctx.fillText(this._shown.mm, x + w / 2, 100);
    ctx.textAlign = 'left';
    ctx.font = font(c, 700, 14);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('cells', x + 14, 136);
    ctx.textAlign = 'right';
    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c.label;
    ctx.fillText(this._shown.n, x + w - 14, 136);
    pill(ctx, c, this.mode === 'on' ? 'switches: on' : 'switches: off',
      x + w / 2, 166, { bg: this.mode === 'on' ? c.s3 : c.labelMuted, size: 15 });

    drawPanelCard(ctx, c, x, 200, w, 110, 'what it can do');
    const rows = k.switches
      ? [['surface', 'keeps a coat'], ['inside', 'stores'], ['base', 'grips soil']]
      : [['each cell', 'all of them'], ['the core', 'starves'], ['the whole', '1 mm, no more']];
    rows.forEach(([a2, b2], i) => {
      drawRow(ctx, c, x + 14, 232 + i * 28, w - 28, a2, b2, k.switches ? c.s3 : c.mold, 14);
    });

    this._drawPickCard(ctx, c, t, false);
  }
}
