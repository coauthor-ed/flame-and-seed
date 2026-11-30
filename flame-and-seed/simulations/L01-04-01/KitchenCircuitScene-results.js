/**
 * KitchenCircuitScene-results - blk-l01-04-01-s03 (explain). The six results
 * from the observe slide, one paragraph at a time: the tester on the bench,
 * the six glasses as a record along the bottom, and a panel that names what
 * this paragraph is about.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Six         - the tester walks the six glasses by itself, one at a time:
 *                   the wires dip into each glass, the LED reads, the wires come
 *                   out; the record fills; confetti and "3 carry a current" at
 *                   the end.
 *   1 Current     - charge on the move, as dots going round the real wires.
 *   2 Electrolyte - the strength ladder: strong, weak, very weak, not one.
 *   3 Surprise    - salt water and sugar water, side by side: the same glass at
 *                   the same level, and the colour is only an index, so the chip
 *                   talks about the result and not about how they look.
 *   4 The rule    - charge that can move: yes in one, no in the other.
 *   5 Why         - Ajji's notebook. Write the question down; it is the first
 *                   question in this Book with a delayed answer.
 *
 * Canvas: the wires lowering, the LED rising, dots travelling the circuit.
 * Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, drawCard, mix, darken } from '../shared/StoryKit.js';
import {
  ORDER, LIQ, SEGS, truthLit, segsFor, drawRig, drawFlow, drawBar, drawGlass, mark,
  drawNotebook, dipCycle,
} from './CircuitKit.js';

const S_SIX = 0, S_CURRENT = 1, S_ELECTROLYTE = 2, S_SURPRISE = 3, S_RULE = 4, S_WHY = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_SIX, dwellMs: null }],
  [{ idx: S_CURRENT, dwellMs: null }],
  [{ idx: S_ELECTROLYTE, dwellMs: null }],
  [{ idx: S_SURPRISE, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_WHY, dwellMs: null }],
];

const COUNTER_Y = 330, RIG_X = 196, RIG_S = 0.95;
const PANEL = { x: 430, y: 40, w: 242, h: 280 };
const CARD = { y: 366, w: 106, h: 130 };
const slotX = (i) => 60 + 112 * i;
const STEP_S = 1.4, LAPS_S = 6.6, PEN_S = 1.3;

const LADDER = [
  { name: 'salt', tag: 'strong', pips: 3, key: 's3', col: 'good' },
  { name: 'nimbu', tag: 'weak', pips: 2, key: 's2', col: 'warning' },
  { name: 'tap', tag: 'very weak', pips: 1, key: 's1', col: 'labelMuted' },
  { name: 'distilled', tag: 'not one', pips: 0, key: 's7', col: 'bad' },
];
const DEFAULT_GLASS = {
  [S_CURRENT]: 'salt', [S_ELECTROLYTE]: 'salt', [S_SURPRISE]: 'sugar', [S_RULE]: 'salt', [S_WHY]: 'sugar',
};

/** A plain outline round a card: a stroke, so it never looks like a chip plate. */
function outline(ctx, x, y, w, h, r, col) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.strokeStyle = col;
  ctx.lineWidth = 3;
  ctx.stroke();
}

