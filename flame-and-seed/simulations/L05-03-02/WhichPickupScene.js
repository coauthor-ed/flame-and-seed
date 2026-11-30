/**
 * WhichPickupScene - blk-l05-03-02-s02 (observe). Ajji's slice of a cell wall,
 * a hundred million times big: a bath of a hundred dissolved things, one of
 * them a cholesterol packet, and bubbles budding off the wall. Tag a bubble
 * and read what is inside it; tag one from a pit and read that; lean the Lens
 * into a pit to see what is stuck to its pockets; then take the packet out of
 * the bath and watch the pits go flat.
 *
 * Beats (splitSteps() counts 5):
 *   0 Lens    - the surface is 100 million x and a slice; the dissolved things
 *               are drawn as balls; the bubbles run at about life speed.
 *   1 Anywhere- bubbles bud anywhere along the wall. The learner taps one and
 *               the ledger reads what is inside: the bath's own mix.
 *   2 Pits    - pits dimple in, lined with pockets. Tag a pit bubble: almost
 *               nothing but packets, against 1 in 100 out here in the bath.
 *   3 Zoom    - the Lens on one pit before it closes: the pockets, packets
 *               stuck in three of them, two more drifting off unstuck.
 *   4 Bath    - the learner takes the packet out of the bath. Bubbles still bud
 *               anywhere; the pits dimple, find nothing and flatten out again.
 *
 * Canvas: a hundred things drifting, dimples deepening, vesicles pinching off
 * and sinking into the cell are all continuous motion, so this scene never
 * comes to rest. Labels are chips only.
 */
import { StoryScene } from '../shared/StoryScene.js';
import { drawWall, drawShelf, drawCard, pill, popAt, leader, mix, darken, alpha, mulberry32 } from '../shared/StoryKit.js';
import {
  LAY_OBS, Surface, drawThing, cardText, makeBath,
} from './WhichPickKit.js';

const S_LENS = 0, S_ANY = 1, S_PIT = 2, S_ZOOM = 3, S_BATH = 4;
const BEAT_STEP_MAP = [
  [{ idx: S_LENS, dwellMs: null }],
  [{ idx: S_ANY, dwellMs: null }],
  [{ idx: S_PIT, dwellMs: null }],
  [{ idx: S_ZOOM, dwellMs: null }],
  [{ idx: S_BATH, dwellMs: null }],
];

/** Where the magnified pocket sits on the zoom beat. */
const Z = { cx: 214, cy: 262, r: 150, wall: 38, dip: 34 };

export class WhichPickupScene extends StoryScene {
  static CONTINUOUS = true;    // the surface never stops budding: that IS the model
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static LENS_STAGE = S_LENS;
  static ARIA_LABEL =
    'A cell wall in cross-section, a hundred million times bigger, with a hundred dissolved things in the bath ' +
    'outside and only one of them a cholesterol packet. Bubbles bud off the wall all the time. A bubble that ' +
    'forms anywhere holds nine things in the same proportions as the bath, so tagging it reads no packets out ' +
    'of nine. A bubble that forms at a pit is lined with pockets that fit the packet and nothing else, and it ' +
    'holds eight packets out of nine: about ninety times more concentrated than the bath. Zoomed in on a pit, ' +
    'three pockets hold packets and two packets drift off unstuck. Take the packet out of the bath and the pits ' +
    'dimple, find nothing and flatten out, while bubbles still bud anywhere along the wall.';

  static CONTROLS = [
    { type: 'button', id: 'zoom', label: 'Name what is stuck' },
    { type: 'select', id: 'bath', label: 'The bath:', options: [
      { value: 'mixed', label: 'mixed' }, { value: 'nopackets', label: 'no packets' },
    ] },
  ];

