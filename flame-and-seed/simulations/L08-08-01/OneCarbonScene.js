/**
 * OneCarbonScene - blk-l08-08-01-s02 (observe). One labelled carbon atom walks
 * the world: out of the diya's smoke into the air, into a moong leaf, through
 * Kabir's breath and back to the air, down to a shell and into rock, and up
 * through a volcano, a swamp fern, coal and a power station, home to the air
 * once more. Thirteen places, sixteen moves, and a score for visiting them all.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens    - the atom is a bright ball; one map, sizes not to scale; the
 *               moves run in a second each, the holds are the real times.
 *   1 Smoke   - the atom sits at the diya's flame. Move it to the air and read
 *               the molecule.
 *   2 Leaf    - the fast loop: leaf, sugar, seed, Kabir, breath. The readouts
 *               show each molecule and the time it is held.
 *   3 Sea     - the slow loop's first half: sea, shell, rock. The rock is held
 *               for a hundred million years.
 *   4 Deep    - the return: volcano, swamp fern, coal, the power station.
 *   5 Score   - every place is open. Visit them all; the score card fills.
 *
 * Canvas: the atom travelling the map, bubbles off the volcano, water moving:
 * all continuous. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, mix, rr, leader, sparkle } from '../shared/StoryKit.js';
import {
  MOVES, PLACES, SCORED, Journey, drawWorld, drawPlaceLabel,
  drawReadCard, drawScoreCard, molKind, drawMolIcon,
} from './OneCarbonKit.js';

const S_LENS = 0, S_SMOKE = 1, S_LEAF = 2, S_SEA = 3, S_DEEP = 4, S_SCORE = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SMOKE, dwellMs: null }],
  [{ idx: S_LEAF, dwellMs: null }],
  [{ idx: S_SEA, dwellMs: null }],
  [{ idx: S_DEEP, dwellMs: null }],
  [{ idx: S_SCORE, dwellMs: null }],
];

/** The move each beat's paragraph names, and the places it lights up. */
const BEAT_FOCUS = {
  [S_SMOKE]: { pick: 0, places: ['air'], hint: 'move it to the air' },
  [S_LEAF]: { pick: 1, places: ['leaf', 'sugar', 'seed', 'kabir', 'breath'], hint: 'move it into the leaf' },
  [S_SEA]: { pick: 6, places: ['sea', 'shell', 'rock'], hint: 'move it into the sea' },
  [S_DEEP]: { pick: 9, places: ['volcano', 'fern', 'coal', 'power'], hint: 'move it through the volcano' },
  [S_SCORE]: { pick: 3, places: SCORED, hint: 'visit every place' },
};

