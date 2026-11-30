/**
 * SparkACellScene-labelled - blk-l09-01-01-s04 (explain). The same bench, but
 * the parts are already on it and the coin goes round the loop once, lighting
 * each arrow in turn. Take any one arrow away and the loop opens there, with
 * the failure the slide names.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Loop   - the six arrows of the loop, unlit, and a cell in the middle. The
 *              coin goes round once: the loop closes, and the bench passes.
 *   2 Build  - the coin's round again, one station at a time, each with a
 *              machine the tape builds at that station: the pumps, the
 *              staircase and the turbine, the enzymes, the ribosome and its
 *              translators, the copyist, and the ribosome itself. The slide
 *              names a seventh, the charging enzymes, and the ring has only
 *              six stations, so it has none of its own.
 *   1 Open   - the same round with one arrow taken out. The coin reaches the
 *              gap and falls off it, and the failure the slide names is on
 *              the card: no tape, no turbine, no wall, no copyist.
 *   3 Loop   - the loop closed, every arrow lit, and the course's own line in
 *              chips: the loop, not the part.
 *
 * Canvas: a coin travelling the ring and falling off it, a cell filling and
 * emptying, arrows lighting in sequence: all motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, ellipse } from '../shared/StoryKit.js';
import {
  ARROWS, CUTS, Loop, LAY, ringPt,
  drawRingBubble, drawTrack, drawStation, drawCoinOnRing, drawFallenCoin, drawBenchCard, drawBenchRoom,
} from './SparkKit.js';

const S_OPEN = 0, S_BUILD = 1, S_CUT = 2, S_CLOSED = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_OPEN, dwellMs: null }],
  [{ idx: S_BUILD, dwellMs: null }],
  [{ idx: S_CUT, dwellMs: null }],
  [{ idx: S_CLOSED, dwellMs: null }],
];

/** The machines the tape builds, named at the station where the coin finds them. */
const BUILDS = [
  'the pumps', 'the staircase and the turbine', 'the enzymes', 'the ribosome and its translators',
  'the copyist', 'the ribosome, again',
];
/** What the coins pay for, on the open-loop beat. */
const PAYS = [
  'coins pay the pumps', 'coins pay the building', 'the tape holds the recipes',
  'coins pay the copyist', 'the copied tape', 'the machines catch energy',
];

/** The four failures the slide names, and the card row each gets. */
const CUT_ROWS = {
  tape: [
    { label: 'the machines', text: 'wear out' },
    { label: 'the floor', text: 'a day' },
    { label: 'the copy', text: 'none' },
  ],
  fire: [
    { label: 'the coins', text: 'none' },
    { label: 'the inside', text: 'an hour' },
    { label: 'the copy', text: 'none' },
  ],
  wall: [
    { label: 'the coins', text: 'drift' },
    { label: 'the machines', text: 'drift' },
    { label: 'the floor', text: 'never' },
  ],
  copy: [
    { label: 'the inside', text: 'held' },
    { label: 'the machines', text: 'kept' },
    { label: 'the second', text: 'none' },
  ],
};

/** The last beat's four lines, one chip each. */
const LINES = [
  'the tape builds the machines',
  'the machines catch energy',
  'the energy keeps the wall',
  'and pays for copying the tape',
];

export class SparkACellSceneLabelled extends StoryScene {
  static CONTINUOUS = false;      // one round of the coin, bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The loop of a living thing drawn as a ring of six arrows around a cell: a wall, energy caught in steps, ' +
    'a tape, machines built from the tape, copying, and a kind that changes. A coin goes round the ring and ' +
    'lights each arrow in turn, naming the machines the tape builds and what the coins pay for. Take one away ' +
    'and the ring opens there: without the tape the machines wear out and the bubble slides to the floor in a ' +
    'day; without the turbine there are no coins and the inside levels in an hour; without the wall the coins ' +
    'and the machines drift apart and nothing is anywhere long enough to work; without the copyist one bubble ' +
    'lives its span and there is no second. With every arrow back the ring closes.';

