/**
 * BuildABodyScene-leaf - blk-l07-05-02-s02 (observe). Ajji's leaf, cut across
 * and laid out on the bench at a hundred times. Six kinds of cell in the bin
 * and nine places in the plant: the learner staffs them, runs a day, and reads
 * the four numbers the leaf really keeps - sugar made, water arriving, sugar
 * leaving, growth at the tip. The last beat puts a green cell in the root,
 * where there is no light for it, and watches it waste its chloroplasts.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lens card - the section is at a hundred times; the bin's six are real
 *                 cell types; the readouts judge the leaf, not the drawing.
 *   1 Green + skin - place green cells in the top layer and skin on both
 *                 faces, run the day, read sugar made and water arriving.
 *   2 Pores       - add pore cells to the lower skin and watch the gas.
 *   3 The vein    - water-pipe cells from the root, sugar-pipe cells to it;
 *                 read water arriving and sugar leaving.
 *   4 The tips    - a dividing cell at each tip, run a week, watch growth.
 *   5 Wrong page  - swap a green cell into the root. No light, no sugar.
 *
 * Canvas: the cells popping into their places, the gas going in at the pore,
 * the water climbing the pipe and the sugar coming down it are all motion,
 * and the numbers have to land on the apparatus. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawCard, mix, alpha, lighten, rr } from '../shared/StoryKit.js';
import {
  BOXES, CELLS, MERISTEM, BIN_KEYS, WANTS, Leaf, binBoxes,
  sectionLayout, plantLayout, drawSection, drawPlant, drawBinCard, drawBinMark,
  drawReadCard, hitSection, hitPlant, hitCard, tickMark, crossMark,
} from './BuildABodyKit.js';

const S_LENS = 0, S_GREEN = 1, S_PORE = 2, S_VEIN = 3, S_TIP = 4, S_ROOT = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_GREEN, dwellMs: null }],
  [{ idx: S_PORE, dwellMs: null }],
  [{ idx: S_VEIN, dwellMs: null }],
  [{ idx: S_TIP, dwellMs: null }],
  [{ idx: S_ROOT, dwellMs: null }],
];

/** The head chip each beat carries, and the cell it puts in the learner's hand. */
const TASK = [
  null,                                            // the Lens beat
  { pick: 'green', head: 'green cells, skin' },
  { pick: 'pore', head: 'pores in the lower skin' },
  { pick: 'xylem', head: 'the vein, two pipes' },
  { pick: 'meristem', head: 'a week at each tip' },
  { pick: 'green', head: 'a green cell in the root' },
];
const HINT = [
  '',
  'tap the top layer',
  'tap the mouth in the lower skin',
  'tap the two tubes in the vein',
  'tap a tip in the plant',
  'tap the root, then the green cell',
];

export class BuildABodySceneLeaf extends StoryScene {
  static CONTINUOUS = false;   // comes to rest between runs: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = true;
  static ARIA_LABEL =
    'A leaf cut across and drawn at a hundred times, with a whole plant beside it. Six kinds of cell sit in a bin: a ' +
    'flat skin cell with a wax coat, a tall green cell packed with chloroplasts, a round spongy cell, a pair of pore ' +
    'cells, a hollow dead water-pipe cell and a living sugar-pipe cell. Put green cells in the top layer and skin on ' +
    'both faces and the leaf makes about 0.2 grams of sugar a day but no water arrives. Add pore cells to the lower ' +
    'skin and the gas goes in. Build the vein and 1.2 grams of water a day arrives and 0.18 grams of sugar leaves. Put a ' +
    'dividing cell at each tip and a week adds 20 millimetres of shoot and 15 of root. Finally, put one of the green ' +
    'cells in the root, where there is no light: it makes no sugar and wastes its chloroplasts.';

  static CONTROLS = [
    {
      type: 'select', id: 'cell', label: 'Cell in hand:',
      options: BIN_KEYS.map((k) => ({ value: k, label: CELLS[k].short }))
        .concat([{ value: 'meristem', label: 'dividing' }]),
    },
    { type: 'button', id: 'run', label: 'Run the day' },
    { type: 'button', id: 'week', label: 'Run a week' },
    { type: 'button', id: 'clear', label: 'Take a cell out' },
  ];

