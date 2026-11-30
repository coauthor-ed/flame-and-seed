/**
 * ShellFillerScene - blk-l01-05-02-s02 (observe). Fill an atom's shells one
 * electron at a time on Ajji's slate, from hydrogen to calcium, and watch which
 * column each finished element lands in on the chart beside it.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens   - shells are rings, only a way to count; electrons do not circle;
 *              the nucleus is a dot with a number on it.
 *   1 One    - hydrogen: one proton, one electron, and it is in shell one.
 *   2 Two    - helium: shell one holds two and no more.
 *   3 Out    - lithium: the third electron has to go into the next shell out.
 *   4 Twenty - neon sits with shell two full. Fill the next shell: the run walks
 *              the elements on to twenty, where shell three starts.
 *   5 Column - the chart is the point. Pick elements and find two that share a
 *              column: they share an outer count too.
 *
 * Canvas: electrons flying out to their rings and a run that walks twenty
 * elements are motion, so they are drawn, not tabled. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawCard, mix, darken, lighten, font, rr } from '../shared/StoryKit.js';
import {
  ELEMENTS, elCol, elem, nameOf, outerOf, outerLabel, shellsFor, MAX_Z, SHELL_CAP, rrect,
  drawSlate, drawReadout, drawModel, drawChart, drawShellRows, chartHit, chartSlot,
  ShellAtom,
} from './ShellFillerKit.js';

const S_LENS = 0, S_ONE = 1, S_TWO = 2, S_OUT = 3, S_UP = 4, S_COL = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
  [{ idx: S_OUT, dwellMs: null }],
  [{ idx: S_UP, dwellMs: null }],
  [{ idx: S_COL, dwellMs: null }],
];
/** What each beat starts the slate with. Every beat must read right reached cold. */
const START = {
  [S_LENS]: [1, 1],
  [S_ONE]: [1, 1],
  [S_TWO]: [2, 2],
  [S_OUT]: [3, 3],
  [S_UP]: [10, 10],
  [S_COL]: [1, 1],
};
/** The one line each beat is about. */
const SAY = {
  [S_ONE]: 'one proton, one electron',
  [S_TWO]: 'shell 1: two and no more',
  [S_OUT]: 'the third goes out',
  [S_UP]: 'fill the next shell',
  [S_COL]: 'tap two tiles in one column',
};

const SLATE = { x: 14, y: 14, w: 350, h: 344 };
const ATOM = { x: 189, y: 182, r0: 44, dr: 34 };
const BARS = { x: 14, y: 366, w: 350, h: 98 };
const CARD = { x: 374, y: 14, w: 292, h: 200 };
const CHART = { x: 384, y: 60, s: 30, gap: 5 };
const READ = { x: 374, y: 226, w: 292, rh: 46 };
const SAY_Y = 490;
const NOTE_S = 1.7;