export class OneCarbonScene extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'One labelled carbon atom on a world map. Sixteen moves carry it from the smoke of a diya into the air, ' +
    'into a moong leaf, into sugar, a moong seed, Kabir and his breath, and back to the air; then into the sea, ' +
    'a shell and limestone on the seabed, back out through a volcano into the air; and into a swamp fern, coal ' +
    'and a power station, and back to the air once more. Each move shows the molecule the atom is in, the ' +
    'place, and the time it is held there, from one second to three hundred million years. A score card counts ' +
    'the places visited, out of thirteen.';

  static CONTROLS = [
    {
      type: 'select', id: 'move', label: 'Move the atom:', options: [
        { value: 'none', label: 'choose a move' },
        ...MOVES.map((m, i) => ({ value: String(i), label: `${PLACES[m.from].name} to ${PLACES[m.to].name}` })),
      ],
    },
    { type: 'button', id: 'again', label: 'Start again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._j = new Journey();
    this._pick = 'none';
    this._made = -1;
    this._labelAge = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill(); }, text: 'the atom: one bright ball', sub: 'drawn far bigger than life' },
      { icon: (g, x, y) => { rr(g, x - 16, y - 11, 32, 22, 5); g.fillStyle = c.s7; g.fill(); rr(g, x - 16, y - 2, 32, 11, 4); g.fillStyle = c.waste; g.fill(); }, text: 'one map, sizes not to scale', sub: 'verandah, garden, town, sea, rock' },
      { icon: (g, x, y, t) => { g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.fillStyle = c.s2; g.fill(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 6) * 9, y + Math.sin(t * 6) * 9); g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round'; g.stroke(); }, text: 'moves run 1.4 s each', sub: 'the holds are the real times' },
    ];
  }

  enter(stage) {
    this._j = new Journey();
    this._pick = 'none';
    this._labelAge = 0;
    this._made = -1;
  }

  isControlHidden(id) {
    return this.stage === S_LENS;
  }
  isControlDisabled(id) {
    return id === 'move' ? this._j.busy : false;
  }
  getControlValue(id) {
    return id === 'move' ? this._pick : undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'move' && value !== 'none' && MOVES[+value]) this._go(+value);
    else if (id === 'again') { this._j.reset(); this._pick = 'none'; this._made = -1; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._j.busy) return;
    const i = this._j.hit(p);
    if (i >= 0) this._go(i);
  }

  _go(i) {
    if (this._j.pick(i)) {
      this._pick = String(i);
      this._labelAge = 0;
    }
  }

  update(d) {
    if (this._j.step(d) === 'arrive') {
      this._labelAge = 0;
      this._made++;
      if (this._made === 1 && this._j.score === 1) this.celebrate(PLACES[this._j.at].x, PLACES[this._j.at].y - 40, 14);
    }
    if (this._j.score === SCORED.length && this._made >= 0) {
      const q = PLACES.air;
      if (!this._winned) { this._winned = true; this.celebrate(q.x, q.y, 30); }
    }
    if (this._j.score < SCORED.length) this._winned = false;
    this._labelAge += d;
  }

  busy() {
    return this._j.busy;
  }

  draw(ctx, c, t) {
    const f = BEAT_FOCUS[this.stage] ?? BEAT_FOCUS[S_SMOKE];
    drawWorld(ctx, c, { t, life: 1, valve: true, visited: this._j.visited, focus: f.places.length === 1 ? f.places[0] : null });
    if (this.stage === S_LENS) return;

    // RuBisCO taking the air in, on the beat that says so.
    if (this.stage === S_LEAF) {
      rr(ctx, 190, 150, 21, 16, 8);
      ctx.fillStyle = mix(c.s5, c.bgDeep, 0.15);
      ctx.fill();
      pill(ctx, c, 'RuBisCO', 262, 122, { bg: c.s5, size: 14 });
      leader(ctx, 250, 122, 200, 158, alpha(c.label, 0.4));
    }
    // The fast loop and the slow loop tags.
    if (this.stage === S_LEAF) pill(ctx, c, 'a few days, air to air', 400, 500, { bg: c.good, size: 15 });
    if (this.stage === S_SEA) pill(ctx, c, '100 million years in rock', 400, 500, { bg: c.s5, size: 15 });
    if (this.stage === S_DEEP) pill(ctx, c, '300 million years in coal', 400, 500, { bg: c.s7, size: 15 });
    if (this.stage < S_SCORE) {
      const p = popAt(this.age, 0.4);
      if (p) pill(ctx, c, f.hint, 400, 468, { bg: c.accent, size: 15, ...p });
    }

    // The molecule the atom is wearing, then the atom as its marked carbon.
    const at = this._j.move < 0 ? 'smoke' : (this._j.busy ? this._j.current.to : this._j.at);
    const m0 = this._j.move < 0 ? null : this._j.current;
    if (m0 && !this._j.busy) {
      const p0 = PLACES[at];
      drawMolIcon(ctx, c, molKind(m0.mol), p0.x, p0.y, 0.9, { mark: true });
    }
    this._j.draw(ctx, c, t);

    // The place chip on the atom.
    const lp = popAt(this._labelAge, 0.15);
    drawPlaceLabel(ctx, c, at, { pop: lp ? lp.scale : 1 });

    // The three readouts the dial names.
    const m = this._j.move < 0 ? null : this._j.current;
    drawReadCard(ctx, c, {
      mol: m ? m.mol : '',
      place: PLACES[at].name,
      hold: m ? m.hold : '',
      book: m ? m.book : '',
      fresh: lp ? true : false,
    });

    const got = drawScoreCard(ctx, c, this._j.visited, { fresh: this.stage === S_SCORE ? true : false });

    if (this.stage === S_SCORE && got < SCORED.length) {
      pill(ctx, c, `${f.hint}: ${got} of ${SCORED.length}`, 400, 500, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
    if (this._winned && this.stage === S_SCORE) {
      const q = popAt(this._labelAge, 0);
      if (q) pill(ctx, c, 'one atom, thirteen places', 400, 500, { bg: c.good, size: 15, ...q });
    }
    // The atom's sparkle trail while it travels.
    if (this._j.busy) {
      for (let i = 0; i < 3; i++) {
        sparkle(ctx, PLACES[this._j.current.from].x + 18 + i * 5, PLACES[this._j.current.from].y - 14 - i * 6, 3 - i * 0.6, alpha(c.warning, 0.7 - i * 0.2));
      }
    }
  }
}
