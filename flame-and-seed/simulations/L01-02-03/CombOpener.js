// hand-tuned (P-105-01): comb and paper bits drawn here; the bits jump up one by one and cling
/**
 * CombOpener - lesson 01-02-03 opener (motif: jump-up). A rubbed comb, held over torn paper, and the bits jump up to it.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, kv, ring } from '../shared/OpenerKit.js';
const S = 545, N = 12;
const COMB = [[0.4, 380], [1.2, 440]];
const BITS = Array.from({ length: N }, (_, i) => ({
  x: 560 + 224 * (i + 0.5) / N + (hz(i, 1) - 0.5) * 14,
  a: (hz(i, 2) - 0.5) * 1.4,
  tj: 1.4 + 3.0 * (i / (N - 1)) ** 1.3 + (hz(i, 3) - 0.5) * 0.2,
}));

export class CombOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. In grey daylight, a plastic comb hangs over a few torn bits of paper '
    + 'on the desk. The bits jump up one by one and cling to the comb. Kabir peers at it '
    + 'closely. The question appears: Not a magnet. So what pulls the paper up?';
  static OPEN = opener({
    backdrop: '../../media/L01-02-03/open-bg.jpg',
    question: 'Not a magnet. So what pulls the paper up?',
    duration: 10,
    camera: [[0, 672, 413, 1.3], [4.8, 672, 423, 1.45], [8, 672, 384, 1]],
    night: [[0, 0.25]],
    layers: [
      { id: 'comb', kind: 'draw', at: [672, 0], draw(ctx, { t, tones }) {
        const cy = kv(COMB, t);
        // the bits: on the desk, then a quick hop up to the underside of the comb
        for (const [i, b] of BITS.entries()) {
          const u = Math.max(0, Math.min(1, (t - b.tj) / 0.28));
          const e = u * u * (3 - 2 * u);
          const tx = (b.x - 672) * 0.75, ty = cy + 16 + (i % 3) * 5;
          const x = (b.x - 672) + (tx - (b.x - 672)) * e, y = S - 4 + (ty - S + 4) * e;
          ctx.save(); ctx.translate(x, y); ctx.rotate(b.a * (1 - e) + e * 0.2 * (hz(i, 4) - 0.5));
          ctx.fillStyle = tones.lite; ctx.fillRect(-9, -5, 18, 10);
          ctx.strokeStyle = tones.dark; ctx.globalAlpha *= 0.4; ctx.lineWidth = 2; ctx.strokeRect(-9, -5, 18, 10);
          ctx.restore();
        }
        // the comb: a flat bar with teeth
        ctx.fillStyle = tones.water;
        ctx.fillRect(-140, cy - 26, 280, 18);
        for (let k = 0; k < 28; k++) ctx.fillRect(-136 + k * 10, cy - 10, 5, 16);
      } },
      ...ring([672, 445], { t0: 5, r: 110, tone: 'water' }),
      ...cast('kabir-peer', 'right', { t: 5.2, h: 0.44 }),
    ],
  });
}
