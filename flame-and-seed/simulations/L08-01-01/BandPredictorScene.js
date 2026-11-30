/**
 * BandPredictorScene - blk-l08-01-01-s03 (observe). Meselson and Stahl's
 * band predictor: mark where you think the bands go for each of the three
 * copying ideas, then spin the real centrifuge after one division and after
 * two, and see which idea survives both.
 *
 * Beats (splitSteps() counts 4):
 *   0 Lens  - the Lens card: the flasks and tube as they used them, the bands
 *             drawn as bright bars, the three ideas drawn as cartoons.
 *   1 Draw  - three prediction cards, one per idea, each with a little tube.
 *             Tap a tube (or one of its four density labels) to mark a band;
 *             after one division on one card, after two on the next.
 *   2 Run 1 - the real centrifuge, one division. The tube comes back with a
 *             single band, halfway, and the record ticks or crosses the
 *             cards that match it.
 *   3 Run 2 - two divisions: two bands, halfway and light, equal. Then the
 *             question the slide ends on: which idea survives both?
 *
 * Canvas: the centrifuge lid, the spinning rotor, the DNA settling to its
 * density and the bands condensing out of it are all motion, so this is a
 * canvas scene. Labels are chips only; the why stays in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, pill, popAt, mix, rr } from '../shared/StoryKit.js';
import { mark } from '../L04-08-03/ChargaffKit.js';
import {
  HYPO, HYPO_KEYS, SURVIVOR, realBands, bandY, tubeGeom, drawMiniTube, drawTubeRig,
  drawCentrifuge, drawSpinTrack, drawMotes, drawFlask, drawNitrogen, drawStops, drawBandStack,
  bandCountText, panelCard,
  chipOff, chipTint, Centrifuge,
} from './BandKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_DRAW = 1, S_RUN1 = 2, S_RUN2 = 3;

/** The three prediction cards, the four stops a band can be marked at, and the run board. */
const PANEL = { x0: 20, y: 62, w: 208, h: 372, gap: 8 };
const MT = { w: 76, h: 208, top: 120, cxOff: 156 };
const TAPS = [
  { frac: 1, name: 'heavy' },
  { frac: 0.5, name: 'halfway' },
  { frac: 0.25, name: 'drifting' },
  { frac: 0, name: 'light' },
];
const RIG_CX = 470, RIG_TOP = 70, RIG_H = 232, RIG_W = 96;
const SHELF_Y = 302;
const CARD = { x: 20, y: 324, w: 640, h: 180 };
const HEAD_Y = 344;
const ROWS = [382, 414, 446];
const STRIP = 482;
const COLS = [300, 520];

