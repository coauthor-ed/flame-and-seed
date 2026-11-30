/**
 * ShellLadderScene-labelled - blk-l01-03-04-s04 (explain). Why a flame test
 * works. One paragraph per beat: the rungs and what they are called, the knock
 * and the packet, the colour a packet carries, sodium's fingerprint, the one
 * sentence it all adds up to, and the honesty card said plainly.
 *
 * Beats (splitSteps counts 6):
 *   0 Rungs   - the Hill cut into steps. The electron sits on a rung, never
 *               between two. A rung is an energy level; shell is the old name.
 *   1 Photon  - a knock lifts it, the fall is a fixed height, and one packet of
 *               light leaves for the strip. Fire it again as often as you like.
 *   2 Colour  - hydrogen, because it is the element with three visible falls:
 *               a small fall is red, a bigger one blue-green, the biggest violet.
 *   3 Finger  - four atoms of the same element, four falls, one exact colour
 *               every time. That is the fingerprint the flame test reads.
 *   4 Nail    - the sentence: fixed energies in, one exact colour out.
 *   5 Cloud   - electrons do not circle. A cloud says where the electron is
 *               likely to be; the rings are only a way to count.
 *
 * Canvas: the same bench as the observe scene, so the ladder, the electron and
 * the colour strip are one world. The knock stays live on every beat, because a
 * replayed fall is the one thing that makes each paragraph move.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, rr, pill, popAt, mix, alpha, font } from '../shared/StoryKit.js';
import {
  LAY, Ladder, ORDER, el, yOfEv, rungX, xOfU, barMidY, drawStrip, drawLadder,
  drawNucleusFoot, drawElectron, drawPhoton, drawPot, potHit, drawTick, photonCol, nmOf, uOf,
} from './ShellLadderKit.js';

const S_RUNGS = 0, S_PHOTON = 1, S_COLOUR = 2, S_FINGER = 3, S_NAIL = 4, S_CLOUD = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_RUNGS, dwellMs: null }],
  [{ idx: S_PHOTON, dwellMs: null }],
  [{ idx: S_COLOUR, dwellMs: null }],
  [{ idx: S_FINGER, dwellMs: null }],
  [{ idx: S_NAIL, dwellMs: null }],
  [{ idx: S_CLOUD, dwellMs: null }],
];
const BAND = { x: 312, y: 272, w: 348, h: 128 };
/** Hydrogen's three visible falls, biggest energy first, for the colour beat. */
/** Smallest fall first: 1.89 eV is 656 nm and red, 2.86 eV is 434 nm and violet. */
const H_FALLS = [{ dE: 1.890 }, { dE: 2.552 }, { dE: 2.858 }];
const H_MARKS = el('hydrogen').rungs.slice(1).map((dE) => ({ u: uOf(nmOf(dE)), band: 0, nm: nmOf(dE) }));
const POTS = { xs: [340, 420, 500, 580], base: 366, w: 52, h: 38 };
const RINGS = { x: 400, y: 346, rs: [16, 32, 48], counts: [2, 8, 8], chipX: 596, chipStep: 34 };

