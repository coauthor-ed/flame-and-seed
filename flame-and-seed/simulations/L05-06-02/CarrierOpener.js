// hand-tuned (P-105-05 part 2): the sugar ring, the two beads and the bucket are drawn here
/**
 * CarrierOpener - lesson 05-06-02 opener (motif: bucket-carry). A ring of six beads (a sugar) sits on
 * the bathroom slab with two gold beads riding on it. One by one the gold beads hop off into an
 * empty bucket; the bucket is lifted and carried away, and the ring is left without them.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, rod, kv } from '../shared/OpenerKit.js';

const SY = 430;
const cl = (v) => Math.max(0, Math.min(1, v));
const RX = 560, RY = SY - 70, RR = 48;              // the sugar ring
const BX = 790, BW = 120, BH = 110;                 // the bucket (bottom middle)
const HOPS = [1.4, 2.4];                            // a gold bead leaves the ring at each
const LIFT = 4.0;
const bucketX = [[LIFT, 0], [LIFT + 1.4, 300]];
const bucketY = [[LIFT - 0.2, 0], [LIFT + 0.3, -60], [LIFT + 1.4, -70]];
const bucketA = [[LIFT + 1.0, 1], [LIFT + 1.5, 0]];
const hex = (i) => [RX + RR * Math.cos(Math.PI / 3 * i - Math.PI / 2), RY + RR * Math.sin(Math.PI / 3 * i - Math.PI / 2)];
const SEAT = [1, 4];                                // ring beads that carry a gold bead

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the ring: six beads joined in a loop
  for (let i = 0; i < 6; i++) { const [x0, y0] = hex(i), [x1, y1] = hex(i + 1); rod(ctx, tones, x0, y0, x1, y1, 7, 'lite'); }
  for (let i = 0; i < 6; i++) { const [x, y] = hex(i); ball(ctx, tones, x, y, 15, i === 0 ? 'water' : 'seed'); }
  // the bucket, lifted and carried off to the right
  const bx = BX + kv(bucketX, t), by = SY + kv(bucketY, t), ba = kv(bucketA, t, 1);
  ctx.globalAlpha = A * ba;
  ctx.fillStyle = tones.water;
  ctx.beginPath(); ctx.moveTo(bx - BW / 2, by - BH); ctx.lineTo(bx + BW / 2, by - BH); ctx.lineTo(bx + BW * 0.38, by); ctx.lineTo(bx - BW * 0.38, by); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * ba * 0.45;
  ctx.beginPath(); ctx.ellipse(bx, by - BH, BW / 2, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A * ba; ctx.strokeStyle = tones.glass; ctx.lineWidth = 5;
  const up = cl((t - LIFT + 0.3) / 0.3);            // the handle stands up when it is lifted
  ctx.beginPath(); ctx.ellipse(bx, by - BH, BW / 2, 20 + 60 * up, 0, Math.PI, 0); ctx.stroke();
  // the gold beads: on the ring, then a hop into the bucket, then they ride in it
  HOPS.forEach((t0, k) => {
    const [sx, sy] = hex(SEAT[k]);
    const u = cl((t - t0) / 0.7);
    const ex = bx - 20 + k * 40, ey = by - BH + 4;
    const x = sx + 22 + (ex - sx - 22) * u, y = sy - 20 + (ey - sy + 20) * u - Math.sin(Math.PI * u) * 120;
    const glow = 0.5 + 0.5 * Math.sin(t * 5 + k);
    ctx.globalAlpha = A * (u >= 1 ? ba : 1) * 0.35 * glow; ctx.fillStyle = tones.gold;
    ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A;
    ball(ctx, tones, x, y, 11, 'gold', u >= 1 ? ba : 1);
  });
  // a dashed trail where the bucket went
  const tr = cl((t - LIFT - 0.2) / 1.2) * (1 - cl((t - 6.4) / 0.8));
  if (tr > 0) {
    ctx.globalAlpha = A * tr * 0.6; ctx.strokeStyle = tones.water; ctx.lineWidth = 4; ctx.setLineDash([10, 12]);
    ctx.beginPath(); ctx.moveTo(BX, SY - BH - 40); ctx.quadraticCurveTo(BX + 150, SY - BH - 110, BX + 300, SY - BH - 80); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.globalAlpha = A;
} };

export class CarrierOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A ring of six beads, a sugar, sits on the bathroom slab with two '
    + 'glowing gold beads riding on it. Beside it stands an empty bucket. One by one the gold beads '
    + 'hop off the ring into the bucket. The bucket is lifted and carried away, and the ring is left '
    + 'without them. Kabir holds up two fingers. The question appears: Who carries the electrons away from glucose?';
  static OPEN = opener({
    backdrop: '../../media/L03-07-01/open-bg.jpg',
    question: 'Who carries the electrons away from glucose?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 330, 1.3], [6.5, 700, 334, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([RX, RY], { t0: 5.8, r: 110, tone: 'gold' }),
      ...cast('kabir-count-fingers', 'left', { t: 4.6, h: 0.42 }),
    ],
  });
}
