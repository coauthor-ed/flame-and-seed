/**
 * RelayAmplifierScene-labelled - blk-l07-01-01-s04 (explain). The same relay as
 * the observe slide, replayed one paragraph at a time with the parts named: the
 * messenger never enters the cell, the fit bends the fold, the bend is relayed
 * inward, each step activates many of the next, and the sugar bank pays out.
 *
 * Beats (the slide's paragraphs, splitSteps() counts 5):
 *   0 Signal  - the messenger fits a receptor on the outside face and the fold
 *               bends; the shape crosses the wall, the molecule does not.
 *   1 Relay   - the bent receptor switches on an enzyme; the chain of shape
 *               changes passes the message inward.
 *   2 Grow    - one receptor, a hundred enzymes, ten thousand, a million; the last
 *               enzymes are glycogen phosphorylase and the bank pays out.
 *   3 In one  - fits, bends, relayed, each step many: amplification.
 *   4 Bank    - the response was the sugar bank paying out, switched on by one
 *               shape change at the wall.
 *
 * Canvas: the fold bending and the wave running are continuous motion. The
 * numbers are on the tiles, the parts are tags, and the takeaway is chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, rr, mix, alpha, pill, popAt, font, ellipse } from '../shared/StoryKit.js';
import {
  Relay, LAY, STEP_KEYS, layoutFor, heldFor, commas, compact, taggedPill,
  drawBackdrop, drawBlood, drawCellBody, drawWallBand, drawTide, drawReceptor, drawStation,
  drawBank, drawOutCard, drawRelayArrow, drawArriving, drawOutgoing,
} from './RelayKit.js';

const S_SIGNAL = 0, S_RELAY = 1, S_GROW = 2, S_IN_ONE = 3, S_BANK = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_SIGNAL, dwellMs: null }],
  [{ idx: S_RELAY, dwellMs: null }],
  [{ idx: S_GROW, dwellMs: null }],
  [{ idx: S_IN_ONE, dwellMs: null }],
  [{ idx: S_BANK, dwellMs: null }],
];

// where each paragraph's scripted run halts
const STOP = {
  [S_SIGNAL]: 'fit', [S_RELAY]: 'wave', [S_GROW]: 'end', [S_IN_ONE]: 'end', [S_BANK]: 'end',
};
const WATCH = {
  [S_SIGNAL]: 'a signal never enters',
  [S_RELAY]: 'a chain of shape changes',
  [S_GROW]: 'one activates many',
  [S_IN_ONE]: 'the whole message in one line',
  [S_BANK]: 'the response: sugar out',
};
const LAST_NAME = 'phosphorylase';

export class RelayAmplifierSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() is the relay run
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The same relay, with the parts named. A messenger molecule fits a receptor on the outside face of a liver ' +
    'cell and never enters it: the fit bends the receptor\'s fold, so its inside face changes shape too, and the ' +
    'shape crosses the wall without the molecule crossing. The bent receptor switches on an enzyme inside, which ' +
    'makes many copies of a small messenger, each of which switches on another enzyme: a relay. At every step one ' +
    'activates many, so one receptor gives a hundred enzymes, ten thousand, a million. The last enzymes are ' +
    'glycogen phosphorylase, and they clip millions of glucose off the sugar bank into the blood: one molecule in, ' +
    'millions out.';

  static CONTROLS = [
    { type: 'select', id: 'steps', label: 'Chain length:', options: STEP_KEYS.map((k) => ({ value: String(k), label: `${k} steps` })) },
    { type: 'button', id: 'again', label: 'Run the relay again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._steps = 4;
    this._relay = new Relay({ steps: 4 });
    this._lay = layoutFor(4);
    this._verdictAge = -1;
  }

  enter(stage) {
    this._verdictAge = -1;
    this._relay = new Relay({ steps: this._steps, stopAt: STOP[stage] ?? 'end' });
    this._lay = layoutFor(this._steps);
    heldFor(this).reset();
    this._relay.begin();
  }

  isControlDisabled(id) { return id === 'again' ? this._relay.busy : false; }
  getControlValue(id) { return id === 'steps' ? String(this._steps) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'steps') {
      const k = Number(value);
      if (!STEP_KEYS.includes(k)) return;
      this._steps = k;
    }
    this._relay = new Relay({ steps: this._steps, stopAt: STOP[this.stage] ?? 'end' });
    this._lay = layoutFor(this._steps);
    this._verdictAge = -1;
    heldFor(this).reset();
    this._relay.begin();
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._relay.step(d) === 'end' && this.stage === S_GROW) {
      this._verdictAge = 0;
      this.celebrate(W / 2, LAY.wall.y + 96, 30);
    }
  }

  busy() { return this._relay.busy; }

  draw(ctx, c, t) {
    const held = heldFor(this);
    const r = this._relay;
    const lay = this._lay;
    drawBackdrop(ctx, c);
    drawBlood(ctx, c, t);
    drawCellBody(ctx, c);
    drawTide(ctx, c, r.tideY, t);
    drawWallBand(ctx, c);
    drawOutgoing(ctx, c, r, t);
    drawReceptor(ctx, c, lay, r, t);
    drawArriving(ctx, c, r, lay, t);
    this._drawChain(ctx, c, lay, r, t);
    drawBank(ctx, c, lay.bank, r.frac(), t);
    const left = held.get('left', () => `${compact(r.bankLeft)} left`);
    pill(ctx, c, left, lay.bank.x + 14, lay.bank.y - 16, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
    drawOutCard(ctx, c, lay.out, { n: r.out, held });
    this._drawFoot(ctx, c, t, held, r, lay);
  }

  _drawChain(ctx, c, lay, r, t) {
    const named = this.stage >= S_GROW;
    for (let i = 0; i < lay.tiles.length; i++) {
      const tile = lay.tiles[i];
      const last = i === lay.tiles.length - 1;
      if (i > 0) {
        const prev = lay.tiles[i - 1];
        drawRelayArrow(ctx, c, prev.x + prev.w + 1, prev.y + lay.th * 0.44,
          tile.x - 1, tile.y + lay.th * 0.44, r.on(i - 1), last ? c.s5 : c.s1);
      }
      drawStation(ctx, c, tile.x, tile.y, tile.w, {
        on: r.on(i), t, th: lay.th, lit: last, alt: i % 2 === 1, count: r.n[i + 1],
        tag: named && last ? LAST_NAME : null,
      });
    }
  }

  _drawFoot(ctx, c, t, held, r, lay) {
    // the two summary beats give the whole chips row over to their own chain
    if (this.stage < S_IN_ONE) {
      const inN = held.get('in', () => `${r.messengers} messenger in`);
      pill(ctx, c, inN, 20, LAY.chipsY, { bg: c.s4, size: 14, align: 'left' });
      pill(ctx, c, WATCH[this.stage] || '', W / 2, LAY.chipsY, { bg: c.raised, ink: c.label, size: 14 });
      const last = held.get('last', () => commas(r.n[r.steps - 1]));
      pill(ctx, c, `last step: ${last}`, W - 20, LAY.chipsY, { bg: c.s1, size: 14, align: 'right' });
    }

    // the chain length rides on the panel on every beat, because the control
    // bar cannot be relied on to show it: the player does not re-read
    // getControlValue on mount, so the dropdown can sit on its first option
    // ("2 steps") while a four-step chain is drawn underneath it.
    const chain = held.get('chain', () => `chain: ${r.steps} steps`);
    pill(ctx, c, chain, W - 20, LAY.footY, { bg: c.raised, ink: c.label, size: 14, align: 'right' });

    if (this.stage === S_SIGNAL) {
      const p = popAt(this.age, 1.1);
      const rx = lay.receptorX;
      if (p) taggedPill(ctx, c, 'it never enters', rx + 96, 28, rx + 30, 62, { bg: c.warning, size: 15, ...p });
      const q = popAt(this.age, 1.9);
      if (q) taggedPill(ctx, c, 'the fold bent', rx + 96, 126, rx + 30, 116, { bg: c.accent, size: 15, ...q });
      return;
    }
    if (this.stage === S_RELAY) {
      if (r.busy) pill(ctx, c, 'the wave runs inward', W / 2, LAY.footY, { bg: c.accent, size: 15 });
      else pill(ctx, c, 'a relay: run it again', W / 2, LAY.footY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_GROW) {
      if (this._verdictAge >= 0) {
        const q = popAt(this._verdictAge, 0.1);
        if (q) pill(ctx, c, 'one in, millions out', W / 2, LAY.footY, { bg: c.good, size: 17, ...q });
        return;
      }
      if (r.dry) pill(ctx, c, `the bank ran dry: ${compact(r.asked())} asked`, W / 2, LAY.footY, { bg: c.warning, size: 15 });
      else pill(ctx, c, 'the bank is paying out', W / 2, LAY.footY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    if (this.stage === S_IN_ONE) {
      this._chain(ctx, c, LAY.chipsY, [
        { text: 'fits', bg: c.s4 }, { text: 'bends', bg: c.accent },
        { text: 'relayed inward', bg: c.s7 }, { text: 'each step: many', bg: c.s1 },
      ]);
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, `1 in, ${commas(r.out)} out`, W / 2, LAY.footY, { bg: c.good, size: 16, ...q });
      return;
    }
    this._chain(ctx, c, LAY.chipsY, [
      { text: 'the sugar bank pays out', bg: c.wood }, { text: 'one shape change at the wall', bg: c.accent },
    ]);
    const b = lay.bank;
    rr(ctx, b.x - 4, b.y - 4, b.w + 8, 10, 5);
    ctx.fillStyle = alpha(mix(c.broth, c.bgDeep, 0.2), 0.5);
    ctx.fill();
    ellipse(ctx, b.x + b.w / 2, b.y - 22, 7, 5);
    ctx.fillStyle = c.broth;
    ctx.fill();
  }

  /** A row of chips chained by measured width, so nothing overlaps. */
  _chain(ctx, c, y, chips) {
    let total = 0;
    const widths = chips.map((q) => {
      ctx.save();
      ctx.font = font(c, 800, 15);
      const w = ctx.measureText(q.text).width + 24 + 22;
      ctx.restore();
      total += w;
      return w;
    });
    let px = (W - total) / 2;
    chips.forEach((q, i) => {
      const p = popAt(this.age, 0.2 + i * 0.2);
      const r = pill(ctx, c, q.text, px, y, { bg: q.bg, size: 15, align: 'left', ...(p || {}) });
      if (i < chips.length - 1) drawRelayArrow(ctx, c, r.x0 + r.w + 2, y, r.x0 + r.w + 20, y, 1, q.bg);
      px += widths[i];
    });
  }
}
