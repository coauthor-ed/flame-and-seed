/**
 * MembraneBudgetScene-block - blk-l05-03-04-s02 (observe) and -s03 (what-if).
 * The cell as before, with the out-leg of its wall traffic cut. On the observe
 * slide the learner shuts the padlock on the fusion step, runs the half hour the
 * slide names, and watches the size, the pile of vesicles and the delivery rate
 * fall; then the nerve panel opens and the message to the muscle never leaves.
 * On the what-if slide the same model runs under one dial, so the two worlds
 * differ only by the fusion and the numbers are honest in both.
 *
 * Beats (splitSteps counts 4 on s02, 3 on s03):
 *   0 Lens   - the cell as before, but the block is a drawn padlock, and half
 *               an hour is eighteen seconds.
 *   1 Run    - shut the padlock, run 30 minutes: the wall goes in and never
 *               comes back, so the size falls and the pile builds.
 *   2 Read   - "products delivered outside": the bar falls to zero.
 *   3 Nerve  - the nerve panel: the bubble cannot fuse at the tip, so the muscle
 *               never moves. Toxin OFF, and it does.
 *   what-if: 0 setup (predict the third), 1 run (the dial), 2 nails.
 *
 * Canvas: the wall flowing in, the pile filling and the muscle's twitch are all
 * continuous motion, and this is the same cell the macrophage lesson drew, so it
 * is drawn in cross-section rather than as a table of cards. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, mix, pill, popAt, leader, alpha, darken, rr, drawClockIcon, drawCard } from '../shared/StoryKit.js';
import { drawTissue } from '../L05-03-01/MacrophageKit.js';
import {
  MembraneBudget, Nerve, CELL, CELL_NERVE, PANEL, NERVE, FLOW_OPEN, SPEED, MU, DOT,
  cargoCounts, drawReadouts, drawPadlock, drawFusePort, drawGhostCells,
} from './MembraneBudgetKit.js';

const O_LENS = 0, O_RUN = 1, O_READ = 2, O_NERVE = 3;
const W_SETUP = 10, W_RUN = 11, W_NAILS = 12;

const MAP_OBSERVE = [
  [{ idx: O_LENS, dwellMs: null }],
  [{ idx: O_RUN, dwellMs: null }],
  [{ idx: O_READ, dwellMs: null }],
  [{ idx: O_NERVE, dwellMs: null }],
];
// tools/beat-check reads this one statically, so it stays a literal (0..3 = O_LENS..O_NERVE).
const MAP_WHATIF = [
  [{ idx: W_SETUP, dwellMs: null }],
  [{ idx: W_RUN, dwellMs: null }],
  [{ idx: W_NAILS, dwellMs: null }],
];

const TIMES = String.fromCharCode(215);
const TAU = Math.PI * 2;

const RATE = {
  slow: { every: 1.42, n: 13 },
  normal: { every: 1.0, n: 18 },
  fast: { every: 0.62, n: 29 },
};

export class MembraneBudgetSceneBlock extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],
    [{ idx: 1, dwellMs: null }],
    [{ idx: 2, dwellMs: null }],
    [{ idx: 3, dwellMs: null }],
  ];
  /** The two slides have different beat counts, so each gets its own map and stage ids. */
  static BEAT_MAPS = { 4: MAP_OBSERVE, 3: MAP_WHATIF };
  static LENS_STAGE = O_LENS;
  static ARIA_LABEL =
    'A cell whose wall traffic runs both ways. Shut the padlock on the fusion step and run half an hour: eighteen ' +
    'bubbles of wall are swallowed and never returned, so the cell goes from 20.0 micrometres across to 17.7 and ' +
    '22 per cent of its wall is gone, while eighteen vesicles carrying cutters, hormones and fence pile up inside ' +
    'and the rate of delivery to the outside falls from three products a minute to none. Open the nerve panel and ' +
    'send a message: with the toxin switched off the bubble fuses, the signal crosses the gap and the muscle ' +
    'contracts; with the toxin on it cannot fuse, the signal never leaves the nerve ending, and the muscle never ' +
    'moves at all.';

  static CONTROLS = [
    { type: 'button', id: 'block', label: 'Block the exit' },
    { type: 'button', id: 'run', label: 'Run 30 minutes' },
    { type: 'select', id: 'rate', label: 'Swallow rate:', options: [
      { value: 'slow', label: 'slow' },
      { value: 'normal', label: 'normal' },
      { value: 'fast', label: 'fast' },
    ] },
    { type: 'button', id: 'panel', label: 'Close the nerve panel' },
    { type: 'button', id: 'toxinoff', label: 'Toxin in the nerve: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'toxinnon', label: 'Toxin in the nerve: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'send', label: 'Send a message' },
    { type: 'button', id: 'off', label: 'Exocytosis blocked: OFF', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Exocytosis blocked: ON', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._m = new MembraneBudget();
    this._n = new Nerve();
    this._rate = 'normal';
    this._panel = false;
    this._verdictAge = -1;
    this._labelAge = -1;
    this._dialled = false;
    this._nerveStep = 0;
    this._toxin = true;
    this._flags = [false, false, false];
    this._flagAt = [-1, -1, -1];
    this._hint = false;
  }

  // -- beats ----------------------------------------------------------------------

  get whatif() { return this.stage >= W_SETUP; }

  enter(stage) {
    this._m.reset();
    this._n.reset();
    this._panel = false;
    this._verdictAge = -1;
    this._labelAge = -1;
    this._dialled = false;
    this._nerveStep = 0;
    this._toxin = true;
    this._flags = [false, false, false];
    this._flagAt = [-1, -1, -1];
    this._hint = false;
    this.mode = '';
    this._m.cx = CELL.x;
    this._m.cy = CELL.y;
    if (stage === O_READ) {
      // the paragraph is about the number, so the run must be under way even if
      // the learner lands on this beat first
      this._m.block();
      this._run();
    } else if (stage === O_NERVE) {
      this._m.block();
      this._m.fastForward();
      this._openPanel(true);
    } else if (stage === W_RUN) {
      this.mode = 'off';
    } else if (stage === W_NAILS) {
      this._setWorld('on', true);
    }
  }

  // -- controls -------------------------------------------------------------------

  isControlHidden(id) {
    const wi = this.whatif;
    if (wi) return id === 'off' || id === 'on' ? this.stage < W_RUN : true;
    if (id === 'block' || id === 'run' || id === 'rate') return this.stage !== O_RUN && this.stage !== O_READ;
    return this.stage !== O_NERVE;
  }

  isControlDisabled(id) {
    const running = this._m.state === 'running' || this._m.busy;
    if (id === 'block') return this._m.state !== 'open';
    if (id === 'run') return running;
    if (id === 'rate') return running;
    if (id === 'send') return this._n.busy;
    return false;
  }

  getControlValue(id) { return id === 'rate' ? this._rate : undefined; }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'block') this._block();
    else if (id === 'run') this._run();
    else if (id === 'rate') {
      this._rate = value in RATE ? value : 'normal';
      this._m.every = RATE[this._rate].every;
      this._m.nSwallow = RATE[this._rate].n;
    } else if (id === 'panel') this._openPanel(!this._panel);
    else if (id === 'toxinoff' || id === 'toxinnon') {
      this._toxin = id === 'toxinnon';
      this.mode = id;
      this._n.toxin = this._toxin;
    } else if (id === 'send') this._send();
    else if (id === 'off' || id === 'on') this._setWorld(id, false);
    this.requestUiUpdate?.();
  }

  _block() {
    if (this._m.block()) {
      this._hint = true;
      this.requestUiUpdate?.();
    }
  }

  _run() {
    this._m.run();
    this._flags = [false, false, false];
    this._flagAt = [-1, -1, -1];
    this.requestUiUpdate?.();
  }

  _setWorld(mode, instant) {
    this.mode = mode;
    this._dialled = true;
    this._m.reset();
    this._n.reset();
    this._m.cx = CELL.x;
    this._m.cy = CELL.y;
    this._m.every = RATE[this._rate].every;
    this._m.nSwallow = RATE[this._rate].n;
    this._panel = false;
    this._verdictAge = -1;
    this._labelAge = -1;
    this._flags = [false, false, false];
    this._flagAt = [-1, -1, -1];
    this._toxin = mode === 'on';
    this._nerveStep = 0;
    if (mode === 'on') this._m.block();
    this._m.run();
    if (instant) {
      this._m.fastForward();
      this._openPanel(true);
      this._n.held = mode === 'on' ? 3 : 0;
      this._n.sent = mode === 'on' ? 3 : 1;
      this._n.refused = mode === 'on' ? 3 : 0;
      this._n.arrived = mode === 'on' ? 0 : 1;
      this._nerveStep = 3;
      this._labelAge = 0;
      this._verdictAge = 0;
    }
  }

  _openPanel(on) {
    this._panel = on;
    if (on) {
      this._n.toxin = this._toxin;
      this.mode = this._toxin ? 'toxinnon' : 'toxinoff';
    } else if (this.stage === O_NERVE) {
      this.mode = '';
    }
    this.requestUiUpdate?.();
  }

  _send() {
    if (this._n.send()) {
      this._toxin = this._n.toxin;
      this.requestUiUpdate?.();
    }
  }

  // -- pointer --------------------------------------------------------------------

  pointerUp(p) {
    if (this._panel) {
      const G = PANEL;
      if (p.x > G.x && p.x < G.x + G.w && p.y > 280 && p.y < 480) this._send();
      return;
    }
    if (this.stage !== O_RUN || this._m.busy) return;
    const port = this._m.outPort;
    if (Math.hypot(p.x - port.x, p.y - port.y) < 46) { this._block(); return; }
    if (this._m.state === 'blocked') this._run();
  }

  // -- frame ----------------------------------------------------------------------

  update(d) {
    const m = this._m;
    m.step(d);
    if (this._panel) this._n.step(d);
    for (const e of m.events) this._onCellEvent(e);
    m.events.length = 0;
    for (const e of this._n.events) this._onNerveEvent(e);
    this._n.events.length = 0;
    if (this._verdictAge >= 0 && this._verdictAge < 3) this._verdictAge += d;
    if (this._labelAge >= 0 && this._labelAge < 4) this._labelAge += d;
    this._script(d);
  }

  _onCellEvent(e) {
    const m = this._m;
    if (e === 'done') {
      this._verdictAge = 0;
      this.celebrate(m.cx, m.cy - 40, 24);
      this.requestUiUpdate?.();
    }
    const want = [m.R < m.r0 * 0.97, m.waiting >= 3, m.flowRate === 0];
    for (let i = 0; i < 3; i++) {
      if (want[i] && !this._flags[i]) { this._flags[i] = true; this._flagAt[i] = this.age; }
    }
  }

  _onNerveEvent(e) {
    if (e === 'arrived') this.celebrate(NERVE.axX, 386, 10);
    if (e === 'refused' && this._toxin && this._n.refused >= 2 && this._verdictAge < 0) {
      // the learner has now watched it work and then watched it fail: the finding
      this._verdictAge = 0;
      this.celebrate(NERVE.axX, 386, 20);
    }
    this.requestUiUpdate?.();
  }

  /** The what-if's own sequence: run, then the nerve panel, then the sim's label. */
  _script(d) {
    if (!this.whatif) return;
    if (this._nerveStep === 0) {
      if (this._m.state !== 'done' || this._m.busy) return;
      this._nerveStep = 1;
      this._openPanel(true);
      this._n.toxin = this._toxin;
      this.mode = this._toxin ? 'toxinnon' : 'toxinoff';
      this._n.send();
      return;
    }
    if (this._nerveStep === 1 && !this._n.busy) {
      this._nerveStep = 2;
      this._labelAge = 0;
      this.celebrate(NERVE.axX, 386, this._toxin ? 22 : 14);
    }
  }

  busy() {
    if (this._m.busy) return true;
    if (this._panel && this._n.busy) return true;
    if (this.whatif && this._nerveStep > 0 && this._nerveStep < 2) return true;
    return false;
  }

  // -- the Lens card --------------------------------------------------------------

  lensRows(c) {
    return [
      { icon: (g, x, y, tt) => drawClockIcon(g, c, x, y, tt), text: 'the half hour runs in 18 s' },
      {
        icon: (g, x, y) => drawPadlock(g, c, x, y, 0.52, true, 0),
        text: 'the block is a drawn padlock', sub: 'really a toxin that cuts proteins',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 16, y - 12, 32, 24, 6);
          g.strokeStyle = alpha(c.accent, 0.95);
          g.lineWidth = 2.5;
          g.setLineDash([4, 4]);
          g.stroke();
          g.setLineDash([]);
        },
        text: 'the nerve panel is a preview', sub: 'and is not labelled',
      },
    ];
  }

  // -- drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawTissue(ctx, c);
    drawGhostCells(ctx, c, t);
    const m = this._m;
    if (this._panel) m.cx = CELL_NERVE.x; else m.cx = CELL.x;
    m.cy = this._panel ? CELL_NERVE.y : CELL.y;
    m.drawCell(ctx, c, t);
    drawFusePort(ctx, c, m, m.outPort.a, { glow: m.state === 'open' ? 0.5 + 0.4 * Math.sin(t * 4) : 0 });
    this._gate(ctx, c, t);
    this._portChips(ctx, c, t);
    if (this._panel) {
      drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
      this._n.draw(ctx, c, t);
      this._panelChips(ctx, c, t);
    } else {
      drawReadouts(ctx, c, {
        size: m.sizeUm.toFixed(1),
        wall: m.wallUsed,
        waiting: m.waiting,
        cargo: cargoCounts(m.waiting),
        flow: m.state === 'open' ? 1 : m.flow / FLOW_OPEN,
        rate: m.flowRate,
        t,
        highlight: this.stage === O_READ ? 2 : this._verdictAge >= 0 ? 0 : -1,
      });
    }
    pill(ctx, c, `the cell ${DOT} ${(2 * m.r0 / 16).toFixed(0)} ${MU}m to start`, 16, 30, {
      bg: c.labelMuted, size: 14, align: 'left',
    });
    this._clockFace(ctx, c, t);
    this._beatChips(ctx, c, t);
  }

  /** The padlock, sitting on the fusion step, and the ring that asks for a tap. */
  _gate(ctx, c, t) {
    const m = this._m;
    const p = m.outPort;
    const closed = m.state !== 'open';
    const px = p.x + Math.cos(p.a) * 30, py = p.y + Math.sin(p.a) * 30;
    if (!closed && this.stage === O_RUN && !m.busy) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, 30 + 5 * Math.sin(t * 4), 0, TAU);
      ctx.strokeStyle = alpha(c.accent, 0.85);
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.restore();
    }
    drawPadlock(ctx, c, px, py, 1.05, closed, t);
  }

  /** The two legs named, and the two rooms, which is all this picture says. */
  _portChips(ctx, c, t) {
    const m = this._m;
    if (this._panel) return;
    const pin = m.inPort, pout = m.outPort;
    const blocked = m.state !== 'open';
    pill(ctx, c, 'in by vesicle', pin.x - 40, pin.y + 26, {
      bg: c.s3, size: 14, align: 'center', ...(popAt(this.age, 0.2) || {}),
    });
    pill(ctx, c, blocked ? 'out-leg cut' : 'out by vesicle', 338, 126, {
      bg: blocked ? c.bad : c.s4, size: 14, align: 'center', ...(popAt(this.age, 0.45) || {}),
    });
    // The room labels step aside once the pile has covered the cell: then the
    // pile is the thing to read, and a chip on top of it would say nothing.
    const a = Math.max(0, 1 - m.waiting / 7);
    if (a <= 0.02) return;
    const L = m.lysosome, Wk = m.workshop;
    const r = pill(ctx, c, 'lysosome', 150, 436, { bg: c.labelMuted, size: 14, alpha: a });
    leader(ctx, r.x0 + r.w / 2, r.y0, L.x, L.y + L.r - 4, alpha(c.labelMuted, 0.8 * a));
    const r2 = pill(ctx, c, 'workshop', 332, 426, { bg: c.s5, size: 14, alpha: a });
    leader(ctx, r2.x0 + r2.w / 2, r2.y0, Wk.x, Wk.y + 12, alpha(c.s5, 0.8 * a));
  }

  /** The half hour, as a clock face that fills: no live digits to go stale. */
  _clockFace(ctx, c, t) {
    if (this._panel) return;
    const x = 108, y = 92, r = 26;
    const u = this._m.state === 'open' ? 0 : Math.min(1, this._m.runT / this._m.runS);
    ctx.beginPath();
    ctx.arc(x, y + 3, r, 0, TAU);
    ctx.fillStyle = darken(c.bgSurface, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = mix(c.bgSurface, c.s5, 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha(c.labelMuted, 0.75);
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4));
      ctx.lineTo(x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8));
      ctx.strokeStyle = alpha(c.labelMuted, i % 3 ? 0.3 : 0.7);
      ctx.lineWidth = i % 3 ? 2 : 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    if (u > 0.002) {
      ctx.beginPath();
      ctx.arc(x, y, r - 7, -Math.PI / 2, -Math.PI / 2 + TAU * u);
      ctx.strokeStyle = u >= 1 ? c.warning : c.s5;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(t * 1.2 - Math.PI / 2) * (r - 11), y + Math.sin(t * 1.2 - Math.PI / 2) * (r - 11));
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    const p = popAt(this.age, 0.15);
    if (p) pill(ctx, c, `30 min ${DOT} ${SPEED}${TIMES} faster`, x, y + r + 17, { bg: c.labelMuted, size: 14, ...p });
  }

  _panelChips(ctx, c, t) {
    const n = this._n;
    pill(ctx, c, 'nerve', PANEL.x + PANEL.w - 16, PANEL.y + 22, {
      bg: c.s5, size: 14, align: 'right', ...(popAt(this.age, 0.2) || {}),
    });
    if (n.phase !== 'fuse' && n.phase !== 'refuse') {
      pill(ctx, c, 'the cleft', NERVE.musX0 + 6, NERVE.cleftY, { bg: c.labelMuted, size: 14, align: 'left' });
    }
    pill(ctx, c, 'muscle', NERVE.musX1 - 6, NERVE.musY1 + 16, { bg: c.s4, size: 14, align: 'right' });
    // the record the learner is building, in the free strip under the cell
    let x = 16;
    const rows = [
      ['sent', String(n.sent), c.s5],
      ['arrived', String(n.arrived), n.arrived ? c.good : c.bad],
      ['stuck', String(n.refused), c.bad],
    ];
    for (const [k, v, col] of rows) {
      const r = pill(ctx, c, k + ' ' + v, x, 502, { bg: col, size: 14, align: 'left' });
      x = r.x0 + r.w + 8;
    }
    const tag = n.toxin ? 'fusion cut' : 'fusion works';
    pill(ctx, c, tag, 16, 470, {
      bg: n.toxin ? c.bad : c.good, size: 14, align: 'left', ...(popAt(this.age, 0.35) || {}),
    });
    if (n.sent === 0) {
      pill(ctx, c, 'tap the muscle', NERVE.axX, 504, {
        bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5),
      });
    }
  }

  _beatChips(ctx, c, t) {
    // the what-if's own chips keep drawing once the nerve panel has taken the
    // right half, so the sim's label is not lost the moment the panel opens
    if (this.whatif) {
      this._whatifChips(ctx, c, t);
      return;
    }
    if (this._panel) {
      if (this._verdictAge >= 0 && this._n.toxin) {
        const p = popAt(this._verdictAge, 0.1);
        if (p) pill(ctx, c, 'the muscle never moves', 176, 96, { bg: c.bad, size: 16, display: true, ...p });
      }
      return;
    }
    if (this.stage === O_LENS) return;

    if (this.stage === O_RUN || this.stage === O_READ) {
      if (!this._m.busy && this._m.state === 'open') {
        pill(ctx, c, 'tap the padlock', W / 2, 500, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      if (!this._m.busy && this._m.state === 'blocked') {
        pill(ctx, c, 'now run 30 minutes', W / 2, 500, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
        return;
      }
      const notes = [
        ['the size falls', c.warning, this._flags[0]],
        ['the pile builds', c.s2, this._flags[1]],
        ['nothing gets out', c.bad, this._flags[2]],
      ];
      let x = 16;
      notes.forEach(([txt, col], i) => {
        if (!this._flags[i]) return;
        const r = pill(ctx, c, txt, x, 500, {
          bg: col, size: 14, align: 'left', ...(popAt(this.age - this._flagAt[i], 0) || {}),
        });
        x = r.x0 + r.w + 8;
      });
      return;
    }
  }

  _whatifChips(ctx, c, t) {
    if (this.stage === W_SETUP) {
      const p = popAt(this.age, 0.4);
      if (p) pill(ctx, c, 'predict first', 352, 62, { bg: c.warning, size: 15, ...p });
      let x = 16;
      for (const [txt, col] of [['it gets smaller', c.s5], ['it fills up', c.s2]]) {
        const r = pill(ctx, c, txt, x, 500, { bg: col, size: 14, align: 'left', ...(popAt(this.age, 0.6) || {}) });
        x = r.x0 + r.w + 8;
      }
      const q = popAt(this.age, 0.95);
      if (q) pill(ctx, c, 'and the third?', x, 500, { bg: c.accent, size: 15, align: 'left', ...q });
      return;
    }
    if (this._nerveStep < 1) {
      if (!this._dialled) {
        pill(ctx, c, 'turn the dial', W / 2, 500, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
      } else {
        let x = 16;
        const notes = [['the wall goes in', c.s5], ['the pile builds', c.s2], ['nothing gets out', c.bad]];
        notes.forEach(([txt, col], i) => {
          if (!this._flags[i]) return;
          const r = pill(ctx, c, txt, x, 500, {
            bg: col, size: 14, align: 'left', ...(popAt(this.age - this._flagAt[i], 0) || {}),
          });
          x = r.x0 + r.w + 8;
        });
      }
      return;
    }
    if (this._labelAge >= 0) {
      const a = popAt(this._labelAge, 0.15);
      if (a) {
        pill(ctx, c, 'the third: the nerve', 176, 120, { bg: c.s5, size: 16, display: true, ...a });
      }
      const b = popAt(this._labelAge, 0.9);
      if (b) {
        pill(ctx, c, this._toxin ? 'this is what the toxin does' : 'an ordinary cell', 16, 128, {
          bg: this._toxin ? c.bad : c.good, size: 14, align: 'left', ...b,
        });
      }
      const d = popAt(this._labelAge, 1.7);
      if (d) {
        pill(ctx, c, this._toxin ? 'and why it stops breathing' : 'and the muscle moves', 16, 164, {
          bg: this._toxin ? c.warning : c.s2, size: 14, align: 'left', ...d,
        });
      }
      return;
    }
    if (this.stage === W_NAILS) {
      let x = 16;
      for (const [txt, col] of [['mute', c.bad], ['shrinking', c.warning], ['stuffed', c.s2]]) {
        const r = pill(ctx, c, txt, x, 500, { bg: col, size: 14, align: 'left', ...(popAt(this.age, 0.3) || {}) });
        x = r.x0 + r.w + 8;
      }
      const q = popAt(this.age, 0.8);
      if (q) pill(ctx, c, 'exocytosis', 16, 92, { bg: c.s5, size: 18, display: true, align: 'left', ...q });
    }
  }
}
