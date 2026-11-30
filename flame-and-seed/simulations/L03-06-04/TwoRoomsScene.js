/**
 * TwoRoomsScene - blk-l03-06-04-s03 (observe). Ajji's two-room board: twenty
 * people, two rooms, one door. Start them all on the left and run the room; watch
 * the two counts and the two crossing rates. When the counts stop changing, tag
 * one person and follow them. Then start them all on the right, and then ten and
 * ten.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Lens        - people are molecules, the door is the reaction, and the
 *                   crossing counter is a count in the sim, not a thing you can
 *                   watch happen in life.
 *   1 Twenty left - the right room fills; the left-to-right rate falls as the
 *                   right-to-left rate rises, and the counts stop at ten and ten.
 *   2 Tag         - the counts are still, and one person is tagged and followed
 *                   for five board-minutes, through the door and back again.
 *   3 Twenty right - the same room, started from the other side.
 *   4 Ten and ten - started even, the counts never move at all.
 *
 * Canvas: twenty people walking through a door is continuous motion; labels are
 * chips only. Helpers in L03-06-04/TwoRoomsKit.js.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, rr, mix, font, drawWall } from '../shared/StoryKit.js';
import {
  TwoRooms, GEO, STRIP, DOORS, WATCH_MIN, ARROW_R, ARROW_L, MIDDOT,
  drawBoard, drawCrowd, drawCountCard,
} from './TwoRoomsKit.js';

const S_LENS = 0, S_LEFT = 1, S_TAG = 2, S_RIGHT = 3, S_EVEN = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_LEFT, dwellMs: null }],
  [{ idx: S_TAG, dwellMs: null }],
  [{ idx: S_RIGHT, dwellMs: null }],
  [{ idx: S_EVEN, dwellMs: null }],
];
/** What each beat starts the room with. */
const BEAT_SPLIT = { [S_LENS]: 'left20', [S_LEFT]: 'left20', [S_TAG]: 'even', [S_RIGHT]: 'right20', [S_EVEN]: 'even' };
const SHOW_HOLD = 0.45;   // seconds a held readout may sit before it is allowed to change

export class TwoRoomsScene extends StoryScene {
  static CONTINUOUS = false;   // comes to rest: a run, then a watch, then still. See busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'Twenty people in a left room with a door into a right room. Run the room and the right room fills: crossings left ' +
    'to right fall as crossings right to left rise, and the two counts settle at ten and ten with the two rates equal. ' +
    'Tag one person and follow them for five minutes: they keep walking through the door while the counts stand still. ' +
    'Starting twenty on the right settles at the same ten and ten, and starting ten and ten never changes at all. A ' +
    'wider door to the right moves the same twenty to five and fifteen instead.';

  static CONTROLS = [
    { type: 'select', id: 'start', label: 'Start:', options: [
      { value: 'left20', label: '20 on the left' },
      { value: 'right20', label: '20 on the right' },
      { value: 'even', label: '10 and 10' },
    ] },
    { type: 'select', id: 'door', label: 'Door:', options: [
      { value: 'even', label: 'equal both ways' },
      { value: 'wideR', label: 'wide to the right' },
      { value: 'narrowR', label: 'narrow to the right' },
    ] },
    { type: 'button', id: 'run', label: 'Run the room' },
    { type: 'button', id: 'tag', label: 'Tag one person' },
    { type: 'button', id: 'follow', label: 'Follow for 5 minutes' },
  ];

  constructor(container, config) {
    super(container, config);
    this._rooms = new TwoRooms({ seed: 11 });
    this._split = 'left20';
    this._door = 'even';
    this._tagged = false;
    this._shL = 20; this._shR = 0;
    this._shRateL = 8; this._shRateR = 0;
    this._shMin = 0;
    this._readT = 0;
    this._won = false;
    this._watches = 0;
  }

  lensRows(c) {
    return [
      { icon: (g, x, y) => {
          rr(g, x - 5, y - 1, 10, 9, 3); g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.arc(x, y - 5, 4, 0, Math.PI * 2); g.fillStyle = c.s1; g.fill();
        }, text: 'people are molecules', sub: `left: reactants ${MIDDOT} right: products` },
      { icon: (g, x, y) => {
          rr(g, x - 17, y - 10, 34, 20, 4); g.fillStyle = mix(c.bgDeep, c.wood, 0.4); g.fill();
          rr(g, x - 14, y - 7, 11, 14, 2); g.fillStyle = c.s1; g.fill();
          rr(g, x + 3, y - 7, 11, 14, 2); g.fillStyle = c.s2; g.fill();
        }, text: 'the door is the reaction', sub: 'it opens both ways' },
      { icon: (g, x, y) => {
          rr(g, x - 18, y - 9, 36, 18, 5); g.fillStyle = c.s3; g.fill();
          g.fillStyle = c.bgDeep; g.font = font(c, 800, 13);
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('4', x, y);
        }, text: 'crossings: a count in the sim', sub: 'you cannot count real ones' },
    ];
  }

