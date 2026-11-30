// hand-tuned (P-105-02): the four balloons are drawn here; they lie flat, then spring to the four corners
/**
 * BalloonOpener - lesson 02-02-01 opener (motif: spread). Four balloons tied at one knot refuse to lie in one plane.
 * Config of shared/OpenerKit.js presets on shared/ColdOpenScene.js (format: ColdOpenScene.md).
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, kv, ring } from '../shared/OpenerKit.js';
// [tone, flat angle, settled angle, settled length factor]: the last one points at the viewer
const B = [['flame', 172, -90, 1], ['gold', 8, 22, 0.94], ['leaf', 188, 158, 0.94], ['water', -8, 112, 0.6]];
const balloons = { id: 'balloons', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const u = kv([[1.6, 0], [2.4, 1.08], [3.0, 1]], t, 0);
  const kx = 672, ky = kv([[1.4, 470], [2.6, 330]], t);
  ctx.save(); ctx.translate(kx, ky);
  for (const [tone, a0, a1, f] of B) {
    const a = (a0 + (a1 - a0) * u) * Math.PI / 180, L = 170 * (1 + (f - 1) * Math.min(1, u));
    const w = 34 * (1 + (f - 1) * 0.4 * Math.min(1, u));
    ctx.save(); ctx.rotate(a);
    ctx.fillStyle = tones.dark; ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.ellipse(L * 0.55 + 4, 5, L * 0.47, w, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = tones[tone];
    ctx.beginPath(); ctx.ellipse(L * 0.55, 0, L * 0.47, w, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = tones.lite; ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.ellipse(L * 0.6, -w * 0.45, L * 0.22, w * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
} };

export class BalloonOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Four long balloons are tied at one knot. They spring apart and settle '
    + 'pointing to the four corners of a pyramid, never flat. Kabir peers at them. The '
    + 'question appears: Why do four balloons never lie flat?';
  static OPEN = opener({
    backdrop: '../../media/L02-02-01/open-bg.jpg',
    question: 'Why do four balloons never lie flat?',
    duration: 10,
    camera: [[0,672,384,1],[0.8,672,360,1.45],[6.5,672,360,1.45],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      balloons,
      ...ring([672,330], {"t0":3,"r":230,"tone":"gold"}),
      ...cast("kabir-peer", "right", {"t":4,"h":0.42}),
    ],
  });
}
