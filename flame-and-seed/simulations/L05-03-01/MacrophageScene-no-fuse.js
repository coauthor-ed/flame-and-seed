/**
 * MacrophageScene-no-fuse - blk-l05-03-01-s05 (what-if). Kabir's wall, whose
 * edges never join. With the dial off, our bilayer closes its own edges and the
 * bacterium goes in. With the dial on, the wall still flows round the bacterium
 * and the two lips meet and simply sit there: the bacterium slides back out
 * through the gap, nothing is swallowed, and the wall is left a sheet with rips
 * in it that leaks.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - a bacterium at the wall, the seam that will not close, predict.
 *   1 run   - the dial: OFF swallows, ON stops short and the cell leaks.
 *   2 nails - a bilayer closes its own edges: swallow, spit, build rooms.
 *
 * Canvas: the same cup and the same lips as the observe scene, so the dial only
 * changes what the two edges do at the end. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, alpha } from '../shared/StoryKit.js';
import { Swallow, CX, CY, CELL_R, CELL_UM, drawRecord } from './MacrophageKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

export class MacrophageSceneNoFuse extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s cell, whose wall edges never join. With our bilayer switched on, the wall flows round a bacterium, the ' +
    'lips meet and fuse, and a bubble of wall pinches off inside the cell with the bacterium in it. Switch on walls ' +
    'whose edges do not fuse: the wall still flows round the bacterium, but the two edges meet and sit there open, so ' +
    'the bacterium slides back out and nothing is swallowed. The wall is left a sheet with rips in it, and the cell ' +
    'leaks through them.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Bilayer edges do not fuse: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Bilayer edges do not fuse: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new Swallow({ fuse: true });
    this._lastN = 0;
    this._runT = -1;
    this._dialled = false;
  }

  enter(stage) {
    this._lastN = 0;
    this._runT = -1;
    this._dialled = false;
    this.mode = 'off';
    this._m.fuse = true;
    this._m.reset();
    // The nails beat keeps the result on screen, so it opens with one already in.
    if (stage === S_NAILS) {
      this._dialled = true;
      this._runT = 0;
      this._m.seedVesicles(1);
      this._lastN = 1;
    }
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._m.busyPhase; }

  _restart() {
    this._runT = 0;
    this._m.fuse = this.mode === 'off';
    this._m.reset();
    this._m.hunt(0);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._restart();
    } else if (id === 'again') {
      this._dialled = true;
      this._restart();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._m.step(d);
    if (this._m.n > this._lastN) {
      this._lastN = this._m.n;
      const p = this._m.vesAt(0);
      this.celebrate(p.x, p.y, 26);
      this.requestUiUpdate?.();
    }
    if (this._m.gaps.length && this._runT === 0) {
      this._runT = 0.05;                 // the wall tore: one small pop, then the leak
      const g = this._m.gaps[0];
      this.celebrate(CX + Math.cos(g.a) * CELL_R, CY + Math.sin(g.a) * CELL_R, 10);
    }
    if (this._runT >= 0 && this._runT < 1.6) this._runT += d;
  }

  busy() { return this._m.busy; }

  draw(ctx, c, t) {
    const m = this._m;
    const on = this.mode === 'on';
    m.draw(ctx, c, t);
    pill(ctx, c, `Kabir's cell \u00b7 ${CELL_UM} \u00b5m across`, 16, 30, {
      bg: on ? c.bad : c.labelMuted, size: 14, align: 'left',
    });
    drawRecord(ctx, c, { n: m.n });
    this._ripTag(ctx, c);
    if (this.stage === S_SETUP) this._setupChips(ctx, c, t);
    if (this.stage === S_RUN) this._runChips(ctx, c, t);
    if (this.stage === S_NAILS) this._nailsChips(ctx, c);
  }

  _ripTag(ctx, c) {
    const m = this._m;
    if (m.gaps.length) {
      const g = m.gaps[0];
      const gx = CX + Math.cos(g.a) * CELL_R, gy = CY + Math.sin(g.a) * CELL_R;
      const r = pill(ctx, c, 'a rip', gx, gy - 32, { bg: c.bad, size: 14, ...(popAt(m.phaseT, 0.1) || {}) });
      leader(ctx, gx, r.y0 + r.h, gx, gy - 9, alpha(c.bad, 0.9));
    } else if (this._dialled && m.n) {
      const p = m.vesAt(0);
      const r = pill(ctx, c, 'a bubble', p.x, p.y - 34, { bg: c.good, size: 14, ...(popAt(m.phaseT, 0.1) || {}) });
      leader(ctx, p.x, r.y0 + r.h, p.x, p.y - 18, alpha(c.good, 0.9));
    }
  }

  /** The seam that will not close, and the question the learner must commit to. */
  _setupChips(ctx, c, t) {
    const b = this._m.bact[0];
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 12, 0, Math.PI * 2);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.restore();
    const a = Math.atan2(b.y - CY, b.x - CX);
    const sx = CX + Math.cos(a) * CELL_R, sy = CY + Math.sin(a) * CELL_R;
    ctx.save();
    ctx.strokeStyle = alpha(c.warning, 0.95);
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(CX, CY, CELL_R, a - 0.22, a + 0.22);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'the seam', b.x + 46, b.y - 40, { bg: c.warning, size: 14 });
    leader(ctx, b.x + 14, b.y - 30, sx, sy, alpha(c.warning, 0.9));
    const q = popAt(this.age, 0.5);
    if (q) pill(ctx, c, 'predict: the edges cannot join', W / 2, 490, { bg: c.accent, size: 15, ...q });
  }

  _runChips(ctx, c, t) {
    const m = this._m;
    const on = this.mode === 'on';
    if (!this._dialled) {
      // mark the bacterium the run will take on, so the turn of the dial has a subject
      const b = m.bact[0];
      if (!b.gone) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 12, 0, Math.PI * 2);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.restore();
        pill(ctx, c, 'this one', b.x, Math.max(104, b.y - 34), { bg: c.accent, size: 14 });
      }
      pill(ctx, c, 'turn the dial', W / 2, 490, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (m.busyPhase) {
      const txt = m.phase === 'wrap' ? 'the wall flows round'
        : m.phase === 'back' ? 'the two lips meet'
          : m.phase === 'leak' ? 'and the cell leaks' : 'watch the two edges';
      pill(ctx, c, txt, W / 2, 490, { bg: c.accent, size: 15 });
      return;
    }
    if (!on) {
      const q = popAt(this._runT, 0.3);
      if (q) pill(ctx, c, 'the edges close: one in', W / 2, 490, { bg: c.good, size: 15, ...q });
    } else {
      const q = popAt(this._runT, 0.3);
      if (q) pill(ctx, c, 'the lips sit open', W / 2 - 122, 490, { bg: c.warning, size: 15, ...q });
      const r2 = popAt(this._runT, 1.4);
      if (r2) pill(ctx, c, 'the cell leaks', W / 2 + 122, 490, { bg: c.bad, size: 15, ...r2 });
    }
  }

  _nailsChips(ctx, c) {
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'a bilayer closes its edges', 330, 78, { bg: c.good, size: 18, display: true, ...q });
    const r2 = popAt(this.age, 1.0);
    if (r2) pill(ctx, c, 'swallow \u00b7 spit \u00b7 build rooms', W / 2, 490, { bg: c.s5, size: 15, ...r2 });
  }
}
