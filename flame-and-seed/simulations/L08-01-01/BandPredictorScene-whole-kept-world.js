/**
 * BandPredictorScene-whole-kept-world - blk-l08-01-01-s06 (what-if). Kabir's
 * whole-kept world: the original helix is preserved untouched and a new one is
 * built alongside it. The dial turns that world on, and the world changes -
 * the copier has no strand to build on, the centrifuge gives a heavy band and
 * a light one that nobody has ever measured, and every error in the whole
 * culture lands on a copy while one original sits there for a lifetime, never
 * touched. Turned off, the real world unzips and pairs instead.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's world on the bench, the tube empty, and the question:
 *             what bands, and by what mechanism? Every control is hidden until
 *             the prediction is committed.
 *   1 run   - the "Copying is whole-kept" dial. Turning it runs the centrifuge
 *             again, changes the bands, and shows the copier stuck at a closed
 *             helix. The error panel then says what each world would do.
 *   2 nails - the real reading stays on screen with the two takeaway chips.
 *
 * Canvas: the spinning tube, the helix unzipping and the copier's arm are all
 * motion, so this is a canvas scene. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, pill, popAt, mix, alpha, darken, rr } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  tubeGeom, drawTubeRig, drawMotes, drawSwirl, drawWeightedHelix,
  drawCopier, drawClosedShell, drawCellPair, panelCard, chipOff, Centrifuge, STRAND, UNDER,
} from './BandKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/** The bench: the world panel on the left, the tube on the right, the cells below. */
const PANEL = { x: 20, y: 60, w: 300, h: 250 };
const MEC = { cx: PANEL.x + 150, y: 190, pitch: 25, half: 24, r: 11, amp: 7 };
const TUBE = { cx: 480, top: 78, h: 232, w: 92 };
const CELLS = { x: 20, y: 366, w: 640, h: 134, head: 382, cy: 430, xs: [100, 250, 400, 550] };
const NO_OPEN = new Array(STRAND.length).fill(0);

/** How long the world takes to rebuild itself after the dial is turned. */
const UNZIP_S = 0.8, BUILD_S = 1.4;
const HOLD_S = 0.6;                     // the world holds still while the lid shuts
const WORLD_S = HOLD_S + UNZIP_S + BUILD_S + 0.4;

/** The four divisions the error panel looks at. */
const CELLS_N = 4;

