/**
 * BandPredictorScene-labelled - blk-l08-01-01-s04 (explain). The paragraph by
 * paragraph replay of what the two real runs did to the three ideas: one band
 * halfway kills whole-kept, two bands halfway and light kill patchwork, and
 * what is left is the copying itself - the helix unzips, a new partner is
 * built on each old strand, and every daughter keeps one old strand and one
 * new one. The name for that is semi-conservative.
 *
 * Beats (splitSteps() counts 5):
 *   0 One    - the real run after one division: a single band, halfway. The
 *              scoreboard ticks half-and-half and patchwork and crosses
 *              whole-kept. Spin it again from the bar.
 *   1 Two    - the real run after two divisions: two bands, halfway and light,
 *              equal. Half-and-half ticks, patchwork is crossed.
 *   2 Copy   - the mechanism, animated: the all-heavy helix unzips, each old
 *              strand travels to its place, and a new light partner is built
 *              on each by pairing. Copy it again from the bar.
 *   3 Name   - the same picture with the name on it: one old strand and one
 *              new in every daughter.
 *   4 Fifth  - the closing image: Ajji's balance, where the heavy and the
 *              light flask read the same, beside the tube, which is the only
 *              thing that tells them apart.
 *
 * Canvas: the unzipping helix, the partners building onto it and the spinning
 * tube are all motion, so this is a canvas scene. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, popAt, alpha } from '../shared/StoryKit.js';
import { mark } from '../L04-08-03/ChargaffKit.js';
import { drawBalance } from '../shared/LabKit.js';
import {
  HYPO, realBands, hypoBands, matches, tubeGeom, drawTubeRig, drawBandStack,
  drawCentrifuge, drawSpinTrack, drawMotes, drawFlask, drawWeightedHelix, drawNitrogenLegend,
  panelCard, chipOff, Centrifuge, STRAND, UNDER, bandCountText,
} from './BandKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const S_ONE = 0, S_TWO = 1, S_COPY = 2, S_NAME = 3, S_FIFTH = 4;

/** The scoreboard on the left of beats 0 and 1, and the rig on the right. */
const BOARD = { x: 20, y: 330, w: 310, h: 170, head: 352, rows: [392, 428, 464] };
const RTUBE = { cx: 470, top: 104, h: 214, w: 88 };
const MACH = { cx: 150, y: 186 };

/** The unzip-and-pair diagram: the founding helix, then the two daughters. */
const PARENT = { x0: 50, pitch: 30, half: 28, r: 13, amp: 7 };
const RISE = 22;                       // how far a rail is pushed when its rung lets go
const DY = 226;
const DAUGHTER = [
  { x0: 286, pitch: 30, half: 28, r: 13, amp: 7, old: 'top', top: STRAND, bot: UNDER, topHeavy: true },
  { x0: 496, pitch: 30, half: 28, r: 13, amp: 7, old: 'bottom', top: STRAND, bot: UNDER, topHeavy: false },
];
const UNZIP_S = 0.8, TRAVEL_S = 1.3, BUILD_S = 1.2;
const COPY_TOTAL = UNZIP_S + TRAVEL_S + BUILD_S;
const NO_OPEN = new Array(STRAND.length).fill(0);

