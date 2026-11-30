/**
 * BatterLabScene-labelled - blk-l05-08-01-s03 (explain). Inside one microbe:
 * the V.6 ten-step pipeline, the bucket that step six fills, and where those
 * electrons go when there is no oxygen to hand them to.
 *
 * Beats (splitSteps() counts 6):
 *   0 Inside   - the pipeline runs as in V.6: two pyruvate out, two coins net,
 *                 two buckets filled. There is no staircase here, so the bucket
 *                 is handed to the pyruvate instead.
 *   1 Products - the hand-off in a bacterium, and in a yeast that knocks a
 *                 carbon off the pyruvate first: an acid, and a gas followed
 *                 by an alcohol. The acid is the sourness; the gas is the
 *                 doubling and the holes in an idli.
 *   2 Round    - the buckets go out onto the pyruvate and come back empty, the
 *                 rail keeps turning, and the beat names the loop: fermentation.
 *   3 Coins    - the till: two spent, four earned, two net. Nothing else. A
 *                 third coin is offered and crossed out.
 *   4 The whole- the buckets go out empty and come back, the rail keeps turning,
 *                 and the three takeaway chips land. The one confetti burst.
 *   5 Warm, cold, salted - three bowls side by side, one run.
 *
 * Canvas: a conveyor of sugar pieces, wheels that light as they turn, two
 * buckets in flight and a rising batter are all continuous motion. Labels are
 * chips only; the why is in the slide markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  rr, pill, popAt, font, mix, darken, leader,
  drawWall, drawShelf, drawCard,
} from '../shared/StoryKit.js';
import {
  EXPLAIN, TEMPS, railX, drawFullRail, Ferment, Microbe, drawBowl, drawStation,
  drawPip, drawCoin, drawTriose, drawPyruvate, drawAcid, drawAlcohol, drawGasPop, drawReading,
  drawBacterium, drawYeast,
  verdictPill, PRODUCTS, HAND_S,
} from './BatterLabKit.js';

const S_INSIDE = 0, S_PROD = 1, S_ROUND = 2, S_COINS = 3, S_WHOLE = 4, S_TEMP = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_INSIDE, dwellMs: null }],
  [{ idx: S_PROD, dwellMs: null }],
  [{ idx: S_ROUND, dwellMs: null }],
  [{ idx: S_COINS, dwellMs: null }],
  [{ idx: S_WHOLE, dwellMs: null }],
  [{ idx: S_TEMP, dwellMs: null }],
];

/** The three bowls of the last beat, and the verdict each one earns. */
const TRIO = [
  { temp: 'warm', salt: 'none', label: 'warm', say: 'fastest' },
  { temp: 'fridge', salt: 'none', label: 'fridge', say: 'barely moves' },
  { temp: 'room', salt: 'spoon', label: 'salted', say: 'slower' },
];

