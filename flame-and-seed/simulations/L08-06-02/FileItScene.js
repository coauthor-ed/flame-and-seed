/**
 * FileItScene - blk-l08-06-02-s02 (observe). Ajji's filing cabinet: pick one of
 * the nine organisms, watch it walk down the seven drawers, check each filing,
 * then open the tape and redraw the top drawer into three domains.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens  - the card: a cabinet of nested drawers; the five kingdoms as they
 *             were taught for fifty years; the redraw from real DNA.
 *   1 Pick  - the nine organisms on the bench. Nothing happens until the
 *             learner taps one.
 *   2 Check - the organism walks down the seven drawers; then the learner taps
 *             each row to check it. The amoeba and the yeast get an amber chip.
 *   3 Tape  - the ribosome-RNA window, read against any one of the four; then
 *             press Redraw and the top drawer splits into three.
 *
 * Canvas: the walk down the drawers, the tape re-aligning and the drawer
 * splitting are all motion, and every reading is a chip on the apparatus.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawShelf, drawCard, pill, popAt, font, mix, darken, rr, alpha, leader,
} from '../shared/StoryKit.js';
import {
  RANKS, KINGDOMS, DOMAINS, ORDER, AWKWARD, sp, kingdom, drawCreature, creatureHit,
  drawCabinet, filingSpot, drawRibbon, drawZoomPair, diffMask, drawMiniBars,
  LAY, drawerY, gridX, gridY, avatarX, tapeY, Filing, RNA, RNA_TAXA, RNA_NAME, RNA_SHORT,
  RNA_WINDOW, rnaDiff, rnaPct, RNA_HEADLINES, WALK_PER_RANK, drawBadge, drawTick, drawCross,
} from './FileItKit.js';

const S_LENS = 0, S_PICK = 1, S_FILE = 2, S_TAPE = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_PICK, dwellMs: null }],
  [{ idx: S_FILE, dwellMs: null }],
  [{ idx: S_TAPE, dwellMs: null }],
];
/** Seconds for the top drawer to split once the learner presses Redraw. */
const REDRAW_S = 1.5;
/** The three readings the last beat is about, as the widest bar first. */
const BAR_MAX = 30;

