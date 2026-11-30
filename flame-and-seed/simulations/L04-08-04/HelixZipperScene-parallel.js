/**
 * HelixZipperScene-parallel - blk-l04-08-04-s05 (what-if). Kabir's parallel
 * helix: he runs both strands the same way round, so every base meets the wrong
 * face. Turn the dial and watch the zip try and fail.
 *
 * Beats (splitSteps() counts 3):
 *   0 setup  - the two rails with their arrows set the same way, and the
 *              question "do the pairs still form?" as a chip. Every control is
 *              hidden, so the learner has to commit before the dial appears.
 *   1 run    - the dial. OFF: the real antiparallel helix, rungs clicking into
 *              place, two bonds on an A-T rung and three on a G-C one, and the
 *              zip closing. ON: both strands the same way, so no bond forms at
 *              all, the bases meet at the wrong angle, the rails kink, and the
 *              zip stalls three rungs in.
 *   2 nails  - the result stays on screen with the two counts side by side, and
 *              the takeaway chips.
 *
 * Canvas: the rungs clicking in, the rail kinking and the zip stalling are all
 * motion; labels are chips only.
 *
 * A note on the physics, logged in GENERATION-LOG.md: the slide says that in a
 * parallel duplex "G and C manage one bond instead of three". They do not. Run
 * both strands the same way and every base faces the wrong edge, so no hydrogen
 * bond forms on any rung - which is exactly why the pairs gape. The scene draws
 * the zero-bond version, which is what really happens.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawShelf, pill, popAt, mix, darken, outBack,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  AMP, PHI, underRow, drawRail, drawStrandAxis, drawBaseToken, bondsOf,
  PARALLEL_ZIP_MAX, parallelKink,
} from './HelixZipperKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

/**
 * The parallel board: two rails, drawn flat so the kink shows. The strand is
 * this scene's own eight letters (ATGCATGC, so four two-bond rungs and four
 * three-bond ones), and its partner is the swapped row.
 */
const PAR_STRAND = 'ATGCATGC';
const N_RUNG = PAR_STRAND.length;
const PX0 = 128, PPITCH = 56, PR = 15;
const PX1 = PX0 + (N_RUNG - 1) * PPITCH;
const PYC = 246, PHALF = 54, PGAP = 26;
const AXIS_DY = 58;
const RUN_S = 1.7, ZIP_S = 2.0, FLASH_S = 0.3;
const BONDS_REAL = 2;                    // what a rung of this stretch really makes

