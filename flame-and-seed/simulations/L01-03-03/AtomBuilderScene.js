/**
 * AtomBuilderScene - blk-l01-03-03-s02 (observe). Build an atom one particle
 * at a time on Ajji's bench and watch the four readings move: the name, the
 * count of protons, the charge and the mass number.
 *
 * Beats (splitSteps counts 6):
 *   0 Lens   - the nucleus is about fifty thousand times too small to draw
 *              beside its electrons, so it is drawn much too big here; the
 *              colours are ours; the rings are a lie.
 *   1 One    - an empty bench. Add a proton and the name appears.
 *   2 Charge - that one proton leaves the charge at +1. Add electrons until
 *              it reads zero.
 *   3 Count  - keep going: a second proton changes the name, and each one
 *              needs its electrons. Up to twenty.
 *   4 Neutron- back to hydrogen, one proton. Add neutrons: the name stays,
 *              the mass climbs.
 *   5 Electrons - an oxygen, and the question: what happens to the name when
 *              the electrons change?
 *
 * Canvas: particles landing in a packed nucleus and electrons riding the
 * shells is continuous motion, so it is drawn, not tabled. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawShelf, mix } from '../shared/StoryKit.js';
import {
  Atom, MAX_P, builderRows, drawReadout, drawAtom, drawSlate, drawTray, trayHit,
} from './AtomKit.js';

const S_LENS = 0, S_ONE = 1, S_CHARGE = 2, S_UP = 3, S_NEUTRON = 4, S_ELECTRON = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ONE, dwellMs: null }],
  [{ idx: S_CHARGE, dwellMs: null }],
  [{ idx: S_UP, dwellMs: null }],
  [{ idx: S_NEUTRON, dwellMs: null }],
  [{ idx: S_ELECTRON, dwellMs: null }],
];
/** What each beat starts the bench with. Every beat must read right reached cold. */
const START = {
  [S_LENS]: [0, 0, 0],
  [S_ONE]: [0, 0, 0],
  [S_CHARGE]: [1, 0, 0],
  [S_UP]: [1, 0, 1],
  [S_NEUTRON]: [1, 0, 1],
  [S_ELECTRON]: [8, 8, 8],
};
const HINT = {
  [S_LENS]: 'the bench is ready',
  [S_ONE]: 'add a proton',
  [S_CHARGE]: 'add electrons',
  [S_UP]: 'hold the tray to count up',
  [S_NEUTRON]: 'add a neutron',
  [S_ELECTRON]: 'add or take electrons',
};
const ATOM = { x: 248, y: 196, r0: 64, dr: 30 };
const SLATE = { x: 20, y: 26, w: 412, h: 342 };
const CARD = { x: 444, y: 68, w: 224 };
const SHELF = 416;
const TRAYS = [
  { kind: 'p', x: 92 },
  { kind: 'n', x: 250 },
  { kind: 'e', x: 408 },
];
const HOLD_EVERY = 0.1;