  static CONTROLS = [
    { type: 'select', id: 'cut', label: 'Take away:', options: CUTS.map((k) => ({ value: k.id, label: k.label })) },
    { type: 'button', id: 'round', label: 'Run the round again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cut = 'tape';
    this._ring = new Loop();
    this._ring.cutAt = -1;
    this._since = 0;
    this._fallAge = -1;
    this._closedAge = -1;
    this._popped = -1;
  }

  enter(stage) {
    this._ring.reset();
    this._ring.cutAt = stage === S_CUT ? this._cutStation() : -1;
    this._ring.on = true;
    this._since = 0;
    this._fallAge = -1;
    this._closedAge = -1;
    this._popped = -1;
  }

  _cutStation() { return (CUTS.find((k) => k.id === this._cut) ?? CUTS[0]).station; }

  // -- controls ---------------------------------------------------------------------

  isControlHidden(id) { return id === 'cut' && this.stage !== S_CUT; }
  // choosing what to take away restarts the round, so the select stays live; the
  // replay button waits for the coin to come home
  isControlDisabled(id) { return id !== 'cut' && this._ring.on; }
  getControlValue(id) { return id === 'cut' ? this._cut : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'cut' || id === 'round') {
      if (id === 'cut') this._cut = value;
      this._ring.reset();
      this._ring.cutAt = this.stage === S_CUT ? this._cutStation() : -1;
      this._ring.on = true;
      this._since = 0;
      this._fallAge = -1;
      this._closedAge = -1;
      this._popped = -1;
    }
    this.requestUiUpdate?.();
  }

  // -- the frame ---------------------------------------------------------------------

  update(d) {
    const ev = this._ring.step(d);
    if (this._ring.busy) this._since += d;
    if (ev === 'pass' && this._popped !== this._ring.at) {
      this._popped = this._ring.at;
      this.celebrate(...stationXY(this._ring.at), 6);
    }
    if (ev === 'fall') {
      this._fallAge = 0;
      this.celebrate(...stationXY(this._ring.cutAt), 12);
    }
    if (ev === 'round') {
      this._closedAge = 0;
      this.celebrate(LAY.ring.cx, LAY.ring.cy, 30);
    }
    if (this._fallAge >= 0) this._fallAge += d;
    if (this._closedAge >= 0) this._closedAge += d;
  }

  busy() {
    return this._ring.busy
      || (this._fallAge >= 0 && this._fallAge < 0.9)
      || (this._closedAge >= 0 && this._closedAge < 0.9);
  }

  // -- the picture ---------------------------------------------------------------------

  draw(ctx, c, t) {
    const ring = this._ring;
    const cut = ring.cutAt;
    const broken = cut >= 0 && ring.fallen;

    drawBenchRoom(ctx, c, { counterY: LAY.ring.counterY });

    // a soft disc behind the ring, so the cell in the middle sits on something
    ellipse(ctx, LAY.ring.cx, LAY.ring.cy, LAY.ring.r + 4, LAY.ring.r + 4);
    ctx.fillStyle = alpha(c.bgSurface, 0.6);
    ctx.fill();

    drawTrack(ctx, c, cut, ring.lit);
    for (let i = 0; i < ARROWS.length; i++) {
      drawStation(ctx, c, i, {
        lit: ring.lit.has(i) && !(broken && i === cut), t, cut: broken ? cut : -1, label: String(i + 1),
      });
    }
    drawCoinOnRing(ctx, c, { u: ring.u, t });
    drawRingBubble(ctx, c, { t, lit: !broken, mood: broken ? 'gone' : 'work' });
    drawFallenCoin(ctx, c, { cut: ring.fallen ? cut : -1, fallY: ring.fallY });

    this._drawLegend(ctx, c, ring, cut, broken);
    if (this.stage === S_CUT) this._drawCut(ctx, c, t, cut, broken);
    else if (this.stage === S_CLOSED) this._drawClosed(ctx, c, t);
    else this._drawBeat(ctx, c, t, ring);
  }

