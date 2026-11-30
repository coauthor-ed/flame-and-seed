/**
 * HelixZipperScene - blk-l04-08-04-s02 (observe). The three things the slide
 * asks for, one per beat: unzip the helix and read the two direction arrows;
 * take the top strand alone (ATGGCA) and build its partner letter by letter,
 * then Check; zip it up and then heat an A-T rich and a G-C rich helix side by
 * side until each opens, and read the temperature off the thermometer.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the twisted ladder, 100 million times too big; the bonds are
 *               dots; the direction arrows are the sim's own.
 *   1 Unzip   - the zipped helix, the learner's own "Unzip" button. The rails
 *               part, the two direction axes come out, and they point opposite
 *               ways: 5' to 3' along the top, 3' to 5' along the bottom.
 *   2 Build   - the top strand alone. Tap a base to place it in the next empty
 *               rung, tap a filled rung to clear it, then Check. The bottom row
 *               reads T A C C G T left to right; the green "its own way: TGCCAT"
 *               chip is the learner's to earn, so it waits for every rung right;
 *               the Check marks every rung.
 *   3 Heat    - zip the built pair up (the learner's "Zip it up"), then the
 *               two-helix board: heat both slowly, watch the A-T rungs let go
 *               at 40 C and the G-C rungs at 56 C.
 *
 * Canvas: the rails part, the partner is written letter by letter, the rungs
 * snap open one after another and the mercury climbs. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, H, drawWall, drawShelf, drawCard, pill, popAt, rr,
  font, mix, alpha, darken, lighten, outBack,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  MER, MER_PARTNER, DUPLEX_KEYS, AMP, PHI,
  HeatRig, underRow, drawHelix, drawStrandAxis,
  drawHeatRow, drawHeatThermo, bondsOf, mark, drawBaseToken,
} from './HelixZipperKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_UNZIP = 1, S_BUILD = 2, S_HEAT = 3;

/** The six-letter strand, drawn big: the ladder the whole lesson is about. */
const MER_X0 = 130, MER_PITCH = 84, MER_R = 26;
const MER_X1 = MER_X0 + 5 * MER_PITCH;
const MER_HALF_ZIP = 66, MER_HALF_OPEN = 132;
const STR_TOP = 204, STR_BOT = 330;
const MARK_Y = 362;                      // the Check's own row, under the partner
const PALETTE = ['A', 'T', 'G', 'C'];
const PAL_X = [190, 295, 400, 505], PAL_Y = 444, PAL_R = 22;
const POP_S = 0.34;
const ZIP_S = 1.5;

/** The heat board: one 16-rung helix per row, with a tag and a reading. */

