/**
 * BatterLabScene-no-fermentation - blk-l05-08-01-s05 (what-if). Kabir's bowl of
 * batter and the microbes he has put in it: ones that cannot hand a full bucket
 * of electrons anywhere. Turn the dial and watch one night go two ways.
 *
 * Beats (splitSteps() counts 3, authored: setup / run / nails):
 *   0 setup - Kabir's bowl, already risen, and the question he has to commit to
 *             before the dial unlocks. Every control is hidden.
 *   1 run   - the dial. Kabir's microbes fill the buckets in seconds and jam at
 *             step six; the real ones hand them onto pyruvate and the bowl
 *             doubles overnight.
 *   2 nails - the result held, with the two takeaway chips.
 *
 * Both worlds are true: a cell that cannot empty a bucket still gets the two
 * coins glycolysis pays out front, and then stops, while a cell that can really
 * does keep glycolysis running. Each result is marked against what Ajji
 * measured, not against the dial.
 *
 * Canvas: a conveyor that jams, a pile growing behind the wheel and a bowl that
 * either doubles or does not are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, font, drawWall, drawShelf, drawCard } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  EXPLAIN, drawFullRail, Ferment, Microbe, drawBowl, drawTriose, drawCoin,
  verdictPill, gaugeVerdict,
} from './BatterLabKit.js';

const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_SETUP, dwellMs: null }],
  [{ idx: S_RUN, dwellMs: null }],
  [{ idx: S_NAILS, dwellMs: null }],
];

/** Kabir's world: four buckets, and nothing at all to empty them into. */
const JAM = { handOn: false, feed: 4, buckets: 4, stepS: 0.3, inS: 0.6 };
/** The real microbes: eight buckets, emptied onto pyruvate as they fill. */
const REAL = { handOn: true, feed: 3, buckets: 8, stepS: 0.26, inS: 0.7 };

