/**
 * HairpinFolderScene - blk-l04-07-03-s02 (observe). Bend the short strand until
 * GGCA lies against UGCC, pin the pairs and count them; then try each of the three
 * ringed sites on the long strand, one fold at a time, and read the record; then
 * fold the seventy-six letter strand into the clover leaf. That strand is the
 * length a real one runs to; its letters are a designed stand-in.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens    - letters on a backbone; the bonds are dotted; the fold is flat.
 *   1 Short   - twelve letters with GGCA and UGCC ringed. Drag the strand, or bend
 *               it back, until the two stretches meet; the pairs pin one at a time
 *               and the card counts them.
 *   2 Long    - fifty-two letters with three sites that can pair. One fold at a
 *               time, by design: the sim offers these three and keeps the record.
 *   3 Real    - seventy-six letters, four stems and three loops, splayed open.
 *               Fold it, and the clover leaf closes with twenty-eight pairs.
 *
 * Canvas: the strand hinges at its loop, a stem's arms swing together, and the
 * shape comes together letter by letter, so the folding has to be animated.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, drawCard, drawWall, mix, rr, leader, outBack,
} from '../shared/StoryKit.js';
import {
  SHORT, LONG, REAL, shortLayout, longStrand, clover, drawStrand,
  SHORT_BASE_R, LONG_BASE_R, CLOVER_R, shortBox, longSiteBox, CLOVER_BOX, drawBoard, drawSlate,
} from './HairpinKit.js';

const S_LENS = 0, S_SHORT = 1, S_LONG = 2, S_REAL = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SHORT, dwellMs: null }],
  [{ idx: S_LONG, dwellMs: null }],
  [{ idx: S_REAL, dwellMs: null }],
];

const PHI_OPEN = Math.PI / 2;
const BEND_S = 1.1, CLOSE_S = 1.0, FOLD_S = 1.9, SOLVED_S = 1.4;
const SITE_IDS = LONG.sites.map((s) => s.id);
// the slate each beat's strand lies on
const BOARD_SHORT = { x: 48, y: 64, w: 584, h: 336 };
const BOARD_LONG = { x: 48, y: 58, w: 584, h: 248 };

// A value easing from one number to another; t >= 1 means it has landed.
// home is the tween's own resting duration: a beat that lands the value without
// playing the run snaps back to it, so a mount straight onto a later beat leaves
// the same model as a walk through the earlier ones.
function makeTween(from, to, dur) { return { from, to, t: 1, dur, home: dur }; }
function tweenTo(tw, to, dur) {
  tw.from += (tw.to - tw.from) * tw.t;
  tw.to = to;
  tw.t = 0;
  tw.dur = dur;
}
function snapTween(tw, to) { tw.from = to; tw.to = to; tw.t = 1; tw.dur = tw.home; }
function tweenRun(tw, d) {
  if (tw.t >= 1) return false;
  tw.t = Math.min(1, tw.t + d / tw.dur);
  return true;
}
function tweenVal(tw) { return tw.from + (tw.to - tw.from) * (tw.t >= 1 ? 1 : outBack(tw.t)); }

export class HairpinFolderScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: every fold is covered by busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;      // the learner drags the strand into its fold
  static ARIA_LABEL =
    'A strand of RNA drawn as letters on a backbone. On the short strand, GGCA and UGCC are bent back until '
    + 'they lie against each other and zip into four pairs, with the four A letters left as a loop. On the long '
    + 'strand, three sites can each fold on their own, one at a time: three, five and seven pairs, and seven is '
    + 'the most of the three offered. The seventy-six letter strand, the length a real clover-leaf strand runs '
    + 'to but with stand-in letters, folds into a clover leaf of four stems and three loops with twenty-eight '
    + 'pairs, leaving twenty letters unpaired.';

  static CONTROLS = [
    { type: 'button', id: 'bend', label: 'Bend it back' },
    { type: 'button', id: 'straight', label: 'Straighten' },
    { type: 'select', id: 'site', label: 'Site:', options: [
      { value: 'I', label: 'I' }, { value: 'II', label: 'II' }, { value: 'III', label: 'III' },
    ] },
    { type: 'button', id: 'unfold', label: 'Unfold it' },
    { type: 'button', id: 'fold', label: 'Fold the real one' },
    { type: 'button', id: 'loose', label: 'Let it go' },
  ];

  constructor(container, config) {
    super(container, config);
    this._phi = makeTween(PHI_OPEN, PHI_OPEN, BEND_S);
    this._close = makeTween(0, 0, CLOSE_S);
    this._fold = makeTween(0, 0, FOLD_S);
    this._site = 'III';
    this._tried = {};                       // site id -> the count that site gave
    this._grab = null;                      // { x, phi } while the strand is dragged
    this._solved = [null, null, null];      // when each beat's resolve moment fired
  }

  // -- beats ----------------------------------------------------------------------

  enter(stage) {
    if (stage === S_SHORT) {
      this._grab = null;
      snapTween(this._phi, PHI_OPEN);
    } else if (stage === S_LONG) {
      this._site = 'III';
      this._tried = {};
      snapTween(this._close, 0);
    } else if (stage === S_REAL) {
      snapTween(this._fold, 0);
    }
  }

  // -- controls --------------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (st === S_SHORT) return id !== 'bend' && id !== 'straight';
    if (st === S_LONG) return id !== 'site' && id !== 'unfold';
    return id !== 'fold' && id !== 'loose';
  }

  isControlDisabled(id) {
    if (this.stage === S_SHORT) return this._grab != null;
    if (this.stage === S_LONG) return this._close.t < 1;
    return false;
  }

  getControlValue(id) { return id === 'site' ? this._site : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'bend') this._bendTo(0);
    else if (id === 'straight') this._bendTo(PHI_OPEN);
    else if (id === 'site') this._openSite(value);
    else if (id === 'unfold') tweenTo(this._close, 0, CLOSE_S);
    else if (id === 'fold') tweenTo(this._fold, 1, FOLD_S);
    else if (id === 'loose') tweenTo(this._fold, 0, FOLD_S);
    this.requestUiUpdate?.();
  }

  _bendTo(phi) {
    this._grab = null;
    tweenTo(this._phi, phi, phi === 0 ? BEND_S : 0.7);
  }

  _openSite(id) {
    if (!SITE_IDS.includes(id)) return;
    this._site = id;
    tweenTo(this._close, 1, CLOSE_S);
  }

  // -- pointer ---------------------------------------------------------------------

  pointerDown(p) {
    if (this.stage === S_SHORT) {
      const b = shortBox(tweenVal(this._phi));
      if (p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1) this._grab = { x: p.x, phi: tweenVal(this._phi) };
      return true;
    }
    if (this.stage === S_LONG) {
      if (this._close.t >= 1) {
        for (const s of LONG.sites) {
          const b = longSiteBox(s);
          if (p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1) { this._openSite(s.id); break; }
        }
      }
      return true;
    }
    if (this.stage === S_REAL
        && p.x > CLOVER_BOX.x0 && p.x < CLOVER_BOX.x1 && p.y > CLOVER_BOX.y0 && p.y < CLOVER_BOX.y1) {
      tweenTo(this._fold, this._fold.to > 0.5 ? 0 : 1, FOLD_S);
      return true;
    }
    return false;
  }

  pointerMove(p) {
    if (!this._grab) return false;
    const drag = (p.x - this._grab.x) / 200;
    this._phi.from = this._grab.phi;
    this._phi.to = Math.max(0, Math.min(PHI_OPEN, this._grab.phi - drag * PHI_OPEN));
    this._phi.t = 1;
    return true;
  }

  pointerUp() {
    if (!this._grab) return;
    const bent = tweenVal(this._phi) < PHI_OPEN * 0.45;
    this._grab = null;
    tweenTo(this._phi, bent ? 0 : PHI_OPEN, bent ? 0.7 : 0.5);
  }

  // -- model -----------------------------------------------------------------------

  update(d) {
    tweenRun(this._phi, d);
    tweenRun(this._close, d);
    tweenRun(this._fold, d);
    for (let i = 0; i < this._solved.length; i++) {
      if (this._solved[i] != null) this._solved[i] = Math.min(SOLVED_S, this._solved[i] + d);
    }
    if (this._grab) return;
    // The resolve moment is keyed to the landing, so it can never be missed by a
    // frame that happens not to be drawn, and can never fire twice.
    if (this.stage === S_SHORT && this._phi.to === 0 && this._phi.t >= 1 && this._solved[1] == null) {
      this._solved[1] = 0;
      this.celebrate(340, 240, 30);
    }
    if (this.stage === S_LONG && this._close.to === 1 && this._close.t >= 1 && this._solved[2] == null) {
      this._tried[this._site] = LONG.sites.find((s) => s.id === this._site).best;
      if (this._site === 'III') { this._solved[2] = 0; this.celebrate(515, 190, 34); }
    }
    if (this.stage === S_REAL && this._fold.to === 1 && this._fold.t >= 1 && this._solved[3] == null) {
      this._solved[3] = 0;
      this.celebrate(340, 240, 42);
    }
  }

  busy() {
    return this._phi.t < 1 || this._close.t < 1 || this._fold.t < 1
      || this._solved.some((a) => a != null && a < SOLVED_S);
  }

  // -- paint -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_REAL) { this._drawReal(ctx, c, t); return; }
    const board = this.stage === S_LONG ? BOARD_LONG : BOARD_SHORT;
    drawBoard(ctx, c, board.x, board.y, board.w, board.h);
    if (this.stage === S_LENS) {
      drawStrand(ctx, c, shortLayout(PHI_OPEN * 0.5), { seq: SHORT.seq, r: 11, bonds: false, w: 5 });
      return;
    }
    if (this.stage === S_SHORT) this._drawShort(ctx, c, t);
    else this._drawLong(ctx, c, t);
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.fillStyle = mix(c.raised, c.labelMuted, 0.5);
          g.fillRect(x - 15, y - 1.5, 30, 3);
          rr(g, x - 16, y - 9, 10, 10, 3);
          g.fillStyle = c.s2;
          g.fill();
          rr(g, x + 6, y - 9, 10, 10, 3);
          g.fillStyle = c.s3;
          g.fill();
        },
        text: 'letters on one backbone',
        sub: 'the bases are real molecules',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 14, y - 8, 9, 9, 3);
          g.fillStyle = c.s3;
          g.fill();
          rr(g, x + 5, y - 8, 9, 9, 3);
          g.fillStyle = c.s3;
          g.fill();
          g.strokeStyle = c.glass;
          g.lineWidth = 2.5;
          g.setLineDash([2, 3]);
          g.beginPath();
          g.moveTo(x - 4, y - 3.5);
          g.lineTo(x + 4, y - 3.5);
          g.stroke();
        },
        text: 'bonds: dotted lines',
        sub: 'a hydrogen bond is a pull',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.accent;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(x - 13, y + 8);
          g.quadraticCurveTo(x, y - 15, x + 13, y + 8);
          g.stroke();
          g.beginPath();
          g.moveTo(x, y - 11);
          g.lineTo(x, y + 8);
          g.stroke();
        },
        text: 'folded flat on purpose',
        sub: 'real strands fold in three dimensions',
      },
    ];
  }

  // -- the short strand ------------------------------------------------------------

  _drawShort(ctx, c, t) {
    const phi = tweenVal(this._phi);
    const lay = shortLayout(phi);
    const bent = phi < PHI_OPEN * 0.5;
    drawStrand(ctx, c, lay, { seq: SHORT.seq, r: SHORT_BASE_R, bonds: bent, w: 7 });
    const left = this._ringOf(lay, 0, 3), right = this._ringOf(lay, 8, 11);
    if (!bent) this._ringEnds(ctx, c, [left, right]);
    leader(ctx, 178, 244, left.x0 - 6, (left.y0 + left.y1) / 2, c.s2, 0.9);
    leader(ctx, 502, 244, right.x1 + 6, (right.y0 + right.y1) / 2, c.s3, 0.9);
    pill(ctx, c, 'GGCA', 128, 244, { bg: c.s2, size: 15 });
    pill(ctx, c, 'UGCC', 552, 244, { bg: c.s3, size: 15 });
    pill(ctx, c, '12 letters, one backbone', 340, 40, { bg: c.accent, size: 15 });
    if (bent) {
      const q = popAt(this.age, 0.3);
      pill(ctx, c, 'hairpin', 340, 140, { bg: c.good, size: 17, display: true, ...(q || {}) });
      leader(ctx, 340, 158, 340, 170, c.good, 0.9);
      const lq = popAt(this.age, 0.8);
      pill(ctx, c, 'loop', 170, 330, { bg: c.s2, size: 15, ...(lq || {}) });
      leader(ctx, 194, 330, 292, 326, c.s2, 0.9);
    } else {
      pill(ctx, c, 'drag the strand, or bend it back', 340, 396, {
        bg: c.accent, size: 15, scale: 1 + 0.045 * Math.sin(t * 4.5),
      });
    }
    this._readout(ctx, c, bent ? SHORT.best : 0, bent ? 12 - SHORT.best * 2 : 12, 340, 452);
    if (bent) pill(ctx, c, 'GGCA against UGCC', 340, 384, { bg: c.raised, size: 15, ink: c.label });
  }

  /** Box a run of letters, so the slide's two stretches can be ringed. */
  _ringOf(lay, i0, i1) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = i0; i <= i1; i++) {
      const p = lay.pts[i];
      x0 = Math.min(x0, p.bx); y0 = Math.min(y0, p.by);
      x1 = Math.max(x1, p.bx); y1 = Math.max(y1, p.by);
    }
    const pad = SHORT_BASE_R + 8;
    return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
  }

  /** The two stretches the slide names, ringed while they are still apart. */
  _ringEnds(ctx, c, boxes) {
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    for (const b of boxes) {
      rr(ctx, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  // -- the long strand -------------------------------------------------------------

  _drawLong(ctx, c, t) {
    const open = this._close.to < 0.5;
    const site = LONG.sites.find((s) => s.id === this._site);
    const n = open ? 0 : site.best;
    // the two sites that are not folded step back, so the one in hand reads first
    const dim = new Set();
    if (!open) for (const st of LONG.sites) {
      if (st.id === this._site) continue;
      for (let i = st.at; i < st.at + st.len; i++) dim.add(i);
    }
    const ks = {};
    ks[this._site] = tweenVal(this._close);
    drawStrand(ctx, c, longStrand(ks), {
      seq: LONG.seq, r: LONG_BASE_R, bonds: !open, w: 5, dimSet: dim,
    });
    pill(ctx, c, '52 letters, three sites that can pair', 340, 36, { bg: c.accent, size: 15 });
    // one chip per site: the result while it is folded, the numeral otherwise
    for (const st of LONG.sites) {
      const on = !open && st.id === this._site;
      const seen = this._tried[st.id] != null;
      pill(ctx, c, on ? `${n} pairs` : st.id, st.cx, 284, {
        bg: on ? c.good : c.raised, size: on ? 15 : 14, ink: on ? c.bgDeep : c.labelMuted,
      });
      void seen;
    }
    drawSlate(ctx, c, 148, 322, 384, 134);
    pill(ctx, c, 'one fold at a time', 340, 342, { bg: c.labelMuted, size: 15 });
    // the site in hand, then the count it gave: chained by measured width
    const wSite = pill(ctx, c, site.name, 178, 374, {
      bg: !open ? c.good : c.raised, size: 15, ink: !open ? c.bgDeep : c.labelMuted,
    });
    pill(ctx, c, open ? 'not folded' : `${n} pairs`, 178 + wSite.w + 12, 374, {
      bg: c.raised, size: 15, ink: c.label,
    });
    // the running record: what each site has given so far
    let rx = 178;
    for (const st of LONG.sites) {
      const seen = this._tried[st.id] != null;
      const w = pill(ctx, c, seen ? `${st.name}: ${this._tried[st.id]}` : `${st.name}: -`, rx, 406, {
        bg: seen ? c.raised : c.bgSurface, size: 14, ink: seen ? c.label : c.labelMuted, align: 'left',
      });
      rx += w.w + 8;
    }
    const bestSoFar = Math.max(0, ...Object.values(this._tried));
    if (bestSoFar >= LONG.best) {
      const q = popAt(this.age, 0.4);
      pill(ctx, c, 'most: 7 pairs', 340, 440, { bg: c.good, size: 17, display: true, ...(q || {}) });
    } else {
      pill(ctx, c, 'try all three, then read the record', 340, 440, {
        bg: c.accent, size: 15, scale: 1 + 0.045 * Math.sin(t * 4.5),
      });
    }
  }

  // -- the real strand -------------------------------------------------------------

  _drawReal(ctx, c, t) {
    const k = tweenVal(this._fold);
    const folded = k > 0.5;
    drawStrand(ctx, c, clover(k), { seq: REAL.seq, r: CLOVER_R, bonds: folded, w: 5 });
    pill(ctx, c, '76 letters, a stand-in strand', 340, 26, { bg: c.accent, size: 15 });
    if (folded) {
      const q = popAt(this.age, 0.5);
      pill(ctx, c, 'clover leaf', 340, 456, { bg: c.good, size: 17, display: true, ...(q || {}) });
      pill(ctx, c, '4 stems', 96, 246, { bg: c.raised, size: 14, ink: c.labelMuted });
      leader(ctx, 136, 246, 200, 246, c.labelMuted, 0.8);
      pill(ctx, c, '3 loops', 604, 246, { bg: c.raised, size: 14, ink: c.labelMuted });
      leader(ctx, 559, 246, 514, 246, c.labelMuted, 0.8);
    } else {
      pill(ctx, c, 'tap the strand, or fold it', 340, 456, {
        bg: c.accent, size: 15, scale: 1 + 0.045 * Math.sin(t * 4.5),
      });
    }
    this._readout(ctx, c, folded ? REAL.best : 0, folded ? REAL.n - REAL.best * 2 : REAL.n, 340, 498);
  }

  // -- the counting card -----------------------------------------------------------

  _readout(ctx, c, pairs, loose, cx, cy) {
    const w = 306, h = 40;
    const x = cx - w / 2, y = cy - h / 2;
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, `${pairs} pair${pairs === 1 ? '' : 's'}`, x + 84, cy, {
      bg: pairs ? c.good : c.raised, size: 15, ink: pairs ? c.bgDeep : c.labelMuted,
    });
    pill(ctx, c, `${loose} unpaired`, x + 226, cy, { bg: c.raised, size: 15, ink: c.labelMuted });
  }
}