export class BandPredictorSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The two real runs read out one idea at a time. After one division in light nitrogen every molecule is half ' +
    'heavy, so the tube shows a single band halfway: that kills whole-kept, which predicted a heavy band and a ' +
    'light one, and leaves half-and-half and patchwork both still standing. After two divisions the tube shows ' +
    'two bands, halfway and light, in equal measure: that is exactly what half-and-half predicted, and it kills ' +
    'patchwork, which predicted a single band drifting towards light. What is left is the copying itself: the ' +
    'helix unzips, each old strand builds a new light partner on itself by pairing, and every daughter helix ' +
    'keeps one old strand and one new one. That is semi-conservative replication.';

  static CONTROLS = [
    { type: 'select', id: 'div', label: 'The run:', options: [
      { value: '1', label: 'after 1 division' }, { value: '2', label: 'after 2 divisions' },
    ] },
    { type: 'button', id: 'spin', label: 'Spin it again' },
    { type: 'button', id: 'copy', label: 'Copy it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new Centrifuge();
    this._div = 1;
    this._copyT = 0;
    this._readAge = -1;
    this._found = false;
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    this._rig.reset();
    this._readAge = -1;
    // every beat starts from the same baseline, so jumping straight to a beat
    // lands in the same state as walking there one beat at a time
    this._div = 1;
    this._found = false;
    if (stage === S_ONE || stage === S_TWO) {
      this._div = stage === S_ONE ? 1 : 2;
      this._rig.run(realBands(this._div));
    }
    if (stage === S_COPY || stage === S_NAME) { this._copyT = 0; this._found = false; }
    this.requestUiUpdate?.();
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'copy') return !(this.stage === S_COPY || this.stage === S_NAME);
    if (id === 'spin' || id === 'div') return !(this.stage === S_ONE || this.stage === S_TWO);
    return true;
  }

  isControlDisabled(id) {
    return (id === 'spin' && this._rig.moving) || (id === 'copy' && this._copying());
  }

  getControlValue(id) { return id === 'div' ? String(this._div) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'div') {
      this._div = value === '2' ? 2 : 1;
      this._readAge = -1;
      this._rig.run(realBands(this._div));
    } else if (id === 'spin') { this._readAge = -1; this._rig.run(realBands(this._div)); }
    else if (id === 'copy') { this._copyT = 0; this._found = false; }
    this.requestUiUpdate?.();
  }

  _copying() {
    return (this.stage === S_COPY || this.stage === S_NAME) && this._copyT < COPY_TOTAL;
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    const e = this._rig.step(d);
    if (e === 'done') { this._readAge = 0; this.requestUiUpdate?.(); }
    if (this._readAge >= 0) this._readAge += d;
    if (this._copying()) {
      this._copyT = Math.min(COPY_TOTAL, this._copyT + d);
      if (this._copyT >= COPY_TOTAL && !this._found) {
        this._found = true;
        this.celebrate(430, 200, 30);
      }
    }
  }

  busy() { return this._rig.moving || this._copying(); }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_COPY || this.stage === S_NAME) { this._drawDiagram(ctx, c, t); return; }
    if (this.stage === S_FIFTH) { this._drawFifth(ctx, c, t); return; }
    this._drawBoard(ctx, c, t);
  }

  // -- Beats 0 and 1: the scoreboard beside the real run -----------------------------------------

  _drawBoard(ctx, c, t) {
    const one = this._div === 1;
    pill(ctx, c, one ? 'after one division' : 'after two divisions', 20, 34, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'the real run', RTUBE.cx, 84, { bg: c.accent, size: 15 });

    const g = tubeGeom(RTUBE.cx, RTUBE.top, RTUBE.h, RTUBE.w);
    const onStand = this._rig.atStand;
    ctx.save();
    if (!onStand) ctx.globalAlpha = 0.22;
    drawTubeRig(ctx, c, g, this._rig.shown, { title: null, readout: onStand, scale: onStand, dots: 26 });
    if (onStand) drawMotes(ctx, c, g, this._rig, t);
    ctx.restore();
    if (!onStand) pill(ctx, c, 'in the machine', RTUBE.cx, 196, { bg: c.accent, size: 16 });

    drawCentrifuge(ctx, c, { cx: MACH.cx, y: MACH.y, lid: this._rig.lid, spin: this._rig.spin, t });
    drawSpinTrack(ctx, c, this._rig, MACH.cx - 49, MACH.y + 118, 148, !this._rig.moving && this._readAge >= 0);
    pill(ctx, c, this._rig.moving ? 'spinning' : 'read', MACH.cx, 152, {
      bg: this._rig.moving ? c.accent : this._readAge >= 0 ? c.good : chipOff(c), size: 15,
    });

    this._drawScoreboard(ctx, c, this._div);
    this._drawNails(ctx, c, t, this._div);
  }

  _drawScoreboard(ctx, c, gen) {
    panelCard(ctx, c, BOARD.x, BOARD.y, BOARD.w, BOARD.h, null, c.s5);
    pill(ctx, c, 'each idea said', BOARD.x + 20, BOARD.head, { bg: c.s5, size: 14, align: 'left' });
    for (let i = 0; i < HYPO.length; i++) {
      const h = HYPO[i];
      const y = BOARD.rows[i];
      const claim = hypoBands(h.key, gen);
      pill(ctx, c, h.tag, BOARD.x + 20, y, { bg: c[h.col], size: 15, align: 'left' });
      drawBandStack(ctx, c, 176, y - 15, 30, 30, claim);
      mark(ctx, c, 232, y, matches(h.key, gen), 11);
      pill(ctx, c, bandCountText(claim, true), 276, y, { bg: matches(h.key, gen) ? c.good : chipOff(c), size: 14 });
    }
  }

  _drawNails(ctx, c, t, gen) {
    const age = this._readAge < 0 ? 0 : this._readAge;
    const rows = gen === 1
      ? [['one band, halfway', c.warning], ['whole-kept is out', c.bad], ['two ideas still fit', c.accent]]
      : [['two bands, equal', c.warning], ['half-and-half is in', c.good], ['patchwork is out too', c.bad]];
    rows.forEach(([text, col], i) => {
      pill(ctx, c, text, 505, 380 + i * 50, { bg: col, size: 16, ...(popAt(age, 0.2 + i * 0.7) || { scale: 0.7 }) });
    });
  }

  // -- Beats 2 and 3: unzip, travel, pair --------------------------------------------------------

  _drawDiagram(ctx, c, t) {
    const naming = this.stage === S_NAME;
    const ct = this._copyT;
    const unzip = Math.min(1, ct / UNZIP_S);
    const travel = Math.max(0, Math.min(1, (ct - UNZIP_S) / TRAVEL_S));
    const build = Math.max(0, Math.min(1, (ct - UNZIP_S - TRAVEL_S) / BUILD_S));
    const ease = travel < 1 ? 1 - Math.pow(1 - travel, 3) : 1;
    const amp = PARENT.amp * Math.max(0, Math.min(1, (travel - 0.7) / 0.3));
    const built = Math.round(build * STRAND.length);

    pill(ctx, c, naming ? 'one old strand, one new' : 'copying', 20, 34, { bg: c.s5, size: 15, align: 'left' });
    drawNitrogenLegend(ctx, c, 82, 104, 12);

    // the founding helix while it is still whole, and as it unzips. Once the
    // unzip is finished the two halves of it ARE the two strands below, so the
    // handover is seamless - the helix is never drawn twice in one place.
    if (ct < UNZIP_S) {
      const open = new Array(STRAND.length).fill(0);
      for (let i = 0; i < STRAND.length; i++) {
        open[i] = Math.max(0, Math.min(1, unzip * 1.7 - i * 0.12));
      }
      drawWeightedHelix(ctx, c, {
        x0: PARENT.x0, pitch: PARENT.pitch, yc: DY, half: PARENT.half, amp: PARENT.amp, r: PARENT.r, t,
        top: STRAND, bot: UNDER, heavyTop: true, heavyBot: true, open,
      });
    }

    // once the strands have gone, the place they came from stays as a ghost
    if (ct >= UNZIP_S) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      drawWeightedHelix(ctx, c, {
        x0: PARENT.x0, pitch: PARENT.pitch, yc: DY, half: PARENT.half, amp: PARENT.amp, r: PARENT.r, t,
        top: STRAND, bot: UNDER, heavyTop: true, heavyBot: true,
        open: new Array(STRAND.length).fill(1),
      });
      ctx.restore();
    }

    // the two old strands: travelling, then landed and waiting for a partner
    for (let k = 0; k < 2 && ct >= UNZIP_S; k++) {
      const d = DAUGHTER[k];
      const sgn = d.old === 'top' ? -1 : 1;
      if (ct < UNZIP_S + TRAVEL_S) {
        const yFrom = DY + sgn * (PARENT.half + RISE);
        const yTo = DY + sgn * d.half;
        drawWeightedHelix(ctx, c, {
          x0: PARENT.x0 + (d.x0 - PARENT.x0) * ease,
          pitch: PARENT.pitch + (d.pitch - PARENT.pitch) * ease,
          yc: yFrom + (yTo - yFrom) * ease,
          half: 0, amp, r: d.r, t, top: d.old === 'top' ? STRAND : UNDER,
          heavyTop: true, open: NO_OPEN,
        });
      } else {
        drawWeightedHelix(ctx, c, {
          x0: d.x0, pitch: d.pitch, yc: DY, half: d.half, amp: d.amp, r: d.r, t,
          top: d.old === 'top' ? d.top : d.bot, bot: null, heavyTop: d.old === 'top', open: NO_OPEN,
          // Once the partner is being built the duplex below redraws this
          // strand in place, letters and all. Drawing them twice puts the
          // lone strand's letters on top of the partner row's, which is where
          // the checker found six overlapping letters.
          letters: built === 0,
        });
      }
    }

    // the new light partners, base by base
    if (built > 0) {
      for (const d of DAUGHTER) {
        drawWeightedHelix(ctx, c, {
          x0: d.x0, pitch: d.pitch, yc: DY, half: d.half, amp: d.amp, r: d.r, t,
          top: d.top, bot: d.bot, heavyTop: d.topHeavy, heavyBot: !d.topHeavy,
          shownTop: STRAND.length, shownBot: built, open: NO_OPEN,
        });
      }
    }

    // names under the three pictures
    pill(ctx, c, 'the founding helix', PARENT.x0 + 75, 318, {
      bg: ct < UNZIP_S + TRAVEL_S ? c.s5 : chipOff(c), size: 14,
    });
    for (const d of DAUGHTER) {
      const on = built >= STRAND.length;
      pill(ctx, c, 'one old, one new', d.x0 + ((STRAND.length - 1) * d.pitch) / 2, 318, {
        bg: on ? c.good : chipOff(c), size: 14,
      });
    }

    if (naming) this._drawName(ctx, c, t, built);
    else this._drawCopySteps(ctx, c, t, built);
  }

  _drawCopySteps(ctx, c, t, built) {
    const steps = [
      { at: 0.15, x: 178, text: 'unzips', col: c.s5 },
      { at: UNZIP_S + 0.15, x: 358, text: 'a partner on each', col: c.warning },
      { at: UNZIP_S + TRAVEL_S + 0.15, x: 548, text: 'two daughters', col: c.good },
    ];
    for (const s of steps) {
      const q = popAt(this._copyT, s.at);
      if (q) pill(ctx, c, s.text, s.x, 372, { bg: s.col, size: 15, ...q });
    }
    if (built < STRAND.length) {
      pill(ctx, c, 'pairing decides every new base', 358, 420, {
        bg: c.warning, size: 16, scale: 1 + 0.04 * Math.sin(this.clock * 5),
      });
    } else {
      pill(ctx, c, 'one old strand and one new in each', 358, 420, { bg: c.accent, size: 15 });
      pill(ctx, c, 'copy it again from the bar', 358, 470, { bg: chipOff(c), size: 15 });
    }
  }

  _drawName(ctx, c, t, built) {
    const age = this._copyT;
    pill(ctx, c, 'semi-conservative', 360, 104, {
      bg: c.good, size: 26, display: true, ...(popAt(age, 0.2) || { scale: 0.7 }),
    });
    const d = DAUGHTER[0];
    if (built >= STRAND.length) {
      pill(ctx, c, 'old', 258, 176, { bg: c.s5, size: 14, ...(popAt(age, 0.6) || { scale: 0.7 }) });
      pill(ctx, c, 'new', 258, 292, { bg: c.s1, size: 14, ...(popAt(age, 0.9) || { scale: 0.7 }) });
      this._leader(ctx, 292, 176, d.x0 + 20, DY - d.half, c.s5);
      this._leader(ctx, 292, 292, d.x0 + 20, DY + d.half, c.s1);
    }
    pill(ctx, c, 'every daughter keeps one old strand', 360, 372, {
      bg: c.accent, size: 16, ...(popAt(age, 1.1) || { scale: 0.7 }),
    });
    pill(ctx, c, 'and builds a new one on it', 360, 416, {
      bg: c.labelMuted, size: 15, ...(popAt(age, 1.5) || { scale: 0.7 }),
    });
    pill(ctx, c, 'replication', 360, 466, {
      bg: c.good, size: 17, ...(popAt(age, 1.9) || { scale: 0.7 }),
    });
  }

  _leader(ctx, x0, y0, x1, y1, col) {
    ctx.save();
    ctx.strokeStyle = alpha(col, 0.85);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(x1, y1, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.restore();
  }

  // -- Beat 4: the fifth isotope case -------------------------------------------------------------

  _drawFifth(ctx, c, t) {
    pill(ctx, c, '1958', 20, 34, { bg: c.s5, size: 15, align: 'left' });
    const r1 = pill(ctx, c, 'heavy nitrogen', 88, 34, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'the fifth and last isotope case', r1.x0 + r1.w + 10, 34, { bg: c.accent, size: 15, align: 'left' });

    drawNitrogenLegend(ctx, c, 82, 104, 12);
    drawShelf(ctx, c, 14, 666, 446);
    // Ajji's balance, with the two flasks on the pan: the reading is the same
    drawFlask(ctx, c, { cx: 145, y: 330, w: 54, h: 62, heavy: true, broth: 0.55, t, bubbles: true });
    drawFlask(ctx, c, { cx: 235, y: 330, w: 54, h: 62, heavy: false, broth: 0.5, t, bubbles: true });
    pill(ctx, c, 'heavy N', 145, 262, { bg: c.s5, size: 14 });
    pill(ctx, c, 'light N', 235, 262, { bg: c.s1, size: 14 });
    drawBalance(ctx, c, 200, 330, 100.0, { s: 1 });
    pill(ctx, c, 'same reading, both times', 200, 424, { bg: c.labelMuted, size: 15 });

    // the tube beside it, which is the thing that does tell them apart
    const g = tubeGeom(500, 196, 250, 92);
    drawTubeRig(ctx, c, g, realBands(2), { title: null, readout: true, dots: 24 });
    pill(ctx, c, 'the tube tells them apart', 500, 176, { bg: c.good, size: 16 });

    const q0 = popAt(this.age, 0.2);
    const q1 = popAt(this.age, 0.8);
    const q2 = popAt(this.age, 1.4);
    let x = 24;
    x += pill(ctx, c, 'replication', x, 500, { bg: c.accent, size: 15, align: 'left', ...(q0 || { scale: 0.7 }) }).w + 10;
    x += pill(ctx, c, 'semi-conservative', x, 500, { bg: c.good, size: 15, align: 'left', ...(q1 || { scale: 0.7 }) }).w + 10;
    pill(ctx, c, 'the pairing was the copying', x, 500, { bg: c.s1, size: 15, align: 'left', ...(q2 || { scale: 0.7 }) });
  }
}