export class BandPredictorScene extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Three ideas about how a cell copies its DNA, each drawn as a tube you mark with the bands you expect. ' +
    'The real centrifuge is then run after one division, which gives a single band halfway, and after two, ' +
    'which gives two bands, halfway and light, in equal measure. Whole-kept predicted a heavy band and a ' +
    'light one and is out after the first run; patchwork predicted a single band drifting towards light and ' +
    'is out after the second. Half-and-half survives both, so DNA replication is semi-conservative: every ' +
    'daughter helix keeps one old strand and one new one.';

  static CONTROLS = [
    { type: 'select', id: 'gen', label: 'After:', options: [
      { value: '1', label: '1 division' }, { value: '2', label: '2 divisions' },
    ] },
    { type: 'select', id: 'hypo', label: 'Reading:', options: [
      { value: 'whole', label: 'whole-kept' }, { value: 'half', label: 'half-and-half' },
      { value: 'patch', label: 'patchwork' },
    ] },
    { type: 'button', id: 'spin', label: 'Run the spin' },
    // the leading blank is the point: a <select> always shows one option, so
    // without it the bar would arrive already holding the closing beat's answer
    { type: 'select', id: 'survivor', label: 'Survives both:', options: [
      { value: '', label: 'choose one' },
      { value: 'whole', label: 'whole-kept' }, { value: 'half', label: 'half-and-half' },
      { value: 'patch', label: 'patchwork' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    this._rig = new Centrifuge();
    this._gen = 1;
    this._focus = 'whole';
    this._pred = { whole: {}, half: {}, patch: {} };
    this._read = { 1: false, 2: false };
    this._pick = '';
    this._ticked = false;
    this._verdictAge = -1;
  }

  // -- Beats -----------------------------------------------------------------------------------

  enter(stage) {
    this._rig.reset();
    this._pick = '';
    this._verdictAge = -1;
    this.requestUiUpdate?.();
  }

  /** The generation the current beat is about: the run beats fix it, the draw beat follows the dial. */
  _beatGen() {
    if (this.stage === S_RUN1) return 1;
    if (this.stage === S_RUN2) return 2;
    return this._gen;
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'gen' || id === 'hypo') return this.stage !== S_DRAW;
    if (id === 'spin') return this.stage < S_RUN1;
    if (id === 'survivor') return this.stage !== S_RUN2;
    return true;
  }

  isControlDisabled(id) {
    return id === 'spin' && this._rig.moving;
  }

  getControlValue(id) {
    if (id === 'gen') return String(this._gen);
    if (id === 'hypo') return this._focus;
    // '' until the learner answers: the bar must not state the answer to the
    // question the closing beat asks
    if (id === 'survivor') return this._pick;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'gen') this._gen = value === '2' ? 2 : 1;
    else if (id === 'hypo') this._focus = HYPO_KEYS.includes(value) ? value : 'whole';
    else if (id === 'spin') { this._read[this._beatGen()] = true; this._rig.run(realBands(this._beatGen())); }
    else if (id === 'survivor') this._judge(value);
    this.requestUiUpdate?.();
  }

  _judge(value) {
    // anything the learner has not chosen yet leaves the answer unset, so the
    // scene cannot fall back on the right one
    if (!HYPO_KEYS.includes(value)) { this._pick = ''; return; }
    this._pick = value;
    this._verdictAge = 0;
    if (value === SURVIVOR && !this._ticked) {
      this._ticked = true;
      this.celebrate(W / 2, 250, 32);
    }
  }

  // -- The learner's marks ---------------------------------------------------------------------

  _marks(key, gen) {
    return (this._pred[key][gen] || []).slice().sort((a, b) => b - a);
  }

  _markBands(key, gen) {
    const m = this._marks(key, gen);
    if (!m.length) return [];
    return m.map((frac) => ({ frac, share: 1 / m.length, a: 1 }));
  }

  _toggle(key, frac) {
    const gen = this._gen;
    const list = this._pred[key][gen] || (this._pred[key][gen] = []);
    const i = list.indexOf(frac);
    if (i >= 0) list.splice(i, 1); else list.push(frac);
  }

  /** Did the learner's own marks for this idea read the same as the real run? */
  _agrees(key, gen) {
    const mine = this._marks(key, gen).map((f) => Math.round(f * 4)).sort().join(' ');
    const real = realBands(gen).map((b) => Math.round(b.frac * 4)).sort().join(' ');
    return mine === real;
  }

  pointerUp(p) {
    if (this.stage !== S_DRAW) return;
    for (let i = 0; i < HYPO.length; i++) {
      const x = panelX(i);
      if (p.x < x - 4 || p.x > x + PANEL.w + 4) continue;
      const g = tubeGeom(x + MT.cxOff, MT.top, MT.h, MT.w);
      // a tap on one of the four density labels
      for (const tap of TAPS) {
        const cy = bandY(g, tap.frac);
        if (Math.abs(p.y - cy) < 20 && p.x >= x + 10 && p.x <= x + 116) {
          this._toggle(HYPO[i].key, tap.frac);
          this._focus = HYPO[i].key;
          this.requestUiUpdate?.();
          return;
        }
      }
      // or a tap anywhere on the tube itself: the nearest stop wins
      if (p.x >= g.x0 - 12 && p.x <= g.x1 + 12 && p.y >= g.y0 - 8 && p.y <= g.y1 + 8) {
        let best = TAPS[0];
        for (const tap of TAPS) {
          if (Math.abs(bandY(g, tap.frac) - p.y) < Math.abs(bandY(g, best.frac) - p.y)) best = tap;
        }
        this._toggle(HYPO[i].key, best.frac);
        this._focus = HYPO[i].key;
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    const e = this._rig.step(d);
    if (e === 'done') this.requestUiUpdate?.();
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  busy() { return this._rig.moving; }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_DRAW) { this._drawPredict(ctx, c, t); return; }
    this._drawRig(ctx, c, t);
    if (this.stage === S_LENS) return;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => drawNitrogen(g, c, x, y, 11, true), text: 'flasks and tube: as they used them' },
      { icon: (g, x, y) => {
        g.save();
        rr(g, x - 15, y - 8, 30, 16, 5);
        g.fillStyle = c.s5; g.fill();
        g.restore();
      }, text: 'bands drawn as bright bars', sub: 'real bands are faint grey' },
      { icon: (g, x, y) => {
        g.beginPath(); g.arc(x - 5, y, 8, 0, Math.PI * 2); g.fillStyle = mix(c.s1, c.bgDeep, 0.3); g.fill();
        g.beginPath(); g.arc(x + 5, y, 8, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
      }, text: 'the three ideas are cartoons' },
    ];
  }

  // -- Beat 0: the bench behind the Lens ---------------------------------------------------------

  _drawRig(ctx, c, t) {
    const gen = this._beatGen();
    pill(ctx, c, this.stage === S_LENS ? 'the real centrifuge' : `the real centrifuge . ${gen} division${gen > 1 ? 's' : ''}`,
      20, 34, { bg: c.s5, size: 15, align: 'left' });
    drawShelf(ctx, c, 14, 666, SHELF_Y);

    // the machine, with the tube standing beside it
    const onStand = this._rig.atStand;
    drawCentrifuge(ctx, c, { cx: 150, y: 170, lid: this._rig.lid, spin: this._rig.spin, t });
    if (this.stage === S_LENS) {
      drawShelf(ctx, c, 20, 232, 500);
      drawFlask(ctx, c, { cx: 70, y: 500, w: 58, h: 64, heavy: true, broth: 0.55, t, bubbles: true });
      pill(ctx, c, 'heavy N', 70, 412, { bg: c.s5, size: 14 });
      drawFlask(ctx, c, { cx: 150, y: 500, w: 58, h: 64, heavy: false, broth: 0.5, t, bubbles: true });
      pill(ctx, c, 'light N', 150, 412, { bg: c.s1, size: 14 });
    } else {
      const phase = this._rig.moving
        ? (this._rig.phase === 'settle' ? 'the DNA is settling' : 'the rotor is turning')
        : (this._read[gen] ? 'read' : 'not run yet');
      const read = this._read[gen] && !this._rig.moving;
      drawSpinTrack(ctx, c, this._rig, 101, 288, 148, read);
      pill(ctx, c, phase, 150, 122, { bg: this._rig.moving ? c.accent : read ? c.good : chipOff(c), size: 15 });
    }

    // the tube in its stand
    const g = tubeGeom(RIG_CX, RIG_TOP, RIG_H, RIG_W);
    pill(ctx, c, `${gen} division${gen > 1 ? 's' : ''} in light N`, RIG_CX, 44, { bg: c.accent, size: 15 });
    ctx.save();
    if (!onStand) ctx.globalAlpha = 0.22;
    drawTubeRig(ctx, c, g, this._rig.shown, { title: null, readout: onStand, scale: onStand, dots: 26 });
    if (onStand) drawMotes(ctx, c, g, this._rig, t);
    ctx.restore();
    if (!onStand) pill(ctx, c, 'in the machine', RIG_CX, 190, { bg: c.accent, size: 16 });

    if (this.stage === S_LENS) {
      let lx = 264;
      for (const h of HYPO) {
        lx += pill(ctx, c, h.tag, lx, 432, { bg: c[h.col], size: 15, align: 'left' }).w + 12;
      }
      pill(ctx, c, 'three ways of copying', 264, 470, { bg: c.accent, size: 16 });
      return;                                // the Lens card covers the bench
    }
    this._drawRecord(ctx, c, t);
  }

  // -- The record card --------------------------------------------------------------------------

  _drawRecord(ctx, c, t) {
    panelCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, null, c.s5);
    pill(ctx, c, 'your record', CARD.x + 20, HEAD_Y, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'after 1', COLS[0], HEAD_Y, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'after 2', COLS[1], HEAD_Y, { bg: c.labelMuted, size: 14 });
    for (let i = 0; i < HYPO.length; i++) {
      const h = HYPO[i];
      const y = ROWS[i];
      pill(ctx, c, h.tag, CARD.x + 20, y, { bg: c.labelMuted, size: 14, align: 'left' });
      for (let k = 0; k < 2; k++) {
        const gen = k + 1;
        const mine = this._markBands(h.key, gen);
        if (!this._read[gen]) {
          pill(ctx, c, 'run it', COLS[k] - 20, y, { bg: chipOff(c), size: 14 });
        } else if (!mine.length) {
          pill(ctx, c, 'not marked', COLS[k] - 20, y, { bg: chipOff(c), size: 14 });
        } else {
          drawBandStack(ctx, c, COLS[k] - 48, y - 18, 32, 36, mine);
          mark(ctx, c, COLS[k] + 2, y, this._agrees(h.key, gen), 10);
        }
      }
    }
    if (this.stage === S_RUN2) this._drawSurvivor(ctx, c, t);
  }

  _drawSurvivor(ctx, c, t) {
    const y = STRIP;
    if (this._pick) {
      const ok = this._pick === SURVIVOR;
      const q = popAt(this._verdictAge, 0) || { scale: 0.7 };
      let x = 30;
      for (const h of HYPO) {
        const on = h.key === this._pick;
        x += pill(ctx, c, h.tag, x, y, {
          bg: on ? (ok ? c.good : c.bad) : chipOff(c),
          size: 14, align: 'left', ...(on ? q : {}),
        }).w + 8;
      }
      if (ok) {
        pill(ctx, c, 'survives both', 560, y, { bg: c.good, size: 16, ...q });
      } else {
        pill(ctx, c, 'read both columns', 560, y, { bg: c.warning, size: 15, ...q });
      }
      return;
    }
    let x = 30;
    for (const h of HYPO) {
      x += pill(ctx, c, h.tag, x, y, { bg: chipOff(c), size: 14, align: 'left' }).w + 8;
    }
    if (!this._read[1] || !this._read[2]) {
      pill(ctx, c, 'run both spins first', 528, y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      pill(ctx, c, 'which survives both?', 528, y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- Beat 1: the prediction cards --------------------------------------------------------------

  _drawPredict(ctx, c, t) {
    pill(ctx, c, 'draw the bands you expect', 20, 34, { bg: c.s5, size: 15, align: 'left' });
    const a = this._gen === 1;
    const r1 = pill(ctx, c, '1 division', 660, 34, { bg: a ? c.accent : chipOff(c), size: 14, align: 'right' });
    pill(ctx, c, '2 divisions', r1.x0 - 8, 34, { bg: a ? chipOff(c) : c.accent, size: 14, align: 'right' });

    for (let i = 0; i < HYPO.length; i++) {
      const h = HYPO[i];
      const x = panelX(i);
      const focus = h.key === this._focus;
      panelCard(ctx, c, x, PANEL.y, PANEL.w, PANEL.h, h.tag, c[h.col], { focus });
      const g = tubeGeom(x + MT.cxOff, MT.top, MT.h, MT.w);
      const mine = this._markBands(h.key, this._gen);
      drawMiniTube(ctx, c, g.cx, MT.top, MT.h, MT.w, mine, { dots: 16 });
      drawStops(ctx, c, g, TAPS.map((q) => q.frac));
      // the four density labels, each one a stop the learner can tap
      const marked = this._marks(h.key, this._gen);
      for (const tap of TAPS) {
        const on = marked.includes(tap.frac);
        pill(ctx, c, tap.name, x + 16, bandY(g, tap.frac), {
          bg: on ? bandColOf(c, tap.frac) : chipOff(c), size: 14, align: 'left',
        });
      }
      pill(ctx, c, bandCountText(mine), x + PANEL.w / 2, PANEL.y + 320, {
        bg: mine.length ? c.accent : c.labelMuted, size: 15,
      });
      pill(ctx, c, h.copy, x + PANEL.w / 2, PANEL.y + 350, {
        bg: focus ? chipTint(c, c.accent) : chipOff(c), size: 14,
      });
    }
    pill(ctx, c, 'mark every idea. then run it', W / 2, 462, {
      bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5),
    });
  }
}

function panelX(i) { return PANEL.x0 + i * (PANEL.w + PANEL.gap); }
function bandColOf(c, frac) {
  if (frac >= 0.75) return c.s5;
  if (frac >= 0.375) return c.warning;
  if (frac > 0) return c.s2;
  return c.s1;
}
