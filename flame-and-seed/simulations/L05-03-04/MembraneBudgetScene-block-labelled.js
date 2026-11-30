/**
 * MembraneBudgetScene-block-labelled - blk-l05-03-04-s04 (explain). The same
 * lesson in three pictures, one per paragraph: the wall's traffic as a circuit
 * with two legs and the out-leg snipped; the toxin, which is a pair of blades on
 * the fusion proteins and a dose that first relaxes a clenching muscle and then
 * stops the one that breathes; and the three words it all comes down to.
 *
 * Beats (the slide's three paragraphs, splitSteps() counts 3):
 *   0 Loop   - in by vesicle to the lysosome, out by vesicle from the workshop
 *              floor. Cut the out-leg and the circuit stops turning.
 *   1 Toxin  - the blades close on the fusion protein; the dose slider walks the
 *              muscle that clenches relaxing, then the one that breathes stopping.
 *   2 Nails  - shrinks, fills up, falls silent: a nerve's message is a bubble.
 *
 * Canvas: a circuit with traffic on it and a cell shrinking inside it is motion,
 * and the nerve ending is drawn rather than described. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, leader, alpha, mix, darken, lighten, font, rr, ellipse, drawCard } from '../shared/StoryKit.js';
import { drawTissue } from '../L05-03-01/MacrophageKit.js';
import {
  MembraneBudget, TrafficLoop, Nerve, LOOP, OUT_LEG, MU, DOT,
  cutPoint, drawSnips, drawGhostCells, drawMuscle, levelBar,
} from './MembraneBudgetKit.js';

const S_LOOP = 0, S_TOXIN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_LOOP, dwellMs: null }],
  [{ idx: S_TOXIN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** The loop diagram runs nine steps, not the lesson's eighteen: it is a diagram. */
const LOOP_N = 9;
const TAU = Math.PI * 2;

const DOSE = {
  1: { breath: true, label: 'a trace' },
  2: { breath: true, label: 'more' },
  3: { breath: false, label: 'a lot' },
};

