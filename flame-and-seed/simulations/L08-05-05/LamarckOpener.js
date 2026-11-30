// hand-tuned (P-105-08): a short-necked animal stretching up to a leaf; its calf is born short-necked; the long neck it might have had fades
/**
 * LamarckOpener - lesson 08-05-05 opener (motif: stretch-neck). On the reading table a short-necked
 * animal stretches its neck up and up to reach a leaf hanging above, and eats it. A calf appears beside
 * it with a short neck. A dotted gold outline of a long neck flickers over the calf and fades: the
 * stretch was not handed down.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 549, AX = 600, CXF = 820, LEAF = [690, SY - 330];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function beast(ctx, tones, x, s, neck, a = 1, dash = false) {   // body on four legs, neck rising forward-up by `neck` px
  ctx.save(); ctx.translate(x, SY); ctx.scale(s, s); ctx.globalAlpha *= a;
  const nx = 52 + neck * 0.3, ny = -96 - neck;
  if (dash) {
    ctx.strokeStyle = tones.gold; ctx.lineWidth = 6; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(40, -96); ctx.lineTo(nx, ny); ctx.stroke(); ctx.beginPath(); ctx.ellipse(nx + 14, ny - 6, 22, 13, 0.2, 0, Math.PI * 2); ctx.stroke();
    ctx.restore(); return;
  }
  ctx.strokeStyle = tones.dark; ctx.lineCap = 'round'; ctx.lineWidth = 12;
  for (const lx of [-40, -22, 22, 40]) { ctx.beginPath(); ctx.moveTo(lx, -70); ctx.lineTo(lx, -2); ctx.stroke(); }
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 7;
  for (const lx of [-40, -22, 22, 40]) { ctx.beginPath(); ctx.moveTo(lx, -70); ctx.lineTo(lx, -2); ctx.stroke(); }
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 24; ctx.beginPath(); ctx.moveTo(36, -90); ctx.lineTo(nx, ny); ctx.stroke();
  ctx.strokeStyle = tones.warm; ctx.lineWidth = 18; ctx.stroke();
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, -90, 62, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(nx + 14, ny - 6, 22, 13, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.seed; for (const [px, py] of [[-30, -100], [0, -80], [24, -102], [-12, -110]]) { ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(nx + 20, ny - 10, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.5));
  const stretch = sm(cl((t - 1.0) / 1.4)), eat = cl((t - 2.5) / 0.4);
  // the leaf on its twig, hanging from above
  ctx.globalAlpha = A * seen; ctx.strokeStyle = tones.leaf; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(LEAF[0] + 40, LEAF[1] - 140); ctx.quadraticCurveTo(LEAF[0] + 30, LEAF[1] - 60, LEAF[0], LEAF[1] - 18); ctx.stroke();
  ctx.globalAlpha = A * seen * (1 - eat); ctx.fillStyle = tones.leaf; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(LEAF[0], LEAF[1], 16, 28, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.globalAlpha = A;
  beast(ctx, tones, AX, 1, lerp(20, 190, stretch), seen);
  const calf = sm(cl((t - 3.2) / 0.5));
  beast(ctx, tones, CXF, 0.6, 20, calf);
  const ghost = cl((t - 4.0) / 0.4) * (1 - cl((t - 5.2) / 0.8)) * (0.6 + 0.4 * Math.sin(t * 9));
  if (ghost > 0) beast(ctx, tones, CXF, 0.6, 190, ghost, true);
  ctx.globalAlpha = A;
} };

export class LamarckOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the reading table a short-necked animal stretches its neck up and '
    + 'up to reach a leaf hanging above, and eats it. A calf appears beside it, with a short neck. A '
    + 'dotted gold outline of a long neck flickers over the calf and fades away. Ajji folds her arms. The '
    + 'question appears: Can use and disuse be passed on?';
  static OPEN = opener({
    backdrop: '../../media/L02-02-03/open-bg.jpg',
    question: 'Can use and disuse be passed on?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 400, 1.2], [6.5, 700, 400, 1.2], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([CXF + 30, SY - 100], { t0: 5.8, r: 170, tone: 'warm' }),
      ...cast('ajji-arms-folded', 'right', { t: 4.8, h: 0.43 }),
    ],
  });
}
