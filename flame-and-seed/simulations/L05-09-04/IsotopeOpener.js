// hand-tuned (P-105-05 part 2): the sprigs, the two marked molecules and their bubbles are drawn here
/**
 * IsotopeOpener - lesson 05-09-04 opener (motif: heavy-atom). Two jars of water with a green sprig in
 * each stand on the library table under the lamp. In the left jar a water molecule carries a gold
 * atom; in the right a carbon dioxide molecule does. Both sprigs give off bubbles. On the left the
 * gold atom leaves in a bubble and floats up out of the jar. On the right the gold atom goes into
 * the sprig and stays there.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, bubbles, ball, rod } from '../shared/OpenerKit.js';

const SY = 549, LX = 500, RX = 830, JW = 160, JH = 180, SURF = SY - 6 - (JH - 18) * 0.8;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const LEAF = (x) => [x + 26, SY - 110];            // a leaf on the sprig, where the gold atom goes in

function sprig(ctx, tones, x) {
  ctx.strokeStyle = tones.leaf; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, SY - 8); ctx.quadraticCurveTo(x - 10, SY - 80, x + 4, SY - 140); ctx.stroke();
  ctx.fillStyle = tones.leaf;
  for (let k = 0; k < 5; k++) {
    const y = SY - 40 - k * 22, s = k % 2 ? 1 : -1;
    ctx.save(); ctx.translate(x - 4 + k * 1.5, y); ctx.rotate(s * 1.0);
    ctx.beginPath(); ctx.ellipse(0, -16, 7, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  sprig(ctx, tones, LX); sprig(ctx, tones, RX);
  // left: water, H-O-H with the O gold; at 2.4 the O goes to the leaf, then up out as a gold bubble
  {
    const m = [LX - 46, SY - 70], u = sm(cl((t - 2.0) / 0.5)), [lx, ly] = LEAF(LX);
    const hA = 1 - cl((t - 2.0) / 0.4);
    rod(ctx, tones, m[0] - 22, m[1] + 14, m[0], m[1], 5, 'lite', hA); rod(ctx, tones, m[0] + 22, m[1] + 14, m[0], m[1], 5, 'lite', hA);
    ball(ctx, tones, m[0] - 22, m[1] + 14, 8, 'lite', hA); ball(ctx, tones, m[0] + 22, m[1] + 14, 8, 'lite', hA);
    const v = cl((t - 2.6) / 1.6);
    let x = m[0] + (lx - m[0]) * u, y = m[1] + (ly - m[1]) * u;
    if (v > 0) { x = lx + Math.sin(v * 9) * 6; y = ly + (SURF - 150 - ly) * sm(v); }
    if (v > 0) {
      ctx.globalAlpha = A * 0.9; ctx.strokeStyle = tones.lite; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = A;
    }
    ball(ctx, tones, x, y, 10, 'gold');
  }
  // right: carbon dioxide, O=C=O with one O gold; at 3.4 it goes to the leaf and the gold O stays in it
  {
    const m = [RX - 48, SY - 66], u = sm(cl((t - 3.4) / 0.6)), [lx, ly] = LEAF(RX);
    const x = m[0] + (lx - m[0]) * u, y = m[1] + (ly - m[1]) * u, fade = 1 - cl((t - 4.0) / 0.5);
    rod(ctx, tones, x - 48, y, x, y, 6, 'lite', fade);
    ball(ctx, tones, x - 48, y, 10, 'lite', fade); ball(ctx, tones, x - 24, y, 11, 'smoke', fade);
    if (t > 4.0) { ctx.globalAlpha = A * 0.5 * cl((t - 4.0) / 0.4); ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(lx, ly, 20, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = A; }
    ball(ctx, tones, x, y, 10, 'gold');
  }
  ctx.globalAlpha = A;
} };

export class IsotopeOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two jars of water, each with a green sprig, stand on the library '
    + 'table under the lamp. In the left jar a water molecule carries a gold atom; in the right jar a '
    + 'carbon dioxide molecule carries one. Both sprigs give off bubbles. On the left the gold atom '
    + 'goes into the sprig and leaves again in a bubble that floats up out of the jar. On the right '
    + 'the gold atom goes into the sprig and stays there. Ajji watches. The question appears: Does '
    + 'the oxygen come from water or carbon dioxide?';
  static OPEN = opener({
    backdrop: '../../media/L02-02-03/open-bg.jpg',
    question: 'Does the oxygen come from water or carbon dioxide?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 670, 410, 1.25], [6.5, 670, 414, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.1]],
    layers: [
      ...vessel('jarL', [LX, SY], { w: JW, h: JH, level: 0.8, tone: 'water' }),
      ...vessel('jarR', [RX, SY], { w: JW, h: JH, level: 0.8, tone: 'water' }),
      ...bubbles([LX + 10, SY - 120], { t0: 1.2, dur: 6, n: 10, r: 6, rise: 40, w: 30 }),
      ...bubbles([RX + 10, SY - 120], { t0: 1.4, dur: 6, n: 10, r: 6, rise: 40, w: 30 }),
      film,
      ...ring([LX + 26, SURF - 150], { t0: 5.8, r: 70, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
