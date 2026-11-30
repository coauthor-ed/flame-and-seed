/**
 * ShelfSorterScene-sorted - blk-l01-05-04-s03 (explain). The same table as the
 * sorting bench, now filled in group by group: the six metals onto the left and
 * the middle, the four non-metals onto the right, silicon and boron onto the
 * stone staircase. Then the close-up that says why a metal bends, and the pull
 * itself, weak at one end of the table and strong at the other.
 *
 * Beats (the slide's five paragraphs, splitSteps() counts 5):
 *   0 Metals      - the six metals fly onto the left; bends, shines, lights the LED.
 *   1 Non-metals  - the four onto the right; crumble, carry nothing, and one of them gleams.
 *   2 Metalloids  - silicon and boron onto the steps; shiny, brittle, a little.
 *   3 Close-up    - a row of metal atoms with loose dots drifting between them.
 *   4 The pull    - one meter: weak at the left, strong at the right, in between.
 *
 * Canvas: it is the same drawn apparatus the learner has just sorted onto, and
 * the close-up and the meter are drawn, not tabled. The sentence about why
 * belongs to the slide; the scene carries chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { pill, popAt, drawWall, drawCard, drawTable, drawSampleTile, drawAtomRow, drawGroupCard,
  drawPullCard, leader, GROUPS, TABLE_BIG, Replay, SAMPLES } from './ShelfSorterKit.js';

const S_METALS = 0, S_NONMETALS = 1, S_METALLOIDS = 2, S_SHARE = 3, S_PULL = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_METALS, dwellMs: null }],
  [{ idx: S_NONMETALS, dwellMs: null }],
  [{ idx: S_METALLOIDS, dwellMs: null }],
  [{ idx: S_SHARE, dwellMs: null }],
  [{ idx: S_PULL, dwellMs: null }],
];
const BAND = { x: 16, y: 216, w: 648, h: 236 };
const SHARE_S = 6.5;
const PULLS = [
  { box: { x: 16, y: 216, w: 230, h: 138 }, title: 'weak pull', frac: 0.22, note: 'metals' },
  { box: { x: 256, y: 216, w: 168, h: 138 }, title: 'in between', frac: 0.5, note: 'metalloids' },
  { box: { x: 434, y: 216, w: 230, h: 138 }, title: 'strong pull', frac: 0.85, note: 'non-metals' },
];

export class ShelfSorterSceneSorted extends StoryScene {
  static CONTINUOUS = false;      // comes to rest: see busy()
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'Ajji\'s table, filled in. The six metals - copper, iron, aluminium, magnesium, sodium and tin - sit on the ' +
    'left and middle, where they bend, shine and light the LED. The four non-metals - sulphur, charcoal, iodine ' +
    'and argon - sit on the right, where they crumble or are gases and carry no current: sulphur and charcoal ' +
    'are dull, iodine gleams all the same, and argon is a gas with no surface to shine at. Silicon and ' +
    'boron sit on the staircase between: shiny, brittle, and carrying a little. A close-up row of metal atoms ' +
    'shows the outer electrons drifting free between them, and one meter shows the pull on outer electrons weak ' +
    'at the left end and strong at the right. Hydrogen is the one exception to the map: it is a non-metal, up ' +
    'at the top left where the metals live.';

  static CONTROLS = [
    { type: 'button', id: 'sort', label: 'Sort this group again' },
    { type: 'button', id: 'share', label: 'Watch the sharing again' },
  ];

  constructor(container, config) {
    super(container, config);
    this._replay = new Replay();
    this._cheered = false;
    this._shareAge = 0;
  }

  enter(stage) {
    this._replay.reset(stage <= S_METALLOIDS ? stage : GROUPS.length);
    this._cheered = false;
    // Counted from this beat, not from the mount, so the close-up runs at the same
    // speed whether the learner walked to it or landed on it.
    this._shareAge = 0;
  }

  isControlHidden(id) {
    if (id === 'sort') return this.stage > S_METALLOIDS;
    if (id === 'share') return this.stage !== S_SHARE;
    return false;
  }

  isControlDisabled() { return this._replay.landing || this.shareOn(); }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'sort') this._replay.reset(this.stage);
    else if (id === 'share') this._shareAge = 0;
    this.requestUiUpdate?.();
  }

  update(d) {
    this._shareAge += d;
    this._replay.step(d);
    if (this.stage <= S_METALLOIDS && !this._replay.landing && !this._cheered) {
      this._cheered = true;
      this.celebrate(340, 150, 30);
    }
  }

  /** The atom close-up runs for SHARE_S seconds, then comes to rest. */
  shareOn() { return this.stage === S_SHARE && this._shareAge < SHARE_S; }

  busy() { return this._replay.landing || this.shareOn(); }

  draw(ctx, c, t) {
    const r = this._replay;
    drawWall(ctx, c);
    drawTable(ctx, c, TABLE_BIG, { labels: true });

    // the twelve tiles, wherever the replay has put them so far
    for (let i = 0; i < SAMPLES.length; i++) {
      if (!r.placed[i]) continue;
      const p = r.pos[i];
      const s = SAMPLES[i];
      drawSampleTile(ctx, c, s, p.x, p.y, {
        size: TABLE_BIG.tile,
        scale: r.u[i] < 1 ? 0.86 + 0.14 * r.u[i] : 1,
        bend: 1,
        broke: s.bend === 'crumbles' || s.bend === 'shatters' ? 1 : 0,
        shine: s.shine ? 1 : 0,
        mood: s.bend === 'a gas' ? 'sleepy' : s.bend === 'bends' ? 'happy' : 'ouch',
        t,
      });
    }

    // header: the table's name, and how much of the sort is down
    pill(ctx, c, "Ajji's table", 14, 28, { bg: c.labelMuted, size: 15, align: 'left' });
    if (this.stage <= S_METALLOIDS) {
      const n = GROUPS.slice(0, this.stage + 1).reduce((a, G) => a + G.idx.length, 0);
      pill(ctx, c, `${n} of ${SAMPLES.length} placed`, 664, 28, { bg: c.accent, size: 15, align: 'right' });
    } else {
      pill(ctx, c, 'all twelve placed', 664, 28, { bg: c.good, size: 15, align: 'right' });
    }

    if (this.stage <= S_METALLOIDS) this.drawGroup(ctx, c);
    else if (this.stage === S_SHARE) this.drawShare(ctx, c, t);
    else this.drawPull(ctx, c);
  }

  /** The record card for the group that has just landed. */
  drawGroup(ctx, c) {
    const g = GROUPS[this.stage];
    drawGroupCard(ctx, c, BAND, g.name, c[g.tone], g.props.map((p) => ({ icon: p.icon, text: p.text, col: c[p.key] })), g.names);
    if (this.stage === S_NONMETALS) {
      const q = popAt(this.age, 0.9);
      if (q) pill(ctx, c, 'charcoal: a little', 632, BAND.y + 34, { bg: c.warning, size: 14, align: 'right', ...q });
    }
    if (this.stage === S_METALLOIDS) {
      const q = popAt(this.age, 0.5);
      if (q) pill(ctx, c, 'more when warm', 632, BAND.y + 34, { bg: c.warning, size: 14, align: 'right', ...q });
    }
  }

  /** The close-up: a row of metal atoms, the outer electrons drifting free. */
  drawShare(ctx, c, t) {
    drawCard(ctx, c, BAND.x, BAND.y, BAND.w, BAND.h);
    drawAtomRow(ctx, c, 300, Math.min(1, this._shareAge / (SHARE_S - 1.2)), t);
    const q = popAt(this.age, 0.3);
    if (q) pill(ctx, c, 'shared by the whole lump', 296, 420, { bg: c.accent, size: 15, ...q });
    pill(ctx, c, 'more later', 620, 420, { bg: c.labelMuted, size: 14 });
    leader(ctx, 620, 404, 616, 258, c.labelMuted, 0.75);
  }

  /** The last beat: one pull meter, weak at one end and strong at the other. */
  drawPull(ctx, c) {
    for (const p of PULLS) {
      const tone = p.note === 'metals' ? c.good : p.note === 'metalloids' ? c.s5 : c.warning;
      drawPullCard(ctx, c, p.box, p.title, p.frac, tone, p.note);
    }
    const y = 392;
    const g = popAt(this.age, 0.3);
    ctx.beginPath();
    ctx.moveTo(60, y);
    ctx.lineTo(618, y);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = c.stroke;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(646, y);
    ctx.lineTo(616, y - 13);
    ctx.lineTo(616, y + 13);
    ctx.closePath();
    ctx.fillStyle = c.stroke;
    ctx.fill();
    if (g) pill(ctx, c, 'the pull rises', 340, 436, { bg: c.accent, size: 15, ...g });
  }
}
