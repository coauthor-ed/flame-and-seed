/**
 * TwoRoomsScene (preset: push-labelled) - blk-l03-06-05-s03 (explain). One beat
 * per paragraph: the same two rooms pushed six ways, so each sentence in the slide
 * has a picture of its own. Add reactant, remove product, heat, squeeze, the rule
 * with its date, the four answers side by side, and the two rooms on their own.
 *
 * Beats (splitSteps() counts 7):
 *   0 add     - a burst of reactant: more cross right, the split moves to 14 of 28.
 *   1 remove  - product taken out: fewer cross back, and a steady removal runs the
 *               reactant room empty.
 *   2 heat    - warming: the glow on the side that takes heat in, the split falls to 6.
 *   3 squeeze - the building narrows, the split climbs to 13.
 *   4 rule    - 1884, and a push of 8 that the equilibrium undoes by 4.
 *   5 nails   - the four answers side by side; confetti once they are all in.
 *   6 rooms   - no push at all: the rates match and everyone keeps walking.
 *
 * Canvas: the traffic through the door never stops, so canvas. Chips only; the why
 * stays in the slide's markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, leader } from '../shared/StoryKit.js';
import {
  Rooms, L, T_ROOM, ADD, TAKE, cLabel, pileAt, drawBuilding, drawPile, drawTraffic,
  drawOutlet, drawPanel, panelRow, drawMini, arrow,
} from './TwoRoomsKit.js';

const S_ADD = 0, S_TAKE = 1, S_HEAT = 2, S_SQUEEZE = 3, S_RULE = 4, S_NAILS = 5, S_ROOMS = 6;
const BEAT_STEP_MAP = [
  [{ idx: S_ADD, dwellMs: null }],
  [{ idx: S_TAKE, dwellMs: null }],
  [{ idx: S_HEAT, dwellMs: null }],
  [{ idx: S_SQUEEZE, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
  [{ idx: S_ROOMS, dwellMs: null }],
];

const STEP = 0.1;               // the script's resolution
const LAST = 240;               // 24 s of script
const PUSH_AT = 0.7;            // when each beat's push lands

/** The four bolded answers, in the slide's order. The rooms in the cards keep the
 *  building's own colours; push is only the colour of the label pill. */
const NAILS = [
  { k: 'add', label: 'add something', answer: 'it uses some up', push: c => c.s1 },
  { k: 'take', label: 'remove something', answer: 'it makes more', push: c => c.s2 },
  { k: 'heat', label: 'heat it', answer: 'it soaks heat', push: c => c.warning },
  { k: 'sq', label: 'squeeze a gas', answer: 'it shrinks', push: c => c.accent },
];

export class TwoRoomsScenePushLabelled extends StoryScene {
  static CONTINUOUS = true;   // people keep crossing the door, on every beat: that motion IS the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The same two rooms, pushed six ways. Add reactant and the left room crowds, more cross left to right, and ' +
    'the split moves from ten to fourteen out of twenty-eight: the equilibrium undoes half the push. Remove ' +
    'product and fewer cross back, so the reaction runs forward to make some more, and a steady removal runs the ' +
    'reactant room empty. Heat the bottle and the split falls from ten to six, because gas dissolving in water ' +
    'gives out heat, so warming pushes the gas back out and the warm bottle foams. Squeeze it and the building ' +
    'narrows, the split climbs from ten to thirteen, and the gas is pushed into the water. Le Chatelier wrote ' +
    'the rule in 1884: push an equilibrium and it shifts to partly undo the push. Add something and it uses some ' +
    'up, remove something and it makes more, heat it and it soaks heat, squeeze a gas and it shrinks. It is not a ' +
    'force: a push changes one crossing rate more than the other, and the split moves until they match again.';

  static CONTROLS = [{ type: 'button', id: 'again', label: 'Push it again' }];

  constructor(container, config) {
    super(container, config);
    this._rm = new Rooms({ nL: 10, nR: 10 });
    this._seq = 0;
    this._marks = new Array(LAST).fill(false);
    this._read = { nL: 10, nR: 10, f: 1.8, r: 1.8, sp: 10, at: -99 };
    this._cheered = false;
    this._cheer = -1;
  }

  enter() {
    this._rm.reset(10, 10);
    this._seq = 0;
    this._marks.fill(false);
    this._cheered = false;
    this._cheer = -1;
    this._hold(true);
  }

  onControlChange(id) {
    if (id !== 'again' || !this._guard(id)) return;
    this._rm.reset(10, 10);
    this._seq = 0;
    this._marks.fill(false);
    this._cheered = false;
    this._hold(true);
    this.requestUiUpdate?.();
  }

  /** Run a scripted action once, at script time T. */
  _at(T, fn) {
    const i = Math.round(T / STEP);
    if (i >= 0 && i < LAST && this._seq >= T && !this._marks[i]) { this._marks[i] = true; fn(); }
  }