  constructor(container, config) {
    super(container, config);
    const L = LAY_OBS;
    this._surf = new Surface(mulberry32(1107), {
      wall: L.wall,
      bath: L.bath,
      bathItems: makeBath(mulberry32(4404), L.bath, 20, 5, { packetAt: 57 }),
      pits: L.pits,
      dimpleW: 52,
      dimpleD: 24,
      restY: L.restY,
      goneY: L.goneY,
      inside: L.cell,
      face: { ...L.face, mood: 'watch' },
    });
    // the magnified pit on the zoom beat: the same wall, the same pockets, drawn big
    this._zoom = new Surface(mulberry32(77), {
      wall: { x0: Z.cx - Z.r, x1: Z.cx + Z.r, top: Z.cy, thick: Z.wall },
      pits: [Z.cx],
      dimpleW: 90,
      dimpleD: Z.dip,
      pitsPerDimple: 5,
      pocketScale: 1.45,
    });
    this._zoom.buds = [{ x: Z.cx, pit: true, t: 0, depth: 1, w: 90, items: [], got: 3 }];
    this._tagAny = null;        // { contents } - kept as a snapshot, so it survives a beat change
    this._tagPit = null;
    this._found = { any: false, pit: false, pocket: false };
    this._tapPocket = null;
    this._bathValue = 'mixed';
    this._pits = 0;             // vesicles budded at a pit since the bath last changed
    this._anywhere = 0;
    this._inside = 0;             // vesicles the cell has taken in on this beat
    this._armed = -1;            // seconds since a dimple was armed for tagging
    this._cleared = -1;         // seconds since the learner emptied the bath
    this._verdict = -1;         // seconds since all three finds landed
  }

  // -- The Lens honesty card -----------------------------------------------------