export class HelixZipperScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A DNA double helix drawn as a twisted ladder, a hundred million times too big. Unzip it and the two strands ' +
    'point opposite ways: the top strand runs five-prime to three-prime and the bottom runs three-prime to ' +
    'five-prime. Take the top strand alone, adenine thymine guanine guanine cytosine adenine, and build its ' +
    'partner underneath: the bottom row reads thymine adenine cytosine cytosine guanine thymine, which in its own ' +
    'five-prime to three-prime direction is thymine guanine cytosine cytosine adenine thymine. Checking the six ' +
    'rungs marks each pair right or wrong. Zip it up, then heat an adenine-thymine rich helix and a guanine-' +
    'cytosine rich helix side by side: the A-T rungs let go at forty degrees and the G-C rungs hold until ' +
    'fifty-six, so the A-T rich helix opens first.';

  static CONTROLS = [
    { type: 'button', id: 'unzip', label: 'Unzip the helix' },
    { type: 'button', id: 'zipup', label: 'Zip it up' },
    { type: 'button', id: 'clear', label: 'Clear the strand' },
    { type: 'button', id: 'check', label: 'Check' },
    { type: 'button', id: 'heat', label: 'Heat both slowly' },
  ];

  constructor(container, config) {
    super(container, config);
    this._zip = 1;             // 1 zipped, 0 unzipped
    this._zipFrom = 1;
    this._zipWant = 1;
    this._zipT = -1;           // >= 0 while the zip animation runs
    this._placed = [];         // the learner's bottom row, in build order
    this._pop = [];            // per rung, seconds since it was placed (-9: none)
    this._checked = -1;        // clock of the last Check
    this._rig = new HeatRig();
    this._heatOn = false;
    this._found = false;
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    if (stage === S_LENS || stage === S_UNZIP) {
      this._zipWant = 1; this._zip = 1; this._zipT = -1;
    }
    if (stage === S_BUILD) {
      this._zipWant = 0; this._zip = 0; this._zipT = -1;
      this._placed = []; this._pop = []; this._checked = -1;
    }
    if (stage === S_HEAT) {
      this._zipWant = 0; this._zip = 0; this._zipT = -1;
      this._heatOn = false;
      this._rig.reset();
      this._found = false;
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_UNZIP) return id !== 'unzip';
    if (this.stage === S_BUILD) return id !== 'clear' && id !== 'check';
    // the heat beat: the slide says zip first, then heat, so "Zip it up" stays
    // in the bar - and in reach of the canvas's own prompt - until the zip is done
    if (this.stage === S_HEAT) return id !== 'heat' && (id !== 'zipup' || this._heatOn);
    return true;
  }

  isControlDisabled(id) {
    if (id === 'check') return this._placed.length === 0;
    if (id === 'clear') return this._placed.length === 0;
    // nothing to heat until the pair the slide asks for has been zipped
    if (id === 'heat') return this.stage === S_HEAT && this._zip < 0.99;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'unzip') { this._zipWant = 0; this._startZip(); }
    else if (id === 'zipup') { this._zipWant = 1; this._startZip(); }
    else if (id === 'clear') { this._placed = []; this._pop = []; this._checked = -1; }
    else if (id === 'check') this._check();
    else if (id === 'heat') { this._rig.start(); this._heatOn = true; }
    this.requestUiUpdate?.();
  }

  _startZip() { this._zipFrom = this._zip; this._zipT = 0; this.animateFor?.(); }

  /** Mark every rung the learner got right or wrong, and log the answer. */
  _check() {
    this._checked = this.clock;
    this.animateFor?.();
  }

  /** A rung is right when it holds the partner of the letter above it. */
  _rungOk(i) {
    const want = underRow(MER)[i];
    return this._placed[i] === want;
  }

  // -- Pointer ----------------------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage !== S_BUILD) return;
    // the palette: place the next base
    for (let k = 0; k < PALETTE.length; k++) {
      if (Math.hypot(p.x - PAL_X[k], p.y - PAL_Y) < PAL_R + 8) {
        if (this._placed.length >= MER.length) return;
        this._placed.push(PALETTE[k]);
        this._pop.push(0);
        this._checked = -1;
        this.animateFor?.();
        return;
      }
    }
    // a filled rung: clear it, and drop everything after it
    for (let i = 0; i < MER.length; i++) {
      if (Math.hypot(p.x - this._merX(i), p.y - STR_BOT) < MER_R + 6) {
        if (i >= this._placed.length) return;
        this._placed.length = i;
        this._pop.length = i;
        this._checked = -1;
        this.animateFor?.();
        return;
      }
    }
  }

  _merX(i) { return MER_X0 + i * MER_PITCH; }

  /** Per rung: how far the bonds have gone, 0 zipped .. 1 pulled right apart. */
  _fade6() {
    const f = 1 - this._zip;
    return new Array(MER.length).fill(f);
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    if (this._zipT >= 0) {
      this._zipT += d;
      const u = Math.min(1, this._zipT / ZIP_S);
      this._zip = this._zipFrom + (this._zipWant - this._zipFrom) * outBack(u);
      if (u >= 1) {
        this._zip = this._zipWant; this._zipT = -1;
        // the zip is closed, so the heat step is the one on offer now
        if (this.stage === S_HEAT && this._zipWant === 1 && !this._heatOn) {
          this._heatOn = true;
          this.requestUiUpdate?.();
        }
      }
    }
    for (let i = 0; i < this._pop.length; i++) if (this._pop[i] >= 0) this._pop[i] += d;
    if (this.stage === S_HEAT && this._heatOn) {
      const e = this._rig.step(d);
      if (e === 'open' || (e === 'done' && this._rig.logged.at && this._rig.logged.gc)) this._checkFinding();
    }
  }

  /** The lesson's finding: the A-T helix opened, and the G-C one has too. */
  _checkFinding() {
    if (this._found || !this._rig.logged.at || !this._rig.logged.gc) return;
    this._found = true;
    this.celebrate(W / 2, 250, 30);
  }

  busy() {
    if (this._zipT >= 0) return true;
    for (let i = 0; i < this._pop.length; i++) if (this._pop[i] >= 0 && this._pop[i] < POP_S) return true;
    if (this.stage === S_HEAT && this._heatOn && (this._rig.sweeping || this._rig.moving)) return true;
    return false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 15, y - 12); g.lineTo(x - 9, y + 12);
          g.moveTo(x + 15, y - 12); g.lineTo(x + 9, y + 12);
          g.strokeStyle = c.labelMuted; g.lineWidth = 3; g.stroke();
          g.beginPath();
          for (let k = 0; k < 3; k++) { g.moveTo(x - 12 + k * 3, y - 6 + k * 6); g.lineTo(x + 12 - k * 3, y - 6 + k * 6); }
          g.strokeStyle = c.accent; g.lineWidth = 2.5; g.stroke();
        },
        text: 'drawn a hundred million\u00d7 too big',
        sub: 'a twisted ladder, not a photograph',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y - 4, 5, 0, Math.PI * 2);
          g.fillStyle = c.warning; g.fill();
          g.beginPath(); g.arc(x, y + 4, 5, 0, Math.PI * 2);
          g.fillStyle = c.s3; g.fill();
          g.beginPath(); g.moveTo(x - 17, y); g.lineTo(x - 6, y);
          g.moveTo(x + 17, y); g.lineTo(x + 6, y);
          g.strokeStyle = c.warning; g.lineWidth = 2.5; g.setLineDash([3, 3]); g.stroke();
          g.setLineDash([]);
        },
        text: 'the bonds are drawn as dots',
        sub: 'two per A-T rung, three per G-C',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 16, y - 8); g.lineTo(x + 14, y - 8);
          g.moveTo(x + 6, y - 14); g.lineTo(x + 15, y - 8); g.lineTo(x + 6, y - 2);
          g.strokeStyle = c.s4; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
          g.beginPath(); g.arc(x - 16, y + 10, 6, 0, Math.PI * 2);
          g.fillStyle = c.accent; g.fill();
        },
        text: 'the arrows are the sim\'s',
        sub: 'and heat is the Crowd\'s dial',
      },
    ];
  }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_LENS) { this._drawLensBackdrop(ctx, c, t); return; }
    if (this.stage === S_UNZIP) { this._drawUnzip(ctx, c, t); return; }
    if (this.stage === S_BUILD) { this._drawBuild(ctx, c, t); return; }
    this._drawHeat(ctx, c, t);
  }

  _drawLensBackdrop(ctx, c, t) {
    drawShelf(ctx, c, 40, 640, 300);
    drawHelix(ctx, c, {
      x0: MER_X0, pitch: MER_PITCH, yc: 150, half: 40, amp: 6, r: 18, t,
      top: MER, bot: underRow(MER),
    });
    pill(ctx, c, 'the helix, zipped', W / 2, 340, { bg: c.s5, size: 15, ...(popAt(this.age, 0.2) || { scale: 0.8 }) });
  }

  // -- Beat 1: unzip, and read the two arrows -----------------------------------------------------

  _drawUnzip(ctx, c, t) {
    const z = this._zip;
    const half = MER_HALF_ZIP + (MER_HALF_OPEN - MER_HALF_ZIP) * (1 - z);
    const yc = 272;
    pill(ctx, c, 'unzip it, then read the arrows', W / 2, 36, { bg: c.s5, size: 15, align: 'center' });
    drawHelix(ctx, c, {
      x0: MER_X0, pitch: MER_PITCH, yc, half, amp: AMP, phi: PHI, r: MER_R, t,
      top: MER, bot: underRow(MER), fade: this._fade6(),
    });
    const yTop = yc - half, yBot = yc + half;
    // the two direction axes, outside the rails, each named in the middle
    drawStrandAxis(ctx, c, {
      x0: MER_X0 - 32, x1: MER_X1 + 32, y: yTop - 46, left: "5'", right: "3'", dir: 1,
      col: c.s1, label: 'top strand',
    });
    drawStrandAxis(ctx, c, {
      x0: MER_X0 - 32, x1: MER_X1 + 32, y: yBot + 46, left: "3'", right: "5'", dir: -1,
      col: c.s4, label: 'bottom strand',
    });
    if (this._zip > 0.99) {
      pill(ctx, c, 'press Unzip', W / 2, 500, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else {
      const q = popAt(this.age - ZIP_S, 0);
      pill(ctx, c, 'the two arrows point opposite ways', W / 2, 500, { bg: c.good, size: 16, ...(q || { scale: 0.7 }) });
    }
  }

  // -- Beat 2: build the partner ------------------------------------------------------------------

  _drawBuild(ctx, c, t) {
    pill(ctx, c, 'take the top strand alone', W / 2, 36, { bg: c.s5, size: 15 });
    drawCard(ctx, c, 40, 62, 600, 366);
    // the two axes: this is the beat's whole point, so it is drawn from the start
    drawStrandAxis(ctx, c, {
      x0: MER_X0 - 32, x1: MER_X1 + 32, y: STR_TOP - 54, left: "5'", right: "3'", dir: 1, col: c.s1,
    });
    drawStrandAxis(ctx, c, {
      x0: MER_X0 - 32, x1: MER_X1 + 32, y: STR_BOT + 64, left: "3'", right: "5'", dir: -1, col: c.s4,
    });
    const under = underRow(MER);
    for (let i = 0; i < MER.length; i++) {
      const x = this._merX(i);
      // the guide between the two rows, and the bond dots once a rung is filled
      ctx.beginPath();
      ctx.moveTo(x, STR_TOP + MER_R + 6); ctx.lineTo(x, STR_BOT - MER_R - 6);
      ctx.strokeStyle = alpha(c.labelMuted, this._placed[i] ? 0.7 : 0.28);
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (this._placed[i]) {
        const nb = bondsOf(MER[i]);
        for (let k = 0; k < nb; k++) {
          const ox = x + (k - (nb - 1) / 2) * 10;
          ctx.beginPath();
          ctx.moveTo(ox, (STR_TOP + STR_BOT) / 2 - 9);
          ctx.lineTo(ox, (STR_TOP + STR_BOT) / 2 + 9);
          ctx.strokeStyle = c.warning;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }
    }
    const rungs = this._placed.map((b, i) => ({ top: MER[i], bot: b }));
    drawHelix(ctx, c, {
      x0: MER_X0, pitch: MER_PITCH, yc: (STR_TOP + STR_BOT) / 2, half: (STR_BOT - STR_TOP) / 2,
      amp: 0, r: MER_R, t, top: MER, bot: rungs.length ? rungs.map((r) => r.bot) : null,
      shownBot: rungs.length,
    });
    // the pop of each freshly placed base
    for (let i = 0; i < this._pop.length; i++) {
      const a = this._pop[i];
      if (a < 0 || a > POP_S) continue;
      ctx.save();
      ctx.globalAlpha *= Math.max(0, 1 - a / POP_S);
      ctx.beginPath();
      ctx.arc(this._merX(i), STR_BOT, MER_R + 6 * (a / POP_S), 0, Math.PI * 2);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    // the Check marks
    if (this._checked >= 0 && this._placed.length) {
      const k = Math.max(0, Math.min(1, (this.clock - this._checked) / 0.3));
      for (let i = 0; i < this._placed.length; i++) {
        if (k <= 0) break;
        ctx.save();
        ctx.globalAlpha *= k;
        mark(ctx, c, this._merX(i), MARK_Y, this._rungOk(i), 12 * (0.7 + 0.3 * k));
        ctx.restore();
      }
    }
    // the two readings of the bottom row
    const q = popAt(this.age, 0.5);
    pill(ctx, c, 'left to right: TACCGT', 190, 96, { bg: c.labelMuted, size: 14, ...(q || { scale: 0.8 }) });
    if (this._placed.length === MER.length && this._placed.every((_, i) => this._rungOk(i))) {
      const q2 = popAt(this.age, 0.8);
      pill(ctx, c, `its own way: ${MER_PARTNER}`, 500, 96, { bg: c.good, size: 14, ...(q2 || { scale: 0.8 }) });
    }
    this._drawPalette(ctx, c, t);
  }

  _drawPalette(ctx, c, t) {
    const full = this._placed.length >= MER.length;
    for (let k = 0; k < PALETTE.length; k++) {
      const b = PALETTE[k];
      const on = !full;
      ctx.save();
      ctx.globalAlpha *= on ? 1 : 0.4;
      drawPuck(ctx, c, b, PAL_X[k], PAL_Y, PAL_R);
      if (on) {
        ctx.beginPath();
        ctx.arc(PAL_X[k], PAL_Y, PAL_R + 5 + Math.sin(t * 4 + k) * 1.5, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.accent, 0.6);
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }
    pill(ctx, c, `${this._placed.length} of ${MER.length} placed`, 660, PAL_Y, { bg: c.labelMuted, size: 15, align: 'right' });
    if (!full) {
      pill(ctx, c, 'tap a base to place it', W / 2, 500, { bg: c.accent, size: 14, scale: 1 + 0.03 * Math.sin(t * 4) });
    }
  }

  // -- Beat 3: zip up, then heat both ---------------------------------------------------------------

  _drawHeat(ctx, c, t) {
    if (!this._heatOn) { this._drawZipUp(ctx, c, t); return; }
    pill(ctx, c, 'heat both slowly, side by side', W / 2, 34, { bg: c.s5, size: 15 });
    for (const k of DUPLEX_KEYS) drawHeatRow(ctx, c, k, this._rig, t);
    drawHeatThermo(ctx, c, this._rig.T);
    this._drawFoot(ctx, c, t);
  }

  _drawFoot(ctx, c, t) {
    if (this._found) {
      pill(ctx, c, 'A-T rungs let go first: two bonds, not three', W / 2, 500, { bg: c.good, size: 16, ...(popAt(this.age, 0.2) || { scale: 0.7 }) });
      return;
    }
    if (this._rig.sweeping || this._rig.moving) {
      pill(ctx, c, 'the mercury is climbing', W / 2, 500, { bg: c.flame, size: 15 });
      return;
    }
    if (this._rig.logged.at && !this._rig.logged.gc) {
      pill(ctx, c, 'the A-T rich one is open. keep heating', W / 2, 500, { bg: c.accent, size: 15 });
      return;
    }
    pill(ctx, c, 'press Heat both slowly', W / 2, 500, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
  }

  /** The last beat opens on the pair still open, waiting to be zipped. */
  _drawZipUp(ctx, c, t) {
    pill(ctx, c, 'zip it up', W / 2, 36, { bg: c.s5, size: 15 });
    const zy = 250;
    const zh = MER_HALF_OPEN + (66 - MER_HALF_OPEN) * this._zip;
    drawHelix(ctx, c, {
      x0: MER_X0, pitch: MER_PITCH, yc: zy, half: zh, amp: AMP, phi: PHI, r: MER_R, t,
      top: MER, bot: underRow(MER), fade: this._fade6(),
    });
    drawStrandAxis(ctx, c, {
      x0: MER_X0 - 32, x1: MER_X1 + 32, y: zy - zh - 44, left: "5'", right: "3'", dir: 1, col: c.s1,
    });
    drawStrandAxis(ctx, c, {
      x0: MER_X0 - 32, x1: MER_X1 + 32, y: zy + zh + 44, left: "3'", right: "5'", dir: -1, col: c.s4,
    });
    if (this._zip > 0.98) {
      const q = popAt(this.age, 0.15);
      pill(ctx, c, 'zipped. now heat it', W / 2, 470, { bg: c.good, size: 16, ...(q || { scale: 0.7 }) });
    } else {
      pill(ctx, c, 'press Zip it up', W / 2, 470, { bg: c.accent, size: 16, scale: 1 + 0.04 * Math.sin(t * 5) });
    }
  }
}

/** A base token in the palette, with its own cushion and highlight. */
function drawPuck(ctx, c, b, x, y, r) {
  drawBaseToken(ctx, c, b, x, y, r, 0, {});
}