  _hold(force = false) {
    const rm = this._rm, r = this._read;
    if (force || this.clock - r.at > 0.8) {
      r.nL = rm.inL; r.nR = rm.inR;
      r.f = Math.round(rm.flowF * 10) / 10;
      r.r = Math.round(rm.flowR * 10) / 10;
      r.sp = Math.round(rm.standingSplit());
      r.at = this.clock;
    }
  }

  update(d) {
    this._seq += d;
    const rm = this._rm;
    if (this.stage === S_ADD) {
      this._at(PUSH_AT, () => rm.add(ADD));
    } else if (this.stage === S_TAKE) {
      this._at(PUSH_AT, () => rm.take(TAKE));
      this._at(2.8, () => rm.take(TAKE));
      this._at(4.2, () => rm.drainOn(5.5));
    } else if (this.stage === S_HEAT) {
      this._at(PUSH_AT, () => rm.heat());
    } else if (this.stage === S_SQUEEZE) {
      this._at(PUSH_AT, () => rm.squeeze(true));
    } else if (this.stage === S_RULE) {
      this._at(PUSH_AT, () => rm.add(ADD));
    } else if (this.stage === S_ROOMS) {
      this._at(PUSH_AT, () => rm.take(TAKE));
    }
    rm.step(d);
    if (this.stage === S_NAILS && !this._cheered && this._seq > 1.4) {
      this._cheered = true;
      this._cheer = 0;
      this.celebrate(W / 2, 250);
    }
    if (this._cheer >= 0) this._cheer += d;
  }

  /** True while this beat's own sequence is still playing; StoryScene latches a
   *  control-bar refresh on this edge going false, so "Push it again" is never stale. */
  busy() { return this._seq < 11 && this.stage !== S_NAILS; }

  draw(ctx, c, t) {
    this._hold();
    const rm = this._rm, r = this._read, s = this._seq;

    drawWall(ctx, c);
    drawBuilding(ctx, c, { sq: rm.sq, T: rm.T, t, target: false, fwd: rm.fwd(), rev: rm.rev() });
    drawPile(ctx, c, rm.nL, 0, c.s1, rm.sq, t, { jitter: rm.jitter, age: this.age, tagged: this.stage === S_ROOMS ? 2 : -1 });
    drawPile(ctx, c, rm.nR, 1, c.s2, rm.sq, t, { jitter: rm.jitter, age: this.age });
    drawTraffic(ctx, c, rm, t);
    drawOutlet(ctx, c, L.x1 - 6, 196, rm.drain, t);

    pill(ctx, c, 'gas, not dissolved', 64, 58, { bg: c.s1, size: 15, align: 'left' });
    pill(ctx, c, 'dissolved in the water', 356, 58, { bg: c.s2, size: 15, align: 'left' });

    // -- the one callout in the strip under the building
    let call = null;
    if (this.stage === S_ADD) {
      call = s < PUSH_AT ? ['a burst of reactant', c.s1]
        : s < 3 ? ['more cross right', c.s2]
          : s < 6 ? ['the split shifts to products', c.s2]
            : [`14 of 28: half of it undone`, c.accent];
    } else if (this.stage === S_TAKE) {
      call = s < PUSH_AT ? ['take product out', c.s2]
        : s < 3.2 ? ['fewer cross back', c.s1]
          : s < 13 ? ['keep taking it away', c.s2]
            : s < 20.5 ? ['the reactant room empties', c.s2]
              : ['driven all the way', c.good];
    } else if (this.stage === S_HEAT) {
      call = s < PUSH_AT ? ['heat the bottle', c.warning]
        : s < 4 ? ['the reverse rate gains more', c.s1]
          : s < 8 ? ['the gas comes back out', c.s1]
            : ['warm: the bottle foams', c.warning];
    } else if (this.stage === S_SQUEEZE) {
      call = s < PUSH_AT ? ['squeeze the building', c.s1]
        : s < 4 ? ['fewer gas molecules win', c.s2]
          : ['the gas is pushed into the water', c.s2];
    } else if (this.stage === S_RULE) {
      call = s < PUSH_AT ? ['push it', c.accent] : ['it shifts the other way', c.s2];
    } else if (this.stage === S_ROOMS) {
      call = ['the counts stand still', c.good];
    }
    if (call) pill(ctx, c, call[0], W / 2, 330, { bg: call[1], size: 15 });

    if (this.stage === S_NAILS) this._nails(ctx, c);
    else if (this.stage === S_RULE) this._rule(ctx, c, t);
    else if (this.stage === S_TAKE) this._rows(ctx, c, [
      ['taken out', `${rm.lost}`, c.warning], ['the outlet', 'takes it away', c.accent], 'as fast as it forms',
    ]);
    else if (this.stage === S_SQUEEZE) this._rows(ctx, c, [
      ['the building', rm.sqGo ? 'narrower' : 'back to normal', rm.sqGo ? c.warning : c.label],
      ['the door', rm.sqGo ? 'wider one way' : 'even both ways', c.s1],
      'only the gas side is a gas',
    ]);
    else this._rows(ctx, c);

    if (this.stage === S_ROOMS) {
      const p = pileAt(2, 0, rm.sq);
      leader(ctx, 520, 40, p.x + 14, p.y - 10, c.accent, 0.9);
      pill(ctx, c, 'tagged: still walking', 664, 28, { bg: c.accent, size: 15, align: 'right' });
    }
  }

