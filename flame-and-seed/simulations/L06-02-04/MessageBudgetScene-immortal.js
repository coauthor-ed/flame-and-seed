/**
 * MessageBudgetScene-immortal - blk-l06-02-04-s02 (observe) and -s03 (what-if).
 * The cell as the last lesson drew it, with the fading taken out of one gene's
 * copies. On the observe slide the learner makes gene B's copies immortal, runs
 * a meal, cuts the copying rate to nothing, and watches enzyme B go on rising
 * anyway; then runs a day and watches the cell's own enzyme eat it; then makes
 * every gene's copies immortal and runs a day, and the coins run out. On the
 * what-if slide the same model runs under one dial, so the two worlds differ
 * only by the fading and the numbers are honest in both.
 *
 * Beats (splitSteps counts 5 on s02, 3 on s03):
 *   0 Lens   - a day runs in 11 s; an immortal copy is drawn with a heavier
 *              backbone; protein B is a digestive enzyme, wanted only after food.
 *   1 Meal   - gene B's copies immortal, run the meal: the copies climb past
 *              what a fading copy could ever reach, and enzyme B with them.
 *   2 Cut    - the meal is over, the copying rate is zero: the copies stay at
 *              20, enzyme B keeps climbing, and the dashed mark (the same run
 *              where the copies still fade) falls to nothing.
 *   3 Day    - a day with no food: the enzyme is above what the meal needed, so
 *              it digests the cell instead, and the damage bar fills.
 *   4 All    - every gene's copies immortal: 30 copies alive, every protein
 *              forever, and the coins empty 19 hours in.
 *   what-if: 0 setup (predict, controls hidden), 1 run (the dial), 2 nails.
 *
 * Canvas: copies streaming out of the pore, a ribosome extruding a chain, the
 * enzyme chewing a wall and the cell's face going with it are all continuous
 * motion, and the cell has to be drawn in cross-section to show the nucleus, the
 * pore and the workshop at once. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, leader, alpha, lighten, darken, ellipse } from '../shared/StoryKit.js';
import {
  ImmortalCell, Readout, LAY, GENES, BAR_PROT, WANT, FOOD0, LIFE_SNAP,
  drawField, drawCellBody, drawNucleus, drawBench, drawRibosome, drawCopy, drawChain,
  drawEnzyme, drawFood, drawCoinStack, drawReadouts, drawLogCard, drawClockIcon, drawCellFace,
  drawCytoplasm, drawMark,
} from './MessageBudgetKit.js';

const O_LENS = 0, O_MEAL = 1, O_CUT = 2, O_DAY = 3, O_ALL = 4;
const W_SETUP = 10, W_RUN = 11, W_NAILS = 12;

const MAP_WHATIF = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

const RATE_OPTS = [
  { value: '0', label: 'none' },
  { value: '6', label: 'low' },
  { value: '20', label: 'full' },
];

export class MessageBudgetSceneImmortal extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  // tools/beat-check reads this one statically, so it stays a literal (0..4).
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],
    [{ idx: 1, dwellMs: null }],
    [{ idx: 2, dwellMs: null }],
    [{ idx: 3, dwellMs: null }],
    [{ idx: 4, dwellMs: null }],
  ];
  /** The two slides have different beat counts, so each gets its own map. */
  static BEAT_MAPS = { 5: this.BEAT_STEP_MAP, 3: MAP_WHATIF };
  static LENS_STAGE = O_LENS;
  static ARIA_LABEL =
    'A cell in cross-section with one nucleus, three genes and a workshop floor of three ribosomes. Make the copies '
    + 'of gene B immortal and run a meal: twenty copies stay alive where a copy that fades would only ever hold '
    + 'twelve, and the digestive enzyme climbs past what the meal needed. Cut the copying rate to nothing and the '
    + 'twenty copies are still there, so the enzyme keeps being made and keeps climbing to more than a fifth above '
    + 'what the meal wanted. Run a day with no food and the enzyme turns on the cell: it takes five bites out of '
    + 'the wall and the damage reaches eighty-seven per cent. Make every gene immortal as well and thirty-six '
    + 'copies stay alive, every protein is made for ever, and the cell spends all forty-two of its coins about '
    + 'twenty-three hours into the day, building things it has no use for.';

  static CONTROLS = [
    { type: 'select', id: 'fate', label: "gene B's copies:", options: [
      { value: 'fade', label: 'fade' },
      { value: 'immortal', label: 'immortal' },
    ] },
    { type: 'select', id: 'rate', label: "gene B's copying rate:", options: RATE_OPTS },
    { type: 'button', id: 'meal', label: 'Run the meal' },
    { type: 'button', id: 'cut', label: 'Watch the copies' },
    { type: 'button', id: 'day', label: 'Run a day' },
    { type: 'button', id: 'all', label: 'Every gene too' },
    { type: 'button', id: 'off', label: "Kabir's immortal copies: OFF", inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: "Kabir's immortal copies: ON", inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new ImmortalCell();
    this._r = new Readout(0.6);
    this._log = [];
    this._fate = 'immortal';
    this._rate = '20';
    this._dialled = false;
    this._ran = false;
    this._verdict = null;        // { text, col }
    this._verdictAge = -1;
    this._foundAge = -1;
    this._coinAge = -1;
    this._biteAge = -1;
    this._partAge = -1;
    this.mode = '';
  }

  get whatif() { return this.stage >= W_SETUP; }
  get night() { return this.stage === W_SETUP; }

  // -- the Lens honesty card -----------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'a day runs in 11 s', sub: '2 hours an hour of the cell' },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 17, y);
          g.lineTo(x + 15, y);
          g.strokeStyle = c.s1;
          g.lineWidth = 4;
          g.lineCap = 'round';
          g.stroke();
          for (let i = 0; i < 4; i++) {
            g.beginPath();
            g.arc(x - 13 + i * 9, y, 2.6, 0, Math.PI * 2);
            g.fillStyle = lighten(c.s1, 0.4);
            g.fill();
          }
        },
        text: 'immortal copies: a fatter backbone',
        sub: 'really a sugar with no hydroxyl',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 12, 0, Math.PI * 2);
          g.fillStyle = c.s4;
          g.fill();
          g.beginPath();
          g.moveTo(x - 5, y + 6);
          g.lineTo(x, y + 14);
          g.lineTo(x + 5, y + 6);
          g.closePath();
          g.fillStyle = c.s7;
          g.fill();
        },
        text: 'enzyme B chews',
        sub: 'a digestive enzyme, wanted after food',
      },
    ];
  }

  // -- beats ---------------------------------------------------------------------

  enter(stage) {
    const m = this._m;
    m.reset();
    this._r.reset();
    this._log = [];
    this._dialled = false;
    this._ran = false;
    this._verdict = null;
    this._verdictAge = -1;
    this._foundAge = -1;
    this._coinAge = -1;
    this._biteAge = -1;
    this._partAge = -1;
    this.mode = '';
    this._fate = 'immortal';
    this._rate = '20';
    if (stage === O_MEAL) {
      // the paragraph says make them immortal, so they start immortal; the
      // fate dial is there to put the fading back and compare
      m.setFate(true);
      this._push('gene B: copies immortal');
      this._push('the cell eats');
    } else if (stage === O_CUT || stage === O_DAY) {
      this._afterMeal(true);
      this._rate = '0';
      this._push('the meal is over');
      this._push("gene B's rate: 0");
    } else if (stage === O_ALL) {
      this._afterMeal(true, true);
      this._rate = '0';
      // the paragraph says every gene is immortal, so the picture already is
      m.setAll(true);
      m.setFate(true);
      this._push('every gene: immortal');
      this._push('nothing is switched off');
    } else if (stage === W_SETUP) {
      this._afterMeal(true, true);
      this._rate = '0';
      this._push("Kabir's cell: all night");
      m.damage = 0.05;
      m.run('night');
    } else if (stage === W_RUN) {
      this._afterMeal(false, true);
      this._rate = '0';
      this._fate = 'fade';
      this._push('the meal is over');
      this._push("gene B's rate: 0");
      this.mode = 'off';
    } else if (stage === W_NAILS) {
      this._setWorld('on', true);
    }
  }

  /**
   * The state every beat after the meal starts from, played out instantly.
   * seeded: genes A and C have been copied at their own base rates for hours, so
   * they are already holding their steady numbers - which is what "every protein
   * ever needed, made for ever" has to mean when the dial goes to all three.
   */
  _afterMeal(immortal, seeded = false) {
    const m = this._m;
    m.setFate(immortal);
    if (seeded) {
      m.m.A.copies = GENES[0].rate;
      m.m.C.copies = GENES[2].rate;
    }
    m.fastForward('meal');
    m.food = 0;
    m.foodIn = -1;
    for (const g of GENES) m.setRate(g.id, 0);
  }

  _push(line) {
    if (this._log.length >= 3) this._log.shift();
    this._log.push(line);
  }

  // -- controls -----------------------------------------------------------------

  isControlHidden(id) {
    if (this.whatif) {
      if (id === 'off' || id === 'on') return this.stage < W_RUN;
      if (id === 'all') return this.stage !== W_RUN || !this._ran;
      if (id === 'day') return this.stage !== W_RUN;
      return true;
    }
    if (this.stage === O_LENS) return true;
    if (id === 'meal') return this.stage !== O_MEAL;
    if (id === 'cut') return this.stage !== O_CUT;
    if (id === 'day') return this.stage !== O_DAY && this.stage !== O_ALL;
    if (id === 'all') return this.stage !== W_RUN || !this._ran;
    return this.stage === O_ALL;                 // the two dials
  }

  isControlDisabled() { return this._m.state === 'run'; }

  getControlValue(id) {
    if (id === 'fate') return this._fate;
    if (id === 'rate') return this._rate;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    const m = this._m;
    if (id === 'fate' || id === 'rate') {
      if (id === 'fate') this._fate = value === 'immortal' ? 'immortal' : 'fade';
      else this._rate = RATE_OPTS.some((o) => o.value === String(value)) ? String(value) : '0';
      m.setFate(this._fate === 'immortal');
      m.setRate('B', Number(this._rate));
      // the dials are the experiment, so they play it out at once
      if (this.stage === O_CUT || this.stage === O_DAY) this._start('cut');
      this.requestUiUpdate?.();
      return;
    }
    if (id === 'meal') this._start('meal');
    else if (id === 'cut') this._start('cut');
    else if (id === 'day') this._start('day');
    else if (id === 'all') this._everyGene();
    else if (id === 'off' || id === 'on') this._setWorld(id, false);
    this.requestUiUpdate?.();
  }

  _start(kind) {
    const m = this._m;
    if (m.state === 'run') return;
    m.setFate(this._fate === 'immortal');
    if (kind !== 'meal') m.setRate('B', Number(this._rate));
    m.run(kind);
    this._ran = true;
    this._verdict = null;
    this._verdictAge = -1;
    this._foundAge = -1;
    this._coinAge = -1;
    this._biteAge = -1;
    this._partAge = 0;
    this.requestUiUpdate?.();
  }

  _everyGene() {
    const m = this._m;
    if (m.state === 'run') return;
    m.setAll(true);
    for (const g of GENES) if (m.m[g.id].copies < 0.5) m.m[g.id].copies = g.rate * LIFE_SNAP;
    m.setFate(true);
    m.setRate('B', Number(this._rate));
    this._push('every gene: immortal');
    m.run('day');
    this._ran = true;
    this._verdict = null;
    this._verdictAge = -1;
    this._foundAge = -1;
    this._coinAge = -1;
    this._biteAge = -1;
    this._partAge = 0;
    this.requestUiUpdate?.();
  }

  /** The what-if's dial: the same run with the fading put back in, or taken out. */
  _setWorld(mode, instant) {
    const m = this._m;
    this.mode = mode;
    this._dialled = true;
    this._fate = mode === 'on' ? 'immortal' : 'fade';
    this._r.reset();
    this._log = [];
    m.reset();
    m.setFate(mode === 'on');
    m.m.A.copies = GENES[0].rate;
    m.m.C.copies = GENES[2].rate;
    m.fastForward('meal');
    m.food = 0;
    m.foodIn = -1;
    for (const g of GENES) m.setRate(g.id, 0);
    this._rate = '0';
    this._push("Kabir's cell: " + (mode === 'on' ? 'immortal' : 'ordinary'));
    this._push('a day, no food');
    if (instant) {
      m.setAll(mode === 'on');
      m.setFate(mode === 'on');
      m.fastForward('day');
      this._ran = true;
      this._push('a day: ' + pct(m.damage) + ' damaged');
      this._verdict = this._verdictFor();
      this._verdictAge = 0;
      this._partAge = 0;
    } else {
      m.run('day');
      this._ran = true;
      this._verdict = null;
      this._verdictAge = -1;
    }
    this._foundAge = -1;
    this._coinAge = -1;
    this._biteAge = -1;
    this.requestUiUpdate?.();
  }

  /** What the run that just finished says, in the learner's own two choices. */
  _result() {
    return this.mode === 'on'
      ? { text: 'protein B keeps coming', col: 'bad' }
      : { text: 'protein B stops', col: 'good' };
  }

  // -- frame --------------------------------------------------------------------

  update(d) {
    const m = this._m;
    m.step(d);
    for (const e of m.events) this._onEvent(e);
    m.events.length = 0;
    this._hold();
    this._watch();
    if (this._verdictAge >= 0 && this._verdictAge < 4) this._verdictAge += d;
    if (this._foundAge >= 0 && this._foundAge < 4) this._foundAge += d;
    if (this._coinAge >= 0 && this._coinAge < 4) this._coinAge += d;
    if (this._biteAge >= 0 && this._biteAge < 4) this._biteAge += d;
  }

  _onEvent(e) {
    const m = this._m;
    if (e === 'chunk' && !this._log.some((l) => l.startsWith('the meal'))) {
      this._push('the meal: ' + FOOD0 + ' chunks in');
    }
    if (e === 'done') {
      if (m.runKind === 'meal') this._push('meal over: ' + m.chunks + ' left');
      else if (m.runKind === 'cut') this._push('gene B: ' + Math.round(m.m.B.copies) + ' still there');
      else if (m.runKind === 'day') {
        this._push('a day: damage ' + pct(m.damage) + ', coins ' + Math.round(m.coins));
        if (m.coins <= 0.4) this._push('no coins: nothing more');
      }
      this._verdict = this._verdictFor();
      this._verdictAge = 0;
    }
  }

  _verdictFor() {
    const m = this._m;
    if (this.stage === W_SETUP) return null;      // the question is still open
    if (this.whatif) return this._result();
    if (this.stage === O_MEAL) return null;
    if (m.coins <= 0.4) return { text: 'out of coins', col: 'bad' };
    if (m.damage > 0.5) return { text: 'the cell is damaged', col: 'bad' };
    if (m.rateB === 0 && m.prot > WANT) return { text: 'the tap is still open', col: 'warning' };
    return null;
  }

  /** The numbers on the cards, held so a live value is never two labels. */
  _hold() {
    const m = this._m, r = this._r, t = this.clock;
    r.set('copies', String(Math.round(m.copiesShown)), t);
    r.set('prot', pct(m.prot / BAR_PROT), t);
    r.set('damage', pct(m.damage), t);
    r.set('coins', String(Math.round(m.coins)), t);
  }

  /** The one moment per beat that the confetti is for. */
  _watch() {
    const m = this._m;
    if (this._foundAge < 0 && this.stage === O_CUT && m.rateB === 0
        && m.ghostCopies < 1 && m.prot > WANT && m.m.B.copies > 1) {
      this._foundAge = 0;
      this.celebrate(LAY.card.x + LAY.card.w / 2, LAY.card.y + 130, 26);
    }
    if (this._biteAge < 0 && m.damage > 0.45) {
      this._biteAge = 0;
      this.celebrate(m.bitePt(0).x - 30, m.bitePt(0).y, 10);
    }
    if (this._coinAge < 0 && m.coins <= 0.4 && this._ran && m.runKind === 'day') {
      this._coinAge = 0;
      this.celebrate(LAY.card.x + LAY.card.w / 2, LAY.card.y + 210, 22);
    }
  }

  busy() { return this._m.busy; }

  // -- drawing ------------------------------------------------------------------

  draw(ctx, c, t) {
    const m = this._m;
    drawField(ctx, c, { night: this.night });
    if (this.stage === O_LENS) {
      this._cell(ctx, c, t);
      return;
    }
    this._cell(ctx, c, t);
    drawReadouts(ctx, c, m, this._r, {
      copiesLabel: m.allImmortal ? 'copies, all genes' : "copies of B's message",
    });
    drawLogCard(ctx, c, this._log);
    this._chips(ctx, c, t);
  }

  _cell(ctx, c, t) {
    const m = this._m;
    drawCellBody(ctx, c, m, t);
    drawCytoplasm(ctx, c, m, t);
    drawBench(ctx, c, m);
    // the food, in the corner of the cell where it lands
    const f = m.foodPt;
    const n = m.chunks;
    for (let i = 0; i < n; i++) {
      const a = -0.5 + (i % 3) * 0.6;
      drawFood(ctx, c, f.x + Math.cos(a) * 15 - 8, f.y + Math.sin(a) * 10 + (i > 2 ? 13 : 0), 12, t + i);
    }
    if (n === 0 && !m.simple) {
      // the space where the food was, so "nothing to digest" has something to
      // point at
      ctx.beginPath();
      ctx.arc(f.x, f.y + 4, 15, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.labelMuted, 0.4);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawNucleus(ctx, c, m, t);
    // the ribosomes, and the chains each one is making
    for (const rib of m.ribs) {
      const gene = GENES.find((x) => x.id === rib.id);
      const g = m.m[rib.id];
      const work = g.copies > 0.5;
      drawRibosome(ctx, c, rib.x, rib.y, m.rx / 138, work, t);
      if (work) {
        const n = Math.max(2, Math.min(6, Math.round(1 + g.copies / 6)));
        drawChain(ctx, c, rib.x, rib.y - 4, c[gene.col], n, t, { a: rib.x > m.cx ? 0.1 : -0.1 });
      }
    }
    for (const s of m.strips) drawCopy(ctx, c, s, t, { imm: !!m.m[s.gene].imm });
    for (const g of m.gone) drawCopy(ctx, c, g, t, { imm: !!m.m[g.gene].imm, fade: Math.max(0, g.fade) });
    for (const e of m.enz) drawEnzyme(ctx, c, e.x, e.y, m.rx / 190, e.chew ?? 0, t);
    for (const cr of m.crumbs) {
      ellipse(ctx, cr.x, cr.y, cr.r, cr.r);
      ctx.fillStyle = alpha(darken(c.s4, 0.3), 0.9);
      ctx.fill();
    }
    if (!m.simple) {
      const f0 = m.facePt;
      drawCellFace(ctx, c, f0.x, f0.y, m.rx * 0.27, m.mood, t);
      drawCoinStack(ctx, c, m);
    }
  }

  // -- chips --------------------------------------------------------------------

  _chips(ctx, c, t) {
    const m = this._m;
    // the state of the cell, top left; the clock, top right
    pill(ctx, c, this.night ? 'the cell, all night' : 'the cell', 16, LAY.top, {
      bg: c.labelMuted, size: 14, align: 'left',
    });
    if (m.state === 'run') {
      pill(ctx, c, m.runChip, 664, LAY.top, { bg: c.labelMuted, size: 14, align: 'right' });
    }
    // the instruction, or what the cell is doing instead
    const hint = this._hint();
    if (hint) {
      pill(ctx, c, hint.text, 340, LAY.top, {
        bg: hint.pulse ? c.accent : c.labelMuted, size: 15, scale: hint.pulse ? 1 + 0.05 * Math.sin(t * 5) : 1,
      });
    }
    // the part this beat is about, and what came of it
    this._partChips(ctx, c, t);
    // the one chip that says what the run showed
    if (this._verdict && this._verdictAge >= 0) {
      const p = popAt(this._verdictAge, 0.1);
      if (p) {
        pill(ctx, c, this._verdict.text, LAY.verdict.x, LAY.verdict.y, {
          bg: c[this._verdict.col], size: 18, display: true, ...p,
        });
      }
    }
    if (this.whatif) this._whatifChips(ctx, c, t);
  }

  _hint() {
    const m = this._m;
    if (m.state === 'run') {
      if (m.runKind === 'meal') return { text: 'the meal', pulse: false };
      if (m.food > 0.02) return { text: 'digesting the meal', pulse: false };
      if (m.damage > 0.4) return { text: 'the cell is being eaten', pulse: false };
      const what = m.runKind === 'night' ? 'all night' : m.runKind === 'cut' ? 'three hours' : 'a whole day';
      return { text: what, pulse: false };
    }
    if (this.whatif) {
      if (this.stage === W_SETUP) return { text: 'predict first', pulse: true };
      if (!this._dialled) return { text: 'turn the dial', pulse: true };
      if (!this._ran) return { text: 'run a day', pulse: true };
      return null;
    }
    if (this.stage === O_MEAL) return this._ran ? { text: 'the meal is over', pulse: false } : { text: 'run the meal', pulse: true };
    if (this.stage === O_CUT) return { text: 'watch the copies', pulse: true };
    if (this.stage === O_DAY) return { text: 'run a day', pulse: true };
    if (this.stage === O_ALL) return { text: 'run a day', pulse: true };
    return null;
  }

  /** One chip for the part the beat names, and one for what came of it. */
  _partChips(ctx, c, t) {
    const m = this._m;
    if (this.whatif) return;
    const pop = this._partAge >= 0 ? popAt(this._partAge, 0) : null;
    const note = this._note();
    if (note) pill(ctx, c, note.text, 340, LAY.strip, { bg: c[note.col], size: 15, align: 'right', ...(pop || {}) });
    const part = this._part();
    if (!part) return;
    pill(ctx, c, part.text, 16, LAY.strip, { bg: c[part.col], size: 14, align: 'left', ...(pop || popAt(this.age, 0.25) || {}) });
    leader(ctx, part.x, LAY.strip - 16, part.tx, part.ty, alpha(c[part.col], 0.8));
  }

  _part() {
    const m = this._m;
    if (this.stage === O_MEAL || this.stage === O_CUT) {
      const b = m.bench;
      return { text: 'workshop floor', col: 'labelMuted', x: 150, tx: (b.x0 + b.x1) / 2, ty: b.y + 6 };
    }
    if (this.stage === O_DAY || this.stage === O_ALL) {
      const e = m.enz[0];
      if (e) return { text: 'enzyme B', col: 's4', x: 150, tx: e.x, ty: e.y + 14 };
      const rib = m.ribFor('B');
      return { text: 'enzyme B', col: 's4', x: 150, tx: rib.x, ty: rib.y - 12 };
    }
    return null;
  }

  _note() {
    const m = this._m;
    if (this.stage === O_MEAL) {
      if (m.state === 'run' || !this._ran) return null;
      return { text: 'the copies stay', col: 'good' };
    }
    if (this.stage === O_CUT) {
      if (this._foundAge >= 0) return { text: '0 copies an hour', col: 'warning' };
      return null;
    }
    if (this.stage === O_DAY) {
      if (this._biteAge >= 0) return { text: 'it digests the cell', col: 'bad' };
      return null;
    }
    if (this.stage === O_ALL) {
      if (this._coinAge >= 0) return { text: 'nothing left to make', col: 'bad' };
      if (m.allImmortal) return { text: 'three proteins, always', col: 's5' };
      return null;
    }
    return null;
  }

  /** The what-if's own chips: the prediction, and which way it went. */
  _whatifChips(ctx, c, t) {
    const m = this._m;
    if (this.stage === W_SETUP) {
      const q = popAt(this.age, 0.7);
      if (q) pill(ctx, c, 'after the meal, with copying stopped:', 340, 68, { bg: c.warning, size: 14, ...q });
      let x = 16;
      for (const txt of ['it stops', 'it keeps coming']) {
        const r = pill(ctx, c, txt, x, LAY.strip, { bg: c.labelMuted, size: 15, align: 'left', ...(popAt(this.age, 1.3) || {}) });
        x = r.x0 + r.w + 10;
      }
      return;
    }
    if (this.stage === W_NAILS) {
      const words = [
        ['a tap that cannot shut', c.bad, 0.3],
        ['control needs things that stop', c.warning, 0.8],
      ];
      words.forEach(([txt, col, at], i) => {
        const p = popAt(this.age, at);
        if (p) pill(ctx, c, txt, 16, 452 + i * 34, { bg: col, size: 15, align: 'left', ...p });
      });
      return;
    }
    // the run beat: the two guesses, marked against what actually ran
    if (!this._ran) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial, then run a day', 16, LAY.strip, {
          bg: c.accent, size: 15, align: 'left', scale: 1 + 0.05 * Math.sin(t * 5),
        });
      }
      return;
    }
    const on = this.mode === 'on';
    const age = this._verdictAge >= 0 ? this._verdictAge : 0;
    const q = popAt(age, 0.15);
    let x = 16;
    if (q) {
      const r = pill(ctx, c, on ? 'it keeps coming' : 'it stops', x, LAY.strip,
        { bg: c.good, size: 15, align: 'left', ...q });
      drawMark(ctx, c, r, 'tick', c.bgDeep);
      x = r.x0 + r.w + 22;
    }
    const r2 = popAt(age, 0.5);
    if (r2) {
      const r = pill(ctx, c, on ? 'it stops' : 'it keeps coming', x, LAY.strip,
        { bg: c.bad, size: 15, align: 'left', ...r2 });
      drawMark(ctx, c, r, 'cross', c.bgDeep);
    }
    if (m.coins <= 0.4) {
      const s = popAt(this._coinAge, 0.1);
      if (s) pill(ctx, c, 'and the coins run out', 340, LAY.strip, { bg: c.bad, size: 15, ...s });
    }
  }
}

/** A held percentage: whole numbers only, so the label never jitters. */
function pct(k) { return Math.round(Math.max(0, k) * 100) + '%'; }