export class ShellLadderSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Why the flame test works. An electron can only sit at certain energies, never between them; those energies are ' +
    'the shells, the old name for the rungs. A knock lifts it to a higher rung, and when it falls to a lower one the ' +
    'drop is always the same height, so it always gives out one packet of light of one fixed energy. The colour of ' +
    'that packet is its energy: red carries the least, violet the most, and a bigger fall gives a bluer packet. ' +
    'Hydrogen shows all three at once, at 656, 486 and 434 nanometres. Every atom of one element has the same rungs, ' +
    'so every sodium atom gives the same set of lines, and the loudest is the yellow one at 589 nanometres. That ' +
    'fixed colour is the fingerprint. ' +
    'Electrons do not circle the nucleus: a cloud shows where the electron is likely to be, and the rings drawn ' +
    'around it are only a way to count.';

  static CONTROLS = [
    { type: 'select', id: 'atom', label: 'Atom:', options: ORDER.map((k) => ({ value: k, label: el(k).name })) },
    { type: 'button', id: 'knock', label: 'Fire a knock' },
  ];

  constructor(container, config) {
    super(container, config);
    this._l = new Ladder();
    this._h = new Ladder();       // the colour beat always speaks about hydrogen
    this._key = 'sodium';
  }

  enter(stage) {
    // The ladder's log is the learner's tally for the current beat: which pots
    // they have tried and what each gave. It must not follow them in from the
    // beat before, or a resumed lesson shows ticks nobody earned.
    this._l.log = {};
    this._h.log = {};
    if (stage !== S_COLOUR) this._h.reset('hydrogen', 'hard');
    this._l.reset(this._key, stage === S_PHOTON || stage === S_FINGER ? 'gentle' : this._l.heat);
    if (stage === S_PHOTON) this._l.knock(1);
    if (stage === S_COLOUR) { this._h.reset('hydrogen', 'hard'); this._h.knock(1); }
    if (stage === S_FINGER) { this._l.reset('sodium', 'gentle'); this._l.knock(1); }
    if (stage === S_NAIL) {
      this.celebrate(LAY.bar.x0 + 180, LAY.bar.y + 20, 30);
    }
  }

  /** The ladder the beat is talking about. */
  get _act() { return this.stage === S_COLOUR ? this._h : this._l; }

  isControlHidden(id) {
    if (id === 'atom') return this.stage === S_COLOUR || this.stage === S_CLOUD;
    return this.stage === S_CLOUD;
  }

  isControlDisabled(id) { return id === 'knock' && this._act.busy; }

  getControlValue(id) { return id === 'atom' ? this._key : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'atom') {
      if (!ORDER.includes(value) || value === this._key) return;
      this._key = value;
      this._l.reset(value, this._l.heat);
    } else {
      this._act.knock(1);
    }
    this.requestUiUpdate?.();
  }

  update(d) { this._l.step(d); this._h.step(d); }

  busy() { return this._l.busy || this._h.busy; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_CLOUD) this._drawCloudCard(ctx, c, t);
    else this._drawLadderCard(ctx, c, t);
    this._drawStripCard(ctx, c);
    this._drawBand(ctx, c, t);
    this._drawBench(ctx, c);
    pill(ctx, c, this._act.e.name, 20, LAY.stateY, { bg: c[this._act.e.flame], size: 15, align: 'left' });
    this._drawLine(ctx, c, t);
  }

  /** The same four sample pots the observe scene sits on, tappable here too. */
  _drawBench(ctx, c) {
    drawShelf(ctx, c, 16, 664, LAY.shelf);
    ORDER.forEach((k, i) => {
      const x = LAY.pot.xs[i], e = el(k);
      const on = k === (this.stage === S_COLOUR ? 'hydrogen' : this._key);
      const tag = pill(ctx, c, e.name, x, LAY.nameY, { bg: on ? c[e.flame] : c.labelMuted, size: 14 });
      drawPot(ctx, c, x, LAY.shelf, e, { tried: this._l.log[k]?.knocks > 0 });
      if (on) {
        rr(ctx, x - LAY.pot.w / 2 - 3, LAY.shelf - LAY.pot.h - 11, LAY.pot.w + 6, LAY.pot.h + 17, 11);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      if (this._l.log[k]?.knocks > 0) drawTick(ctx, c, tag.x0 + tag.w + 12, LAY.nameY, c.good);
    });
  }

  pointerUp(p) {
    if (this.stage === S_COLOUR) return;
    ORDER.forEach((k, i) => {
      if (potHit(p, LAY.pot.xs[i], LAY.shelf, LAY.pot.w, LAY.pot.h)) this.onControlChange('atom', k);
    });
  }

  _drawLadderCard(ctx, c, t) {
    const l = this._act, e = l.e;
    drawCard(ctx, c, LAY.ladder.x, LAY.ladder.y, LAY.ladder.w, LAY.ladder.h);
    pill(ctx, c, 'the ladder', 32, 78, { bg: c.accent, size: 14, align: 'left' });
    drawLadder(ctx, c, e, { col: c[e.flame], showGhost: this.stage === S_RUNGS ? 2.4 : 0 });
    drawNucleusFoot(ctx, c);
    if (this.stage === S_RUNGS) this._drawGhostBall(ctx, c, t);
    drawElectron(ctx, c, rungX(l.ev), yOfEv(l.ev), l.mood(), t, { col: c.s7 });
    const f = l.fly;
    if (!f || f.k <= 0) return;
    const off = f.u == null;
    const ex = off ? (f.missed === 'past red' ? LAY.bar.x1 + 24 : LAY.bar.x0 - 24) : xOfU(f.u);
    const col = photonCol(c, f.nm);
    drawPhoton(ctx, c, rungX(0), yOfEv(0), ex, barMidY, off ? mix(col, c.bgSurface, 0.45) : col, f.k, t);
  }

  /** Beat 0: the place the electron cannot sit, marked where it is not. */
  _drawGhostBall(ctx, c, t) {
    const y = yOfEv(2.4);
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.15 * Math.sin(t * 3);
    drawElectron(ctx, c, rungX(2.4), y, 'ooh', t, { col: c.labelMuted, r: 11 });
    ctx.restore();
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const x = rungX(2.4);
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 8);
    ctx.lineTo(x + 8, y + 8);
    ctx.moveTo(x + 8, y - 8);
    ctx.lineTo(x - 8, y + 8);
    ctx.stroke();
  }

  _drawStripCard(ctx, c) {
    const l = this._act;
    const marks = this.stage === S_COLOUR ? H_MARKS : l.marks;
    drawCard(ctx, c, LAY.spec.x, LAY.spec.y, LAY.spec.w, LAY.spec.h);
    const head = pill(ctx, c, 'colour strip', 326, 78, { bg: c.accent, size: 14, align: 'left' });
    const nw = l.newest;
    pill(ctx, c, nw ? `${nw.nm} nm` : 'no line yet', head.x0 + head.w + 8, 78,
      { bg: nw ? c.good : c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'nm', 648, 78, { bg: c.labelMuted, size: 14, align: 'right' });
    drawStrip(ctx, c, { marks });
    if (this.stage === S_COLOUR) {
      pill(ctx, c, 'hydrogen: three falls', 326, 196, { bg: c.s1, size: 15, align: 'left' });
      let x2 = 326;
      for (const f of H_FALLS) x2 += pill(ctx, c, `${nmOf(f.dE)} nm`, x2, 226, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
    } else {
      pill(ctx, c, `flame: ${l.e.flameText}`, 326, 196, { bg: c[l.e.flame], size: 15, align: 'left' });
      pill(ctx, c, `${l.lines} line${l.lines === 1 ? '' : 's'}`, 326, 226, { bg: c.labelMuted, size: 14, align: 'left' });
    }
  }

  /** The card under the strip: whatever this beat is about. */
  _drawBand(ctx, c, t) {
    drawCard(ctx, c, BAND.x, BAND.y, BAND.w, BAND.h);
    if (this.stage === S_RUNGS) this._bandRungs(ctx, c);
    else if (this.stage === S_PHOTON) this._bandPhoton(ctx, c);
    else if (this.stage === S_COLOUR) this._bandColour(ctx, c);
    else if (this.stage === S_FINGER) this._bandFinger(ctx, c, t);
    else if (this.stage === S_NAIL) this._bandNail(ctx, c);
    else this._bandCloud(ctx, c);
  }

  _bandRungs(ctx, c) {
    const q = popAt(this.age, 0.3);
    pill(ctx, c, 'a rung is an energy level', 486, 300, { bg: c.accent, size: 15, ...(q ?? {}) });
    const q2 = popAt(this.age, 0.9);
    pill(ctx, c, 'shell is the old name', 486, 340, { bg: c.s5, size: 15, ...(q2 ?? {}) });
    pill(ctx, c, 'never between two', 486, 380, { bg: c.bad, size: 14 });
  }

  _bandPhoton(ctx, c) {
    const q = popAt(this.age, 0.3);
    pill(ctx, c, 'one fall, one packet', 486, 306, { bg: c.accent, size: 16, ...(q ?? {}) });
    const q2 = popAt(this.age, 0.9);
    pill(ctx, c, 'a packet of light is a photon', 486, 346, { bg: c.s7, size: 14, ...(q2 ?? {}) });
    const l = this._act;
    pill(ctx, c, l.phase === 'idle' ? `${l.packets} sent` : 'in flight', 486, 382,
      { bg: l.phase === 'idle' ? c.good : c.warning, size: 14 });
  }

  _bandColour(ctx, c) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('a bigger fall, a bluer packet', 326, 288);
    H_FALLS.forEach((f, i) => {
      const y = 316 + i * 32;
      const nm = nmOf(f.dE);
      const col = photonCol(c, nm);
      rr(ctx, 326, y - 7, 26, 14, 5);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.fillText(`${nm} nm`, 362, y);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'right';
      ctx.fillText(`${f.dE.toFixed(2)} eV`, 646, y);
      ctx.textAlign = 'left';
    });
  }

  _bandFinger(ctx, c, t) {
    const e = this._act.e;
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('four atoms, one colour', 326, 288);
    for (let i = 0; i < 4; i++) {
      const x = POTS.xs[i];
      drawPot(ctx, c, x, POTS.base, e, { w: POTS.w, h: POTS.h, tried: true });
      if (i < 3) {
        ctx.beginPath();
        ctx.arc(x + POTS.w / 2 + 13, POTS.base - 16, 3, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.accent, 0.8);
        ctx.fill();
      }
    }
    pill(ctx, c, `every ${e.name} atom: the same ${e.flameText}`, 486, 384, { bg: c.good, size: 14 });
  }

  _bandNail(ctx, c) {
    const q = popAt(this.age, 0.4), q2 = popAt(this.age, 1.1);
    pill(ctx, c, 'only certain energies', 486, 312, { bg: c.accent, size: 16, ...(q ?? {}) });
    pill(ctx, c, 'one fall, one exact colour', 486, 356, { bg: c.good, size: 16, ...(q2 ?? {}) });
  }

  _bandCloud(ctx, c) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('rings: a way to count', 326, 288);
    for (let i = 0; i < RINGS.rs.length; i++) {
      const r = RINGS.rs[i];
      const cy = RINGS.y + (i - 1) * RINGS.chipStep;
      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(RINGS.x, RINGS.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = i === 0 ? c.accent : alpha(c.labelMuted, 0.7);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(RINGS.x + r, RINGS.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? c.accent : c.labelMuted;
      ctx.fill();
      ctx.save();
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(RINGS.x + r + 6, RINGS.y);
      ctx.lineTo(RINGS.chipX - 12, cy);
      ctx.strokeStyle = alpha(c.labelMuted, 0.6);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      pill(ctx, c, `shell ${i + 1}: ${RINGS.counts[i]}`, RINGS.chipX, cy, { bg: c.labelMuted, size: 14 });
    }
  }

  /** Beat 5: the cloud, where the electron is likely to be, and nothing else. */
  _drawCloudCard(ctx, c, t) {
    drawCard(ctx, c, LAY.ladder.x, LAY.ladder.y, LAY.ladder.w, LAY.ladder.h);
    pill(ctx, c, 'the atom', 32, 78, { bg: c.accent, size: 14, align: 'left' });
    const x = 154, y = 236;
    for (let i = 5; i >= 1; i--) {
      ctx.beginPath();
      ctx.arc(x, y, i * 17, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.s7, 0.05 + (5 - i) * 0.045);
      ctx.fill();
    }
    for (let i = 0; i < RINGS.rs.length + 1; i++) {
      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(x, y, 34 + i * 26, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.labelMuted, i === 0 ? 0.9 : 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    drawNucleusFoot(ctx, c, { x, y, r: 12 });
    const a = t * 0.6;
    drawElectron(ctx, c, x + Math.cos(a) * 86, y + Math.sin(a) * 86, 'calm', t, { col: c.s7, r: 10, alpha: 0.75 });
    const q = popAt(this.age, 0.4);
    pill(ctx, c, 'likely to be here', x, 396, { bg: c.s7, size: 15, ...(q ?? {}) });
  }

  /** The one line that changes: the beat's own question or its answer. */
  _drawLine(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    const l = this._act;
    let text, bg;
    if (this.stage === S_CLOUD) { text = 'not circles: a cloud'; bg = c.s5; }
    else if (this.stage === S_NAIL) { text = 'the flame test reads this'; bg = c.good; }
    else if (this.stage === S_FINGER) { text = `the same ${l.e.flameText}, every time`; bg = c.good; }
    else if (l.busy) { text = 'watch the fall'; bg = c.accent; }
    else { text = 'fire another knock'; bg = c.accent; }
    pill(ctx, c, text, 660, LAY.hintY, { bg, size: 15, align: 'right', ...(bg === c.accent ? pulse : {}) });
  }
}
