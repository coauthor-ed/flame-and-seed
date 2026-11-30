/**
 * GrowTheCellScene (preset: mango) - blk-l05-01-05-s02 (observe) and
 * blk-l05-01-05-s03 (what-if). Grow one root cell out to the size of a mango on a
 * true-scale dial, run it, and read the supply at its centre; then reset it and
 * rebuild the wall out of soap and watch what forms instead.
 *
 * Beats, observe map (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens     - the Lens card: supply is shading, not dots; the 0.1 mm band, and
 *                the living shell it leaves, are widened to be seen; the wall is
 *                drawn a million times too thick; the soap wall is the L01 micelle.
 *   1 Grow it  - turn the radius dial to a mango, then Run: the front walks the
 *                0.1 mm in from the skin and stops there. The centre stays dark.
 *   2 An hour  - Run again and a sim-hour plays: no oxygen at the centre, then 60
 *                sim-minutes of its own sugar, then ATP flat, the acid bags open
 *                and the dead core spreads outward.
 *   3 Soap     - reset to a normal cell, switch the wall molecule to soap, rebuild.
 *
 * Beats, what-if map (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup    - Kabir's mango-sized claim and the predict chip; every control hidden.
 *   1 run      - the dial and the wall select go live; both results, one at a time.
 *   2 nails    - the result stays, the two claims pop as tiles, the dial stays live.
 *
 * The two maps use their own stage ids, so the what-if's setup beat never picks up
 * the observe map's Lens card. The first frame after mount is the 0.35 s fade-in and
 * is left empty until the host announces which slide and beat this is.
 *
 * Canvas: a front walking inward through shading, a dead core growing outward, and
 * molecules packing into a wall are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawCard, drawWall, drawShelf, leader } from '../shared/StoryKit.js';
import {
  MangoCell, STAGE, PANEL, RUN_LOG, WALLS, CELL_MM, MANGO_MM, FEED_MM, RUN_END,
  U_MAX, mmFromU, mmLabel, drawRunLog, drawCell, drawGreaseBall, drawMango,
  drawDepthBar, drawMiniTile, drawWallZoom,
} from './MangoCellKit.js';

const S_LENS = 0, S_GROW = 1, S_HOUR = 2, S_SOAP = 3;              // the observe map
const S_SETUP = 4, S_RUN = 5, S_NAILS = 6;                         // the what-if map

const NO_POP = null;
const DIM_BG = 'var(--sim-bg-surface)';

export class GrowTheCellSceneMango extends StoryScene {
  static CONTINUOUS = false;         // every run is covered by busy(); idle decoration may freeze
  static BEAT_STEP_MAP = [
    [{ idx: S_LENS, dwellMs: null }],
    [{ idx: S_GROW, dwellMs: null }],
    [{ idx: S_HOUR, dwellMs: null }],
    [{ idx: S_SOAP, dwellMs: null }],
  ];
  static BEAT_MAPS = {
    4: [
      [{ idx: S_LENS, dwellMs: null }],
      [{ idx: S_GROW, dwellMs: null }],
      [{ idx: S_HOUR, dwellMs: null }],
      [{ idx: S_SOAP, dwellMs: null }],
    ],
    3: [
      [{ idx: S_SETUP, dwellMs: null }],
      [{ idx: S_RUN, dwellMs: null }],
      [{ idx: S_NAILS, dwellMs: null }],
    ],
  };
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A cell on a true-scale radius dial, from one root cell of 0.01 millimetres up to a mango of 4 centimetres, ' +
    'drawn beside a real mango of the same size. Supply reaches only 0.1 millimetres in through the skin, so at ' +
    'mango size almost the whole thing is dark. Over one simulated hour the centre gets no oxygen, spends an hour ' +
    'on its own sugar, then the ATP goes flat, the acid bags open and the dead core spreads outward. Switch the ' +
    'wall molecule to soap and the molecules pack into solid grease balls with no inside at all: no interior.';

  static CONTROLS = [
    { type: 'slider', id: 'radius', label: 'Cell radius:', min: 0, max: U_MAX, step: 1, value: 0, suffix: '' },
    { type: 'select', id: 'wall', label: 'Wall molecule:', options: [
      { value: 'phospholipid', label: 'phospholipid: two tails' },
      { value: 'soap', label: 'soap: one tail' },
    ] },
    { type: 'button', id: 'run', label: 'Run', inactiveBg: DIM_BG },
    { type: 'button', id: 'rebuild', label: 'Rebuild the wall', inactiveBg: DIM_BG },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new MangoCell();
    this._phase = 'lens';
    this._cold = true;         // the mount frame is the fade-in, before the host names the beat
    this._dialled = false;
    this._ran = false;
    this._foundAge = -1;
    this._u = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fillStyle = c.s7; g.fill(); },
        text: 'supply is drawn as shading', sub: 'at mango size the real dots are too small to see' },
      { icon: (g, x, y) => { g.fillStyle = c.water; g.fillRect(x - 15, y - 6, 9, 12); g.fillStyle = c.bgDeep; g.fillRect(x - 1, y - 6, 16, 12); },
        text: 'the 0.1 mm band is widened', sub: 'so the lit skin, and the shell it leaves, are seen' },
      { icon: (g, x, y) => { g.fillStyle = c.s2; g.fillRect(x - 15, y - 10, 30, 8); g.fillStyle = c.s1; g.fillRect(x - 15, y + 3, 30, 2); },
        text: 'the wall is drawn far too thick', sub: 'its two layers could not be seen at all' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill(); },
        text: 'the soap wall: the same micelles' },
    ];
  }

  // -- Which slide am I on, and what is that slide asking for ----------------------------

  _sync() {
    const whatIf = this.beatCount === 3;
    const st = this.stage;
    const phase = whatIf
      ? (st === S_SETUP ? 'predict' : st === S_RUN ? 'hour' : 'nails')
      : (st === S_LENS ? 'lens' : st === S_GROW ? 'front' : st === S_HOUR ? 'hour' : 'soap');
    this._phase = phase;
    const m = this._cell;
    if (phase === 'lens' || phase === 'front') { m.reset(CELL_MM, 'phospholipid'); this._u = 0; }
    else if (phase === 'predict') { m.reset(MANGO_MM, 'phospholipid'); this._u = U_MAX; }
    else if (phase === 'soap') { m.reset(CELL_MM, 'phospholipid'); this._u = 0; }
    else {
      // The hour is only worth watching on a big cell, so a beat reached cold (a
      // resumed lesson) starts from the mango; a dial the learner already set is kept.
      if (m.mm < MANGO_MM) { m.setMm(MANGO_MM); this._u = U_MAX; }
    }
    m.stopAt = phase === 'front' ? 'front' : 'hour';
    this._ran = false;
    this._foundAge = -1;
    this.requestUiUpdate?.();
  }

  onBeatChange(beatIndex, beatCount) {
    super.onBeatChange(beatIndex, beatCount);
    this._cold = false;
    this._sync();
  }

  enter() { this._sync(); }

  // -- Controls ---------------------------------------------------------------------------

  isControlHidden(id) {
    if (this._phase === 'lens' || this._phase === 'predict') return true;
    if (id === 'run' && this._phase === 'soap') return true;
    return false;
  }

  isControlDisabled() { return this._cell.moving; }

  getControlValue(id) {
    if (id === 'radius') return this._u;
    if (id === 'wall') return this._cell.mol;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const m = this._cell;
    if (id === 'radius') {
      this._u = Math.max(0, Math.min(U_MAX, Math.round(Number(value) || 0)));
      m.setMm(mmFromU(this._u));
      this._dialled = true;
    } else if (id === 'wall') { m.setMol(value); this._dialled = true; }
    else if (id === 'run') { this._ran = true; m.run(); }
    else if (id === 'rebuild') { m.rebuild(); }
    this.requestUiUpdate?.();
  }

  // -- The run -----------------------------------------------------------------------------

  update(d) {
    const m = this._cell;
    m.step(d);
    if (m.inside && m.dead >= 0.5 && this._foundAge < 0) {
      this._foundAge = 0;
      this.celebrate(STAGE.cx, STAGE.cy - 40, 30);
    }
    if (this._foundAge >= 0 && this._foundAge < 9) this._foundAge += d;
  }

  busy() { return this._cell.moving; }

  // -- The frame ----------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this._cold) return;
    drawShelf(ctx, c, 16, 664, 392);
    const m = this._cell;
    const { cx, cy, mangoRx, mangoRy } = STAGE;
    // the wall of a root cell is 3 px across, so the heap of micelles that replaces
    // it is drawn at the mango's size and a chip says by how much
    const heap = !m.inside && this._phase === 'soap';
    drawMango(ctx, c, cx, cy, mangoRx, mangoRy, t, m.mm > MANGO_MM * 0.5 || heap);
    if (heap) drawGreaseBall(ctx, c, cx, cy, mangoRx, m, t);
    else drawCell(ctx, c, cx, cy, Math.min(m.rPx, mangoRx), m, t);
    this._drawTop(ctx, c, m);
    // the Lens card covers the middle, so the panel stays out of its way; the run's
    // record still runs along the bottom
    if (this.stage === S_LENS) { this._drawLog(ctx, c, m); return; }
    this._drawPanel(ctx, c, t, m);
    if (this._phase !== 'nails') this._drawLog(ctx, c, m);
    this._drawBeat(ctx, c, t, m);
  }

  _drawTop(ctx, c, m) {
    pill(ctx, c, `sim ${m.simLabel}`, 20, 28, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, `radius ${mmLabel(m.mm)}`, 20, 60, { bg: c.labelMuted, size: 15, align: 'left' });
    if (!m.inside && this._phase === 'soap') {
      pill(ctx, c, 'the wall, 40x', 60, 96, { bg: c.s2, size: 14, align: 'left' });
      return;
    }
    const r = pill(ctx, c, m.mm > 1 ? 'the cell is the mango' : 'a mango: 8 cm', 60, 96,
      { bg: c.warning, size: 14, align: 'left' });
    leader(ctx, r.x0 + r.w - 4, 96, 202, 112, c.warning, 0.7);
  }

  _drawPanel(ctx, c, t, m) {
    const x = PANEL.x, w = PANEL.w;
    // On the what-if's setup beat the learner has not predicted yet, so nothing here
    // may name the depth the supply reaches: the cards show a blank to be filled in.
    const predict = this._phase === 'predict';

    // the centre: what supply is left there, and how little of it there is
    drawCard(ctx, c, x, 50, w, 112);
    pill(ctx, c, 'the centre', x + 14, 72, { bg: c.labelMuted, size: 14, align: 'left' });
    const centre = !m.inside ? 'no inside' : m.dead > 0.02 ? 'dead' : m.lit ? 'lit' : 'dark';
    ctx.fillStyle = centre === 'lit' ? c.good : centre === 'dark' ? c.warning : centre === 'dead' ? c.bad : c.s5;
    ctx.font = font(c, 800, 22, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(predict ? 'not yet' : centre, x + 14, 104);
    const fed = m.fedFrac * 100;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.fillText(predict ? 'turn the dial'
      : m.inside ? `fed ${fed < 1 ? fed.toFixed(2) : fed.toFixed(0)}%` : 'no supply in', x + w - 14, 104);
    drawDepthBar(ctx, c, x + 14, 146, w - 28, m, predict ? 'how far in?' : undefined);

    // the wall: two tails make a bilayer, one tail makes balls
    drawCard(ctx, c, x, 174, w, 96);
    pill(ctx, c, 'the wall', x + 14, 194, { bg: c.labelMuted, size: 14, align: 'left' });
    drawWallZoom(ctx, c, x + 40, 240, 26, m, t);
    const wl = WALLS[m.mol];
    pill(ctx, c, wl.tailTag, x + 78, 216, { bg: c.s1, size: 14, align: 'left' });
    pill(ctx, c, wl.tag, x + 78, 246, { bg: m.inside ? c.good : c.bad, size: 14, align: 'left' });

    // the verdict: what the run has made of this cell
    drawCard(ctx, c, x, 282, w, 90);
    pill(ctx, c, 'the verdict', x + 14, 302, { bg: c.labelMuted, size: 14, align: 'left' });
    let head, headCol, note;
    if (predict) { head = 'predict first'; headCol = c.warning; note = 'then turn the dial'; }
    else if (!m.inside) { head = 'no interior'; headCol = c.bad; note = 'nothing to feed'; }
    else if (m.dead > 0.02) {
      head = m.t >= RUN_END ? 'a dead core' : 'dead core spreading';
      headCol = c.bad;
      note = `dead ${Math.round(m.dead * 100)}% of the radius`;
    }
    else if (m.lit) { head = 'fed through its skin'; headCol = c.good; note = 'all the way in'; }
    else { head = 'the centre is dark'; headCol = c.warning; note = `supply stops at ${FEED_MM} mm`; }
    pill(ctx, c, head, x + w / 2, 330, { bg: headCol, size: 15 });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(note, x + w / 2, 358);
  }

  _drawLog(ctx, c, m) {
    // the log names the depth, so it stays out of the way until the learner has predicted
    if (this._phase === 'predict') return;   // the log names the depth, so it waits for the prediction
    drawRunLog(ctx, c, RUN_LOG.map((e) => ({ test: () => e.test(m), chip: e.chip })), 20, 430, 660, 28);
  }

  /** The beat's own chip: what to do now, or what has just been found. */
  _drawBeat(ctx, c, t, m) {
    const ph = this._phase;
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    // 'run' is the what-if's run beat: _sync hands it the 'hour' phase, so the chip
    // below is the one the slide's "Press Run." is talking to.
    if (ph === 'front' || ph === 'hour' || ph === 'run') {
      if (m.mm < MANGO_MM * 0.5) pill(ctx, c, 'turn the dial to a mango', 340, 492, pulse);
      else if (!this._ran) pill(ctx, c, ph === 'front' ? 'then Run it' : 'Run it, then wait an hour', 340, 492, pulse);
      else if (m.front < 1) pill(ctx, c, 'the front is walking in', 340, 492, { bg: c.accent, size: 15 });
      else if (ph === 'front') pill(ctx, c, 'supply stops at 0.1 mm', 340, 492, { bg: c.accent, size: 15 });
      else if (m.t < RUN_END) pill(ctx, c, 'an hour is playing', 340, 492, { bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 4) });
      else {
        const q = this._foundAge >= 0 ? popAt(this._foundAge, 0) : NO_POP;
        if (q) pill(ctx, c, 'a thin shell, a dead core', 340, 492, { bg: c.bad, size: 15, ...q });
      }
    } else if (ph === 'soap') {
      if (m.mol === 'phospholipid') pill(ctx, c, 'switch the wall to soap', 340, 492, pulse);
      else if (m.build < 1) pill(ctx, c, 'packing into balls', 340, 492, { bg: c.accent, size: 15 });
      else pill(ctx, c, 'no interior', 340, 492, { bg: c.bad, size: 16 });
    } else if (ph === 'predict') {
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'predict: how far in does oxygen reach?', 340, 492, { bg: c.warning, size: 15, ...q });
    } else if (ph === 'nails') {
      drawMiniTile(ctx, c, 80, 452, 24, 'big', t);
      drawMiniTile(ctx, c, 190, 452, 24, 'soap', t);
      const p = popAt(this.age, 0.35);
      if (p) pill(ctx, c, 'dead core', 80, 494, { bg: c.bad, size: 14, ...p });
      const p2 = popAt(this.age, 0.75);
      if (p2) pill(ctx, c, 'no inside', 190, 494, { bg: c.bad, size: 14, ...p2 });
      const p3 = popAt(this.age, 0.2);
      if (p3) pill(ctx, c, 'small enough to feed through', 452, 444, { bg: c.warning, size: 15, ...p3 });
      const p4 = popAt(this.age, 0.6);
      if (p4) pill(ctx, c, 'a bilayer, or no inside', 452, 480, { bg: c.warning, size: 15, ...p4 });
    }
  }
}