  // -- the readout card, shared by the four push beats and the last one
  _rows(ctx, c, extra) {
    const r = this._read, rm = this._rm;
    drawPanel(ctx, c, L.cardLX, L.cardY, L.cardW, L.cardH, rm.Tgo === T_ROOM ? 'the two rooms' : `the two rooms \u00b7 ${cLabel(rm.Tgo)}`);
    panelRow(ctx, c, L.cardLX, L.cardY + 44, L.cardW, 'reactants', `${r.nL}`, c.s1);
    panelRow(ctx, c, L.cardLX, L.cardY + 72, L.cardW, 'products', `${r.nR}`, c.s2);
    panelRow(ctx, c, L.cardLX, L.cardY + 104, L.cardW, 'gas to water', `${r.f.toFixed(1)} a second`, c.s2);
    panelRow(ctx, c, L.cardLX, L.cardY + 130, L.cardW, 'water to gas', `${r.r.toFixed(1)} a second`, c.s1);
    if (extra) {
      drawPanel(ctx, c, L.cardRX, L.cardY, L.cardW, L.cardH, 'what the push did');
      panelRow(ctx, c, L.cardRX, L.cardY + 48, L.cardW, extra[0][0], extra[0][1], extra[0][2]);
      panelRow(ctx, c, L.cardRX, L.cardY + 84, L.cardW, extra[1][0], extra[1][1], extra[1][2]);
      pill(ctx, c, extra[2], L.cardRX + L.cardW / 2, L.cardY + 128, { bg: c.accent, size: 15 });
    }
  }

  // -- beat 4: the rule, with the push it only half undoes
  _rule(ctx, c, t) {
    const r = this._read;
    drawPanel(ctx, c, L.cardLX, L.cardY, L.cardW, L.cardH, 'the rule, written in 1884');
    panelRow(ctx, c, L.cardLX, L.cardY + 48, L.cardW, 'pushed in', `${ADD} on the left`, c.s1);
    panelRow(ctx, c, L.cardLX, L.cardY + 84, L.cardW, 'settles at', `${r.sp} of ${Math.round(this._rm.nBar)}`, c.accent);
    panelRow(ctx, c, L.cardLX, L.cardY + 120, L.cardW, 'undone', `${ADD / 2} of the ${ADD}`, c.warning);
    pill(ctx, c, 'half the push, put back', L.cardLX + L.cardW / 2, L.cardY + 142, { bg: c.warning, size: 14 });

    drawPanel(ctx, c, L.cardRX, L.cardY, L.cardW, L.cardH, "Le Chatelier's principle");
    arrow(ctx, L.cardRX + 34, L.cardY + 68, L.cardRX + 130, L.cardY + 68, 7, c.s1);
    pill(ctx, c, 'push', L.cardRX + 82, L.cardY + 96, { bg: c.s1, size: 15 });
    arrow(ctx, L.cardRX + 264, L.cardY + 68, L.cardRX + 168, L.cardY + 68, 4, c.s2);
    pill(ctx, c, 'shifts back', L.cardRX + 216, L.cardY + 96, { bg: c.s2, size: 15 });
    pill(ctx, c, 'partly, never all the way', L.cardRX + L.cardW / 2, L.cardY + 130, { bg: c.accent, size: 14 });
  }

  // -- beat 5: the four answers, in a two by two
  _nails(ctx, c) {
    const CW = 296, CH = 70;
    NAILS.forEach((n, i) => {
      const x = 36 + (i % 2) * 308;
      const y = L.cardY + Math.floor(i / 2) * 80;
      const q = popAt(this._seq, 0.15 + i * 0.18);
      if (!q) return;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      drawPanel(ctx, c, x, y, CW, CH);
      drawMini(ctx, c, x + 12, y + 10, 102, 50, n);
      pill(ctx, c, n.label, x + 200, y + 22, { bg: n.push(c), size: 14 });
      pill(ctx, c, n.answer, x + 200, y + 50, { bg: c.good, size: 15 });
      ctx.restore();
    });
  }
}
