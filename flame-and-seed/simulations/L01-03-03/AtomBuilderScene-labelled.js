/**
 * AtomBuilderScene-labelled - blk-l01-03-03-s03 (explain). Count an atom.
 * The name follows the protons, the mass follows the protons and the neutrons
 * together, and the electrons turn out to weigh almost nothing.
 *
 * Beats (splitSteps counts 5):
 *   0 Name    - one is hydrogen, six carbon, eight oxygen, eleven sodium,
 *               twenty-six iron. The proton count is the name.
 *   2 Weight  - a neutron is a proton, near enough. An electron is one
 *               two-thousandth of either.
 *   3 Mass    - protons plus neutrons is the mass number.
 *   4 Isotopes- hydrogen with no neutron, with one, with two: the same element,
 *               three weights. Heavy hydrogen is the middle one.
 *   5 Two     - protons decide what an atom is; neutrons only decide how heavy.
 *
 * Canvas: the chosen atom on Ajji's slate with its shells turning, and the
 * beat's own count laid out on the bench below it. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, rr, mix, darken, font } from '../shared/StoryKit.js';
import {
  Atom, PICKED, PM, NM, EM, ballCol, drawAtom, drawSlate, drawReadout, countedRows, nameOf, symOf,
  nucleusR,
} from './AtomKit.js';

const S_NAME = 0, S_WEIGHT = 1, S_MASS = 2, S_ISOTOPE = 3, S_TWO = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_NAME, dwellMs: null }],
  [{ idx: S_WEIGHT, dwellMs: null }],
  [{ idx: S_MASS, dwellMs: null }],
  [{ idx: S_ISOTOPE, dwellMs: null }],
  [{ idx: S_TWO, dwellMs: null }],
];
/** `outer` is the radius the whole drawn atom, electron balls included, stays within. */
const ATOM = { x: 250, y: 176, r0: 58, dr: 27, er: 6, outer: 142 };
const SLATE = { x: 20, y: 26, w: 412, h: 342 };
const CARD = { x: 444, y: 56, w: 224 };
const CARDS = { x: 30, s: 116, gap: 12 };
const SHELF = 470;
/** Neutron counts of the atom the lesson means for each element it names. */
const USUAL = Object.fromEntries(PICKED.map((p) => [p.z, p.n]));
const BAR = { x0: 150, x1: 630, rows: [398, 426, 454] };

