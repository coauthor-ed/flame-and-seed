/**
 * LeafColourScene-flat-absorber - blk-l05-09-02-s05 (what-if). Kabir's black
 * leaf: replace chlorophyll's fixed rungs with a smooth ladder and the leaf
 * absorbs every colour and keeps nothing, because an electron that can sit
 * anywhere slides back down as heat before anything can catch it. The dial is
 * the whole experiment, and the eight photons are the same eight in both
 * worlds, so only the rungs differ.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's black leaf on the bench and his smooth ramp, with the
 *              predict question on a chip; every control hidden until the
 *              learner has committed to an answer.
 *   1 run   - the dial, the eight photons, and the tally of what each one did.
 *              In the smooth world every photon is absorbed, the leaf runs hot
 *              and nothing is caught; with the rungs back, the five photons out
 *              of eight that fit a rung lift an electron that is caught and
 *              passed on, the leaf stays cool, and the leaf is green again.
 *   2 nails - both worlds' numbers side by side, and the one takeaway chip.
 *
 * Canvas: photons streaming in, an electron hopping or sliding straight back
 * down, heat coming off the leaf; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, drawShelf, drawCard, rr, ellipse, mix, alpha } from '../shared/StoryKit.js';
import {
  LAY, RUNGS, bandOf, bandColOf, RUN_LEN, T_COLD, T_HOT, yOfEv, rungOf,
  drawLeaf, drawPot, drawTorch, drawBeam, drawRungs, drawSmoothRamp,
  drawHeatLines, drawElectronDot, FlatLeafRig,
} from './LeafColourKit.js';
import { drawPhoton } from '../L01-03-04/ShellLadderKit.js';
import { drawThermo } from '../shared/HillKit.js';

/** The degree sign and the times sign, written as codes so the file stays ASCII. */
const DEG = String.fromCharCode(176);

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];
/** Where the photons come in, where they land, and where the ladder stands. */
const IN = { x: 42, y: 96 };
const HIT = { x: 168, y: 246 };
const LEAF = { x: 200, y: 306, rx: 130, ry: 74 };
const BOX = { x0: 470, x1: 574, y0: 440, top: 252 };
const CARD = { x: 356, y: 62, w: 300, h: 122 };
const MID = { x: 176, y: 196 };

