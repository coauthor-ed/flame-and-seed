// hand-tuned (P-105-08): a four-drawer cabinet; each drawer drops open on its evidence (bone, rock layers, pigeon, letter strips)
/**
 * BuildCaseOpener - lesson 08-05-02 opener (motif: four-drawers). On the museum shelf stands a cabinet
 * of four closed drawers. One by one their fronts drop open: a bone, layers of rock with a shell in
 * them, a pigeon, and two strips of letters that almost match.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, tape } from '../shared/OpenerKit.js';

const SY = 600, W = 190, H = 140, X0 = 672 - W, Y0 = SY - 2 * H - 16, WHEN = [1.2, 2.2, 3.2, 4.0];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);

const ITEM = [
  (ctx, tones, x, y) => {   // a bone
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 50, y + 8); ctx.lineTo(x + 50, y - 8); ctx.stroke();
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 15; ctx.stroke();
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    for (const [bx, by] of [[-56, 0], [-50, 18], [50, -18], [56, 0]]) { ctx.beginPath(); ctx.arc(x + bx, y + by, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  },
  (ctx, tones, x, y) => {   // rock layers with a shell
    ['warm', 'seed', 'gold', 'smoke'].forEach((tn, i) => { ctx.fillStyle = tones[tn]; ctx.fillRect(x - 70, y - 42 + i * 21, 140, 21); });
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 3;
    ctx.beginPath(); for (let k = 0; k < 5; k++) { ctx.moveTo(x + 20, y + 8); ctx.lineTo(x + 20 + Math.cos(-Math.PI + k * Math.PI / 4) * 16, y + 8 + Math.sin(-Math.PI + k * Math.PI / 4) * 16); } ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 20, y + 8, 16, Math.PI, 0); ctx.stroke();
  },
  (ctx, tones, x, y) => {   // a pigeon
    ctx.fillStyle = tones.lite; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x - 6, y + 10, 36, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 30, y - 18, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.moveTo(x + 44, y - 21); ctx.lineTo(x + 56, y - 17); ctx.lineTo(x + 44, y - 13); ctx.fill();
    ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(x + 34, y - 21, 3, 0, Math.PI * 2); ctx.fill();
  },
  (ctx, tones, x, y) => {   // two strips of letters, one box different
    tape(ctx, tones, x - 72, y - 18, 'ATGCCA', { cell: 24, h: 26 });
    tape(ctx, tones, x - 72, y + 18, 'ATGACA', { cell: 24, h: 26, each: (i) => (i === 3 ? { glow: 1 } : null) });
  },
];

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the cabinet body
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.roundRect(X0 - 12, Y0 - 12, 2 * W + 24, 2 * H + 28, 10); ctx.fill(); ctx.stroke();
  for (let k = 0; k < 4; k++) {
    const x = X0 + (k % 2) * W, y = Y0 + Math.floor(k / 2) * H, u = sm(cl((t - WHEN[k]) / 0.45));
    // the opening: dark inside, the item, the front swinging down on its bottom hinge
    ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.85; ctx.fillRect(x + 6, y + 6, W - 12, H - 12); ctx.globalAlpha = A;
    if (u > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x + 6, y + 6, W - 12, H - 12); ctx.clip(); ITEM[k](ctx, tones, x + W / 2, y + H / 2 + 4); ctx.restore(); }
    const fh = (H - 12) * Math.cos(u * Math.PI * 0.5), fy = y + H - 6;
    if (fh > 1) {
      ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.rect(x + 6, fy - fh, W - 12, fh); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(x + W / 2, fy - fh / 2, Math.max(2, 9 * fh / (H - 12)), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = A;
} };

export class BuildCaseOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the museum shelf stands a cabinet of four closed drawers. One by '
    + 'one their fronts drop open: a bone, layers of rock with a shell in them, a pigeon, and two strips '
    + 'of letters that match except for one box. Kabir counts on his fingers. The question appears: What '
    + 'evidence do the four drawers hold?';
  static OPEN = opener({
    backdrop: '../../media/L03-09-03/open-bg.jpg',
    question: 'What evidence do the four drawers hold?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 450, 1.25], [6.5, 672, 450, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([672, SY - 150], { t0: 5.8, r: 260, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
