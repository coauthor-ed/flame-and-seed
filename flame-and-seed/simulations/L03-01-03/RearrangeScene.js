/**
 * RearrangeScene - blk-l03-01-03-s02 (observe). The six equations on the board
 * are the ones this lesson sorts. Build each one's products out of the tile
 * tray, watch the counts under the two pans until every element matches, name
 * what happened to the pieces in one word, then sort all six into families and
 * find how many families the board needs.
 *
 * Beats (splitSteps counts 4):
 *   0 Lens  - the Lens card: tiles, pans and counts as before; the family names
 *             are the sim's own, because nature does not label reactions.
 *   1 Build - the two-pan balance. Tap product tiles onto the right pan; the
 *             per-element counts tick over element by element. A tile that is
 *             not this reaction's product is refused with a cross.
 *   2 Name  - the right pan already holds the products; tap the one word that
 *             says what happened to the pieces: joined, split, swapped, burned.
 *   3 Sort  - the six written equations in two rows, four family bins below.
 *             Tap a card, then its bin. The fourth family lights the board:
 *             "families needed: 4".
 *
 * Canvas: the balance tipping, tiles landing on a pan and the tally chips are
 * the motion that carries the argument. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, mix } from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  REACTIONS, FAMILIES, PRODUCTS, LAY, TILE, countOf, rxById,
  panTilt, panSlot, traySlot, trayHit, tileHit, cardRect, binSlot, cardHit, binHit,
  phraseHit, PHRASE_X,
  drawRig, drawCounts, drawNotes, drawMolTile, drawEqCard, drawBin, drawDropZone,
} from './RearrangeKit.js';

const S_LENS = 0, S_BUILD = 1, S_NAME = 2, S_SORT = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_BUILD, dwellMs: null }],
  [{ idx: S_NAME, dwellMs: null }],
  [{ idx: S_SORT, dwellMs: null }],
];
const MOVE_S = 0.5;
const N = REACTIONS.length;
/** The right-hand side of the written equation, from the tiles on the pan. */
const rightText = (tiles) => {
  if (!tiles.length) return '?';
  const out = [];
  for (const f of tiles) {
    const k = tiles.filter((g) => g === f).length;
    if (!out.some((s) => s.endsWith(f))) out.push(k > 1 ? `${k} ${f}` : f);
  }
  return out.join(' + ');
};