export class BatterLabSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // every run and every flight ends; busy() covers it
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = -1;       // the stub gives this slide no Lens card
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'Glycolysis inside one microbe, with no oxygen to empty its buckets into. A glucose walks ten enzyme wheels: ' +
    'it spends two coins at steps one and three, splits in two at step four, and each three-carbon piece fills ' +
    'a bucket at step six and earns two more coins at steps seven and ten, so two net and two buckets full. With ' +
    'no staircase to take the electrons, the full bucket hands them to the pyruvate instead: in a bacterium the ' +
    'pyruvate takes the pair whole and becomes lactic acid, which is the sourness of the batter; in a yeast a carbon ' +
    'comes off the pyruvate first, as the carbon dioxide that doubles the batter and leaves holes in the idlis, and ' +
    'the two-carbon piece left over takes the electrons and becomes ethanol. Fermentation makes no ' +
    'coins of its own; it hands the empty NAD+ back so glycolysis can run again. Warm batter ferments fastest, a ' +
    'spoon of salt slows it down, and batter in a fridge barely moves at all.';

  static CONTROLS = [
    { type: 'select', id: 'microbe', label: 'Look at a:', options: [
      { value: 'bacterium', label: 'bacterium' }, { value: 'yeast', label: 'yeast' },
    ] },
    { type: 'button', id: 'again', label: 'Run the pipeline again' },
    { type: 'button', id: 'trio', label: 'Run the three bowls' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cell = new Microbe({ handOn: true, feed: 3, buckets: 8, stepS: 0.26, inS: 0.7 });
    this._focus = 'bacterium';
    this._lane = [1, 1];        // 0..1, the bucket in flight in each lane
    this._laneOn = false;
    this._seen = 0;
    this._trio = TRIO.map((cfg) => new Ferment({ temp: cfg.temp, salt: cfg.salt, hours: 10 }));
    this._trioRun = false;
    this._endAt = -1;
    this._wholeAt = -1;
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    // the pipeline belongs to this beat chain: reset it on every beat, including
    // the three-bowls one, so a direct mount and a walk open on the same state
    this._cell.reset();
    this._lane = [1, 1];
    this._laneOn = false;
    this._seen = 0;
    this._endAt = -1;
    this._wholeAt = -1;
    if (stage === S_TEMP) {
      for (const f of this._trio) f.reset();
      this._trioRun = false;
      this.requestUiUpdate?.();
      return;
    }
    if (stage === S_COINS) this._cell.runToEnd();
    else this._cell.begin();
    this.requestUiUpdate?.();
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'trio') return this.stage !== S_TEMP;
    if (this.stage === S_TEMP) return true;
    if (id === 'again') return this._cell.busy;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'trio') return this._trioRun;
    return (id === 'again' || id === 'microbe') && this._cell.busy;
  }

  getControlValue(id) { return id === 'microbe' ? this._focus : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'microbe') this._focus = value;
    else if (id === 'again') { this._cell.reset(); this._lane = [1, 1]; this._laneOn = false; this._seen = 0; this._cell.begin(); }
    else if (id === 'trio') {
      for (const f of this._trio) f.begin();
      this._trioRun = true;
      this._endAt = -1;
    }
    this.requestUiUpdate?.();
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this.stage === S_TEMP) {
      if (this._trioRun) {
        let live = false;
        for (const f of this._trio) { if (f.busy) { f.step(d); live = true; } }
        this._trioRun = live;
        if (!live && this._endAt < 0) this._endAt = 0;
      }
    } else if (this._cell.busy) {
      this._cell.advance(d);
      if (this._cell.emptied > this._seen) { this._seen = this._cell.emptied; this._laneOn = true; this._lane = [0, 0]; }
    }
    if (this._laneOn) {
      for (let i = 0; i < 2; i++) this._lane[i] = Math.min(1, this._lane[i] + d / HAND_S);
      if (this._lane[0] >= 1) this._laneOn = false;
    }
    // the resolve moment: the buckets have gone out onto pyruvate and come back
    if (this.stage === S_WHOLE && this._cell.emptied >= 2 && this._wholeAt < 0) this._wholeAt = 0;
    if (this._wholeAt >= 0 && this._wholeAt < 1.4) {
      const was = this._wholeAt;
      this._wholeAt += d;
      if (was < 0.5 && this._wholeAt >= 0.5) this.celebrate(railX(5), EXPLAIN.railY - 44, 30);
    }
    if (this._endAt >= 0 && this._endAt < 1.2) this._endAt += d;
  }

  busy() {
    if (this._wholeAt >= 0 && this._wholeAt < 1.4) return true;
    if (this._endAt >= 0 && this._endAt < 1.2) return true;
    if (this._laneOn) return true;
    if (this.stage === S_TEMP) return this._trioRun;
    return this._cell.busy;
  }

  // -- Drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_TEMP) this._drawTrio(ctx, c, t);
    else this._drawCell(ctx, c, t);
    drawShelf(ctx, c, 8, 672, EXPLAIN.shelfY);
    this._drawChips(ctx, c, t);
  }

  _drawCell(ctx, c, t) {
    pill(ctx, c, 'inside one microbe', 16, EXPLAIN.headY, { bg: c.s5, size: 15, align: 'left' });
    // the staircase that is not there: no oxygen, so nowhere for a bucket to go
    drawStation(ctx, c, 632, 92, 20, t);
    pill(ctx, c, '?', 632, 92, { bg: c.warning, size: 16 });
    pill(ctx, c, 'no oxygen', 632, 46, { bg: c.warning, size: 14 });

    drawFullRail(ctx, c, { m: this._cell, t });

    if (this.stage === S_PROD || this.stage === S_INSIDE) this._drawLanes(ctx, c, t);
    if (this.stage === S_ROUND || this.stage === S_WHOLE) this._drawLanes(ctx, c, t, true);
    if (this.stage === S_COINS) {
      // the hand-off is still there, but greyed: not one coin comes out of it
      ctx.save();
      ctx.globalAlpha = 0.4;
      this._drawLanes(ctx, c, t, true);
      ctx.restore();
      const q = popAt(this.age, 0.6);
      pill(ctx, c, 'not one coin from this', 340, 200, { bg: c.bad, size: 15, ...(q || {}) });
    }

    this._drawCards(ctx, c, t);
  }

  /** The two lanes: the hand-off in a bacterium, and in a yeast that loses a carbon first. */
  _drawLanes(ctx, c, t, quiet = false) {
    const focus = this._focus === 'yeast' ? 1 : 0;
    const fillX = railX(5);
    for (let lane = 0; lane < 2; lane++) {
      const lx = EXPLAIN.laneX[lane];
      const on = lane === focus;
      const prod = PRODUCTS[lane === 0 ? 'acid' : 'alcohol'];
      const u = quiet ? 1 : this._lane[lane];
      // the route from the fill wheel down to this lane's pyruvate
      leader(ctx, fillX + 20, EXPLAIN.railY + 40, lx - 12, EXPLAIN.handY + 12, c.s4, on ? 0.55 : 0.22);
      if (!quiet && u < 0.82) {
        const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const ax = fillX + 20, ay = EXPLAIN.railY + 40;
        const bx = ax + (lx - 12 - ax) * ease;
        const by = ay + (EXPLAIN.handY + 12 - ay) * ease - Math.sin(u * Math.PI) * 22;
        for (let i = 0; i < 2; i++) {
          ctx.beginPath();
          ctx.arc(bx - 5 + i * 10, by + 16, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = c.s4;
          ctx.fill();
        }
        drawPip(ctx, c, bx - 11, by - 26, 22, true);
      }
      const taken = quiet || u >= 0.8;
      // the microbe itself, watching its own hand-off
      const who = lane === 0 ? drawBacterium : drawYeast;
      who(ctx, c, lx, EXPLAIN.handY - 36, 10, t, { sour: 0.35 });
      pill(ctx, c, lane === 0 ? 'bacterium' : 'yeast', lx, EXPLAIN.handY - 58,
        { bg: on ? c.accent : c.labelMuted, size: 13 });
      ctx.save();
      if (!taken) ctx.globalAlpha = 0.45;
      // the pyruvate that takes them, and what it becomes. A yeast loses a
      // carbon as a gas BEFORE the electrons land; the piece left takes them.
      if (taken && lane === 0) drawAcid(ctx, c, lx, EXPLAIN.handY + 12, t);
      else if (taken) {
        drawAlcohol(ctx, c, lx, EXPLAIN.handY + 12, t);
        drawGasPop(ctx, c, lx + 40, EXPLAIN.handY - 18, t);
      } else if (lane === 0) {
        drawPip(ctx, c, lx - 12, EXPLAIN.handY + 2, 24, false);
      } else {
        drawPyruvate(ctx, c, lx, EXPLAIN.handY + 12, 1.1);
        drawGasPop(ctx, c, lx + 24, EXPLAIN.handY - 4, t);
        pill(ctx, c, 'CO2', lx + 58, EXPLAIN.handY - 24, { bg: c.labelMuted, size: 13 });
      }
      ctx.restore();
      pill(ctx, c, prod.name, lx, EXPLAIN.handY + 40,
        { bg: on ? c[prod.col] : c.labelMuted, size: 14, alpha: taken ? 1 : 0.55 });
      if (this.stage === S_PROD) {
        pill(ctx, c, lane === 0 ? 'the batter is sour' : 'it doubles, holes in the idli',
          lx, EXPLAIN.handY + 66, { bg: on ? c.accent : c.labelMuted, size: 13 });
      }
    }
    if (!quiet) {
      pill(ctx, c, 'NADH \u2192 NAD+, empty again', 300, 40, { bg: c.s4, size: 14 });
    }
  }

  _drawCards(ctx, c, t) {
    const m = this._cell;
    const boxes = EXPLAIN.cardX;
    // 1. the till: two spent, four earned, two net
    const b0 = { x: boxes[0], y: EXPLAIN.cardsY, w: EXPLAIN.cardW, h: EXPLAIN.cardH };
    drawCard(ctx, c, b0.x, b0.y, b0.w, b0.h);
    pill(ctx, c, 'one glucose', b0.x + 12, b0.y + 18, { bg: c.warning, size: 14, align: 'left' });
    const gl = Math.floor(m.pipe.throughPieces / 2);
    for (let i = 0; i < (gl >= 1 ? 2 : 0); i++) drawCoin(ctx, c, b0.x + 22 + i * 24, b0.y + 46, 8, true);
    for (let i = 0; i < (gl >= 1 ? 4 : 0); i++) drawCoin(ctx, c, b0.x + 82 + i * 24, b0.y + 46, 8, false);
    const pop = this._endAt >= 0 ? popAt(this._endAt, 0.1) : null;
    drawReading(ctx, c, b0.x + 14, b0.y + 56, b0.w - 28, 36, gl >= 1 ? '+2 net' : 'no glucose yet', c.warning,
      { size: Math.round((this.stage === S_COINS ? 22 : 18) * (pop?.scale ?? 1)) });
    if (this.stage === S_COINS) {
      // the coin fermentation does not make
      ctx.save();
      ctx.beginPath();
      ctx.arc(b0.x + b0.w - 26, b0.y + 20, 11, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgSurface, c.warning, 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(b0.x + b0.w - 32, b0.y + 14); ctx.lineTo(b0.x + b0.w - 20, b0.y + 26);
      ctx.moveTo(b0.x + b0.w - 20, b0.y + 14); ctx.lineTo(b0.x + b0.w - 32, b0.y + 26);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = c.bad;
      ctx.stroke();
      ctx.restore();
    }

    // 2. the bucket: full, and then empty again
    const b1 = { x: boxes[1], y: EXPLAIN.cardsY, w: EXPLAIN.cardW, h: EXPLAIN.cardH };
    drawCard(ctx, c, b1.x, b1.y, b1.w, b1.h);
    pill(ctx, c, 'the bucket', b1.x + 12, b1.y + 18, { bg: c.s1, size: 14, align: 'left' });
    const py = b1.y + 30;
    drawPip(ctx, c, b1.x + 24, py, 26, true);
    drawPip(ctx, c, b1.x + 92, py, 26, false);
    // the pair of electrons crossing, and the empty bucket waiting
    ctx.save();
    ctx.strokeStyle = c.s4;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(b1.x + 56, py + 14);
    ctx.quadraticCurveTo(b1.x + 82, py - 4, b1.x + 88, py + 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NADH', b1.x + 37, py + 38);
    ctx.fillText('NAD+', b1.x + 105, py + 38);
    ctx.fillText(m.emptied === 1 ? 'emptied once' : `emptied ${m.emptied} times`, b1.x + b1.w / 2, py + 58);

    // 3. what the pipeline handed on
    const b2 = { x: boxes[2], y: EXPLAIN.cardsY, w: EXPLAIN.cardW, h: EXPLAIN.cardH };
    drawCard(ctx, c, b2.x, b2.y, b2.w, b2.h);
    pill(ctx, c, 'out the other end', b2.x + 12, b2.y + 18, { bg: c.s3, size: 14, align: 'left' });
    for (let i = 0; i < Math.min(4, gl); i++) drawTriose(ctx, c, b2.x + 30 + i * 34, b2.y + 46, 1);
    drawReading(ctx, c, b2.x + 14, b2.y + 56, b2.w - 28, 36,
      m.pipe.throughPieces ? `${m.pipe.throughPieces} pyruvate` : 'nothing yet', c.s3, { size: 18 });
  }

  _drawChips(ctx, c, t) {
    const stage = this.stage;
    // chained by measured width, and never more than three: four 14px chips do
    // not fit the 680px frame
    let x = 16;
    const chain = (text, bg, y) => {
      x += pill(ctx, c, text, x, y, { bg, size: 14, align: 'left' }).w + 8;
    };
    if (stage === S_INSIDE) {
      chain('two pyruvate out', c.s3, EXPLAIN.chipsY);
      chain('two coins net', c.warning, EXPLAIN.chipsY);
      chain('two buckets filled', c.s1, EXPLAIN.chipsY);
    } else if (stage === S_ROUND) {
      chain('bucket out, bucket back', c.s4, EXPLAIN.chipsY);
      chain('the rail keeps turning', c.s5, EXPLAIN.chipsY);
      chain('this is fermentation', c.good, EXPLAIN.chipsY);
    } else if (stage === S_COINS) {
      chain('2 spent, 4 earned', c.labelMuted, EXPLAIN.chipsY);
      chain('2 net, and that is all', c.warning, EXPLAIN.chipsY);
      chain('no coins of its own', c.bad, EXPLAIN.chipsY);
    } else if (stage === S_WHOLE) {
      const q = this._wholeAt >= 0 ? popAt(this._wholeAt, 0) : null;
      chain('kept running, no oxygen', c.s5, EXPLAIN.chipsY);
      chain('hands NAD+ back', c.s4, EXPLAIN.chipsY);
      chain('no coins of its own', c.good, EXPLAIN.chipsY);
    }
    if (this.stage === S_TEMP) {
      if (!this._trioRun) {
        pill(ctx, c, 'run the three bowls', 340, EXPLAIN.hintY, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      }
    } else if (!this._cell.busy && this.stage !== S_COINS) {
      pill(ctx, c, 'run it again', 660, EXPLAIN.hintY, { bg: c.accent, size: 14, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  /** The last beat: three bowls, one run. */
  _drawTrio(ctx, c, t) {
    pill(ctx, c, 'three bowls, one night', 16, EXPLAIN.headY, { bg: c.s2, size: 15, align: 'left' });
    TRIO.forEach((cfg, i) => {
      const f = this._trio[i];
      const cx = 124 + i * 216;
      const box = { x: cx - 86, y: 120, w: 172, h: 196 };
      pill(ctx, c, `${cfg.label} \u00b7 ${TEMPS[cfg.temp].degC} \u00b0C`, cx, 88,
        { bg: c[TEMPS[cfg.temp].col], size: 14 });
      if (cfg.salt === 'spoon') {
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(cx + 40 + k * 8, 118, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = c.label;
          ctx.fill();
        }
        pill(ctx, c, 'salt', cx + 74, 118, { bg: c.labelMuted, size: 13 });
      }
      const g = drawBowl(ctx, c, box, {
        rise: f.rise, sour: f.sour, gas: Math.max(0, Math.min(1, (f.rise - 1) / 1.02)),
        t, busy: f.busy, count: 12,
      });
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 13);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('2x', box.x - 12, g.full);
      ctx.fillText('1x', box.x - 12, g.start);
      ctx.textAlign = 'center';
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 22, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const q = this._endAt >= 0 ? popAt(this._endAt, i * 0.2) : null;
      ctx.font = font(c, 800, Math.round(22 * (q?.scale ?? 1)), true);
      ctx.fillText(`${f.rise.toFixed(2)}x`, cx, 340);
      if (this._endAt >= 0) {
        const g = popAt(this._endAt, 0.5 + i * 0.2);
        verdictPill(ctx, c, cfg.say, cx, 372, i === 0, { size: 14, ...(g || {}) });
      }
    });
  }
}
