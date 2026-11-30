/**
 * RelayAmplifierScene-no-amplify - blk-l07-01-01-s06 (what-if). Kabir's rule:
 * each step of the relay activates exactly one of the next, so one messenger
 * releases a couple of glucose instead of two million. Turn the dial and the
 * same cell either floods or does not.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir's one-to-one relay on the bench and the question: how much
 *             glucose leaves per messenger? Controls stay hidden, so the
 *             prediction is committed first.
 *   1 run   - the OFF/ON dial. ON: the wave passes one at a time, 2 glucose
 *             leave, and the gland that would have to make the rest swells to
 *             liver size. OFF: the real relay, 2,000,000 out, marked against
 *             what was really measured.
 *   2 nails - a whisper from a gland moves a whole body; without amplification
 *             hormones would have to be shouted. The dial stays live.
 *
 * Canvas: one world or the other on the same rig, so the counts on the tiles
 * read 1, 1, 1 or 100, 10,000, 1,000,000. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Relay, LAY, layoutFor, heldFor, commas, compact, drawMark,
  drawBackdrop, drawBlood, drawCellBody, drawWallBand, drawTide, drawReceptor, drawStation,
  drawBank, drawOutCard, drawRelayArrow, drawArriving, drawOutgoing,
} from './RelayKit.js';

const STEP_SETUP = 0, STEP_RUN = 1, STEP_NAILS = 2;
const BEAT_STEP_MAP = [
  [{ idx: STEP_SETUP, dwellMs: null }],
  [{ idx: STEP_RUN, dwellMs: null }],
  [{ idx: STEP_NAILS, dwellMs: null }],
];

const STEPS = 4;                    // the same four-step chain the measurement used
const CHIPS_Y = 424;
const FOOT_Y = 478;
const KABIR = { x: 58, y: 500, s: 0.44 };
const MEASURED = 2e6;               // what one messenger really released, in this model

export class RelayAmplifierSceneNoAmplify extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() is the relay run
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Kabir\'s rule: at every step of the relay, one protein switches on exactly one of the next, instead of a ' +
    'hundred. Turn the dial. With his rule, one messenger walks the chain and two glucose leave the sugar bank. To ' +
    'release the two million that were really measured, the blood would have to carry a million messengers to that ' +
    'one cell, and the gland that makes them would have to be as big as the liver. With the real relay, each step ' +
    'activates a hundred of the next, and the same one messenger releases two million glucose.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Real relay: each step makes 100', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's rule: each step makes 1", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'run', label: 'Run the relay' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';
    this._relay = new Relay({ steps: STEPS, amplify: false });
    this._lay = layoutFor(STEPS);
    this._dialled = false;
    this._verdict = null;
    this._verdictAge = -1;
  }

  enter(stage) {
    // the setup beat shows Kabir's one-to-one world, so the dial sits on ON
    this.mode = stage === STEP_SETUP ? 'on' : 'off';
    this._dialled = false;
    this._verdict = null;
    this._verdictAge = -1;
    this._relay = new Relay({ steps: STEPS, amplify: stage !== STEP_SETUP });
    this._lay = layoutFor(STEPS);
    heldFor(this).reset();
    if (stage === STEP_NAILS) {
      // the nails beat always shows the answer: run the real relay once
      this.mode = 'off';
      this._dialled = true;
      this._relay = new Relay({ steps: STEPS, amplify: true });
      this._relay.begin();
    }
  }

  isControlHidden() { return this.stage === STEP_SETUP; }
  isControlDisabled(id) { return id === 'run' ? this._relay.busy : false; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._fresh();
    } else if (id === 'run') {
      this._relay.begin();
    }
    this.requestUiUpdate?.();
  }

  _fresh() {
    this._relay = new Relay({ steps: STEPS, amplify: this.mode === 'off' });
    this._verdict = null;
    this._verdictAge = -1;
    heldFor(this).reset();
  }

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._relay.step(d) === 'end') this._resolve();
  }

  /** The resolve moment: mark the run against what was really measured. */
  _resolve() {
    const r = this._relay;
    this._verdictAge = 0;
    if (this.mode === 'off') {
      this._verdict = { text: `${commas(r.out)} out: the measured result`, good: true };
      this.celebrate(W / 2, LAY.wall.y + 96, 30);
    } else {
      this._verdict = { text: `${commas(r.out)} out: measured ${commas(MEASURED)}`, good: false };
    }
  }

  busy() { return this._relay.busy; }

  draw(ctx, c, t) {
    const held = heldFor(this);
    const r = this._relay;
    const lay = this._lay;
    const one = this.mode === 'on';
    drawBackdrop(ctx, c);
    const bigGland = this.mode === 'on';
    drawBlood(ctx, c, t, { gland: { big: bigGland } });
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
    pill(ctx, c, bigGland ? 'a gland like the liver' : 'the gland',
      bigGland ? 512 : 556, 78, { bg: bigGland ? c.warning : c.raised, ink: bigGland ? undefined : c.label, size: 14 });
    drawKabir(ctx, c, KABIR.x, KABIR.y, KABIR.s,
      this.stage === STEP_SETUP ? 'proud' : one ? 'oops' : 'think', t);
    this._drawFoot(ctx, c, t, held, r, one);
  }

  _drawChain(ctx, c, lay, r, t) {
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
      });
    }
  }

  _drawFoot(ctx, c, t, held, r, one) {
    if (this.stage === STEP_NAILS) {
      let px = 150;
      for (const q of [{ t: 'one whisper, a whole body', bg: c.good }, { t: 'a whisper, not a shout', bg: c.accent }]) {
        const r2 = pill(ctx, c, q.t, px, CHIPS_Y, { bg: q.bg, size: 15, align: 'left' });
        px = r2.x0 + r2.w + 10;
      }
      pill(ctx, c, 'run the other world to compare', W / 2, FOOT_Y, { bg: c.accent, size: 15 });
      return;
    }
    if (this.stage === STEP_SETUP) {
      pill(ctx, c, "Kabir's rule: one step makes one", 120, CHIPS_Y, { bg: c.warning, size: 14, align: 'left' });
    } else {
      const per = held.get('per', () => `${commas(Math.round(r.perMessenger()))} per messenger`);
      const a = pill(ctx, c, 'the relay', 120, CHIPS_Y, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
      pill(ctx, c, per, a.x0 + a.w + 10, CHIPS_Y, { bg: one ? c.warning : c.good, size: 14, align: 'left' });
    }
    if (this.stage === STEP_RUN && this._dialled && !r.busy && !this._verdict) {
      pill(ctx, c, 'turn the dial the other way', W - 20, CHIPS_Y, { bg: c.accent, size: 14, align: 'right' });
    }
    if (this.stage === STEP_SETUP) {
      const p = popAt(this.age, 0.4);
      if (p) pill(ctx, c, 'predict: how much glucose?', W / 2, FOOT_Y, { bg: c.warning, size: 16, ...p });
      return;
    }
    if (this._verdict) {
      const q = popAt(this._verdictAge, 0.12);
      if (q) {
        const v = this._verdict;
        const r = pill(ctx, c, v.text, W / 2, FOOT_Y, { bg: v.good ? c.good : c.bad, size: 15, ...q });
        drawMark(ctx, c, r.x0 - 20, FOOT_Y, v.good, 12);
      }
      return;
    }
    if (r.busy) {
      pill(ctx, c, 'the relay is running', W / 2, FOOT_Y, { bg: c.accent, size: 15 });
      return;
    }
    if (!this._dialled) {
      pill(ctx, c, 'turn the dial, then run', W / 2, FOOT_Y, { bg: c.accent, size: 16, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const m = held.get('many', () => `for ${compact(MEASURED)}: ${commas(MEASURED / 2)} messengers`);
    if (one) pill(ctx, c, m, W / 2, FOOT_Y, { bg: c.warning, size: 15 });
    else pill(ctx, c, 'run the relay', W / 2, FOOT_Y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
