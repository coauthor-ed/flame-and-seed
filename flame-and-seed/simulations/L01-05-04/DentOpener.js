// hand-tuned (P-105-01): copper pot and sulphur lump drawn here; the pot lands and dents, the lump lands and crumbles
/**
 * DentOpener - lesson 01-05-04 opener (motif: drop-dent). The copper pot dents and rings; the sulphur lump crumbles to powder.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, hz, kv, ring } from '../shared/OpenerKit.js';
const S = 520, P = 560, L = 800;

export class DentOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A copper pot falls to the stone floor, dents and rings. A lump of '
    + 'yellow sulphur falls next to it and crumbles into powder. Ajji folds her arms. The '
    + 'question appears: Both are elements. Why does one dent, one crumble?';
  static OPEN = opener({
    backdrop: '../../media/L01-05-04/open-bg.jpg',
    question: 'Both are elements. Why does one dent, one crumble?',
    duration: 10,
    camera: [[0, 672, 384, 1], [0.4, 620, 438, 1.3], [2.4, 760, 438, 1.3], [5, 680, 438, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      { id: 'pot', kind: 'draw', at: [P, S], draw(ctx, { t, tones }) {
        if (t < 0.4) return;
        const y = kv([[0.4, -300], [1, 0, 'in'], [1.15, -14], [1.3, 0]], t);
        const dent = Math.max(0, Math.min(1, (t - 1) / 0.12));
        ctx.translate(0, y);
        ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.25;
        ctx.beginPath(); ctx.ellipse(0, -y + 2, 70, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha /= 0.25;
        ctx.fillStyle = tones.warm;
        ctx.beginPath(); ctx.ellipse(0, -52, 64, 52, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-42, -118, 84, 22);
        ctx.fillStyle = tones.flame; ctx.fillRect(-50, -124, 100, 12);
        // the dent: a flat, shaded bite in the side that met the floor
        if (dent > 0) {
          ctx.fillStyle = tones.dark; ctx.globalAlpha *= 0.45 * dent;
          ctx.beginPath(); ctx.ellipse(-38, -24, 20 * dent, 12 * dent, 0.6, 0, Math.PI * 2); ctx.fill();
        }
      } },
      { id: 'lump', kind: 'draw', at: [L, S], draw(ctx, { t, tones }) {
        if (t < 2.6) return;
        const y = kv([[2.6, -300], [3.05, 0, 'in']], t);
        const u = Math.max(0, Math.min(1, (t - 3.15) / 0.6));
        const e = u * u * (3 - 2 * u);
        ctx.fillStyle = tones.gold;
        for (let i = 0; i < 18; i++) {
          const a = hz(i, 1) * Math.PI * 2, r = 22 * Math.sqrt(hz(i, 2));
          const x0 = Math.cos(a) * r, y0 = -34 + Math.sin(a) * r;
          const x1 = (hz(i, 3) - 0.5) * 150 * (0.4 + hz(i, 4)), y1 = -4 - 18 * hz(i, 5) * (1 - Math.abs(x1) / 110);
          const sz = 14 - 6 * e + 3 * hz(i, 6);
          ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * e, y + y0 + (y1 - y0) * e, sz, 0, Math.PI * 2); ctx.fill();
        }
      } },
      ...ring([P, S - 50], { t0: 1.05, r: 110, tone: 'warm' }),
      ...cast('ajji-arms-folded', 'right', { t: 4.4, h: 0.42 }),
    ],
  });
}
