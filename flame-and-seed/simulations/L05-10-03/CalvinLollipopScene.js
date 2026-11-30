/**
 * CalvinLollipopScene - blk-l05-10-03-s02 (observe). Inject labelled carbon
 * dioxide into Calvin's lollipop flask, drain the algae into boiling alcohol at
 * 2, 5, 10, 30 and 60 seconds, and read the order of the dark spots off the
 * paper. Then tap the spots in the order the label first reached them, and
 * turn the lights off and sample again.
 *
 * Beats (the slide's four paragraphs, splitSteps() counts 4):
 *   0 Lens   - the flask and the sampling are Calvin's; the paper spreads the
 *              molecules at different rates; the first minute runs true, on our
 *              own sampling seconds.
 *   1 First  - inject, wait for 2 s, drain into the alcohol: one spot is dark.
 *   2 More   - the same at 5, 10, 30 and 60 s; the record card fills in.
 *   3 Order  - tap the five spots in the order they first carried the label,
 *              then turn the lights off and sample again: nothing new.
 *
 * Canvas: the wheel turning inside the flask, the pour, the solvent climbing
 * the paper and the spots coming up dark are all motion. Labels are chips.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, font, drawCard, alpha, mix, darken } from '../shared/StoryKit.js';
import {
  LAY, SPOTS, TIMES, N_SPOTS, Trace, drawLab, drawSun, drawFlask, drawBeaker, drawSyringe,
  drawStrip, drawMiniFilm, stripHit, paperOf, inkOf,
} from './CalvinKit.js';

const S_LENS = 0, S_FIRST = 1, S_MORE = 2, S_ORDER = 3;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_FIRST, dwellMs: null }],
  [{ idx: S_MORE, dwellMs: null }],
  [{ idx: S_ORDER, dwellMs: null }],
];

export class CalvinLollipopScene extends StoryScene {
  static CONTINUOUS = true;        // the Calvin wheel never stops while the light is on; only the learner switching it off stops it, so the loop must never park
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Calvin\'s lollipop flask of labelled algae. Inject the labelled carbon dioxide, then drain the algae into ' +
    'boiling alcohol at two seconds: one spot on the paper is dark, a three-carbon piece with a phosphate. At five ' +
    'seconds G3P is dark too, at ten the five-carbon acceptor, at thirty the sugars, at sixty starch. Tap the five ' +
    'spots in that order and the verdict reads the order of the wheel. Turn the lights off and the wheel stops ' +
    'within a minute, because ATP and NADPH stop being filled; sampling again shows nothing new.';

  static CONTROLS = [
    { type: 'button', id: 'inject', label: 'Inject labelled CO2' },
    { type: 'button', id: 'sample', label: 'Take the sample' },
    { type: 'button', id: 'lightsOn', label: 'Lights: ON', inactiveBg: 'var(--bg-surface)' },
    { type: 'button', id: 'lightsOff', label: 'Lights: OFF', inactiveBg: 'var(--bg-surface)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._tr = new Trace();
    this.mode = 'lightsOn';
    this._at = [];            // the second each sample was actually drained
    this._order = [];        // spot indices, in the order the learner tapped them
    this._redrain = false;   // the learner has drained the stopped flask again
    this._nudge = '';
    this._nudgeAt = -1;
    this._foundAge = -1;
    this._stopAge = -1;
    this._clockShown = 0;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.arc(x, y, 13, 0, Math.PI * 2);
          g.fillStyle = alpha(c.glass, 0.3);
          g.fill();
          g.strokeStyle = c.glass;
          g.lineWidth = 3;
          g.stroke();
        },
        text: 'flask and sampling: Calvin\'s',
      },
      {
        icon: (g, x, y) => {
          rr(g, x - 8, y - 15, 16, 30, 3);
          g.fillStyle = paperOf(c);
          g.fill();
          g.beginPath();
          g.arc(x, y - 7, 4, 0, Math.PI * 2);
          g.fillStyle = inkOf(c);
          g.fill();
        },
        text: 'spots spread at different rates',
        sub: 'real paper does this',
      },
      {
        icon: (g, x, y, t) => {
          g.beginPath();
          g.arc(x, y, 13, 0, Math.PI * 2);
          g.fillStyle = c.s2;
          g.fill();
          g.strokeStyle = c.bgDeep;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(t * 6) * 8, y + Math.sin(t * 6) * 8);
          g.stroke();
        },
        text: 'the first minute runs true',
        sub: 'our seconds, Calvin\'s order',
      },
    ];
  }

  enter(stage) {
    this.mode = 'lightsOn';
    this._order = [];
    this._redrain = false;
    this._nudge = '';
    this._nudgeAt = -1;
    this._foundAge = -1;
    this._stopAge = -1;
    // A beat may be the first one the scene ever sees, so it opens holding the
    // state the earlier beats would have left behind. The ordering beat keeps
    // the wheel turning past the last sample, so the lights-off demonstration
    // has a wheel to stop.
    if (stage === S_MORE) { this._tr = new Trace({ injected: true, sec: 2, taken: 1 }); this._at = [2]; }
    else if (stage === S_ORDER) { this._tr = new Trace({ injected: true, sec: 60, taken: N_SPOTS, wheelLive: true }); this._at = TIMES.slice(); }
    else { this._tr = new Trace(); this._at = []; }
    this._clockShown = Math.floor(this._tr.sec);
  }

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (id === 'inject') return this.stage < S_FIRST || this._tr.injected;
    if (id === 'sample') return this.stage < S_FIRST || !this._tr.injected;
    if (id === 'lightsOn' || id === 'lightsOff') return this.stage < S_ORDER;
    return false;
  }

  isControlDisabled(id) {
    const tr = this._tr;
    if (tr.phase !== 'idle') return true;
    if (id === 'sample') return !tr.ready;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    const tr = this._tr;
    if (id === 'inject') tr.inject();
    else if (id === 'sample') {
      tr.take(false);
      this._at.push(Math.floor(tr.sec));
      this._nudge = '';
      if (tr.allTaken) this._redrain = true;   // the drain in the dark, once the wheel stopped
    } else if (id === 'lightsOn' || id === 'lightsOff') {
      this.mode = id;
      tr.lights = id === 'lightsOn';
      if (tr.lights) { tr.revive(); this._stopAge = -1; this._redrain = false; }
    }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage !== S_ORDER || this._tr.phase !== 'idle') return;
    const i = stripHit(p);
    if (i < 0 || this._order.length >= N_SPOTS || this._order.includes(i)) return;
    this._nudgeAt = -1;
    if (i === this._order.length) {
      this._order.push(i);
      if (this._order.length === N_SPOTS) {
        this._nudge = '';
        this._foundAge = 0;
        this.celebrate(LAY.spotX, 250, 30);
        this.requestUiUpdate?.();
      }
    } else {
      this._nudge = 'not yet: that one is later';
      this._nudgeAt = 0;
    }
  }

  update(d) {
    const tr = this._tr;
    tr.step(d);
    if (this._nudgeAt >= 0) this._nudgeAt += d;
    if (this._foundAge >= 0) this._foundAge += d;
    if (this._stopAge >= 0) this._stopAge += d;
    // Calvin's stopwatch: a whole second at a time, so the chip never churns.
    if (tr.sec - this._clockShown >= 1) this._clockShown = Math.floor(tr.sec);
    if (this._stopAge < 0 && this.stage === S_ORDER && !tr.lights && this._order.length === N_SPOTS && tr.stopped) {
      this._stopAge = 0;
    }
  }

  busy() {
    const tr = this._tr;
    if (tr.phase !== 'idle') return true;         // a sample is in flight
    if (tr.easing) return true;                  // the wheel coasting to a halt
    // The clock is the model while it counts down to the next sample second, so
    // the loop has to stay awake through it. Without this the scene parks at
    // 1.5 s and the two-second sample never comes.
    if (tr.injected && !tr.allTaken && tr.next < N_SPOTS && tr.sec < TIMES[tr.next]) return true;
    if (!tr.lights && tr.coins > 0.02) return true;   // the coins draining in the dark
    if (this._foundAge >= 0 && this._foundAge < 1.4) return true;
    return false;
  }

  draw(ctx, c, t) {
    const tr = this._tr;
    drawLab(ctx, c, t, { lights: tr.lights });
    drawSun(ctx, c, t, tr.lights);
    drawFlask(ctx, c, t, {
      angle: tr.angle, lit: tr.dark, coins: Math.round(tr.coins * 6), lights: tr.lights,
    });
    drawSyringe(ctx, c, t, { injected: tr.injected });
    drawBeaker(ctx, c, t, { boiling: true, full: tr.taken ? 1 : 0.3, algae: tr.taken, frozen: tr.frozen > 0.5 });
    this._drawPour(ctx, c, t);
    drawStrip(ctx, c, t, { dark: tr.dark, front: tr.front, smear: tr.smear });
    this._drawNames(ctx, c);
    this._drawPanel(ctx, c, t);
    if (this.stage === S_LENS) return;
    this._drawChips(ctx, c, t);
    if (this.stage === S_ORDER) this._drawBand(ctx, c, t);
    else this._drawMinute(ctx, c, t);
  }

  /** Calvin's stopwatch: the whole first minute, and where the clock is on it. */
  _drawMinute(ctx, c, t) {
    const tr = this._tr;
    const x0 = 48, x1 = 600, y = 462;
    const full = TIMES[N_SPOTS - 1];
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 800, 14);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('0 s', x0 - 12, y);
    rr(ctx, x0, y - 5, x1 - x0, 10, 5);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.35);
    ctx.fill();
    const k = Math.max(0, Math.min(1, tr.sec / full));
    if (k > 0.005) {
      rr(ctx, x0, y - 5, (x1 - x0) * k, 10, 5);
      ctx.fillStyle = c.s2;
      ctx.fill();
    }
    for (const tm of TIMES) {
      const tx = x0 + ((x1 - x0) * tm) / full;
      ctx.beginPath();
      ctx.moveTo(tx, y - 9);
      ctx.lineTo(tx, y + 9);
      ctx.strokeStyle = mix(c.bgDeep, c.label, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const dx = x0 + (x1 - x0) * k;
    ctx.beginPath();
    ctx.arc(dx, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.accent, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.fillText('60 s', x1 + 12, y);
    pill(ctx, c, 'the first minute', 330, 436, { bg: c.labelMuted, size: 14 });
  }

  // -- the pieces ---------------------------------------------------------------------

  _drawPour(ctx, c, t) {
    const tr = this._tr;
    if (tr.pour <= 0) return;
    const x0 = LAY.flask.x + LAY.flask.r - 12, y0 = LAY.flask.y + 14;
    const x1 = LAY.beaker.x, y1 = LAY.benchY - LAY.beaker.h + 4;
    for (let i = 0; i < 10; i++) {
      const u = Math.max(0, Math.min(1, tr.pour * 1.6 - i * 0.05));
      if (u <= 0 || u >= 1) continue;
      const x = x0 + (x1 - x0) * u;
      const y = y0 + (y1 - y0) * u * u + 34 * Math.sin(u * Math.PI);
      ctx.beginPath();
      ctx.arc(x, y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = darken(c.mold, 0.3);
      ctx.fill();
    }
  }

  _drawNames(ctx, c) {
    for (let i = 0; i < N_SPOTS; i++) {
      if (this._tr.dark[i] < 0.5) continue;
      const placed = this._order.indexOf(i) >= 0;
      ctx.beginPath();
      ctx.arc(LAY.nameX - 13, LAY.spotY[i], 4, 0, Math.PI * 2);
      ctx.fillStyle = placed ? c.good : mix(paperOf(c), c.bgDeep, 0.5);
      ctx.fill();
      ctx.fillStyle = c.label;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(SPOTS[i].name, LAY.nameX, LAY.spotY[i]);
    }
  }

  _drawPanel(ctx, c, t) {
    const tr = this._tr;
    const P = LAY.panel;
    drawCard(ctx, c, P.x, P.y, P.w, P.h);
    pill(ctx, c, 'your samples', P.x + P.w / 2, P.y + 20, { bg: c.labelMuted, size: 14 });
    for (let k = 0; k < N_SPOTS; k++) {
      const y = P.y + 56 + k * 40;
      const at = this._at[k];
      const late = at != null && at !== TIMES[k];
      pill(ctx, c, at != null ? `${at} s` : `${TIMES[k]} s`, P.x + 30, y, {
        bg: at == null ? c.labelMuted : late ? c.warning : c.accent, size: 14,
      });
      drawMiniFilm(ctx, c, P.x + 66, y - 14, P.w - 78, 28, at == null ? 0 : SPOTS.filter((sp) => sp.at <= at).length);
    }
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 15);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`spots dark: ${tr.stage}/${N_SPOTS}`, P.x + 12, P.y + 258);
    ctx.fillStyle = tr.allTaken ? c.good : c.labelMuted;
    ctx.fillText(tr.allTaken ? 'minute done' : `next: ${TIMES[tr.next]} s`, P.x + 12, P.y + 280);
  }

  _drawChips(ctx, c, t) {
    const tr = this._tr;
    const st = this.stage;
    pill(ctx, c, tr.injected ? 'labelled CO2 in' : 'flask: algae only', 16, LAY.top, {
      bg: tr.injected ? c.s4 : c.labelMuted, size: 15, align: 'left',
    });
    pill(ctx, c, `${this._clockShown} s`, 340, LAY.top, { bg: c.s2, size: 16, display: true });
    if (tr.injected && !tr.allTaken) {
      const wait = Math.max(0, Math.ceil(TIMES[tr.next] - tr.sec));
      pill(ctx, c, tr.ready ? 'sample now' : `next ${TIMES[tr.next]} s: wait ${wait}`, 664, LAY.top, {
        bg: tr.ready ? c.accent : c.labelMuted, size: 14, align: 'right',
        scale: tr.ready ? 1 + 0.05 * Math.sin(t * 5) : 1,
      });
    } else if (tr.allTaken) {
      // The minute is over, so the only sample left is the one the dark makes
      // worth taking. The chip says so rather than leaving a live button mute.
      const again = tr.ready && !this._redrain;
      const text = this._redrain ? 'the same five spots' : again ? 'drain it again' : 'all five samples';
      pill(ctx, c, text, 664, LAY.top, {
        bg: this._redrain ? c.labelMuted : again ? c.accent : c.good, size: 14, align: 'right',
        scale: again ? 1 + 0.05 * Math.sin(t * 5) : 1,
      });
    } else {
      pill(ctx, c, 'no label in yet', 664, LAY.top, { bg: c.labelMuted, size: 14, align: 'right' });
    }
    pill(ctx, c, `ATP + NADPH: ${Math.round(tr.coins * 6)} of 6`, 128, 376, { bg: c.labelMuted, size: 14 });
    pill(ctx, c, 'boiling alcohol', 247, LAY.chipY, { bg: c.warning, size: 14 });

    if (st < S_ORDER) {
      if (!tr.injected) {
        pill(ctx, c, 'inject the labelled CO2', 662, LAY.chipY, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (tr.allTaken) {
        pill(ctx, c, 'the paper tells the order', 662, LAY.chipY, { bg: c.good, size: 15, align: 'right' });
      } else if (tr.ready) {
        pill(ctx, c, 'drain it into the alcohol', 662, LAY.chipY, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
      } else if (tr.taken) {
        pill(ctx, c, 'one sample, one order', 662, LAY.chipY, { bg: c.labelMuted, size: 14, align: 'right' });
      } else {
        pill(ctx, c, 'wait for 2 s, then drain', 662, LAY.chipY, { bg: c.accent, size: 15, align: 'right' });
      }
      return;
    }
    // the ordering beat: one chip, in order of what the learner needs to know.
    // It never points at a control the scene has disabled: "drain it again"
    // only appears once the wheel has stopped, which is when the sample is due.
    if (this._nudgeAt >= 0 && this._nudgeAt < 2.4) {
      const p = popAt(this._nudgeAt, 0);
      if (p) pill(ctx, c, this._nudge, 662, LAY.chipY, { bg: c.warning, size: 14, align: 'right', ...p });
    } else if (this._stopAge >= 0) {
      const p = popAt(this._stopAge, 0);
      if (p) pill(ctx, c, 'wheel stopped in the dark', 662, LAY.chipY, { bg: c.warning, size: 15, align: 'right', ...p });
    } else if (this._order.length === N_SPOTS) {
      const p = popAt(this._foundAge, 0);
      if (p) pill(ctx, c, 'the order of the wheel', 662, LAY.chipY, { bg: c.good, size: 15, align: 'right', ...p });
    } else if (!tr.lights) {
      pill(ctx, c, tr.stopped ? 'drain it again: nothing new' : 'watch the coins run out', 662, LAY.chipY, {
        bg: tr.stopped ? c.accent : c.warning, size: 15, align: 'right',
        scale: tr.stopped ? 1 + 0.05 * Math.sin(t * 5) : 1,
      });
    } else {
      pill(ctx, c, 'tap the spots in order', 662, LAY.chipY, { bg: c.accent, size: 15, align: 'right', scale: 1 + 0.05 * Math.sin(t * 5) });
    }
  }

  _drawBand(ctx, c, t) {
    const B = LAY.band;
    for (let i = 0; i < N_SPOTS; i++) {
      const x = B.x0 + i * (B.w + B.gap);
      rr(ctx, x, B.y + 4, B.w, B.h, 10);
      ctx.fillStyle = darken(c.bgSurface, 0.3);
      ctx.fill();
      rr(ctx, x, B.y, B.w, B.h, 10);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
      const got = this._order[i];
      ctx.beginPath();
      ctx.arc(x + 24, B.y + B.h / 2, 13, 0, Math.PI * 2);
      ctx.fillStyle = got != null ? c.good : c.labelMuted;
      ctx.fill();
      ctx.fillStyle = got != null ? c.bgDeep : c.labelMuted;
      ctx.font = font(c, 800, 15);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), x + 24, B.y + B.h / 2 + 1);
      ctx.fillStyle = got != null ? c.label : c.labelMuted;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(got != null ? SPOTS[got].name : 'which?', x + 42, B.y + B.h / 2 + 1);
    }
  }
}
