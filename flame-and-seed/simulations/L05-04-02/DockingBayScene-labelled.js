/**
 * DockingBayScene-labelled - blk-l05-04-02-s03 (explain). One paragraph of the
 * slide, one picture: the starch fragment seating, the pocket closing on its
 * link, the link straining and letting go; then the three names for the three
 * things; then the cellulose fragment turned away; then the rule in five lines;
 * then the guard rail from III.6, a downhill reaction that goes and an uphill
 * one that does not, over two valleys the enzyme never moves.
 *
 * Beats (splitSteps() counts 5):
 *   0 The run  - the starch fragment docks itself, the pocket shuts on the link,
 *                 the link is strained and cut, the pieces float out, and the
 *                 checklist on the right fills in one line at a time.
 *   1 Names    - the same run again, this time with enzyme, substrate and active
 *                 site named on the picture with leaders.
 *   2 Cellulose- the same pocket offered the cellulose fragment. Its link points
 *                 the other way; the pocket stops half shut; the hump is unchanged.
 *   3 The rule - a folded protein, a pocket, a closing, a falling hump, and a
 *                 valley that never moves.
 *   4 Rail     - two Hills side by side with the hump lowered on both. The
 *                 downhill marble crosses; the uphill one reaches the top of the
 *                 hump and rolls back.
 *
 * Canvas: the same run as the observe slide, replayed on demand, plus two marbles
 * rolling over two Hills; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, leader, font, mix, alpha, ellipse, darken, lighten } from '../shared/StoryKit.js';
import {
  LAYOUT, FRAGS, FRAG_ORDER, PROTEINS, HUMP, Bay, Hump, drawHumpCard, drawRecord,
  drawMark, gainText, VERDICT, lipCharge,
} from './DockingBayKit.js';

const S_RUN = 0, S_NAMES = 1, S_CELL = 2, S_RULE = 3, S_RAIL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAMES, dwellMs: null }],
  [{ idx: S_CELL, dwellMs: null }],
  [{ idx: S_RULE, dwellMs: null }],
  [{ idx: S_RAIL, dwellMs: null }],
];
/** Which fragment each beat runs, and how long the beat waits before it starts. */
const BEAT_FRAG = { 0: 'starch', 1: 'starch', 2: 'cellulose', 3: 'starch' };
const START_IN = 0.7;

const CARD_HUMP = { x: 436, y: 16, w: 232, h: 160 };
const CARD_LOG = { x: 436, y: 186, w: 232, h: 160 };
const BAY_BOX = { x: 150, y: 78, w: 200, h: 260 };
const RUN_ROWS = [
  ['seat', 'in the pocket'], ['close', 'pocket closed'], ['strain', 'link strained'],
  ['cut', 'link cut'], ['out', 'pieces out'],
];
const RULE_ROWS = [
  ['a folded protein', 's4'], ['one pocket for it', 's4'], ['it bends to fit', 's3'],
  ['one hump falls', 's3'], ['the valley stays', 's5'],
];
// Both hills carry the same hump, 96 open and 55 closed, so the only thing that
// differs between them is where the products sit. The uphill drop has to stay
// under the 23 px the closed hump rises (55 kJ/mol x PX_PER_KJ), or the curve is
// still climbing when it reaches the products and the marble turns round on a
// slope that has no crest to turn on.
const RAIL = [
  { x: 36, y: 122, w: 300, h: 226, drop: 26, label: 'downhill', verdict: 'it goes', col: 'good' },
  { x: 344, y: 122, w: 300, h: 226, drop: -14, label: 'uphill', verdict: 'it does not', col: 'bad' },
];
const RAIL_S = 0.6;                 // seconds before the marbles move
const RAIL_END = 4.6;               // and when the last one has finished
const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

