/**
 * BatterLabScene - blk-l05-08-01-s02 (observe). Ajji's bowl of idli batter, left
 * under a loose cloth: run it for a set number of hours at a chosen warmth, with
 * or without salt, and watch the gas, the sourness and the glucose fall. Then
 * open the Lens on one microbe and follow a full bucket from step six to the
 * pyruvate it is handed to. Then hunt a batter that has doubled, is pleasantly
 * sour, and is ready at seven in the morning.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens     - the honesty card: the microbes drawn a thousand times too big,
 *                 the cloth drawn off so you can see in, sourness by eye.
 *   1 Ten      - run the batter; the bowl swells, the faces sour, the glucose
 *                 beads go down, and the three targets read out under the gauges.
 *   2 The Lens - opened on one microbe: step six, the full bucket, the pyruvate
 *                 it is handed to, and what that becomes. Bacterium or yeast.
 *   3 Cold, warm, salted - the same three dials, and a log of every run.
 *   4 The job  - a bowl that meets all three of Ajji's targets at once.
 *
 * Canvas: rising bubbles, souring faces and a bucket crossing to a pyruvate are
 * all continuous motion. Labels are chips only; the why is in the slide markdown.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  rr, ellipse, pill, popAt, font, mix, alpha, darken, lighten,
  drawWall, drawShelf, drawCard, leader,
} from '../shared/StoryKit.js';
import {
  LAB, GAUGES, TEMPS, SALTS, NIGHT_H, TARGET, Ferment, Microbe,
  drawBowl, drawCloth, drawSourFace, drawCellPanel, drawClock, drawYeast, drawBacterium,
  gaugeBox, gaugeValue, gaugeVerdict, verdictPill, drawPip, drawCoin, PRODUCTS,
} from './BatterLabKit.js';

const S_LENS = 0, S_TEN = 1, S_CELL = 2, S_TRY = 3, S_JOB = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TEN, dwellMs: null }],
  [{ idx: S_CELL, dwellMs: null }],
  [{ idx: S_TRY, dwellMs: null }],
  [{ idx: S_JOB, dwellMs: null }],
];

/** How many runs the log card holds. */
const LOG_MAX = 4;

export class BatterLabScene extends StoryScene {
  static CONTINUOUS = false;   // every run and every hand-off ends; busy() covers it
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A bowl of idli batter on the counter. Choose a warmth, a number of hours and whether to add salt, then run ' +
    'it: the batter swells as gas is made, the sourness climbs and the glucose falls. Opening the Lens on one ' +
    'microbe shows the ten-step pipeline and the full bucket that step six fills, crossing to a pyruvate: in a ' +
    'bacterium that pyruvate takes the electrons whole and becomes lactic acid, and in a yeast it first loses a ' +
    'carbon as carbon dioxide, the two-carbon piece left over taking the electrons and becoming ethanol. Fridge ' +
    'batter is far too slow, a spoon of salt slows the microbes down, and warm batter ferments fastest, so the ' +
    'batter that has doubled, is pleasantly sour and is ready by seven in the morning is plain batter left at ' +
    'room temperature for the full night, or warm batter with a spoon of salt.';

