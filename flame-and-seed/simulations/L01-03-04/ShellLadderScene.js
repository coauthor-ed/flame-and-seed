/**
 * ShellLadderScene - blk-l01-03-04-s03 (observe). The flame test bench: pick a
 * sample, heat it, and watch an electron jump up a rung of its ladder and fall
 * back. The fall is a fixed height, so it gives one photon of one exact
 * wavelength, and the colour strip says which.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens    - the Lens card: the ladder is the Hill drawn as rungs, light is
 *               a wavy arrow on purpose, and the 0.84 s run stands in for the
 *               16 nanoseconds an excited sodium electron waits before it falls.
 *   1 Pick    - sodium, gentle heat. Nothing happens until the learner knocks:
 *               a chip asks for it, and the strip waits for its first line.
 *   2 Heat    - gentle against hard, side by side. The packet count climbs; the
 *               line on the strip does not. A verdict chip when both are in.
 *   3 Try     - all four samples on the bench, and the challenge: knock sodium
 *               as hard as you like. It still gives the one yellow.
 *
 * Canvas: the electron's hop, the falling packet and the growing strip are
 * continuous motion, and every number has to be read off the apparatus. Labels
 * are chips only; the why is in the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, rr, pill, popAt, mix, font } from '../shared/StoryKit.js';
import { drawRunLog } from '../shared/HillKit.js';
import {
  LAY, Ladder, ORDER, el, yOfEv, rungX, xOfU, barMidY, drawStrip, drawLadder,
  drawNucleusFoot, drawElectron, drawPhoton, drawPot, potHit, drawTick, photonCol, logRows,
} from './ShellLadderKit.js';

const S_LENS = 0, S_PICK = 1, S_HEAT = 2, S_TRY = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PICK, dwellMs: null }],
  [{ idx: S_HEAT, dwellMs: null }],
  [{ idx: S_TRY, dwellMs: null }],
];
/** Knocks of sodium it takes to prove the strip will not grow. */
const CHASE = 8;
const MANY = 6;
const COMPARE = { x: 312, y: 272, w: 168, h: 124, gap: 12 };

