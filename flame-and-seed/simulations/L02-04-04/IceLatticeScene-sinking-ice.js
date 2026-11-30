/**
 * IceLatticeScene (preset: sinking-ice) - blk-l02-04-04-s05 (what-if). Kabir's
 * pond, in a world where the bent molecule packs tight instead of locking into an
 * open cage. Turn the dial and the ice sinks; the pond fills from the bottom, the
 * fish are frozen in by January, and with no lid the floor ice thaws again in
 * spring, so the next winter starts the killing all over.
 *
 * Beats (the slide's three STEP blocks, splitSteps() counts 3):
 *   0 Setup  - Kabir's pond, the predict-first question, every control hidden.
 *   1 Run    - the lattice-rule dial, then a winter. The lid floats and insulates
 *              in the real world; the ice sinks and the pond kills in Kabir's.
 *   2 Nails  - the result held on screen, with the two worlds marked against each
 *              other and one short takeaway.
 *
 * Canvas: a winter pond that freezes, slabs of ice falling, fish with faces.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, alpha, darken, lighten } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { Pond, POND, FISH_N } from './IceKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** The season chips along the top, one per event the arc reaches. */
const SEASONS = ['autumn', 'January', 'March', 'next winter'];

export class IceLatticeSceneSinkingIce extends StoryScene {
  static CONTINUOUS = true;   // the pond and its fish are alive on every beat; there is no rest state
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A pond in cross-section through a winter. On the real setting the surface freezes into a lid that floats, the ' +
    'deep water stays at 4 degrees and three fish swim in it until spring, when the lid melts. On Kabir\'s setting ' +
    'the first ice forms at the surface and sinks, more forms and sinks, the pond fills with ice from the bottom and ' +
    'is solid to the top by midwinter with the fish frozen in; in spring the floor ice has no lid to insulate it and ' +
    'the whole pond melts, so the next winter kills again.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Real cage: open', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's cage: tight", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the winter' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._pond = new Pond('open');
    this._dialled = false;
    this._committed = false;
    this._verdictAt = -1;
    this._done = false;
  }

  enter(stage) {
    this._committed = false;
    this._verdictAt = -1;
    this._done = false;
    this._pond.reset(this.mode === 'on' ? 'tight' : 'open');
    // The winter does not start on its own: the learner turns the dial or presses Run.
  }

  isControlHidden(id) { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id !== 'run' && this._pond.busy; }

  getControlValue() { return undefined; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._verdictAt = -1;
      this._done = false;
      this._pond.reset(id === 'on' ? 'tight' : 'open');
      if (this.stage >= S_RUN) this._pond.start();
    } else if (id === 'run') {
      this._verdictAt = -1;
      this._done = false;
      this._pond.reset(this.mode === 'on' ? 'tight' : 'open');
      this._pond.start();
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_SETUP) {
      this._committed = true;
      this.requestUiUpdate?.();
      return;
    }
    if (p.x > POND.x0 - 20 && p.x < POND.x1 + 20 && p.y > POND.y0 - 40 && p.y < POND.y1 + 20) {
      this._pond.start();
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    this._pond.step(d);
    if (this._verdictAt >= 0 && this._verdictAt < 4) this._verdictAt += d;
    const done = this._pond.log.length >= 4 && !this._pond.busy;
    if (done && this._verdictAt < 0) {
      this._verdictAt = 0;
      this._done = true;
      if (this.mode === 'off') this.celebrate(W / 2, 250, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() { return this._pond.busy; }

  /** The season the arc has reached, as a chip. */
  _season(ctx, c) {
    const u = this._pond.u;
    const i = u < 0.12 ? 0 : u < 0.55 ? 1 : u < 0.8 ? 2 : 3;
    return SEASONS[i];
  }

  _drawDial(ctx, c, t, kabir) {
    const dx = 68, dy = 448;
    ctx.save();
    ctx.beginPath();
    ctx.arc(dx, dy, 26, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx, dy, 22, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx, dy, 14, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(dx, dy, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * (kabir ? 1.5 : 0.5));
    ctx.strokeStyle = kabir ? c.bad : c.good;
    ctx.lineWidth = 4;
    ctx.stroke();
    const a = (kabir ? 0.75 : 0.25) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(dx + Math.cos(a) * 6, dy + Math.sin(a) * 6);
    ctx.lineTo(dx + Math.cos(a) * 13, dy + Math.sin(a) * 13);
    ctx.strokeStyle = kabir ? c.bad : c.good;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = kabir ? c.bad : c.good;
    ctx.fill();
    ctx.restore();
    pill(ctx, c, kabir ? 'tight cage' : 'open cage', dx, 502, { bg: kabir ? c.bad : c.good, size: 14 });
    drawKabir(ctx, c, 628, 486, 0.58, kabir ? 'proud' : 'think', t);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const p = this._pond;
    const kabir = this.mode === 'on';
    p.draw(ctx, c, t);

    // The dial, drawn on the canvas too so its position reads in a still. It stays
    // hidden on the setup beat: the learner has not committed a prediction yet.
    if (this.stage === S_SETUP) {
      const q = popAt(this.age, 0.4);
      if (q) pill(ctx, c, 'how does a pond freeze here?', W / 2, 40, { bg: c.warning, size: 16, ...q });
      if (!this._committed) {
        pill(ctx, c, 'tap to lock your prediction', W / 2, 72, {
          bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
        });
      } else {
        pill(ctx, c, 'prediction locked in', W / 2, 72, { bg: c.labelMuted, size: 14 });
      }
      drawKabir(ctx, c, 628, 486, 0.58, this._committed ? 'oops' : 'think', t);
      return;
    }
    this._drawDial(ctx, c, t, kabir);

    // The season chip, and the arc's own words as they land.
    pill(ctx, c, this._season(ctx, c), POND.x0, 60, { bg: c.accent, size: 15, align: 'left' });
    pill(ctx, c, 'four months, 18 s', POND.x1, 60, { bg: c.labelMuted, size: 14, align: 'right' });
    const last = p.log.length ? p.log[p.log.length - 1] : null;
    if (this.stage === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial, then the winter runs', 380, 444, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (last && p.u < 0.999) {
        pill(ctx, c, last.text, 380, 444, { bg: kabir ? c.bad : c.accent, size: 15 });
      }
    }

    if (this.stage === S_NAILS) {
      // Both worlds on screen at once, marked against what really happens.
      const q = popAt(this.age, 0.2);
      const r = popAt(this.age, 0.5);
      pill(ctx, c, 'real: the lid floats', 140, 444, { bg: c.good, size: 14, align: 'left', ...(q ?? {}) });
      pill(ctx, c, 'bent molecule \u2192 open cage', 340, 444, { bg: c.accent, size: 14, align: 'left', ...(r ?? {}) });
      pill(ctx, c, kabir ? 'packed tight: the fish die' : 'holes in the cage: it floats', 300, 492, {
        bg: kabir ? c.bad : c.good, size: 15,
      });
    }

    if (this._done) {
      const q = popAt(this._verdictAt, 0);
      const bg = kabir ? c.bad : c.good;
      const text = kabir
        ? `${FISH_N} fish frozen by January`
        : `the fish live in the 4 \u00b0C water`;
      pill(ctx, c, text, 300, 492, { bg, size: 16, ...(q ?? {}) });
    }
  }
}
