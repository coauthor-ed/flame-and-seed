/**
 * OneCarbonScene-labelled - blk-l08-08-01-s03 (explain). The same atom on the
 * same map, but now it runs the two loops of the cycle on their own: the fast
 * loop through leaves and breath, and the slow loop through shells and coal.
 * Each stop names the molecule, the lesson the move comes from, and the time
 * the carbon is held there.
 *
 * Beats (splitSteps counts 5):
 *   0 One atom - the same atom, standing in the air. Nothing is made, nothing
 *                is lost: it only changes its molecules.
 *   1 Fast     - air, leaf, sugar, seed, Kabir, breath, air. A few days.
 *   2 Slow     - air, sea, shell, rock, volcano, air; and air, fern, coal, the
 *                power station, air. A hundred and three hundred million years.
 *   3 Cycle    - all three passes together: that is the carbon cycle.
 *   4 Round    - it goes round again, and again: same atom, every time.
 *
 * Canvas: the atom moving the map and the molecule it is wearing; labels are
 * chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, alpha, leader } from '../shared/StoryKit.js';
import {
  PLACES, Cycle, drawWorld, drawMarkedAtom, drawPlaceLabel,
  drawReadCard, drawMolIcon, molKind,
} from './OneCarbonKit.js';

const S_ATOM = 0, S_FAST = 1, S_SLOW = 2, S_CYCLE = 3, S_ROUND = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_ATOM, dwellMs: null }],
  [{ idx: S_FAST, dwellMs: null }],
  [{ idx: S_SLOW, dwellMs: null }],
  [{ idx: S_CYCLE, dwellMs: null }],
  [{ idx: S_ROUND, dwellMs: null }],
];

/** Which passes each beat runs, how long a stop takes, and how many rounds. */
const PLAN = {
  [S_ATOM]: { plan: [], stepS: 1.1, rounds: 1 },
  [S_FAST]: { plan: ['fast'], stepS: 1.0, rounds: 1 },
  [S_SLOW]: { plan: ['slowA', 'slowB'], stepS: 0.72, rounds: 1 },
  [S_CYCLE]: { plan: ['fast', 'slowA', 'slowB'], stepS: 0.44, rounds: 1 },
  [S_ROUND]: { plan: ['fast', 'slowA', 'slowB'], stepS: 0.32, rounds: 1 },
};

export class OneCarbonSceneLabelled extends StoryScene {
  static CONTINUOUS = false;          // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'The same carbon atom runs the carbon cycle. The fast loop: carbon dioxide in the air is taken by a leaf and ' +
    'made into glucose, stored as starch in a moong seed, eaten by Kabir and cut to glucose, and breathed out ' +
    'again as carbon dioxide - a few days from air to air. The slow loop: carbon dioxide dissolves in the sea, ' +
    'a shellfish builds it into calcium carbonate, the shell sinks and becomes limestone held for a hundred ' +
    'million years until a volcano returns the carbon; or a swamp fern is buried and becomes coal held for ' +
    'three hundred million years until a power station burns it. Each stop shows the molecule, the lesson the ' +
    'move comes from, and the time the carbon is held there.';

  static CONTROLS = [
    { type: 'button', id: 'again', label: 'Run the loop again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._cy = new Cycle([], 1.1, 1);
    this._rounds = 0;
    this._arrived = 0;
  }

  enter(stage) {
    const p = PLAN[stage];
    this._cy = new Cycle(p.plan, p.stepS, p.rounds);
    this._rounds = 0;
    this._arrived = 0;
    this._labelAge = 0;
    this._popped = -1;
  }

  isControlHidden(id) { return this.stage === S_ATOM; }
  isControlDisabled() { return this._cy.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'again') {
      const p = PLAN[this.stage];
      this._cy = new Cycle(p.plan, p.stepS, p.rounds);
      this._rounds = 0;
      this._arrived = 0;
      this._labelAge = 0;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._cy.step(d) === 'round') this._rounds += 1;
    this._labelAge += d;
    if (!this._cy.busy && this._cy.u >= 1 && this._popped !== this._cy.i) {
      this._popped = this._cy.i;
      this._arrived += 1;
      const q = PLACES[this._cy.at];
      if (this._arrived === 1) this.celebrate(q.x, q.y - 30, 12);
    }
    if (this.stage === S_ROUND && this._cy.done && !this._winned) {
      this._winned = true;
      this.celebrate(PLACES.air.x, PLACES.air.y, 30);
    }
    if (!(this.stage === S_ROUND && this._cy.done)) this._winned = false;
  }

  busy() { return this._cy.busy; }

  draw(ctx, c, t) {
    const s = this._cy.stop;
    const at = this._cy.at;
    drawWorld(ctx, c, { t, life: 1, valve: true, focus: PLAN[this.stage].plan.length ? at : null });

    if (s) {
      // The molecule the atom is wearing, then the atom itself as its marked carbon.
      if (!this._cy.busy) {
        const q = PLACES[at];
        drawMolIcon(ctx, c, molKind(s.mol), q.x, q.y, 0.9, { mark: true });
      }
      this._cy.draw(ctx, c, t);
    } else {
      const q = PLACES.air;
      drawMarkedAtom(ctx, c, q.x, q.y, t, { r: 15 });
    }

    if (this.stage === S_ATOM) {
      pill(ctx, c, 'the same atom', 250, 116, { bg: c.warning, size: 15 });
      pill(ctx, c, '13 places, 5 molecules', 250, 152, { bg: c.accent, size: 15 });
      return;
    }

    // The readouts: molecule, place, time held, and the lesson it comes from.
    const lp = popAt(this._labelAge, 0.12);
    drawReadCard(ctx, c, {
      mol: s ? s.mol : '',
      place: PLACES[s ? s.to : at].name,
      hold: s ? s.hold : '',
      book: s ? s.book : '',
      fresh: lp ? true : false,
    });
    drawPlaceLabel(ctx, c, at, { pop: lp ? lp.scale : 1 });

    // The loop tags, chained by measured width so they never collide: the time
    // each pass holds the carbon.
    const tags = {
      fast: { text: 'a few days', col: c.good },
      slowA: { text: '100 million years', col: c.s5 },
      slowB: { text: '300 million years', col: c.s7 },
    };
    let cx = 30;
    PLAN[this.stage].plan.forEach((key, i) => {
      const p = popAt(this.age, 0.3 + i * 0.25);
      if (!p) return;
      cx += pill(ctx, c, tags[key].text, cx, 462, { bg: tags[key].col, size: 15, align: 'left', ...p }).w + 10;
    });

    if (this.stage === S_CYCLE) {
      const p = popAt(this.age, 0.6);
      if (p) pill(ctx, c, 'that is the carbon cycle', 150, 426, { bg: c.accent, size: 15, ...p });
    }
    if (this.stage === S_ROUND && this._cy.done) {
      const q = popAt(this._labelAge, 0.1);
      if (q) pill(ctx, c, 'and round again', 400, 500, { bg: c.good, size: 15, ...q });
    }
    if (this._cy.busy && s) {
      const from = PLACES[s.from], to = PLACES[s.to];
      leader(ctx, to.x, to.y, from.x, from.y, alpha(c.accent, 0.35));
    }
  }
}