export class BatterLabSceneNoFermentation extends StoryScene {
  static CONTINUOUS = false;   // both runs end; busy() covers them
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives this slide no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Kabir\'s bowl of batter, and the microbes he has put in it. Before anything moves you are asked what the ' +
    'batter does overnight. With the dial on, his microbes cannot hand a full bucket of electrons anywhere: they ' +
    'fill all four buckets in seconds and then jam at step six, so there is no gas, no sourness and no doubling, ' +
    'and the idlis are bricks. With the dial off, the real microbes hand each bucket onto a pyruvate instead, and ' +
    'the batter doubles and goes sour overnight.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Hand the electrons on: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Hand the electrons on: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';          // the host lights the button whose id this is
    this._jam = new Microbe(JAM);
    this._real = new Microbe(REAL);
    this._bowl = new Ferment({ temp: 'room', salt: 'none', hours: 10 });
    this._dialled = false;
    this._endAt = -1;
    this._verdictAt = -1;
  }

  /** The microbe the dial position is running: ON is Kabir's world. */
  get _cell() { return this.mode === 'on' ? this._jam : this._real; }
  get _on() { return this.mode === 'on'; }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    this._jam.reset();
    this._real.reset();
    this._bowl.reset();
    this._endAt = -1;
    this._verdictAt = -1;
    this._dialled = false;
    if (stage === S_SETUP) {
      this.mode = 'on';
      // Kabir's bowl, already risen: the thing being predicted about
      this._bowl.h = 9.4;
    } else if (stage === S_NAILS) {
      this.mode = 'on';
      this._dialled = true;
      this._start();
      this._verdictAt = 0;
    } else {
      this.mode = 'off';
    }
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden() { return this.stage === S_SETUP; }
  isControlDisabled() { return this._cell.busy || this._bowl.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._start();
    }
    this.requestUiUpdate?.();
  }

  _start() {
    this._endAt = -1;
    this._jam.reset();
    this._real.reset();
    this._bowl.reset();
    if (this._on) {
      this._jam.begin();
      // the batter never gets going: no gas means no rise at all
      this._bowl.h = 0;
    } else {
      this._real.begin();
      this._bowl.begin();
    }
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._cell.busy) {
      this._cell.advance(d);
    }
    if (!this._on && this._bowl.busy) this._bowl.step(d);
    if (!this._cell.busy && !this._bowl.busy && this._endAt < 0 && this._dialled) this._endAt = 0;
    if (this._endAt >= 0 && this._endAt < 1.2) this._endAt += d;
    if (this._verdictAt >= 0 && this._verdictAt < 1.2) {
      const was = this._verdictAt;
      this._verdictAt += d;
      if (was < 0.35 && this._verdictAt >= 0.35) this.celebrate(this._on ? 190 : 480, 300, this._on ? 18 : 30);
    }
  }

  busy() {
    if (this._endAt >= 0 && this._endAt < 1.2) return true;
    if (this._verdictAt >= 0 && this._verdictAt < 1.2) return true;
    return this._cell.busy || this._bowl.busy;
  }

  // -- Drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SETUP) this._drawSetup(ctx, c, t);
    else this._drawRun(ctx, c, t);
    drawShelf(ctx, c, 8, 672, EXPLAIN.shelfY);
  }

  _drawSetup(ctx, c, t) {
    pill(ctx, c, "Kabir's batter", 16, EXPLAIN.headY, { bg: c.flame, size: 15, align: 'left' });
    pill(ctx, c, 'he says it doubles', 190, 62, { bg: c.warning, size: 15 });
    const box = { x: 40, y: 92, w: 300, h: 236 };
    const g = drawBowl(ctx, c, box, { rise: this._bowl.rise, sour: this._bowl.sour, gas: 0.9, t, count: 14 });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 13);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('2x', box.x - 8, g.full);
    ctx.fillText('1x', box.x - 8, g.start);
    ctx.textAlign = 'center';
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = c.label;
    ctx.fillText(`${this._bowl.rise.toFixed(2)}x`, box.x + box.w / 2, 360);
    drawKabir(ctx, c, 566, 320, 0.95, 'proud', t);
    pill(ctx, c, 'Kabir', 566, 340, { bg: c.flame, size: 15 });
    // the question he has to answer before the dial unlocks
    const q = popAt(this.age, 0.4);
    if (q) pill(ctx, c, 'predict: what does the batter do overnight?', 420, 104, { bg: c.warning, size: 16, ...q });
    const r = popAt(this.age, 1.5);
    if (r) pill(ctx, c, 'predict: what happens at step six?', 420, 146, { bg: c.warning, size: 16, ...r });
  }

  _drawRun(ctx, c, t) {
    const on = this._on;
    pill(ctx, c, on ? "Kabir's microbes" : 'the real microbes', 16, EXPLAIN.headY,
      { bg: on ? c.warning : c.good, size: 15, align: 'left' });
    this._drawBowl(ctx, c, t, on);
    this._drawCell(ctx, c, t, on);
    this._drawResult(ctx, c, t, on);
  }

  _drawBowl(ctx, c, t, on) {
    const box = { x: 30, y: 108, w: 280, h: 226 };
    const g = drawBowl(ctx, c, box, {
      rise: this._bowl.rise, sour: this._bowl.sour,
      gas: Math.max(0, Math.min(1, (this._bowl.rise - 1) / 1.02)),
      t, busy: this._bowl.busy, count: 14,
    });
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 13);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('2x', box.x - 8, g.full);
    ctx.fillText('1x', box.x - 8, g.start);
    ctx.textAlign = 'center';
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = c.label;
    ctx.fillText(`${this._bowl.rise.toFixed(2)}x`, box.x + box.w / 2, 380);
    pill(ctx, c, 'the bowl', box.x + 2, 64, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  _drawCell(ctx, c, t, on) {
    const m = this._cell;
    pill(ctx, c, 'inside one microbe', 336, EXPLAIN.headY, { bg: c.s5, size: 15, align: 'left' });
    drawFullRail(ctx, c, { m, t, blocked: on && m.pipe.jam >= 0 });
    if (on && m.pipe.stuck.length) {
      // the pile waits upstream of step six, where the wheels have stopped
      for (let i = 0; i < m.pipe.stuck.length; i++) {
        drawTriose(ctx, c, 152 + i * 30, 74 + (i % 2) * 8, 0.95, { blocked: true });
      }
      pill(ctx, c, 'the pile waits at step 6', 448, 74, { bg: c.bad, size: 14 });
    }
    // what the cell managed: the coins it made, and the buckets it emptied
    const b0 = { x: 330, y: 226, w: 152, h: 96 };
    drawCard(ctx, c, b0.x, b0.y, b0.w, b0.h);
    pill(ctx, c, 'coins', b0.x + 12, b0.y + 18, { bg: c.warning, size: 14, align: 'left' });
    const gl = Math.floor(m.pipe.throughPieces / 2);
    const coins = on ? (gl >= 1 ? 2 : 0) : Math.min(5, gl * 2);
    for (let i = 0; i < coins; i++) drawCoin(ctx, c, b0.x + 24 + i * 24, b0.y + 44, 9);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(coins ? `+${coins} net` : 'none yet', b0.x + 12, b0.y + 68);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(on ? 'then it stops' : 'and it goes on', b0.x + 12, b0.y + 86);

    const b1 = { x: 492, y: 226, w: 158, h: 96 };
    drawCard(ctx, c, b1.x, b1.y, b1.w, b1.h);
    pill(ctx, c, 'buckets', b1.x + 12, b1.y + 18, { bg: c.s1, size: 14, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 20, true);
    ctx.textAlign = 'left';
    ctx.fillText(on ? `${m.pipe.buckets}/${m.pipe.buckets}` : `${m.emptied} out`,
      b1.x + 12, b1.y + 48);
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.fillText(on ? 'nowhere to go' : 'onto pyruvate', b1.x + 12, b1.y + 76);
  }

  _drawResult(ctx, c, t, on) {
    if (this.stage === S_RUN) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', 340, EXPLAIN.hintY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      pill(ctx, c, on ? 'nothing empties the buckets' : 'the buckets empty onto pyruvate',
        340, EXPLAIN.hintY, { bg: on ? c.warning : c.good, size: 15 });
    }
    if (this._endAt < 0) return;
    const q = popAt(this._endAt, 0.3);
    if (on) {
      verdictPill(ctx, c, `jams at step ${this._jam.pipe.jam + 1 || 6}`, 340, 372, false, { size: 15, ...(q || {}) });
      pill(ctx, c, 'no gas, no sourness, no doubling', 340, 404, { bg: c.warning, size: 14, ...(q || {}) });
    } else {
      const v = gaugeVerdict('gas', this._bowl);
      verdictPill(ctx, c, v.text, 340, 372, v.ok, { size: 15, ...(q || {}) });
      pill(ctx, c, 'the idlis come out light, full of holes', 340, 404, { bg: c.good, size: 14, ...(q || {}) });
    }
    if (this.stage === S_NAILS) {
      const a = popAt(this._verdictAt, 0.3);
      pill(ctx, c, 'no way to empty buckets: two coins, then stop', 340, 444, { bg: c.warning, size: 14, ...(a || {}) });
      const b = popAt(this._verdictAt, 1.0);
      pill(ctx, c, 'the cheapest way to keep the two coins coming', 340, 474,
        { bg: c.s5, size: 14, ...(b || {}) });
    }
  }
}