  constructor(container, config) {
    super(container, config);
    this._sec = sectionLayout(BOXES.sec);
    this._pl = plantLayout(BOXES.plant);
    this._leaf = new Leaf();
    this._pick = 'green';
    this._mark = null;      // a tick or cross on a bin card
    this._markAge = -1;
    this._landAge = -1;
    this._foundGood = false;   // the whole leaf has worked at least once
    this._foundWrong = false;  // the root cell has been caught wasting itself
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2);
          g.fillStyle = c.s3; g.fill();
          g.beginPath(); g.arc(x - 4, y - 4, 5, 0, Math.PI * 2);
          g.fillStyle = lighten(c.s3, 0.5); g.fill();
        },
        text: 'the section: a hundred times', sub: 'the leaf is 0.15 mm thick',
      },
      {
        icon: (g, x, y) => {
          for (let i = 0; i < 3; i++) {
            rr(g, x - 15 + i * 10, y - 9, 8, 18, 4);
            g.fillStyle = [c.s2, c.s3, c.s1][i];
            g.fill();
          }
        },
        text: 'six cell types, all real',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 15, y - 11, 30, 22, 6);
          g.fillStyle = mix(c.bgSurface, c.good, 0.22);
          g.fill();
          g.strokeStyle = c.good; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x - 2, y + 5); g.lineTo(x + 8, y - 6);
          g.stroke();
        },
        text: 'the numbers judge the leaf',
      },
    ];
  }

  enter(stage) {
    this._leaf.reset(stage);
    this._mark = null;
    this._markAge = -1;
    this._landAge = -1;
    const task = TASK[stage];
    this._pick = task?.pick ?? this._pick;
  }

  // -- controls ---------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'week') return this.stage < S_TIP;
    if (id === 'run') return this.stage === S_TIP;
    return false;
  }
  isControlDisabled() { return this._leaf.busy; }
  getControlValue(id) { return id === 'cell' ? this._pick : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'cell') this._pick = value;
    else if (id === 'run') this._leaf.go(false);
    else if (id === 'week') this._leaf.go(true);
    else if (id === 'clear') {
      // take the last cell the learner put down back out of the plant
      for (const zone of ['root', 'roottip', 'phloem', 'xylem', 'pore', 'top', 'face', 'low', 'spongy']) {
        if (this._leaf.at[zone]) { this._leaf.place(zone, null); break; }
      }
    }
    this.requestUiUpdate?.();
  }

  // -- pointer ----------------------------------------------------------------

  pointerDown(p) {
    if (this.stage === S_LENS) return;
    const i = hitCard(binBoxes(), p);
    if (i != null) {
      const key = i < BIN_KEYS.length ? BIN_KEYS[i] : 'meristem';
      this._pick = key;
      this.requestUiUpdate?.();
      return;
    }
    // the section, then the plant: a tap places the cell in hand
    const zone = hitSection(this._sec, p) ?? hitPlant(this._pl, p);
    if (!zone) return;
    if (this._leaf.place(zone, this._pick)) this._marked(zone);
  }

  /** Ticking or crossing the bin card for what was just placed. */
  _marked(zone) {
    const want = zone === 'stemtip' || zone === 'roottip' ? 'meristem' : this._pick;
    this._mark = { want, ok: want === WANTS[zone] };
    this._markAge = 0;
  }

  // -- the run ----------------------------------------------------------------

  update(d) {
    if (this._markAge >= 0) this._markAge += d;
    if (this._landAge >= 0) this._landAge += d;
    const ev = this._leaf.step(d);
    if (ev === 'land') this._land();
    return ev;
  }

  _land() {
    this._landAge = 0;
    const m = this._leaf.measure();
    // The celebration is for a finding, never for pressing Run: the whole leaf
    // working, and the root cell making nothing for want of light.
    if (m.greenInRoot) {
      if (!this._foundWrong) {
        this._foundWrong = true;
        this.celebrate(this._pl.root.x + this._pl.root.w / 2, this._pl.root.y + 20, 22);
      }
    } else if (m.sugar > 0.15 && m.water > 0.9 && m.out > 0.1 && m.grow > 0 && !this._foundGood) {
      this._foundGood = true;
      this.celebrate(this._sec.x + this._sec.w / 2, this._sec.top.y + 40, 30);
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._leaf.busy; }

  // -- drawing ----------------------------------------------------------------

  draw(ctx, c, t) {
    const leaf = this._leaf;
    const st = this.stage;
    drawWall(ctx, c);
    if (st === S_LENS) {
      this._bench(ctx, c);
      this._secPanel(ctx, c, t);
      return;
    }
    this._bench(ctx, c);
    this._header(ctx, c, t);
    this._secPanel(ctx, c, t);
    this._plantPanel(ctx, c, t);
    this._bin(ctx, c, t);
    this._reads(ctx, c);
    this._foot(ctx, c, t);
  }

  /** The worktop everything stands on, so nothing floats on the wall. */
  _bench(ctx, c) {
    ctx.fillStyle = alpha(c.wood, 0.1);
    ctx.fillRect(0, 366, 680, 154);
    ctx.strokeStyle = alpha(c.wood, 0.45);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 366); ctx.lineTo(680, 366);
    ctx.stroke();
    // the bench edge, so the strip of cards stands on something
    ctx.strokeStyle = alpha(c.wood, 0.28);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 490); ctx.lineTo(680, 490);
    ctx.stroke();
  }

  _header(ctx, c, t) {
    const st = this.stage;
    const q = popAt(this.age, 0.1);
    if (q && TASK[st]) pill(ctx, c, TASK[st].head, 22, 22, { bg: c.s1, size: 15, align: 'left', ...q });
    const running = this._leaf.busy;
    const m = this._leaf.measure();
    const state = running ? (this._leaf.week ? 'the week runs' : 'the day runs')
      : this._leaf.landed ? (m.greenInRoot ? 'no sugar there' : 'read the card')
        : 'nothing placed yet';
    pill(ctx, c, state, 658, 22, {
      bg: running ? c.accent : m.greenInRoot ? c.bad : this._leaf.landed ? c.good : c.labelMuted,
      size: 15, align: 'right',
    });
  }

  _secPanel(ctx, c, t) {
    const b = BOXES.sec;
    drawCard(ctx, c, b.x, b.y, b.w, b.h, 0.96);
    pill(ctx, c, 'a leaf, cut across', b.x + b.w / 2, b.y + 17, { bg: c.labelMuted, size: 14 });
    drawSection(ctx, c, this._sec, {
      leaf: this._leaf, t, run: this._leaf.busy, lit: this._leaf.landed,
      focus: this._focus ?? null,
    });
  }

  _plantPanel(ctx, c, t) {
    const b = BOXES.plant;
    drawCard(ctx, c, b.x, b.y, b.w, b.h, 0.96);
    pill(ctx, c, 'the plant', b.x + b.w / 2, b.y + 15, { bg: c.labelMuted, size: 14 });
    drawPlant(ctx, c, this._pl, {
      leaf: this._leaf, t, run: this._leaf.busy, focus: this._focus ?? null, clock: this.age,
    });
  }

  _bin(ctx, c, t) {
    const all = [...BIN_KEYS, 'meristem'];
    const cards = binBoxes();
    pill(ctx, c, "the sim's bin", 14, BOXES.binHead, { bg: c.s5, size: 14, align: 'left' });
    pill(ctx, c, 'six in the bin, one at the tips', 300, BOXES.binHead, { bg: c.labelMuted, size: 14 });
    all.forEach((key, i) => {
      const box = cards[i];
      const used = this._usedUp(key);
      drawBinCard(ctx, c, box, key, {
        t, sel: this._pick === key, used,
      });
      if (this._mark && this._mark.want === key && this._markAge < 1.6) {
        const a = Math.max(0, 1 - this._markAge / 1.6);
        ctx.save();
        ctx.globalAlpha *= a;
        drawBinMark(ctx, c, box, this._mark.ok);
        ctx.restore();
      }
    });
    pill(ctx, c, 'in hand: ' + (this._pick === 'meristem' ? MERISTEM.short : CELLS[this._pick].short),
      666, BOXES.binHead, { bg: c.accent, size: 14, align: 'right' });
  }

  /** Has any place already taken this cell type? */
  _usedUp(key) {
    for (const z of Object.keys(this._leaf.at)) if (this._leaf.at[z] === key) return true;
    return false;
  }

  _reads(ctx, c) {
    const b = BOXES.read;
    const m = this._leaf.measure();
    drawReadCard(ctx, c, b, { m, shown: this._leaf.landed, week: this._leaf.wasWeek });
  }

  /** The beat's own call to action, and what the last run found. */
  _foot(ctx, c, t) {
    const y = BOXES.hint;
    if (this._leaf.landed) {
      const m = this._leaf.measure();
      const q = popAt(this._landAge, 0.1);
      if (m.greenInRoot) {
        if (q) {
          const g = pill(ctx, c, 'no light: 0 g', 250, y, { bg: c.bad, size: 15, ...q });
          crossMark(ctx, g.x0 - 18, y, 8, c.bad);
          pill(ctx, c, 'chloroplasts wasted', 480, y, { bg: c.warning, size: 15, ...q });
        }
        return;
      }
      if (q) {
        if (m.grow > 0) {
          const g = pill(ctx, c, `shoot +${Math.round(m.grow)} mm`, 210, y, { bg: c.s5, size: 15, ...q });
          tickMark(ctx, g.x0 - 18, y, 8, c.s5);
          pill(ctx, c, `root +${Math.round(m.growRoot)} mm`, 420, y, { bg: c.s3, size: 15, ...q });
        } else {
          pill(ctx, c, 'the day is read', 340, y, { bg: c.good, size: 15, ...q });
        }
      }
      return;
    }
    pill(ctx, c, HINT[this.stage], 340, y, {
      bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
    });
  }
}