  /** The six arrows, in the course's own words, and what the ring is doing. */
  _drawLegend(ctx, c, ring, cut, broken) {
    const L = LAY.legend;
    const rows = ARROWS.map((name, i) => {
      const on = ring.lit.has(i);
      const gone = broken && i === cut;
      return { label: String(i + 1), text: name, col: gone ? c.bad : on ? c.label : c.labelMuted };
    });
    drawBenchCard(ctx, c, { x: L.x, y: L.y, w: L.w, rows, title: 'the loop' });
    const cutBeat = this.stage === S_CUT;
    const note = cutBeat
      ? (broken ? 'the coin fell off' : 'the coin is going round')
      : ring.lit.size >= ARROWS.length ? 'the loop closes' : 'the coin is going round';
    pill(ctx, c, note, L.x + L.w / 2, L.noteY, { bg: cutBeat || broken ? c.bad : c.accent, size: 14 });
  }

  /** The open and build beats: what the coin is doing at the station it is at. */
  _drawBeat(ctx, c, t, ring) {
    const L = LAY.legend;
    const build = this.stage === S_BUILD;
    const names = build ? BUILDS : PAYS;
    const at = ring.u >= 1 ? ARROWS.length - 1 : ring.at;
    const pop = popAt(this._since, 0.12);
    pill(ctx, c, names[at], L.x + L.w / 2, L.lineY, {
      bg: build ? c.s4 : c.s1, size: 15, ...(pop || {}),
    });
    pill(ctx, c, build ? 'the tape builds them' : 'the coins pay for them', L.x + L.w / 2, L.line2Y, {
      bg: c.bgSurface, size: 13, ink: c.labelMuted,
    });
    if (!ring.on) {
      pill(ctx, c, 'run the round again', L.x + L.w / 2, L.lineY + 56, {
        bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 4),
      });
    }
  }

  /** The cut beat: the failure the slide names, on its own card. */
  _drawCut(ctx, c, t, cut, broken) {
    const L = LAY.legend;
    const k = CUTS.find((x) => x.id === this._cut) ?? CUTS[0];
    const rows = CUT_ROWS[k.id].map((r) => ({
      ...r, col: /none|drift|wear/.test(r.text) ? c.bad : c.label,
    }));
    drawBenchCard(ctx, c, { x: L.x, y: L.card2Y, w: L.w, rows, title: `without ${k.label}` });
    // the slide's own line for this failure, in the full width under the ring
    const pop = this._fallAge >= 0 ? popAt(this._fallAge, 0.15) : null;
    if (pop) pill(ctx, c, k.line, LAY.ring.cx, LAY.ringFoot, { bg: c.bad, size: 15, ...pop });
    pill(ctx, c, broken ? 'the loop opens' : 'the coin is going round', LAY.ring.cx, LAY.ringFoot2, {
      bg: broken ? c.warning : c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5),
    });
    pill(ctx, c, 'the gap', ...stationXY(cut, 6, 22), {
      bg: c.bad, size: 13, scale: 1 + 0.04 * Math.sin(t * 5),
    });
  }

  /** The last beat: the loop closed, and the course's own line in chips. */
  _drawClosed(ctx, c, t) {
    const L = LAY.legend;
    const pop = popAt(this._closedAge, 0.15);
    if (pop) {
      pill(ctx, c, 'a living thing is a loop', LAY.ring.cx, LAY.ringFoot, {
        bg: c.good, size: 16, display: true, ...pop,
      });
    }
    LINES.forEach((txt, i) => {
      const q = popAt(this._closedAge, 0.5 + i * 0.22);
      if (q) pill(ctx, c, txt, L.x + L.w / 2, L.card2Y + 2 + i * 28, { bg: c.s3, size: 14, ...q });
    });
    if (pop) pill(ctx, c, 'no part is the answer', LAY.ring.cx, LAY.ringFoot2, { bg: c.warning, size: 15, ...pop });
    if (!this._ring.on) {
      pill(ctx, c, 'run the round again', L.x + L.w / 2, LAY.ringFoot, {
        bg: c.accent, size: 14, scale: 1 + 0.03 * Math.sin(t * 4),
      });
    }
  }
}

/** A point outside a station, for a chip that names it. */
function stationXY(i, dx = 0, dy = 0) {
  const p = ringPt(i);
  return [p.x + Math.cos(p.a) * (34 + dx), p.y + Math.sin(p.a) * (34 + dy)];
}
