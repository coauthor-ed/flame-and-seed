/**
 * FollowTheElectronsScene - blk-l05-06-02-s02 (observe). Watch a carrier dock
 * beside a carbon of the glucose chain, take a pair of electrons and a hydrogen
 * ion, and leave; read the carbon's score before and after. Then follow the
 * carrier down the Hill, and try to make it drop its electrons into water, into
 * oxygen, and onto one step of the staircase.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - carbons wear their III.3 scores; electrons are blue dots; the
 *              carrier is a real molecule drawn as a bucket; time slowed 1e12.
 *   1 Strip  - pick a carbon, then watch the strip: 0 -> +2 on its plate, and
 *              the bucket comes away full.
 *   2 Follow - the Hill appears in full: carbon high, the carrier a short step
 *              lower, oxygen far below with the staircase between.
 *   3 Try    - three takers. Water is not a better puller, oxygen is but the
 *              cell will not let them meet, and a step of the staircase takes
 *              them. The step is the find.
 *
 * Canvas: the electrons flying into the ring, the carrier walking the Hill and
 * the pair falling to a taker are continuous motion, so the board is a drawn
 * cell rather than a table of cards. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, alpha, W, drawShelf, drawClockIcon } from '../shared/StoryKit.js';
import {
  G, L, PULL, NADH_ABOVE_O2, CARBONS, chainPt, drawRoom, drawChain, drawScore,
  drawBucket, drawHill, hillTrack, stairHit, drawElectron, drawProton,
  Strip, Try, TRIES, TRIES_ORDER, chipRow, hintPill, HILL_X,
} from './ElectronKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];
const S_LENS = 0, S_STRIP = 1, S_FOLLOW = 2, S_TRY = 3;

// the parked carrier on the Hill, and the ring the electrons leave from
const PARK = { x: HILL_X.nadh, y: hillTrack().y(HILL_X.nadh) - 32, s: 0.95 };
const RING = { x: PARK.x + 26 * PARK.s, y: PARK.y - 24 * PARK.s, r: 15 * PARK.s };
const SHORT = { water: 'water', oxygen: 'oxygen', step: 'one step' };
const RESULT = { water: 'water: they stay', oxygen: 'oxygen: no', step: 'one step: yes' };
const TAKERS = {
  water: { x: HILL_X.water, y: hillTrack().y(HILL_X.water) - 8 },
  oxygen: { x: HILL_X.oxygen, y: hillTrack().y(HILL_X.oxygen) - 8 },
};

export class FollowTheElectronsScene extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A glucose chain of six carbons, each wearing its oxidation number. A carrier drawn as a bucket with a nucleotide ' +
    'handle docks beside one carbon, takes two electrons and a hydrogen ion, and leaves; that carbon\'s score goes from ' +
    '0 to plus 2, so it has been oxidised. Below, a Hill drawn to scale in volts: glucose\'s carbon sits high, the ' +
    'full carrier about 0.1 volt lower, and oxygen about 1.1 volts below that with a staircase of five rungs between. ' +
    'Try the pair into water and they stay in the bucket; try them into oxygen and the cell will not let them meet; ' +
    'try one step of the staircase and they go down it.';

  static CONTROLS = [
    {
      type: 'select', id: 'carbon', label: 'Watch this carbon:',
      options: CARBONS.map((k, i) => ({ value: String(i), label: `${k.id} ${G.dot} ${k.ox > 0 ? '+' : k.ox < 0 ? G.minus : ''}${Math.abs(k.ox)}` })),
    },
    { type: 'button', id: 'strip', label: 'Watch the strip' },
    { type: 'button', id: 'follow', label: 'Follow the carrier' },
    { type: 'button', id: 'water', label: 'Into water' },
    { type: 'button', id: 'oxygen', label: 'Into oxygen' },
    { type: 'button', id: 'step', label: 'Down one step' },
  ];

  constructor(container, config) {
    super(container, config);
    this._s = new Strip();
    this._try = new Try();
    this._tries = {};            // which takers have been tried
    this._followed = false;       // the learner has watched the walk down
    this._scoreAge = -1;          // drives the pop on the score plate
    this._verdictAge = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2);
          g.fillStyle = c.waste; g.fill();
          g.beginPath(); g.arc(x, y - 1, 6, 0, Math.PI * 2);
          g.fillStyle = c.s6; g.fill();
        },
        text: 'carbons wear their scores', sub: 'bookkeeping, not real charge',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 6, y, 7, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x + 9, y + 6, 7, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
        },
        text: 'electrons drawn as blue dots', sub: 'which they are not',
      },
      {
        icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t),
        text: 'the carrier is a real molecule',
        sub: 'drawn as a bucket; time slowed a trillion times',
      },
    ];
  }

  enter(stage) {
    this._s = new Strip();
    this._try.reset();
    this._tries = {};
    this._followed = false;
    this._scoreAge = -1;
    this._verdictAge = -1;
    this.mode = '';
    // A beat reached directly has to read on its own: the follow and try beats
    // open with the carrier already parked on the Hill.
    if (stage === S_FOLLOW || stage === S_TRY) {
      this._s.reset();
      this._s.jumpToParked();
      this._scoreAge = 0;
    }
  }

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    // The carbon is the learner's to choose only on the strip beat. After that,
    // picking one calls Strip.pick(), which resets the carrier off the Hill and
    // throws away the reading the follow beat is built on.
    if (id === 'carbon') return st !== S_STRIP;
    if (id === 'strip') return st !== S_STRIP;
    if (id === 'follow') return st !== S_FOLLOW;
    if (id === 'water' || id === 'oxygen' || id === 'step') return st !== S_TRY;
    return false;
  }

  isControlDisabled() { return this._s.busy || this._try.busy; }

  getControlValue(id) { return id === 'carbon' ? String(this._s.watch) : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'carbon') {
      const k = +value;
      if (CARBONS[k] && this._s.pick(k)) this._scoreAge = -1;
    } else if (id === 'strip' || id === 'follow') {
      this._s.run();
      this._scoreAge = -1;
      this._verdictAge = -1;
    } else if (id === 'water' || id === 'oxygen' || id === 'step') {
      this._try.start(id, 0);
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_TRY || this._try.busy || !this._s.full) return;
    if (Math.hypot(p.x - TAKERS.water.x, p.y - TAKERS.water.y) < 40) this._try.start('water');
    else if (Math.hypot(p.x - TAKERS.oxygen.x, p.y - TAKERS.oxygen.y) < 46) this._try.start('oxygen');
    else {
      const rung = stairHit(p);
      if (rung >= 0) this._try.start('step', rung);
      else return;
    }
    this._verdictAge = -1;
    this.requestUiUpdate?.();
  }

  busy() { return this._s.busy || this._try.busy; }

  update(d) {
    const ended = this._s.step(d);
    if (ended === 'score') {
      this._scoreAge = 0;
      this.celebrate(chainPt(this._s.watch).x, 62, 10);
      this.requestUiUpdate?.();
    }
    if (ended === 'walk') this._followed = true;
    if (this._scoreAge >= 0 && this._scoreAge < 0.9) this._scoreAge += d;
    const ev = this._try.step(d);
    if (ev === 'out') {
      this._tries[this._try.which] = true;
      this._verdictAge = 0;
      if (this._try.out === 'go') this.celebrate(RING.x + 60, RING.y + 90, 28);
      this.requestUiUpdate?.();
    } else if (ev === 'back') this._verdictAge = 0;
    if (this._verdictAge >= 0 && this._verdictAge < 1.2) this._verdictAge += d;
  }

  draw(ctx, c, t) {
    const s = this._s, st = this.stage;
    drawRoom(ctx, c, t);
    if (st === S_LENS) return;

    // -- the Hill: the room's landscape, with the long fall picked out once the
    //    carrier is full
    const lit = st === S_TRY && this._try.phase === 3 && this._try.rung >= 0 ? this._try.rung : -1;
    drawHill(ctx, c, {
      t,
      big: s.full,
      nadhThing: !s.onHill,
      nadhTag: s.onHill ? false : (s.full ? 'NADH' : 'NAD+'),
      nadhN: s.full ? 2 : 0,
      lit,
      live: st === S_TRY
        ? { water: this._tries.water ? 'try' : 0, oxygen: this._tries.oxygen ? 'bad' : 0 }
        : (s.full ? { nadh: 'good' } : null),
    });

    // -- the sugar on its shelf, and the score plate on the watched carbon
    drawShelf(ctx, c, 18, 392, 172);
    pill(ctx, c, 'glucose', 60, 150, { bg: c.s2, size: 14 });
    const p = chainPt(s.watch);
    const hot = s.busy && !s.full ? 1 : 0;
    drawChain(ctx, c, { t, watch: s.watch, hot });
    const pop = this._scoreAge >= 0 ? popAt(this._scoreAge, 0) : null;
    drawScore(ctx, c, p.x, L.plate.y, s.score, { bg: s.done ? c.s6 : c.labelMuted, pop });
    pill(ctx, c, CARBONS[s.watch].id, p.x + 58, L.plate.y, { bg: c.labelMuted, size: 14 });
    leader(ctx, p.x, L.plate.y + 19, p.x, p.y - L.chainR - 4, alpha(c.accent, 0.75));

    // -- the carrier
    if (s.onHill) {
      const inRing = this._try.pairOut ? 0 : 2;
      drawBucket(ctx, c, s.x, s.y, PARK.s, t, {
        n: inRing, label: false, charge: false, bob: !s.busy, mood: 'happy',
      });
      pill(ctx, c, 'NADH', PARK.x - 68, PARK.y + 8, { bg: c.s4, size: 15 });
      leader(ctx, PARK.x - 40, PARK.y + 8, PARK.x - 22, PARK.y, alpha(c.s4, 0.8));
    } else {
      drawBucket(ctx, c, s.x, s.y, 1, t, {
        n: s.n, proton: s.proton, label: false, bob: !s.busy,
        mood: s.full ? 'happy' : 'flat',
      });
    }

    // -- the pair in flight, into the ring and out to a taker
    this._drawFlight(ctx, c, t, p);
    this._drawTry(ctx, c, t);

    // -- the record
    this._drawRecord(ctx, c, t);

    if (st >= S_FOLLOW && s.full) {
      // The two volt pills label the two stretches, not the stations: the small
      // one sits over the carbon -> carrier gap, above the land, on a leader.
      const gapX = (HILL_X.carbon + HILL_X.nadh) / 2;
      pill(ctx, c, '0.08 V', gapX, 250, { bg: c.labelMuted, size: 14 });
      leader(ctx, gapX, 262, gapX, hillTrack().y(gapX) - 6, alpha(c.labelMuted, 0.8));
      pill(ctx, c, `${NADH_ABOVE_O2.toFixed(2)} V to go`, 494, hillTrack().y(494) - 36, { bg: c.s1, size: 15 });
    }
    if (st === S_STRIP) this._stripChips(ctx, c, t, s);
    if (st === S_FOLLOW) this._followChips(ctx, c, t, s);
    if (st === S_TRY) this._tryChips(ctx, c, t, s);
  }

  /** The two electrons and the hydrogen ion crossing to the ring. */
  _drawFlight(ctx, c, t, p) {
    const s = this._s;
    if (!s.docked || s.done) return;
    const ring = { x: s.x + 26, y: s.y - 24 };
    const take = s.takeU, pu = s.protonU;
    const from = { x: p.x + L.chainR + 4, y: p.y + 2 };
    for (let i = 0; i < 2; i++) {
      const u = Math.max(0, Math.min(1, take * 1.7 - i * 0.3));
      if (u <= 0) continue;
      const e = 0.5 - 0.5 * Math.cos(Math.PI * u);
      drawElectron(ctx, c, from.x + (ring.x - 6 + i * 12 - from.x) * e,
        from.y + (ring.y - from.y) * e - Math.sin(u * Math.PI) * 26, 7, t);
    }
    if (pu > 0 && pu < 1) {
      const e = 0.5 - 0.5 * Math.cos(Math.PI * pu);
      drawProton(ctx, c, from.x + (ring.x - from.x) * e, from.y + (ring.y + 11 - from.y) * e, 6);
    }
  }

  /** The pair out of the ring, heading for whichever taker was tried. */
  _drawTry(ctx, c, t) {
    const tr = this._try;
    if (!tr.which || tr.phase === 0) return;
    const target = tr.which === 'water' ? TAKERS.water
      : tr.which === 'oxygen' ? TAKERS.oxygen
        : { x: HILL_X.stair0 + (HILL_X.stairN - HILL_X.stair0) * ((tr.rung + 0.5) / 5), y: hillTrack().y(HILL_X.stair0) - 30 };
    for (let i = 0; i < 2; i++) {
      const e = tr.u;
      const x = RING.x + (target.x - RING.x) * e + (i - 0.5) * 13 * (1 - e * 0.3);
      const y = RING.y + (target.y - RING.y) * e - Math.sin(e * Math.PI) * 20 * (tr.out === 'bounce' ? -1 : 1);
      drawElectron(ctx, c, x, y, 6.5, t);
    }
  }

  /** The running record: the bucket's state, and the carbon's score either side. */
  _drawRecord(ctx, c, t) {
    const s = this._s;
    if (this.stage === S_TRY) return;             // beat 3's row is the three results
    const items = [];
    if (s.full) items.push({ text: 'NADH: 2 electrons', bg: c.s4 });
    else items.push({ text: 'NAD+: empty bucket', bg: c.s5 });
    const id = CARBONS[s.watch].id;
    items.push({ text: `${id}: ${CARBONS[s.watch].ox > 0 ? '+' : CARBONS[s.watch].ox < 0 ? G.minus : ''}${Math.abs(CARBONS[s.watch].ox)}`, bg: c.labelMuted });
    if (s.done) items.push({ text: `${id}: +${s.score}`, bg: c.s6, pop: this._scoreAge >= 0 ? popAt(this._scoreAge, 0.1) : null });
    chipRow(ctx, c, 200, L.recY, items, { size: 14 });
  }

  _stripChips(ctx, c, t, s) {
    if (s.busy) return;
    if (s.done) {
      const p = popAt(this._scoreAge, 0.15);
      if (p) pill(ctx, c, 'score up: oxidised', W / 2, L.hintY, { bg: c.good, size: 16, display: true, ...p });
      return;
    }
    hintPill(ctx, c, 'watch the strip', W / 2, L.hintY, t);
  }

  _followChips(ctx, c, t, s) {
    if (s.busy) return;
    if (!this._followed) {
      hintPill(ctx, c, 'follow the carrier', W / 2, L.hintY, t);
      return;
    }
    const p = popAt(this.age, 0.2);
    if (p) pill(ctx, c, 'a bare step down: the big fall is still to come', W / 2, L.hintY, { bg: c.s1, size: 15, ...p });
  }

  _tryChips(ctx, c, t, s) {
    if (this._try.busy) return;
    if (!this._s.full) {
      hintPill(ctx, c, 'strip a carbon first', W / 2, L.hintY, t);
      return;
    }
    const spec = TRIES[this._try.which];
    if (this._try.phase === 3 && spec) {
      const p = popAt(this._verdictAge >= 0 ? this._verdictAge : this.age, 0.05);
      const bg = spec.tone === 'good' ? c.good : spec.tone === 'bad' ? c.bad : c.labelMuted;
      pill(ctx, c, spec.verdict, W / 2, L.hintY, { bg, size: 15, ...(p || {}) });
    } else {
      hintPill(ctx, c, 'try water, oxygen, a step', W / 2, L.hintY, t);
    }
    // the record: the three takers, marked as they are tried
    const items = TRIES_ORDER.map((k) => {
      const tried = !!this._tries[k];
      return { text: tried ? RESULT[k] : SHORT[k], bg: tried ? TRIES[k].tone === 'good' ? c.good : TRIES[k].tone === 'bad' ? c.bad : c.labelMuted : c.labelMuted };
    });
    chipRow(ctx, c, 30, L.recY, items, { size: 14 });
  }
}
