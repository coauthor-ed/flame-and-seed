/**
 * FileItScene-labelled - blk-l08-06-02-s03 (explain). Why the top drawer was
 * redrawn: the five kingdoms as they were taught, then the tape that split the
 * prokaryote drawer in two, then both schemes side by side, and the seven
 * levels the lesson files with.
 *
 * Beats (splitSteps counts 4):
 *   0 Five  - the widest drawer is a kingdom, and five were taught for
 *             decades: a filing made from what a lens shows.
 *   1 Tape  - 1977, the ribosome RNA. The hot-spring line pulls out of the
 *             prokaryote drawer and lands in one of its own.
 *   2 Both  - the two schemes side by side, with the learner's specimen
 *             dropped into each so the awkward ones can be seen.
 *   3 Seven- the seven levels, kingdom to species, nested under the top the
 *             tape redrew.
 *
 * Canvas: the drawer splitting and the specimen travelling between the two
 * schemes are motion; every label is a chip.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawCard, pill, popAt, font, mix, rr, alpha, leader,
} from '../shared/StoryKit.js';
import {
  RANKS, KINGDOMS, DOMAINS, ORDER, AWKWARD, sp, drawCreature, drawWideDrawer,
  drawRibbon, diffMask, drawMiniBars, drawRung, LAY,
  RNA, RNA_NAME, RNA_WINDOW, rnaDiff, rnaPct, drawCross,
} from './FileItKit.js';

const S_FIVE = 0, S_TAPE = 1, S_BOTH = 2, S_SEVEN = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_FIVE, dwellMs: null }],
  [{ idx: S_TAPE, dwellMs: null }],
  [{ idx: S_BOTH, dwellMs: null }],
  [{ idx: S_SEVEN, dwellMs: null }],
];
/** Seconds for the prokaryote drawer to split in two. */
const SPLIT_S = 2.0;
/** Which specimen stands in each kingdom's row on beat 0. */
const IN_KINGDOM = { animals: 'tiger', plants: 'moong', fungi: 'mushroom', onecell: 'amoeba', prokaryotes: 'yoghurt' };
const FIVE = { x: 16, y: 96, w: 648, h: 66, pitch: 78 };
const BOTH = { lx: 16, rx: 348, w: 316 };