export class LeafColourSceneFlatAbsorber extends StoryScene {
  static CONTINUOUS = false;      // each run of eight photons is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    "Kabir's what-if leaf. With chlorophyll's fixed rungs replaced by a smooth ladder, the leaf is black: it takes "
    + 'in every colour, but the electron it lifts can stop anywhere, so it slides back down as heat before anything '
    + 'can catch it. The leaf climbs from 27 to 36 degrees and not one of the eight electrons is caught. Put the '
    + 'fixed rungs back and the leaf is green again: five of the eight photons fit a rung, each lifts one electron '
    + 'that is caught and passed on, and the leaf stays at 27 degrees. What is counted is caught electrons, one per '
    + 'photon that fits a rung, not sugar.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: "Kabir's smooth ladder: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's smooth ladder: ON", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Shine the eight again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._rig = new FlatLeafRig();
    this._dialled = false;
    this._seen = { off: false, on: false };
    this._foundAge = -1;
  }

  enter(stage) {
    this.mode = 'off';
    this._dialled = stage === S_NAILS;
    this._rig.reset(stage === S_SETUP);
    // only the run beat streams photons: setup waits for the prediction, nails is settled
    if (stage !== S_RUN) this._rig.queue = [];
    // which of the two worlds has been run is only read while the run beat is playing:
    // reset it on every beat so a resumed lesson lands exactly where a walked one does
    this._seen = { off: false, on: false };
    // the finding itself belongs to the scene, so it survives the move to nails
    if (stage === S_SETUP) this._foundAge = -1;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled(id) { return id === 'again' ? this._rig.busy : false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._rig.reset(id === 'on');
    } else if (id === 'again') {
      this._dialled = true;
      this._rig.start();
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._foundAge >= 0) this._foundAge += d;
    const ev = this._rig.step(d);
    if (ev === 'caught' || ev === 'slid') this.requestUiUpdate?.();
    if (this.stage === S_RUN && this._rig.done && !this._seen[this.mode]) {
      this._seen[this.mode] = true;
      if (this._seen.off && this._seen.on && this._foundAge < 0) {
        this._foundAge = 0;
        this.celebrate(LEAF.x, LEAF.y - 60, 32);
      }
      this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._rig.busy) return true;
    if (this._foundAge >= 0 && this._foundAge < 1.4) return true;
    return false;
  }

  // -- draw ---------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rig;
    drawShelf(ctx, c, 0, W, LAY.bench);
    drawPot(ctx, c, { x: LEAF.x, baseY: LAY.bench, w: 70, h: 54, stem: 26 });
    drawLeaf(ctx, c, {
      ...LEAF, k: r.leafK, t, face: true,
      mood: r.smooth && r.leafK < 0.5 ? 'hot' : null,
    });
    const col = r.key ? bandColOf(c, r.key) : c.s1;
    drawBeam(ctx, c, IN.x, IN.y, HIT.x, HIT.y, col, { k: 0.85 });
    drawTorch(ctx, c, { torch: { x: 34, y: 88 }, s: 1.3, rot: 0.62 });
    this._photon(ctx, c, t);
    if (r.smooth) {
      drawSmoothRamp(ctx, c, BOX, { col: c.s7 });
      if (r.heatAge >= 0) drawHeatLines(ctx, c, LEAF.x, LEAF.y - LEAF.ry - 4, r.heatAge, c.flame);
    } else {
      drawRungs(ctx, c, BOX, { nm: r.phase === 'act' ? bandOf(r.key).nm : null });
    }
    this._electron(ctx, c, t);
    this._card(ctx, c, t);
    this._chips(ctx, c, t);
  }

  /** The photon in, and what the leaf does with it. */
  _photon(ctx, c, t) {
    const r = this._rig;
    if (!r.key) return;
    const col = bandColOf(c, r.key);
    if (r.phase === 'fly') {
      drawPhoton(ctx, c, IN.x, IN.y, HIT.x, HIT.y, col, r.k, t);
      return;
    }
    if (r.phase !== 'act') return;
    if (r.smooth) {
      const g = 1 - Math.min(1, r.k);
      ctx.beginPath();
      ctx.arc(HIT.x, HIT.y, 14 + 14 * g, 0, Math.PI * 2);
      ctx.fillStyle = alpha(col, 0.35 * g);
      ctx.fill();
      return;
    }
    if (r.lastUp) {
      const g = 1 - Math.min(1, r.k);
      ctx.beginPath();
      ctx.arc(HIT.x, HIT.y, 14 + 12 * g, 0, Math.PI * 2);
      ctx.fillStyle = alpha(col, 0.32 * g);
      ctx.fill();
      return;
    }
    drawPhoton(ctx, c, HIT.x, HIT.y, HIT.x + 190, HIT.y - 130, col, Math.min(1, r.k), t);
  }

  /** The electron, on the rung it reached or sliding back down the ramp. */
  _electron(ctx, c, t) {
    const r = this._rig;
    if (r.ev <= 0.02) return;
    const i = rungOf(bandOf(r.key ?? 'red').nm);
    const x = r.smooth
      ? BOX.x0 + 26
      : BOX.x0 + (BOX.x1 - BOX.x0) / RUNGS.length * ((i < 0 ? 0 : i) + 0.5);
    const col = r.key ? bandColOf(c, r.key) : c.s7;
    drawElectronDot(ctx, c, x, yOfEv(BOX, r.ev), col, { alpha: Math.min(1, r.k * 2) });
  }

  /** The tally card while the run is going, both worlds side by side after. */
  _card(ctx, c, t) {
    const r = this._rig;
    if (this.stage === S_SETUP) return;             // the tally would give the answer away
    if (this.stage === S_NAILS) { this._verdict(ctx, c); return; }
    const b = CARD;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    let px = b.x + 14;
    px += pill(ctx, c, r.smooth ? 'no rungs' : 'fixed rungs', px, b.y + 24, {
      bg: r.smooth ? c.warning : c.good, size: 14, align: 'left',
    }).w + 8;
    pill(ctx, c, `${r.sent} of ${RUN_LEN}`, b.x + b.w - 14, b.y + 24, {
      bg: r.done ? c.accent : c.labelMuted, size: 14, align: 'right',
    });
    const dx = (b.w - 28) / RUN_LEN;
    for (let i = 0; i < RUN_LEN; i++) {
      const x = b.x + 14 + dx * (i + 0.5);
      const y = b.y + 66;
      const dealt = i < r.sent;
      rr(ctx, x - 13, y - 16, 26, 32, 8);
      ctx.fillStyle = mix(c.raised, c.bgSurface, 0.4);
      ctx.fill();
      if (dealt && !r.smooth && i < r.caught) drawElectronDot(ctx, c, x, y, c.s7, { r: 8 });
      else if (dealt && r.smooth) {
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.fillStyle = c.flame;
        ctx.fill();
        ellipse(ctx, x - 3, y - 3, 3, 2, -0.5);
        ctx.fillStyle = alpha(c.warning, 0.8);
        ctx.fill();
      } else if (dealt) {
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.strokeStyle = alpha(c.labelMuted, 0.9);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    pill(ctx, c, 'caught', b.x + 14, b.y + 106, { bg: c.s7, size: 14, align: 'left' });
    pill(ctx, c, String(r.caught), b.x + b.w - 14, b.y + 106, {
      bg: r.caught ? c.good : c.labelMuted, size: 14, align: 'right',
    });
    // the leaf's own temperature, on a thermometer beside the plant
    const hot = r.smooth && r.slid > 3;
    drawThermo(ctx, c, 348, 424, (r.temp - 20) / 20, hot ? c.bad : c.s1);
    pill(ctx, c, `${r.temp} ` + DEG + 'C', 372, 418, {
      bg: hot ? c.bad : c.s1, size: 14, align: 'left',
    });
  }

  /** The nails beat: the two worlds' numbers, side by side. */
  _verdict(ctx, c) {
    const b = CARD;
    const p = popAt(this.age, 0.3);
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'both worlds', b.x + 14, b.y + 24, { bg: c.labelMuted, size: 14, align: 'left' });
    if (!p) return;
    pill(ctx, c, 'smooth', b.x + 14, b.y + 66, { bg: c.warning, size: 14, align: 'left', ...p });
    pill(ctx, c, '0 of 8 caught', b.x + 158, b.y + 66, { bg: c.bad, size: 13, ...p });
    pill(ctx, c, `${T_HOT} ` + DEG + 'C', b.x + b.w - 14, b.y + 66, { bg: c.bad, size: 14, align: 'right', ...p });
    pill(ctx, c, 'rungs', b.x + 14, b.y + 106, { bg: c.good, size: 14, align: 'left', ...p });
    pill(ctx, c, '5 of 8 caught', b.x + 158, b.y + 106, { bg: c.good, size: 13, ...p });
    pill(ctx, c, `${T_COLD} ` + DEG + 'C', b.x + b.w - 14, b.y + 106, { bg: c.s1, size: 14, align: 'right', ...p });
    const q = popAt(this.age, 0.9);
    if (q) pill(ctx, c, 'sodium yellow: the same rungs', 506, 218, { bg: c.accent, size: 15, ...q });
    drawThermo(ctx, c, 348, 424, (this._rig.temp - 20) / 20, c.s1);
    pill(ctx, c, `${this._rig.temp} ` + DEG + 'C', 372, 418, { bg: c.s1, size: 14, align: 'left' });
  }

  /** The chips: which world, what just happened, and what to do next. */
  _chips(ctx, c, t) {
    const r = this._rig;
    const smooth = r.smooth;
    pill(ctx, c, smooth ? "Kabir's black leaf" : 'our leaf', 20, LAY.stateY, {
      bg: smooth ? c.warning : c.good, size: 15, align: 'left',
    });
    if (this.stage === S_SETUP) {
      const p = popAt(this.age, 0.4);
      pill(ctx, c, 'predict: what colour? does it work?', MID.x, MID.y, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5), ...(p || {}),
      });
      pill(ctx, c, 'absorbs everything', 506, 120, { bg: c.warning, size: 15 });
      pill(ctx, c, 'keeps nothing', 506, 164, { bg: c.bad, size: 15 });
      return;
    }
    if (this.stage === S_NAILS) {
      if (this._foundAge >= 0) {
        const q = popAt(this._foundAge, 0.15);
        if (q) pill(ctx, c, 'fixed rungs catch it', MID.x, MID.y, { bg: c.good, size: 15, ...q });
      }
      return;
    }
    if (r.phase === 'act' && r.key) {
      const b = bandOf(r.key);
      pill(ctx, c, `${b.name}: ${r.lastUp ? 'caught' : smooth ? 'straight back down' : 'thrown back'}`, MID.x, MID.y, {
        bg: r.lastUp ? c.good : c.bad, size: 15,
      });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial', MID.x, MID.y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (r.done) {
      pill(ctx, c, smooth ? 'none caught, all heat' : `${r.caught} of ${RUN_LEN} caught`, MID.x, MID.y, {
        bg: smooth ? c.bad : c.good, size: 15,
      });
    }
  }
}
