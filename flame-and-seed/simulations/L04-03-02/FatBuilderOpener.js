// hand-tuned (P-105-04): the backbone bar and the three tails are drawn here
/**
 * FatBuilderOpener - lesson 04-03-02 opener (motif: join-and-drip). A short upright bar with three
 * knobs stands on the marble table. Three long zigzag tails slide in one by one and snap onto the
 * knobs; at each snap a drop of water falls out and lies on the table.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, drops, ball, rod, kv } from '../shared/OpenerKit.js';

const S = 372, BX = 520, JOIN = [1.5, 2.5, 3.5];
const KY = [S - 150, S - 100, S - 50];   // the knobs
const body = { id: 'fat', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  // the backbone: a bar standing on the table, three knobs on its right
  rod(ctx, tones, BX, S - 4, BX, S - 170, 16, 'warm');
  KY.forEach((y, k) => {
    const joined = t >= JOIN[k];
    if (!joined) ball(ctx, tones, BX + 34, y, 11, 'water');
    rod(ctx, tones, BX, y, BX + 26, y, 8, 'lite');
  });
  // the tails: zigzags of eight beads sliding in from the right
  KY.forEach((y, k) => {
    const x0 = kv([[JOIN[k] - 0.9, 1000], [JOIN[k], BX + 40]], t);
    if (t < JOIN[k] - 1.0) return;
    const P = Array.from({ length: 8 }, (_, i) => [x0 + i * 40, y + (i % 2 ? -12 : 0)]);
    for (let i = 0; i < 7; i++) rod(ctx, tones, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], 7, 'lite');
    P.forEach(([x, yy]) => ball(ctx, tones, x, yy, 13, 'gold'));
  });
} };

export class FatBuilderOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A short upright bar with three knobs stands on a marble table. A long '
    + 'zigzag tail of gold beads slides in and snaps onto the first knob, and a drop of water falls out '
    + 'onto the table. The second tail, another drop; the third tail, a third drop. Three drops lie on '
    + 'the table. Ajji stirs. The question appears: What falls out when a fat is built?';
  static OPEN = opener({
    backdrop: '../../media/L04-03-02/open-bg.jpg',
    question: 'What falls out when a fat is built?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 640, 300, 1.3], [6.5, 640, 306, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      body,
      ...drops([BX + 40, S], { times: [JOIN[0] + 0.1], xs: [0], from: 150, r: 9, tone: 'water' }),
      ...drops([BX + 40, S], { times: [JOIN[1] + 0.1], xs: [36], from: 100, r: 9, tone: 'water' }).map((L) => ({ ...L, id: L.id + 'b' })),
      ...drops([BX + 40, S], { times: [JOIN[2] + 0.1], xs: [72], from: 50, r: 9, tone: 'water' }).map((L) => ({ ...L, id: L.id + 'c' })),
      ...ring([BX + 70, S - 10], { t0: 5.6, r: 100, tone: 'water' }),
      ...cast('ajji-stir', 'left', { t: 5.0, h: 0.43 }),
    ],
  });
}