export class HelixZipperSceneParallel extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy() - only the zip and the kink move
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s parallel helix. Both strands are set to run the same way, from five-prime to three-prime, and the ' +
    'question is whether the pairs still form. With the real antiparallel setting, every adenine meets a thymine ' +
    'with two hydrogen bonds and every guanine meets a cytosine with three, and the zip closes all the way. With ' +
    'both strands running the same way, every base faces the wrong edge, no hydrogen bond forms on any rung, the ' +
    'rails kink where the pairs should be and the zip stalls after three rungs. Antiparallel is not a ' +
    'convention: it is the only way the pairs fit.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Both strands run the same way: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Both strands run the same way: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'zip', label: 'Try the zip' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._dialled = false;
    this._zipU = 1;             // 0 open .. 1 closed
    this._zipWant = 1;
    this._zipT = -1;
    this._kink = 0;             // 0 straight .. 1 kinked
    this._kinkWant = 0;
    this._flash = -1;           // seconds since the last rung clicked in; -1 = none yet
    this._clicked = 0;          // rungs clicked so far
    this._said = false;
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    this._dialled = false;
    if (stage === S_NAILS) {
      this._dialled = true;
      this.mode = 'on';
      this._zipWant = PARALLEL_ZIP_MAX;
      this._kinkWant = 1;
      this._startZip();
      this._said = true;
    } else {
      this.mode = 'off';
      this._zipWant = 1;
      this._kinkWant = 0;
      this._zip = 1;
      this._kink = 0;
      this._zipT = -1;
      this._clicked = 0;
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden() {
    return this.stage === S_SETUP;               // the prediction comes first
  }

  isControlDisabled() { return this._zipT >= 0; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') this._setMode(id);
    else if (id === 'zip') { this._startZip(); this._dialled = true; }
    this.requestUiUpdate?.();
  }

  _setMode(id) {
    this.mode = id;
    this._dialled = true;
    this._zipWant = id === 'on' ? PARALLEL_ZIP_MAX : 1;
    this._kinkWant = id === 'on' ? 1 : 0;
    this._startZip();
  }

  _startZip() {
    this._zipFrom = this._zip;
    this._kinkFrom = this._kink;
    this._zipT = 0;
    this._clicked = 0;
    this._flash = -1;
    this.animateFor?.();
  }

  // -- Pointer: a tap on the ladder is a tap on the dial ---------------------------------------

  pointerUp(p) {
    if (this.stage === S_SETUP) return;
    if (p.y < 120 || p.y > 430) return;
    this._setMode(this.mode === 'on' ? 'off' : 'on');
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    // The ring a rung gets as it clicks in lasts FLASH_S and then goes away,
    // so nothing here keeps counting after the zip has finished.
    if (this._flash >= 0) { this._flash += d; if (this._flash > FLASH_S) this._flash = -1; }
    if (this._zipT < 0) return;
    this._zipT += d;
    const u = Math.min(1, this._zipT / ZIP_S);
    const k = outBack(u);
    this._zip = this._zipFrom + (this._zipWant - this._zipFrom) * k;
    this._kink = this._kinkFrom + (this._kinkWant - this._kinkFrom) * k;
    // the rungs click in one at a time as the zip runs
    const n = Math.floor(u * N_RUNG * 1.25);
    if (n > this._clicked && n <= N_RUNG) {
      this._clicked = n;
      this._flash = 0;
      if (n === N_RUNG && this._zipWant >= 0.99) this.celebrate(W / 2, 200, 26);
    }
    if (u >= 1) { this._zip = this._zipWant; this._kink = this._kinkWant; this._zipT = -1; }
  }

  busy() { return this._zipT >= 0; }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    pill(ctx, c, "Kabir's parallel helix", 20, 32, { bg: c.s5, size: 15, align: 'left' });
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else this._drawWorld(ctx, c, t);
  }

  /** The prediction beat: the situation and the question, nothing to press. */
  _drawSetup(ctx, c, t) {
    drawShelf(ctx, c, 40, 640, 364);
    this._drawLadder(ctx, c, 1, 0, t);
    const q = popAt(this.age, 0.5);
    pill(ctx, c, "Kabir's model: both arrows the same way", W / 2, 404, { bg: c.labelMuted, size: 15, ...(q || { scale: 0.8 }) });
    pill(ctx, c, 'no bonds drawn yet', W / 2, 444, { bg: c.labelMuted, size: 14, ...(popAt(this.age, 0.7) || { scale: 0.8 }) });
    pill(ctx, c, 'predict: do the pairs still form?', W / 2, 486, {
      bg: c.warning, size: 17, ...(popAt(this.age, 1.0) || { scale: 0.8 }),
    });
    drawKabir(ctx, c, 620, 132, 0.5, 'proud', t);
  }

  /**
   * The two rails and the rungs between them. `u` is how far the zip has got
   * (1 = closed) and `kink` how far the rails have bent. A rung inside the zip
   * shows its real pair; a rung outside it is a gap, and in the parallel world
   * every rung is a pair that cannot bond at all.
   */
  _drawLadder(ctx, c, u, kink, t) {
    // The setup beat already shows Kabir's world, arrows the same way: the
    // learner has to spot that before the dial says it. The run beat draws the
    // same geometry once the dial has picked the world.
    const on = this.stage === S_SETUP || this.mode === 'on';
    const closed = Math.floor(u * N_RUNG + 1e-6);
    const topY = new Array(N_RUNG);
    const botY = new Array(N_RUNG);
    for (let i = 0; i < N_RUNG; i++) {
      // the twist, the same one every helix in this lesson has
      const tw = Math.sin(i * PHI) * AMP;
      if (on) {
        // the kink: the rails are pushed apart where the wrong faces meet
        const k = parallelKink(i, N_RUNG, kink);
        topY[i] = PYC - PHALF - k * PGAP * 0.95 + tw;
        botY[i] = PYC + PHALF + k * PGAP * 0.65 - tw;
      } else {
        topY[i] = PYC - PHALF + tw;
        botY[i] = PYC + PHALF - tw;
      }
    }
    // the two direction axes, one above the top rail and one below the bottom
    drawStrandAxis(ctx, c, {
      x0: PX0 - 34, x1: PX1 + 34, y: PYC - PHALF - AXIS_DY, left: "5'", right: "3'", dir: 1, col: c.s1,
    });
    drawStrandAxis(ctx, c, {
      x0: PX0 - 34, x1: PX1 + 34, y: PYC + PHALF + AXIS_DY, left: on ? "5'" : "3'",
      right: on ? "3'" : "5'", dir: on ? 1 : -1, col: on ? c.s6 : c.s4,
    });
    // the two backbones
    drawRail(ctx, c, topY.map((y, i) => ({ x: PX0 + i * PPITCH, y, r: PR })), mix(c.labelMuted, c.bgSurface, 0.2));
    drawRail(ctx, c, botY.map((y, i) => ({ x: PX0 + i * PPITCH, y, r: PR })), mix(c.labelMuted, c.bgSurface, 0.2));
    // the rungs
    for (let i = 0; i < N_RUNG; i++) {
      const x = PX0 + i * PPITCH;
      const a = PAR_STRAND[i], b = underRow(PAR_STRAND)[i];
      const zipped = i < closed;
      if (zipped && !on) {
        // the real pair, with the bonds that rung really makes
        const nb = bondsOf(a);
        for (let k = 0; k < nb; k++) {
          const ox = x + (k - (nb - 1) / 2) * 8;
          ctx.beginPath();
          ctx.moveTo(ox, topY[i] + PR * 0.8); ctx.lineTo(ox, botY[i] - PR * 0.8);
          ctx.strokeStyle = c.warning;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([3, 4]);
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.setLineDash([]);
        }
        drawBaseToken(ctx, c, a, x, topY[i], PR, t, {});
        drawBaseToken(ctx, c, b, x, botY[i], PR, t, {});
        const age = this._flash;
        if (age >= 0 && i === this._clicked - 1) {
          ctx.save();
          ctx.globalAlpha *= Math.max(0, 1 - age / FLASH_S);
          ctx.beginPath();
          ctx.arc(x, (topY[i] + botY[i]) / 2, PR + 14 * Math.min(1, age / FLASH_S), 0, Math.PI * 2);
          ctx.strokeStyle = c.good;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
        continue;
      }
      // an unzipped rung, or a rung in the parallel world: the two bases gape
      // and no bond joins them
      const gap = (on ? (this.stage === S_SETUP ? 0.5 : 1) : 0.5) * PGAP * (zipped ? 1 : 0.55);
      drawBaseToken(ctx, c, a, x, topY[i] - gap, PR, t, {});
      drawBaseToken(ctx, c, b, x, botY[i] + gap, PR, t, {});
      if (on && this.stage !== S_SETUP) {
        // the mark goes in the gap, where a bond would be: it never covers a base.
        // On the prediction beat it is withheld, so the learner has to decide.
        drawNoBond(ctx, c, x, (topY[i] + botY[i]) / 2, 9);
      }
    }
  }

  /** The run and nails beats: the ladder in whichever world the dial picked. */
  _drawWorld(ctx, c, t) {
    const on = this.mode === 'on';
    const u = this._zip;
    this._drawLadder(ctx, c, u, this._kink, t);
    // Kabir is in the room for the whole run, and his face is the verdict
    drawKabir(ctx, c, 96, 486, 0.55, on ? 'oops' : 'proud', t);
    if (this.stage === S_NAILS) this._drawNails(ctx, c, t);
    else this._drawRunFoot(ctx, c, t);
  }

  _drawRunFoot(ctx, c, t) {
    const on = this.mode === 'on';
    if (on) {
      const stalled = this._zipT < 0 && this._zip < 0.99;
      pill(ctx, c, 'the zip will not close', 660, 414, { bg: c.bad, size: 17, align: 'right' });
      pill(ctx, c, stalled ? 'it stalls after three rungs' : 'the rails are still bending', 660, 458, {
        bg: c.s6, size: 15, align: 'right',
      });
      return;
    }
    if (this._zipT >= 0 || this._zip < 0.99) {
      pill(ctx, c, 'the rungs are clicking into place', 660, 458, { bg: c.flame, size: 16, align: 'right' });
      return;
    }
    pill(ctx, c, 'the zip is closed', 660, 414, { bg: c.good, size: 17, align: 'right' });
    pill(ctx, c, 'two bonds on an A-T rung, three on a G-C one', 660, 458, { bg: c.warning, size: 15, align: 'right' });
  }

  _drawNails(ctx, c, t) {
    const on = this.mode === 'on';
    if (on) {
      pill(ctx, c, 'antiparallel is the only way the pairs fit', W / 2, 100, {
        bg: c.good, size: 17, ...(popAt(this.age, 0.3) || { scale: 0.7 }),
      });
    }
    // the two worlds, counted side by side
    pill(ctx, c, 'real antiparallel', 400, 414, { bg: c.s1, size: 15 });
    pill(ctx, c, 'both the same way', 600, 414, { bg: c.s6, size: 15 });
    pill(ctx, c, 'closes: 2 bonds a rung', 400, 458, { bg: c.good, size: 14 });
    pill(ctx, c, 'stalls: 0 bonds', 600, 458, { bg: c.bad, size: 14 });
  }
}

/**
 * The mark for a rung that cannot bond: a small red cross where the hydrogen
 * bonds should be, in the gap between the two bases. It is drawn in the gap and
 * not on the base, so the learner can still read which two bases failed to pair.
 */
function drawNoBond(ctx, c, x, y, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(c.bad, 0.4); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = c.bad; ctx.fill();
  ctx.strokeStyle = c.bgDeep;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.42, y - r * 0.42); ctx.lineTo(x + r * 0.42, y + r * 0.42);
  ctx.moveTo(x + r * 0.42, y - r * 0.42); ctx.lineTo(x - r * 0.42, y + r * 0.42);
  ctx.stroke();
  ctx.restore();
}
