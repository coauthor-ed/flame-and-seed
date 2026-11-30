// hand-tuned (P-105-04): the seed and the coin it gives out are drawn here; the match flares in
/**
 * PhosphorusOpener - lesson 04-06-01 opener (motif: spark-to-seed). A match flares on a counter.
 * A spark jumps across to a dry seed, and a small gold coin pops out of the seed and lands
 * beside it.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, prop, ring, zip, kv } from '../shared/OpenerKit.js';

const S = 456, MX = 560, SX = 880, SY = S - 30, POP = 4.0;
const cl = (v) => Math.max(0, Math.min(1, v));

const seed = { id: 'seed', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the seed lies on the counter; it gives a small jolt when the spark lands
  const j = t > POP - 0.1 && t < POP + 0.3 ? Math.sin((t - POP + 0.1) * 40) * 3 * (1 - (t - POP + 0.1) / 0.4) : 0;
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.3;
  ctx.beginPath(); ctx.ellipse(SX, S - 2, 50, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.fillStyle = tones.seed; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(SX + j, SY, 45, 30, -0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.arc(SX - 22 + j, SY - 6, 5, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * 0.45; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(SX + 12 + j, SY - 14, 14, 6, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  // the coin: out of the top of the seed, an arc to the right, a bounce, then it stands
  if (t < POP) return;
  const u = cl((t - POP) / 0.7);
  const x = SX + 10 + 80 * u;
  const y = kv([[POP, SY - 30], [POP + 0.35, SY - 110], [POP + 0.7, S - 18], [POP + 0.85, S - 30], [POP + 1.0, S - 18]], t);
  const spin = Math.abs(Math.cos(cl((t - POP) / 1.0) * Math.PI * 3));
  const rx = 18 * Math.max(0.25, t > POP + 1.0 ? 1 : spin);
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.3 * u;
  ctx.beginPath(); ctx.ellipse(x, S - 2, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A; ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, rx, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = A * 0.6; ctx.fillStyle = tones.lite;
  ctx.beginPath(); ctx.ellipse(x - rx * 0.3, y - 6, rx * 0.3, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
} };

export class PhosphorusOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A match burns bright on a counter. A spark jumps across to a dry seed '
    + 'and a small gold coin pops out of it. Kabir peers at the match. The question appears: '
    + 'What is phosphorus doing inside a seed?';
  static OPEN = opener({
    backdrop: '../../media/L04-06-01/open-bg.jpg',
    question: 'What is phosphorus doing inside a seed?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 720, 350, 1.3], [6.5, 720, 356, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...prop('prop-matchstick-lit', [MX, S], { h: 150, alpha: [[0.4, 0], [0.8, 1]] }),
      { id: 'match-flare', kind: 'glow', front: true, at: [MX + 40, S - 100], r: 150, tone: 'warm',
        alpha: [[0.6, 0], [0.9, 1], [1.6, 0.55], [2.9, 0.55], [3.1, 0.9], [3.6, 0.5]] },
      seed,
      ...zip('spark', [MX + 45, S - 105], [SX - 10, SY - 30], { t0: 3, dur: 0.9, bend: -110, tone: 'gold' }),
      ...ring([SX + 40, S - 50], { t0: 4.8, r: 110, tone: 'gold' }),
      ...cast('kabir-peer-matchstick', 'left', { t: 5.0, h: 0.43 }),
    ],
  });
}
