// hand-tuned (P-105-05): the dropper and the colour change are drawn here
/**
 * GalleryOpener - lesson 05-04-04 opener (motif: three-jars). Three jars with blank cards on a
 * table at night. A dropper gives each a drop of an unknown enzyme: the first fizzes, the second
 * changes colour, the thick jelly in the third runs thin and sinks.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, prop, ring, vessel, bubbles, kv } from '../shared/OpenerKit.js';

const SY = 580, XS = [430, 610, 790], HIT = [1.4, 2.8, 4.2];
const cl = (v) => Math.max(0, Math.min(1, v));

const dropper = { id: 'dropper', kind: 'draw', at: [0, 0], front: true, draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const x = kv([[0.6, XS[0] - 40], [1.0, XS[0]], [2.2, XS[0]], [2.6, XS[1]], [3.6, XS[1]], [4.0, XS[2]], [5.0, XS[2]], [5.6, XS[2] + 140]], t);
  const a = cl((t - 0.5) / 0.3) * (1 - cl((t - 5.2) / 0.4)), y = SY - 260;
  if (a <= 0) return;
  ctx.globalAlpha = A * a;
  ctx.fillStyle = tones.glass; ctx.fillRect(x - 8, y - 90, 16, 80);
  ctx.fillStyle = tones.flame; ctx.beginPath(); ctx.ellipse(x, y - 100, 16, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.moveTo(x - 8, y - 10); ctx.lineTo(x + 8, y - 10); ctx.lineTo(x, y + 14); ctx.fill();
  HIT.forEach((h, i) => {
    const u = (t - h + 0.4) / 0.4;
    if (u < 0 || u > 1) return;
    ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.arc(XS[i], y + 20 + u * u * 120, 8, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = A;
} };

export class GalleryOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Three jars stand on a table at night, each with a blank card. A '
    + 'dropper gives each jar one gold drop. The first jar fizzes. The second jar turns from blue '
    + 'to gold. The thick orange jelly in the third runs thin and sinks. Ajji holds up a '
    + 'finger. The question appears: Which of the three hidden enzymes is which?';
  static OPEN = opener({
    backdrop: '../../media/L03-03-02/open-bg.jpg',
    question: 'Which of the three hidden enzymes is which?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 610, 440, 1.4], [6.5, 610, 444, 1.4], [8, 672, 384, 1]],
    night: [[0, 0.55]],
    layers: [
      ...vessel('a', [XS[0], SY], { w: 140, h: 160, level: 0.6, tone: 'leaf' }),
      ...vessel('b', [XS[1], SY], { w: 140, h: 160, level: 0.6, tone: 'water' }),
      { ...vessel('b2', [XS[1], SY], { w: 140, h: 160, level: 0.6, tone: 'gold' })[0], alpha: [[2.9, 0], [3.6, 1]] },
      ...vessel('c', [XS[2], SY], { w: 140, h: 160, level: [[4.2, 0.75], [5.2, 0.35]], tone: 'warm' }),
      ...bubbles([XS[0], SY - 12], { t0: 1.5, dur: 3.5, n: 16, r: 8, rise: 85, w: 100, tone: 'lite' }),
      ...XS.flatMap((x, i) => prop('prop-card-blank', [x + 62, SY + 2], { h: 60 }).map((L) => ({ ...L, id: 'card' + i }))),
      dropper,
      ...ring([XS[1], SY - 90], { t0: 5.8, r: 210, tone: 'gold' }),
      ...cast('ajji-hold-up', 'right', { t: 5.0, h: 0.43 }),
    ],
  });
}
