/**
 * TranscribeScene-labelled - blk-l06-02-02-s03 (explain). The rule in four
 * beats: the start sign is a shape the copyist's pocket grips, so a gene with no
 * sign is never copied; the copyist reads one strand in one direction only, and
 * the two strands take turns as the template; every gene is a promoter, a start, a
 * body and an end signal; and the whole rule in three chips.
 *
 * Beats (splitSteps() counts 4):
 *   0 Sign  - two panels: the same stretch with its start sign, where the pocket
 *             comes down and grips, and with the sign lifted out, where the
 *             copyist sweeps past and never lands.
 *   1 Turns - the tape with the copy being written and the template strand named;
 *             the dial reads a gene further along the other way round, so the
 *             other strand becomes its template.
 *   2 Parts - one run in five steps: grips, unzips, reads and writes, reaches the
 *             end signal, lets go.
 *   3 Rule  - the labelled tape, the finished copy, and the rule in three chips.
 *
 * Canvas: the pocket descends, the strands part, the copy is written letter by
 * letter; labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawCard, rr, pill, popAt, leader, font, mix, alpha, darken, lighten, ellipse,
} from '../shared/StoryKit.js';
import {
  LAY, START_SIGNS, colX, mrnaX, geneOf, bottomOf, copyFor,
  drawTape, drawCopyStrip, drawCopyist, drawEndFlag, mark,
} from './TranscribeKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_SIGN = 0, S_TURNS = 1, S_PARTS = 2, S_RULE = 3;

const MINI_STEP = 24, MINI_R = 9, MINI_N = 12;
const MINI = (START_SIGNS[0] + 'ATGCAT').slice(0, MINI_N);
const RATE = 6;              // letters a second in this scene's runs
const LETTER_S = 1 / RATE;
const BODY_N = 8;

/** The five steps of one run, for the Parts beat. */
const PARTS = [
  { at: 0, chip: 'grips the start sign' },
  { at: 0.8, chip: 'unzips the two strands' },
  { at: 1.4, chip: 'reads the template' },
  { at: 1.4 + BODY_N * LETTER_S, chip: 'the copy is finished' },
  { at: 1.4 + BODY_N * LETTER_S + 0.6, chip: 'reaches the end signal' },
  { at: 1.4 + BODY_N * LETTER_S + 1.15, chip: 'lets go' },
];
const PARTS_END = PARTS[PARTS.length - 1].at + 0.8;
const RUN_TURNS = 0.6 + BODY_N * LETTER_S + 0.5;

function phaseAt(age, table) {
  let k = 0;
  for (let i = 0; i < table.length; i++) if (age >= table[i].at) k = i;
  return k;
}

export class TranscribeSceneLabelled extends StoryScene {
  static CONTINUOUS = false;            // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static DRAGGABLE = true;
  static ARIA_LABEL =
    'The promoter is a short sequence just before a gene, shaped so that the copyist\'s pocket grips it. Without one ' +
    'the copyist has nowhere to land and the gene is never copied; the same spot is where a gene is switched on and ' +
    'off. The copyist moves in one direction and adds each letter at the growing copy\'s three-prime end, so it must ' +
    'read its template from three-prime to five-prime. The strand it reads is the template; the other one, which the ' +
    'copy then matches letter for letter with U for T, is not read at all for that gene, and a gene further along may ' +
    'use the other strand instead. Each gene has a promoter, a start site, a body and an end signal, and the copyist ' +
    'grips, unzips, reads, writes, reaches the end signal and lets go.';

  static CONTROLS = [
    { type: 'button', id: 'play', label: 'Run it again' },
    { type: 'button', id: 'turn', label: 'A gene the other way round' },
  ];

  constructor(container, config) {
    super(container, config);
    this._flip = false;      // read a gene further along the other way round
    this._gi = 0;            // the gene on show
    this._runT = 0;          // seconds into this beat's run
    this._gone = -1;         // seconds since the Parts run let go
    this._cheer = -1;        // seconds since the Rule beat's chips settled
  }

  enter() {
    this._flip = false;
    this._gi = 0;
    this._runT = 0;
    this._gone = -1;
    this._cheer = -1;
  }