  lensRows(c) {
    return [
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 4, y, 10, 0, Math.PI * 2);
          g.fillStyle = c.s5; g.fill();
          g.strokeStyle = c.bgDeep; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x + 4, y + 5); g.lineTo(x + 12, y + 13); g.stroke();
        },
        text: 'the surface: 100 million x',
        sub: 'and this is one slice through it',
      },
      {
        icon: (g, x, y) => {
          g.beginPath(); g.arc(x - 8, y + 2, 5, 0, Math.PI * 2);
          g.fillStyle = c.s1; g.fill();
          g.beginPath(); g.moveTo(x + 1, y - 9); g.lineTo(x + 9, y + 2);
          g.lineTo(x + 1, y + 12); g.lineTo(x - 7, y + 2); g.closePath();
          g.fillStyle = c.s2; g.fill();
        },
        text: 'dissolved things: drawn as balls',
        sub: 'their real shapes are nothing like this',
      },
      {
        icon: (g, x, y) => {
          g.strokeStyle = c.accent; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath();
          g.arc(x, y, 11, 0, Math.PI * 2);
          g.moveTo(x, y); g.lineTo(x, y - 7);
          g.moveTo(x, y); g.lineTo(x + 5, y + 3);
          g.stroke();
        },
        text: 'bubbles: about life speed',
        sub: 'a real one buds in a second or so',
      },
    ];
  }

  // -- Beats ----------------------------------------------------------------------

  enter(stage) {
    const st = stage === S_LENS || stage === S_ANY
      ? { pits: [] }
      : { pits: LAY_OBS.pits, packets: stage !== S_BATH || this._bathValue !== 'nopackets' };
    this._surf.reset(st);
    this._surf.live = true;
    this._pits = 0;
    this._anywhere = 0;
    this._inside = 0;
    this.requestUiUpdate?.();
  }

  // -- Controls -------------------------------------------------------------------

  isControlHidden(id) {
    if (id === 'zoom') return this.stage !== S_ZOOM;
    if (id === 'bath') return this.stage !== S_BATH;
    return true;
  }

  isControlDisabled(id) {
    return id === 'zoom' && this._found.pocket;
  }

  getControlValue(id) {
    return id === 'bath' ? this._bathValue : undefined;
  }

  onControlChange(id, value) {
    this.animateFor?.();
    if (!this._guard(id)) return;
    if (id === 'zoom') {
      // the button is the same find the tap makes, so it needs the same anchor:
      // the leader line in _drawZoom is drawn from whichever pocket it names
      this._tapPocket = this._zoom.pocketPositions().find((s) => s.filled) || null;
      this._found.pocket = true;
      this._checkAll();
      return;
    }
    if (id === 'bath' && value !== this._bathValue) {
      this._bathValue = value;
      this._pits = 0;
      this._anywhere = 0;
      this._inside = 0;
      if (value === 'nopackets') {
        this._surf.packets = false;
        this._surf.dropPackets();
        this._cleared = 0;
      } else {
        this._surf.packets = true;
        this._surf.buds = [];
        this._cleared = -1;
      }
    }
    this.requestUiUpdate?.();
  }

  _checkAll() {
    if (this._verdict < 0 && this._found.any && this._found.pit && this._found.pocket) {
      this._verdict = 0;
      const b = LAY_OBS.cardB;
      this.celebrate(b.x + b.w / 2, b.y + 110, 28);
    }
    this.requestUiUpdate?.();
  }

  // -- Frame ----------------------------------------------------------------------

  update(d) {
    for (const e of this._surf.advance(d)) {
      if (e.type === 'pinch') {
        if (e.pit && e.sharp) this._pits += 1; else this._anywhere += 1;
      } else if (e.type === 'absorb') this._inside += 1;
      else if (e.type === 'tagged') this._onTagged(e);
    }
    if (this._cleared >= 0 && this._cleared < 1.2) this._cleared += d;
    if (this._armed >= 0 && this._armed < 1.2) this._armed += d;
    if (this._verdict >= 0 && this._verdict < 1.2) this._verdict += d;
  }

  // -- Pointer: a tap tags a bubble, or names what is stuck in a pocket ----------

  pointerUp(p) {
    if (this.stage === S_ZOOM) { this._tapZoom(p); return; }
    const hit = this._surf.tapAt(p.x, p.y);
    if (!hit) return;
    if (hit.kind === 'tagged') this._onTagged(hit);
    else { this._armed = 0; this.requestUiUpdate?.(); }
  }

  /** A tagged bubble's contents go in the ledger. */
  _onTagged(hit) {
    if (hit.pit && hit.sharp) {
      this._tagPit = { contents: hit.contents.slice() };
      this._found.pit = true;
    } else if (!hit.pit) {
      this._tagAny = { contents: hit.contents.slice() };
      this._found.any = true;
    } else return;
    this.requestUiUpdate?.();
    this._checkAll();
  }

  _tapZoom(p) {
    if (this._found.pocket) return;
    if (Math.hypot(p.x - Z.cx, p.y - Z.cy) > Z.r) return;
    for (const s of this._zoom.pocketPositions()) {
      if (Math.hypot(p.x - s.x, p.y - s.y) > 34) continue;
      if (!s.filled) return;                     // an empty pocket has nothing to read
      this._found.pocket = true;
      this._tapPocket = s;
      this._checkAll();
      return;
    }
  }

  // -- Drawing --------------------------------------------------------------------

  draw(ctx, c, t) {
    drawWall(ctx, c);
    drawShelf(ctx, c, 8, 672, 496);
    if (this.stage === S_ZOOM) this._drawZoom(ctx, c, t);
    else this._surf.draw(ctx, c, t);
    this._chips(ctx, c, t);
    this._cardInside(ctx, c, t);
    this._cardFinds(ctx, c, t);
  }

  /** Chips over the apparatus: what this beat is asking the learner to do. */
  _chips(ctx, c, t) {
    if (this.stage === S_LENS) return;
    const pulse = 1 + 0.05 * Math.sin(t * 5);
    const L = LAY_OBS;
    if (this.stage !== S_ZOOM) pill(ctx, c, `bubbles inside: ${this._inside}`, 270, 478, { bg: c.s5, size: 14 });
    if (this.stage === S_BATH) {
      pill(ctx, c, `bubbles anywhere: ${this._anywhere}`, L.cell.x + L.cell.w, 316, {
        bg: c.s1, size: 15, align: 'right',
      });
      pill(ctx, c, `pit bubbles: ${this._pits}`, L.cell.x + L.cell.w, 352, {
        bg: this._pits > 0 ? c.good : c.warning, size: 15, align: 'right',
      });
      if (this._cleared >= 0) {
        const r = popAt(this._cleared, 0.5);
        if (r) pill(ctx, c, 'the pits stay flat', 270, 440, { bg: c.warning, size: 16, ...r });
      } else {
        pill(ctx, c, 'take the packet out', 270, 440, { bg: c.accent, size: 15, scale: pulse });
      }
      return;
    }
    pill(ctx, c, this.stage === S_ZOOM ? 'one pit, under the Lens' : 'outside: the bath',
      L.bath.x, 30, { bg: c.s1, size: 15, align: 'left' });
    if (this.stage === S_ANY) {
      if (!this._found.any) this._hint(ctx, c, 'tap a bubble to tag it', pulse);
      else pill(ctx, c, 'it took the bath\'s mix', 270, 440, { bg: c.good, size: 15 });
    }
    if (this.stage === S_PIT) {
      pill(ctx, c, 'pits line the wall', 218, 196, { bg: c.s5, size: 15 });
      const lp = pill(ctx, c, 'a pocket fits one thing', L.bath.x + L.bath.w, 128, {
        bg: c.s5, size: 15, align: 'right',
      });
      leader(ctx, lp.x0 - 4, 128, L.pits[1] + 14, 224, c.s5, 0.85);
      if (!this._found.pit) this._hint(ctx, c, 'now tap a pit bubble', pulse);
      else pill(ctx, c, 'read both against the bath', 270, 440, { bg: c.good, size: 15 });
    }
    if (this.stage === S_ZOOM) {
      if (!this._found.pocket) {
        pill(ctx, c, 'tap a packet in a pocket', 218, 476, { bg: c.accent, size: 15, scale: pulse });
      } else {
        pill(ctx, c, 'a packet, stuck', 218, 476, { bg: c.good, size: 15 });
      }
    }
  }

  /** The one hint chip on a beat: a watch-this-one state while a dimple fills. */
  _hint(ctx, c, text, pulse) {
    if (this._armed >= 0 && this._armed < 1.4) {
      pill(ctx, c, 'watch this one', 270, 440, { bg: c.warning, size: 15 });
      return;
    }
    pill(ctx, c, text, 270, 440, { bg: c.accent, size: 15, scale: pulse });
  }

  /** Card A: what is inside the tagged bubble, against the bath. */
  _cardInside(ctx, c, t) {
    const k = LAY_OBS.cardA;
    // once the packet is out of the bath there is no 1-in-100 left to compare against
    const empty = !this._surf.packets;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    cardText(ctx, c, k.x + 16, k.y + 24, 'what is inside', { size: 14, col: c.labelMuted });
    if (empty) {
      cardText(ctx, c, k.x + 16, k.y + 56, 'the bath: none left', { size: 14, col: c.labelMuted });
    } else {
      drawThing(ctx, c, 'packet', k.x + 26, k.y + 56, 1.05);
      cardText(ctx, c, k.x + 44, k.y + 56, 'the bath: 1 in 100', { size: 14, col: c.labelMuted });
    }

    const tag = this._tagPit || this._tagAny;
    const gx = k.x + 76, gy = k.y + 108, gap = 34;
    for (let i = 0; i < 9; i++) {
      const cx = gx + (i % 3) * gap, cy = gy + Math.floor(i / 3) * gap;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fillStyle = mix(c.bgDeep, c.raised, 0.7);
      ctx.fill();
      if (tag) drawThing(ctx, c, tag.contents[i], cx, cy, 1.2, { phase: t });
    }
    const np = tag ? tag.contents.filter((x) => x === 'packet').length : 0;
    cardText(ctx, c, k.x + 16, k.y + 212, tag ? `packets ${np} of 9` : 'nothing tagged yet', {
      size: 15, col: tag ? c.label : c.labelMuted,
    });
    if (!tag) {
      pill(ctx, c, 'tap a bubble', k.x + k.w / 2, k.y + 234, { bg: c.accent, size: 14, scale: 1 + 0.04 * Math.sin(t * 5) });
    } else if (empty) {
      // the 90x claim was against the old bath; with nothing in it there is nothing to stand down to
      pill(ctx, c, 'the bath is empty now', k.x + k.w / 2, k.y + 234, { bg: c.labelMuted, size: 14 });
    } else if (np >= 8) {
      pill(ctx, c, 'about 90x the bath', k.x + k.w / 2, k.y + 234, { bg: c.good, size: 15 });
    } else {
      pill(ctx, c, 'the bath\'s own mix', k.x + k.w / 2, k.y + 234, { bg: c.s1, size: 15 });
    }
  }

  /** Card B: the three things the learner has found, and the tally. */
  _cardFinds(ctx, c) {
    const k = LAY_OBS.cardB;
    drawCard(ctx, c, k.x, k.y, k.w, k.h);
    cardText(ctx, c, k.x + 16, k.y + 24, 'your finds', { size: 14, col: c.labelMuted });
    const rows = [
      ['a bubble off the wall', this._found.any],
      ['a bubble at a pit', this._found.pit],
      ['stuck in a pocket', this._found.pocket],
    ];
    rows.forEach(([text, done], i) => {
      const cy = k.y + 58 + i * 34;
      const cx = k.x + 28;
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fillStyle = done ? c.good : mix(c.bgDeep, c.raised, 0.7);
      ctx.fill();
      if (done) {
        ctx.strokeStyle = c.bgDeep;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy); ctx.lineTo(cx - 1, cy + 4); ctx.lineTo(cx + 5, cy - 4);
        ctx.stroke();
      }
      cardText(ctx, c, k.x + 48, cy, text, { size: 14, col: done ? c.label : c.labelMuted });
    });
    const n = Number(this._found.any) + Number(this._found.pit) + Number(this._found.pocket);
    if (n < 3) pill(ctx, c, `${n} of 3 found`, k.x + k.w / 2, k.y + 172, { bg: c.labelMuted, size: 14 });
    else {
      const q = this._verdict >= 0 ? popAt(this._verdict, 0) : null;
      pill(ctx, c, 'all three found', k.x + k.w / 2, k.y + 172, { bg: c.good, size: 15, ...(q || {}) });
    }
  }

  // -- Beat 3: the Lens leaned into one pit --------------------------------------

  _drawZoom(ctx, c, t) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(Z.cx, Z.cy, Z.r, 0, Math.PI * 2);
    ctx.clip();
    // the magnified bath, still drifting
    ctx.fillStyle = mix(c.bgSurface, c.water, 0.1);
    ctx.fillRect(Z.cx - Z.r, Z.cy - Z.r, Z.r * 2, Z.r * 2);
    for (let i = -5; i <= 5; i++) {
      const row = ((i * 31) % 96 + 96) % 96;
      drawThing(ctx, c, i % 3 === 0 ? 'salt' : 'sugar',
        Z.cx + i * 37 + Math.sin(t * 0.8 + i) * 5, Z.cy - Z.r + 34 + row, 2);
    }
    this._zoom.drawWall(ctx, c);
    this._zoom.drawPits(ctx, c, t);
    // two packets that found no pocket, drifting off the rim
    for (let i = 0; i < 2; i++) {
      const p = 0.5 + 0.5 * Math.sin(t * 0.9 + i * 2.1);
      drawThing(ctx, c, 'packet', Z.cx - 72 + i * 144, Z.cy - Z.r + 56 - p * 18, 1.4);
    }
    ctx.restore();
    // the Lens rim
    ctx.beginPath();
    ctx.arc(Z.cx, Z.cy, Z.r, 0, Math.PI * 2);
    ctx.strokeStyle = darken(c.warning, 0.45);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Z.cx, Z.cy, Z.r + 3, 0, Math.PI * 2);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Z.cx, Z.cy, Z.r - 5, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(c.warning, 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // labels, outside the glass so they stay crisp
    const spots = this._zoom.pocketPositions();
    const lp = pill(ctx, c, 'the pockets', 24, 440, { bg: c.s5, size: 15, align: 'left' });
    leader(ctx, lp.x0 + lp.w / 2, lp.y0 - 4, spots[0].x, spots[0].y, c.s5, 0.85);
    if (this._found.pocket && this._tapPocket) {
      const hs = this._tapPocket;
      leader(ctx, 346, 462, hs.x, hs.y, c.good, 0.85);
    }
  }
}
