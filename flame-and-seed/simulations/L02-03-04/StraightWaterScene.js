/**
 * StraightWaterScene - blk-l02-03-04-s02 (observe) and blk-l02-03-04-s03
 * (what-if). One dial: the H-O-H angle from 104 to 180. Three panels watch it at
 * once - the molecule, magnified a hundred million times; the kitchen, real
 * sized, with a coin and a glass; and a world with a globe and numbers calculated
 * from the molecule. At 180 the two bond arrows cancel, the molecules hold each
 * other only weakly,
 * the dome on the coin flattens, the sea boils off, and the salt is left as a
 * crystal. Turn the dial back and the sea fills and the salt dissolves.
 *
 * Beats (the two slides split differently, so BEAT_MAPS keys on the count):
 *   s02, four beats:
 *     0 Lens card - the three magnifications, and where the numbers come from.
 *     1 Predictions - the three panels at 104 degrees; write all three guesses
 *                     (tap a panel) before the dial is allowed to move.
 *     2 Turn it    - the dial; the stops at 120, 150 and 180 light up in turn.
 *     3 The salt   - at 180, drop the salt: a crystal, whole. Turn the dial back
 *                     and watch it dissolve. That find is the celebration.
 *   s03, three STEP beats:
 *     0 setup - the boiled-off globe, Kabir at the bench, the dial hidden.
 *     1 run   - the dial, live; the whole result the slide describes.
 *     2 nails - the result held; three takeaway chips.
 *
 * Canvas: a molecule whose bonds and arrows move, a sea level that falls, a
 * crystal that pulls apart - all continuous motion, so canvas. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, mix, alpha, drawStink } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  ANGLE_MIN, ANGLE_MAX, LAY, PREDICTIONS, drawBench, panelHead, innerCard, drawMolecule, arrowState,
  netPolarity, hbonds, boilPoint, boilFrac, coinDrops, seaFraction, saltSeconds, SALT_FALL, SALT_LEVEL,
  drawCoin, drawGlass, drawGlobe, drawThermo, drawLinks, drawMark, cardRow,
} from './WaterAngleKit.js';

const S_LENS = 0, S_PREDICT = 1, S_DIAL = 2, S_SALT = 3;
const W_SETUP = 4, W_RUN = 5, W_NAILS = 6;

const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PREDICT, dwellMs: null }],
  [{ idx: S_DIAL, dwellMs: null }],
  [{ idx: S_SALT, dwellMs: null }],
];
const WHATIF_MAP = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

const STOPS = [
  { deg: 120, text: 'watch the coin', col: 'accent' },
  { deg: 150, text: 'watch the globe', col: 'warning' },
  { deg: 180, text: 'watch all three', col: 'bad' },
];
const NAILS = ['liquid seas', 'salt dissolves', 'the seed holds water'];

// The three readings, each off the one angle. Header chips only.
const readA = (deg) => `H-O-H ${deg}\u00b0`;
const readB = (deg) => `${coinDrops(deg)} drops`;
const readC = (deg) => `${boilPoint(deg)} \u00b0C`;
// The hold between molecules, as a word: straight water still holds weakly, never 'none'.
const holdWord = (n) => (n > 2.5 ? 'strong' : n > 0.8 ? 'weaker' : 'weak');
const stateCol = (c, frac) => (frac > 0.45 ? c.good : frac > 0.12 ? c.accent : c.bad);

export class StraightWaterScene extends StoryScene {
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 4: BEAT_STEP_MAP, 3: WHATIF_MAP };
  static LENS_STAGE = S_LENS;
  static CONTINUOUS = false;      // comes to rest: see busy() - only the salt run moves
  static ARIA_LABEL =
    'Three panels on one dial. The molecule panel shows water\'s H-O-H angle growing from 104 to 180 ' +
    'degrees and the net arrow shrinking to nothing; the kitchen panel shows the dome of drops on a ' +
    'one-rupee coin falling from 31 to 4 and a spoon of salt that stays a crystal; the world panel shows ' +
    'a globe whose sea boils away and a boiling point falling from 100 to minus 161 degrees. Turn the dial ' +
    'back towards 104 and the sea returns, the coin takes 31 drops again and the salt dissolves.';

  static CONTROLS = [
    { type: 'slider', id: 'angle', label: 'H-O-H angle:', min: ANGLE_MIN, max: ANGLE_MAX, step: 1, value: ANGLE_MIN, suffix: ' \u00b0' },
    { type: 'button', id: 'open', label: 'Open the dial' },
    { type: 'button', id: 'salt', label: 'Drop the salt' },
    { type: 'button', id: 'empty', label: 'Empty the glass' },
  ];

  constructor(container, config) {
    super(container, config);
    this._deg = ANGLE_MIN;
    this._guesses = [null, null, null];
    this._unlocked = false;
    this._dialled = false;
    this._stops = {};
    this._calloutAge = -1;
    this._calloutText = '';
    this._salt = 'none';       // none | fall | whole | mix
    this._fallT = 0;
    this._fallY = 0;
    this._saltRun = 0;         // 0..1: how far the crystal has gone
    this._saltT = 0;           // seconds of dissolving banked
    this._verdictAge = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 7, y, 7, 0, Math.PI * 2); g.fillStyle = c.s6; g.fill();
          for (const s of [-1, 1]) {
            g.beginPath(); g.arc(x + 7 + s * 6, y - s * 5, 4.5, 0, Math.PI * 2); g.fillStyle = c.label; g.fill();
          }
        },
        text: 'the molecule is far too big', sub: 'drawn 100 million times life size',
      },
      {
        icon: (g, x, y) => {
          g.fillStyle = alpha(c.glass, 0.5); g.fillRect(x - 9, y - 12, 18, 24);
          g.strokeStyle = c.glass; g.lineWidth = 2.5; g.strokeRect(x - 9, y - 12, 18, 24);
        },
        text: 'the kitchen is real size', sub: 'a real coin, a real glass',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fillStyle = mix(c.wood, c.waste, 0.42); g.fill();
          g.beginPath(); g.arc(x, y, 12, Math.PI * 0.1, Math.PI * 0.5);
          g.strokeStyle = c.water; g.lineWidth = 4; g.stroke();
        },
        text: 'the numbers are worked out', sub: 'calculated from the molecule',
      },
    ];
  }

  // -- Beats ----------------------------------------------------------------

  enter(stage) {
    if (stage === S_LENS) this._fullReset(ANGLE_MAX);
    if (stage === S_PREDICT) this._fullReset(ANGLE_MIN);
    if (stage === S_DIAL) {
      // The three predictions written on the last beat have to survive into this
      // one, or there is nothing here to mark.
      this._deg = ANGLE_MIN;
      this._dialled = false;
      this._stops = {};
      this._clearSalt();
      this._clearCallout();
    }
    if (stage === S_SALT) {
      this._clearSalt(); this._clearCallout(); this._stops = { 150: true, 180: true };
      this._deg = ANGLE_MAX; this._dialled = true;
    }
    if (stage === W_SETUP || stage === W_RUN) {
      this._clearSalt(); this._clearCallout(); this._stops = {};
      this._deg = ANGLE_MAX; this._dialled = false;
    }
    if (stage === W_NAILS) this._clearCallout();
  }

  _fullReset(deg) {
    this._deg = deg;
    this._guesses = [null, null, null];
    this._unlocked = false;
    this._dialled = false;
    this._stops = {};
    this._clearSalt();
    this._clearCallout();
  }

  _clearSalt() { this._salt = 'none'; this._fallT = 0; this._saltRun = 0; this._saltT = 0; this._verdictAge = -1; }
  _clearCallout() { this._calloutAge = -1; this._calloutText = ''; }

  // -- Controls --------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (id === 'open') return st !== S_PREDICT || this._unlocked;
    if (id === 'angle') {
      if (st === S_DIAL || st === S_SALT || st === W_RUN || st === W_NAILS) return false;
      if (st === S_PREDICT) return !this._unlocked;
      return true;
    }
    if (id === 'salt') return !(st === S_SALT || st === W_RUN || st === W_NAILS);
    if (id === 'empty') return this._salt === 'none';
    return true;
  }

  isControlDisabled(id) {
    if (id === 'open') return this._guesses.some((g) => !g);
    if (id === 'salt') return this._salt === 'fall';
    return false;
  }

  getControlValue(id) { return id === 'angle' ? this._deg : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'angle') {
      const next = Math.max(ANGLE_MIN, Math.min(ANGLE_MAX, Math.round(Number(value) || ANGLE_MIN)));
      if (next !== this._deg) this._turnTo(next);
    } else if (id === 'open') {
      this._unlocked = true;
    } else if (id === 'salt') {
      this._salt = 'fall';
      this._fallT = 0;
      this._fallY = LAY.glass.top - 26;
      this._saltRun = 0;
      this._saltT = 0;
    } else if (id === 'empty') {
      this._clearSalt();
    }
    this.requestUiUpdate?.();
  }

  _turnTo(next) {
    const was = this._deg;
    this._deg = next;
    this._dialled = true;
    for (const s of STOPS) {
      if (was < s.deg && next >= s.deg && !this._stops[s.deg]) {
        this._stops[s.deg] = true;
        this._calloutAge = 0;
        this._calloutText = s.text;
      }
    }
  }

  // -- Pointer: tap a panel to write its prediction ---------------------------

  pointerUp(p) {
    if (this.stage !== S_PREDICT) return;
    const panels = [LAY.a, LAY.b, LAY.c];
    for (let i = 0; i < panels.length; i++) {
      const b = panels[i];
      if (p.x < b.x || p.x > b.x + b.w || p.y < b.y || p.y > b.y + b.h) continue;
      const at = PREDICTIONS.indexOf(this._guesses[i]);
      this._guesses[i] = PREDICTIONS[(at + 1) % PREDICTIONS.length];
      this.requestUiUpdate?.();
      return;
    }
  }

  // -- Frame -----------------------------------------------------------------

  update(d) {
    if (this._calloutAge >= 0) {
      this._calloutAge += d;
      if (this._calloutAge > 2.6) this._clearCallout();
    }
    if (this._salt === 'fall') {
      const to = LAY.glass.top + LAY.glass.h - 14;
      this._fallT = Math.min(1, this._fallT + d / SALT_FALL);
      this._fallY = (LAY.glass.top - 26) + (to - (LAY.glass.top - 26)) * this._fallT;
      if (this._fallT >= 1) this._salt = 'whole';
    } else if (this._salt !== 'none') {
      const before = this._saltRun;
      const secs = saltSeconds(this._deg);
      if (secs == null) this._saltRun = Math.max(0, this._saltRun - d * 0.35);
      else if (this._saltRun < 1) {
        this._saltT += d;
        this._saltRun = Math.min(1, this._saltT / secs);
      }
      this._salt = this._saltRun > 0.02 ? 'mix' : 'whole';
      if (before < 1 && this._saltRun >= 1) {
        this._verdictAge = 0;
        this.celebrate(LAY.glass.x, LAY.glass.top + 40);
      } else if (before > 0.02 && this._saltRun <= 0.02) this._verdictAge = -1;
    }
    if (this._verdictAge >= 0) this._verdictAge += d;
  }

  busy() {
    if (this._salt === 'fall') return true;
    return this._saltRun > 0 && this._saltRun < 1;
  }

  // -- Drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawBench(ctx, c);
    const deg = this._deg;
    const pol = netPolarity(deg);
    const sea = seaFraction(deg);
    const known = deg >= ANGLE_MAX;
    const st = this.stage;

    // -- panel A: the molecule ------------------------------------------------
    const rA = panelHead(ctx, c, LAY.a, 'H2O', readA(deg));
    this._guessChip(ctx, c, 0, rA, known, LAY.a);
    drawMolecule(ctx, c, LAY.mol.x, LAY.mol.y, deg, {
      t, len: LAY.mol.len, rO: LAY.mol.rO, rH: LAY.mol.rH,
      arrow: st === S_LENS ? 0 : 1,
    });
    pill(ctx, c, arrowState(pol), LAY.state.x, LAY.state.y, {
      bg: pol < 0.08 ? c.bad : pol < 0.5 ? c.accent : c.good, size: 15,
    });
    if (st !== S_LENS && st !== S_PREDICT) this._stopChips(ctx, c);

    // -- panel B: the kitchen -------------------------------------------------
    const drops = coinDrops(deg);
    const rB = panelHead(ctx, c, LAY.b, 'kitchen', readB(deg));
    this._guessChip(ctx, c, 1, rB, known, LAY.b);
    drawCoin(ctx, c, LAY.coin.x, LAY.coin.y, drops, t);
    pill(ctx, c, 'coin', LAY.coin.x, 486, { bg: stateCol(c, (drops - 4) / 27), size: 14 });
    // The glass is a test, not the sea. Once the salt is in it the liquid is
    // held at a third, so a straight-water crystal sits IN water and fails to
    // come apart for the one reason the slide gives: no charged corners. Empty
    // the glass and it goes back to following the sea, dry and steaming.
    const held = this._salt !== 'none' && 0.66 * sea < SALT_LEVEL;
    const level = held ? SALT_LEVEL : 0.66 * sea;
    drawGlass(ctx, c, LAY.glass, {
      t, level, salt: this._salt, mixT: this._saltRun,
      fallY: this._fallT < 1 ? this._fallY : undefined,
    });
    if (level < 0.1) drawStink(ctx, LAY.glass.x, LAY.glass.top + 4, t, c.glass, 0.8);
    if (held) pill(ctx, c, 'held liquid', 180, 405, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'salt', LAY.glass.x, 486, { bg: this._saltRun >= 1 ? c.good : c.labelMuted, size: 14 });
    this._saltVerdict(ctx, c, t);
    if (st === W_SETUP || st === W_RUN) {
      drawKabir(ctx, c, 176, 506, 0.5, st === W_SETUP ? 'think' : 'oops', t);
      pill(ctx, c, 'Kabir', 176, 432, { bg: c.s4, size: 14 });
    }

    // -- panel C: the world ---------------------------------------------------
    const rC = panelHead(ctx, c, LAY.c, 'world', readC(deg));
    this._guessChip(ctx, c, 2, rC, known, LAY.c);
    drawGlobe(ctx, c, LAY.globe.x, LAY.globe.y, LAY.globe.r, sea, t);
    pill(ctx, c, sea > 0.6 ? 'liquid seas' : sea > 0.15 ? 'shallow seas' : 'no sea', LAY.caption.x, LAY.caption.y, {
      bg: stateCol(c, sea), size: 15,
    });
    drawThermo(ctx, c, LAY.thermo.x, LAY.thermo.top, LAY.thermo.h, boilFrac(deg));
    const card = LAY.card;
    const rx0 = card.x + 16, rx1 = card.x + card.w - 16;
    innerCard(ctx, c, card.x, card.y, card.w, card.h);
    pill(ctx, c, 'the numbers', card.x + 12, card.y + 22, { bg: c.accent, size: 14, align: 'left' });
    cardRow(ctx, c, rx0, rx1, card.y + 58, 'net arrow', pol.toFixed(2));
    cardRow(ctx, c, rx0, rx1, card.y + 90, 'hold', holdWord(hbonds(deg)));
    drawLinks(ctx, c, rx0 + 70, card.y + 90, hbonds(deg));
    cardRow(ctx, c, rx0, rx1, card.y + 122, 'drops on the coin', String(drops));
    cardRow(ctx, c, rx0, rx1, card.y + 150, 'boiling point', `${boilPoint(deg)} \u00b0C`);

    if (st === S_LENS) return;
    this._frameChips(ctx, c, t);
  }

  /** The guess chip sits between the panel's name and its reading; a mark once 180 settles it. */
  _guessChip(ctx, c, i, reading, known, box) {
    const g = this._guesses[i];
    if (!g || !reading) return;
    const hy = box.y + 24;
    const gr = pill(ctx, c, g, reading.x0 - 16, hy, {
      bg: known ? (g === 'smaller' ? c.good : c.bad) : c.warning, size: 14, align: 'right',
    });
    if (known) drawMark(ctx, c, gr.x0 - 11, hy, g === 'smaller', 7);
  }

  /** The 120 / 150 / 180 stops, chained right to left, lit as the dial passes them. */
  _stopChips(ctx, c) {
    let x = 312;
    for (let i = STOPS.length - 1; i >= 0; i--) {
      const s = STOPS[i];
      const r = pill(ctx, c, `${s.deg}\u00b0`, x, LAY.stops.y, {
        bg: this._stops[s.deg] ? c.accent : alpha(c.labelMuted, 0.5), size: 14, align: 'right',
      });
      x = r.x0 - 8;
    }
  }

  /** What the glass is doing, in one slot above it. */
  _saltVerdict(ctx, c, t) {
    const x = 175, y = 378;
    if (this._salt === 'none') {
      if (this.stage === S_SALT || this.stage === W_RUN) {
        pill(ctx, c, 'drop salt', x, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
      return;
    }
    if (this._saltRun >= 1) {
      const q = popAt(this._verdictAge, 0.15);
      if (q) pill(ctx, c, 'the salt dissolved', x, y, { bg: c.good, size: 15, ...q });
      return;
    }
    if (this._saltRun > 0.02) return;
    pill(ctx, c, 'still a crystal', x, y, { bg: c.bad, size: 15 });
  }

  /** The chip strip along the top of the canvas: the stop callout, then the beat's ask. */
  _frameChips(ctx, c, t) {
    const st = this.stage;
    const pulse = (text, col, x = 340) =>
      pill(ctx, c, text, x, 30, { bg: col, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    if (this._calloutAge >= 0) {
      const stop = STOPS.find((s) => s.text === this._calloutText);
      const col = { accent: c.accent, warning: c.warning, bad: c.bad }[stop?.col ?? 'accent'];
      const fade = this._calloutAge > 2.2 ? Math.max(0, 1 - (this._calloutAge - 2.2) / 0.4) : 1;
      const q = popAt(this._calloutAge, 0);
      if (q) pill(ctx, c, this._calloutText, 340, 30, { bg: col, size: 15, ...q, alpha: (q.alpha ?? 1) * fade });
      return;
    }
    if (st === S_PREDICT) {
      if (this._unlocked) return pulse('now turn the dial', c.accent);
      if (this._guesses.some((g) => !g)) return pulse('tap a panel: bigger, same or smaller?', c.accent);
      return pill(ctx, c, 'all three written: open the dial', 340, 30, { bg: c.good, size: 15 });
    }
    if (st === S_DIAL && !this._dialled) return pulse('turn the dial: 120, 150, 180', c.accent);
    if (st === W_SETUP) return pill(ctx, c, 'predict: the salt?', 340, 30, { bg: c.warning, size: 15 });
    if (st === W_RUN && !this._dialled) return pulse('turn the dial', c.accent);
    if ((st === S_SALT || st === W_RUN) && this._saltRun <= 0.02 && saltSeconds(this._deg) == null) {
      return pulse('turn it back and watch the salt', c.accent);
    }
    if (st === W_NAILS) {
      let px = 126;
      for (let i = 0; i < NAILS.length; i++) {
        const q = popAt(this.age, 0.2 + i * 0.3);
        if (q) px += pill(ctx, c, NAILS[i], px, 30, { bg: c.good, size: 15, align: 'left', ...q }).w + 8;
      }
    }
  }
}