export class FileItScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A filing cabinet with seven drawers, from kingdom down to species. Pick one of nine organisms, watch it ' +
    'walk down the drawers and then check each of the seven filings. The amoeba and the yeast are awkward: ' +
    'the single-celled drawer was a catch-all, and a yeast is a fungus with one cell. Then open the tape: ' +
    'a window of ribosome RNA read across a gut bacterium, a hot-spring microbe, a yeast and a human. The ' +
    'hot-spring microbe differs from the bacterium in 15 of 50 letters, the bacterium differs from you in 13, ' +
    'and the hot-spring microbe differs from you in 12. So the top drawer splits into three: Bacteria, ' +
    'Archaea and Eukarya.';

  static CONTROLS = [
    { type: 'select', id: 'organism', label: 'Organism:', options: ORDER.map((k) => ({ value: k, label: sp(k).name })) },
    { type: 'select', id: 'reference', label: 'Read the tape against:', options: RNA_TAXA.map((k) => ({ value: k, label: RNA_NAME[k] })) },
    { type: 'button', id: 'redraw', label: 'Redraw the top drawer' },
  ];

  constructor(container, config) {
    super(container, config);
    this._file = new Filing();
    this._key = 'tiger';
    this._ref = 'bact';
    this._redrawing = false;
    this._redrawU = 0;
    this._hitT = -1;      // clock-ish (ignored by the freeze probe) of the discovery
    this._sparkT = -1;    // and of the redraw landing
    this._filed = new Set();
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          rr(g, x - 15, y - 13, 30, 11, 3); g.fillStyle = c.wood; g.fill();
          rr(g, x - 15, y + 1, 30, 11, 3); g.fillStyle = darken(c.wood, 0.2); g.fill();
        }, text: 'a cabinet of nested drawers', sub: 'the real thing is a list' },
      { icon: (g, x, y) => {
          rr(g, x - 17, y - 11, 34, 22, 6); g.fillStyle = c.s2; g.fill();
          rr(g, x - 17, y + 4, 34, 6, 3); g.fillStyle = darken(c.s2, 0.3); g.fill();
        }, text: 'five kingdoms, as taught', sub: 'filed by what a lens shows' },
      { icon: (g, x, y) => {
          g.strokeStyle = c.s5; g.lineWidth = 2.5; g.lineCap = 'round';
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.moveTo(x - 14, y - 6 + i * 6);
            g.lineTo(x - 4, y - 6 + i * 6);
            g.moveTo(x + 2, y - 6 + i * 6);
            g.lineTo(x + 14, y - 6 + i * 6);
            g.stroke();
          }
        }, text: 'three domains, from real DNA', sub: '1977 to 1990s' },
    ];
  }

  enter(stage) {
    this._file.reset(this._key);
    if (stage === S_FILE) this._file.walk();
    if (stage === S_TAPE) {
      this._ref = 'bact';
      this._redrawing = false;
      this._redrawU = 0;
    }
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage === S_PICK) return id !== 'organism';
    if (this.stage === S_FILE) return id !== 'organism';
    if (id === 'organism') return true;
    if (id === 'redraw') return this._redrawU >= 1;
    return false;
  }

  isControlDisabled() { return this._file.busy || this._redrawing; }

  getControlValue(id) {
    if (id === 'organism') return this._key;
    if (id === 'reference') return this._ref;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'organism') this._pick(value);
    else if (id === 'reference') this._ref = value;
    else if (id === 'redraw') { this._redrawing = true; this._sparkT = -1; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_PICK) {
      for (let i = 0; i < ORDER.length; i++) {
        const x = gridX(i % 3) + LAY.grid.cw / 2, y = gridY(Math.floor(i / 3)) + LAY.grid.ch / 2;
        if (!creatureHit(p, x, y, 54)) continue;
        this._pick(ORDER[i]);
        return;
      }
      return;
    }
    if (this.stage !== S_FILE || this._file.busy) return;
    for (let i = 0; i < RANKS.length; i++) {
      if (p.x < LAY.card.x || p.x > LAY.card.x + LAY.card.w) continue;
      const y = LAY.row.y0 + i * LAY.row.pitch;
      if (p.y < y - 6 || p.y > y + LAY.row.h + 6) continue;
      this._check(i);
      return;
    }
    for (let i = 0; i < ORDER.length; i++) {
      if (!creatureHit(p, avatarX(i), LAY.avatar.y, 17)) continue;
      this._pick(ORDER[i]);
      return;
    }
  }

  _pick(key) {
    if (!ORDER.includes(key) || key === this._key) return;
    this._key = key;
    this._file.reset(key);
    if (this.stage === S_FILE) this._file.walk();
    this.requestUiUpdate?.();
  }

  _check(i) {
    if (!this._file.check(i)) return;
    if (this._file.allChecked) {
      this._filed.add(this._key);
      // the celebration rewards finding the two awkward filings, not the button
      if (AWKWARD.includes(this._key) && this._hitT < 0) {
        this._hitT = 0;
        this.celebrate(LAY.card.x + LAY.card.w / 2, 300, 30);
      }
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    this._file.step(d);
    if (this._hitT >= 0) this._hitT += d;
    if (this._redrawing && this._redrawU < 1) {
      this._redrawU = Math.min(1, this._redrawU + d / REDRAW_S);
      if (this._redrawU >= 1) {
        this._sparkT = 0;
        this.celebrate(166, 268, 30);
      }
    }
    if (this._sparkT >= 0) this._sparkT += d;
  }

  busy() { return this._file.busy || (this._redrawing && this._redrawU < 1); }

  // -- the frame --------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_TAPE) {
      this._drawRedraw(ctx, c, t);
      this._drawTape(ctx, c, t);
    } else {
      this._drawCabinet(ctx, c, t);
      if (this.stage === S_PICK) this._drawBench(ctx, c, t);
      else if (this.stage === S_FILE) this._drawRecord(ctx, c, t);
    }
    this._drawState(ctx, c, t);
    this._drawHint(ctx, c, t);
  }

  _drawState(ctx, c, t) {
    const what = this.stage === S_LENS ? 'seven drawers'
      : this.stage === S_PICK ? 'nine to file' : this.stage === S_FILE ? 'the record' : 'open the tape';
    pill(ctx, c, what, 26, LAY.stateY, { bg: c.s5, size: 15, align: 'left' });
    const s = sp(this._key);
    if (this.stage === S_FILE && s.awkward) {
      const pop = this._hitT >= 0 ? popAt(this._hitT, 0) : null;
      pill(ctx, c, s.awkward.chip, 654, LAY.stateY, { bg: c.warning, size: 15, align: 'right', ...(pop ?? {}) });
      return;
    }
    if (this.stage === S_TAPE) {
      pill(ctx, c, this._redrawU >= 1 ? 'three domains' : 'five kingdoms', 654, LAY.stateY,
        { bg: this._redrawU >= 1 ? c.good : c.warning, size: 15, align: 'right' });
      return;
    }
    pill(ctx, c, s.name, 654, LAY.stateY, { bg: c[s.col], size: 15, align: 'right' });
  }

  _drawCabinet(ctx, c, t) {
    drawCabinet(ctx, c, { reached: this.stage === S_FILE ? this._file.reached : -1, checked: this._file.checked });
    if (this.stage !== S_FILE) return;
    const f = this._file;
    const spot = filingSpot(f.at);
    if (f.phase === 'walk') {
      const nxt = Math.min(6, f.at + 1);
      const y0 = f.at < 0 ? spot.y : drawerY(f.at) + LAY.drawer.h / 2;
      const y1 = nxt < 0 ? spot.y : drawerY(nxt) + LAY.drawer.h / 2;
      const u = (f.progress % 1 + 1) % 1;
      spot.y = y0 + (y1 - y0) * u;
    }
    drawCreature(ctx, c, this._key, spot.x, spot.y, 0.95, t, { mood: f.busy ? 'ooh' : 'calm' });
    if (f.at >= 0) leader(ctx, spot.x - 16, spot.y, spot.x - 34, spot.y, alpha(c.good, 0.7), 0.8);
  }

  /** Beat 1: the nine organisms, waiting on the bench. */
  _drawBench(ctx, c, t) {
    drawShelf(ctx, c, 320, 672, 444);
    ORDER.forEach((k, i) => {
      const x = gridX(i % 3), y = gridY(Math.floor(i / 3));
      const on = k === this._key;
      const done = this._filed.has(k);
      drawCard(ctx, c, x, y, LAY.grid.cw, LAY.grid.ch);
      if (on) {
        rr(ctx, x - 3, y - 3, LAY.grid.cw + 6, LAY.grid.ch + 6, 13);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      drawCreature(ctx, c, k, x + LAY.grid.cw / 2, y + 46, 0.95, t + i, { mood: on ? 'calm' : 'calm' });
      pill(ctx, c, sp(k).name, x + LAY.grid.cw / 2, y + 90, { bg: on ? c[sp(k).col] : c.labelMuted, size: 14 });
      if (done) drawTick(ctx, c, x + LAY.grid.cw - 16, y + 20, c.good);
    });
  }

  /** Beat 2: the record of the seven filings, and the switch to the next organism. */
  _drawRecord(ctx, c, t) {
    const card = LAY.card;
    drawCard(ctx, c, card.x, card.y, card.w, card.h);
    const s = sp(this._key);
    ORDER.forEach((k, i) => {
      const x = avatarX(i), y = LAY.avatar.y;
      const on = k === this._key;
      if (on) {
        ctx.beginPath();
        ctx.arc(x, y, LAY.avatar.r + 4, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.bgSurface, c.accent, 0.35);
        ctx.fill();
      }
      drawCreature(ctx, c, k, x, y, 0.72, t + i * 0.7, { alpha: on ? 1 : 0.55, mood: 'calm' });
      if (this._filed.has(k) && !on) drawTick(ctx, c, x + 12, y - 10, c.good);
    });
    for (let i = 0; i < RANKS.length; i++) {
      const y = LAY.row.y0 + i * LAY.row.pitch;
      const lit = i <= this._file.reached;
      const awkward = lit && s.awkward?.at === i;
      const col = i === 0 ? kingdom(s.kingdom).col : 's5';
      rr(ctx, card.x + 10, y + 4, card.w - 20, LAY.row.h, 9);
      ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
      ctx.fill();
      rr(ctx, card.x + 10, y, card.w - 20, LAY.row.h, 9);
      ctx.fillStyle = lit ? mix(c.bgSurface, c[i === 0 ? col : 's5'], 0.18) : mix(c.bgSurface, c.labelMuted, 0.1);
      ctx.fill();
      ctx.strokeStyle = alpha(awkward ? c.warning : c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      const tag = pill(ctx, c, RANKS[i], card.x + 20, y + LAY.row.h / 2, {
        bg: lit ? c[i === 0 ? col : 's5'] : c.labelMuted, size: 14, align: 'left',
      });
      if (!lit) {
        rr(ctx, tag.x0 + tag.w + 10, y + LAY.row.h / 2 - 4, 120, 8, 4);
        ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.3);
        ctx.fill();
      }
      if (lit) {
        const pop = popAt(this.age, 0.2 + i * WALK_PER_RANK);
        const vx = tag.x0 + tag.w + 8;
        const v = pill(ctx, c, s.levels[i], vx, y + LAY.row.h / 2,
          { bg: awkward ? c.warning : c.good, size: 14, align: 'left', ...(pop ?? {}) });
        if (awkward) drawBadge(ctx, c, v.x0 + v.w + 13, y + LAY.row.h / 2);
        if (this._file.checked.has(i)) drawTick(ctx, c, card.x + card.w - 22, y + LAY.row.h / 2, c.good);
      }
    }
  }

  /** Beat 3: the top drawer, before the redraw and after it. */
  _drawRedraw(ctx, c, t) {
    const b = LAY.cab;
    pill(ctx, c, 'the top drawer', 26, 78, { bg: c.s5, size: 15, align: 'left' });
    const u = this._redrawU;
    const done = u >= 0.5;
    // where each specimen stands before and after
    const trayY = 330;
    const from = { yoghurt: { x: 86, y: trayY }, hotspring: { x: 222, y: trayY } };
    const to = { yoghurt: { x: b.x + b.w - 44, y: 141 }, hotspring: { x: b.x + b.w - 44, y: 193 } };
    if (!done) {
      drawMiniBars(ctx, c, KINGDOMS, b.x, 106, b.w, 34, { h: 28, mark: 4 });
      drawCard(ctx, c, b.x, 280, b.w, 92);
      pill(ctx, c, 'filed by looks', b.x + 16, 298, { bg: c.labelMuted, size: 14, align: 'left' });
    } else {
      drawMiniBars(ctx, c, DOMAINS, b.x, 120, b.w, 52, { h: 42, on: true });
      let kx = b.x + 12;
      for (const kg of [KINGDOMS[0], KINGDOMS[1], KINGDOMS[2]]) {
        kx += pill(ctx, c, kg.name, kx, 296, { bg: c[kg.col], size: 14, align: 'left' }).w + 8;
      }
    }
    const k = done ? Math.min(1, (u - 0.5) / 0.5) : 0;
    const e = 1 - (1 - k) * (1 - k);
    const at = (key) => ({
      x: from[key].x + (to[key].x - from[key].x) * e,
      y: from[key].y + (to[key].y - from[key].y) * e,
    });
    const a = at('yoghurt'), hs = at('hotspring');
    drawCreature(ctx, c, 'yoghurt', a.x, a.y, 0.8, t, { mood: e < 1 ? 'ooh' : 'calm' });
    drawCreature(ctx, c, 'hotspring', hs.x, hs.y, 0.8, t, { mood: e < 1 ? 'ooh' : 'calm' });
    if (!done) {
      pill(ctx, c, 'yoghurt bug', 86, 356, { bg: c.s1, size: 14 });
      pill(ctx, c, 'hot-spring', 222, 356, { bg: c.s8, size: 14 });
      pill(ctx, c, 'one drawer, two lines?', 166, 414, { bg: c.warning, size: 15 });
    } else {
      pill(ctx, c, 'the tape says three', 166, 356, { bg: c.labelMuted, size: 15 });
      pill(ctx, c, 'one drawer, two lines', 166, 414, { bg: c.bad, size: 15 });
      drawCross(ctx, c, 44, 452, c.bad);
      pill(ctx, c, 'not one family', 62, 452, { bg: c.bad, size: 14, align: 'left' });
    }
  }

  /** Beat 3: the RNA window, and the three readings it settles. */
  _drawTape(ctx, c, t) {
    const card = LAY.card;
    drawCard(ctx, c, card.x, card.y, card.w, card.h);
    pill(ctx, c, 'ribosome RNA window', card.x + 16, 96, { bg: c.accent, size: 15, align: 'left' });
    const rows = [this._ref, ...RNA_TAXA.filter((k) => k !== this._ref)];
    rows.forEach((k, i) => {
      const y = tapeY(i);
      const isRef = i === 0;
      ctx.fillStyle = isRef ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(isRef ? `${RNA_NAME[k]} - reference` : RNA_NAME[k], card.x + 6, y);
      if (isRef) {
        pill(ctx, c, `${RNA_WINDOW} letters`, 650, y, { bg: c.accent, size: 14, align: 'right' });
      } else {
        const n = rnaDiff(k, this._ref);
        pill(ctx, c, `${n} differ`, 650, y, { bg: c.warning, size: 14, align: 'right' });
      }
      drawRibbon(ctx, c, RNA[k], card.x + 6, y + 13, LAY.tape.w, LAY.tape.barH, {
        diff: isRef ? null : diffMask(k, this._ref),
      });
    });
    this._drawDistances(ctx, c);
  }

  _drawDistances(ctx, c) {
    const x = LAY.card.x, w = LAY.card.w;
    rr(ctx, x, 320, w, 128, 11);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
    ctx.fill();
    rr(ctx, x, 316, w, 128, 11);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.1);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
    pill(ctx, c, 'read the distances', x + 16, 336, { bg: c.accent, size: 14, align: 'left' });
    drawZoomPair(ctx, c, x + w - 74, 324, 1);
    RNA_HEADLINES.forEach((h, i) => {
      const y = 366 + i * 30;
      const pct = rnaPct(h.a, h.b);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${RNA_SHORT[h.a]} and ${RNA_SHORT[h.b]}`, x + 16, y);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 16, true);
      ctx.textAlign = 'right';
      ctx.fillText(`${pct}%`, x + w - 16, y);
      const bx = x + 16, bw = w - 32, by = y + 11;
      rr(ctx, bx, by, bw, 6, 3);
      ctx.fillStyle = mix(c.bgDeep, c.labelMuted, 0.28);
      ctx.fill();
      rr(ctx, bx, by, Math.max(6, (pct / BAR_MAX) * bw), 6, 3);
      ctx.fillStyle = i === 0 ? c.warning : c.s5;
      ctx.fill();
    });
    const wide = rnaDiff('bact', 'hotspring');
    pill(ctx, c, `${wide} of ${RNA_WINDOW} letters: the widest`, x + w / 2, 466,
      { bg: c.warning, size: 14 });
  }

  _drawHint(ctx, c, t) {
    if (this.stage === S_LENS) return;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    let text = '', bg = c.accent, pop = null;
    if (this.stage === S_PICK) {
      text = 'tap an organism';
    } else if (this.stage === S_FILE) {
      const f = this._file;
      if (f.busy) { text = 'filing it now'; bg = c.labelMuted; }
      else if (f.allChecked) {
        pop = popAt(this._hitT >= 0 ? this._hitT : 0, 0);
        const next = AWKWARD.find((k) => k !== this._key && !this._filed.has(k));
        text = next ? `seven of seven. now the ${sp(next).name}` : 'seven of seven filed';
        bg = next ? c.accent : c.good;
      } else {
        text = `tap a drawer to check it - ${f.checked.size} of 7`;
        bg = c.accent;
      }
    } else if (this._redrawU >= 1) {
      pop = popAt(this._sparkT >= 0 ? this._sparkT : 0, 0);
      text = 'the top drawer, redrawn';
      bg = c.good;
    } else {
      text = 'read the tape, then press Redraw';
    }
    pill(ctx, c, text, W / 2, LAY.hintY, { bg, size: 15, ...(pop ?? (bg === c.accent ? pulse : {})) });
  }
}
