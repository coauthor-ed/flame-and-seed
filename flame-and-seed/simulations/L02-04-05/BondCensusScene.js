/**
 * BondCensusScene - blk-l02-04-05-s02 (observe, Ledger duel II). The Lens walks
 * through Ajji's three samples one at a time, tagging every grip it passes, and
 * the census counts the grips by type: shared pairs, polar bonds, hydrogen
 * bonds, ions, dispersion contacts. Then the three censuses go side by side.
 *
 * Beats (splitSteps counts 5):
 *   0 Lens    - the Lens's own honesty card: a hundred million times, a
 *               proportion and not a total, and colours that mark grip type.
 *   1 Oil     - the Lens crosses the diya oil; the five rows fill in.
 *   2 Live    - the same walk through the live seed.
 *   3 Boiled  - and through the boiled seed.
 *   4 Compare - all three columns, row by row. Tap a column the Lens has not
 *               walked yet and it walks it; tap a row to read it across all
 *               three. When the last one is walked, the two seed columns are
 *               marked as one list and the verdict pops.
 *
 * Canvas: the Lens crossing a field of grips, the tags flying off to their
 * rows, and the bars filling are continuous motion; the census is drawn here so
 * it can be read beside the Lens. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, alpha, mix, darken, rr, drawWall, drawShelf } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  GRIPS, GRIP_IDS, ORDER, nameOf, LENS, LENS4, FIELD_R, CARDS, CARD_ROWS, BAR_X,
  COLS, ROWS4, CMP_S, VERDICT_S, CensusApp, drawField, drawLensRig, drawCensus, drawMatrix,
  gripCol, drawSample, tickMark,
} from './BondCensusKit.js';

const S_LENS = 0, S_OIL = 1, S_LIVE = 2, S_BOIL = 3, S_CMP = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_OIL, dwellMs: null }],
  [{ idx: S_LIVE, dwellMs: null }],
  [{ idx: S_BOIL, dwellMs: null }],
  [{ idx: S_CMP, dwellMs: null }],
];
/** Which sample each walk beat walks, unless the learner has walked it already. */
const BEAT_SAMPLE = { [S_OIL]: 'oil', [S_LIVE]: 'live', [S_BOIL]: 'boiled' };
/** The Lens sets off on its own, this long after a walk beat begins. */
const AUTO_S = 0.5;