export class AtomBuilderSceneLabelled extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Counting the pieces of an atom. The name follows the number of protons: one is hydrogen, six carbon, eight oxygen, ' +
    'eleven sodium, twenty-six iron. A neutron weighs about as much as a proton, and an electron weighs about one ' +
    'two-thousandth of either, so the mass is nearly all protons and neutrons together. Hydrogen with no neutron, ' +
    'with one and with two are all still hydrogen: they are the same element at three different weights, which is what ' +
    'an isotope is.';

  static CONTROLS = [
    { type: 'select', id: 'element', label: 'Element:', options: PICKED.map((p) => ({ value: String(p.z), label: nameOf(p.z) })) },
    { type: 'button', id: 'n', label: 'Add a neutron' },
  ];

  constructor(container, config) {
    super(container, config);
    // Opens on hydrogen, the select's own first option, so the dropdown and
    // the canvas agree before the learner has touched either one.
    this._atom = new Atom(1, 0, 1);
    this._z = 1;
    this._dialled = false;
    this._foundAt = -1;      // clock when heavy hydrogen was first built
  }

  enter(stage) {
    if (stage === S_ISOTOPE) {
      this._atom.reset(1, 0, 1);
      this._foundAt = -1;
      return;
    }
    const n = USUAL[this._z] ?? Math.round(this._z * 1.5);
    this._atom.reset(this._z, n, this._z);
  }

  isControlHidden(id) {
    if (id === 'element') return this.stage === S_ISOTOPE;
    return this.stage === S_TWO;
  }

  getControlValue(id) { return id === 'element' ? String(this._z) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'element') {
      const z = Number(value);
      if (!PICKED.some((p) => p.z === z)) return;
      this._z = z;
      this._dialled = true;
      const n = USUAL[z];
      this._atom.reset(z, n, z);
    } else {
      if (this.stage === S_ISOTOPE && this._atom.n >= 3) return;   // hydrogen stops at three
      if (!this._atom.add('n', 1)) return;
      if (this.stage === S_ISOTOPE && this._atom.n === 1) {
        this._foundAt = this.clock;
        this.celebrate(CARD.x + CARD.w / 2, CARD.y + 62, 30);
      }
    }
    this.requestUiUpdate?.();
  }

  /** The five cards on the bench are the select, drawn where the hand can reach it. */
  pointerUp(p) {
    if (this.stage === S_ISOTOPE) return;
    const z = this._cardAt(p);
    if (z) this.onControlChange('element', String(z));
  }

  _cardAt(p) {
    for (let i = 0; i < PICKED.length; i++) {
      const x = CARDS.x + i * (CARDS.s + CARDS.gap);
      if (p.x >= x - 4 && p.x <= x + CARDS.s + 4 && p.y >= 394 && p.y <= 464) return PICKED[i].z;
    }
    return 0;
  }

  update(d) { this._atom.spin(d); }

  busy() { return this._atom.kick > 0; }

  draw(ctx, c, t) {
    const a = this._atom;
    drawWall(ctx, c);
    drawSlate(ctx, c, SLATE.x, SLATE.y, SLATE.w, SLATE.h);
    drawAtom(ctx, c, ATOM.x, ATOM.y, a, t, this._orbit(a));
    drawReadout(ctx, c, CARD.x, CARD.y, CARD.w, this._rows(c, a));
    drawShelf(ctx, c, 16, 664, SHELF);
    this._drawBand(ctx, c, t, a);
    this._drawLine(ctx, c, t);
  }

  /**
   * The first orbit always clears the nucleus. Iron's 56 nucleons pack wider
   * than a fixed radius, which drew the innermost electrons sitting on the
   * surface of the nucleus, so the radii follow the nucleus out. What that
   * costs is taken off the gaps between the shells instead, which keeps the
   * whole atom, electron balls included, inside `ATOM.outer`.
   */
  _orbit(a) {
    const r0 = Math.max(ATOM.r0, nucleusR(a.p, a.n) + 24);
    const gaps = Math.max(1, a.shells().length - 1);
    const dr = Math.min(ATOM.dr, (ATOM.outer - ATOM.er - r0) / gaps);
    return { r0, dr };
  }

  _rows(c, a) {
    return [{ k: 'name', v: a.name, size: 21 }, ...countedRows(a)];
  }

  /** The beat's own count, laid out on the bench under the slate. */
  _drawBand(ctx, c, t, a) {
    if (this.stage === S_NAME) this._bandNames(ctx, c);
    else if (this.stage === S_WEIGHT) this._bandWeights(ctx, c);
    else if (this.stage === S_MASS) this._bandSum(ctx, c, a);
    else if (this.stage === S_ISOTOPE) this._bandIsotopes(ctx, c, a);
    else this._bandTwo(ctx, c);
  }

  /** Beat 0: the five the lesson names, the chosen one standing on the pile. */
  _bandNames(ctx, c) {
    PICKED.forEach((p, i) => {
      const x = CARDS.x + i * (CARDS.s + CARDS.gap);
      const on = p.z === this._z;
      rr(ctx, x, 402, CARDS.s, 62, 10);
      ctx.fillStyle = darken(on ? c.accent : c.raised, 0.32);
      ctx.fill();
      rr(ctx, x, 398, CARDS.s, 62, 10);
      ctx.fillStyle = on ? c.accent : c.raised;
      ctx.fill();
      ctx.fillStyle = on ? c.bgDeep : c.label;
      ctx.font = font(c, 800, 30, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symOf(p.z), x + CARDS.s / 2, 420);
      ctx.fillStyle = on ? c.bgDeep : c.labelMuted;
      ctx.font = font(c, 800, 16);
      ctx.fillText(String(p.z), x + CARDS.s / 2, 450);
    });
  }

  /** Beat 1: a proton, a neutron, and an electron drawn to the same scale. */
  _bandWeights(ctx, c) {
    const rows = [
      ['proton', 'p', 1],
      ['neutron', 'n', NM / PM],
      ['electron', 'e', EM / PM],
    ];
    rows.forEach(([label, kind, rel], i) => {
      const y = BAR.rows[i];
      const col = ballCol(c, kind);
      const full = BAR.x1 - BAR.x0;
      ctx.fillStyle = c.labelMuted;
      ctx.font = font(c, 700, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 30, y);
      rr(ctx, BAR.x0, y - 9, full, 18, 9);
      ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.28);
      ctx.fill();
      const w = Math.max(4, full * rel);
      rr(ctx, BAR.x0, y - 9, w, 18, 9);
      ctx.fillStyle = col;
      ctx.fill();
      if (kind === 'e') {
        // The true bar is a quarter of a pixel. The floor keeps it on the
        // slate at all, so the row has to say the bar is not to scale.
        pill(ctx, c, `1 in ${PM}`, 660, y, { bg: c.warning, size: 14, align: 'right' });
        pill(ctx, c, 'bar: not to scale', 176, y, { bg: c.labelMuted, size: 13, align: 'left' });
      }
    });
  }

  /** Beat 2: the two heavy pieces added up, in front of the learner. */
  _bandSum(ctx, c, a) {
    const q = popAt(this.age, 0.3);
    const b = popAt(this.age, 0.9);
    pill(ctx, c, `${a.p} proton${a.p === 1 ? '' : 's'}`, 150, 425, { bg: c.s6, size: 15, ...(q ?? {}) });
    pill(ctx, c, '+', 258, 425, { bg: c.labelMuted, size: 15 });
    pill(ctx, c, `${a.n} neutron${a.n === 1 ? '' : 's'}`, 366, 425, { bg: mix(c.labelMuted, c.waste, 0.45), size: 15, ...(q ?? {}) });
    pill(ctx, c, '=', 466, 425, { bg: c.labelMuted, size: 15 });
    if (b) pill(ctx, c, String(a.mass), 566, 425, { bg: c.good, size: 26, display: true, ...b });
  }

  /** Beat 3: the same element three times over. */
  _bandIsotopes(ctx, c, a) {
    const k = a.n >= 2 ? 3 : 2;
    for (let i = 0; i < k; i++) {
      const n = i;
      const cx = 60 + (i + 0.5) * (560 / k);
      const heavy = n === 1;
      rr(ctx, cx - 88, 394, 176, 70, 10);
      ctx.fillStyle = darken(c.raised, 0.32);
      ctx.fill();
      rr(ctx, cx - 88, 390, 176, 70, 10);
      ctx.fillStyle = c.raised;
      ctx.fill();
      if (heavy) {
        rr(ctx, cx - 88, 390, 176, 70, 10);
        ctx.strokeStyle = c.warning;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      rr(ctx, cx - 73, 407, 38, 38, 19);
      ctx.fillStyle = c.s6;
      ctx.fill();
      ctx.fillStyle = c.bgDeep;
      ctx.font = font(c, 800, 20, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', cx - 54, 426);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.fillText('hydrogen', cx + 30, 410);
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 24, true);
      ctx.fillText(String(1 + n), cx + 30, 440);
      for (let j = 0; j < n; j++) {
        ctx.beginPath();
        ctx.arc(cx + 4 + j * 16, 425, 5, 0, Math.PI * 2);
        ctx.fillStyle = mix(c.labelMuted, c.waste, 0.45);
        ctx.fill();
      }
    }
  }

  /** Beat 4: the two counts, and the job each one does. */
  _bandTwo(ctx, c) {
    const q = popAt(this.age, 0.3), q2 = popAt(this.age, 0.9);
    if (q) pill(ctx, c, 'name: protons', 210, 425, { bg: c.s6, size: 16, ...q });
    if (q2) pill(ctx, c, 'weight: neutrons', 480, 425, { bg: c.labelMuted, size: 16, ...q2 });
  }

  _drawLine(ctx, c, t) {
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    let text, bg, pop = null;
    if (this.stage === S_NAME) {
      text = this._dialled ? 'that one is the name' : 'pick an element';
      bg = this._dialled ? c.good : c.accent;
    } else if (this.stage === S_WEIGHT) { text = 'the electron is a hair'; bg = c.warning; }
    else if (this.stage === S_MASS) { text = 'nearly all of it'; bg = c.labelMuted; }
    else if (this.stage === S_ISOTOPE) {
      text = this._atom.n === 0 ? 'add a neutron' : this._atom.n === 1 ? 'heavy hydrogen' : 'still hydrogen';
      bg = this._atom.n === 0 ? c.accent : c.good;
    } else { text = 'two counts, two jobs'; bg = c.good; }
    if (this._foundAt >= 0) {
      const q = popAt(this.clock - this._foundAt, 0);
      if (q) pop = q;
    }
    pill(ctx, c, text, 340, 500, { bg, size: 15, ...(pop ?? (bg === c.accent ? pulse : {})) });
  }
}

