/**
 * MessageBudgetScene-labelled - blk-l06-02-03-s03 (explain). Two cells, one
 * gene each, side by side: a copy that fades after about an hour and a copy
 * that lasts for ever. The left panel's copyist can be stopped and its protein
 * comes down; the right panel's copies are held, so stopping its copyist
 * changes nothing. Which panel the cut is performed on follows the select.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Two rates - raise the copying rate and the copies reach a new level in
 *                 about an hour; cut it and they are gone in about an hour.
 *   1 Control   - stop copying and the making stops soon after: nothing is
 *                 hunted down, the fade does the work. The protein already
 *                 made is not hunted down either; it is used up on its own clock.
 *   2 Compare   - open the sealed panel: a copy that lasts for ever can only
 *                 be turned up. A tap with no off.
 *   3 Reasons   - safe, many workshops at once, short-lived. The tape lasts;
 *                 the messages fade.
 *   4 Off switch- copying off, then the making stops; the protein already made
 *                 clears on its own clock. The short life is the switch.
 *   5 Next      - the switch can break: that is the next lesson.
 *
 * Canvas: copies paling and dying on the left while the right pile up. Labels
 * are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { rr, mix, darken, pill, popAt, drawWall } from '../shared/StoryKit.js';
import {
  Cell, ON_TARGET, RIBO, PROD, DECAY, heldFor, drawPanel, drawPadlock, drawCopyist, drawFlowArrow, drawTape,
} from './MessageBudgetKit.js';

const S_LEVELS = 0, S_CONTROL = 1, S_COMPARE = 2, S_REASONS = 3, S_SWITCH = 4, S_NEXT = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LEVELS, dwellMs: null }],
  [{ idx: S_CONTROL, dwellMs: null }],
  [{ idx: S_COMPARE, dwellMs: null }],
  [{ idx: S_REASONS, dwellMs: null }],
  [{ idx: S_SWITCH, dwellMs: null }],
  [{ idx: S_NEXT, dwellMs: null }],
];

const CUT_AT = 1.5;
const LONG_H = 6.0;
const HOURS = 4.0;
const PANEL = { w: 312, h: 304, y: 52, lx: 20, rx: 348 };
const NOTE = { x: 20, y: 368, w: 640, h: 136 };
const ROW1 = 424, ROW2 = 458, ROW3 = 490;
const stepAt0 = [{ h: 0, t: [70, 0, 0] }];
const schedFor = (h) => ({ hours: h, steps: stepAt0 });

/**
 * The script the fading copy runs, in model hours. Every beat starts the copyist
 * at medium so the floor is at its working level; the beat is about what happens
 * after the copyist stops, and when.
 */
function fadeScript(stage, cutAt) {
  if (stage === S_LEVELS) {
    return [
      { at: 0, fn: (m) => m.setRate(0, 'low') },
      { at: 1.6, fn: (m) => m.setRate(0, 'high') },
      { at: 3.8, fn: (m) => m.setRate(0, 'off') },
    ];
  }
  const at = stage === S_SWITCH ? 1.0 : cutAt;
  return [
    { at: 0, fn: (m) => m.setRate(0, 'medium') },
    { at, fn: (m) => m.setRate(0, 'off') },
  ];
}
const HOLD_SCRIPT = [
  { at: 0, fn: (m) => m.setRate(0, 'medium') },
  { at: 2.0, fn: (m) => m.setRate(0, 'low') },
];
/**
 * The right panel when the learner has chosen to watch the copy that lasts:
 * its copyist is cut too, so "Stop the copyist now" is a demonstration rather
 * than a replay. Nothing comes down, because the padlocked copies stay.
 */
const HELD_CUT_SCRIPT = (cutAt) => [
  { at: 0, fn: (m) => m.setRate(0, 'medium') },
  { at: cutAt, fn: (m) => m.setRate(0, 'off') },
];

const TITLES = ['a copy that fades', 'a copy that lasts'];
const NOTE_TITLES = [
  'two rates make the level',
  'that is a control',
  'a tap with no off',
  'three reasons for a copy',
  'the short life is the off switch',
  'next: the fade breaks',
];

