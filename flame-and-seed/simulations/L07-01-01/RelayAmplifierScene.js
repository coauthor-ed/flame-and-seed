/**
 * RelayAmplifierScene - blk-l07-01-01-s03 (observe). One messenger molecule
 * lands on a receptor in a liver cell's wall. The fit bends the receptor's inside
 * face, the bend runs down a relay of proteins, and each one switches on a
 * hundred of the next. At the end the last enzymes clip glucose off the sugar
 * bank and the cell floods.
 *
 * Beats (the slide's paragraphs, splitSteps() counts 5):
 *   0 Lens   - the cell at 100,000x; one receptor drawn large; the counts are
 *              real orders of magnitude; the messenger is named tomorrow.
 *   1 Fit    - send one messenger and watch it fit the receptor; the inside face
 *              of the fold changes shape.
 *   2 Chain  - follow the chain: each activated protein activates many of the
 *              next, and the count at each step is on its own tile.
 *   3 Read   - read glucose out, then send ten messengers and read again.
 *   4 Steps  - set the chain to two steps, read, then set it to six.
 *
 * Canvas: the fold bending, the wave running down the chain and the cell
 * flooding are all continuous motion. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, rr, mix, ellipse, pill, popAt, drawClockIcon } from '../shared/StoryKit.js';
import {
  Relay, LAY, GROWTH, STEP_KEYS, MSG_KEYS, layoutFor, hitStation, hitReceptor, hitBank,
  heldFor, commas, compact,
  drawBackdrop, drawBlood, drawCellBody, drawWallBand, drawTide, drawReceptor, drawStation,
  drawBank, drawOutCard, drawRelayArrow, drawArriving, drawOutgoing,
} from './RelayKit.js';

const S_LENS = 0, S_FIT = 1, S_CHAIN = 2, S_READ = 3, S_STEPS = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_FIT, dwellMs: null }],
  [{ idx: S_CHAIN, dwellMs: null }],
  [{ idx: S_READ, dwellMs: null }],
  [{ idx: S_STEPS, dwellMs: null }],
];

// what each beat starts the cell up with, so a beat reached cold still shows its picture
const START = {
  [S_FIT]: { messengers: 1, steps: 4, run: false },
  [S_CHAIN]: { messengers: 1, steps: 4, run: true },
  [S_READ]: { messengers: 1, steps: 4, run: true },
  [S_STEPS]: { messengers: 1, steps: 2, run: true },
};
const HINT = {
  [S_FIT]: 'send one messenger',
  [S_CHAIN]: 'send it again, read the counts',
  [S_READ]: 'now send ten messengers',
  [S_STEPS]: 'now set the chain to six',
};
const WATCH = {
  [S_FIT]: 'the fit bends the fold',
  [S_CHAIN]: 'one switches on a hundred',
  [S_READ]: 'the bank pays out',
  [S_STEPS]: 'two steps, then six',
};

export class RelayAmplifierScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: busy() is the relay run
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A liver cell drawn large, with one receptor standing in its wall. Send one messenger: it fits the receptor ' +
    'from outside, the receptor\'s inside face changes shape, and a wave runs down a relay of proteins. Each step ' +
    'activates a hundred of the next, so four steps read one receptor, a hundred enzymes, ten thousand, a million. ' +
    'The last enzymes clip glucose off the sugar bank: with four steps one messenger puts two million glucose into ' +
    'the blood, and with six steps the chain asks for twenty billion, more than the billion in the bank, so the bank ' +
    'runs dry. Ten messengers put ten times as much out.';

  static CONTROLS = [
    { type: 'select', id: 'messengers', label: 'Messengers in:', options: MSG_KEYS.map((k) => ({ value: String(k), label: String(k) })) },
    { type: 'select', id: 'steps', label: 'Chain length:', options: STEP_KEYS.map((k) => ({ value: String(k), label: `${k} steps` })) },
    { type: 'button', id: 'run', label: 'Send the messenger' },
  ];

  constructor(container, config) {
    super(container, config);
    this._relay = new Relay(START[S_CHAIN]);
    this._lay = layoutFor(4);
    this._msgs = 1;
    this._steps = 4;
    this._verdict = null;
    this._verdictAge = -1;
    this._cheered = new Set();
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
        rr(g, x - 19, y - 13, 38, 26, 12);
        g.fillStyle = mix(c.bgSurface, c.s1, 0.2);
        g.fill();
        ellipse(g, x - 6, y - 2, 5, 4);
        g.fillStyle = c.glass;
        g.fill();
      }, text: 'the cell: 100,000\u00d7 life size' },
      { icon: (g, x, y) => {
        rr(g, x - 6, y - 13, 12, 26, 6);
        g.fillStyle = c.s1;
        g.fill();
        ellipse(g, x, y - 13, 11, 7);
        g.fill();
      }, text: 'one receptor, drawn large' },
      { icon: (g, x, y) => {
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.arc(x - 14 + i * 14, y, 6, 0, Math.PI * 2);
          g.fillStyle = [c.s1, c.s3, c.s5][i];
          g.fill();
        }
      }, text: 'counts: real orders of magnitude', sub: 'the beads drawn are a sample' },
      { icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t), text: 'the messenger is named tomorrow' },
    ];
  }

  enter(stage) {
    const s = START[stage] || START[S_CHAIN];
    this._msgs = s.messengers;
    this._steps = s.steps;
    this._verdict = null;
    this._verdictAge = -1;
    this._relay = new Relay({ messengers: s.messengers, steps: s.steps });
    this._lay = layoutFor(s.steps);
    this._cheered.clear();
    heldFor(this).reset();
    if (s.run) this._relay.begin();
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'steps') return this.stage < S_STEPS;
    if (id === 'messengers') return this.stage < S_READ;
    return false;
  }
  isControlDisabled(id) { return id === 'run' ? this._relay.busy : false; }
  getControlValue(id) {
    if (id === 'messengers') return String(this._msgs);
    if (id === 'steps') return String(this._steps);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'run') this._send();
    else if (id === 'messengers') { this._msgs = Number(value) || 1; this._send(); }
    else if (id === 'steps') {
      const k = Number(value);
      if (!STEP_KEYS.includes(k)) return;
      this._steps = k;
      this._send();
    }
    this.requestUiUpdate?.();
  }

  /** A fresh cell on the current dials, with the run under way. */
  _send() {
    this._relay = new Relay({ messengers: this._msgs, steps: this._steps });
    this._lay = layoutFor(this._steps);
    this._relay.begin();
    this._verdict = null;
    this._verdictAge = -1;
    heldFor(this).reset();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._relay.busy) return;
    if (hitStation(this._lay, p) >= 0 || hitReceptor(this._lay, p) === 0 || hitBank(this._lay, p) === 0) this._send();
  }

  update(d) {
    if (this._verdictAge >= 0) this._verdictAge += d;
    if (this._relay.step(d) === 'end') this._resolve();
  }

  /** The resolve moment: say what the chain managed, and mark the bank. */
  _resolve() {
    const r = this._relay;
    this._verdictAge = 0;
    const key = `${r.messengers}:${r.steps}`;
    if (r.out >= 1e6 && !this._cheered.has(key)) {
      this._cheered.add(key);
      this.celebrate(W / 2, LAY.wall.y + 90, 28);
    }
    if (r.dry) this._verdict = { text: `the bank ran dry: ${compact(r.asked())} asked`, good: false };
    else if (r.steps >= 4) this._verdict = { text: 'one in, millions out', good: true };
    else this._verdict = { text: `one in, ${compact(r.out)} out`, good: true };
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
    pill(ctx, c, 'sugar bank', lay.bank.x + lay.bank.w - 14, lay.bank.y - 16, { bg: c.wood, size: 14, align: 'right' });
    const left = held.get('left', () => `${compact(r.bankLeft)} left`);
    pill(ctx, c, left, lay.bank.x + 14, lay.bank.y - 16, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
    drawOutCard(ctx, c, lay.out, { n: r.out, held });
    if (this.stage === S_LENS) return;
    pill(ctx, c, 'cell wall', W - 20, LAY.wall.y + LAY.wall.h / 2, { bg: c.raised, ink: c.label, size: 14, align: 'right' });
    this._drawFoot(ctx, c, t, held, r);
  }

  _drawChain(ctx, c, lay, r, t) {
    for (let i = 0; i < lay.tiles.length; i++) {
      const tile = lay.tiles[i];
      const last = i === lay.tiles.length - 1;
      if (i > 0) {
        const prev = lay.tiles[i - 1];
        const jump = Math.abs(tile.y - prev.y) > 4;
        drawRelayArrow(ctx, c, prev.x + prev.w + 1, prev.y + lay.th * 0.4,
          tile.x - 1, tile.y + lay.th * 0.4, r.on(i - 1), last ? c.s5 : c.s1);
        if (jump) {
          drawRelayArrow(ctx, c, prev.x + prev.w * 0.5, prev.y + lay.th + 2,
            tile.x - 1, tile.y + lay.th * 0.4, r.on(i - 1), c.s1);
        }
      }
      drawStation(ctx, c, tile.x, tile.y, tile.w, {
        on: r.on(i), t, th: lay.th, lit: last, alt: i % 2 === 1,
        count: r.n[i + 1], chipSize: tile.w >= 110 ? 15 : 14,
      });
    }
  }

  _drawFoot(ctx, c, t, held, r) {
    const inN = held.get('in', () => `${r.messengers} messenger${r.messengers === 1 ? '' : 's'} in`);
    pill(ctx, c, inN, 20, LAY.chipsY, { bg: c.s4, size: 14, align: 'left' });
    pill(ctx, c, WATCH[this.stage] || '', W / 2, LAY.chipsY, { bg: c.raised, ink: c.label, size: 14 });
    const last = held.get('last', () => commas(r.n[r.steps - 1]));
    pill(ctx, c, `last step: ${last}`, W - 20, LAY.chipsY, { bg: c.s1, size: 14, align: 'right' });

    if (this._verdict) {
      const q = popAt(this._verdictAge, 0.12);
      if (q) pill(ctx, c, this._verdict.text, W / 2, LAY.footY, { bg: this._verdict.good ? c.good : c.warning, size: 16, ...q });
      return;
    }
    if (r.busy) {
      pill(ctx, c, `each step: \u00d7${GROWTH}`, 20, LAY.footY, { bg: c.raised, ink: c.label, size: 14, align: 'left' });
      pill(ctx, c, 'running', W - 20, LAY.footY, { bg: c.accent, size: 14, align: 'right' });
      return;
    }
    // the chain length rides on the panel, because the control bar cannot be
    // relied on to show it: the player does not re-read getControlValue when it
    // first mounts the bar, so the dropdown can sit on its first option
    // ("2 steps") while a four-step chain is drawn underneath it
    pill(ctx, c, held.get('chain', () => `chain: ${r.steps} steps`), 20, LAY.footY,
      { bg: c.raised, ink: c.label, size: 14, align: 'left' });
    pill(ctx, c, HINT[this.stage] || 'send the messenger', W / 2, LAY.footY,
      { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}