export class DockingBaySceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A folded protein drawn as a chain of coloured beads with a cleft in it. A starch fragment flies in and '
    + 'settles, the cleft closes on its link, the link glows and is strained, then breaks and the two pieces '
    + 'float out; the checklist beside it fills in and the hump reading falls from 96 to 55 kilojoules per mole. '
    + 'The same run again with enzyme, substrate and active site named on the picture. Offered a cellulose '
    + 'fragment instead, its link points the other way, the cleft stops half shut and the hump stays where it '
    + 'was. Then the rule in five lines. Last, two hills with the hump lowered on both: the downhill marble '
    + 'crosses, the uphill one reaches the top of the hump and rolls back.';

  static CONTROLS = [
    { type: 'select', id: 'frag', label: 'Fragment:', options: [
      { value: 'starch', label: 'starch fragment' },
      { value: 'cellulose', label: 'cellulose fragment' },
      { value: 'sucrose', label: 'sucrose' },
    ] },
    { type: 'button', id: 'again', label: 'Dock it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bay = new Bay({ prot: 'amylase' });
    this._hump = new Hump(HUMP.starch);
    this._frag = 'starch';
    this._ticks = new Set();
    this._res = null;
    this._wait = START_IN;
    this._railT = 0;
    this._hills = RAIL.map((r) => {
      const h = new Hump({ openKj: 96, closedKj: 55, valleyKj: -15 });
      h.drop = r.drop;
      return h;
    });
  }

  enter(stage) {
    this._ticks = new Set();
    this._res = null;
    this._railT = 0;
    for (const h of this._hills) { h.k = 0; h.ballU = -1; }
    if (stage === S_RULE) {
      this._frag = 'starch';
      this._bay.reset({ prot: 'amylase', mol: 'starch' });
      this._bay.seat = 1;
      this._bay.close = 0.72;
      this._hump.reset(HUMP.starch);
      this._hump.k = 1;
      this._wait = 0;
      return;
    }
    if (stage === S_RAIL) {
      // the rail beat draws its own two Hills and never reads the hump card, so
      // clear the card's state here rather than carrying the previous beat's
      // closed-pocket reading into a beat that does not show it
      this._hump.reset(HUMP.starch);
      this._bay.reset({ prot: 'amylase', mol: null });
      this._wait = 0;
      return;
    }
    this._frag = BEAT_FRAG[stage] ?? 'starch';
    this._bay.reset({ prot: 'amylase', mol: null });
    this._hump.reset(HUMP[this._frag]);
    this._wait = START_IN;
    this.requestUiUpdate?.();
  }

  isControlHidden() { return this.stage === S_RULE || this.stage === S_RAIL; }
  getControlValue(id) { return id === 'frag' ? this._frag : undefined; }
  isControlDisabled() { return this._bay.busy; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'frag') { this._frag = value; this._start(); }
    else this._start();
    this.requestUiUpdate?.();
  }

  _start() {
    this._ticks = new Set();
    this._res = null;
    this._wait = 0;
    this._hump.reset(HUMP[this._frag]);
    this._bay.offer(this._frag);
  }

  update(d) {
    if (this.stage === S_RAIL) {
      if (this._railT >= RAIL_END) return;
      this._railT += d;
      for (const h of this._hills) h.k = smooth((this._railT - RAIL_S) / 0.9);
      this._hills[0].ballU = smooth((this._railT - RAIL_S) / 2.1);
      const t = this._railT - RAIL_S - 1.5;
      this._hills[1].ballU = t < 0 ? -1 : t < 1.5 ? 0.56 * smooth(t / 1.5) : 0.56 - 0.38 * smooth((t - 1.5) / 0.9);
      return;
    }
    if (this.stage === S_RULE) return;
    if (this._wait > 0) {
      this._wait -= d;
      if (this._wait <= 0) { this._wait = 0; this._bay.offer(this._frag); }
      return;
    }
    const ended = this._bay.step(d);
    if (!ended) return;
    this._ticks.add(ended);
    if (ended === 'strain') this._hump.k = 1;
    if (this._bay.phase === 'done') this._res = this._bay.result;
  }

  busy() {
    if (this.stage === S_RAIL) return this._railT < RAIL_END;
    if (this.stage === S_RULE) return false;
    return this._wait > 0 || this._bay.busy;
  }

  pointerUp(p) {
    if (this.stage === S_RULE || this.stage === S_RAIL) return;
    if (p.x > BAY_BOX.x && p.x < BAY_BOX.x + BAY_BOX.w
      && p.y > BAY_BOX.y && p.y < BAY_BOX.y + BAY_BOX.h) this._start();
  }

  _rows(c) {
    if (this.stage === S_RULE) {
      return RULE_ROWS.map(([text, swatch]) => ({ text, swatch, mark: true, col: c.label }));
    }
    if (this._res && this._res !== 'cut') {
      return [
        { text: 'in the pocket', swatch: 's3', mark: true, col: c.label },
        { text: this._res === 'nofit' ? 'the pocket stops' : 'nothing to grip', swatch: 's6', mark: false, col: c.label },
        { text: 'hump unchanged', swatch: 'labelMuted', mark: null, col: c.labelMuted },
      ];
    }
    return RUN_ROWS.map(([key, text]) => ({
      text, swatch: 's3', mark: this._ticks.has(key) ? true : null,
      col: this._ticks.has(key) ? c.label : c.labelMuted,
    }));
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 16, 664, LAYOUT.bench);
    if (this.stage === S_RAIL) { this._drawRail(ctx, c, t); return; }
    ellipse(ctx, LAYOUT.bay.x, LAYOUT.bay.y, 168, 150);
    ctx.fillStyle = alpha(c[PROTEINS.amylase.col], 0.08);
    ctx.fill();

    this._bay.draw(ctx, c, t, { from: { x: 470, y: LAYOUT.tray.mol } });
    drawHumpCard(ctx, c, CARD_HUMP, { hump: this._hump });
    drawRecord(ctx, c, CARD_LOG, this._rows(c), { title: this.stage === S_RULE ? 'the rule' : 'the run' });

    pill(ctx, c, PROTEINS.amylase.name, 20, 30, { bg: c[PROTEINS.amylase.col], size: 15, align: 'left' });
    if (this.stage === S_NAMES) {
      const p = popAt(this.age, 0.5);
      pill(ctx, c, 'enzyme', 92, 150, { bg: c.s4, size: 15, align: 'left' });
      leader(ctx, 168, 150, 176, 196, alpha(c.s4, 0.9), p ? p.alpha ?? 1 : 1);
      pill(ctx, c, 'active site', 341, 92, { bg: c.s4, size: 15 });
      leader(ctx, 341, 106, 341, 158, alpha(c.s4, 0.9), p ? p.alpha ?? 1 : 1);
      pill(ctx, c, 'substrate', 392, 306, { bg: c.s4, size: 14 });
      leader(ctx, 358, 298, 346, 236, alpha(c.s4, 0.9), p ? p.alpha ?? 1 : 1);
    }
    if (this.stage === S_RULE) {
      let x = 40;
      for (const [text, col] of [['bends to fit', 's4'], ['lowers the hump', 's3'], ['never the valley', 's5']]) {
        x += pill(ctx, c, text, x, 356, { bg: c[col], size: 15, align: 'left' }).w + 8;
      }
    }
    if (this._res === 'cut' && this.stage !== S_RULE) {
      const p = popAt(this.age - (this._doneAt ?? this.age), 0);
      pill(ctx, c, `${gainText(HUMP[this._frag].open, HUMP[this._frag].closed)}x faster`, 250, 62, {
        bg: c.good, size: 15, ...(p ?? {}),
      });
    }
    if (this._frag === 'cellulose' || this._frag === 'sucrose') {
      pill(ctx, c, FRAGS[this._frag].link, 250, 62, { bg: c.warning, size: 14 });
    }
    if (this.stage !== S_RULE && !this._res && !this._bay.busy) {
      pill(ctx, c, 'tap the protein to dock it', 250, 348, {
        bg: c.accent, size: 15, scale: 1 + 0.04 * Math.sin(t * 5),
      });
    }
  }

  _drawRail(ctx, c, t) {
    pill(ctx, c, 'the same hump, lowered on both', 20, 30, { bg: c.s5, size: 15, align: 'left' });
    for (let i = 0; i < RAIL.length; i++) {
      const r = RAIL[i];
      const h = this._hills[i];
      drawCard(ctx, c, r.x, r.y, r.w, r.h);
      pill(ctx, c, r.label, r.x + 12, r.y, { bg: c.s3, size: 15, align: 'left' });
      h.box = { x: r.x + 24, y: r.y + 44, w: r.w - 48, h: 116 };
      h.draw(ctx, c, { col: c.s3 });
      pill(ctx, c, `${h.openKj} \u2192 ${h.closedKj}`, r.x + r.w / 2, r.y + r.h - 26, { bg: c.accent, size: 15 });
      if (this._railT >= RAIL_END) {
        pill(ctx, c, r.verdict, r.x + r.w / 2, r.y + r.h + 30, { bg: c[r.col], size: 15 });
      }
    }
    const p = popAt(this.age, 0.3);
    pill(ctx, c, 'the valley never moves', 340, 62, { bg: c.s5, size: 15, ...(p ?? {}) });
    if (this._railT > RAIL_END - 0.6) {
      pill(ctx, c, 'an uphill reaction still will not run', 340, 440, { bg: c.warning, size: 15 });
    }
    void t; void darken; void lighten; void font; void mix; void drawMark; void lipCharge; void VERDICT; void FRAG_ORDER;
  }
}