export class BandPredictorSceneWholeKeptWorld extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s whole-kept world against the real one. The dial chooses. Switched on, the original helix is kept ' +
    'sealed and a new one is built alongside it, so after reading the two old strands the copier would have to ' +
    'peel the two new strands off and pair them with each other, and no enzyme is known to do that. Spun in the tube, that ' +
    'world gives a heavy band and a light one, a pattern nobody has ever measured, while the real tube after one ' +
    'division gives a single band halfway. Four divisions on, the whole-kept world leaves one original untouched ' +
    'for ever and puts every error on the copies; in the real world every helix keeps one strand of the helix ' +
    'it was copied from, and the errors are spread across the copies. Switched off, the real result comes back: unzip and pair, and every daughter keeps one old strand ' +
    'and one new one.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Whole-kept copying: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Whole-kept copying: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'spin', label: 'Spin it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._rig = new Centrifuge();
    this._dialled = false;
    this._wT = -1;
    this._found = false;
    this._readOk = false;
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    this._rig.reset();
    this._dialled = false;
    this._wT = -1;
    // the setup beat shows the world being questioned; the run and the nails
    // beats come back to the real world, which is what they are about
    this.mode = stage === S_SETUP ? 'on' : 'off';
    this._readOk = false;
    this._rig.run(this._worldBands(this.mode));
    this._wT = 0;
    this.requestUiUpdate?.();
  }

  /** The bands each world gives after one division in light nitrogen. */
  _worldBands(mode) {
    return mode === 'on'
      ? [{ frac: 1, share: 0.5, a: 1 }, { frac: 0, share: 0.5, a: 1 }]
      : [{ frac: 0.5, share: 1, a: 1 }];
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) { return this.stage === S_SETUP; }

  isControlDisabled(id) { return id === 'spin' && this._rig.moving; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._rig.reset();
      this._readOk = false;
      this._rig.run(this._worldBands(this.mode));
      this._wT = 0;
      this._found = false;
    } else if (id === 'spin') {
      this._readOk = false;
      this._rig.run(this._worldBands(this.mode));
      this._wT = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    const e = this._rig.step(d);
    if (e === 'done') { this._readOk = true; this.requestUiUpdate?.(); }
    if (this._wT >= 0 && this._wT < WORLD_S) {
      this._wT = Math.min(WORLD_S, this._wT + d);
      if (this._wT >= WORLD_S && this._found === false && this.stage === S_NAILS) {
        this._found = true;
        this.celebrate(W / 2, 250, 28);
      }
    }
  }

  busy() { return this._rig.moving || (this._wT >= 0 && this._wT < WORLD_S); }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 14, 666, 310);
    this._drawMechanism(ctx, c, t);
    this._drawTube(ctx, c, t);
    this._drawFoot(ctx, c, t);
  }

  // -- The world on the bench ---------------------------------------------------------------------

  _drawMechanism(ctx, c, t) {
    const on = this.mode === 'on' || this.stage === S_SETUP;
    const w = this._wT < 0 ? WORLD_S : Math.max(0, this._wT - HOLD_S);
    const unzip = Math.max(0, Math.min(1, w / UNZIP_S));
    const built = Math.round(Math.max(0, Math.min(1, (w - UNZIP_S) / BUILD_S)) * STRAND.length);

    panelCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h, null, c.s5);
    pill(ctx, c, on ? 'Kabir\'s world' : 'the real world', PANEL.x + 16, PANEL.y + 16, {
      bg: on ? c.s6 : c.s1, size: 15, align: 'left',
    });

    if (on) {
      // the sealed original, and a copier that cannot get in
      const x0 = MEC.cx - ((STRAND.length - 1) * MEC.pitch) / 2;
      const x1 = x0 + (STRAND.length - 1) * MEC.pitch;
      const shell = drawClosedShell(ctx, c, x0, x1, MEC.y, MEC.half + 6, { alpha: 0.96 });
      drawWeightedHelix(ctx, c, {
        x0, pitch: MEC.pitch, yc: MEC.y, half: MEC.half, amp: MEC.amp, r: MEC.r, t,
        top: STRAND, bot: UNDER, heavyTop: true, heavyBot: true, open: NO_OPEN,
      });
      drawCopier(ctx, c, shell.x + shell.w + 42, MEC.y + 4, 1.3, 'stuck', t, -1);
      pill(ctx, c, 'closed', MEC.cx, 106, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, 'the original, kept whole', MEC.cx, 266, { bg: c.s5, size: 15 });
      pill(ctx, c, 'no way in', MEC.cx, 296, { bg: c.bad, size: 15 });
    } else {
      // the real world, in one drawing: the duplex unzips, and a light partner
      // is then built on the strand that is left
      const open = new Array(STRAND.length).fill(0);
      const bonds = new Array(STRAND.length).fill(1);
      for (let i = 0; i < STRAND.length; i++) {
        open[i] = Math.max(0, Math.min(1, unzip * 1.7 - i * 0.12));
        bonds[i] = built > 0 ? (i < built ? 1 : 0) : 1 - open[i];
      }
      drawWeightedHelix(ctx, c, {
        x0: MEC.cx - ((STRAND.length - 1) * MEC.pitch) / 2, pitch: MEC.pitch, yc: MEC.y,
        half: MEC.half, amp: MEC.amp, r: MEC.r, t,
        top: STRAND, bot: UNDER, heavyTop: true, heavyBot: built === 0,
        open, bonds,
      });
      pill(ctx, c, 'one helix opens', MEC.cx, 106, { bg: c.s1, size: 15 });
      pill(ctx, c, 'a light partner on each', MEC.cx, 266, { bg: c.s1, size: 15 });
      pill(ctx, c, 'one old, one new', MEC.cx, 296, { bg: c.good, size: 15 });
    }

    if (this.stage === S_RUN && !this._dialled) {
      pill(ctx, c, 'turn the dial', 20, 34, { bg: c.accent, size: 16, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- The tube -----------------------------------------------------------------------------------

  _drawTube(ctx, c, t) {
    const on = this.mode === 'on' || this.stage === S_SETUP;
    pill(ctx, c, on ? 'Kabir\'s band pattern' : 'the measured pattern', TUBE.cx, 44, {
      bg: on ? c.warning : c.good, size: 15,
    });
    const g = tubeGeom(TUBE.cx, TUBE.top, TUBE.h, TUBE.w);
    const spinning = this._rig.phase === 'spin';
    const onStand = this._rig.atStand;
    drawTubeRig(ctx, c, g, onStand ? this._rig.shown : [], {
      title: null, readout: onStand, scale: onStand, dots: spinning ? 0 : 26,
    });
    if (spinning) drawSwirl(ctx, c, g, t);
    else if (onStand) drawMotes(ctx, c, g, this._rig, t);
    const phase = spinning ? 'spinning' : this._rig.moving ? 'settling' : 'read';
    pill(ctx, c, phase, TUBE.cx, 196, {
      bg: this._rig.moving ? c.accent : this._readOk ? c.good : chipOff(c), size: 16,
    });

    // the run, always marked against what was really measured
    pill(ctx, c, on ? 'world: heavy, light' : 'world: halfway', 408, 338, {
      bg: on ? c.warning : c.good, size: 14,
    });
    pill(ctx, c, 'measured: halfway', 580, 338, { bg: c.good, size: 14 });
  }

  // -- Below: the question, the error panel, or the takeaway -------------------------------------

  _drawFoot(ctx, c, t) {
    if (this.stage === S_SETUP) {
      panelCard(ctx, c, CELLS.x, CELLS.y, CELLS.w, CELLS.h, null, c.s5);
      drawKabir(ctx, c, 96, CELLS.y + 118, 1.05, 'think', t);
      pill(ctx, c, 'predict first', 250, CELLS.y + 38, { bg: c.accent, size: 17, scale: 1 + 0.05 * Math.sin(t * 5) });
      pill(ctx, c, 'which bands, and by what mechanism?', 340, CELLS.y + 82, { bg: c.s5, size: 16 });
      pill(ctx, c, 'the controls open once you have committed', 340, CELLS.y + 116, { bg: chipOff(c), size: 15 });
      return;
    }
    if (this.stage === S_NAILS) {
      panelCard(ctx, c, CELLS.x, CELLS.y, CELLS.w, CELLS.h, null, c.s5);
      const rows = [
        ['unzip and pair', c.accent],
        ['each helix keeps one parent strand', c.s1],
        ['one untouched original is a bad bet', c.warning],
      ];
      rows.forEach(([text, col], i) => {
        pill(ctx, c, text, 250, 406 + i * 40, { bg: col, size: 15, ...(popAt(this.age, 0.2 + i * 0.5) || { scale: 0.7 }) });
      });
      pill(ctx, c, 'the pairing is the mechanism', 500, 406, {
        bg: c.good, size: 15, ...(popAt(this.age, 1.7) || { scale: 0.7 }),
      });
      return;
    }
    this._drawErrors(ctx, c, t);
  }

  /**
   * What each world does with four copies' worth of errors. Whole-kept: one
   * original in the whole culture, never touched, and every error on a copy.
   * The real world: every helix keeps one strand of the helix it was copied
   * from, and the errors are spread across the copies. The two daughters are drawn as mirror images, one keeping the old top
   * strand and the other the old bottom, because that is what one old and one
   * new looks like.
   */
  _drawErrors(ctx, c, t) {
    const on = this.mode === 'on';
    panelCard(ctx, c, CELLS.x, CELLS.y, CELLS.w, CELLS.h, null, c.s5);
    pill(ctx, c, `after ${CELLS_N} divisions`, CELLS.x + 20, CELLS.head, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, on ? 'one original, all errors in the copies' : 'each keeps a parent strand, errors spread',
      CELLS.x + 200, CELLS.head, { bg: on ? c.warning : c.good, size: 14, align: 'left' });

    for (let i = 0; i < CELLS_N; i++) {
      const x = CELLS.xs[i];
      const first = i === 0;
      rr(ctx, x - 50, CELLS.cy - 29, 100, 66, 11);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x - 50, CELLS.cy - 33, 100, 66, 11);
      ctx.fillStyle = mix(c.bgSurface, c.raised, 0.5);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      if (on) {
        drawCellPair(ctx, c, x, CELLS.cy, {
          t, errors: first ? [] : [[], [0, 1, 2].slice(0, i)],
          firstTop: true, firstBot: true, secondTop: false, secondBot: false,
        });
        pill(ctx, c, first ? 'the original' : 'a copy', x, 480, {
          bg: first ? c.s5 : chipOff(c), size: 14,
        });
      } else {
        drawCellPair(ctx, c, x, CELLS.cy, {
          t, errors: [[[0], []], [[], [1]], [[2], []], [[], [0]]][i],
          firstTop: true, firstBot: false, secondTop: false, secondBot: true,
        });
        pill(ctx, c, 'parent strand', x, 480, { bg: c.s1, size: 14 });
      }
    }
  }
}