export class ShellLadderScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A flame test on four samples. Pick one and knock its electron up a rung of the ladder: it falls back and the ' +
    'fall gives one photon of one exact wavelength, which shows up as one line on the colour strip. On this bench ' +
    'sodium gives one yellow line at 589 nanometres every time, however hard it is heated: harder heat sends out ' +
    'more packets, not new colours. Real sodium also has much weaker lines that this two-rung model does not show. ' +
    'Hydrogen gives three lines, red at 656, blue-green at 486 and violet at 434 nanometres. ' +
    'Potassium gives one violet line at 405, and copper gives two wide bands near 515 and 578.';

  static CONTROLS = [
    { type: 'select', id: 'element', label: 'Sample:', options: ORDER.map((k) => ({ value: k, label: el(k).name })) },
    { type: 'select', id: 'heat', label: 'Heat:', options: [{ value: 'gentle', label: 'gentle' }, { value: 'hard', label: 'hard' }] },
    { type: 'button', id: 'one', label: 'One knock' },
    { type: 'button', id: 'many', label: 'Many knocks' },
  ];

  constructor(container, config) {
    super(container, config);
    this._l = new Ladder();
    this._seen = {};        // "sample:heat" -> { knocks, lines: [] }
    this._verdictAt = -1;   // clock when the gentle-against-hard answer landed
    this._foundAt = -1;     // clock when sodium stopped surprising the learner
  }

  enter(stage) {
    // The slide sets the heat for each beat: gently first, then hard, then as
    // hard as the bench goes.
    if (stage === S_PICK) this._l.setHeat('gentle');
    if (stage === S_TRY) this._l.setHeat('hard');
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          rr(g, x - 16, y - 14, 32, 5, 2.5);
          g.fillStyle = c.s2; g.fill();
          rr(g, x - 16, y - 3, 32, 5, 2.5);
          g.fillStyle = c.s2; g.fill();
          rr(g, x - 16, y + 8, 32, 5, 2.5);
          g.fillStyle = c.s2; g.fill();
        }, text: 'the ladder is the Hill, drawn as rungs' },
      { icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 9, 0, Math.PI * 2);
          g.fillStyle = c.s7; g.fill();
          g.strokeStyle = c.s7; g.lineWidth = 2;
          g.beginPath();
          for (let i = 0; i <= 16; i++) g.lineTo(x - 14 + i * 1.75, y + 16 - Math.sin(i * 0.8) * 5);
          g.stroke();
        }, text: 'light drawn as a wavy arrow', sub: 'real light has no arrow' },
      { icon: (g, x, y, t) => {
          for (let i = 1; i <= 3; i++) {
            g.beginPath();
            g.arc(x, y, i * 5, 0, Math.PI * 2);
            g.strokeStyle = i === 3 ? c.warning : mix(c.warning, c.bgDeep, 0.45);
            g.lineWidth = 2;
            g.stroke();
          }
        }, text: 'time slowed, 50 million times', sub: 'an excited electron waits 16 nanoseconds' },
    ];
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_PICK) return id === 'heat' || id === 'many';
    if (this.stage === S_HEAT) return id === 'element';
    return false;
  }

  isControlDisabled(id) {
    if (id === 'one' || id === 'many') return this._l.busy;
    return false;
  }

  getControlValue(id) {
    if (id === 'element') return this._l.key;
    if (id === 'heat') return this._l.heat;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'element') this._pick(value);
    else if (id === 'heat') this._l.setHeat(value);
    else if (id === 'one') this._l.knock(1);
    else this._l.knock(MANY);
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS) return;
    for (let i = 0; i < ORDER.length; i++) {
      if (!potHit(p, LAY.pot.xs[i], LAY.shelf, LAY.pot.w, LAY.pot.h)) continue;
      this._pick(ORDER[i]);
      this.requestUiUpdate?.();
      return;
    }
  }

  _pick(key) {
    if (!ORDER.includes(key) || key === this._l.key) return;
    this._l.reset(key, this._l.heat);
    this._verdictAt = -1;
  }

  update(d) {
    if (this._l.step(d) !== 'hit') return;
    this._seenHit();
    if (this.stage === S_HEAT && this._verdictAt < 0) {
      const g = this._seen[`${this._l.key}:gentle`], h = this._seen[`${this._l.key}:hard`];
      if (g && h && g.knocks >= 3 && h.knocks >= 3) {
        this._verdictAt = this.clock;
        this.celebrate(LAY.bar.x0 + 180, LAY.bar.y + 20, 30);
      }
    }
    if (this.stage === S_TRY && this._foundAt < 0 && this._l.key === 'sodium' && this._l.knocks >= CHASE) {
      this._foundAt = this.clock;
      this.celebrate(LAY.bar.x0 + 180, LAY.bar.y + 20, 30);
    }
  }

  _seenHit() {
    const k = `${this._l.key}:${this._l.heat}`;
    const s = this._seen[k] ?? (this._seen[k] = { knocks: 0, lines: [] });
    s.knocks += 1;
    const f = this._l.fly;
    if (f && f.u != null && !s.lines.some((u) => Math.abs(u - f.u) < 0.03)) s.lines.push(f.u);
  }

  busy() { return this._l.busy; }

  draw(ctx, c, t) {
    const l = this._l;
    const e = l.e;
    drawWall(ctx, c);
    this._drawLadderCard(ctx, c, t);
    this._drawSpecCard(ctx, c);
    if (this.stage === S_HEAT) this._drawCompare(ctx, c);
    else this._drawLog(ctx, c);
    this._drawBench(ctx, c, t);
    pill(ctx, c, `${e.name} \u00b7 ${l.heat} heat`, 20, LAY.stateY, { bg: c[e.flame], size: 15, align: 'left' });
    this._drawHint(ctx, c, t);
  }

  /** The left card: the Hill of rungs, the electron on it, the packet leaving. */
  _drawLadderCard(ctx, c, t) {
    const l = this._l, e = l.e, p = LAY.pole;
    drawCard(ctx, c, LAY.ladder.x, LAY.ladder.y, LAY.ladder.w, LAY.ladder.h);
    pill(ctx, c, 'the ladder', 32, 78, { bg: c.accent, size: 14, align: 'left' });
    drawLadder(ctx, c, e, { col: c[e.flame] });
    drawNucleusFoot(ctx, c);
    drawElectron(ctx, c, rungX(l.ev), yOfEv(l.ev), l.mood(), t, { col: c.s7 });
    const f = l.fly;
    if (!f || f.k <= 0) return;
    const off = f.u == null;
    const ex = off ? (f.missed === 'past red' ? LAY.bar.x1 + 24 : LAY.bar.x0 - 24) : xOfU(f.u);
    const col = photonCol(c, f.nm);
    drawPhoton(ctx, c, rungX(0), yOfEv(0), ex, barMidY, off ? mix(col, c.bgSurface, 0.45) : col, f.k, t);
  }

  /** The right card: the colour strip, its newest line, and the two counts. */
  _drawSpecCard(ctx, c) {
    const l = this._l;
    drawCard(ctx, c, LAY.spec.x, LAY.spec.y, LAY.spec.w, LAY.spec.h);
    const head = pill(ctx, c, 'colour strip', 326, 78, { bg: c.accent, size: 14, align: 'left' });
    const nw = l.newest;
    pill(ctx, c, nw ? (nw.band ? `${nw.nm} nm wide` : `${nw.nm} nm`) : 'no line yet', head.x0 + head.w + 8, 78,
      { bg: nw ? c.good : c.labelMuted, size: 14, align: 'left' });
    pill(ctx, c, 'nm', 648, 78, { bg: c.labelMuted, size: 14, align: 'right' });
    drawStrip(ctx, c, { marks: l.marks });
    let top = pill(ctx, c, `flame: ${l.e.flameText}`, 326, 194, { bg: c[l.e.flame], size: 15, align: 'left' });
    if (l.off > 0) pill(ctx, c, `${l.off} ${l.lastMiss}`, top.x0 + top.w + 8, 194, { bg: c.labelMuted, size: 14, align: 'left' });
    let cx = 326;
    cx += pill(ctx, c, `${l.lines} line${l.lines === 1 ? '' : 's'}`, cx, 224, { bg: c.labelMuted, size: 14, align: 'left' }).w + 8;
    pill(ctx, c, `${l.packets} packet${l.packets === 1 ? '' : 's'}`, cx, 224, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  /** Beat 2: gentle beside hard, so the packet count can be read against the line. */
  _drawCompare(ctx, c) {
    const g = this._seen[`${this._l.key}:gentle`], h = this._seen[`${this._l.key}:hard`];
    const cells = [
      { heat: 'gentle', s: g, col: c.s1, x: COMPARE.x },
      { heat: 'hard', s: h, col: c.s8, x: COMPARE.x + COMPARE.w + COMPARE.gap },
    ];
    for (const cell of cells) {
      const mid = cell.x + COMPARE.w / 2;
      drawCard(ctx, c, cell.x, COMPARE.y, COMPARE.w, COMPARE.h);
      pill(ctx, c, cell.heat, mid, COMPARE.y + 24, { bg: cell.col, size: 14 });
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 34, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cell.s ? String(cell.s.lines.length) : '?', mid, COMPARE.y + 56);
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.fillText('lines on the strip', mid, COMPARE.y + 86);
      const k = cell.s ? cell.s.knocks : 0;
      pill(ctx, c, k ? `${k} packet${k === 1 ? '' : 's'}` : 'no knocks yet', mid, COMPARE.y + 108,
        { bg: c.labelMuted, size: 14 });
    }
  }

  /** The record of every sample the learner has put in the flame. */
  _drawLog(ctx, c) {
    const rows = logRows(c, this._l.log, ORDER);
    drawRunLog(ctx, c, LAY.runlog.x, LAY.runlog.y, LAY.runlog.w, 'your samples', rows);
  }

  /** The bench: the four sample pots, each one tappable. */
  _drawBench(ctx, c, t) {
    drawShelf(ctx, c, 16, 664, LAY.shelf);
    ORDER.forEach((k, i) => {
      const x = LAY.pot.xs[i], e = el(k), on = k === this._l.key;
      const tested = this._l.log[k]?.knocks > 0;
      drawPot(ctx, c, x, LAY.shelf, e, { tried: tested });
      if (on) {
        rr(ctx, x - LAY.pot.w / 2 - 3, LAY.shelf - LAY.pot.h - 12, LAY.pot.w + 6, LAY.pot.h + 18, 11);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      const tag = pill(ctx, c, e.name, x, LAY.nameY, { bg: on ? c[e.flame] : c.labelMuted, size: 14 });
      if (tested) drawTick(ctx, c, tag.x0 + tag.w + 12, LAY.nameY, c.good);
    });
  }

  /** The one line that changes: what the scene wants from the learner, or the answer. */
  _drawHint(ctx, c, t) {
    if (this.stage === S_LENS) return;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    let text = '', bg = c.accent, pop = null;
    if (this.stage === S_PICK) {
      if (this._l.packets === 0) { text = 'tap sodium, then knock'; bg = c.accent; }
      else { text = 'one packet, one line'; bg = c.labelMuted; }
    } else if (this.stage === S_HEAT) {
      const h = this._seen[`${this._l.key}:hard`];
      if (this._verdictAt < 0) {
        const g0 = this._seen[`${this._l.key}:gentle`];
        text = g0 && g0.knocks >= 3 ? 'now heat it hard' : 'knock it gently first';
        bg = c.accent;
      } else {
        pop = popAt(this.clock - this._verdictAt, 0);
        const g = this._seen[`${this._l.key}:gentle`];
        const same = g && h && g.lines.length === h.lines.length;
        text = same ? 'same line, more packets' : 'harder heat: more lines';
        bg = same ? c.good : c.warning;
      }
    } else if (this._foundAt >= 0 && this._l.key === 'sodium') {
      pop = popAt(this.clock - this._foundAt, 0);
      text = 'sodium: 1 line on this bench';
      bg = c.good;
    } else if (this._l.key === 'sodium' && this._l.knocks > 0) {
      text = `sodium: ${Math.min(this._l.knocks, CHASE)} of ${CHASE} knocks`;
      bg = c.warning;
    } else if (this._l.knocks === 0) {
      text = 'now try this one';
      bg = c.accent;
    } else {
      text = `${this._l.e.name}: ${this._l.lines} line${this._l.lines === 1 ? '' : 's'}`;
      bg = c.labelMuted;
    }
    pill(ctx, c, text, 660, LAY.hintY, { bg, size: 15, align: 'right', ...(pop ?? (bg === c.accent ? pulse : {})) });
  }
}
