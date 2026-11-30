/**
 * SprintMarathonScene - blk-l05-08-03-s02 (observe). The runner's leg muscle as
 * a box with two pipelines in it. Run 100 m on the powerhouse only, then on
 * fermentation only; run 10 km on fermentation only and watch the sugar store
 * and the lactate, then on the powerhouse. Then find the mix that gives the
 * fastest time in each of the three events.
 *
 * Beats (the slide's six paragraphs, splitSteps() counts 6):
 *   0 Lens      - the Lens card: one box, two pipelines, oxygen with the blood.
 *   1 Sprint A  - 100 m, powerhouse only. Coins per second, time.
 *   2 Sprint F  - 100 m, fermentation only. Coins per second, glucose, time.
 *   3 MarathonF - 10 km, fermentation only. The sugar store and the lactate.
 *   4 MarathonA - 10 km, powerhouse only. The time.
 *   5 Find it   - every event and mix is the learner's; three records to beat.
 *
 * Canvas: a glucose walking two chutes, coins piling up, a runner on a lane and
 * gauges filling are all continuous motion; the labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { W, drawWall, drawShelf, pill, popAt, font, mix, darken, rr, ellipse } from '../shared/StoryKit.js';
import {
  Race, EVENTS, EVENT_ORDER, BOX, CARD, TRACK, REC, RUN_S, WIN_TOL, bestFor,
  drawMuscleBox, drawReadout, drawTrack, drawRecords, spotlight,
  timeShort, timeLabel, paceLabel, STALL, LACT_MAX, AER_RATE,
} from './SprintKit.js';


const DOT = String.fromCharCode(0x00b7);   // middle dot

const S_LENS = 0, S_SPRINT_A = 1, S_SPRINT_F = 2, S_MARATHON_F = 3, S_MARATHON_A = 4, S_FIND = 5;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_SPRINT_A, dwellMs: null }],
  [{ idx: S_SPRINT_F, dwellMs: null }],
  [{ idx: S_MARATHON_F, dwellMs: null }],
  [{ idx: S_MARATHON_A, dwellMs: null }],
  [{ idx: S_FIND, dwellMs: null }],
];

// What each beat asks the learner to run. Beat 5 hands the dials over.
const BRIEF = {
  [S_SPRINT_A]: { ev: 'sprint', mix: 1 },
  [S_SPRINT_F]: { ev: 'sprint', mix: 0 },
  [S_MARATHON_F]: { ev: 'long', mix: 0 },
  [S_MARATHON_A]: { ev: 'long', mix: 1 },
};

export class SprintMarathonScene extends StoryScene {
  static CONTINUOUS = false;        // every race is bounded: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static DRAGGABLE = false;
  static ARIA_LABEL =
    'A runner\'s leg muscle drawn as one box with two pipelines: a short one of ten steps that needs no oxygen and ' +
    'makes 2 coins per glucose, and a long one of many more steps through the powerhouse that makes 30 coins per ' +
    'glucose but needs oxygen with the blood. Run 100 metres, 400 metres and 10 kilometres on each pipeline and ' +
    'read coins per second, glucose used, the sugar store, the lactate and the time, then find for each of the ' +
    'three events the mix of the two pipelines that gives the fastest time.';

  static CONTROLS = [
    { type: 'select', id: 'event', label: 'Event:', options: [
      { value: 'sprint', label: '100 m' },
      { value: 'mid', label: '400 m' },
      { value: 'long', label: '10 km' },
    ] },
    { type: 'slider', id: 'mix', label: 'On the long pipeline:', min: 0, max: 100, step: 5, value: 100 },
    { type: 'button', id: 'run', label: 'Run the race' },
  ];

  constructor(container, config) {
    super(container, config);
    this._race = new Race();
    this._event = 'sprint';
    this._mix = 1;
    this._log = { sprint: null, mid: null, long: null };
    this._found = -1;        // seconds since the third record was beaten; -1 until then
    this._landT = -1;        // seconds since the last race landed
    this._stride = 0;
  }

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          rr(g, x - 18, y - 12, 36, 24, 7);
          g.fillStyle = mix(c.bgDeep, c.meat, 0.3);
          g.fill();
          g.beginPath();
          g.moveTo(x - 13, y - 4); g.lineTo(x + 13, y - 4);
          g.moveTo(x - 13, y + 4); g.lineTo(x + 13, y + 4);
          g.strokeStyle = c.s8; g.lineWidth = 3; g.lineCap = 'round';
          g.stroke();
        },
        text: 'one box, two pipelines', sub: 'really billions of muscle cells',
      },
      {
        icon: (g, x, y) => {
          g.beginPath();
          g.moveTo(x - 17, y + 7); g.lineTo(x + 17, y + 7);
          g.strokeStyle = c.s6; g.lineWidth = 4; g.lineCap = 'round';
          g.stroke();
          for (let i = 0; i < 3; i++) {
            g.beginPath(); g.arc(x - 10 + i * 10, y - 2, 3.6, 0, Math.PI * 2);
            g.fillStyle = c.water; g.fill();
          }
        },
        text: 'oxygen rides in with the blood', sub: 'none reaches the short pipeline',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fillStyle = c.bgDeep; g.fill();
          drawCoinLocal(g, x, y, 11, c.warning);
        },
        text: '30 coins or 2 per glucose', sub: 'a coin is ATP, drawn big',
      },
    ];
  }

  enter(stage) {
    const brief = BRIEF[stage];
    if (brief) {
      this._event = brief.ev;
      this._mix = brief.mix;
    } else if (stage === S_FIND) {
      this._event = 'sprint';
      this._mix = 0;
    }
    this._race.reset(this._event, this._mix, 'real');
    this._landT = -1;
    this._stride = 0;
  }

  // -- controls -----------------------------------------------------------------
  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    if (this.stage !== S_FIND) return id !== 'run';
    return false;
  }
  isControlDisabled(id) { return id === 'run' && this._race.busy; }
  getControlValue(id) {
    if (id === 'event') return this._event;
    if (id === 'mix') return Math.round(this._mix * 100);
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (this._race.busy) return;
    if (id === 'event') { this._event = value; this._race.reset(value, this._mix, 'real'); this._landT = -1; }
    else if (id === 'mix') { this._mix = Math.max(0, Math.min(1, value / 100)); this._race.reset(this._event, this._mix, 'real'); this._landT = -1; }
    else if (id === 'run') { this._race.start(); this._stride = 0; this._landT = -1; }
    this.requestUiUpdate?.();
  }

  pointerUp(p) {
    if (this.stage === S_LENS || this._race.busy) return;
    if (p.x >= TRACK.x && p.x <= TRACK.x + TRACK.w && p.y >= TRACK.y && p.y <= TRACK.y + TRACK.h) {
      this._race.start();
      this._stride = 0;
      this._landT = -1;
    }
  }

  update(d) {
    if (this._landT >= 0) this._landT = Math.min(1.4, this._landT + d);
    if (this._found >= 0) this._found = Math.min(2.6, this._found + d);
    if (this._race.busy) this._stride += d * (7 + this._race.frame().supply * 0.5);
    if (this._race.step(d) === 'done') this._land();
  }

  /** The race has landed: write the record, look for the three findings. */
  _land() {
    const r = this._race.result;
    this._landT = 0;
    if (r && r.ok) {
      const ev = this._event;
      const best = this._log[ev];
      if (!best || r.t < best.t) this._log[ev] = { t: r.t, mix: this._mix, won: false };
      const cur = this._log[ev];
      if (cur && !cur.won && cur.t <= bestFor(ev).t * WIN_TOL) {
        cur.won = true;
        if (EVENT_ORDER.every((k) => this._log[k] && this._log[k].won) && this._found < 0) this._found = 0;
      }
    }
    this.requestUiUpdate?.();
  }

  busy() { return this._race.busy; }

  // -- draw --------------------------------------------------------------------
  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 508);
    const race = this._race;
    const k = race.frame();
    const st = this.stage;

    drawMuscleBox(ctx, c, t, {
      k,
      running: race.busy,
      shortOn: k ? (k.bank > 0 && k.lact < LACT_MAX) : true,
      litShort: st === S_SPRINT_F || st === S_MARATHON_F || st === S_LENS || st === S_FIND,
      litLong: st === S_SPRINT_A || st === S_MARATHON_A || st === S_LENS || st === S_FIND,
      anim: race.busy ? null : (t * 0.16) % 1,
    });
    if (st === S_MARATHON_F) spotlight(ctx, c, BOX.x + 18, BOX.y + 176, BOX.w - 36, 64, t);
    if (st === S_MARATHON_A) spotlight(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, t);
    if (st === S_FIND) spotlight(ctx, c, REC.x, REC.y, REC.w, REC.h, t);

    const res = race.result;
    drawReadout(ctx, c, {
      time: res ? timeShort(res.t) : null,
      ran: res ? res.ok : true,
      coinS: res ? res.coinS : null,
      glcS: res ? res.glcS : null,
      coins: res ? res.coins : null,
      oxygen: k ? k.aer : null,
      aerCap: AER_RATE,
      world: 'real',
      event: EVENTS[this._event].label,
      mix: paceLabel(this._mix),
    });
    drawTrack(ctx, c, {
      t,
      u: k ? Math.min(1, k.d / EVENTS[this._event].dist) : 0,
      stride: this._stride,
      mood: res && !res.ok ? 'tired' : race.done ? 'happy' : 'run',
      finished: !!(res && res.ok),
    });
    drawRecords(ctx, c, this._log, { highlight: st === S_FIND ? this._event : '' });

    if (this._found >= 0) this._celebrate(ctx, c);
    if (st === S_LENS) return;
    this._band(ctx, c, t);
    if (race.busy || res) {
      pill(ctx, c, `${Math.round((race.final || res).t / RUN_S)}x faster`, 388, 62,
        { bg: c.labelMuted, size: 14, align: 'right' });
    }
  }

  /** Confetti and the three ticks, once all three records are beaten. */
  _celebrate(ctx, c) {
    const q = popAt(this._found, 0);
    if (q) this.celebrate(W / 2, 300, 34);
    const names = EVENT_ORDER.map((k) => EVENTS[k].label);
    let total = 0;
    ctx.font = font(c, 800, 15);
    for (const n of names) total += ctx.measureText(`${n} ${DOT} beaten`).width + 24;
    total += 8 * (names.length - 1);
    let x = W / 2 - total / 2;
    names.forEach((n, i) => {
      const w = ctx.measureText(`${n} ${DOT} beaten`).width + 24;
      const p = popAt(this._found, 0.2 + i * 0.14);
      if (p) pill(ctx, c, `${n} ${DOT} beaten`, x + w / 2, 300, { bg: c.good, size: 15, ...p });
      x += w + 8;
    });
  }

  /** The band under the box: what this beat asks, and what the last race found. */
  _band(ctx, c, t) {
    const st = this.stage;
    const res = this._race.result;
    const q = popAt(this._landT, 0.1);
    if (res && this._landT >= 0) {
      if (res.ok) {
        const best = bestFor(this._event);
        const near = res.t <= best.t * WIN_TOL;
        pill(ctx, c, near ? 'fastest yet' : `${res.t > best.t * 1.3 ? 'too slow' : 'close'} ${DOT} best ${timeLabel(best.t)}`, 190, 62,
          { bg: near ? c.good : c.warning, size: 15, ...(q || {}) });
      } else if (q) {
        pill(ctx, c, STALL[res.cause] || STALL.none, 190, 62, { bg: c.bad, size: 15, ...q });
      }
      return;
    }
    const ask = st === S_FIND ? 'pick a mix, then run'
      : st === S_SPRINT_A || st === S_MARATHON_A ? 'run the long one'
      : 'run the short one';
    pill(ctx, c, ask, 190, 62, { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) });
  }
}

/** A tiny local ATP coin for the Lens row (drawCoin needs the whole kit's c). */
function drawCoinLocal(g, x, y, r, col) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = col;
  g.fill();
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(x - r * 0.45 + i * r * 0.45, y, r * 0.17, 0, Math.PI * 2);
    g.fillStyle = darken(col, 0.55);
    g.fill();
  }
}