export class RearrangeScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Six balanced equations on a two-pan balance. Choose a reaction, then tap product tiles from the tray onto the ' +
    'right pan until the counts of every element match the left pan: magnesium ribbon gives magnesium oxide, ' +
    'heated chuna-stone gives calcium oxide and carbon dioxide, an iron nail in copper sulphate gives iron ' +
    'sulphate and copper, burning methane gives carbon dioxide and water, water split by a current gives hydrogen ' +
    'and oxygen, and zinc in acid gives zinc chloride and hydrogen. Then name each one in a word - joined, split, ' +
    'swapped or burned - and sort all six into families. The six need four families: one combination, two ' +
    'decompositions, two displacements and one combustion.';

  static CONTROLS = [
    { type: 'select', id: 'rx', label: 'Reaction:', options: REACTIONS.map((r) => ({ value: r.id, label: r.name })) },
    { type: 'button', id: 'clear', label: 'Empty the pan' },
    { type: 'button', id: 'again', label: 'Wipe the board' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sel = 0;
    this._placed = {};        // id -> [formula, ...] on the right pan
    this._built = {};         // id -> true once its counts have matched
    this._tags = {};         // id -> family id
    this._sorted = {};       // id -> bin index
    this._pick = -1;
    this._move = null;       // { id, from, to, t } while a card flies to its bin
    this._ageRefuse = -1;    // seconds since a move was refused
    this._wrong = null;      // the family id of the last refusal, for the red flash
    this._ageTag = -1;       // seconds since a word was accepted
    this._ageSort = -1;      // seconds since the last card landed
    this._found = -1;        // clock when the fourth family was first used
    this._shownFor = null;   // reaction id the name beat put its answer up for
    this._shownBuilt = false;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.labelMuted;                    // a two-pan balance, no text
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x - 16, y - 8);
          g.lineTo(x + 16, y - 8);
          g.moveTo(x, y - 8);
          g.lineTo(x, y - 14);
          g.moveTo(x - 16, y - 8);
          g.lineTo(x - 16, y - 2);
          g.moveTo(x + 16, y - 8);
          g.lineTo(x + 16, y - 2);
          g.stroke();
          g.fillStyle = c.accent;
          g.beginPath();
          g.moveTo(x - 24, y - 2);
          g.quadraticCurveTo(x - 16, y + 10, x - 8, y - 2);
          g.closePath();
          g.fill();
          g.beginPath();
          g.moveTo(x + 8, y - 2);
          g.quadraticCurveTo(x + 16, y + 10, x + 24, y - 2);
          g.closePath();
          g.fill();
        },
        text: 'tiles, pans and counts', sub: 'exactly as before',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.arc(x - 9 + i * 9, y - 4 + (i % 2) * 8, 5, 0, Math.PI * 2);
            g.fillStyle = [c.s3, c.s1, c.s4][i];
            g.fill();
          }
        },
        text: 'the family names are ours', sub: 'nature does not label reactions',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 10, 0, Math.PI * 2);
          g.fillStyle = c.s6;
          g.fill();
        },
        text: 'atoms drawn as balls', sub: 'far too big to see',
      },
    ];
  }

  // -- state ------------------------------------------------------------------
  _rx() { return rxById(REACTIONS[this._sel].id); }
  /** What is on the right pan right now (the whole product set once it is shown). */
  _pan() {
    const r = this._rx();
    if (this.stage >= S_NAME) return r.prod.flatMap((it) => Array(it.n).fill(it.f));
    return this._placed[r.id] ?? [];
  }
  _panY() {
    const left = this._rx().nAtoms;
    const right = this._pan().reduce((a, f) => a + atomTotal(f), 0);
    return panTilt(left, right);
  }
  _balanced() {
    const r = this._rx();
    const a = countOf(r.react), b = countOf(this._pan().map((f) => ({ f, n: 1 })));
    return this._pan().length > 0 && r.els.every((e) => (a[e] ?? 0) === (b[e] ?? 0));
  }
  _rows() {
    const r = this._rx();
    const a = countOf(r.react), b = countOf(this._pan().map((f) => ({ f, n: 1 })));
    return r.els.map((e) => ({ sym: e, left: a[e] ?? 0, right: b[e] ?? 0, ok: (b[e] ?? 0) === (a[e] ?? 0) }));
  }
  _tally() {
    const built = REACTIONS.filter((r) => this._built[r.id]).length;
    const named = REACTIONS.filter((r) => this._tags[r.id]).length;
    const sorted = REACTIONS.filter((r) => this._sorted[r.id] != null).length;
    return { built, named, sorted };
  }
  _familiesUsed() {
    return new Set(Object.values(this._sorted).map((i) => FAMILIES[i].id)).size;
  }

  enter(stage) {
    if (stage === S_NAME) {
      // The products are the answer, so this beat shows them: the learner's job
      // here is only the one word.
      const r = this._rx();
      this._shownFor = r.id;
      this._shownBuilt = !(this._placed[r.id] ?? []).length;
      this._placed[r.id] = r.prod.flatMap((it) => Array(it.n).fill(it.f));
      this._built[r.id] = true;
    } else if (this._shownFor != null) {
      // That answer belongs to the name beat, so leaving the beat takes the
      // credit with it. Without this a lesson resumed straight onto the sort
      // beat arrives with an equation already built that nobody built here.
      if (this._shownBuilt) {
        delete this._placed[this._shownFor];
        delete this._built[this._shownFor];
      }
      this._shownFor = null;
      this._shownBuilt = false;
    }
    if (stage === S_SORT) this._pick = -1;
    this.requestUiUpdate?.();
  }

  isControlHidden(id) { return id === 'clear' && this.stage !== S_BUILD; }
  isControlDisabled() { return this._move != null; }
  getControlValue(id) { return id === 'rx' ? this._rx().id : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'rx') {
      const i = REACTIONS.findIndex((r) => r.id === value);
      if (i >= 0) this._sel = i;
      this._pick = -1;
    } else if (id === 'clear') {
      const r = this._rx();
      this._placed[r.id] = [];
      delete this._built[r.id];
    } else {
      this._placed = {};
      this._built = {};
      this._tags = {};
      this._sorted = {};
      this._pick = -1;
      this._move = null;
      this._found = -1;
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this._move) return;
    if (this.stage === S_BUILD) this._tapBuild(p);
    else if (this.stage === S_NAME) this._tapName(p);
    else if (this.stage === S_SORT) this._tapSort(p);
  }

  _tapBuild(p) {
    const r = this._rx();
    const panY = this._panY();
    const tiles = this._pan();
    for (let k = 0; k < tiles.length; k++) {
      const s = panSlot(1, k, tiles.length);
      if (tileHit(p, s.x, panY[1] - TILE.h)) {
        const i = tiles.lastIndexOf(tiles[k]);
        tiles.splice(i, 1);
        if (!tiles.length) delete this._built[r.id];
        this._refuse();
        return;
      }
    }
    const f = trayHit(p);
    if (!f) return;
    const need = r.prod.find((it) => it.f === f);
    if (!need) { this._refuse(); return; }
    const have = (this._placed[r.id] ?? []).filter((g) => g === f).length;
    if (have >= need.n) { this._refuse(); return; }
    (this._placed[r.id] ??= []).push(f);
    if (this._balanced()) this._built[r.id] = true;
    this.requestUiUpdate?.();
  }
  _refuse(wrong = null) { this._wrong = wrong; this._ageRefuse = 0; }

  _tapName(p) {
    const i = phraseHit(p);
    if (i < 0) return;
    const r = this._rx();
    if (FAMILIES[i].id === r.fam) {
      this._tags[r.id] = r.fam;
      this._ageTag = 0;
    } else {
      this._refuse(FAMILIES[i].id);
    }
    this.requestUiUpdate?.();
  }

  _tapSort(p) {
    if (this._pick < 0) {
      const i = cardHit(p);
      if (i >= 0 && this._sorted[REACTIONS[i].id] == null) this._pick = i;
      return;
    }
    const b = binHit(p);
    const r = REACTIONS[this._pick];
    if (b < 0) return;
    if (FAMILIES[b].id !== r.fam) { this._refuse(FAMILIES[b].id); return; }
    const k = Object.values(this._sorted).filter((v) => v === b).length;
    this._move = { id: r.id, bin: b, from: cardRect(this._pick), to: binSlot(b, k), t: 0 };
    this._pick = -1;
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._ageRefuse >= 0) {
      this._ageRefuse += d;
      if (this._ageRefuse > 0.7) this._wrong = null;
    }
    if (this._ageTag >= 0) this._ageTag += d;
    if (this._ageSort >= 0) this._ageSort += d;
    if (!this._move) return;
    this._move.t += d;
    if (this._move.t < MOVE_S) return;
    this._sorted[this._move.id] = this._move.bin;
    this._move = null;
    this._ageSort = 0;
    if (this._familiesUsed() === 4 && this._found < 0) {
      this._found = this.clock;
      this.celebrate(340, 180, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._move != null; }

  // -- draw -------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rx();
    if (this.stage === S_LENS) { this._drawLens(ctx, c); return; }
    if (this.stage === S_SORT) { this._drawSort(ctx, c, t); return; }
    pill(ctx, c, r.name, 20, 26, { bg: c.accent, size: 15, align: 'left' });
    drawShelf(ctx, c, 16, 664, 212);
    drawShelf(ctx, c, 16, 664, 348);
    this._drawRig(ctx, c, r);
    this._drawCounts(ctx, c, r);
    if (this.stage === S_NAME) this._drawPhrases(ctx, c, t, r);
    else this._drawTray(ctx, c, r);
    this._drawNotes(ctx, c, t, r);
    drawKabir(ctx, c, 628, 74, 0.34, this._mood(), t);
    pill(ctx, c, 'Kabir', 628, 92, { bg: c.flame, size: 14 });
  }

  /** Behind the Lens card: the six equations waiting on the board. */
  _drawLens(ctx, c) {
    drawShelf(ctx, c, 16, 664, 212);
    REACTIONS.forEach((rr, i) => {
      const x = 20 + (i % 3) * 220;
      pill(ctx, c, rr.short, x, 412 + Math.floor(i / 3) * 62,
        { bg: c.labelMuted, size: 14, align: 'left', alpha: 0.75 });
    });
  }

  _mood() {
    if (this._ageRefuse >= 0 && this._ageRefuse < 0.7) return 'oops';
    return this._balanced() ? 'proud' : 'think';
  }

  _drawRig(ctx, c, r) {
    const panY = this._panY();
    drawRig(ctx, c, panY, { level: this._balanced() });
    const l = r.react, p = this._pan();
    l.forEach((it, k) => {
      const s = panSlot(0, k, l.length);
      drawMolTile(ctx, c, it.f, s.x, panY[0] - TILE.h);
    });
    if (this.stage === S_BUILD && !p.length) drawDropZone(ctx, c, LAY.beam.x1, panY[1]);
    p.forEach((f, k) => {
      const s = panSlot(1, k, p.length);
      const sh = this._ageRefuse >= 0 && this._ageRefuse < 0.4 ? Math.sin(this._ageRefuse * 60) * 3 : 0;
      drawMolTile(ctx, c, f, s.x + sh, panY[1] - TILE.h, { sel: this.stage === S_BUILD });
    });
  }

  _drawCounts(ctx, c, r) {
    const ok = this._balanced();
    drawCounts(ctx, c, this._rows(), ok, r, ok ? r.right : rightText(this._pan()));
  }

  _drawTray(ctx, c, r) {
    pill(ctx, c, 'product tray', LAY.tray.x, LAY.tray.y - 22, { bg: c.labelMuted, size: 14, align: 'left' });
    PRODUCTS.forEach((f, i) => {
      const s = traySlot(i);
      const need = r.prod.find((it) => it.f === f);
      const shake = this._ageRefuse >= 0 && this._ageRefuse < 0.4 && !need ? Math.sin(this._ageRefuse * 60) * 3 : 0;
      drawMolTile(ctx, c, f, s.x + shake, s.y, {
        alpha: need ? 1 : 0.66,
        bg: need ? mix(c.bgSurface, c.raised, 0.7) : mix(c.bgSurface, c.bgDeep, 0.35),
      });
    });
  }

  _drawPhrases(ctx, c, t, r) {
    pill(ctx, c, 'what happened to the pieces?', 202, LAY.phrase.head, { bg: c.labelMuted, size: 14 });
    FAMILIES.forEach((f, i) => {
      const done = this._tags[r.id] === f.id;
      pill(ctx, c, f.word, PHRASE_X[i], LAY.phrase.y, {
        bg: done ? c.good : this._wrong === f.id ? c.bad : c[f.key],
        size: 15,
        scale: done ? 1 + 0.06 * Math.sin(t * 6) : 1,
      });
    });
  }

  _drawNotes(ctx, c, t, r) {
    const n = this._tally();
    const rows = [
      { label: 'balanced', value: `${n.built} / ${N}`, ok: n.built === N },
      { label: 'named', value: `${n.named} / ${N}`, ok: n.named === N, note: this._tags[r.id] ? r.tag : '' },
      { label: 'sorted', value: `${n.sorted} / ${N}`, ok: n.sorted === N },
    ];
    let verdict = null, pop = null;
    if (this.stage === S_BUILD) {
      if (this._balanced() && !this._built[r.id]) verdict = 'this one levels';
      else if (this._ageRefuse >= 0 && this._ageRefuse < 1.6) { verdict = 'not a product here'; pop = this._ageRefuse; }
      else verdict = null;
    } else if (this._ageRefuse >= 0 && this._ageRefuse < 1.6) { verdict = 'not this one'; pop = this._ageRefuse; }
    drawNotes(ctx, c, rows, {
      t,
      verdict,
      pop,
      verdictBg: this._ageRefuse >= 0 && this._ageRefuse < 1.6 ? c.bad : c.good,
      hint: this.stage === S_BUILD
        ? (this._balanced() ? 'pick the next reaction' : 'tap a tile for the right pan')
        : 'tap the word that fits',
    });
  }

  _drawSort(ctx, c, t) {
    const n = this._tally();
    pill(ctx, c, `named ${n.named} / ${N}`, 20, 26, { bg: c.labelMuted, size: 15, align: 'left' });
    const done = n.sorted === N && this._familiesUsed() === 4;
    const right = done
      ? `families needed: ${this._familiesUsed()}`
      : this._pick >= 0
        ? 'now tap its family'
        : this._ageRefuse >= 0 && this._ageRefuse < 1.4
          ? 'not that family'
          : 'tap an equation, then its family';
    pill(ctx, c, right, 660, 26, {
      bg: done ? c.good : this._pick >= 0 ? c.warning : c.accent,
      size: 15,
      align: 'right',
      scale: done || this._pick >= 0 ? 1 : 1 + 0.05 * Math.sin(t * 5),
    });
    // The six cards: the top rows, plus the one in flight.
    REACTIONS.forEach((r, i) => {
      if (this._sorted[r.id] != null || (this._move && this._move.id === r.id)) return;
      drawEqCard(ctx, c, r, cardRect(i), { sel: this._pick === i });
    });
    if (this._move) {
      const u = Math.min(1, this._move.t / MOVE_S);
      const e = 1 - (1 - u) * (1 - u) * (1 - u);
      const box = {
        x: this._move.from.x + (this._move.to.x - this._move.from.x) * e,
        y: this._move.from.y + (this._move.to.y - this._move.from.y) * e,
        w: this._move.to.w, h: this._move.to.h,
      };
      drawEqCard(ctx, c, rxById(this._move.id), box, {});
    }
    FAMILIES.forEach((f, i) => {
      const items = REACTIONS.filter((r) => this._sorted[r.id] === i);
      const live = items.length > 0 || (this._pick >= 0 && FAMILIES[i].id === REACTIONS[this._pick].fam);
      drawBin(ctx, c, f, i, items, { live });
    });
    if (this._found >= 0) {
      const p = popAt(this.clock - this._found, 0.2);
      if (p) pill(ctx, c, 'join \u00b7 split \u00b7 swap \u00b7 burn', 340, 462, { bg: c.good, size: 15, ...p });
    }
    drawKabir(ctx, c, 62, 494, 0.4, done ? 'proud' : 'think', t);
  }
}

function atomTotal(f) {
  return Object.values(countOf([{ f, n: 1 }])).reduce((a, b) => a + b, 0);
}