  enter(stage) {
    this._split = BEAT_SPLIT[stage] ?? 'left20';
    this._door = 'even';
    this._rooms.geo = GEO;
    this._rooms.reset(this._split, this._door);
    this._tagged = false;
    this._won = false;
    this._watches = 0;
    if (stage === S_TAG) {
      // arrive on the beat already settled, so the learner can tag a still room
      this._rooms.settled = true;
      this._rooms.minutes = 1.2;
      this._rooms.lastChange = 0;
    } else if (stage === S_LEFT || stage === S_RIGHT) {
      this._rooms.run(this._split, this._door);
    }
    this._sync(true);
    // The beat owns the start and the door; re-read the bar so the two dropdowns
    // never show a setting this run is not using.
    this.requestUiUpdate?.();
  }

  // -- controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (this.stage === S_LENS) return true;
    // The tag beat's action is tag-then-follow, so Run is the one that goes; the
    // two that matter there are the two that show.
    if (id === 'run') return this.stage === S_TAG;
    return false;
  }

  isControlDisabled(id) {
    if (this._rooms.running) return true;
    if (id === 'follow') return !this._tagged;
    return false;
  }

  getControlValue(id) {
    if (id === 'start') return this._split;
    if (id === 'door') return this._door;
    return undefined;
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'start') { this._split = value; this._reset(); }
    else if (id === 'door') { this._door = value; this._reset(); }
    else if (id === 'run') this._rooms.run(this._split, this._door);
    else if (id === 'tag') { this._tagged = true; this._rooms.tag(-1); }
    else if (id === 'follow') { this._rooms.watch(WATCH_MIN); this._watches++; }
    this._sync(true);
    this.requestUiUpdate?.();
  }

  /** A new start or a new door puts the room back and drops the tag. */
  _reset() {
    this._rooms.reset(this._split, this._door);
    this._tagged = false;
    this._won = false;
  }

  /** Tap a person to tag them: the same thing the control-bar button does. */
  pointerUp(p) {
    if (this.stage === S_LENS) return;
    const id = this._rooms.pick(p.x, p.y);
    if (id < 0) return;
    this._tagged = true;
    this._rooms.tag(id);
    this._sync(true);
    this.requestUiUpdate?.();
  }

  // -- the frame --------------------------------------------------------------------

  update(d) {
    const r = this._rooms;
    const ended = r.step(d);
    this._readT += d;
    this._sync(ended != null);

    // the resolve moments: the tagged one still walking, and the same split again
    if (!this._won) {
      const doorX = (GEO.wallL + GEO.wallR) / 2;
      if (this.stage === S_TAG && this._tagged && (r.tagged?.cross ?? 0) >= 2) {
        this._won = true;
        this.celebrate(doorX, GEO.doorTop - 20, 26);
      } else if (this.stage === S_RIGHT && ended === 'settled') {
        this._won = true;
        this.celebrate((GEO.roomR.x0 + GEO.roomR.x1) / 2, GEO.floor - 60, 26);
      }
    }
  }

  busy() {
    return this._rooms.running || this._rooms.watchLeft > 0;
  }

  /**
   * The readouts hold their value between changes: a number that crawls every
   * frame is unreadable, and the kit's legibility check reads two different
   * values in the same place as an overlap.
   */
  _sync(force) {
    const r = this._rooms;
    const nL = r.nL, nR = r.nR, rL = Math.round(r.rateLR), rR = Math.round(r.rateRL);
    const m = Math.floor(r.minutes);
    if (nL === this._shL && nR === this._shR && rL === this._shRateL && rR === this._shRateR && m === this._shMin) return;
    if (!force && this._readT < SHOW_HOLD) return;
    this._shL = nL; this._shR = nR; this._shRateL = rL; this._shRateR = rR; this._shMin = m;
    this._readT = 0;
  }

  // -- the picture --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    const r = this._rooms;
    const g = r.geo;
    const oneWay = r.door.rl === 0;
    drawBoard(ctx, c, { geo: g, oneWay, doorAnim: t, door: r.door });

    // the Lens card covers the count cards, so beat 0 is the bare board
    if (this.stage !== S_LENS) {
      drawCountCard(ctx, c, g, 0, this._shL, c.s1, 'reactants');
      drawCountCard(ctx, c, g, 1, this._shR, c.s2, 'products');
    }

    drawCrowd(ctx, c, r, t);
    // The tagged one is picked out by being amber, a little larger and standing in
    // an amber pool. A chip over its head would sit on the row behind it, so the
    // word for it lives in the top strip instead, with its crossing count.
    const p = r.tagged;

    if (this.stage === S_LENS) return;

    // the top strip: what the room is doing, how the door is set, the board clock
    pill(ctx, c, r.phase, 16, 28, { bg: c.accent, size: 15, align: 'left' });
    const n = p_cross(r);
    const mid = this._tagged && n > 0
      ? `tagged: ${n} crossing${n === 1 ? '' : 's'}` : r.door.label;
    const dq = popAt(this.age, 0.2);
    if (dq) pill(ctx, c, mid, 340, 28, { bg: c.labelMuted, size: 15, ...dq });
    pill(ctx, c, `board ${this._shMin} min`, 664, 28, { bg: c.s5, size: 14, align: 'right' });

    // the two crossing rates, one each way
    pill(ctx, c, oneWay ? `left ${ARROW_R} right: 0 /min` : `left ${ARROW_R} right: ${this._shRateL} /min`,
      180, STRIP.rates, { bg: c.s1, size: 15 });
    pill(ctx, c, oneWay ? `right ${ARROW_L} left: shut` : `right ${ARROW_L} left: ${this._shRateR} /min`,
      500, STRIP.rates, { bg: oneWay ? c.bad : c.s2, size: 15 });

    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, 14);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1 board minute runs in 2 s', 340, STRIP.caption);

    this._beatChip(ctx, c, t, r);
  }

  /** The one chip that changes per beat: what is happening, or what to do. */
  _beatChip(ctx, c, t, r) {
    const pulse = { bg: c.accent, size: 15, scale: 1 + 0.05 * Math.sin(t * 5) };
    const stage = this.stage;
    if (stage === S_LEFT) {
      if (r.running) pill(ctx, c, 'the right room fills', 340, STRIP.chip, { bg: c.accent, size: 15 });
      // off the door, not a fixed ten and ten: the count cards are the live model, so
      // the caption has to name the split they have actually settled on.
      else if (r.settled) {
        const eq = DOORS[this._door]?.eq ?? 10;
        pill(ctx, c, `${eq} and ${20 - eq}: the counts stop`, 340, STRIP.chip, { bg: c.good, size: 15 });
      } else pill(ctx, c, 'run the room', 340, STRIP.chip, pulse);
      return;
    }
    if (stage === S_RIGHT) {
      if (r.running) pill(ctx, c, 'the left room fills instead', 340, STRIP.chip, { bg: c.accent, size: 15 });
      else if (r.settled) pill(ctx, c, `same split: ${this._shL} and ${this._shR}`, 340, STRIP.chip, { bg: c.good, size: 15 });
      else pill(ctx, c, 'run it from the right', 340, STRIP.chip, pulse);
      return;
    }
    if (stage === S_TAG) {
      if (!this._tagged) { pill(ctx, c, 'tap a person to tag them', 340, STRIP.chip, pulse); return; }
      if (r.watchLeft > 0) {
        pill(ctx, c, `following: ${Math.max(0, Math.ceil(r.watchLeft))} min to go`, 340, STRIP.chip, { bg: c.accent, size: 15 });
        return;
      }
      if (p_cross(r) >= 2) { pill(ctx, c, 'still walking: the counts are still', 340, STRIP.chip, { bg: c.good, size: 15 }); return; }
      pill(ctx, c, this._watches ? 'follow 5 more minutes' : 'follow them for 5 minutes', 340, STRIP.chip, pulse);
      return;
    }
    if (stage === S_EVEN) {
      if (r.running) pill(ctx, c, 'equal rates, nothing moves', 340, STRIP.chip, { bg: c.accent, size: 15 });
      else if (r.crossLR > 0) pill(ctx, c, 'equal both ways, every minute', 340, STRIP.chip, { bg: c.good, size: 15 });
      else pill(ctx, c, 'run it: watch the two rates', 340, STRIP.chip, pulse);
    }
  }
}

function p_cross(r) { return r.tagged?.cross ?? 0; }