export class MessageBudgetSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() is the panel run
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Two copies of the same gene, side by side. On the left a copy that fades after about an hour: raise the ' +
    'copying rate and the copies reach a new level in about an hour, cut the rate and they are gone in about an ' +
    'hour, and the protein bar follows down without anything being hunted down. On the right a copy that lasts ' +
    'for ever: stopping the copyist changes nothing, the copies pile up and the protein bar can only go up. A ' +
    'permanent copy is a tap with no off.';

  static CONTROLS = [
    {
      type: 'select', id: 'life', label: 'Watch the copy that:',
      options: [
        { value: 'fades', label: 'fades in about an hour' },
        { value: 'lasts', label: 'lasts for ever' },
      ],
    },
    { type: 'button', id: 'cut', label: 'Stop the copyist now' },
    { type: 'button', id: 'again', label: 'Run it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._f = null;          // the copy that fades
    this._l = null;          // the copy that lasts
    this._sel = 'fades';
    this._verdictAge = -1;
    this._cut = CUT_AT;
  }

  enter(stage) {
    this._sel = 'fades';
    this._cut = CUT_AT;
    this._verdictAge = -1;
    const long = stage === S_LEVELS;
    this._f = new Cell(schedFor(long ? LONG_H : HOURS), {
      rates: [long ? 'low' : 'medium', 'off', 'off'], cap: 20, timeline: fadeScript(stage, CUT_AT),
    });
    this._f.run();
    const sealed = stage <= S_CONTROL;
    this._l = new Cell(schedFor(HOURS), {
      rates: ['medium', 'off', 'off'], cap: 20, hold: 0, timeline: sealed ? [] : HOLD_SCRIPT.slice(),
    });
    if (!sealed) this._l.run();
    this._sealed = sealed;
    heldFor(this).reset();
  }

  isControlHidden() { return false; }
  getControlValue(id) { return id === 'life' ? this._sel : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'life') {
      this._sel = value === 'lasts' ? 'lasts' : 'fades';
    } else if (id === 'cut') {
      this._cut = 0.3;
      this._restart();
    } else if (id === 'again') {
      this._cut = CUT_AT;
      this._restart();
    }
    this.requestUiUpdate?.();
  }

  _restart() {
    const stage = this.stage;
    const sel = this._sel;
    const long = stage === S_LEVELS;
    this._f = new Cell(schedFor(long ? LONG_H : HOURS), {
      rates: [long ? 'low' : 'medium', 'off', 'off'], cap: 20, timeline: fadeScript(stage, this._cut),
    });
    this._f.run();
    if (!this._sealed) {
      // the panel the learner is watching is the one the cut is performed on
      const tl = sel === 'lasts' ? HELD_CUT_SCRIPT(this._cut) : HOLD_SCRIPT.slice();
      this._l = new Cell(schedFor(HOURS), { rates: ['medium', 'off', 'off'], cap: 20, hold: 0, timeline: tl });
      this._l.run();
    }
    this._verdictAge = -1;
    heldFor(this).reset();
  }

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge += d;
    const done = [];
    if (this._f) done.push(this._f.step(d));
    if (this._l) done.push(this._l.step(d));
    if (done.some((e) => e && e.includes('end')) && this._verdictAge < 0) this._resolve();
  }

  /** The resolve moment: what the two panels did when the copyist stopped. */
  _resolve() {
    this._verdictAge = 0;
    if (this.stage === S_COMPARE || this.stage === S_NEXT) {
      this.celebrate(PANEL.rx + PANEL.w / 2, 240, 22);
    } else if (this._f.alive(0) === 0 && this._f.genes[0].P < ON_TARGET) {
      this.celebrate(PANEL.lx + PANEL.w / 2, 240, 22);
    }
  }

  busy() { return !!(this._f && this._f.running) || !!(this._l && this._l.running); }

  draw(ctx, c, t) {
    const held = heldFor(this);
    drawWall(ctx, c);
    this._drawPanel(ctx, c, t, held, 0);
    this._drawPanel(ctx, c, t, held, 1);
    this._drawNote(ctx, c, t, held);
  }

  _drawPanel(ctx, c, t, held, k) {
    const m = k === 0 ? this._f : this._l;
    const x = k === 0 ? PANEL.lx : PANEL.rx;
    const dim = k === 1 ? this._sealed : (this._sel === 'lasts' && k === 0);
    ctx.save();
    if (dim) ctx.globalAlpha *= 0.5;
    const g = drawPanel(ctx, c, {
      x, y: PANEL.y, w: PANEL.w, h: PANEL.h, m, i: 0, held, key: k === 0 ? 'f' : 'l',
      accent: k === 0 ? c.s1 : c.s5,
    });
    // the panel's title
    pill(ctx, c, TITLES[k], x + 18, PANEL.y + 22, { bg: k === 0 ? c.s1 : c.s5, size: 15, align: 'left' });
    // its copyist
    const on = m.rates[0] !== 'off';
    drawCopyist(ctx, c, x + PANEL.w - 40, PANEL.y + 22, on ? (k === 0 ? c.s1 : c.s5) : c.labelMuted, t, on);
    // the clock
    pill(ctx, c, `hour ${m.h.toFixed(1)}`, x + 18, PANEL.y + PANEL.h - 18, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
    if (k === 1 && this._sealed) {
      drawPadlock(ctx, c, g.cx, g.trayY + 52, 3.4, c.warning);
      pill(ctx, c, 'sealed for now', x + PANEL.w - 18, PANEL.y + PANEL.h - 18,
        { bg: c.raised, ink: c.label, size: 14, align: 'right' });
    } else {
      pill(ctx, c, `target ${Math.round(m.genes[0].target)}`, g.cx, g.barY + g.barH + 22,
        { bg: c.labelMuted, size: 14 });
      if (!m.running && this._verdictAge >= 0) {
        const q = popAt(this._verdictAge, 0.2);
        const n = m.alive(0);
        const v = held.get(`pv${k}`, () => `${n} copies, protein ${Math.round(m.genes[0].P)}`);
        if (q) pill(ctx, c, v, g.cx, PANEL.y + 250, { bg: k === 0 && n === 0 ? c.good : c.warning, size: 14, ...q });
      }
    }
    ctx.restore();
  }

  _drawNote(ctx, c, t, held) {
    const s = this.stage;
    rr(ctx, NOTE.x, NOTE.y + 5, NOTE.w, NOTE.h, 12);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    rr(ctx, NOTE.x, NOTE.y, NOTE.w, NOTE.h, 12);
    ctx.fillStyle = mix(c.bgSurface, c.accent, 0.08);
    ctx.fill();
    pill(ctx, c, NOTE_TITLES[s], NOTE.x + 12, 388, { bg: c.accent, size: 15, align: 'left' });
    if (s === S_LEVELS) this._noteLevels(ctx, c, t);
    else if (s === S_CONTROL) this._noteControl(ctx, c, t);
    else if (s === S_COMPARE) this._noteCompare(ctx, c, t);
    else if (s === S_REASONS) this._noteReasons(ctx, c, t);
    else if (s === S_SWITCH) this._noteSwitch(ctx, c, t);
    else this._noteNext(ctx, c, t);
  }

  /** A row of chips with arrows between them, chained by measured width. */
  _chain(ctx, c, x, y, chips) {
    let px = x;
    chips.forEach((q, i) => {
      if (q.at != null) { px = q.at; return; }
      const r = pill(ctx, c, q.text, px, y, { bg: q.bg, ink: q.ink, size: 15, align: 'left' });
      if (i < chips.length - 1) drawFlowArrow(ctx, c, r.x0 + r.w + 15, y, c.labelMuted, 0.9);
      px = r.x0 + r.w + 30;
    });
  }

  _noteLevels(ctx, c, t) {
    const f = this._f;
    const up = f.rates[0] === 'high';
    const cut = f.rates[0] === 'off';
    this._chain(ctx, c, NOTE.x + 16, ROW1, [
      { text: 'copyist faster', bg: c.s1 },
      { text: up ? 'a new level in about an hour' : 'the copies climb', bg: c.accent },
    ]);
    this._chain(ctx, c, NOTE.x + 16, ROW2, [
      { text: 'copyist off', bg: c.s5 },
      { text: cut ? 'gone in about an hour' : 'the copies fade away', bg: c.warning },
    ]);
  }

  _noteControl(ctx, c, t) {
    const held = heldFor(this);
    this._chain(ctx, c, NOTE.x + 16, ROW1, [
      { text: 'stop copying', bg: c.warning },
      { text: 'nothing to hunt down', bg: c.good },
    ]);
    this._chain(ctx, c, NOTE.x + 16, ROW2, [
      { text: 'nothing to destroy', bg: c.good },
      { text: 'the fade does the work', bg: c.accent },
    ]);
    pill(ctx, c, held.get('fp', () => {
      const n = Math.round(this._f.genes[0].P);
      // while a copy is still on the floor the bar is filling, not emptying
      return this._f.alive(0) > 0
        ? `protein: ${n} of 70, being made`
        : `nothing more being made: ${n} of 70 left`;
    }), NOTE.x + 16, ROW3, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
  }

  _noteCompare(ctx, c, t) {
    const held = heldFor(this);
    const l = this._l.genes[0];
    this._chain(ctx, c, NOTE.x + 16, ROW1, [
      { text: 'left: gone in 1 h', bg: c.good },
      { text: 'right: still there', bg: c.bad },
    ]);
    this._chain(ctx, c, NOTE.x + 16, ROW2, [
      { text: 'to turn it off: find every copy', bg: c.bad },
      { text: 'it can only add more', bg: c.warning },
    ]);
    pill(ctx, c, held.get('lp', () => {
      const m = this._l;
      // the floor is only ever as fast as its ten slots: once they are all busy
      // the bar levels off, so the word follows the model and not the clock
      const busy = Math.min(m.alive(0), RIBO) * PROD;
      return `right protein: ${Math.round(l.P)} and ${busy - l.P * DECAY < 2.5 ? 'holding' : 'rising'}`;
    }), NOTE.x + 16, ROW3, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
  }

  _noteReasons(ctx, c, t) {
    drawTape(ctx, c, NOTE.x + 40, 458, 190, c.s5, { h: 14, chained: true });
    pill(ctx, c, 'the tape: stays', NOTE.x + 130, 490, { bg: c.s5, size: 14 });
    drawTape(ctx, c, NOTE.x + 380, 458, 110, c.s1, { h: 14 });
    pill(ctx, c, 'the message: fades', NOTE.x + 435, 490, { bg: c.s1, size: 14 });
    const cards = [
      { k: 'the master is safe', col: c.s1 },
      { k: 'workshops in parallel', col: c.s2 },
      { k: 'and it wears out', col: c.s3 },
    ];
    cards.forEach((k, i) => {
      const q = popAt(this.age, 0.2 + i * 0.25);
      if (!q) return;
      const x = NOTE.x + 14 + i * 206, y = 400, w = 196;
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      rr(ctx, x, y + 4, w, 42, 9);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x, y, w, 42, 9);
      ctx.fillStyle = mix(c.bgSurface, k.col, 0.2);
      ctx.fill();
      pill(ctx, c, k.k, x + w / 2, y + 21, { bg: k.col, size: 14 });
      ctx.restore();
    });
  }

  _noteSwitch(ctx, c, t) {
    this._chain(ctx, c, NOTE.x + 16, ROW1, [
      { text: 'stop copying', bg: c.warning },
      { text: 'the making stops', bg: c.good },
    ]);
    this._chain(ctx, c, NOTE.x + 16, ROW2, [
      { text: 'the fade is the off switch', bg: c.accent },
      { text: 'copies wear out by themselves', bg: c.labelMuted },
    ]);
    this._chain(ctx, c, NOTE.x + 16, ROW3, [
      { text: 'no new protein', bg: c.labelMuted },
      { text: 'the rest is used up slowly', bg: c.good },
    ]);
  }

  _noteNext(ctx, c, t) {
    this._chain(ctx, c, NOTE.x + 16, ROW1, [
      { text: 'the tape lasts: it is DNA', bg: c.s5 },
      { text: 'the messages fade: they are RNA', bg: c.s1 },
    ]);
    this._chain(ctx, c, NOTE.x + 16, ROW2, [
      { text: 'each lifetime fits its job', bg: c.accent },
    ]);
    drawPadlock(ctx, c, 650, 444, 2.0, c.warning, true);
    pill(ctx, c, 'next: the fade breaks', 648, 478, { bg: c.warning, size: 15, align: 'right' });
  }
}
