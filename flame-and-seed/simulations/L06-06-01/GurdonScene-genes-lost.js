/**
 * GurdonScene-genes-lost - blk-l06-06-01-s06 (what-if). Kabir's world, where a
 * cell throws away the genes it does not use and keeps only a fragment of the
 * tape. Put a gut cell's nucleus into an egg there and the egg can only make
 * more gut: a shapeless mass, no muscle, no nerve, no eye.
 *
 * Beats (the slide's three STEPs, splitSteps() counts 3):
 *   0 setup  - Kabir's rule, his frog already a lump, and the question the
 *              learner must answer before the dial unlocks. No controls yet.
 *   1 run    - the "Cells discard unused genes" dial. OFF is our world: the
 *              whole tape goes in and a tadpole, then a frog, comes out. ON is
 *              his: a torn tape goes in and a lump of gut lining comes out.
 *   2 nails  - the result held, with the three things his world can never do -
 *              cloning, a stem cutting, a wound healing - marked against ours.
 *
 * Canvas: the tape going in, the creature growing and the dial's pointer all
 * move; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawCard, pill, popAt, mix, darken, lighten } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  CELL_TYPES, patchOf, GurdonRig, drawTadpole, drawFrog, drawGutLump, drawTape,
  drawTypeList, span,
} from './GurdonKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

const PANEL = { x: 24, y: 66, w: 396, h: 320 };
const CARD = { x: 440, y: 66, w: 220, h: 320 };
const KNOB = { x: 400, y: 460, r: 23 };
const COSTS = ['cloning', 'a cutting', 'a wound'];

export class GurdonSceneGenesLost extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s world, where a cell throws away the genes it does not need. Predict what a gut cell\'s nucleus ' +
    'does in an egg here, then turn the dial. With genes discarded, the egg can only make gut: a shapeless mass ' +
    'of gut lining, no muscle, no nerve and no eye, because every nucleus in an adult is only a fragment of the ' +
    'tape. So nothing can be cloned, no stem cutting can grow, and a wound cannot heal with the right cell ' +
    'types. In our world, where every cell keeps the whole tape and opens only some of it, a gut nucleus makes a ' +
    'whole frog.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Cells discard unused genes: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Cells discard unused genes: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new GurdonRig({ donor: 'gut', world: 'real', bare: true });
    this.mode = 'off';
    this._dialled = false;
    this._won = false;
  }

  enter(stage) {
    this._won = false;
    this._rig.world = 'real';
    this._rig.reset('gut');
    this.mode = 'off';
    if (stage === S_NAILS) { this._dialled = true; this._rig.settle(); }
  }

  /** The learner commits to a prediction on the setup beat, so nothing is live yet. */
  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._rig.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._won = false;
      this._rig.world = id === 'on' ? 'lost' : 'real';
      this._rig.reset('gut');
      this._rig.run();
    } else if (id === 'again') {
      this._rig.world = this.mode === 'on' ? 'lost' : 'real';
      this._rig.reset('gut');
      this._rig.run();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const ev = this._rig.step(d);
    if (ev === 'grown' && !this._won && this.mode === 'off') {
      this._won = true;
      this.celebrate(PANEL.x + PANEL.w / 2, 300, 30);
    }
  }

  busy() { return this._rig.busy; }

  /** 'predict' until the dial is turned, then the world the dial names. */
  get world() { return this._dialled ? (this.mode === 'on' ? 'lost' : 'real') : 'predict'; }

  // -- Drawing -------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawPanel(ctx, c, t);
    this._drawCard(ctx, c);
    this._drawChips(ctx, c, t);
  }

  /** The world itself: the tape that goes in, and what comes out. */
  _drawPanel(ctx, c, t) {
    const rig = this._rig;
    const world = this.world;
    const lost = world === 'lost' || world === 'predict';
    const cx = PANEL.x + PANEL.w / 2;
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    pill(ctx, c, 'the tape it carries', cx, PANEL.y + 24, { bg: c.accent, size: 14 });
    drawTape(ctx, c, PANEL.x + 42, PANEL.y + 78, PANEL.w - 84, 58, t, !lost);
    if (world === 'predict' && this.stage === S_SETUP) {
      pill(ctx, c, 'already a lump of gut', cx, PANEL.y + 112, { bg: c.warning, size: 15 });
    }
    this._chevron(ctx, c, cx, PANEL.y + 146);
    pill(ctx, c, 'into an egg', cx, PANEL.y + 172, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'what grows', cx, PANEL.y + 202, { bg: c.accent, size: 14 });

    const u = rig.u;
    if (world === 'predict') {
      pill(ctx, c, 'and what does it grow?', cx, PANEL.y + 252,
        { bg: c.warning, size: 15, scale: 1 + 0.05 * Math.sin(t * 4) });
    } else if (lost) {
      if (u > 0.05) drawGutLump(ctx, c, cx, PANEL.y + 250, 0.78 * span(0, 1, (u - 0.05) / 0.6), t, 1);
      pill(ctx, c, 'a lump of gut', 302, PANEL.y + 300, { bg: c.warning, size: 15 });
    } else if (rig.frog > 0) {
      drawTadpole(ctx, c, cx - 44, PANEL.y + 242, 0.5 * (1 - rig.frog * 0.6), t,
        { g: 1, col: lighten(mix(c.bgSurface, c.s3, 0.5), 0.18) });
      drawFrog(ctx, c, cx + 4, PANEL.y + 254, 0.5 + 0.8 * Math.min(1, rig.frog * 1.15), t, 'happy');
      pill(ctx, c, 'a whole frog', 146, PANEL.y + 300, { bg: c.good, size: 15 });
    } else if (u > 0.05) {
      drawTadpole(ctx, c, cx, PANEL.y + 250, 0.6 + span(0, 1, (u - 0.05) / 0.72) * 1.5, t, {
        g: span(0, 1, (u - 0.05) / 0.3), col: lighten(mix(c.bgSurface, c.s3, 0.5), 0.18),
      });
    }
  }

  /** What the cells of the result kept, and what his world can never do. */
  _drawCard(ctx, c) {
    const rig = this._rig;
    const world = this.world;
    const lost = world === 'lost';
    const decided = world !== 'predict';
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'what the cells kept', CARD.x + 12, CARD.y + 24, { bg: c.accent, size: 14, align: 'left' });
    drawTypeList(ctx, c, { x: CARD.x, y: CARD.y + 30, w: CARD.w, h: 210 }, {
      made: !decided ? [] : lost ? (rig.u > 0.5 ? ['gut'] : []) : rig.kept,
      cross: lost && rig.u > 0.5,
    });
    if (decided) {
      if (lost && rig.u > 0.5) pill(ctx, c, 'gut only', 600, CARD.y + 296, { bg: c.warning, size: 14 });
      else if (!lost && rig.kept.length) pill(ctx, c, 'six of six', 494, CARD.y + 296, { bg: c.good, size: 14 });
    } else {
      pill(ctx, c, 'not yet', 600, CARD.y + 296, { bg: c.labelMuted, size: 14 });
    }

    pill(ctx, c, 'what could never happen', 580, 396, { bg: c.labelMuted, size: 14 });
    COSTS.forEach((name, i) => {
      const y = 428 + i * 34;
      if (decided) {
        ctx.save();
        ctx.strokeStyle = lost ? c.bad : c.good;
        ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        if (lost) { ctx.moveTo(511, y - 6); ctx.lineTo(525, y + 6); ctx.moveTo(525, y - 6); ctx.lineTo(511, y + 6); }
        else { ctx.moveTo(510, y); ctx.lineTo(516, y + 6); ctx.lineTo(526, y - 7); }
        ctx.stroke();
        ctx.restore();
      }
      pill(ctx, c, name, 534, y, {
        bg: !decided ? c.labelMuted : lost ? mix(c.bgSurface, c.labelMuted, 0.82) : c.good,
        size: 14, align: 'left',
      });
    });
  }

  _drawChips(ctx, c, t) {
    pill(ctx, c, 'Kabir\u2019s rule', 20, 30, { bg: c.s5, size: 15, align: 'left' });
    if (this.stage === S_SETUP) {
      pill(ctx, c, 'predict first', 500, 30, { bg: c.warning, size: 15 });
    } else if (this.stage === S_NAILS) {
      const a = popAt(this.age, 0.1);
      const b = popAt(this.age, 0.55);
      if (a) pill(ctx, c, 'the whole tape', 392, 30, { bg: c.good, size: 15, ...a });
      if (b) pill(ctx, c, 'only some pages open', 578, 30, { bg: c.s4, size: 15, ...b });
    }
    drawKabir(ctx, c, 88, 508, 0.46, this.mode === 'on' ? 'oops' : 'think', t);
    if (this.stage === S_RUN || this.stage === S_NAILS) {
      this._dial(ctx, c);
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 252, 414, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
    }
  }

  /** A real dial on the bench, so the what-if reads as a dial and not a menu. */
  _dial(ctx, c) {
    const { x, y, r } = KNOB;
    const on = this.mode === 'on';
    ctx.beginPath(); ctx.arc(x, y + 4, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.bgSurface, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.strokeStyle = c.stroke; ctx.lineWidth = 3; ctx.stroke();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(on ? 0 : Math.PI);
    ctx.strokeStyle = on ? c.warning : c.accent;
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r - 6, 0); ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.label; ctx.fill();
    pill(ctx, c, 'OFF', x - 58, y, { bg: on ? c.labelMuted : c.accent, size: 14 });
    pill(ctx, c, 'ON', x + 60, y, { bg: on ? c.warning : c.labelMuted, size: 14 });
  }

  _chevron(ctx, c, x, y) {
    ctx.save();
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 10); ctx.lineTo(x + 7, y); ctx.lineTo(x - 8, y + 10);
    ctx.stroke();
    ctx.restore();
  }
}