  static CONTROLS = [
    { type: 'select', id: 'warmth', label: 'Warmth:', options: [
      { value: 'fridge', label: 'fridge, 4 \u00b0C' },
      { value: 'room', label: 'room, 30 \u00b0C' },
      { value: 'warm', label: 'warm, 38 \u00b0C' },
    ] },
    { type: 'select', id: 'hours', label: 'Hours:', options: [
      { value: '5', label: '5' }, { value: '10', label: '10' }, { value: '14', label: '14' },
    ] },
    { type: 'select', id: 'salt', label: 'Salt:', options: [
      { value: 'none', label: 'none' }, { value: 'spoon', label: 'a spoon' },
    ] },
    { type: 'select', id: 'microbe', label: 'Microbe:', options: [
      { value: 'bacterium', label: 'bacterium' }, { value: 'yeast', label: 'yeast' },
    ] },
    { type: 'button', id: 'run', label: 'Run the batter' },
    { type: 'button', id: 'lens', label: 'Open the Lens' },
    { type: 'button', id: 'again', label: 'Run the microbe again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._bowl = new Ferment({ temp: 'room', salt: 'none', hours: NIGHT_H });
    this._last = new Ferment({ temp: 'room', salt: 'none', hours: NIGHT_H });
    this._cell = new Microbe({ handOn: true });
    this._microbe = 'bacterium';
    this._lensOpen = false;
    this._log = [];
    this._ranHere = false;  // a bowl has finished in this beat chain
    this._endAt = -1;        // seconds since the last run finished
    this._foundAt = -1;      // seconds since all three targets were met
  }

  // -- The Lens honesty card ---------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y + 3, 12, 0, Math.PI * 2); g.fillStyle = darken(c.mold, 0.35); g.fill();
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fillStyle = c.mold; g.fill();
          ellipse(g, x - 4, y - 4, 3, 1.8, -0.5); g.fillStyle = lighten(c.mold, 0.6); g.fill();
        },
        text: 'microbes: 1000\u00d7 too big',
        sub: 'bacteria and yeasts from rice and air',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 15, y - 9, 30, 20, 7); g.fillStyle = mix(c.label, c.broth, 0.3); g.fill();
          g.strokeStyle = alpha(darken(c.broth, 0.3), 0.8); g.lineWidth = 2;
          g.beginPath(); g.moveTo(x - 6, y - 3); g.lineTo(x - 6, y + 5); g.stroke();
        },
        text: 'the cloth is drawn off',
        sub: 'so you can see into the batter',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fillStyle = c.glass; g.fill();
          g.beginPath(); g.arc(x - 4, y - 4, 4, 0, Math.PI * 2); g.fillStyle = lighten(c.glass, 0.6); g.fill();
        },
        text: 'sourness by eye and tongue',
        sub: 'a kitchen has no sourness meter',
      },
    ];
  }

  // -- Beats -------------------------------------------------------------------

  enter(stage) {
    // the gauges hold the last finished run, so a beat change must not wipe it
    this._bowl.reset();
    // ...but the run history belongs to this beat chain, not to whatever beats
    // the learner passed through to get here: a direct mount and a walk must
    // open on the same six-hour bowl
    if (stage <= S_CELL) this._ranHere = false;
    this._endAt = this._ranHere ? 0.2 : -1;
    if (stage === S_LENS) {
      this._lensOpen = false;
      this._cell.reset();
      this._log = [];
      this._foundAt = -1;
    } else if (stage === S_CELL) {
      // the gauges open on a plain bowl, six hours in, so there is a reading
      this._openGauges();
      this._cell.reset();
    } else if (stage > S_CELL && !this._ranHere) {
      this._openGauges();
    }
    if (stage === S_JOB) this._foundAt = -1;
    this.requestUiUpdate?.();
  }

  /** The gauges' own starting point, and the state of a chain that has not run. */
  _openGauges() {
    this._last = new Ferment({ temp: 'room', salt: 'none', hours: 6 });
    this._last.h = 6;
    this._endAt = 0.2;
  }

  // -- Controls ----------------------------------------------------------------

  isControlHidden(id) {
    const stage = this.stage;
    if (stage === S_LENS) return true;
    if (id === 'lens') return stage !== S_CELL || this._lensOpen;
    if (id === 'again') return stage < S_CELL || !this._lensOpen || this._cell.busy;
    if (id === 'microbe') return stage < S_CELL;
    if (id === 'salt') return stage < S_TRY;
    if (id === 'run') return stage === S_CELL;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'run') return this._bowl.busy;
    if (id === 'again') return this._cell.busy;
    if (id === 'lens') return this._cell.busy;
    return false;
  }

  getControlValue(id) {
    if (id === 'warmth') return this._bowl.temp;
    if (id === 'salt') return this._bowl.salt;
    if (id === 'hours') return String(this._bowl.hours);
    if (id === 'microbe') return this._microbe;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'warmth' || id === 'salt' || id === 'hours') {
      this._bowl.configure({
        temp: id === 'warmth' ? value : this._bowl.temp,
        salt: id === 'salt' ? value : this._bowl.salt,
        hours: id === 'hours' ? Number(value) : this._bowl.hours,
      });
      this._endAt = -1;
    } else if (id === 'microbe') {
      this._microbe = value;
      this._cell.reset();
      this._cell.begin();
    } else if (id === 'again') {
      this._cell.reset();
      this._cell.begin();
    } else if (id === 'run') {
      this._bowl.begin();
      this._endAt = -1;
    } else if (id === 'lens') {
      this._lensOpen = true;
      this._cell.reset();
      this._cell.begin();
    }
    this.requestUiUpdate?.();
  }

  // -- Pointer -----------------------------------------------------------------

  pointerUp(p) {
    if (this.stage === S_CELL && !this._lensOpen && this._inPanel(p)) {
      this.onControlChange('lens', true);
      return;
    }
    if (this.stage >= S_TEN && this.stage !== S_CELL && !this._bowl.busy && this._inBowl(p)) {
      this.onControlChange('run', true);
    }
  }

  _inPanel(p) {
    const b = LAB.panel;
    return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  }

  _inBowl(p) {
    const b = LAB.bowl;
    return p.x >= b.x - 22 && p.x <= b.x + b.w + 22 && p.y >= b.y && p.y <= b.y + b.h + 30;
  }

  // -- Frame -------------------------------------------------------------------

  update(d) {
    if (this._bowl.busy) {
      this._endAt = -1;
      this._bowl.step(d);
      if (this._bowl.done) {
        this._last.h = this._bowl.h;
        this._last.temp = this._bowl.temp;
        this._last.salt = this._bowl.salt;
        this._last.hours = this._bowl.hours;
        this._last.going = false;
        this._endAt = 0;
        this._ranHere = true;
        this._logRun();
        // the resolve moment is the FINDING, not the press: one burst, the first
        // time a bowl meets all three of Ajji's targets
        if (this._allMet() && this._foundAt < 0) {
          this._foundAt = 0;
          this.celebrate(LAB.bowl.x + LAB.bowl.w / 2, 250, 34);
        }
      }
    }
    if (this._cell.busy) this._cell.advance(d);
    // both clocks stop on the same threshold busy() uses, so a parked loop and a
    // running one hold identical state
    if (this._endAt >= 0 && this._endAt < 1.2) this._endAt += d;
    if (this._foundAt >= 0 && this._foundAt < 1.4) this._foundAt += d;
  }

  busy() {
    if (this._endAt >= 0 && this._endAt < 1.2) return true;
    if (this._foundAt >= 0 && this._foundAt < 1.4) return true;
    return this._bowl.busy || this._cell.busy;
  }

  /** The gauges hold the last finished run, so their text never moves under them. */
  _shown() { return this._endAt >= 0 ? this._last : this._bowl; }

  _allMet() {
    if (this.stage !== S_JOB) return false;
    const m = this._last.met;
    return m.doubled && m.sour && m.ready;
  }

  _logRun() {
    const f = this._last;
    const bits = [TEMPS[f.temp].label];
    if (f.salt === 'spoon') bits.push('salted');
    bits.push(`${f.hours} h`);
    this._log.push({ text: bits.join(' \u00b7 '), rise: f.rise, sour: f.sour });
    if (this._log.length > LOG_MAX) this._log.shift();
  }

  // -- Drawing -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    this._drawBowl(ctx, c, t);
    drawShelf(ctx, c, 8, 672, LAB.shelfY);
    this._drawPanel(ctx, c, t);
    this._drawGauges(ctx, c, t);
    this._drawLog(ctx, c);
    this._drawHead(ctx, c, t);
  }

  _drawHead(ctx, c, t) {
    const f = this._bowl;
    pill(ctx, c, "Ajji's batter", 16, LAB.headY, { bg: c.s2, size: 15, align: 'left' });
    if (this.stage !== S_LENS) {
      pill(ctx, c, 'a bowl of idli batter', LAB.bowl.x + 4, 58, { bg: c.labelMuted, size: 14, align: 'left' });
    }
    const col = c[TEMPS[f.temp].col];
    pill(ctx, c, `${TEMPS[f.temp].label} \u00b7 ${TEMPS[f.temp].degC} \u00b0C`, 664, LAB.headY,
      { bg: col, size: 14, align: 'right' });
    if (this.stage === S_LENS) return;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    if (this._bowl.busy) {
      const h = Math.min(f.hours, f.h);
      pill(ctx, c, `${h.toFixed(1)} h of ${f.hours}`, LAB.hintX, LAB.hintY,
        { bg: c.accent, size: 15, scale: pulse });
    } else if (this.stage === S_TRY || this.stage === S_JOB) {
      pill(ctx, c, 'tap the bowl, or run it', LAB.hintX, LAB.hintY, { bg: c.accent, size: 14, scale: pulse });
    } else if (this.stage === S_TEN) {
      pill(ctx, c, 'run it', LAB.hintX, LAB.hintY, { bg: c.accent, size: 15, scale: pulse });
    }
  }

  _drawBowl(ctx, c, t) {
    const f = this._shown();
    const b = LAB.bowl;
    const a = drawBowl(ctx, c, b, {
      rise: f.rise, sour: f.sour, gas: Math.max(0, Math.min(1, (f.rise - 1) / 1.02)),
      t, busy: this._bowl.busy, count: 16,
    });
    // the cloth, taken off and folded on the counter, so the batter can be seen
    drawCloth(ctx, c, b.x + 4, a.bottom - 16, 62, 20, t);
    // the two marks the learner compares against, on a fixed scale
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 13);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('1x', b.x - 10, a.start);
    ctx.fillText('2x', b.x - 10, a.full);
  }

  _drawPanel(ctx, c, t) {
    const b = LAB.panel;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, 'one microbe', b.x + 14, b.y + 20, { bg: c.s5, size: 15, align: 'left' });
    if (!this._lensOpen) {
      // a hint of what is under the lid, so the card is never a blank panel
      ctx.save();
      ctx.globalAlpha = 0.3;
      drawCellPanel(ctx, c, b, { m: null, kind: 'acid', t, open: false });
      ctx.restore();
      rr(ctx, b.x + 10, b.y + 32, b.w - 20, b.h - 44, 11);
      ctx.fillStyle = alpha(mix(c.bgDeep, c.raised, 0.6), 0.76);
      ctx.fill();
      pill(ctx, c, '?', b.x + b.w / 2, b.y + 128, { bg: c.s5, size: 34 });
      pill(ctx, c, 'open the Lens', b.x + b.w / 2, b.y + 244,
        { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      return;
    }
    const kind = this._microbe === 'yeast' ? 'alcohol' : 'acid';
    const prod = PRODUCTS[kind];
    pill(ctx, c, this._microbe, b.x + b.w - 14, b.y + 20,
      { bg: c[prod.col], size: 14, align: 'right' });
    const g = drawCellPanel(ctx, c, b, { m: this._cell, kind, t, open: true });
    // the rack of buckets, and the coins the microbe is keeping
    for (let i = 0; i < 6; i++) drawPip(ctx, c, g.pyr.x - 10 + i * 26, g.pipsY, 18, this._cell.emptied > i);
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(`emptied: ${this._cell.emptied}`, g.pipLabelX, g.pipsY);
    const coins = Math.max(0, this._cell.net);
    for (let i = 0; i < Math.min(6, coins); i++) drawCoin(ctx, c, g.pyr.x + 8 + i * 28, g.coinsY, 9);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(`coins: ${coins}`, g.pipLabelX, g.coinsY);
  }

  _drawGauges(ctx, c, t) {
    const f = this._shown();
    const quiet = !this._bowl.busy;
    const at = this._endAt >= 0 ? this._endAt : 1e9;
    GAUGES.forEach((g, i) => {
      const b = gaugeBox(i);
      drawCard(ctx, c, b.x, b.y, b.w, b.h);
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      // a small icon on the left, the label beside it, the reading on the right
      if (g.key === 'sour') drawSourFace(ctx, c, b.x + 20, b.y + 20, 11, f.sour, t);
      else if (g.key === 'clock') drawClock(ctx, c, b.x + 20, b.y + 20, 11, this._bowl.busy ? f.progress : 1);
      else if (g.key === 'sugar') drawBacterium(ctx, c, b.x + 20, b.y + 20, 6, t, { sour: 0 });
      else for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(b.x + 12 + i * 9, b.y + 20 - i * 2, 3.4 - i * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = alpha(lighten(c.glass, 0.45), 0.9);
        ctx.fill();
      }
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(g.label, b.x + 36, b.y + 20);

      if (g.key === 'clock') {
        // the night itself: 9 p.m. to the end of the chosen hours
        const bar = { x: b.x + 12, y: b.y + 38, w: b.w - 24, h: 16 };
        rr(ctx, bar.x, bar.y, bar.w, bar.h, 7);
        ctx.fillStyle = mix(c.bgDeep, c.raised, 0.7);
        ctx.fill();
        const night = bar.w * (NIGHT_H / 14);
        rr(ctx, bar.x, bar.y, night, bar.h, 7);
        ctx.fillStyle = mix(c.s6, c.bgSurface, 0.35);
        ctx.fill();
        const mx = bar.x + bar.w * (f.hours / 14);
        ctx.beginPath();
        ctx.moveTo(mx, bar.y - 4); ctx.lineTo(mx, bar.y + bar.h + 4);
        ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = c.label; ctx.stroke();
      } else {
        const frac = g.key === 'gas' ? Math.max(0, Math.min(1, (f.rise - 1) / 1.02))
          : g.key === 'sour' ? Math.max(0, Math.min(1, f.sour))
            : Math.max(0, Math.min(1, f.glucose));
        const bar = { x: b.x + 12, y: b.y + 38, w: b.w - 24, h: 16 };
        rr(ctx, bar.x, bar.y, bar.w, bar.h, 7);
        ctx.fillStyle = mix(c.bgDeep, c.raised, 0.7);
        ctx.fill();
        rr(ctx, bar.x, bar.y, Math.max(4, bar.w * frac), bar.h, 7);
        ctx.fillStyle = g.key === 'gas' ? c.s2 : g.key === 'sour' ? c.s3 : c.s1;
        ctx.fill();
        const mark = g.key === 'gas' ? (TARGET.rise - 1) / 1.02 : g.key === 'sour' ? TARGET.sourLo : null;
        if (mark != null) {
          const mx = bar.x + bar.w * Math.min(1, mark);
          ctx.beginPath();
          ctx.moveTo(mx, bar.y - 3); ctx.lineTo(mx, bar.y + bar.h + 3);
          ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = c.label; ctx.stroke();
        }
      }

      if (!quiet) return;
      const q = popAt(at, i * 0.14);
      ctx.textAlign = 'right';
      ctx.font = font(c, 800, Math.max(14, Math.round(18 * (q?.scale ?? 1))), true);
      ctx.fillStyle = c.label;
      ctx.fillText(g.key === 'clock' ? `${f.hours} h` : gaugeValue(g.key, f),
        b.x + b.w - 12, b.y + 20);
      const v = gaugeVerdict(g.key, f);
      if (v.ok === null) return;
      const gq = popAt(at, 0.45 + i * 0.12);
      verdictPill(ctx, c, v.text, b.x + b.w / 2, b.y + 62, v.ok, { size: 13, ...(gq || {}) });
    });
  }

  _drawLog(ctx, c) {
    const b = LAB.log;
    drawCard(ctx, c, b.x, b.y, b.w, b.h);
    pill(ctx, c, `your runs ${this._log.length}/${LOG_MAX}`, b.x + 14, b.y + 18,
      { bg: c.s5, size: 14, align: 'left' });
    if (!this._log.length) {
      pill(ctx, c, 'none yet', b.x + b.w - 14, b.y + 28, { bg: c.labelMuted, size: 14, align: 'right' });
      return;
    }
    let x = b.x + 148;
    for (const row of this._log) {
      x += pill(ctx, c, row.text, x, b.y + 28, { bg: c.s1, size: 14, align: 'left' }).w + 8;
      if (x > b.x + b.w - 250) break;
    }
    const last = this._log[this._log.length - 1];
    pill(ctx, c, `last: ${last.rise.toFixed(2)}x \u00b7 sour ${Math.round(last.sour * 100)}%`,
      b.x + b.w - 14, b.y + 28, { bg: c.s2, size: 14, align: 'right' });
  }
}