export class ShellFillerScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'An atom built one electron at a time on a slate, with a chart of the first twenty elements beside it. ' +
    'Hydrogen has one electron in its inner shell. Helium has two, and that shell is full. The third electron of ' +
    'lithium has to go into the next shell out. The second shell holds eight, so neon has two full shells and the ' +
    'third shell starts at sodium. Down each column of the chart the outer count is the same, except in the last ' +
    'column, where the shell is full.';

  static CONTROLS = [
    // The readout beside the slate says protons, electrons and outer shell, all
    // plain counts, so the element number is dimensionless: '' kills the '%'.
    { type: 'slider', id: 'element', label: 'Element:', min: 1, max: MAX_Z, step: 1, value: 1, suffix: '' },
    { type: 'button', id: 'add', label: 'Add an electron' },
    { type: 'button', id: 'fill', label: 'Fill this shell' },
    { type: 'button', id: 'chart', label: 'Show the table' },
  ];

  constructor(container, config) {
    super(container, config);
    this._atom = new ShellAtom();
    this._chart = false;
    this._seen = new Map();
    this._found = false;
    this._popAge = 1;
    this._note = null;
    this._noteAge = 0;
    this._keep = 0;
    this._ranTo = 0;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2);
          g.fillStyle = c.bgDeep; g.fill();
          for (const [r, w] of [[11, 2], [16, 2.5]]) {
            g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
            g.strokeStyle = c.accent; g.lineWidth = w; g.stroke();
          }
        },
        text: 'shells drawn as rings',
        sub: 'a way to count, not a path',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2);
          g.strokeStyle = c.labelMuted; g.lineWidth = 2; g.stroke();
          g.beginPath(); g.arc(x, y - 13, 4, 0, Math.PI * 2);
          g.fillStyle = c.water; g.fill();
          g.strokeStyle = c.bad; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x - 10, y + 5); g.lineTo(x + 10, y + 5); g.stroke();
        },
        text: 'electrons do not circle',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 2, 12, 0, Math.PI * 2);
          g.fillStyle = darken(c.s5, 0.35); g.fill();
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2);
          g.fillStyle = c.s5; g.fill();
          g.fillStyle = c.bgDeep;
          g.font = font(c, 800, 15, true);
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('3', x, y + 1);
        },
        text: 'nucleus: a dot with a number',
        sub: 'the real one is 100000x smaller',
      },
    ];
  }

  enter(stage) {
    const [z, e] = START[stage];
    this._atom.reset(z, e);
    this._chart = stage >= S_COL;
    this._seen = new Map();
    this._found = false;
    this._popAge = 1;
    this._note = null;
    this._noteAge = 0;
    this._keep = 0;
    this._ranTo = 0;
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    return id === 'chart' && this.stage === S_COL;
  }
  isControlDisabled() { return this._atom.busy; }
  getControlValue(id) { return id === 'element' ? this._atom.z : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const a = this._atom;
    if (id === 'element') { a.setElement(value); this._pick(a.z); }
    else if (id === 'add') this._add();
    // On the beat that says "keep going to twenty", the fill runs to twenty.
    else if (id === 'fill') {
      if (this.stage === S_UP) a.runTo(MAX_Z);
      else a.fill();
      this._keep = 1.2;
    }
    else if (id === 'chart') { this._chart = !this._chart; this._keep = 0.4; }
    this.requestUiUpdate?.();
  }

  /** One more electron, and a note when a full shell pushes it further out. */
  _add() {
    const a = this._atom;
    if (a.busy || !a.add()) return;
    const f = a.flying[0];
    const prev = shellsFor(a.e - 1);
    if (f && f.zi > 0 && prev[f.zi - 1] >= SHELL_CAP[f.zi - 1]) {
      this._note = `shell ${f.zi} full \u2192 shell ${f.zi + 1}`;
      this._noteAge = 0;
      this._keep = NOTE_S;
    } else this._keep = 0.8;
  }

  /** Remember which column each pick went to, and notice when one repeats. */
  _pick(z) {
    const a = elem(z);
    if (!a) return;
    if (!this._seen.has(a.group)) this._seen.set(a.group, new Set());
    const seen = this._seen.get(a.group);
    seen.add(z);
    if (!this._found && seen.size >= 2) {
      this._found = true;
      this._popAge = 0;
      this._keep = 1.4;
      const r = chartSlot(z, CHART.x, CHART.y, CHART.s, CHART.gap);
      this.celebrate(r.x + r.w / 2, r.y + r.h / 2, 28);
    }
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._atom.busy) return;
    if (this._chart) {
      const z = chartHit(p, CHART.x, CHART.y, CHART.s, CHART.gap);
      if (z) { this._atom.setElement(z); this._pick(z); this.requestUiUpdate?.(); return; }
    }
    if (p.x > SLATE.x && p.x < SLATE.x + SLATE.w && p.y > SLATE.y && p.y < SLATE.y + SLATE.h) this._add();
  }

  update(d) {
    if (this._atom.step(d) === 'done') { this._keep = 1.2; this._ranTo = this._atom.z; }
    if (this._note) {
      this._noteAge = Math.min(NOTE_S, this._noteAge + d);
      if (this._noteAge >= NOTE_S) this._note = null;
    }
    this._keep = Math.max(0, this._keep - d);
  }

  busy() { return this._atom.busy || this._note != null || this._keep > 0; }

  draw(ctx, c, t) {
    const a = this._atom;
    drawWall(ctx, c);
    drawSlate(ctx, c, SLATE.x, SLATE.y, SLATE.w, SLATE.h);
    drawModel(ctx, c, ATOM.x, ATOM.y, a.z, a.e, {
      r0: ATOM.r0, dr: ATOM.dr, ghost: 1, outerHi: true, flying: a.flying, er: 6, nr: 17,
    });
    drawCard(ctx, c, BARS.x, BARS.y, BARS.w, BARS.h);
    drawShellRows(ctx, c, BARS.x + 14, BARS.y, BARS.w - 28, a.z, a.e, { col: c.water });
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h);
    pill(ctx, c, 'the chart', CARD.x + 10, CARD.y + 18, { bg: c.labelMuted, size: 14, align: 'left' });
    if (this._chart) {
      drawChart(ctx, c, CHART.x, CHART.y, CHART.s, { gap: CHART.gap, sel: a.z, cols: [elem(a.z).group] });
    } else this._drawRoll(ctx, c, t);
    drawReadout(ctx, c, READ.x, READ.y, READ.w, this._rows(c), { rh: READ.rh });
    if (this.stage === S_LENS) return;
    this._drawChips(ctx, c, t);
  }

  _rows(c) {
    const a = this._atom;
    const sh = a.shells;
    const full = sh.length > 0 && sh[sh.length - 1] >= SHELL_CAP[sh.length - 1];
    return [
      { k: 'element', v: nameOf(a.z), size: 21 },
      { k: 'protons', v: a.z },
      { k: 'electrons', v: a.e },
      { k: 'outer shell', v: full ? `${outerOf(a.e)} full` : outerOf(a.e), col: full ? c.good : c.label },
    ];
  }

  /** The chart before it is unrolled: a roll of paper on the wall. */
  _drawRoll(ctx, c, t) {
    const x = CARD.x + 26, y = CARD.y + 84, w = CARD.w - 52, h = 34;
    const bob = Math.sin(t * 2) * 1.2;
    const paper = mix(c.bgSurface, c.wood, 0.35);
    rr(ctx, x, y + 6 + bob, w, h, h / 2);
    ctx.fillStyle = darken(paper, 0.35);
    ctx.fill();
    rr(ctx, x, y + bob, w, h, h / 2);
    ctx.fillStyle = paper;
    ctx.fill();
    for (const px of [x + 16, x + w - 16]) {
      ctx.beginPath();
      ctx.arc(px, y + h / 2 + bob, h / 2, 0, Math.PI * 2);
      ctx.fillStyle = darken(paper, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, y + h / 2 - 2 + bob, h / 2 - 4, 0, Math.PI * 2);
      ctx.fillStyle = lighten(paper, 0.4);
      ctx.fill();
    }
    // the corner of the chart peeking out of the roll
    for (const [i, g] of [1, 13, 17].entries()) {
      const z2 = ELEMENTS.find((e) => e.group === g).z;
      const col = elCol(c, z2);
      rrect(ctx, x + w - 46 + i * 13, y + bob - 9, 11, 11, 3);
      ctx.fillStyle = col;
      ctx.fill();
    }
    pill(ctx, c, 'rolled up', x + w / 2, y + h + bob + 28, { bg: c.labelMuted, size: 14 });
  }

  _drawChips(ctx, c, t) {
    const a = this._atom;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    if (a.runZ > 0) {
      pill(ctx, c, `element ${a.z} of ${MAX_Z}`, CARD.x + CARD.w - 10, CARD.y + 18,
        { bg: c.accent, size: 14, align: 'right' });
    }
    // The beat's own line, replaced by its result once the learner has it.
    let text = SAY[this.stage], bg = c.accent, opt = pulse;
    if (this.stage === S_UP && this._ranTo) { text = `twenty: ${nameOf(MAX_Z)}`; bg = c.good; opt = {}; }
    if (this.stage === S_COL && this._found) {
      const q = popAt(this._popAge, 0);
      text = outerLabel(a.z) === 'full' ? 'same column: full shell' : `same column: ${outerOf(a.z)} outer each`;
      bg = c.good;
      if (q) opt = q; else opt = {};
    }
    pill(ctx, c, text, 189, SAY_Y, { bg, size: 15, ...opt });
    if (this._note) {
      const q = popAt(this._noteAge, 0);
      if (q) pill(ctx, c, this._note, 520, SAY_Y, { bg: c.warning, size: 15, ...q });
    }
  }
}