export class AtomBuilderScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'An atom built one particle at a time. The reading card shows the name, the number of protons, the charge and the ' +
    'mass number. One proton on its own is hydrogen, still at a charge of plus one until electrons are added. A second proton ' +
    'changes the name to helium, and each proton after that needs its own electrons to keep the charge at zero. Adding ' +
    'neutrons to hydrogen leaves the name alone and only raises the mass. Taking an electron away raises the charge ' +
    'without changing the name.';

  static CONTROLS = [
    { type: 'button', id: 'p+', label: 'Add a proton' },
    { type: 'button', id: 'p-', label: 'Take a proton away' },
    { type: 'button', id: 'n+', label: 'Add a neutron' },
    { type: 'button', id: 'n-', label: 'Take a neutron away' },
    { type: 'button', id: 'e+', label: 'Add an electron' },
    { type: 'button', id: 'e-', label: 'Take an electron away' },
  ];

  constructor(container, config) {
    super(container, config);
    this._atom = new Atom();
    this._hold = null;
    this._holdT = 0;
    this._foundAt = -1;      // clock when the learner first unbalances a finished atom
  }

  lensRows(c) {
    const grey = mix(c.labelMuted, c.waste, 0.45);
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2);
          g.fillStyle = grey; g.fill();
          g.beginPath(); g.arc(x, y, 3.5, 0, Math.PI * 2);
          g.fillStyle = c.s6; g.fill();
        },
        text: 'the nucleus is 50,000x too small',
        sub: 'to draw beside its electrons',
      },
      {
        icon: (g, x, y) => {
          for (const [i, col] of [[-13, c.s6], [0, grey], [13, c.water]]) {
            g.beginPath(); g.arc(x + i, y, 6, 0, Math.PI * 2);
            g.fillStyle = col; g.fill();
          }
        },
        text: 'our colours, not the atom',
        sub: 'proton red, neutron grey, electron blue',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2);
          g.strokeStyle = c.accent; g.lineWidth = 2; g.stroke();
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2 + 0.6;
            g.beginPath(); g.arc(x + Math.cos(a) * 15, y + Math.sin(a) * 15, 3.5, 0, Math.PI * 2);
            g.fillStyle = c.water; g.fill();
          }
        },
        text: 'electrons drawn in rings',
        sub: 'a lie, told tomorrow',
      },
    ];
  }

  enter(stage) {
    const [p, n, e] = START[stage];
    this._atom.reset(p, n, e);
    this._hold = null;
    this._foundAt = -1;
  }

  isControlHidden() { return this.stage === S_LENS; }
  isControlDisabled(id) {
    // Nothing to hold while a press is repeating, so the button bar and the
    // trays never fight over the same particle.
    return this._hold != null && id !== this._hold;
  }

  onControlChange(id) {
    if (!this._guard(id) || id.length !== 2) return;
    this._atom.add(id[0], id[1] === '+' ? 1 : -1);
    this._after();
    this.requestUiUpdate?.();
  }

  /** The discovery: the name does not move when the electrons do. */
  _after() {
    if (this.stage !== S_ELECTRON || this._foundAt >= 0) return;
    if (this._atom.charge === 0) return;
    this._foundAt = this.clock;
    this.celebrate(CARD.x + CARD.w / 2, CARD.y + 62, 30);
  }

  pointerDown(p) {
    if (this.stage === S_LENS) return;
    const tray = TRAYS.find((t) => trayHit(p, t.x, SHELF));
    if (!tray) return;
    this._hold = tray.kind;
    this._holdT = 0;
    this._atom.add(tray.kind, 1);
    this._after();
  }

  pointerUp() { this._hold = null; }

  update(d) {
    if (this._hold) {
      this._holdT += d;
      while (this._holdT >= HOLD_EVERY) {
        this._holdT -= HOLD_EVERY;
        if (!this._atom.add(this._hold, 1)) { this._hold = null; break; }
        this._after();
      }
    }
    this._atom.spin(d);
  }

  busy() { return this._hold != null || this._atom.kick > 0; }

  draw(ctx, c, t) {
    const a = this._atom;
    drawWall(ctx, c);
    drawSlate(ctx, c, SLATE.x, SLATE.y, SLATE.w, SLATE.h);
    drawAtom(ctx, c, ATOM.x, ATOM.y, a, t, { r0: ATOM.r0, dr: ATOM.dr, ghost: a.p === 0 ? 3 : 0 });
    drawShelf(ctx, c, 16, 664, SHELF);
    for (const tray of TRAYS) drawTray(ctx, c, tray.x, SHELF, tray.kind, a, t, { mood: moodFor(tray.kind, a) });
    drawReadout(ctx, c, CARD.x, CARD.y, CARD.w, builderRows(c, a));
    if (this.stage === S_LENS) return;
    this._drawChips(ctx, c, t);
  }

  _drawChips(ctx, c, t) {
    const a = this._atom;
    const pulse = { scale: 1 + 0.05 * Math.sin(t * 5) };
    // what the bench is for, top left
    if (this.stage === S_UP && a.p > 1) {
      const done = a.p >= MAX_P;
      pill(ctx, c, done ? 'twenty: calcium' : `protons ${a.p} of ${MAX_P}`, 664, 30,
        { bg: done ? c.good : c.labelMuted, size: 14, align: 'right' });
    } else if (this.stage === S_NEUTRON && a.n > 0) {
      pill(ctx, c, a.n === 1 ? 'heavy hydrogen' : `hydrogen-${a.mass}`, 664, 30,
        { bg: c.warning, size: 14, align: 'right' });
    }
    // the one line the beat is about
    let text = HINT[this.stage], bg = c.accent, pop = null;
    if (this.stage === S_CHARGE && a.charge === 0) { text = 'charge: zero'; bg = c.good; }
    else if (this.stage === S_NEUTRON && a.n > 0) { text = 'still hydrogen'; bg = c.good; }
    else if (this.stage === S_ELECTRON && this._foundAt >= 0) { text = 'name did not move'; bg = c.good; }
    else if (this.stage === S_ONE && a.p > 0) { text = 'hydrogen'; bg = c.good; }
    if (this._foundAt >= 0 && this.stage === S_ELECTRON) {
      const q = popAt(this.clock - this._foundAt, 0);
      if (q) pop = q;
    }
    pill(ctx, c, text, ATOM.x, 492, { bg, size: 15, ...(pop ?? (bg === c.accent ? pulse : {})) });
    // where the charge went, on the electron beat only
    if (this.stage === S_ELECTRON && a.charge !== 0) {
      const q = popAt(this.age, 0.6);
      if (q) pill(ctx, c, a.charge > 0 ? 'lost an electron' : 'gained an electron', CARD.x + CARD.w / 2, CARD.y + 268,
        { bg: c.warning, size: 14, ...q });
    }
  }
}

/** The trays look like what they do: the proton is keen, the electron is dizzy. */
function moodFor(kind, a) {
  if (kind === 'p') return a.p === 0 ? 'strain' : 'happy';
  if (kind === 'n') return a.n === 0 ? 'oops' : 'happy';
  return a.e === 0 ? 'strain' : 'happy';
}
