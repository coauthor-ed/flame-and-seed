// hand-tuned (P-105-07): the scent trail, the marching ants, the smudge and the mending are drawn here
/**
 * AntTrailOpener - lesson 07-04-01 opener (motif: ant-line). A line of ants runs along the kitchen
 * counter from a crack in the wall to a jar of sugar, on a faint scent trail. A fingertip smudges a gap
 * in the trail. The ants that reach the gap mill about, lost, until the trail is laid again and the
 * line mends.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, ant } from '../shared/OpenerKit.js';

const SY = 546, X0 = 240, X1 = 840, JX = 900, GX = 640, N = 14, LEN = X1 - X0;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const half = (t) => 58 * cl((t - 3.0) / 0.2) * (1 - sm(cl((t - 3.9) / 0.7)));

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = cl((t - 0.1) / 0.5), hw = half(t);
  // the scent trail, with its gap
  ctx.globalAlpha = A * seen * 0.5; ctx.strokeStyle = tones.gold; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X0, SY - 3);
  if (hw > 1) { ctx.lineTo(GX - hw, SY - 3); ctx.moveTo(GX + hw, SY - 3); }
  ctx.lineTo(X1, SY - 3); ctx.stroke();
  if (hw > 1) {
    ctx.globalAlpha = A * 0.45 * hw / 58; ctx.fillStyle = tones.glass;
    ctx.beginPath(); ctx.ellipse(GX, SY - 3, hw + 6, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  // the fingertip that makes the smudge
  const down = sm(cl((t - 2.5) / 0.45)) * (1 - sm(cl((t - 3.1) / 0.45)));
  if (down > 0.01) {
    ctx.globalAlpha = A * cl(down * 3); ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(GX - 26, lerp(120, SY - 150, down), 52, 150, 26); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = A;
  // the ants
  for (let i = 0; i < N; i++) {
    const s = (t * 95 + i * (LEN / N)) % LEN, x = X0 + s;
    const edge = cl(s / 30) * cl((LEN - s) / 30);
    const d = Math.abs(x - GX), lost = hw > 1 ? cl((hw + 30 - d) / 30) : 0;
    const dx = Math.sin(t * 7 + i * 3) * 16 * lost, dy = (Math.cos(t * 6 + i * 2) * 0.5 - 0.5) * 12 * lost;
    const dir = lost > 0.3 && Math.sin(t * 4 + i * 1.7) < 0 ? -1 : 1;
    ant(ctx, tones, x + dx, SY - 2 + dy, { dir, s: 1, step: t * 3 + i * 0.37, a: seen * edge });
  }
} };

export class AntTrailOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A line of ants runs along the kitchen counter from a crack in the wall '
    + 'to a jar of sugar, on a faint scent trail. A fingertip smudges a gap in the trail. The ants that '
    + 'reach the gap mill about, lost, until the trail is laid again and the line mends. Ajji leans in. '
    + 'The question appears: Who draws the line the ants follow?';
  static OPEN = opener({
    backdrop: '../../media/L07-04-01/open-bg.jpg',
    question: 'Who draws the line the ants follow?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 620, 444, 1.25], [6.5, 620, 449, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...vessel('jar', [JX, SY], { w: 110, h: 130, level: 0.55, tone: 'gold' }),
      film,
      ...ring([GX, SY - 20], { t0: 5.8, r: 130, tone: 'warm' }),
      ...cast('ajji-lean-in', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