export class KitchenCircuitSceneResults extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The six results, one at a time. Distilled water, sugar water and mustard oil leave the LED dark. Tap water ' +
    'gives the faintest glow, nimbu pani a glow, and salt water a bright light. Charge going round the wires is a ' +
    'current. A liquid that carries one is an electrolyte: salt water is strong, nimbu pani weak, tap water very ' +
    'weak, distilled water not one at all. Sugar water and salt water look identical and behave differently, ' +
    'because only one of them has charge that can move. The last panel is Ajji\'s notebook, where the question ' +
    'why has to wait for a later Book.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run the six again' },
    { type: 'select', id: 'show', label: 'Show:', options: ORDER.map((id) => ({ value: id, label: LIQ[id].name })) },
    { type: 'button', id: 'note', label: 'Write it in the Ledger' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = -1;
    this._i = 0;
    this._shown = 'salt';
    this._picked = null;
    this._litNow = 0;
    this._rec = {};
    this._laps = -1;
    this._pen = -1;
    this._written = false;
    this._doneAt = -1;
    this._depth = 0;   // how far the wires are down in the rig glass, 0..1
  }

  enter(stage) {
    this._run = -1;
    this._i = 0;         // the six-glass run starts again on every beat
    this._laps = -1;
    this._pen = -1;
    this._doneAt = -1;
    if (stage === S_SIX) {
      this._rec = {};
      this._i = 0;
      this._run = 0;
      this._shown = ORDER[0];
      this._litNow = 0;
      this._depth = 0;
      this._picked = null;
      this._written = false;
    } else {
      ORDER.forEach((id) => { this._rec[id] = truthLit(id, 0); });
      this._shown = this._picked ?? DEFAULT_GLASS[stage] ?? 'salt';
      this._litNow = truthLit(this._shown, 0);
      this._depth = 1;   // these beats show the tester sitting in the glass
      this._written = false;
    }
    if (stage === S_CURRENT) this._laps = 0;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (id === 'again') return this.stage === S_WHY;
    if (id === 'show') return this.stage < S_CURRENT || this.stage > S_RULE;
    if (id === 'note') return this.stage !== S_WHY;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'again') return this._run >= 0;
    if (id === 'note') return this._written || this._pen >= 0;
    return false;
  }

  getControlValue(id) { return id === 'show' ? this._shown : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      this._rec = {};
      this._i = 0;
      this._run = 0;
      this._shown = ORDER[0];
      this._litNow = 0;
      this._doneAt = -1;
    } else if (id === 'show') {
      this._picked = value;
      this._shown = value;
      this._litNow = truthLit(value, 0);
      this._depth = 1;
    } else if (id === 'note') {
      this._pen = 0;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (p.y < CARD.y - 8 || p.y > CARD.y + CARD.h + 8) return;
    const i = Math.floor((p.x - 7) / 112);
    if (i >= 0 && i < ORDER.length && !this.isControlHidden('show')) this.onControlChange('show', ORDER[i]);
  }

  update(d) {
    if (this._run >= 0) {
      this._run += d;
      const i = Math.min(ORDER.length, Math.floor(this._run / STEP_S));
      const done = Math.min(ORDER.length, Math.floor(this._run / STEP_S));
      for (let k = this._i; k < done; k++) this._rec[ORDER[k]] = truthLit(ORDER[k], 0);
      this._i = done;
      this._shown = ORDER[Math.min(i, ORDER.length - 1)];
      // Each glass gets the same small cycle: the wires go down into it, the
      // light comes up once the tips are under, the wires come out, next one.
      const c2 = dipCycle((this._run - i * STEP_S) / STEP_S, i < ORDER.length ? truthLit(ORDER[i], 0) : 0);
      this._depth = c2.depth;
      this._litNow = c2.lit;
      if (this._run >= ORDER.length * STEP_S) {
        this._run = -1;
        this._depth = 1;
        this._doneAt = this.clock;
        this.celebrate(196, 200, 28);
        this.requestUiUpdate?.();
      }
    }
    if (this._laps >= 0 && (this._laps += d) >= LAPS_S) this._laps = -1;
    if (this._pen >= 0) {
      this._pen += d;
      if (this._pen >= PEN_S) {
        this._pen = -1;
        this._written = true;
        this.celebrate(PANEL.x + PANEL.w / 2, 250, 18);
        this.requestUiUpdate?.();
      }
    }
  }

  busy() { return this._run >= 0 || this._laps >= 0 || this._pen >= 0; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, COUNTER_Y);
    const liq = LIQ[this._shown];
    const lit = this._litNow;
    const rig = drawRig(ctx, c, {
      x: RIG_X, y: COUNTER_Y, s: RIG_S, lit, col: c[liq.key], level: liq.level,
      char: liq.char, wets: liq.wets, dip: this._depth, t,
    });
    if (this._laps >= 0) {
      ctx.save();
      ctx.globalAlpha *= Math.max(0, Math.min(1, (LAPS_S - this._laps) / 0.7));
      drawFlow(ctx, c, rig.a, rig.b, this._laps, lit, { speed: 0.45, n: 7 });
      ctx.restore();
    }
    pill(ctx, c, liq.name, 14, 40, { bg: c[liq.key], size: 15, align: 'left' });
    if (this.stage === S_SIX) {
      const n = this._run >= 0 ? this._i : 6;
      pill(ctx, c, `${n} of 6`, 14, 76, { bg: n === 6 ? c.good : c.labelMuted, size: 15, align: 'left' });
    }
    this._drawRecord(ctx, c, t);
    this._drawPanel(ctx, c, t);
  }

  _drawRecord(ctx, c, t) {
    ORDER.forEach((id, i) => {
      const x = slotX(i);
      const on = id === this._shown;
      drawCard(ctx, c, x - CARD.w / 2, CARD.y, CARD.w, CARD.h);
      if (on) outline(ctx, x - CARD.w / 2, CARD.y, CARD.w, CARD.h, 11, c.accent);
      const lit = this._rec[id] ?? 0;
      const lq = LIQ[id];
      drawGlass(ctx, c, x, CARD.y + 70, {
        w: 40, h: 52, col: c[lq.key], level: lq.level, char: lq.char, lit, t,
      });
      drawBar(ctx, c, x - 34, CARD.y + 92, SEGS, segsFor(lit, SEGS), { sw: 9, gap: 3 });
      pill(ctx, c, LIQ[id].tag, x, CARD.y + 116, { bg: on ? c.accent : c.labelMuted, size: 14 });
    });
  }

  _drawPanel(ctx, c, t) {
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    const cx = PANEL.x + PANEL.w / 2;
    const head = (s) => pill(ctx, c, s, cx, PANEL.y + 28, { bg: c.warning, size: 15 });

    if (this.stage === S_SIX) {
      head('the six, one by one');
      if (this._run < 0) {
        pill(ctx, c, '3 carry a current', cx, PANEL.y + 96, { bg: c.good, size: 15 });
        pill(ctx, c, '3 do not', cx, PANEL.y + 140, { bg: c.bad, size: 15 });
        const q = popAt(this.clock - this._doneAt, 0.2);
        if (q) pill(ctx, c, 'salt is the brightest', cx, PANEL.y + 200, { bg: c.warning, size: 14, ...q });
      } else {
        pill(ctx, c, LIQ[this._shown].result, cx, PANEL.y + 96, { bg: c.labelMuted, size: 15 });
        drawBar(ctx, c, cx - 64, PANEL.y + 140, SEGS, segsFor(this._litNow, SEGS), { sw: 18, gap: 4 });
      }
      return;
    }

    if (this.stage === S_CURRENT) {
      head('a current');
      pill(ctx, c, 'charge on the move', cx, PANEL.y + 92, { bg: c.good, size: 15 });
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(cx - 22 + k * 22, PANEL.y + 148, 7, 0, Math.PI * 2);
        ctx.fillStyle = darken(c.warning, 0.35);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - 22 + k * 22, PANEL.y + 146, 6, 0, Math.PI * 2);
        ctx.fillStyle = c.warning;
        ctx.fill();
      }
      pill(ctx, c, 'the dots stand for charge', cx, PANEL.y + 190, { bg: c.labelMuted, size: 14 });
      pill(ctx, c, 'only along the wire', cx, PANEL.y + 222, { bg: c.labelMuted, size: 14 });
      // A model, and deliberately so: what the charge actually is, and how
      // fast it really moves, is the next lesson. See L01-04-02.
      pill(ctx, c, 'next: the wire, close up', cx, PANEL.y + 254, { bg: c.accent, size: 14 });
      return;
    }

    if (this.stage === S_ELECTROLYTE) {
      head('an electrolyte');
      LADDER.forEach((row, i) => {
        const y = PANEL.y + 76 + i * 44;
        pill(ctx, c, row.name, PANEL.x + 12, y - 9, { bg: c[row.key], size: 14, align: 'left' });
        pill(ctx, c, row.tag, PANEL.x + PANEL.w - 12, y - 9, { bg: c[row.col], size: 14, align: 'right' });
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(PANEL.x + 20 + k * 20, y + 15, 6, 0, Math.PI * 2);
          ctx.fillStyle = k < row.pips ? c.warning : mix(c.raised, c.stroke, 0.5);
          ctx.fill();
        }
      });
      pill(ctx, c, 'sugar and oil: not one', cx, PANEL.y + 254, { bg: c.labelMuted, size: 14 });
      return;
    }

    if (this.stage === S_SURPRISE) {
      head('the surprise');
      ['salt', 'sugar'].forEach((id, i) => {
        const x = i === 0 ? 492 : 610;
        const lq = LIQ[id];
        mark(ctx, c, x, PANEL.y + 60, id === 'salt', 13);
        drawGlass(ctx, c, x, PANEL.y + 190, {
          w: 60, h: 84, col: c[lq.key], level: lq.level, char: lq.char, lit: id === 'salt' ? 0.6 : 0, t,
        });
        pill(ctx, c, `${LIQ[id].name}`, x, PANEL.y + 214, { bg: c.labelMuted, size: 14 });
      });
      pill(ctx, c, 'same level, different result', cx, PANEL.y + 90, { bg: c.warning, size: 14 });
      pill(ctx, c, 'only one carries a current', cx, PANEL.y + 248, { bg: c.good, size: 14 });
      return;
    }

    if (this.stage === S_RULE) {
      head('the rule');
      pill(ctx, c, 'a current needs charge', cx, PANEL.y + 84, { bg: c.accent, size: 15 });
      [['salt water', true], ['sugar water', false]].forEach(([name, ok], i) => {
        const y = PANEL.y + 116 + i * 60;
        drawCard(ctx, c, PANEL.x + 14, y, PANEL.w - 28, 52);
        mark(ctx, c, PANEL.x + 38, y + 26, ok, 12);
        pill(ctx, c, name, PANEL.x + 58, y + 26, { bg: ok ? c.good : c.bad, size: 15, align: 'left' });
      });
      pill(ctx, c, 'only one of them has it', cx, PANEL.y + 252, { bg: c.labelMuted, size: 14 });
      return;
    }

    // S_WHY
    head('the question');
    const nb = drawNotebook(ctx, c, PANEL.x + 14, PANEL.y + 64, PANEL.w - 28, 142);
    pill(ctx, c, 'Ajji\'s notebook', PANEL.x + 30, PANEL.y + 64, { bg: c.accent, size: 14, align: 'left' });
    const pen = this._pen >= 0 ? Math.min(1, this._pen / (PEN_S * 0.7)) : this._written ? 1 : 0;
    if (pen > 0) {
      ctx.save();
      ctx.globalAlpha *= Math.min(1, pen * 2);
      pill(ctx, c, 'why does salt split?', PANEL.x + 30, nb.lineY, { bg: c.accent, size: 14, align: 'left' });
      ctx.restore();
    }
    pill(ctx, c, this._written ? 'written down' : 'not written yet', cx, PANEL.y + 224, { bg: this._written ? c.good : c.labelMuted, size: 15 });
    pill(ctx, c, 'the first delayed answer', cx, PANEL.y + 256, { bg: c.warning, size: 14 });
  }
}
