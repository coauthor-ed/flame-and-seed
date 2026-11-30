// hand-tuned (P-105-04): two bead chains drawn here (carbon holds, silicon falls apart)
/**
 * SiliconOpener - lesson 04-01-03 opener (motif: snap-off). On a moonlit parapet a warm chain
 * (carbon) and a grey chain (silicon) build up bead by bead. The carbon chain holds; the grey
 * chain's links let go and its beads roll apart.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, chain, kv } from '../shared/OpenerKit.js';

const S = 545, N = 5, R = 22;
const zig = (x0) => Array.from({ length: N }, (_, i) => [x0 + i * 62, (i % 2 ? -34 : -64)]);
const grow = (i, t) => (t - 1.0 - i * 0.35) / 0.3;
const C = zig(0), G = zig(0);
// the grey beads after the break: roll apart and settle on the ledge (y = -R)
const G2 = G.map(([x], i) => [x + (i - 2) * 50, -R]);

export class SiliconOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a moonlit rooftop ledge two chains of five beads build up side by side, '
    + 'a warm one and a grey one. The warm chain holds together. The links of the grey chain let go '
    + 'and its beads roll apart along the ledge. Kabir watches. The question appears: Could silicon '
    + 'replace carbon in living things?';
  static OPEN = opener({
    backdrop: '../../media/L04-01-03/open-bg.jpg',
    question: 'Could silicon replace carbon in living things?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 450, 1.25], [6.5, 700, 450, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.3]],
    layers: [
      ...chain([400, S], { pos: () => C, r: R, tone: 'warm', show: grow, id: 'carbon' }),
      ...chain([830, S], { id: 'silicon', r: R, tone: 'glass', show: grow,
        pos: (t) => { const u = Math.max(0, Math.min(1, (t - 3.3) / 1.0));
          return G.map((q, i) => [q[0] + (G2[i][0] - q[0]) * u, q[1] + (G2[i][1] - q[1]) * u * u]); },
        link: (i, t) => kv([[3.1, 1], [3.4, 0]], t + i * 0.04) }),
      ...ring([954, S - 40], { t0: 4.4, r: 170, tone: 'flame' }),
      ...cast('kabir-stand-watch', 'left', { t: 4.6, h: 0.43 }),
    ],
  });
}