export class MembraneBudgetSceneBlockLabelled extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The wall\'s traffic as one loop with two legs. Vesicles carry material in to the lysosome and out from the '
    + 'workshop floor, and the out-leg only works if a vesicle can fuse with the wall. Cut that leg and the loop '
    + 'stops turning: the wall keeps going in and never comes back, so the cell shrinks, and everything the cell '
    + 'has made piles up inside, because for those things the fusing of a vesicle with the outer wall was the only '
    + 'way out. Small molecules do not wait for a bubble: they still leave through the wall\'s own carriers, '
    + 'channels and pumps, and one cell can hand the next a small molecule straight through a gap junction. '
    + 'The toxin that does this in real life cuts the fusion proteins, so in a nerve ending the message to the '
    + 'muscle never leaves. A trace of it relaxes muscles that clench; a larger dose stops the muscles that breathe.';

  static CONTROLS = [
    { type: 'button', id: 'whole', label: 'Out-leg: whole', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'cut', label: 'Out-leg: cut', inactiveBg: 'var(--bg-surface)' },
    { type: 'slider', id: 'dose', label: 'Toxin in the blood:', min: 1, max: 3, step: 1, value: 1, suffix: '' },
    { type: 'button', id: 'toxinoff', label: 'Fusion cut: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'toxinnon', label: 'Fusion cut: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'send', label: 'Send a message' },
  ];

  constructor(container, config) {
    super(container, config);
    this._traffic = new TrafficLoop();
    this._n = new Nerve();
    this._m = new MembraneBudget({ cx: 172, cy: 196, r0: 142 });
    this._dose = 1;
    this._snip = -1;
    this._toxin = true;
    this._found = -1;
    this._cutAt = 0;
    this._doseAt = 0;
    this._wallChip = false;
  }

  // -- beats ----------------------------------------------------------------------

  enter(stage) {
    this._traffic.reset();
    this._n.reset();
    this._traffic.n = 0;
    this._snip = -1;
    this._found = -1;
    this._cutAt = 0;
    this._doseAt = 0;
    this._wallChip = false;
    this.mode = stage === S_LOOP ? 'whole' : '';
    if (stage === S_TOXIN) {
      this._snip = 0;
      this._toxin = true;
      this._placeNerve(212, 164, 72, true);
    }
    if (stage === S_NAILS) {
      this._toxin = true;
      this._n.toxin = true;
      this._n.held = 3;
      this._n.sent = 3;
      this._n.refused = 3;
      this.mode = 'toxinnon';
      this._placeNerve(484, 176, 62, false);
      this._m.reset();
      this._m.block();
      this._m.fastForward();
    }
  }

  _placeNerve(x, y, r, withMuscle) {
    this._n.x = x;
    this._n.y = y;
    this._n.r = r;
    this._n.toxin = this._toxin;
    this._n.geo = withMuscle
      ? { axX: x, axTop: 14, axBot: y - r + 34, cleftY: y + r + 40, musX0: 0, musX1: 0, musY0: 0, musY1: 0 }
      : { axX: x, axTop: 46, axBot: y - r + 32, cleftY: y + r + 34, musX0: x - 138, musX1: x + 138, musY0: y + r + 52, musY1: y + r + 176 };
  }

  // -- controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LOOP) return id !== 'whole' && id !== 'cut';
    if (this.stage === S_TOXIN) return id !== 'dose';
    return id !== 'toxinoff' && id !== 'toxinnon' && id !== 'send';
  }

  isControlDisabled(id) { return id === 'send' ? this._n.busy : false; }
  getControlValue(id) { return id === 'dose' ? this._dose : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'whole') this._cut(false);
    else if (id === 'cut') this._cut(true);
    else if (id === 'dose') {
      this._doseAt = this.clock;
      this._dose = Math.max(1, Math.min(3, Math.round(Number(value) || 1)));
    } else if (id === 'toxinoff' || id === 'toxinnon') {
      this._toxin = id === 'toxinnon';
      this._n.toxin = this._toxin;
      this.mode = id;
    } else if (id === 'send') this._n.send();
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LOOP) {
      this._cut(Math.hypot(p.x - (OUT_LEG.x + 30), p.y - (OUT_LEG.y + 30)) < 80);
    } else if (this.stage === S_NAILS) {
      this._n.send();
    }
  }

  _cut(cut) {
    this.mode = cut ? 'cut' : 'whole';
    if (cut && !this._traffic.cut) {
      this._traffic.cutNow();
      this._cutAt = this.clock;
    } else if (!cut) {
      this._traffic.wholeNow();
    }
    this.requestUiUpdate?.();
  }

  // -- frame ----------------------------------------------------------------------

  update(d) {
    this._traffic.step(d);
    for (const e of this._traffic.events) {
      if (e === 'pinch' && this._traffic.n >= LOOP_N) this.celebrate(LOOP.cx, LOOP.cy - 60, 22);
    }
    this._traffic.events.length = 0;
    if (this._snip >= 0 && this._snip < 1.4) this._snip += d;
    this._n.step(d);
    for (const e of this._n.events) {
      if (e === 'refused' && this._found < 0) {
        this._found = 0;
        this.celebrate(this._n.x, this._n.y + this._n.r, 18);
      }
      this.requestUiUpdate?.();
    }
    this._n.events.length = 0;
    if (this._found >= 0 && this._found < 3) this._found += d;
  }

  busy() {
    return this._traffic.busy || (this._snip >= 0 && this._snip < 1.4) || this._n.busy;
  }

  // -- drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawTissue(ctx, c);
    if (this.stage === S_LOOP) this._drawLoop(ctx, c, t);
    else if (this.stage === S_TOXIN) this._drawToxin(ctx, c, t);
    else this._drawNails(ctx, c, t);
  }

  // -- beat 0: the circuit ----------------------------------------------------------------

  _drawLoop(ctx, c, t) {
    this._traffic.draw(ctx, c, t);
    pill(ctx, c, `the wall ${DOT} a loop with two legs`, 16, 30, { bg: c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'lysosome', LOOP.lysX, LOOP.lysY - LOOP.lysR - 16, {
      bg: c.labelMuted, size: 14, ...(popAt(this.age, 0.2) || {}),
    });
    pill(ctx, c, 'workshop', LOOP.shopX + 4, LOOP.shopY + 48, { bg: c.s5, size: 14, ...(popAt(this.age, 0.4) || {}) });
    const legs = [
      ['in ' + DOT + ' to the lysosome', c.s3, 150, 470, 0.55],
      ['out ' + DOT + ' from the workshop', c.s4, 430, 484, 0.75],
    ];
    let x = 16;
    for (const [txt, col, lx, ly, at] of legs) {
      const r = pill(ctx, c, txt, x, 500, { bg: col, size: 14, align: 'left', ...(popAt(this.age, at) || {}) });
      leader(ctx, r.x0 + r.w / 2, r.y0, lx, ly, alpha(col, 0.75));
      x = r.x0 + r.w + 8;
    }

    if (!this._traffic.cut) {
      pill(ctx, c, 'the loop turns', LOOP.cx, 116, {
        bg: c.good, size: 18, display: true, ...(popAt(this.age, 0.3) || {}),
      });
      pill(ctx, c, 'turn the dial', W / 2, 464, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    // the out-leg is gone: three things are now true, and each gets its own mark
    const p0 = popAt(this.clock - this._cutAt, 0.1);
    if (p0) pill(ctx, c, 'the loop stopped', LOOP.cx, 78, { bg: c.bad, size: 18, display: true, ...p0 });
    const p1 = popAt(this.clock - this._cutAt, 0.9);
    if (p1) pill(ctx, c, 'the wall still goes in', 16, 122, { bg: c.warning, size: 14, align: 'left', ...p1 });
    const p2 = popAt(this.clock - this._cutAt, 1.7);
    if (p2) pill(ctx, c, 'the products pile up', 16, 160, { bg: c.s2, size: 14, align: 'left', ...p2 });
    // the two numbers the cut produces, in a fixed card so they can be read at rest
    drawCard(ctx, c, 462, 78, 202, 96);
    pill(ctx, c, 'the cell now', 486, 96, { bg: c.labelMuted, size: 14, align: 'left' });
    levelBar(ctx, c, 486, 110, 162, 13, this._traffic.wallUsed, c.warning);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 24, true);
    ctx.fillText(`${this._traffic.sizeUm.toFixed(1)} ${MU}m`, 486, 136);
    ctx.fillStyle = c.s2;
    ctx.font = font(c, 800, 15);
    ctx.fillText(`${this._traffic.n} waiting inside`, 486, 158);
    const cp = cutPoint();
    pill(ctx, c, 'cut here', cp.x + 62, cp.y - 26, { bg: c.bad, size: 14, ...(popAt(this.clock - this._cutAt, 0.2) || {}) });
  }

  // -- beat 1: the toxin ----------------------------------------------------------------

  _drawToxin(ctx, c, t) {
    drawGhostCells(ctx, c, t);
    this._n.draw(ctx, c, t, { muscle: false });
    const py = this._n.y + this._n.r - 6;
    const close = this._snip < 0 ? 0 : Math.min(1, this._snip / 0.9);
    if (close > 0.02) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, close * 1.4);
      drawSnips(ctx, c, this._n.x, py + 66, 1.15, close);
      ctx.restore();
      if (close >= 1) {
        const p = popAt(this._snip, 0.9);
        if (p) pill(ctx, c, 'the protein, cut', this._n.x, py + 120, { bg: c.bad, size: 14, ...p });
      }
    }
    pill(ctx, c, 'a nerve ending', 16, 30, {
      bg: c.s5, size: 15, align: 'left', ...(popAt(this.age, 0.2) || {}),
    });

    // the muscle it is trying to reach, and the dose it takes to stop
    drawCard(ctx, c, 306, 58, 346, 226);
    pill(ctx, c, 'the muscle beside it', 324, 80, { bg: c.s4, size: 14, align: 'left' });
    const MG = { musX0: 330, musX1: 628, musY0: 104, musY1: 234 };
    const fake = {
      contract: this._toxin ? 0 : 1, arrived: this._toxin ? 0 : 1, wave: -1,
      muscleMood: this._toxin ? 'slack' : 'work', x: (MG.musX0 + MG.musX1) / 2,
    };
    drawMuscle(ctx, c, MG, fake, t);
    const p = popAt(this._snip, 0.4);
    if (p) {
      pill(ctx, c, this._toxin ? 'no message gets out' : 'the message gets through', 479, 268, {
        bg: this._toxin ? c.bad : c.good, size: 14, ...p,
      });
    }
    this._doseRows(ctx, c, t);
  }

  _doseRows(ctx, c, t) {
    const d = DOSE[this._dose];
    const rows = [
      ['clench', 'a muscle that clenches', 'relaxes', c.good, 400],
      ['breath', 'the muscles that breathe', d.breath ? 'keeps going' : 'stops', d.breath ? c.good : c.bad, 472],
    ];
    for (const [kind, label, state, col, y] of rows) {
      drawCard(ctx, c, 20, y - 34, 268, 72);
      if (kind === 'clench') this._clenchIcon(ctx, c, 52, y + 2); else this._breathIcon(ctx, c, 52, y + 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.fillText(label, 80, y - 14);
      const p = popAt(this.clock - this._doseAt, 0);
      pill(ctx, c, state, 80, y + 14, { bg: col, size: 14, align: 'left', ...(p || {}) });
    }
    const q = popAt(this.age, 0.9);
    if (q) pill(ctx, c, `the toxin: ${d.label}`, 479, 502, { bg: c.warning, size: 15, ...q });
  }

  /** A bent limb, the muscle that clenches: two thick bones and a clenched fist. */
  _clenchIcon(ctx, c, x, y) {
    const col = mix(c.s4, c.bgDeep, 0.25);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.5);
    rr(ctx, -18, -5, 20, 10, 5);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, -18, -7, 20, 10, 5);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.28);
    rr(ctx, 0, -5, 17, 10, 5);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill();
    rr(ctx, 0, -7, 17, 10, 5);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
    ellipse(ctx, x + 15, y + 9, 11, 9, 0.35);
    ctx.fillStyle = darken(mix(c.s4, c.bgSurface, 0.28), 0.3);
    ctx.fill();
    ellipse(ctx, x + 14, y + 6, 11, 9, 0.35);
    ctx.fillStyle = mix(c.s4, c.bgSurface, 0.28);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      ellipse(ctx, x + 8 + i * 6, y + 2, 3, 4.4, 0.3);
      ctx.fillStyle = alpha(lighten(c.s4, 0.5), 0.5);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Ribs and a dome: the muscles that breathe. */
  _breathIcon(ctx, c, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = mix(c.s7, c.bgDeep, 0.18);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 15, 6 + i * 6, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 15, 4, Math.PI, TAU);
    ctx.fillStyle = mix(c.s7, c.bgSurface, 0.32);
    ctx.fill();
    ctx.restore();
  }

  // -- beat 2: the three words ------------------------------------------------------------

  _drawNails(ctx, c, t) {
    const m = this._m;
    m.drawCell(ctx, c, t);
    pill(ctx, c, 'the blocked cell', 16, 60, { bg: c.labelMuted, size: 14, align: 'left' });
    const words = [['shrinks', c.warning, 0.3], ['fills up', c.s2, 0.55], ['falls silent', c.bad, 0.8]];
    words.forEach(([txt, col, at], i) => {
      const p = popAt(this.age, at);
      if (p) pill(ctx, c, txt, 16, 452 + i * 28, { bg: col, size: 15, align: 'left', ...p });
    });

    drawCard(ctx, c, 316, 56, 338, 400);
    this._n.draw(ctx, c, t);
    pill(ctx, c, 'the nerve ending', 640, 80, { bg: c.s5, size: 14, align: 'right' });
    if (this._found >= 0) {
      const p = popAt(this._found, 0.1);
      if (p) pill(ctx, c, 'a message is a bubble', 640, 34, { bg: c.warning, size: 16, display: true, align: 'right', ...p });
    } else {
      pill(ctx, c, 'send one', 640, 34, {
        bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }
}
