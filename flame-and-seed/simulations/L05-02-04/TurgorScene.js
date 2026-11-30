/**
 * TurgorScene - blk-l05-02-04-s03 (observe). One glass dish, one cell in it and
 * a record the learner fills: Ajji's plant cell drinks in pure water until the
 * pressure on its fence stops it, a blood cell with no fence swells and tears,
 * and in strong salt water the plant cell's skin lets go of the fence and the
 * seedling on the panel goes limp. Then the same cell twice, once with water
 * channels and once without, so the speed can be compared.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens    - the cell is drawn a thousand times too big; the fence is a real
 *               cellulose wall and the channels are real proteins; the blood
 *               cell has no fence and the pressure is a number no cell reports;
 *               the seconds on the gauges are the model's own.
 *   1 Plant   - pure water, a fenced plant cell. Run it: the water comes in, the
 *               pressure climbs until it balances, and the cell is firm.
 *   2 Blood   - the same pure water, a blood cell with no fence. It bursts.
 *   3 Salt    - the plant cell in strong salt water. The skin pulls away from
 *               the fence and the seedling on the panel goes limp.
 *   4 Channels - both cells side by side, one with water channels and one with
 *               the plain bilayer, and the two times in the record.
 *
 * Canvas: water crossing a skin, a swelling skin, a tearing one and a drooping
 * seedling are all continuous motion. Labels are chips only; the why stays in
 * the slide.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, pill, lighten, darken, leader } from '../shared/StoryKit.js';
import {
  Cell, SALT, drawDish, drawCell, drawSeedling, drawPanel, drawRow, drawReading,
  popScale,
} from './TurgorKit.js';

const S_LENS = 0, S_PLANT = 1, S_BLOOD = 2, S_SALT = 3, S_CHANNELS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PLANT, dwellMs: null }],
  [{ idx: S_BLOOD, dwellMs: null }],
  [{ idx: S_SALT, dwellMs: null }],
  [{ idx: S_CHANNELS, dwellMs: null }],
];

// The single-cell layout, beats 1 to 3.
const DISH = { x: 24, y: 92, w: 344, h: 366 };
const AT = { x: 196, y: 264, r: 86 };
const CARD = { x: 384, y: 100, w: 278, h: 192 };
const LEAF = { x: 384, y: 304, w: 278, h: 148 };
const SHELF = 470;
// The two-cell layout, beat 4.
const DISH_A = { x: 24, y: 86, w: 306, h: 288 };
const DISH_B = { x: 350, y: 86, w: 306, h: 288 };
const AT_A = { x: 177, y: 228, r: 70 };
const AT_B = { x: 503, y: 228, r: 70 };
const TAPE = { x: 24, y: 386, w: 632, h: 94 };

export class TurgorScene extends StoryScene {
  static CONTINUOUS = false;              // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A plant cell, a blood cell and a glass dish on a bench. Put the fenced plant cell in pure water and run it: ' +
    'water enters by osmosis, the pressure on the cellulose fence climbs to 6.4 atmospheres, and from there on as ' +
    'much water leaves as arrives, so the cell is firm. A blood cell has no fence: in the same pure water it swells ' +
    'and bursts. In ' +
    'strong salt water the plant cell loses water, its skin pulls away from the fence and the seedling on the ' +
    'panel goes limp. Without the water channels the same cell takes about three and a half times as long to go firm.';

  static CONTROLS = [
    {
      type: 'select', id: 'cell', label: 'In the dish:', options: [
        { value: 'plant', label: 'plant cell' }, { value: 'blood', label: 'blood cell' },
      ],
    },
    {
      type: 'select', id: 'bath', label: 'The bath:', options: [
        { value: 'pure', label: 'pure water' }, { value: 'salt', label: 'strong salt water' },
      ],
    },
    { type: 'button', id: 'on', label: 'Water channels: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'off', label: 'Water channels: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Put it in the bath' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'on';
    this._pick = 'plant';
    this._bath = 'pure';
    this._cell = new Cell({ kind: 'plant' });
    this._pair = [new Cell({ kind: 'plant' }), new Cell({ kind: 'plant' })];
    this._log = [];
    this._wasDone = false;
    this._pairDone = false;
  }

  // -- The Lens -------------------------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 4, 15, 0, Math.PI * 2);
          g.fillStyle = darken(c.s1, 0.35); g.fill();
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x - 4, y - 4, 5, 0, Math.PI * 2);
          g.fillStyle = lighten(c.s1, 0.55); g.fill();
        },
        text: 'the cell is drawn 1000\u00d7 too big',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.rect(x - 16, y - 10, 32, 20, 5);
          g.fillStyle = darken(c.mold, 0.3); g.fill();
          g.beginPath(); g.rect(x - 16, y - 14, 32, 20, 5);
          g.fillStyle = c.mold; g.fill();
          g.fillStyle = c.s7;
          g.fillRect(x - 5, y - 14, 4, 20);
          g.fillRect(x + 1, y - 14, 4, 20);
        },
        text: 'the fence is a cellulose wall',
        sub: 'the channels are real proteins too',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 4, 15, 0, Math.PI * 2);
          g.fillStyle = darken(c.meat, 0.3); g.fill();
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.meat; g.fill();
        },
        text: 'the blood cell has no fence',
        sub: 'no cell reports that number',
      },
      {
        icon: (g, x, y, t) => {
          g.beginPath(); g.arc(x, y + 4, 15, 0, Math.PI * 2);
          g.fillStyle = darken(c.s5, 0.32); g.fill();
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
          g.fillStyle = c.s5; g.fill();
          g.beginPath();
          g.moveTo(x, y); g.lineTo(x, y - 8);
          g.moveTo(x, y); g.lineTo(x + Math.cos(t * 2) * 6, y + Math.sin(t * 2) * 6);
          g.strokeStyle = darken(c.s5, 0.6);
          g.lineWidth = 2.5;
          g.lineCap = 'round';
          g.stroke();
        },
        text: 'the seconds are the model\'s own',
      },
    ];
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    this._log = [];
    this._wasDone = false;
    this._pairDone = false;
    // The two-cell beat draws neither the pick nor the bath, so these two must
    // be put back to their defaults here. Left alone they kept whatever the
    // previous beat had set, so the same slide reached by two routes carried
    // two different models.
    this._pick = 'plant';
    this._bath = 'pure';
    this._cell.reset({ kind: 'plant', channels: this.mode === 'on', bath: 0 });
    if (stage === S_CHANNELS) this._resetPair();
    else {
      this._bath = stage === S_SALT ? 'salt' : 'pure';
      this._cell.reset({
        kind: stage === S_BLOOD ? 'blood' : 'plant',
        channels: this.mode === 'on',
        bath: this._bathValue(),
      });
    }
    this.requestUiUpdate?.();
  }

  _resetPair() {
    this._pair[0].reset({ channels: this.mode === 'on' });
    this._pair[1].reset({ channels: this.mode === 'off' });
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'run') return false;
    return this.stage === S_CHANNELS;
  }
  isControlDisabled() { return this._moving(); }
  getControlValue(id) {
    if (id === 'cell') return this.stage === S_CHANNELS ? 'plant' : this._pick;
    if (id === 'bath') return this._bath;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'run') this._run();
    else if (id === 'on' || id === 'off') {
      this.mode = id;
      if (this.stage === S_CHANNELS) { this._resetPair(); this._pairDone = false; }
      else this._cell.reset({ kind: this._pick, channels: id === 'on', bath: this._bathValue() });
    } else if (id === 'cell') {
      this._pick = value;
      this._cell.reset({ kind: value, channels: this.mode === 'on', bath: this._bathValue() });
    } else if (id === 'bath') {
      this._bath = value;
      this._cell.reset({ kind: this._pick, channels: this.mode === 'on', bath: this._bathValue() });
    }
    this.requestUiUpdate?.();
  }

  _bathValue() { return this._bath === 'salt' ? SALT : 0; }

  _run() {
    if (this.stage === S_CHANNELS) { this._pair[0].go(); this._pair[1].go(); }
    else this._cell.go();
  }

  // -- Pointer --------------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_LENS || this._moving()) return;
    if (this.stage === S_CHANNELS) {
      if (p.y > 60 && p.y < 400) this._run();
    } else if (p.x > 24 && p.x < 368 && p.y > 92 && p.y < 458) this._run();
  }

  _moving() {
    if (this.stage === S_CHANNELS) return this._pair.some((k) => k.busy);
    return this._cell.busy;
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    if (this.stage === S_CHANNELS) {
      for (const k of this._pair) k.step(d);
      if (this._pair.every((k) => k.done) && !this._pairDone) {
        this._pairDone = true;
        this.celebrate(340, 240, 30);
        this.requestUiUpdate?.();
      }
      return;
    }
    const was = this._wasDone;
    this._cell.step(d);
    if (!was && this._cell.done) {
      const k = this._cell;
      this._log.push(`${k.kind === 'plant' ? 'plant' : 'blood'} \u00b7 ${this._bath === 'salt' ? 'salt' : 'pure'} \u2192 ${k.shownS}`);
      if (this._log.length > 3) this._log.shift();
      if (k.firm || k.burst) this.celebrate(AT.x, AT.y - 20, 28);
      this.requestUiUpdate?.();
    }
    this._wasDone = this._cell.done;
  }

  busy() { return this._moving(); }

  // -- Draw -----------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_CHANNELS) this._drawPair(ctx, c, t);
    else this._drawOne(ctx, c, t);
  }

  _drawOne(ctx, c, t) {
    const k = this._cell;
    drawShelf(ctx, c, 14, 666, SHELF);
    drawDish(ctx, c, DISH, { salt: this._bathValue(), surface: 46, t });
    drawCell(ctx, c, { cx: AT.x, cy: AT.y, r: AT.r, cell: k, t });
    if (k.detached) {
      leader(ctx, 158, 392, 106, 286, c.warning);
      pill(ctx, c, 'the gap', 196, 402, { bg: c.warning, size: 14 });
    }
    if (k.fence) pill(ctx, c, 'cellulose fence', 196, 432, { bg: c.mold, size: 14 });
    if (this.stage !== S_LENS) {
      this._drawCard(ctx, c);
      this._drawLeaf(ctx, c, t);
    }
    this._drawTop(ctx, c, t);
    this._drawBottom(ctx, c, t, k);
  }

  _drawCard(ctx, c) {
    const k = this._cell;
    drawPanel(ctx, c, CARD, 'the cell', c.accent);
    drawRow(ctx, c, CARD, 162, 'water', k.shownW, k.shownW === '0%' ? c.labelMuted : c.s1);
    drawRow(ctx, c, CARD, 202, 'pressure', `${k.shownP} atm`, k.P > 0.05 ? c.good : c.labelMuted);
    drawRow(ctx, c, CARD, 242, 'shape', k.shownS, k.burst ? c.bad : (k.detached ? c.warning : c.good));
    if (k.busy) pill(ctx, c, phaseOf(k), CARD.x + CARD.w / 2, 276, { bg: c.accent, size: 14 });
  }

  _drawLeaf(ctx, c, t) {
    const k = this._cell;
    drawPanel(ctx, c, LEAF, 'the leaf', c.mold);
    const firm = k.kind === 'blood' ? 0 : Math.max(0, Math.min(1, (k.V - 0.8) / 0.45));
    drawSeedling(ctx, c, 500, 440, firm, t);
    const say = k.kind === 'blood' ? 'no leaf here'
      : firm > 0.8 ? 'standing' : firm > 0.4 ? 'partly up' : 'limp';
    pill(ctx, c, say, LEAF.x + LEAF.w - 16, LEAF.y + 20,
      { bg: firm > 0.8 ? c.good : c.warning, size: 14, align: 'right' });
  }

  _drawTop(ctx, c, t) {
    pill(ctx, c, this._cell.kind === 'plant' ? 'plant cell' : 'blood cell', 24, 30,
      { bg: this._cell.kind === 'plant' ? c.s3 : c.meat, size: 15, align: 'left' });
    pill(ctx, c, this.mode === 'on' ? 'channels on' : 'channels off', 340, 30,
      { bg: this.mode === 'on' ? c.s7 : c.labelMuted, size: 14 });
    pill(ctx, c, this._bath === 'salt' ? 'strong salt water' : 'pure water', 656, 30,
      { bg: this._bath === 'salt' ? c.s2 : c.s1, size: 15, align: 'right' });
  }

  _drawBottom(ctx, c, t, k) {
    if (k.busy) { pill(ctx, c, 'running', 196, 496, { bg: c.accent, size: 15 }); return; }
    if (k.done) {
      const since = k.t - k.finished;
      const q = since < 0.5 ? popScale(since) : null;
      const say = k.burst ? 'no fence: bursts' : k.detached ? 'skin off the fence' : 'firm: turgor';
      const col = k.burst ? c.bad : k.detached ? c.warning : c.good;
      pill(ctx, c, say, 196, 496, { bg: col, size: 15, ...(q ?? {}) });
      let x = 24;
      for (const row of this._log) {
        const w = pill(ctx, c, row, x, 496, { bg: c.labelMuted, size: 14, align: 'left' }).w;
        if (x + w > 656) break;
        x += w + 8;
      }
      return;
    }
    pill(ctx, c, this.stage === S_LENS ? 'the cell at rest' : 'put it in the bath', 196, 496,
      { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  _drawPair(ctx, c, t) {
    const [a, b] = this._pair;
    drawShelf(ctx, c, 14, 666, 376);
    drawDish(ctx, c, DISH_A, { salt: 0, surface: 36, t });
    drawDish(ctx, c, DISH_B, { salt: 0, surface: 36, t });
    drawCell(ctx, c, { cx: AT_A.x, cy: AT_A.y, r: AT_A.r, cell: a, t });
    drawCell(ctx, c, { cx: AT_B.x, cy: AT_B.y, r: AT_B.r, cell: b, t });
    for (const [k, at] of [[a, AT_A], [b, AT_B]]) {
      pill(ctx, c, k.channels ? 'water channels' : 'plain bilayer', at.x, 108,
        { bg: k.channels ? c.s7 : c.labelMuted, size: 15 });
      pill(ctx, c, 'plant cell \u00b7 pure water', at.x, 352, { bg: c.s3, size: 14 });
    }

    drawPanel(ctx, c, TAPE, 'time to go firm', c.accent);
    [[a, 'channels'], [b, 'bilayer']].forEach(([k, name], i) => {
      const y = TAPE.y + 52 + i * 26;
      pill(ctx, c, name, TAPE.x + 16, y, { bg: c.s5, size: 14, align: 'left' });
      const txt = k.done ? `${k.finished.toFixed(1)} s` : (k.busy ? 'going' : 'not yet');
      pill(ctx, c, txt, TAPE.x + 226, y, { bg: k.done ? c.good : c.labelMuted, size: 15, align: 'right' });
    });
    const both = a.done && b.done;
    drawReading(ctx, c, TAPE.x + 248, TAPE.y + 26, 150, 44,
      both ? `${(b.finished / a.finished).toFixed(1)}\u00d7 slower` : '?',
      both ? c.s2 : c.labelMuted, { size: 20 });
    if (both) {
      const since = a.t - a.finished;
      const q = since < 0.5 ? popScale(since) : null;
      pill(ctx, c, 'no channels: slow', TAPE.x + 496, TAPE.y + 48, { bg: c.s2, size: 14, ...(q ?? {}) });
    }
    if (this._moving()) pill(ctx, c, 'running', 340, 504, { bg: c.accent, size: 15 });
    else if (!both) pill(ctx, c, 'run both again', 340, 504, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}

/** The one word the scene shows for what the run is doing right now. */
function phaseOf(k) {
  if (k.burst) return 'bursting';
  if (k.outward) return k.detached ? 'skin letting go' : 'water leaving';
  if (k.V >= 1.249) return 'pressure building';
  return 'water coming in';
}
