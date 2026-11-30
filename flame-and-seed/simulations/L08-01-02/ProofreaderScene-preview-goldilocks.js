/**
 * ProofreaderScene-preview-goldilocks - blk-l08-01-02-s05 (what-if). Kabir sets
 * his copier's error rate to zero and the sim answers "not yet". This is the
 * preview of the Goldilocks dial the course ends on: the two settings the dial
 * has, the copy each of them makes, and the population panel locked until the
 * module's last lesson.
 *
 * Beats (STEP ids setup / run / nails):
 *   0 setup - Kabir at his zero-error rule, the two settings he might pick, the
 *             sim's "not yet" stamp, and the predict question. The dial is
 *             hidden: the learner commits first, by tapping a card.
 *   1 run   - the dial appears. Zero: every copy of the stretch comes out letter
 *             for letter and the stack of copies behind the bench is all one
 *             colour. One in a thousand: wrong letters land on some copies and
 *             the stack goes ragged. Either way the population panel stays
 *             locked, because which of the two wins is the last lesson.
 *   2 nails - both settings stay reachable, the result stays up, and a chip says
 *             what this beat is holding.
 *
 * Canvas: a compact copy bench with the letters drifting in, and the finished
 * copies filing up behind it. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import {
  W, drawWall, drawCard, pill, popAt, alpha, mix, lighten, darken, rr, stadium,
} from '../shared/StoryKit.js';
import { drawKabir } from '../shared/CastKit.js';
import {
  Copier, drawBaseToken, drawEmptyToken, drawFlyer, mark, chainChips, rail, railCol,
  SLIP_EVERY, slipAt, tmplAt, partnerOf, wrongLetter,
} from './ProofreaderKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const S_SETUP = 0, S_RUN = 1, S_NAILS = 2;

const STRETCH = 16;                 // letters in the preview copy: four copies filed
const B = {                          // the compact bench, inside BENCH
  x0: 96, pitch: 46, newest: 5, yTop: 126, yBot: 230, r: 15,
  palmX: 500, palmY: 160, palmR: 32,
  poolY: 230, poolX: [546, 580, 614, 648], poolR: 11,   // on the new strand's own row
};
const BENCH = { x: 20, y: 56, w: 640, h: 196 };
const SLOTS = [
  { x: 60, y: 268 }, { x: 380, y: 268 }, { x: 60, y: 320 }, { x: 380, y: 320 },
];
const SLOT = { w: 240, h: 48, step: 44, r: 14 };
const LOCK = { x: 20, y: 396, w: 640, h: 84 };
const PICKS = [
  { id: 'off', x: 280, y: 320, label: 'zero errors', col: 's1' },
  { id: 'on', x: 540, y: 320, label: 'one in a thousand', col: 's6' },
];
const PICK = { w: 236, h: 64 };

export class ProofreaderScenePreviewGoldilocks extends StoryScene {
  static CONTINUOUS = false;           // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A preview of the Goldilocks dial the course ends on. Kabir has set the copying error rate to zero and the ' +
    'sim says it is not ready to show which setting wins. Predict first which kills faster, then turn the dial. ' +
    'At an error rate of zero every copy of a short stretch of sixteen letters comes out exactly letter for letter, ' +
    'so the stack of copies behind the bench is all one colour. At one in a thousand, wrong letters land on some ' +
    'copies, magnified to one pair in six, and the stack goes ragged. The population panel stays locked: which of ' +
    'the two wins is the module last lesson.';

  static CONTROLS = [
    { type: 'button', id: 'off', label: 'Error rate: zero', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'on', label: 'Error rate: one in a thousand', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'again', label: 'Copy it again' },
  ];

  constructor(container, config) {
    super(container, config);
    this.mode = 'off';              // the host lights the button whose id matches
    this._dialled = false;
    this._picked = null;
    this._rig = new Copier();
    this._stack = [];               // finished copies, four letters each
    this._endAge = -1;
  }

  get _out() { return this.mode === 'on'; }

  enter(stage) {
    if (stage === S_SETUP) {
      this._picked = null;
      this._dialled = false;
      this._reset();
      return;
    }
    if (stage === S_RUN) { this._reset(); return; }
    // S_NAILS keeps the run already on the screen. A resume that lands straight
    // here has nothing to keep, so it makes the same brisk copy the run beat
    // would have left on screen, and then rests.
    if (this._stack.length === 0) this._reset();
  }

  /**
   * The two worlds differ in the mistake rate and nothing else: same sixteen
   * letters, same seed, same pace. At zero the script is switched off entirely,
   * so every copy is letter for letter.
   */
  _reset(speedKey) {
    this._stack = [];
    this._endAge = -1;
    this._rig.reset({
      total: STRETCH, speed: speedKey ?? 'brisk', script: this._out,
    });
    if (this._dialled || this.stage !== S_SETUP) this._rig.start();
  }

  // -- Controls ---------------------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_SETUP) return true;
    return id === 'again' && this._rig.started;
  }

  isControlDisabled() { return this._rig.busy; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'off' || id === 'on') {
      this.mode = id;
      this._dialled = true;
      this._reset();
    } else if (id === 'again') {
      this._reset();
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ------------------------------------------------------------------------------------

  update(d) {
    const ev = this._rig.step(d);
    if (ev === 'next' && this._rig.k % 4 === 0) this._fileCopy();
    if (ev === 'done') {
      this._fileCopy();
      this._endAge = 0;
      this.requestUiUpdate?.();
    }
    if (this._endAge >= 0 && this._endAge < 2.2) this._endAge += d;
  }

  /** Every four letters the half-finished copy is filed on the stack behind the bench. */
  _fileCopy() {
    if (this._stack.length >= 4) return;
    const from = this._stack.length * 4;
    const letters = [];
    for (let i = 0; i < 4; i++) {
      const col = from + i;
      const want = partnerOf(tmplAt(col));
      // the one in a thousand world puts a wrong letter on this copy, fixed by the
      // same magnified script the rest of the lesson uses
      const wrong = this._out && slipAt(col);
      letters.push({ b: wrong ? wrongLetter(col, want) : want, wrong });
    }
    this._stack.push({ letters, born: this.clock });
  }

  busy() {
    if (this._rig.busy) return true;
    if (this._endAge >= 0 && this._endAge < 2.2) return true;
    return false;
  }

  // -- Draw -------------------------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    if (this.stage === S_SETUP) { this._drawSetup(ctx, c, t); return; }
    this._drawRun(ctx, c, t);
  }

  _tag(ctx, c) {
    pill(ctx, c, this._out ? 'one in a thousand' : 'zero', 16, 26,
      { bg: this._out ? c.s6 : c.s1, size: 15, align: 'left' });
    // The bench runs the lesson's magnified script, so the wrong pairs the learner
    // can count are one in six. Say so beside the rate, or the chip above reads as
    // a claim about the copies on the bench.
    if (this._out) {
      pill(ctx, c, `wrong pairs drawn 1 in ${SLIP_EVERY}`, 340, 26, { bg: c.labelMuted, size: 13 });
    }
    const right = this.stage === S_SETUP ? 'not yet'
      : !this._dialled ? 'turn the dial'
        : this._rig.started && this._rig.phase !== 'done' ? this._rig.phaseLabel()
          : 'the copies are up';
    pill(ctx, c, right, 664, 26, {
      bg: this.stage === S_SETUP ? c.warning : this._dialled ? c.accent : c.accent,
      size: 15, align: 'right',
    });
  }

  // -- Beat 0: commit before the dial unlocks ----------------------------------------------------

  _drawSetup(ctx, c, t) {
    this._tag(ctx, c);
    drawKabir(ctx, c, 96, 214, 0.7, this._picked ? 'proud' : 'think', t);
    pill(ctx, c, 'Kabir', 96, 230, { bg: c.flame, size: 14 });
    pill(ctx, c, 'the rate is zero', 20, 264, { bg: c.bgSurface, ink: c.label, size: 15, align: 'left' });

    pill(ctx, c, 'which kills faster?', 420, 152, {
      bg: c.warning, size: 18, scale: 1 + 0.04 * Math.sin(t * 5),
    });
    for (const p of PICKS) {
      const on = this._picked === p.id;
      drawCard(ctx, c, p.x - PICK.w / 2, p.y - PICK.h / 2, PICK.w, PICK.h);
      rr(ctx, p.x - PICK.w / 2, p.y - PICK.h / 2, PICK.w, PICK.h, 11);
      ctx.strokeStyle = on ? c.good : alpha(c.stroke, 0.9);
      ctx.lineWidth = 3;
      ctx.stroke();
      pill(ctx, c, p.label, p.x, p.y, { bg: on ? c.good : c[p.col], size: 15 });
      if (on) mark(ctx, c, p.x + PICK.w / 2 - 22, p.y, true, 11);
    }
    pill(ctx, c, this._picked ? 'committed. turn the dial next' : 'tap a card to commit', 420, 370, {
      bg: this._picked ? c.good : c.accent, size: 15,
    });
    this._lock(ctx, c);
  }

  // -- Beats 1 and 2: the bench, the stack, the locked panel --------------------------------------

  _drawRun(ctx, c, t) {
    this._tag(ctx, c);
    this._bench(ctx, c, t);
    this._stack0(ctx, c, t);
    this._lock(ctx, c);
    this._result(ctx, c, t);
  }

  /** The compact copy bench: the template on top, the copy under it, the enzyme between. */
  _bench(ctx, c, t) {
    const { x, y, w, h } = BENCH;
    drawCard(ctx, c, x, y, w, h);
    pill(ctx, c, 'a stretch of sixteen letters', x + 18, y + 22, { bg: c.labelMuted, size: 14, align: 'left' });

    const rc = railCol(c);
    rail(ctx, c, x + 14, x + w - 14, B.yTop, rc);
    rail(ctx, c, x + 14, x + w - 14, B.yBot, rc);

    const rig = this._rig;
    const bx = (i) => B.x0 + (i - rig.hx + B.newest) * B.pitch;
    const lo = Math.floor(rig.hx) - 5;
    const hi = Math.floor(rig.hx) + 3;
    for (let i = lo; i <= hi; i++) {
      const px = bx(i);
      if (px < x + 10 || px > x + w - 10) continue;
      const tl = tmplAt(i);
      if (i > rig.k) {
        ctx.save();
        ctx.globalAlpha *= 0.5;
        drawBaseToken(ctx, c, tl, px, B.yTop, B.r, t, {});
        ctx.restore();
        continue;
      }
      const m = i < rig.k ? rig.made[i] : null;
      let dy = 0;
      let dx = 0;
      if (m && m.err) dy = m.bulge ? 8 : -6;
      if (i === rig.k && rig.taken && rig.colErr) dx = m && m.bulge ? 9 : -7;
      drawBaseToken(ctx, c, tl, px + dx * 0.5, B.yTop, B.r, t, {});
      if (m) {
        drawBaseToken(ctx, c, m.letter, px + dx, B.yBot + dy, B.r, t, {
          ring: m.err ? (m.caught === false ? c.bad : c.warning) : null,
        });
      } else {
        drawEmptyToken(ctx, c, px, B.yBot, B.r, c.labelMuted);
      }
    }

    // the pool of free letters waiting on the new strand's row, and the one that
    // slides in to join the strand's end
    for (let k = 0; k < 4; k++) {
      const b = 'ATGC'[k];
      if (rig.flight && k === rig.flight.ci) {
        drawEmptyToken(ctx, c, B.poolX[k], B.poolY, B.poolR, c.labelMuted);
        continue;
      }
      drawBaseToken(ctx, c, b, B.poolX[k], B.poolY + Math.sin(t * 1.7 + k * 1.3) * 2, B.poolR, t, {});
    }
    if (rig.flight) {
      // a bead glides in along the strand; its colour says which base it is and
      // the letter arrives on it when it seats
      const e = rig.flight.u * rig.flight.u * (3 - 2 * rig.flight.u);
      const fx0 = B.poolX[rig.flight.ci];
      const front = B.x0 + B.newest * B.pitch;
      const fx = fx0 + (front - fx0) * e;
      const fy = B.poolY + Math.sin(rig.flight.u * Math.PI * 3) * 2.5;
      drawFlyer(ctx, c, fx, fy, B.r, { letter: rig.flight.letter });
    }

    // the compact hand
    this._hand(ctx, c, B.palmX, rig.pose(), rig, t);
    pill(ctx, c, 'the copier', 500, 88, { bg: c.s5, size: 14, align: 'left' });
  }

  /** A smaller hand than the observe scene's, for the preview bench. */
  _hand(ctx, c, x, pose, rig, t) {
    const r = B.palmR;
    const y = B.palmY;
    const col = mix(c.s5, c.bgDeep, 0.06);
    const cx = x - pose.grip * B.pitch;
    ctx.save();
    stadium(ctx, cx - r * 2.2, y - r * 0.4, r * 1.6, r * 0.8);
    ctx.fillStyle = darken(col, 0.3); ctx.fill();
    stadium(ctx, cx - r * 2.2, y - r * 0.44, r * 1.6, r * 0.8);
    ctx.fillStyle = darken(col, 0.1); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, y + 4, r, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, y, r, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - r * 0.34, y - r * 0.42, r * 0.28, r * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = lighten(col, 0.6); ctx.fill();
    for (const s of [-1, 1]) {
      const fx = cx + s * 22;
      stadium(ctx, fx - 8, y + r * 0.5, 16, B.yBot - 18 - (y + r * 0.5));
      ctx.fillStyle = darken(col, 0.3); ctx.fill();
      stadium(ctx, fx - 8, y + r * 0.5 - 3, 16, B.yBot - 18 - (y + r * 0.5));
      ctx.fillStyle = darken(col, 0.02); ctx.fill();
    }
    for (const s of [-1, 1]) {
      const fx = cx + s * 22;
      ctx.beginPath(); ctx.arc(fx, B.yBot - 12, 10, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.28); ctx.fill();
      ctx.beginPath(); ctx.arc(fx, B.yBot - 15, 10, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
    }
    // the second pocket, low on the left, opening when it clips
    ctx.save();
    ctx.translate(cx - 38, B.yBot - 12);
    ctx.rotate(-pose.clip * 0.9);
    rr(ctx, -12, -9, 24, 18, 7);
    ctx.fillStyle = darken(mix(c.warning, c.bgDeep, 0.3), 0.3); ctx.fill();
    rr(ctx, -12, -12, 24, 18, 7);
    ctx.fillStyle = mix(c.warning, c.bgDeep, 0.3); ctx.fill();
    ctx.restore();
    // the face
    const squint = rig.faceMood() === 'ouch';
    for (const s of [-1, 1]) {
      if (squint) {
        ctx.beginPath();
        ctx.moveTo(cx + s * r * 0.3 - r * 0.12, y - r * 0.1);
        ctx.lineTo(cx + s * r * 0.3 + r * 0.12, y - r * 0.04);
        ctx.strokeStyle = darken(col, 0.72); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
        continue;
      }
      ctx.beginPath(); ctx.ellipse(cx + s * r * 0.32, y - r * 0.1, r * 0.18, r * 0.21, 0, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.9); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + s * r * 0.32 + r * 0.05, y - r * 0.08, r * 0.09, 0, Math.PI * 2);
      ctx.fillStyle = darken(col, 0.8); ctx.fill();
    }
    ctx.beginPath();
    if (rig.faceMood() === 'happy') ctx.arc(cx, y + r * 0.24, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    else { ctx.moveTo(cx - r * 0.13, y + r * 0.3); ctx.lineTo(cx + r * 0.13, y + r * 0.3); }
    ctx.strokeStyle = darken(col, 0.7); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
  }

  /** The copies made so far: identical at zero, ragged one in a thousand. */
  _stack0(ctx, c, t) {
    for (let s = 0; s < 4; s++) {
      const p = SLOTS[s];
      drawCard(ctx, c, p.x, p.y, SLOT.w, SLOT.h);
      const row = this._stack[s];
      if (!row) {
        ctx.save();
        ctx.globalAlpha *= 0.45;
        for (let i = 0; i < 4; i++) {
          drawEmptyToken(ctx, c, p.x + 26 + i * SLOT.step, p.y + SLOT.h / 2, SLOT.r - 2, c.labelMuted);
        }
        ctx.restore();
        continue;
      }
      const age = this.clock - row.born;
      const pop = age < 0.4 ? Math.max(0.25, age / 0.4) : 1;
      for (let i = 0; i < 4; i++) {
        const l = row.letters[i];
        drawBaseToken(ctx, c, l.b, p.x + 26 + i * SLOT.step, p.y + SLOT.h / 2, SLOT.r * pop, t, {
          ring: l.wrong ? c.bad : null,
        });
      }
    }
  }

  /** The locked panel: which of the two settings wins is not this lesson's to say. */
  _lock(ctx, c) {
    const { x, y, w, h } = LOCK;
    drawCard(ctx, c, x, y, w, h);
    const cx = x + 52, cy = y + h / 2;
    const body = mix(c.bgSurface, c.labelMuted, 0.55);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy - 3, 13, Math.PI, 0);
    ctx.strokeStyle = c.labelMuted; ctx.lineWidth = 4; ctx.stroke();
    rr(ctx, cx - 20, cy - 3, 40, 30, 8);
    ctx.fillStyle = darken(body, 0.3); ctx.fill();
    rr(ctx, cx - 24, cy - 8, 40, 30, 8);
    ctx.fillStyle = body; ctx.fill();
    ctx.beginPath(); ctx.arc(cx - 4, cy + 3, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.restore();
    pill(ctx, c, 'the population', x + 96, cy - 16, { bg: c.labelMuted, size: 15, align: 'left' });
    pill(ctx, c, 'not yet: the last lesson', x + 96, cy + 18, { bg: c.bgSurface, ink: c.label, size: 15, align: 'left' });
  }

  _result(ctx, c, t) {
    if (this._endAge < 0) {
      pill(ctx, c, this._dialled ? 'copying' : 'turn the dial, then copy', W / 2, 500, {
        bg: c.accent, size: 15, scale: this._dialled ? 1 : 1 + 0.04 * Math.sin(t * 5),
      });
      return;
    }
    const wrong = this._stack.reduce((n, r) => n + r.letters.filter((l) => l.wrong).length, 0);
    const q = popAt(this._endAge, 0);
    const txt = this._out
      ? (wrong === 0 ? 'nothing wrong this time'
        : `${wrong} wrong letter${wrong === 1 ? '' : 's'} on the copies`)
      : 'every copy letter for letter';
    const items = [{ text: txt, bg: this._out ? c.bad : c.good, size: 16, pop: q || { scale: 0.7 } }];
    if (this.stage === S_NAILS) {
      items.push({ text: 'a few per billion', bg: c.s5, size: 16, pop: popAt(this.age, 0.2) || { scale: 0.7 } });
    }
    chainChips(ctx, c, items, W / 2, 500);
  }

  pointerUp(p) {
    if (this.stage !== S_SETUP || this._picked) return;
    for (const k of PICKS) {
      if (Math.abs(p.x - k.x) < PICK.w / 2 && Math.abs(p.y - k.y) < PICK.h / 2) {
        this._picked = k.id;
        this.mode = k.id;
        this._dialled = true;
        this._reset();
        this.requestUiUpdate?.();
        return;
      }
    }
  }
}
