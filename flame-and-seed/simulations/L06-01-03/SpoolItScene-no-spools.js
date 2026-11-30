/**
 * SpoolItScene-no-spools - blk-l06-01-03-s05 (what-if). The same cell twice:
 * the thread wound on protein spools, and the thread loose. Turn the dial and
 * find out which one a cell can read.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's unspooled nucleus is a ball of tangled thread and the
 *             question hangs over it. Every control is hidden: commit first.
 *   1 run   - the Loose DNA dial. OFF, the real cell: the thread winds onto
 *             spools, the reader finds one gene, the previewed copy is clean.
 *             ON: it stays loose, tangles at once, nothing finds the start of a
 *             gene, and the previewed copy ties knots.
 *   2 nails - the result stays up, the dial stays live, and the takeaway chips
 *             pop: packing is not just storage.
 *
 * Canvas: the thread tangling and winding, the reader searching and the copy
 * tying knots are all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, rr, ellipse, font, mix, darken, alpha, drawWall, drawCard, outBack,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  ROOM_UM, drawHelix, drawSpool, drawNucleusInside, drawNucleusRim,
  drawReader, knotPoints, woundPath, woundSpools, Tangle,
} from './SpoolItKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];

const CYT = { x: 14, y: 36, w: 652, h: 376 };
const CARD = { x: 206, y: 40, w: 448, h: 92 };
const NUC = { x: 286, y: 262, r: 114 };
const KABIR = { x: 556, y: 200, s: 0.48 };
const PANEL = { x: 424, y: 240, w: 232, h: 140 };
const HINT_Y = 400;
const SEED = 4021;
const POOL_N = 240;

export class SpoolItSceneNoSpools extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives no Lens card for this slide
  static ARIA_LABEL =
    'A cell with two metres of thread in a nucleus five micrometres across. With the DNA loose the thread tangles ' +
    'at once: nothing finds the start of any gene, the previewed copy ties knots, and the cell cannot read its own ' +
    'tape. With the DNA wound on spools the thread is ordered, the reader finds one gene, and the copy comes out ' +
    'clean. Packing is not just storage.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Loose DNA: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Loose DNA: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._tan = new Tangle();
    this._dialled = false;
    this._lastStage = null;
  }

  enter(stage) {
    // The run the learner made has to survive the step to the nails beat: the
    // takeaway chips pop over the record it produced. Only a fresh entry to the
    // block, a return to the setup beat, or the step from setup to run clears it.
    if (stage === STEP_SETUP || this._lastStage === null || this._lastStage === STEP_SETUP) {
      this._tan.reset();
      this._dialled = false;
      this.mode = 'off';
    }
    this._lastStage = stage;
  }

  isControlHidden() { return this.stage === STEP_SETUP; }

  isControlDisabled() { return this._tan.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    this.mode = id;
    this._dialled = true;
    this._tan.run(id === 'on');
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._tan.step(d) === 'read' && !this._tan.loose) this.celebrate(300, 250, 26);
  }

  busy() { return this._tan.busy; }

  // -- drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    const tan = this._tan;
    drawWall(ctx, c);
    this._cytoplasm(ctx, c, t);
    drawNucleusInside(ctx, c, NUC.x, NUC.y, NUC.r, { t });
    this._thread(ctx, c, t);
    this._reader(ctx, c, t);
    drawNucleusRim(ctx, c, NUC.x, NUC.y, NUC.r, { t });
    this._record(ctx, c);
    this._kabir(ctx, c, t);
    this._copy(ctx, c);
    this._hint(ctx, c, t);
  }

  _cytoplasm(ctx, c, t) {
    rr(ctx, CYT.x, CYT.y, CYT.w, CYT.h, 26);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.14);
    ctx.fill();
    rr(ctx, CYT.x, CYT.y, CYT.w, CYT.h, 26);
    ctx.strokeStyle = alpha(c.s1, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 22; i++) {
      const x = CYT.x + 26 + ((i * 113) % (CYT.w - 52));
      const y = CYT.y + 24 + ((i * 83) % (CYT.h - 48)) + Math.sin(t * 0.5 + i * 1.9) * 4;
      const r = 3 + (i % 3);
      ellipse(ctx, x, y, r, r * 0.86);
      ctx.fillStyle = alpha(mix(c.s1, c.s7, (i % 2) ? 0.55 : 0), 0.28);
      ctx.fill();
    }
  }

  /** The thread: a knot when it is loose, a wound bundle when it is on spools. */
  _thread(ctx, c, t) {
    const tan = this._tan;
    const r = NUC.r - 20;
    const pour = tan.phase === 'pour' ? outBack(tan.p) : 1;
    if (!this._dialled || tan.loose) {
      const n = Math.max(6, Math.round(POOL_N * pour));
      const pts = knotPoints(SEED, POOL_N, r).slice(0, n).map((p) => ({ x: NUC.x + p.x, y: NUC.y + p.y }));
      if (pts.length > 2) drawHelix(ctx, c, pts, { half: 6, w: 4, turn: 0.42, rungEvery: 0, colA: c.s1, colB: c.s4 });
      return;
    }
    const count = Math.max(1, Math.round(12 * pour));
    woundSpools(r).slice(0, count).forEach((s, i) => {
      drawSpool(ctx, c, NUC.x + s.x, NUC.y + s.y, 14, t, { face: i === 5 });
    });
  }

  /** The cell's reader, searching the thread for the start of a gene. */
  _reader(ctx, c, t) {
    const tan = this._tan;
    if (tan.phase === 'idle') return;
    const r = NUC.r - 24;
    const raw = (tan.loose ? knotPoints(SEED, POOL_N, r) : woundPath(r))
      .map((p) => ({ x: NUC.x + p.x, y: NUC.y + p.y }));
    const i = Math.min(raw.length - 1, Math.max(0, Math.round(tan.readP * (raw.length - 1))));
    const here = raw[i];
    const there = raw[Math.min(raw.length - 1, i + 2)];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(raw[0].x, raw[0].y);
    for (let k = 1; k <= i; k += 4) ctx.lineTo(raw[k].x, raw[k].y);
    ctx.lineTo(here.x, here.y);
    ctx.strokeStyle = alpha(c.warning, 0.95);
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 5]);
    ctx.stroke();
    ctx.restore();
    const gx = there.x - here.x, gy = there.y - here.y;
    const gl = Math.hypot(gx, gy) || 1;
    // a bright ring, so the reader is findable in a knot of thread
    ctx.beginPath();
    ctx.arc(here.x, here.y, 28, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.warning, 0.22);
    ctx.fill();
    drawReader(ctx, c, here.x, here.y, 1.7, t, { mood: tan.lost ? 'oops' : 'happy', gx: (gx / gl) * 19, gy: (gy / gl) * 19 });
  }

  /** The running record: what the cell managed to do with its tape. */
  _record(ctx, c) {
    const tan = this._tan;
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, `the cell, in a room ${ROOM_UM} \u00b5m across`, CARD.x + 16, CARD.y + 22, { bg: c.s1, size: 14, align: 'left' });
    if (tan.phase === 'idle') {
      pill(ctx, c, 'not run yet', CARD.x + CARD.w - 16, CARD.y + 22, { bg: c.labelMuted, size: 14, align: 'right' });
        return;
    }
    const rows = tan.loose
      ? [
        ['start of a gene', tan.lost ? 'not found' : 'still looking', tan.lost ? c.bad : null],
        ['the copy', 'ties knots', c.bad],
        ['the cell', 'cannot read it', c.bad],
      ]
      : [
        ['start of a gene', tan.found ? 'found one' : 'still looking', tan.found ? c.good : null],
        ['the copy', tan.found ? 'clean' : 'copying', tan.found ? c.good : null],
        ['the cell', tan.found ? 'reads it' : 'reading', tan.found ? c.good : null],
      ];
    rows.forEach(([label, v, col], i) => {
      const x = CARD.x + 16 + i * 142;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 800, 13);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, CARD.y + 50);
      pill(ctx, c, v, x, CARD.y + 74, { bg: col || c.labelMuted, size: 14, align: 'left' });
    });
  }

  _kabir(ctx, c, t) {
    const tan = this._tan;
    const mood = tan.phase === 'idle' ? 'think' : tan.loose ? 'oops' : 'happy';
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s, mood, t);
    pill(ctx, c, tan.phase === 'idle' ? "Kabir's loose nucleus" : 'Kabir watches', KABIR.x, KABIR.y + 26, {
      bg: tan.phase === 'idle' ? c.labelMuted : c.s4, size: 15,
    });
  }

  /** The previewed copy the reader would make: a ghost ribbon off the strand. */
  _copy(ctx, c) {
    const tan = this._tan;
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    pill(ctx, c, 'the copy, previewed', PANEL.x + PANEL.w / 2, PANEL.y + 22, { bg: c.labelMuted, size: 14 });
    if (tan.phase === 'idle') {
      pill(ctx, c, 'not run yet', PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h / 2, { bg: c.labelMuted, size: 15 });
      return;
    }
    const cx = PANEL.x + PANEL.w / 2, cy = PANEL.y + 72;
    if (tan.loose) {
      const pts = knotPoints(SEED + 5, 80, 34).map((p) => ({ x: cx + p.x, y: cy + p.y }));
      drawHelix(ctx, c, pts, { half: 4, w: 3.5, turn: 0.6, rungEvery: 0, colA: c.s4, colB: c.s4 });
      pill(ctx, c, 'ties knots', cx, PANEL.y + PANEL.h - 22, { bg: tan.phase === 'done' ? c.bad : c.labelMuted, size: 15 });
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - 80, cy);
      ctx.lineTo(cx + 80, cy);
      ctx.strokeStyle = alpha(tan.phase === 'done' ? c.good : c.labelMuted, 0.95);
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, 'clean', cx, PANEL.y + PANEL.h - 22, { bg: tan.phase === 'done' ? c.good : c.labelMuted, size: 15 });
    }
  }

  /** The beat's question, the dial prompt, the result, and the nails. */
  _hint(ctx, c, t) {
    const tan = this._tan;
    const st = this.stage;
    const pulse = { bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    if (st === STEP_SETUP) {
      const p = popAt(this.age, 0.5);
      if (p) pill(ctx, c, 'does it fit, and can any part be read?', 46, HINT_Y, { ...pulse, align: 'left', ...p });
      return;
    }
    // The nails beat is the takeaway, so its chips come before the dial prompt:
    // they must pop even over a run the learner has not made yet.
    if (st === STEP_NAILS) {
      let mid;
      if (tan.phase === 'idle') mid = ['turn the dial', c.labelMuted];
      else if (tan.busy) mid = [tan.loose ? 'tangling at once' : 'winding on spools', c.accent];
      else mid = [tan.loose ? 'no gene found' : 'one gene found', tan.loose ? c.bad : c.good];
      const parts = [
        ['packing, not storage', c.s1, 0.4],
        [mid[0], mid[1], 1.1],
        ['VI.6: winding as a switch', c.accent, 1.8],
      ];
      let x = 34;
      for (const [text, col, at] of parts) {
        const p = popAt(this.age, at);
        if (!p) continue;
        const box = pill(ctx, c, text, x, HINT_Y, { bg: col, size: 15, align: 'left', ...p });
        x = box.x0 + box.w + 10;
      }
      return;
    }
    if (tan.phase === 'idle') {
      pill(ctx, c, 'turn the dial', 46, HINT_Y, { ...pulse, align: 'left' });
      return;
    }
    if (tan.busy) {
      pill(ctx, c, tan.loose ? 'tangling at once' : 'winding on spools', 46, HINT_Y, { bg: c.accent, size: 15, align: 'left' });
      return;
    }
    pill(ctx, c, tan.loose ? 'the real cell: wound, and read' : 'this is the real cell', 46, HINT_Y, {
      bg: c.good, size: 15, align: 'left',
    });
  }
}
