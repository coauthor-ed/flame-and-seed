/**
 * PullerStaircaseScene - blk-l05-07-03-s02 (observe). The detective's bench:
 * four protein pullers stand in the inner wall of a mitochondrion with their
 * strengths hidden. Measure each one with Ajji's voltmeter, put them in order
 * from weakest to strongest, then feed one NADH and watch the pair of electrons
 * hop down the line, pumping hydrogen ions across the wall on the way. Finally
 * feed the other kind of full carrier and watch where it joins.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens   - the four blocks, the hidden strengths, the volts of each hop.
 *   1 Order  - measure all four pullers, then order them weak to strong. The
 *              line straightens and the weakest end is found: confetti.
 *   2 Feed   - NADH at the weak end, oxygen at the strong end, one pair walks
 *              the whole line; the volts of every hop go into the record.
 *   3 Wall   - the same run with the wall watched: ions cross at three of the
 *              four, ten of them, and the learner counts them.
 *   4 Other  - the second kind of full carrier, which joins one block along
 *              and so lifts fewer ions for the same pair.
 *
 * Canvas: the ladder descending, the pair hopping block to block and the ions
 * crossing the wall are all continuous motion, so this is the drawn bench and
 * not a table of cards. Every label is a chip.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, pill, popAt, drawWall, drawClockIcon, lighten } from '../shared/StoryKit.js';
import {
  L, G, BLOCKS, BLOCK_BY_ID, ORDER_RIGHT, ORDER_SCRAMBLE, Run, buildStations,
  blockPlaces, drawWall as drawMembrane, drawBlock, drawLadder, drawMobile, drawOxygenAt,
  drawWater, drawIons, drawRec, drawVoltmeter, drawProbe, drawBucket, drawElectron,
  rungY, fmtVolts, IONS_OTHER, O2_X, O2_V, NADH_V,
} from './PullerKit.js';

const S_LENS = 0, S_ORDER = 1, S_FEED = 2, S_WALL = 3, S_OTHER = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ORDER, dwellMs: null }],
  [{ idx: S_FEED, dwellMs: null }],
  [{ idx: S_WALL, dwellMs: null }],
  [{ idx: S_OTHER, dwellMs: null }],
];

const PLACES = ['weak end', 'second', 'third', 'strong end'];
const PICK_NAMES = ['the violet puller', 'the yellow puller', 'the green puller', 'the orange puller'];
const V_KEY = { b1: 's5', b2: 's2', b3: 's3', b4: 's8' };

export class PullerStaircaseScene extends StoryScene {
  static CONTINUOUS = false;      // every run is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Four protein pullers stand in the wall of a mitochondrion with their strength hidden. Measuring all four with a ' +
    'voltmeter gives minus 0.22, minus 0.05, 0.22 and 0.50 volts, and ordering them weakest to strongest straightens ' +
    'the line. Feeding one NADH then sends a pair of electrons from the weak end to oxygen, in six hops that add up to ' +
    '1.14 volts, and three of the four pullers push ten hydrogen ions across the wall on the way. The other kind of full ' +
    'carrier joins one block further along, so the same pair lifts only six ions.';

  static CONTROLS = [
    { type: 'select', id: 'probe', label: 'Measure:', options: PICK_NAMES.map((n, i) => ({ value: BLOCKS[i].id, label: n })) },
    { type: 'select', id: 'from', label: 'Take this puller:', options: PICK_NAMES.map((n, i) => ({ value: BLOCKS[i].id, label: n })) },
    { type: 'select', id: 'to', label: 'Put it at:', options: PLACES.map((n, i) => ({ value: String(i), label: n })) },
    { type: 'button', id: 'swap', label: 'Swap them' },
    { type: 'button', id: 'feed', label: 'Feed one NADH' },
    { type: 'button', id: 'other', label: 'Feed the other carrier' },
    { type: 'select', id: 'count', label: 'Ions that crossed:', options: ['4', '6', '8', '10'].map((v) => ({ value: v, label: v })) },
  ];

  constructor(container, config) {
    super(container, config);
    this._fresh();
  }

  _fresh() {
    this._order = ORDER_SCRAMBLE.slice();
    this._probed = {};                 // block id -> true once measured
    this._from = BLOCKS[0].id;
    this._lift = -1;                   // the block picked up on the canvas, or -1
    this._run = new Run();
    this._celebrated = false;          // the line came out right once
    this._done = -1;                   // a capped 1 s timer, for the water chip's pop
    this._counted = -1;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => { rr2(g, x - 15, y - 11, 12, 22, 4); g.fillStyle = c.s5; g.fill(); rr2(g, x + 3, y - 11, 12, 22, 4); g.fillStyle = c.s3; g.fill(); },
        text: 'four blocks, 100 million times', sub: 'one half of a cell wall',
      },
      {
        icon: (g, x, y, t) => drawClockIcon(g, c, x, y, t),
        text: 'pulls hidden until measured', sub: 'the voltmeter is Ajji\'s',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 6, y - 3, 5, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x + 7, y + 4, 5, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
        },
        text: 'electrons are dots; they are not', sub: 'ions are small + signs',
      },
    ];
  }

  enter(stage) {
    this._fresh();
    // A beat reached directly has to read on its own: the later beats open with
    // the line already ordered and measured.
    if (stage >= S_FEED) {
      this._order = ORDER_RIGHT.slice();
      for (const b of BLOCKS) this._probed[b.id] = true;
    }
    this._run = new Run({ world: 'real', carrier: stage === S_OTHER ? 'other' : 'nadh', order: this._order });
  }

  get _sorted() {
    return this._order.every((id, i) => i === 0 || BLOCK_BY_ID[this._order[i - 1]].v < BLOCK_BY_ID[id].v);
  }
  get _allProbed() { return BLOCKS.every((b) => this._probed[b.id]); }

  // -- controls -------------------------------------------------------------

  isControlHidden(id) {
    const st = this.stage;
    if (st === S_LENS) return true;
    if (id === 'probe') return st !== S_ORDER;
    if (id === 'from' || id === 'to' || id === 'swap') return st !== S_ORDER || !this._allProbed;
    if (id === 'feed') return st < S_FEED || st > S_WALL;
    if (id === 'other') return st !== S_OTHER;
    if (id === 'count') return st !== S_WALL || !this._run.done || this._counted >= 0;
    return true;
  }
  isControlDisabled(id) {
    if (this._run.busy) return true;
    if (id === 'swap') return !this._allProbed;
    if (id === 'feed' || id === 'other') return !this._sorted;
    if (id === 'count') return !this._run.done;
    return false;
  }
  getControlValue(id) {
    if (id === 'probe') return BLOCKS[0].id;
    if (id === 'from') return this._from;
    if (id === 'to') return '0';
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'probe') this._probe(value);
    else if (id === 'from') { this._from = value; this._lift = -1; }
    else if (id === 'to') this._to = Number(value);
    else if (id === 'swap') this._swap(this._from, this._to ?? 0);
    else if (id === 'feed') this._feed('nadh');
    else if (id === 'other') this._feed('other');
    else if (id === 'count') { this._counted = Number(value); if (this._counted === 10) this.celebrate(W / 2, 300, 26); }
    this.requestUiUpdate?.();
  }

  _probe(id) {
    this._probed[id] = true;
    this._from = id;
  }

  /** Move the block the learner picked to the given place in the line. */
  _swap(id, place) {
    const at = this._order.indexOf(id);
    if (at < 0) return false;
    const other = this._order[place];
    if (at === place) return false;
    this._order[at] = other;
    this._order[place] = id;
    this._rebuild();
    return true;
  }

  _rebuild() {
    const carrier = this.stage === S_OTHER ? 'other' : 'nadh';
    const keep = { pile: this._run.pile, water: this._run.water };
    this._run = new Run({ world: 'real', carrier, order: this._order });
    this._run.pile = keep.pile;
    this._run.water = keep.water;
  }

  _feed(carrier) {
    if (this._run.busy) return;
    this._run = new Run({ world: 'real', carrier, order: this._order });
    this._run.start();
    this._done = -1;
    this._counted = -1;
  }

  // -- pointer --------------------------------------------------------------

  pointerDown(p) {
    if (this.stage !== S_ORDER || this._run.busy) return;
    const hit = this._blockAt(p);
    if (!hit) return;
    if (!this._allProbed) { this._probe(hit); this.requestUiUpdate?.(); return; }
    if (this._lift < 0) { this._lift = this._order.indexOf(hit); this._from = hit; this.requestUiUpdate?.(); return; }
    const from = this._lift;
    this._lift = -1;
    this._swap(hit, from);
    this.requestUiUpdate?.();
  }

  _blockAt(p) {
    for (const b of blockPlaces({ order: this._order })) {
      if (Math.abs(p.x - b.x) < L.blockW / 2 + 8 && Math.abs(p.y - L.blockY) < L.blockH / 2 + 14) return b.id;
    }
    return null;
  }

  // -- frame ----------------------------------------------------------------

  update(d) {
    const ev = this._run.step(d);
    if (this.stage === S_ORDER && this._sorted && this._allProbed && !this._celebrated) {
      this._celebrated = true;
      this.celebrate(W / 2, 250, 30);
      this.requestUiUpdate?.();
    }
    if (ev === 'hop' && this._run.used > 0) this.requestUiUpdate?.();
    if (ev === 'water') {
      this._done = 0;
      this.celebrate(O2_X - 10, rungY(O2_V) - 40, 30);
      this.requestUiUpdate?.();
    }
    if (ev === 'stuck') { this._done = 0; this.requestUiUpdate?.(); }
    if (this._done >= 0 && this._done < 1) this._done += d;   // a capped pop timer, so the model settles
  }

  busy() { return this._run.busy; }

  // -- draw -----------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const st = this.stage;
    const run = this._run;
    const stns = run.stations.length ? run.stations : buildStations(run);
    const seats = blockPlaces({ order: this._order }).map((b) => b.x);
    drawMembrane(ctx, c, t, { seats, matrix: st !== S_LENS, gap: st >= S_WALL });
    this._drawLadder(ctx, c, stns, t);

    for (const b of blockPlaces({ order: this._order })) {
      const spec = BLOCK_BY_ID[b.id];
      const hot = run.landed && run.landed.id === b.id && run.ph !== 'done';
      drawBlock(ctx, c, b.x, L.blockY, {
        key: V_KEY[b.id], face: spec.face, measured: !!this._probed[b.id], volts: spec.v,
        pumps: st >= S_WALL ? spec.pumps : 0, pumped: hot && spec.pumps > 0, t,
      });
    }
    if (st >= S_ORDER) {
      drawMobile(ctx, c, L.shutX, L.blockY, 'shut', t, { n: run.leg >= 2 ? 2 : 0 });
      drawMobile(ctx, c, L.smallX, L.blockY, 'small', t, { n: run.leg >= 4 ? 2 : 0 });
    }
    drawOxygenAt(ctx, c, O2_X, rungY(O2_V), t);
    if (st >= S_ORDER) this._drawCarriers(ctx, c, t);
    if (st >= S_FEED) this._drawRun(ctx, c, t);
    if (st >= S_FEED) drawIons(ctx, c, run, t, st >= S_WALL);
    if (st >= S_FEED) drawRec(ctx, c, this._rec(c));
    if (st === S_LENS) return;
    this._drawMeter(ctx, c, t);
    this._drawTags(ctx, c, t);
    this._chips(ctx, c, t);
  }

  /** The pull ladder, with the volts of each hop on its own riser. */
  _drawLadder(ctx, c, stns, t) {
    drawLadder(ctx, c, { stations: stns, col: c.s3 });
    if (this.stage === S_LENS) return;          // the Lens card covers the bench
    for (let i = 1; i < stns.length; i++) {
      const a = stns[i - 1], b = stns[i];
      const up = b.v <= a.v;
      const x = (a.x + b.x) / 2 + (i === 1 ? 20 : 0);
      const y = rungY(b.v) + 26;
      pill(ctx, c, fmtVolts(b.v - a.v) + ' V', x, y, { bg: up ? c.bad : c.warning, size: 14 });
    }
  }

  /** The carrier that is waiting, and the pair, wherever the run has got to. */
  _drawCarriers(ctx, c, t) {
    const run = this._run;
    const other = run.carrier === 'other';
    if (other) {
      drawBucket(ctx, c, 74, rungY(-0.15) + 42, 0.78, t, { n: run.ph === 'idle' ? 2 : 0, label: false, charge: false, mood: 'happy', bob: run.ph === 'idle' });
      pill(ctx, c, '2nd carrier', 74, rungY(-0.15) + 96, { bg: c.s7, size: 14 });
    } else {
      drawBucket(ctx, c, 44, rungY(NADH_V) + 42, 0.78, t, { n: run.ph === 'idle' ? 2 : 0, label: false, charge: false, mood: 'happy', bob: run.ph === 'idle' });
      pill(ctx, c, 'NADH', 44, rungY(NADH_V) + 96, { bg: c.s4, size: 15 });
    }
  }

  /** The pair of electrons, its hop tag, and the water at the end. */
  _drawRun(ctx, c, t) {
    const run = this._run;
    if (run.ph === 'idle' && run.leg === 0) return;
    const p = run.pos();
    for (let i = 0; i < 2; i++) {
      drawElectron(ctx, c, p.x + (i === 0 ? -9 : 9), p.y - 20, 9, t);
    }
    if (run.water) drawWater(ctx, c, O2_X - 44, rungY(O2_V) + 2, 1.15 * (popAt(this._done, 0)?.scale ?? 1), t);
  }

  /** The voltmeter: it reads the puller the learner picked. */
  _drawMeter(ctx, c, t) {
    const m = L.meter;
    const id = this._from;
    const spec = BLOCK_BY_ID[id];
    const read = this._probed[id] ? fmtVolts(spec.v) : G.minus + G.minus;
    drawVoltmeter(ctx, c, m.x + m.w / 2, m.y, read, { w: m.w, h: m.h, pulse: this.stage === S_ORDER && !this._allProbed ? 1 : 0 });
    drawProbe(ctx, c, m.x + m.w / 2 - 22, m.y + 2, c.stroke);
    drawProbe(ctx, c, m.x + m.w / 2 + 22, m.y + 2, c.stroke);
    pill(ctx, c, this._probed[id] ? spec.name : 'not measured yet', m.x + m.w + 106, m.y + 20, {
      bg: this._probed[id] ? c[V_KEY[id]] : c.accent, size: 14,
    });
  }

  /** Where each puller now stands, and what it pushes. */
  _drawTags(ctx, c, t) {
    const st = this.stage;
    if (st === S_LENS) return;
    const places = blockPlaces({ order: this._order });
    places.forEach((b, i) => {
      if (st === S_ORDER) {
        const lift = this._lift === i;
        pill(ctx, c, PLACES[i], b.x, L.blockY + 44, {
          bg: lift ? c.accent : c.labelMuted, size: 14, scale: lift ? 1 + 0.05 * Math.sin(t * 5) : 1,
        });
        return;
      }
      if (st < S_WALL) return;
      const spec = BLOCK_BY_ID[b.id];
      pill(ctx, c, spec.pumps ? `${spec.pumps} ions` : 'no ions', b.x, L.blockY + 44, {
        bg: spec.pumps ? c.s1 : lighten(c.labelMuted, 0.3), size: 14,
      });
    });
  }

  _rec(c) {
    const run = this._run;
    if (this.stage === S_ORDER) {
      return [
        { label: 'pullers measured', value: `${Object.keys(this._probed).length} of 4`, col: this._allProbed ? c.good : c.label },
        { label: 'the line', value: this._sorted ? 'weak to strong' : 'not yet', col: this._sorted ? c.good : c.label },
        { label: 'weakest puller', value: this._sorted ? fmtVolts(BLOCK_BY_ID[this._order[0]].v) : '?', col: c.label },
        { label: 'strongest puller', value: this._sorted ? fmtVolts(BLOCK_BY_ID[this._order[3]].v) : '?', col: c.label },
      ];
    }
    const hop = run.lastHop;
    return [
      { label: 'hops made', value: run.hops.length, col: c.label },
      { label: 'the last hop', value: hop ? `${fmtVolts(hop.dv)} V` : G.minus + G.minus, col: c.label },
      { label: 'volts used', value: `${fmtVolts(run.used)} V`, col: run.used > 0 ? c.good : c.label },
      { label: 'ions across', value: run.crossed, col: run.crossed ? c.s1 : c.label },
      { label: 'water made', value: run.water, col: run.water ? c.water : c.label },
    ];
  }

  _chips(ctx, c, t) {
    const st = this.stage;
    const run = this._run;
    const q = popAt(this.age, 0.25);
    let text, bg = c.accent, pulse = true;
    if (st === S_ORDER) {
      if (!this._allProbed) { text = 'measure all four pullers'; }
      else if (!this._sorted) { text = 'now put them in order'; }
      else { text = 'weakest to strongest: found'; bg = c.good; pulse = false; }
    } else if (st === S_FEED || st === S_WALL) {
      if (run.ph === 'idle') { text = 'feed one NADH'; }
      else if (run.ph === 'stuck') { text = 'the chain stops'; bg = c.bad; pulse = false; }
      else if (run.done) {
        if (st === S_WALL && this._counted < 0) { text = 'count the ions that crossed'; }
        else if (st === S_WALL && this._counted !== 10) { text = 'not that many: read the tags'; bg = c.warning; pulse = false; }
        else if (st === S_WALL) { text = 'ten ions, from three pullers'; bg = c.good; pulse = false; }
        else { text = `${fmtVolts(run.used)} V in ${run.hops.length} hops`; bg = c.good; pulse = false; }
      } else {
        const at = run.at;
        text = at.kind === 'block' ? `${at.name} has them` : `to ${at.name}`;
        bg = c.warning;
        pulse = false;
      }
    } else {
      if (run.ph === 'idle') { text = 'feed the other carrier'; }
      else if (run.done) {
        text = run.pile === IONS_OTHER ? 'six ions, not ten' : `${run.pile} ions across`;
        bg = c.good;
        pulse = false;
      } else { text = 'it joins one block along'; bg = c.warning; pulse = false; }
    }
    pill(ctx, c, text, W / 2, L.hintY, {
      bg, size: 15, display: st >= S_FEED,
      ...(pulse ? { scale: 1 + 0.05 * Math.sin(t * 5) } : (q ? q : {})),
    });
  }
}

function rr2(g, x, y, w, h, r) {
  g.beginPath();
  if (typeof g.roundRect === 'function') g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
}
