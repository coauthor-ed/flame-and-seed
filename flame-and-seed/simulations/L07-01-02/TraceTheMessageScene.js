/**
 * TraceTheMessageScene - blk-l07-01-02-s02 (observe). Startle the body and
 * follow one adrenaline molecule from the gland above the kidney, through the
 * blood, onto a receptor in the liver cell wall; test what the enzyme in that
 * wall makes; then pass the message down the chain of folds, one phosphate at
 * a time, until the sugar bank pays out.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens    - the body map is a cartoon, the blood is a river with a clock,
 *               the molecules inside the cell are drawn in their real shapes,
 *               and the tests are stand-ins.
 *   1 Trace   - the learner startles the body; the messenger leaves the gland,
 *               travels the river and lands on the liver wall; at body second
 *               20 the sugar pours out and the heart starts racing.
 *   2 Fit     - the fit at the wall, the enzyme lit, cyclic AMP streaming out;
 *               the learner runs the four tests and names the ring.
 *   3 Chain   - the learner passes the message along, one phosphate per step,
 *               and the bank pays out.
 *
 * Canvas: blood flowing, a bead travelling, rings streaming, beads flying out
 * of the bank. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, leader, drawCard, drawWall, drawShelf, font, mix } from '../shared/StoryKit.js';
import {
  LAY_TRACE, LAY_WALL, LAY_CHAIN, TraceRun, WallRun, Relay, TESTS, CHAIN, hit, smooth,
  drawAdrenaline, drawTestRow, drawMembrane, drawReceptor, drawCyclase, drawCAMP,
  drawRelay, drawBank, drawSugar, drawP,
} from './SignalKit.js';

const S_LENS = 0, S_TRACE = 1, S_FIT = 2, S_CHAIN = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_TRACE, dwellMs: null }],
  [{ idx: S_FIT, dwellMs: null }],
  [{ idx: S_CHAIN, dwellMs: null }],
];
const ROW_Y = [116, 178, 240, 302];
const TALLY_SLOTS = 16;

export class TraceTheMessageScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A cartoon body with a gland above the kidney. Startle it: one adrenaline molecule leaves the gland, ' +
    'crosses the blood and reaches the liver cell wall in 3 seconds, and at 20 seconds the liver pours sugar ' +
    'into the blood while the heart races. At the wall the messenger fits a receptor, the receptor\'s inside ' +
    'face switches on an enzyme built into the wall, and that enzyme makes cyclic AMP, hundreds a second. ' +
    'Tests: it is a nucleotide, it is not a protein, it does carry a phosphate, so it is cyclic AMP. Passing ' +
    'the message along the chain adds one phosphate at each of three steps, and the sugar bank pays out.';

  static CONTROLS = [
    { type: 'button', id: 'startle', label: 'Startle the body' },
    { type: 'button', id: 'send', label: 'Send one messenger' },
    { type: 'button', id: 'next', label: 'Pass the message' },
  ];

  constructor(container, config) {
    super(container, config);
    this._trace = new TraceRun();
    this._wall = new WallRun();
    this._relay = new Relay();
    this._landedAge = -1;
    this._namedAge = -1;
    this._chainAge = -1;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => { rr(g, x - 8, y - 11, 16, 22, 7); g.fillStyle = mix(c.s8, c.warning, 0.32); g.fill(); },
        text: 'the body map is a cartoon', sub: 'a diagram, drawn by hand' },
      { icon: (g, x, y, t) => { g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fillStyle = c.warning; g.fill(); g.strokeStyle = c.bgDeep; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t * 5) * 8, y + Math.sin(t * 5) * 8); g.stroke(); },
        text: 'the blood is a river, with a clock', sub: 'the clock runs 4\u00d7 life' },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x - 6, y + 1, 5, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill(); g.beginPath(); g.arc(x + 5, y - 4, 4, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(x + 5, y + 6, 4, 0, Math.PI * 2); g.fill(); },
        text: 'in the cell, the shapes are real', sub: "yesterday's relay, drawn as itself" },
      { icon: (g, x, y) => { g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.strokeStyle = c.warning; g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(x, y, 3, 0, Math.PI * 2); g.fillStyle = c.s3; g.fill(); },
        text: 'the tests are stand-ins', sub: 'for the chemistry that named them' },
    ];
  }

  enter(stage) {
    if (stage === S_TRACE) this._trace.reset();
    if (stage === S_FIT) { this._wall.reset(); this._namedAge = -1; }
    if (stage === S_CHAIN) { this._relay.reset(); this._chainAge = -1; }
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'startle') return this.stage !== S_TRACE;
    if (id === 'send') return this.stage !== S_FIT;
    return this.stage !== S_CHAIN;
  }

  isControlDisabled() { return this.busy(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'startle') this._startle();
    else if (id === 'send') this._wall.start();
    else if (id === 'next') this._relay.tap(this._relay.at);
    this.requestUiUpdate?.();
  }

  _startle() {
    const r = this._trace;
    if (r.busy) return;
    if (r.over) r.reset();
    r.start();
  }

  pointerUp(p) {
    if (this.stage === S_TRACE) {
      const b = LAY_TRACE.panel;
      if (hit(p, b.x, b.y, b.w, b.h)) this._startle();
      return;
    }
    if (this.stage === S_FIT) {
      for (const q of TESTS) {
        if (hit(p, LAY_WALL.rowX, ROW_Y[TESTS.indexOf(q)], LAY_WALL.rowW, LAY_WALL.rowH)) {
          if (this._wall.tap(q.key)) this.requestUiUpdate?.();
          return;
        }
      }
      return;
    }
    if (this.stage === S_CHAIN) {
      if (this._relay.busy) return;
      for (let i = 0; i < CHAIN.length; i++) {
        const l = LAY_CHAIN.links[i];
        if (Math.hypot(p.x - l.x, p.y - l.y) < 46) { this._relay.tap(i); return; }
      }
    }
  }

  update(d) {
    const tr = this._trace;
    if (tr.t >= 0) {
      const ev = tr.step(d);
      if (ev === 'done' && this._landedAge < 0) {
        this._landedAge = 0;
        this.celebrate(169, 250, 22);
      }
    }
    const wr = this._wall;
    if (wr.t >= 0) wr.step(d);
    const rl = this._relay;
    rl.step(d);
    if (rl.pouredOut && this._chainAge < 0) {
      this._chainAge = 0;
      this.celebrate(LAY_CHAIN.bank.x, 196, 30);
    }
    if (this._landedAge >= 0) this._landedAge += d;
    if (this._namedAge >= 0) this._namedAge += d;
    if (this._chainAge >= 0) this._chainAge += d;
    if (this._wall.tested && this._namedAge < 0) {
      this._namedAge = 0;
      this.celebrate(LAY_WALL.rowX + 100, 302, 24);
    }
  }

  busy() {
    // Only the model on this beat counts: a run left over from the previous beat
    // must not lock the controls of the next one.
    if (this.stage === S_TRACE && this._trace.busy) return true;
    if (this.stage === S_FIT && this._wall.busy) return true;
    if (this.stage === S_CHAIN && this._relay.busy) return true;
    return (this._namedAge >= 0 && this._namedAge < 0.9) || (this._chainAge >= 0 && this._chainAge < 0.9);
  }

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 470);
    if (this.stage === S_TRACE) this._drawTrace(ctx, c, t);
    else if (this.stage === S_FIT) this._drawFit(ctx, c, t);
    else if (this.stage === S_CHAIN) this._drawChain(ctx, c, t);
    else this._drawLensBeat(ctx, c, t);
  }

  _drawLensBeat(ctx, c, t) {
    const L = LAY_TRACE;
    drawCard(ctx, c, L.panel.x, L.panel.y, L.panel.w, L.panel.h);
    this._trace.draw(ctx, c, t);
    pill(ctx, c, 'the body map', L.panel.x + 12, L.panel.y, { bg: c.labelMuted, size: 14, align: 'left' });
  }

  // -- beat 1: the blood river and the clock ----------------------------------------------------------

  _drawTrace(ctx, c, t) {
    const L = LAY_TRACE, r = this._trace;
    drawCard(ctx, c, L.panel.x, L.panel.y, L.panel.w, L.panel.h);
    pill(ctx, c, 'the body map', L.panel.x + 12, L.panel.y, { bg: c.labelMuted, size: 14, align: 'left' });
    r.draw(ctx, c, t);

    // the clock card
    drawCard(ctx, c, L.clock.x, L.clock.y, L.clock.w, L.clock.h);
    pill(ctx, c, 'the clock', L.clock.x + 12, L.clock.y, { bg: c.labelMuted, size: 14, align: 'left' });
    const b = Math.floor(r.bodyT);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 34, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${b} s`, 420, 120);
    pill(ctx, c, '4\u00d7 life', 420, 162, { bg: c.s3, size: 14 });
    const where = r.t < 0 || r.u < 0.02 ? 0 : r.u < 1 ? 1 : 2;
    const names = ['gland', 'blood', 'liver'];
    let x = L.clock.x + 12;
    names.forEach((n, i) => {
      const on = i === where;
      x += pill(ctx, c, n, x, 194, { bg: on ? c.accent : c.labelMuted, size: 14, align: 'left' }).w + 8;
    });

    // the record
    drawCard(ctx, c, L.rec.x, L.rec.y, L.rec.w, L.rec.h);
    pill(ctx, c, 'the trace', L.rec.x + 12, L.rec.y, { bg: c.labelMuted, size: 14, align: 'left' });
    const rows = [
      { label: 'the gland fires', at: 300, done: r.fired, tag: '0 s' },
      { label: 'reaches the liver', at: 354, done: r.landedOnce, tag: '3 s' },
      { label: 'sugar pours out', at: 408, done: r.sugared, tag: '20 s' },
    ];
    for (const row of rows) {
      drawTestRow(ctx, c, L.rec.x + 12, row.at, 302, 48, {
        label: row.label, mark: row.done ? 'yes' : 'todo', tag: row.tag, live: !row.done,
      });
    }
    if (this._landedAge >= 0) {
      const p = popAt(this._landedAge, 0.25);
      if (p) pill(ctx, c, 'one messenger, millions of beads', L.rec.x + L.rec.w / 2, 462, { bg: c.good, size: 15, ...p });
    }
    if (r.t < 0) {
      pill(ctx, c, 'tap the body', 169, 462, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  // -- beat 2: the fit at the wall, and the tests ------------------------------------------------------

  _drawFit(ctx, c, t) {
    const L = LAY_WALL, w = this._wall, m = L.mem;
    drawCard(ctx, c, L.card.x, L.card.y, L.card.w, L.card.h);
    const above = mix(c.bgSurface, c.glass, 0.16);
    rr(ctx, m.x0 - 10, m.y - 118, m.x1 - m.x0 + 20, 118, 10);
    ctx.fillStyle = above;
    ctx.fill();
    rr(ctx, m.x0 - 10, m.y + m.h, m.x1 - m.x0 + 20, 176, 10);
    ctx.fillStyle = mix(c.bgSurface, c.broth, 0.1);
    ctx.fill();
    drawMembrane(ctx, c, m);
    drawReceptor(ctx, c, L.receptor.x, m.y, m.h, { fit: w.fit, inside: w.inside, scale: 1.2 });
    if (w.t >= 0) {
      const ay = m.y - 30 - 116 * (1 - w.fit);
      drawAdrenaline(ctx, c, L.receptor.x, ay, 0.8 + 0.35 * w.fit, t, w.fit > 0.65 ? 'dock' : 'go');
    }
    drawCyclase(ctx, c, L.cyclase.x, m.y, m.h, w.on, t);
    for (const r of w.rings) {
      if (r.life < 0) continue;
      ctx.save();
      ctx.globalAlpha *= Math.max(0, Math.min(1, (r.max - r.life) / 0.5));
      drawCAMP(ctx, c, r.x, r.y, 1, t);
      ctx.restore();
    }
    drawBank(ctx, c, 100, 348, 1);
    pill(ctx, c, 'the sugar bank', 100, 300, { bg: c.broth, size: 14 });
    pill(ctx, c, 'in the blood', 216, 88, { bg: c.s1, size: 15 });
    if (w.on > 0.05) {
      pill(ctx, c, 'an enzyme in the wall', 300, 118, { bg: c.s3, size: 14 });
      leader(ctx, 300, 132, 300, 168, c.s3, 0.9);
    }
    pill(ctx, c, 'inside the liver cell', 250, 400, { bg: c.broth, size: 15 });
    pill(ctx, c, 'hundreds a second', 250, 452, { bg: c.labelMuted, size: 14 });

    // the record of tests
    drawCard(ctx, c, L.card2.x, L.card2.y, L.card2.w, L.card2.h);
    pill(ctx, c, 'your tests', L.card2.x + 12, L.card2.y, { bg: c.labelMuted, size: 14, align: 'left' });
    TESTS.forEach((q, i) => {
      const done = !!w.tests[q.key];
      const isName = q.key === 'name';
      drawTestRow(ctx, c, L.rowX, ROW_Y[i], L.rowW, L.rowH, {
        label: done && isName ? 'cyclic AMP' : q.label,
        mark: done ? q.mark : 'todo',
        tag: done && !isName ? q.answer : undefined,
        live: !done,
      });
    });
    pill(ctx, c, 'cyclic AMP made', 546, 350, { bg: c.s3, size: 14 });
    const tally = w.tally;
    for (let i = 0; i < TALLY_SLOTS; i++) {
      const col = i % 8, row = Math.floor(i / 8);
      ctx.save();
      ctx.globalAlpha *= i < tally ? 1 : 0.2;
      drawCAMP(ctx, c, 428 + col * 28, 386 + row * 36, 0.72, t);
      ctx.restore();
    }
    if (!w.tests.nuc) {
      pill(ctx, c, 'tap a test', 546, 462, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._namedAge >= 0) {
      const p = popAt(this._namedAge, 0.2);
      if (p) pill(ctx, c, 'a ring bent out of ATP', 546, 462, { bg: c.good, size: 15, ...p });
    }
  }

  // -- beat 3: the chain of folds ---------------------------------------------------------------------

  _drawChain(ctx, c, t) {
    const L = LAY_CHAIN, r = this._relay;
    drawCard(ctx, c, L.card.x, L.card.y, L.card.w, L.card.h);
    pill(ctx, c, 'the relay', L.card.x + 12, L.card.y, { bg: c.labelMuted, size: 14, align: 'left' });
    const names = ['cyclic AMP', 'enzyme 1', 'enzyme 2', 'phosphorylase'];
    for (let i = 0; i < CHAIN.length; i++) {
      const l = L.links[i];
      const key = CHAIN[i].key;
      if (key === 'camp') {
        drawCAMP(ctx, c, l.x, l.y - 4, 1.7, t);
        if (r.spun) pill(ctx, c, 'fits a pocket', l.x, l.y - 46, { bg: c.accent, size: 14 });
      } else {
        drawRelay(ctx, c, l.x, l.y, { on: r.on[i], phos: r.phos[i], t, col: c[CHAIN[i].col] });
      }
      pill(ctx, c, names[i], l.x, 252, {
        bg: r.on[i] ? c[CHAIN[i].col] : c.labelMuted, size: 14,
      });
    }
    if (r.fly >= 0) {
      const a = L.links[r.fly - 1], b = L.links[r.fly];
      const u = Math.min(1, r.flyT / 0.62);
      const e = smooth(u);
      drawP(ctx, c, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e - Math.sin(e * Math.PI) * 34, 8);
    }
    drawBank(ctx, c, L.bank.x, L.bank.y, 1 - r.pouring);
    for (const b of r.out) {
      ctx.save();
      ctx.globalAlpha *= Math.max(0, 1 - b.life / b.max);
      drawSugar(ctx, c, b.x, b.y, 10);
      ctx.restore();
    }
    if (r.finished) pill(ctx, c, 'to the blood', 566, 100, { bg: c.broth, size: 15 });

    // the tally
    const f = L.foot;
    drawCard(ctx, c, f.x, f.y, f.w, f.h);
    pill(ctx, c, 'the tally', f.x + 16, f.y, { bg: c.labelMuted, size: 14, align: 'left' });
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 40, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${r.added}`, 118, f.y + 56);
    pill(ctx, c, 'phosphates added', 268, f.y + 56, { bg: c.warning, size: 15 });
    if (r.at === 1 && !r.spun) {
      pill(ctx, c, 'tap a fold to test it', 520, f.y + 56, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (!r.finished) {
      pill(ctx, c, 'pass it to the next fold', 520, f.y + 56, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
    } else if (this._chainAge >= 0) {
      const p = popAt(this._chainAge, 0.2);
      if (p) pill(ctx, c, 'a phosphate, every time', 520, f.y + 56, { bg: c.good, size: 15, ...p });
    }
  }
}