export class FileItSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The five kingdoms as they were taught for fifty years: animals, plants, fungi, single-celled eukaryotes ' +
    'such as amoebas, and the prokaryotes, all bacteria together. The single-celled drawer was a catch-all. ' +
    'Then, in 1977, Carl Woese compared ribosome RNA across everything he could find: microbes from hot ' +
    'springs and salt lakes came out nearly as far from ordinary bacteria as bacteria are from us, so the prokaryote ' +
    'drawer was redrawn as two, and a third was added above the kingdoms. Both schemes are in use. Seven ' +
    'levels, kingdom to species, file every organism.';

  static CONTROLS = [
    { type: 'select', id: 'specimen', label: 'Specimen:', options: ORDER.map((k) => ({ value: k, label: sp(k).name })) },
  ];

  constructor(container, config) {
    super(container, config);
    this._sp = 'tiger';
    this._split = 0;
    this._hitT = -1;
  }

  // The split is beat 1's own animation; every other beat ignores it, so it is
  // reset on every stage change and a beat looks the same however it was reached.
  enter() {
    this._split = 0;
    this._hitT = -1;
  }

  isControlHidden() { return false; }
  isControlDisabled() { return this.stage === S_TAPE && this._split < 1; }

  getControlValue(id) { return id === 'specimen' ? this._sp : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id) || id !== 'specimen' || !ORDER.includes(value)) return;
    this._sp = value;
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this.stage === S_TAPE && this._split < 1) {
      this._split = Math.min(1, this._split + d / SPLIT_S);
      if (this._split >= 1) {
        this._hitT = 0;
        this.celebrate(166, 300, 28);
      }
    }
    if (this._hitT >= 0) this._hitT += d;
  }

  busy() { return this.stage === S_TAPE && this._split < 1; }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_FIVE) this._drawFive(ctx, c, t);
    else if (this.stage === S_TAPE) this._drawTape(ctx, c, t);
    else if (this.stage === S_BOTH) this._drawBoth(ctx, c, t);
    else this._drawSeven(ctx, c, t);
    this._drawState(ctx, c, t);
    this._drawHint(ctx, c, t);
  }

  _drawState(ctx, c, t) {
    const what = ['five kingdoms', 'the tape', 'the two schemes', 'the top, redrawn'][this.stage];
    pill(ctx, c, what, 26, LAY.stateY, { bg: c.s5, size: 15, align: 'left' });
    const s = sp(this._sp);
    if (this.stage === S_SEVEN && s.awkward) {
      pill(ctx, c, s.awkward.chip, 654, LAY.stateY, { bg: c.warning, size: 15, align: 'right' });
      return;
    }
    pill(ctx, c, s.name, 654, LAY.stateY, { bg: c[s.col], size: 15, align: 'right' });
  }

  // -- beat 0: the five kingdoms, one per row ----------------------------------

  _drawFive(ctx, c, t) {
    pill(ctx, c, 'filed by what a lens shows', 654, LAY.stateY + 44, { bg: c.labelMuted, size: 14, align: 'right' });
    KINGDOMS.forEach((k, i) => {
      const y = FIVE.y + i * FIVE.pitch;
      const pop = popAt(this.age, 0.15 + i * 0.22);
      const col = c[k.col];
      rr(ctx, FIVE.x, y + 5, FIVE.w, FIVE.h, 11);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
      ctx.fill();
      rr(ctx, FIVE.x, y, FIVE.w, FIVE.h, 11);
      ctx.fillStyle = mix(c.bgSurface, col, 0.16);
      ctx.fill();
      ctx.strokeStyle = alpha(col, 0.8);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      const tag = pill(ctx, c, k.name, FIVE.x + 16, y + 26, { bg: col, size: 16, align: 'left', ...(pop ?? {}) });
      pill(ctx, c, k.holds, FIVE.x + 16, y + 52, { bg: c.labelMuted, size: 14, align: 'left' });
      const key = IN_KINGDOM[k.key];
      const on = key === this._sp;
      drawCreature(ctx, c, key, FIVE.x + FIVE.w - 60, y + 30, 0.9, t + i, { mood: 'calm' });
      pill(ctx, c, sp(key).name, FIVE.x + FIVE.w - 60, y + 56,
        { bg: on ? c[sp(key).col] : c.labelMuted, size: 14 });
    });
  }

  // -- beat 1: 1977, and the drawer splits -------------------------------------

  _drawTape(ctx, c, t) {
    // the timeline chip, the way a history replay is dated
    const y0 = 78;
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(120, y0);
    ctx.lineTo(560, y0);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, '1977', 96, y0, { bg: c.s2, size: 15 });
    pill(ctx, c, 'ribosome RNA', 340, y0, { bg: c.accent, size: 15 });
    pill(ctx, c, 'now', 584, y0, { bg: c.labelMuted, size: 15 });

    const split = this._split >= 0.5;
    const e = split ? Math.min(1, (this._split - 0.5) / 0.5) : 0;
    const ee = 1 - (1 - e) * (1 - e);
    if (!split) {
      drawWideDrawer(ctx, c, LAY.cab.x, 170, LAY.cab.w, 112, { col: 's1' });
      pill(ctx, c, 'prokaryotes', LAY.cab.x + 16, 196, { bg: c.s1, size: 15, align: 'left' });
      pill(ctx, c, 'by looks', LAY.cab.x + LAY.cab.w - 16, 196, { bg: c.labelMuted, size: 14, align: 'right' });
      drawCreature(ctx, c, 'yoghurt', 92, 236, 0.85, t, { mood: 'calm' });
      drawCreature(ctx, c, 'hotspring', 232, 236, 0.85, t, { mood: 'ooh' });
      pill(ctx, c, 'yoghurt bug', 92, 266, { bg: c.s1, size: 14 });
      pill(ctx, c, 'hot-spring', 232, 266, { bg: c.s8, size: 14 });
    } else {
      this._drawDomainBar(ctx, c, DOMAINS[0], LAY.cab.x, 160, 'yoghurt', 272, t);
      this._drawDomainBar(ctx, c, DOMAINS[1], LAY.cab.x, 250, 'hotspring', 272, t, 232, 236, ee);
      pill(ctx, c, 'Bacteria \u00b7 Archaea \u00b7 Eukarya', 166, 344, { bg: c.s5, size: 15 });
      pill(ctx, c, 'one drawer, two lines', 166, 396, { bg: c.bad, size: 15 });
      drawCross(ctx, c, 44, 436, c.bad);
      pill(ctx, c, 'not one family', 62, 436, { bg: c.bad, size: 14, align: 'left' });
    }
    this._drawTwoRibbons(ctx, c, t, split);
  }

  _drawDomainBar(ctx, c, d, x, y, specimen, specX, t, fromX, fromY, e) {
    if (fromX == null) { fromX = specX; fromY = y + 26; }
    const col = c[d.col];
    rr(ctx, x, y + 5, LAY.cab.w, 52, 11);
    ctx.fillStyle = mix(c.bgSurface, col, 0.34);
    ctx.fill();
    rr(ctx, x, y, LAY.cab.w, 52, 11);
    ctx.fillStyle = mix(c.bgSurface, col, 0.2);
    ctx.fill();
    ctx.strokeStyle = alpha(col, 0.85);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    pill(ctx, c, d.name, x + 16, y + 26, { bg: col, size: 16, align: 'left' });
    // one specimen, walking out of the prokaryote drawer into its own line
    const ex = e == null ? specX : fromX + (specX - fromX) * e;
    const ey = e == null ? y + 26 : fromY + (y + 26 - fromY) * e;
    drawCreature(ctx, c, specimen, ex, ey, 0.85, t, { mood: e != null && e < 1 ? 'ooh' : 'calm' });
  }

  /** Two windows of the same fifty letters, and the two counts they give. */
  _drawTwoRibbons(ctx, c, t, split) {
    const x = LAY.card.x, w = LAY.card.w;
    drawCard(ctx, c, x, 110, w, 268);
    pill(ctx, c, 'the same gene, two organisms', x + 16, 134, { bg: c.accent, size: 15, align: 'left' });
    const rows = ['bact', 'hotspring'];
    rows.forEach((k, i) => {
      const y = 172 + i * 74;
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(RNA_NAME[k], x + 16, y);
      const n = rnaDiff('bact', 'hotspring');
      pill(ctx, c, i === 0 ? 'reference' : `${n} of ${RNA_WINDOW} differ`, x + w - 16, y,
        { bg: i === 0 ? c.accent : c.warning, size: 14, align: 'right' });
      const mask = i === 0 ? null : diffMask(k, 'bact');
      // before the split only every other changed letter shows: the numbers are
      // not in yet, so the row must not give them away
      const shown = i === 0 || split ? mask : mask?.map((d, j) => (j % 2 === 0 ? d : false));
      drawRibbon(ctx, c, RNA[k], x + 16, y + 16, w - 32, 18, { diff: shown });
    });
    pill(ctx, c, `bacterium and you: ${rnaPct('bact', 'human')}%`, x + w / 2, 316, { bg: c.s5, size: 14 });
    const pop = this._hitT >= 0 ? popAt(this._hitT, 0) : null;
    // The drawn window puts the hot-spring microbe 30% off the bacterium and you
    // 26% off it, so the chip reads "a little further", not "as far as": the
    // equality is the real rRNA result, this window only comes close to it.
    pill(ctx, c, 'a little further apart than we are', x + w / 2, 350,
      { bg: split ? c.good : c.accent, size: 15, ...(pop ?? {}) });
  }

  // -- beat 2: both schemes, and the specimen dropped into each -----------------

  _drawBoth(ctx, c, t) {
    pill(ctx, c, 'both in use', W / 2, 78, { bg: c.s2, size: 15 });
    drawCard(ctx, c, BOTH.lx, 96, BOTH.w, 250);
    drawCard(ctx, c, BOTH.rx, 96, BOTH.w, 250);
    pill(ctx, c, 'five kingdoms', BOTH.lx + 16, 118, { bg: c.s2, size: 15, align: 'left' });
    pill(ctx, c, 'by looks', BOTH.lx + BOTH.w - 16, 118, { bg: c.labelMuted, size: 14, align: 'right' });
    pill(ctx, c, 'three domains', BOTH.rx + 16, 118, { bg: c.s5, size: 15, align: 'left' });
    pill(ctx, c, 'the tape', BOTH.rx + BOTH.w - 16, 118, { bg: c.labelMuted, size: 14, align: 'right' });
    const s = sp(this._sp);
    const kIdx = KINGDOMS.findIndex((k) => k.key === s.kingdom);
    drawMiniBars(ctx, c, KINGDOMS, BOTH.lx + 14, 148, BOTH.w - 28, 38, { h: 30, mark: kIdx });
    const dIdx = s.kingdom === 'prokaryotes' ? 0 : s.kingdom === 'onecell' ? 2 : 2;
    drawMiniBars(ctx, c, DOMAINS, BOTH.rx + 14, 148, BOTH.w - 28, 40, { h: 32, on: true, mark: dIdx });
    // Eukarya carries the three kingdoms
    let kx = BOTH.rx + 24;
    for (const kg of [KINGDOMS[0], KINGDOMS[1], KINGDOMS[2]]) {
      kx += pill(ctx, c, kg.name, kx, 280, { bg: c[kg.col], size: 14, align: 'left' }).w + 6;
    }
    // the specimen, dropped into each scheme, with a line to where it lands
    const lx = BOTH.lx + 14 + BOTH.w - 28 - 24;
    const ly = 148 + kIdx * 38 + 15;
    const rx = BOTH.rx + 14 + BOTH.w - 28 - 24;
    const ry = 148 + dIdx * 40 + 16;
    leader(ctx, 340, 404, lx, ly, alpha(c.s2, 0.9));
    leader(ctx, 340, 404, rx, ry, alpha(c.s5, 0.9));
    drawCreature(ctx, c, this._sp, 340, 396, 1.35, t, { mood: 'calm' });
    pill(ctx, c, s.name, 340, 440, { bg: c[s.col], size: 15 });
    if (s.awkward) {
      const pop = popAt(this.age, 0.3);
      pill(ctx, c, s.awkward.chip, 340, 470, { bg: c.warning, size: 14, ...(pop ?? {}) });
    }
  }

  // -- beat 3: seven levels, kingdom to species ---------------------------------

  _drawSeven(ctx, c, t) {
    const s = sp(this._sp);
    DOMAINS.forEach((d, i) => {
      const y = 106 + i * 44;
      const col = c[d.col];
      rr(ctx, 16, y + 5, 648, 40, 10);
      ctx.fillStyle = mix(c.bgSurface, col, 0.3);
      ctx.fill();
      rr(ctx, 16, y, 648, 40, 10);
      ctx.fillStyle = mix(c.bgSurface, col, 0.2);
      ctx.fill();
      ctx.strokeStyle = alpha(col, 0.8);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      pill(ctx, c, d.name, 32, y + 20, { bg: col, size: 15, align: 'left' });
      if (i === 2) {
        let kx = 150;
        for (const kg of [KINGDOMS[0], KINGDOMS[1], KINGDOMS[2]]) {
          kx += pill(ctx, c, kg.name, kx, y + 20, { bg: c[kg.col], size: 14, align: 'left' }).w + 8;
        }
      }
    });
    for (let i = 0; i < RANKS.length; i++) {
      const pop = popAt(this.age, 0.4 + i * 0.16);
      const w = 648 - i * 60;
      drawRung(ctx, c, i, 16, 250 + i * 28, w, s.levels[i], { tick: i === 0 && !!s.awkward, pop: pop ?? {} });
    }
    let x = 16;
    for (const txt of [['seven levels', c.accent], ['the tape redrew the top', c.good], ['two lines in one drawer', c.warning]]) {
      x += pill(ctx, c, txt[0], x, 470, { bg: txt[1], size: 14, align: 'left' }).w + 8;
    }
  }

  _drawHint(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    let text = '', bg = c.accent, pop = null;
    if (this.stage === S_FIVE) text = 'the widest drawer is a kingdom';
    else if (this.stage === S_TAPE) {
      if (this._split < 1) { text = 'the hot-spring line pulls out'; bg = c.accent; }
      else {
        pop = popAt(this._hitT >= 0 ? this._hitT : 0, 0);
        text = 'one drawer became two';
        bg = c.good;
      }
    } else if (this.stage === S_BOTH) {
      const s = sp(this._sp);
      text = AWKWARD.includes(this._sp) ? 'this one is awkward' : 'dropped into both schemes';
      bg = AWKWARD.includes(this._sp) ? c.warning : c.accent;
    } else {
      text = 'kingdom to species, file every organism';
      bg = c.accent;
    }
    pill(ctx, c, text, W / 2, LAY.hintY, { bg, size: 15, ...(pop ?? (bg === c.accent ? pulse : {})) });
  }
}