export class BondCensusScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'The Lens walks through three samples and counts the grips it passes. Each row is counted against its own ' +
    'hundred, so the five rows are five censuses of one pass and not five parts of one total. Diya oil: 88 shared ' +
    'pairs, 5 polar bonds, no hydrogen bonds, no ions, 7 dispersion contacts, and it is held to itself by ' +
    'dispersion alone. The live seed: 43 shared pairs, 40 polar bonds, 13 hydrogen bonds, 1 per cent ions and 3 ' +
    'dispersion contacts. The boiled seed: exactly the same census, because boiling moved the grips without ' +
    'changing how many there are, so no difference is found.';

  static CONTROLS = [
    { type: 'select', id: 'sample', label: 'Sample:', options: ORDER.map((s) => ({ value: s, label: nameOf(s) })) },
    { type: 'button', id: 'walk', label: 'Walk the Lens' },
    { type: 'select', id: 'grip', label: 'Read the row:', options: GRIPS.map((g) => ({ value: g.id, label: g.name })) },
  ];

  constructor(container, config) {
    super(container, config);
    this._app = new CensusApp();
    this._cmpAge = 0;
    this._runAge = -1;
    this._auto = false;
    this._verdictOn = false;
    this._celebrated = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 9, 0, Math.PI * 2);
          g.strokeStyle = c.warning;
          g.lineWidth = 3;
          g.stroke();
          g.beginPath();
          g.moveTo(x + 6, y + 7);
          g.lineTo(x + 13, y + 14);
          g.stroke();
        },
        text: '100 million times bigger', sub: 'a grip is a pull, not a line',
      },
      {
        icon: (g, x, y) => {
          // A bar, half filled: the census is a share, never a whole.
          const bar = (x0, x1, col) => {
            g.beginPath();
            g.arc(x0, y, 7, Math.PI / 2, Math.PI * 1.5);
            g.arc(x1, y, 7, -Math.PI / 2, Math.PI / 2);
            g.closePath();
            g.fillStyle = col;
            g.fill();
          };
          bar(x - 11, x + 11, mix(c.bgSurface, c.raised, 0.55));
          bar(x - 11, x + 1, c.s2);
        },
        text: 'a proportion, not a total', sub: 'each row has its own hundred',
      },
      {
        icon: (g, x, y) => {
          [c.s2, c.s6, c.s1, c.s4, c.s5].forEach((col, i) => {
            g.fillStyle = col;
            g.fillRect(x - 20 + i * 9, y - 9, 8, 18);
          });
        },
        text: 'colours mark grip type', sub: 'grips have no colour of their own',
      },
    ];
  }

  // -- Beats ------------------------------------------------------------------------------

  enter(stage) {
    this._cmpAge = 0;
    this._runAge = -1;
    this._auto = false;
    this._verdictOn = false;
    this._celebrated = false;
    // Nothing on screen reads the last walk's scan line, tags or marks once it
    // is over, so a beat never inherits them from the beat before it.
    this._app.clearScan();
    // The lesson walks one sample per beat, so every sample walked on an earlier
    // beat is already counted here. A learner who lands straight on this beat -
    // or arrives in a hurry and cuts the earlier walks short - must see the same
    // censuses, so the numbers never depend on how long the learner watched.
    for (const [beat, id] of Object.entries(BEAT_SAMPLE)) {
      if (Number(beat) < stage) this._app.assumeWalked(id);
    }
    const id = BEAT_SAMPLE[stage];
    if (id) this._app.show(id);
    if (stage === S_CMP) {
      this._app.focus = null;
      // A lesson resumed straight on this beat still has a field under the Lens,
      // and it parks on the boiled seed: the column the verdict is about.
      this._app.show(ORDER[ORDER.length - 1]);
    }
  }

  // -- Controls ---------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'grip') return this.stage !== S_CMP;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'grip') return false;
    return this._app.busy;
  }

  getControlValue(id) {
    if (id === 'sample') return this._app.sample;
    if (id === 'grip') return this._app.grip;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'sample') this._app.show(value);
    else if (id === 'grip') { this._app.grip = value; this._app.focus = null; }
    else if (id === 'walk') this._start(this._app.sample);
    this.requestUiUpdate?.();
  }

  /** Set the Lens off through one sample and start its clock. */
  _start(id) {
    if (this._app.busy) return false;
    this._auto = true;
    this._runAge = 0;
    return this._app.begin(id);
  }

  // -- Pointer ----------------------------------------------------------------------------

  pointerUp(p) {
    const a = this._app;
    if (a.busy) return;
    if (this.stage === S_CMP) {
      const col = COLS.findIndex((k) => p.x >= k.x - 10 && p.x <= k.x + 160 && p.y >= 148 && p.y <= 204);
      if (col >= 0) {
        const id = ORDER[col];
        if (a.cens[id].walked) a.focus = a.focus === id ? null : id;
        else this._start(id);
        this.requestUiUpdate?.();
        return;
      }
      const row = ROWS4.findIndex((ry) => Math.abs(p.y - ry) < 20);
      if (row < 0) return;
      if (p.x < 165) a.grip = GRIPS[row].id;
      else {
        const ci = COLS.findIndex((k) => p.x >= k.x && p.x <= k.x + 150);
        if (ci >= 0) a.focus = a.focus === ORDER[ci] ? null : ORDER[ci];
      }
      return;
    }
    const card = CARDS.findIndex((k) => p.x >= k.x0 && p.x <= k.x1 && p.y >= k.y0 && p.y <= k.y1);
    if (card >= 0) { a.show(ORDER[card]); return; }
    if (Math.hypot(p.x - LENS.x, p.y - LENS.y) < LENS.r + 16) this._start(a.sample);
  }

  // -- Frame ------------------------------------------------------------------------------

  update(d) {
    const a = this._app;
    // The Lens sets off by itself on a walk beat, so the beat shows its own walk.
    const want = BEAT_SAMPLE[this.stage];
    if (!this._auto && this.age > AUTO_S && want && !a.busy && !a.cens[want].walked) this._start(want);
    if (a.advance(d) === 'walked') this.requestUiUpdate?.();
    if (this._runAge >= 0) this._runAge += d;
    if (this.stage === S_CMP) {
      this._cmpAge += d;
      if (!this._verdictOn && a.allWalked()) this._verdictOn = true;
    }
    if (this._verdictOn && !this._celebrated && this._cmpAge >= VERDICT_S) {
      this._celebrated = true;
      this.celebrate((COLS[1].x + COLS[2].x + 158) / 2, 300, 30);
      this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._app.busy) return true;
    return this.stage === S_CMP && this._cmpAge < CMP_S;
  }

  // -- Draw -------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_CMP) this._drawCompare(ctx, c, t);
    else this._drawWalk(ctx, c, t);
    if (this.stage !== S_CMP && this.stage !== S_LENS) this._drawCensus(ctx, c, t);
  }

  /** Beats 1-3: the bench, the three cards, the Lens over the sample, and the census. */
  _drawWalk(ctx, c, t) {
    const a = this._app;
    const id = a.sample;
    const lens = this.stage === S_LENS;
    const age = lens ? 9 : this.age;
    drawShelf(ctx, c, 8, 336, 452);
    // The sample itself, on the bench, big enough to be the thing the Lens is over.
    drawSample(ctx, c, id, LENS.x, 424, 2.0, t);
    leader(ctx, LENS.x - 40, LENS.y + 78, LENS.x - 24, 396, alpha(c.labelMuted, 0.75), 0.8);
    leader(ctx, LENS.x + 40, LENS.y + 78, LENS.x + 24, 396, alpha(c.labelMuted, 0.75), 0.8);
    // The three sample cards down the left, ticked once the Lens has walked one.
    CARDS.forEach((card, i) => {
      const cid = ORDER[i];
      const q = popAt(age, 0.1 + i * 0.12) ?? { scale: 1, alpha: 1 };
      ctx.save();
      // While the Lens is walking, the bench is busy: the cards step back.
      ctx.globalAlpha *= q.alpha * (a.busy ? 0.55 : 1);
      rr(ctx, card.x0 + 4, card.y0 + 4, card.x1 - card.x0, card.y1 - card.y0, 10);
      ctx.fillStyle = darken(c.raised, 0.4);
      ctx.fill();
      rr(ctx, card.x0, card.y0, card.x1 - card.x0, card.y1 - card.y0, 10);
      ctx.fillStyle = id === cid ? mix(c.raised, c.accent, 0.24) : c.raised;
      ctx.fill();
      if (id === cid) {
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawSample(ctx, c, cid, card.cx, card.y0 + 46, 1.7, t);
      ctx.restore();
      if (!lens) {
        pill(ctx, c, nameOf(cid), card.cx, 120, { bg: id === cid ? c.accent : c.labelMuted, size: 14, ...q });
        if (a.cens[cid].walked) tickMark(ctx, c, card.x1 - 4, card.y0 + 4, 10, c.good);
      }
    });
    // The Lens, and the field of grips inside it.
    drawLensRig(ctx, c, LENS.x, LENS.y, LENS.r, t, {
      tag: lens ? 'the Lens' : null,
      inside: (x, y, r) => {
        if (a.field) drawField(ctx, c, a.field, x, y, r / FIELD_R, t, { tagged: a.marked, scanY: a.scanY ?? undefined });
      },
    });
    if (!lens) {
      this._drawWalkChips(ctx, c, t, id);
      this._drawTags(ctx, c, LENS, a.field, (i) => ({ x: BAR_X + 16, y: CARD_ROWS[i] + 25 }));
    }
    drawKabir(ctx, c, 48, 444, 0.4, a.cens[id].walked ? 'proud' : 'think', t);
  }

  /** What the Lens is doing, and what to do next. */
  _drawWalkChips(ctx, c, t, id) {
    const a = this._app;
    const y = 156;
    if (a.busy) {
      const q = popAt(this._runAge, 0) ?? { scale: 1, alpha: 1 };
      pill(ctx, c, `walking: ${nameOf(id)}`, LENS.x, y, { bg: c.warning, size: 15, ...q });
      return;
    }
    if (a.cens[id].walked) {
      pill(ctx, c, `walked: ${nameOf(id)}`, LENS.x, y, { bg: c.good, size: 15 });
      return;
    }
    pill(ctx, c, 'tap the Lens to walk it', LENS.x, y, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }

  /** The census card: five rows, a bar each, the proportion printed once it is walked. */
  _drawCensus(ctx, c, t) {
    const a = this._app;
    drawCensus(ctx, c, {
      id: a.sample,
      tagged: a.cens[a.sample].tagged,
      drawn: a.field?.counts ?? {},
      revealed: a.isRevealed(a.sample),
      grip: a.grip,
      t,
    });
  }

  /** A tag in flight: a coloured dot from the grip it left to the row it belongs in. */
  _drawTags(ctx, c, lens, field, target) {
    for (const tg of this._app.tags) {
      const u = Math.min(1, tg.u);
      const k = lens.r / FIELD_R;
      const sx = lens.x + tg.mx * k, sy = lens.y + tg.my * k;
      const to = target(GRIP_IDS.indexOf(tg.type));
      const e = 1 - (1 - u) * (1 - u);
      const x = sx + (to.x - sx) * e;
      const y = sy + (to.y - sy) * e - Math.sin(u * Math.PI) * 18;
      ctx.beginPath();
      ctx.arc(x, y + 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = darken(gripCol(c, tg.type), 0.35);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = gripCol(c, tg.type);
      ctx.fill();
    }
  }

  /** Beat 4: the three censuses side by side, and the mark that says two of them match. */
  _drawCompare(ctx, c, t) {
    const a = this._app;
    drawShelf(ctx, c, 8, 672, 500);
    pill(ctx, c, 'column by column', 200, 34, { bg: c.warning, size: 15 });
    // The Lens parks beside the comparison, and walks whichever column is asked for.
    const walking = a.busy ? a.walking : null;
    drawLensRig(ctx, c, LENS4.x, LENS4.y, LENS4.r, t, {
      handle: false,
      inside: (x, y, r) => {
        if (a.field) drawField(ctx, c, a.field, x, y, r / FIELD_R, t, { tagged: a.marked, scanY: a.scanY ?? undefined });
      },
    });
    if (walking) {
      pill(ctx, c, `walking: ${nameOf(walking)}`, 104, 194, { bg: c.warning, size: 14 });
      const ci = ORDER.indexOf(walking);
      this._drawTags(ctx, c, LENS4, a.field, (i) => ({ x: COLS[ci].bx + 16, y: ROWS4[i] }));
    } else {
      pill(ctx, c, 'the Lens', 104, 194, { bg: c.accent, size: 14 });
    }
    const walked = {}, marked = {};
    for (const id of ORDER) {
      walked[id] = a.cens[id].walked;
      marked[id] = a.cens[id].marked;
    }
    const same = this._verdictOn && this._cmpAge >= VERDICT_S;
    drawMatrix(ctx, c, {
      grip: a.grip, focus: a.focus, walked, marked, grow: this._cmpAge / (CMP_S * 0.65), same, t,
    });
    if (same) {
      const q = popAt(this._cmpAge, VERDICT_S);
      if (q) pill(ctx, c, 'boiled: same grips as live', 500, 478, { bg: c.good, size: 16, ...q });
    } else {
      pill(ctx, c, 'tap a column to walk it', 500, 478, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    drawKabir(ctx, c, 44, 500, 0.36, same ? 'proud' : 'think', t);
  }
}