  isControlHidden(id) { return id === 'turn' && this.stage !== S_TURNS; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'play') { this._runT = 0; this._gone = -1; }
    else if (id === 'turn') { this._flip = !this._flip; this._gi = this._flip ? 1 : 0; this._runT = 0; }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this.stage === S_TURNS || this.stage === S_PARTS) {
      const end = this.stage === S_TURNS ? RUN_TURNS : PARTS_END;
      if (this._runT < end) this._runT += d;
    }
    if (this.stage === S_PARTS && this._runT >= PARTS_END && this._gone < 0) this._gone = 0;
    if (this.stage === S_RULE && this._runT < 1.7) this._runT += d;
    if (this.stage === S_RULE && this._runT >= 1.2 && this._cheer < 0) {
      this._cheer = 0;
      this.celebrate(W / 2, LAY.yMrna, 30);
    }
    if (this._gone >= 0 && this._gone < 1.4) this._gone += d;
    if (this._cheer >= 0 && this._cheer < 1.4) this._cheer += d;
  }

  busy() {
    if (this.stage === S_TURNS) return this._runT < RUN_TURNS;
    if (this.stage === S_PARTS) return this._runT < PARTS_END || (this._gone >= 0 && this._gone < 1.2);
    if (this.stage === S_RULE) return this._runT < 1.7 || (this._cheer >= 0 && this._cheer < 1.2);
    return this.stage === S_SIGN && this.age < 3.6;
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SIGN) this._drawSign(ctx, c, t);
    else if (this.stage === S_TURNS) this._drawTurns(ctx, c, t);
    else if (this.stage === S_PARTS) this._drawParts(ctx, c, t);
    else this._drawRule(ctx, c, t);
  }

  // -- Beat 0: the pocket grips it, or there is nothing to grip ---------------------------

  _drawSign(ctx, c, t) {
    pill(ctx, c, 'the start sign', 16, 28, { bg: c.accent, size: 15, align: 'left' });
    this._panel(ctx, c, 20, 96, 'with the start sign', false, t);
    this._panel(ctx, c, 350, 96, 'start sign lifted out', true, t);
    pill(ctx, c, 'a shape the pocket fits', 175, 440, { bg: c.accent, size: 15 });
    pill(ctx, c, 'no sign, no copy', 505, 440, { bg: c.bad, size: 15 });
    pill(ctx, c, 'the same spot switches a gene on and off', 340, 478, { bg: c.labelMuted, size: 14 });
  }

  /** One panel of beat 0: the same stretch of tape, with or without its sign. */
  _panel(ctx, c, x, y, title, gap, t) {
    drawCard(ctx, c, x, y, 310, 300);
    pill(ctx, c, title, x + 16, y + 24, { bg: gap ? c.bad : c.good, size: 14, align: 'left' });
    const x0 = x + 22, yTop = y + 168, yBot = y + 230;
    const top = MINI, bot = bottomOf(MINI);
    const bandX0 = x0 - 12, bandX1 = x0 + 6 * MINI_STEP - 12;
    if (gap) {
      ctx.save();
      rr(ctx, bandX0, yTop - 30, bandX1 - bandX0, yBot - yTop + 60, 9);
      ctx.strokeStyle = alpha(c.labelMuted, 0.8); ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]); ctx.stroke();
      ctx.restore();
    } else {
      rr(ctx, bandX0, yTop - 30, bandX1 - bandX0, yBot - yTop + 60, 9);
      ctx.fillStyle = mix(c.bgSurface, c.accent, 0.26); ctx.fill();
    }
    for (let i = 0; i < top.length; i++) {
      if (gap && i < 6) continue;
      const cx = x0 + i * MINI_STEP;
      ctx.beginPath(); ctx.moveTo(cx, yTop + 17); ctx.lineTo(cx, yBot - 17);
      ctx.strokeStyle = mix(c.bgSurface, c.labelMuted, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
    }
    this._miniRow(ctx, c, top, x0, yTop, gap);
    this._miniRow(ctx, c, bot, x0, yBot, gap);

    const signX = x0 + 2.5 * MINI_STEP;
    if (!gap) {
      const drop = Math.max(0, 1 - this.age / 0.7);
      drawCopyist(ctx, c, signX, y + 72 + drop * 48, 24, t, {
        grip: this.age < 1.4 ? Math.min(1, this.age / 0.7) : 1, working: 0.2,
      });
      pill(ctx, c, 'it grips', signX, y + 120, { bg: c.accent, size: 14 });
    } else if (this.age > 1.1) {
      const u = Math.min(1, (this.age - 1.1) / 2.1);
      drawCopyist(ctx, c, x0 + 40 + u * (MINI_N * MINI_STEP - 80), y + 92, 24, t, {
        grip: 0, mood: 'sad',
      });
      mark(ctx, c, signX, (yTop + yBot) / 2, false, 11);
      pill(ctx, c, 'nowhere to land', x + 155, y + 280, { bg: c.bad, size: 14 });
    } else {
      drawCopyist(ctx, c, x0 + 40, y + 92, 24, t, { grip: 0 });
      pill(ctx, c, 'watch it pass', x + 155, y + 280, { bg: c.warning, size: 14 });
    }
  }

  _miniRow(ctx, c, letters, x0, y, gap) {
    for (let i = 0; i < letters.length; i++) {
      const x = x0 + i * MINI_STEP;
      if (gap && i < 6) {
        ctx.save();
        ctx.strokeStyle = alpha(c.labelMuted, 0.6); ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(x, y, MINI_R, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        continue;
      }
      drawMiniBase(ctx, c, letters[i], x, y, MINI_R);
    }
  }

  // -- Beat 1: one strand, one direction, and the strands take turns ---------------------

  _drawTurns(ctx, c, t) {
    const flip = this._flip;
    const g = geneOf(this._gi);
    const run = Math.max(0, Math.min(1, (this._runT - 0.6) / (BODY_N * LETTER_S)));
    const n = Math.floor(run * g.body.length);
    pill(ctx, c, flip ? 'a gene further along' : 'one strand, one direction', 16, 28, {
      bg: c.s5, size: 15, align: 'left',
    });
    const tRow = flip ? LAY.yTop : LAY.yBot;
    const cRow = flip ? LAY.yBot : LAY.yTop;
    const tipX = mrnaX(Math.max(0, n - 1), flip);

    drawTape(ctx, c, this._gi, {
      marked: true, flip, arrow: true, arrowLabel: 'one letter joins the 3-prime end',
      bubble: n > 0 && n < g.body.length ? tipX : -1,
    });
    pill(ctx, c, 'the one it reads', 108, LAY.yTag, { bg: c.s2, size: 14 });
    leader(ctx, 108, LAY.yTag + 15, 108, tRow - 27, c.s2, 0.9);
    pill(ctx, c, 'the copy matches this', 564, LAY.yTag, { bg: c.s1, size: 14 });
    leader(ctx, 564, LAY.yTag + 15, 564, cRow - 27, c.s1, 0.9);

    const cx = n > 0 ? mrnaX(Math.min(n - 1, g.body.length - 1), flip) : mrnaX(0, flip);
    drawCopyist(ctx, c, cx, LAY.laneY, LAY.copyR, t, { working: n > 0 && n < g.body.length ? 1 : 0, grip: n > 0 ? 0.1 : 1 });
    if (n > 0) this._tether(ctx, c, tipX);

    this._strip(ctx, c, copyFor(this._gi, flip), n, 'the copy it wrote', flip);
    pill(ctx, c, `template: the ${flip ? 'top' : 'bottom'} strand, 3' to 5'`, 340, 440, { bg: c.s2, size: 15 });
    pill(ctx, c, `matches the ${flip ? 'bottom' : 'top'} strand, U for T`, 340, 478, { bg: c.s1, size: 15 });
  }

  _tether(ctx, c, tipX) {
    ctx.save();
    ctx.strokeStyle = alpha(c.s5, 0.7); ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(tipX, LAY.laneY + LAY.copyR * 1.15);
    ctx.quadraticCurveTo(tipX, (LAY.laneY + LAY.yMrna) / 2, tipX, LAY.yMrna - 16);
    ctx.stroke();
    ctx.restore();
  }

  // -- Beat 2: promoter, start, body, end signal ------------------------------------------

  _drawParts(ctx, c, t) {
    const g = geneOf(0);
    const p = phaseAt(this._runT, PARTS);
    const reading = this._runT >= PARTS[2].at;
    const n = reading ? Math.min(BODY_N, Math.floor((this._runT - PARTS[2].at) / LETTER_S)) : 0;
    const tipX = n > 0 ? colX(LAY.body[0] + n - 1) : colX(LAY.start[0] + 2);

    pill(ctx, c, 'every gene, in four parts', 16, 28, { bg: c.accent, size: 15, align: 'left' });
    drawTape(ctx, c, 0, {
      marked: true,
      bubble: p === 1 || (reading && n > 0 && n < BODY_N) ? tipX : -1,
    });
    pill(ctx, c, 'promoter', 265, LAY.yTag, { bg: c.accent, size: 14 });
    pill(ctx, c, 'start site', colX(LAY.body[0]), LAY.yTag, { bg: c.s1, size: 14 });
    pill(ctx, c, 'body', colX(LAY.body[0] + 3), LAY.yTag, { bg: c.s4, size: 14 });
    pill(ctx, c, 'end signal', 604, LAY.yTag, { bg: c.warning, size: 14 });

    drawCopyist(ctx, c, tipX, LAY.laneY, LAY.copyR, t, {
      working: p === 2 ? 1 : 0,
      grip: p === 0 ? Math.min(1, this._runT / 0.8) : 0.15,
    });
    if (n > 0) this._tether(ctx, c, tipX);
    this._strip(ctx, c, copyFor(0, false), n, 'the copy it wrote');

    pill(ctx, c, PARTS[p].chip, 340, 440, { bg: p >= 4 ? c.good : c.accent, size: 15 });
    pill(ctx, c, 'the same on all three genes', 340, 478, { bg: c.labelMuted, size: 14 });
  }

  // -- Beat 3: the rule -------------------------------------------------------------------

  _drawRule(ctx, c, t) {
    pill(ctx, c, 'the rule', 16, 28, { bg: c.s5, size: 15, align: 'left' });
    drawTape(ctx, c, 0, { marked: true, arrow: true, arrowLabel: 'one direction, every gene' });
    pill(ctx, c, 'reads this one', 108, LAY.yTag, { bg: c.s2, size: 14 });
    leader(ctx, 108, LAY.yTag + 15, 108, LAY.yBot - 27, c.s2, 0.9);
    pill(ctx, c, 'copies this one', 564, LAY.yTag, { bg: c.s1, size: 14 });
    leader(ctx, 564, LAY.yTag + 15, 564, LAY.yTop - 27, c.s1, 0.9);
    drawCopyist(ctx, c, colX(LAY.body[0] + 3), LAY.laneY, LAY.copyR, t, { working: 0, grip: 0.15 });
    this._strip(ctx, c, copyFor(0, false), BODY_N, 'the copy');

    const chips = [
      ['a start sign the pocket grips', c.accent, 0.2],
      ["reads 3' to 5'", c.s2, 0.65],
      ['U for T', c.s1, 1.05],
    ];
    let x = 92;
    for (const [text, col, at] of chips) {
      const q = popAt(this._runT, at);
      if (!q) continue;
      x += pill(ctx, c, text, x, 440, { bg: col, size: 15, align: 'left', ...q }).w + 10;
    }
    const q = popAt(this._runT, 1.4);
    if (q) pill(ctx, c, 'it never searches: it grips', 340, 478, { bg: c.good, size: 15, ...q });
  }

  // -- Shared: the copy strip under the tape ------------------------------------------------

  _strip(ctx, c, letters, n, title, flip = false) {
    drawCard(ctx, c, LAY.mCard.x, LAY.mCard.y, LAY.mCard.w, LAY.mCard.h);
    pill(ctx, c, title, 646, LAY.yMrnaTag, { bg: c.bgSurface, ink: c.label, size: 14, align: 'right' });
    drawCopyStrip(ctx, c, letters, LAY.yMrna, { shown: n, flip });
    if (n >= letters.length) mark(ctx, c, 46, LAY.yMrna, true, 10);
  }
}

/** A DNA letter small enough for the two side-by-side panels of beat 0. */
function drawMiniBase(ctx, c, ch, x, y, r) {
  const col = { A: c.s1, T: c.s2, G: c.s3, C: c.s4 }[ch] ?? c.s1;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col; ctx.fill();
  ellipse(ctx, x - r * 0.32, y - r * 0.4, r * 0.28, r * 0.15, -0.5);
  ctx.fillStyle = lighten(col, 0.6); ctx.fill();
  const pw = 22;
  rr(ctx, x - pw / 2, y - pw / 2, pw, pw, pw / 2);
  ctx.fillStyle = col; ctx.fill();
  ctx.fillStyle = darken(col, 0.72);
  ctx.font = font(c, 800, 14, true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(ch, x, y + 1);
  ctx.restore();
}
