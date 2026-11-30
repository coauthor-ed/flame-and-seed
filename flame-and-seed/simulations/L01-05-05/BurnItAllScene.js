/**
 * BurnItAllScene - blk-l01-05-05-s02 (observe, Ledger duel I). Ajji's three
 * samples wait on the shelf: a dry moong seed, a boiled moong seed, a few
 * drops of diya oil. The learner burns one at a time on a dish that sits on
 * her balance, and the record fills in: the gases that came off, what the dish
 * was left with, and what the elements readout reports. Then the three lists
 * go side by side.
 *
 * Beats (splitSteps counts 3):
 *   0 Lens    - burns sped up 60x; the gases are drawn in colour; the balance
 *               reads to 0.01 g; the readout is a full laboratory analysis.
 *   1 Burn    - tap a sample (or use the select), press Burn; a flame takes
 *               hold, coloured gas puffs off the dish, the balance falls to
 *               the ash, and one row of the record fills in. Nothing happens
 *               until the learner acts.
 *   2 Compare - the three readouts as three big bars, the two seed bars
 *               bracketed and marked as the same list.
 *
 * Canvas: the flame, the rising gas puffs and the balance counting down are
 * continuous motion; the record is drawn here so it can be read beside the
 * dish. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  pill, popAt, font, rr, mix, lighten, darken, drawWall, drawShelf, drawFlame, drawClockIcon,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import { drawTile } from '../shared/LabKit.js';
import {
  SAMPLES, SAMPLE_IDS, BENCH, CARDS, CMP, CMP_GROW, T_OUT, BurnApp, drawSample, drawDish, drawScale,
  drawRecord, drawCompare, tickMark, cmpY,
} from './BurnAllKit.js';

const S_LENS = 0, S_BURN = 1, S_COMPARE = 2;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BURN, dwellMs: null }],
  [{ idx: S_COMPARE, dwellMs: null }],
];

export class BurnItAllScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Three samples from Ajji: a dry moong seed, a boiled moong seed, and a few drops of diya oil. Burn one at a ' +
    'time on a dish on the balance. The seeds give off carbon dioxide, water and a little nitrogen oxide, lose ' +
    'most of their mass, and leave 0.01 grams of ash carrying potassium, phosphorus, calcium, magnesium and iron. ' +
    'The oil gives off only carbon dioxide and water and leaves nothing at all. The two seeds report the same ' +
    'elements: carbon, hydrogen, oxygen, and a little nitrogen, phosphorus, sulphur and metals. The oil reports ' +
    'only carbon, hydrogen and oxygen.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'Sample:', options: SAMPLE_IDS.map((s) => ({ value: s, label: SAMPLES[s].name })) },
    { type: 'button', id: 'burn', label: 'Burn it' },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new BurnApp();
    this._cmpAge = 0;
    this._runAge = -1;
    this._readAt = -1;
    this._compared = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t),
        text: 'burns: 60\u00d7 faster than life', sub: '4 s here is about 4 minutes',
      },
      {
        icon: (g, x, y) => {
          for (const [dx, col] of [[-9, mix(c.labelMuted, c.bgSurface, 0.25)], [0, lighten(c.water, 0.5)], [9, mix(c.s8, c.waste, 0.45)]]) {
            g.beginPath();
            g.arc(x + dx, y, 6, 0, Math.PI * 2);
            g.fillStyle = col;
            g.fill();
          }
        },
        text: 'gases drawn in colour', sub: 'CO2 grey, water pale blue, NOx brown',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 19, y - 11, 38, 22, 5);
          g.fillStyle = mix(c.bgDeep, c.good, 0.14);
          g.fill();
          g.fillStyle = c.good;
          g.font = font(c, 800, 12, true);
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('5.26', x, y + 1);
        },
        text: 'the balance reads to 0.01 g', sub: 'the ash is drawn 20\u00d7 bigger',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 15, y - 12, 30, 24, 4);
          g.fillStyle = c.broth;
          g.fill();
          g.strokeStyle = darken(c.broth, 0.35);
          g.lineWidth = 2;
          g.beginPath();
          for (let i = 0; i < 3; i++) { g.moveTo(x - 12, y - 5 + i * 6); g.lineTo(x + 12, y - 5 + i * 6); }
          g.stroke();
        },
        text: 'a real laboratory analysis',
      },
    ];
  }

  enter(stage) {
    if (stage === S_LENS) this._app.reset();
    this._cmpAge = 0;
    this._runAge = -1;
    this._readAt = -1;
    this._compared = false;
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled() { return this._app.going; }
  getControlValue(id) { return id === 'sample' ? this._app.sample : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample') this._app.pick(value);
    else if (id === 'burn') this._light(value);
    this.requestUiUpdate?.();
  }

  /** Pick a sample and set it alight, wherever this beat does its burning. */
  _light(id) {
    const a = this._app;
    if (a.going) return false;
    if (id) a.pick(id);
    if (a.isBurnt(a.sample)) return false;
    a.origin = this.stage === S_COMPARE
      ? { x: CMP.x + 78, y: cmpY(a.sample) - 6 }
      : { x: BENCH.cx, y: BENCH.puffY };
    if (!a.run()) return false;
    this._runAge = 0;
    return true;
  }

  pointerUp(p) {
    const a = this._app;
    if (a.going) return;
    if (this.stage === S_COMPARE) {
      // A lesson resumed on the compare beat can still be played: tap the left
      // column to light the next sample that has not been burnt yet.
      if (p.x < 356 && p.y > 60 && p.y < 470) {
        const next = SAMPLE_IDS.find((id) => !a.isBurnt(id)) ?? a.sample;
        this._light(next);
      }
    } else {
      const id = a.hitCard(p, CARDS);
      if (id) { a.pick(id); this.requestUiUpdate?.(); return; }
      if (p.y > 350 && p.y < 418 && Math.abs(p.x - BENCH.cx) < 72) this._light(null);
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._app.step(d) === 'read') {
      this._readAt = this.clock;
      this._runAge = -1;
      this.requestUiUpdate?.();
    }
    if (this._runAge >= 0) this._runAge += d;
    if (this.stage === S_COMPARE) this._cmpAge += d;
  }

  busy() {
    if (this._app.busy) return true;
    return this.stage === S_COMPARE && this._cmpAge < CMP_GROW;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 6, 356, 470);        // the counter the balance stands on
    if (this.stage === S_COMPARE) this._drawCompare(ctx, c, t);
    else this._drawBench(ctx, c, t);
    if (this.stage === S_LENS) return;
    drawRecord(ctx, c, this._app, t);
  }

  // -- Beat 1: the shelf, the dish on the balance, and the burn -----------------
  _drawBench(ctx, c, t) {
    const a = this._app;
    const lens = this.stage === S_LENS;
    const age = lens ? 9 : this.age;
    drawShelf(ctx, c, 6, 356, 118);
    CARDS.forEach((card, i) => {
      const id = SAMPLE_IDS[i];
      const q = popAt(age, 0.1 + i * 0.12) ?? { scale: 1, alpha: 1 };
      ctx.save();
      ctx.globalAlpha *= q.alpha;
      rr(ctx, card.x0 + 4, card.y0 + 4, card.w, card.h, 10);
      ctx.fillStyle = darken(c.raised, 0.4);
      ctx.fill();
      rr(ctx, card.x0, card.y0, card.w, card.h, 10);
      ctx.fillStyle = a.sample === id && a.picked ? mix(c.raised, c.accent, 0.22) : c.raised;
      ctx.fill();
      if (a.sample === id && a.picked) {
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawSample(ctx, c, id, card.x0 + card.w / 2, card.y0 + 48, 2.1, t);
      ctx.restore();
      if (!lens) {
        pill(ctx, c, SAMPLES[id].name, card.x0 + card.w / 2, 136,
          { bg: a.sample === id && a.picked ? c.accent : c.labelMuted, size: 14, ...q });
        if (a.isBurnt(id)) tickMark(ctx, c, card.x1 - 8, card.y0 + 8, 10, c.good);
      }
    });

    // The dish on the balance, and what is in it.
    const id = a.runId ?? a.sample;
    const r = a.results[id];
    const ch = a.char;
    drawTile(ctx, c, BENCH.cx, BENCH.dishY + 14, 150);
    drawDish(ctx, c, BENCH.cx, BENCH.dishY, 46, r.ash ? 1 : 0);
    if (!r.ash) drawSample(ctx, c, id, BENCH.cx, BENCH.dishY - 4, 1.5 * (a.runId ? 1 - 0.4 * ch : 1), t, { char: ch });
    a.puffs.draw(ctx, c);
    if (a.runId) {
      const size = (id === 'oil' ? 1.1 : 0.8) * (a.rt > T_OUT ? 0.45 : 1) * (a.rt > 0.15 ? 1 : 0.35);
      drawFlame(ctx, c, BENCH.cx, BENCH.dishY - 12, Math.max(0.25, size), t);
    }
    drawScale(ctx, c, BENCH.cx, BENCH.scaleY, a.live,
      { pop: this._readAt >= 0 ? Math.max(0, 1 - (this.clock - this._readAt) * 2) : 0 });
    // Kabir watches from the end of the counter.
    drawKabir(ctx, c, 58, 466, 0.5, a.allDone() ? 'proud' : 'think', t);

    // What the burn is doing right now, and what to do next.
    if (a.runId) {
      if (this._runAge >= 0) {
        const q = popAt(this._runAge, 0);
        if (q) pill(ctx, c, `burning: ${SAMPLES[a.runId].name}`, BENCH.cx, 172, { bg: c.accent, size: 15, ...q });
      }
      if (a.results[a.runId].gases) {
        pill(ctx, c, SAMPLES[a.runId].gases.join(' + '), BENCH.cx, 214, { bg: c.flame, size: 15, scale: 1 + 0.04 * Math.sin(t * 5) });
        pill(ctx, c, 'gas off', BENCH.cx, 246, { bg: c.labelMuted, size: 14 });
      } else {
        pill(ctx, c, 'lighting it', BENCH.cx, 214, { bg: c.warning, size: 15 });
      }
    } else if (!a.allDone() && !lens) {
      const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
      const waiting = !a.picked || a.isBurnt(a.sample);
      pill(ctx, c, waiting ? 'tap a sample to burn' : 'now burn it', BENCH.cx, 252, { bg: c.accent, size: 15, ...pulse });
    }
  }

  // -- Beat 2: the three lists, side by side ------------------------------------
  _drawCompare(ctx, c, t) {
    const a = this._app;
    pill(ctx, c, 'compare the three lists', 206, 44, { bg: c.warning, size: 15 });
    const mark = drawCompare(ctx, c, a, t, this._cmpAge / (CMP_GROW * 0.45));
    if (mark && mark.q >= 1 && !this._compared) {
      this._compared = true;
      this.celebrate(112, mark.y - 10, 32);
    }
    if (!a.allDone()) {
      pill(ctx, c, 'tap to burn the next one', 212, 432, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else {
      const q = popAt(this._cmpAge, 0.4);
      if (q) pill(ctx, c, 'live seed = boiled seed', 214, 432, { bg: c.good, size: 15, ...q });
    }
    drawKabir(ctx, c, 40, 468, 0.5, a.allDone() ? 'proud' : 'think', t);
  }
}
