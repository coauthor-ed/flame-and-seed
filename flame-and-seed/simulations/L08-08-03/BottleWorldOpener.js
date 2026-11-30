// hand-tuned (P-105-08): a plant and two snails; a glass jar comes down over them and the lid shuts; a gold loop circles plant -> snails -> soil -> plant
/**
 * BottleWorldOpener - lesson 08-08-03 opener (motif: sealed-loop). On the window sill a small plant and
 * two snails. A glass jar comes down over them and its lid shuts. Inside, a gold bead starts going round:
 * from the plant to a snail, from the snail to the soil, from the soil back up into the plant, again and
 * again.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, seedling } from '../shared/OpenerKit.js';

const SY = 556, JX = 640, JW = 300, JH = 330;
const LOOP = [[JX - 20, SY - 120], [JX + 80, SY - 20], [JX - 60, SY - 10]];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function snail(ctx, tones, x, y) {
  ctx.fillStyle = tones.seed; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y - 6, 26, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.warm; ctx.beginPath(); ctx.arc(x - 4, y - 22, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x - 4, y - 22, 8, 0, Math.PI * 1.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 20, y - 10); ctx.lineTo(x + 28, y - 26); ctx.stroke();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.3) / 0.4));
  ctx.globalAlpha = A * seen; snail(ctx, tones, JX + 80, SY); snail(ctx, tones, JX - 90, SY);
  // jar
  const down = sm(cl((t - 1.0) / 0.7)), lid = sm(cl((t - 1.8) / 0.4)), dy = lerp(-420, 0, down);
  ctx.globalAlpha = A;
  ctx.save(); ctx.translate(0, dy);
  ctx.globalAlpha = A * 0.18; ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.roundRect(JX - JW / 2, SY - JH, JW, JH, 24); ctx.fill();
  ctx.globalAlpha = A; ctx.strokeStyle = tones.lite; ctx.lineWidth = 7; ctx.stroke();
  ctx.globalAlpha = A * 0.6; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(JX - JW / 2 + 26, SY - JH + 40); ctx.lineTo(JX - JW / 2 + 26, SY - 60); ctx.stroke();
  ctx.globalAlpha = A; ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(JX - JW / 2 + 20, SY - JH - 30 + lerp(-60, 0, lid), JW - 40, 30, 8); ctx.fill(); ctx.stroke();
  ctx.restore();
  // the loop: plant -> snail -> soil -> plant
  const lt = t - 3.0;
  if (lt > 0) {
    const ph = (lt / 1.2) % 3, k = Math.floor(ph), u = sm(ph - k), a = LOOP[k], b = LOOP[(k + 1) % 3];
    const x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) - Math.sin(Math.PI * u) * 30;
    ctx.globalAlpha = A * cl(lt / 0.3) * 0.5; ctx.strokeStyle = tones.gold; ctx.lineWidth = 3; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(LOOP[0][0], LOOP[0][1]); LOOP.forEach((p) => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = A * cl(lt / 0.3); ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class BottleWorldOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the window sill stand a small plant and two snails. A glass jar '
    + 'comes down over them and its lid shuts. Inside, a gold bead starts going round: from the plant to '
    + 'a snail, from the snail to the soil, and from the soil back up into the plant, again and again. '
    + 'Kabir peers in. The question appears: Can a bottle world last a hundred days?';
  static OPEN = opener({
    backdrop: '../../media/L05-02-04/open-bg.jpg',
    question: 'Can a bottle world last a hundred days?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 660, 424, 1.25], [6.5, 660, 429, 1.25], [8, 672, 384, 1]],
    night: [[0, 0], [4.2, 0], [6.8, 0.3]],
    layers: [
      ...seedling([JX - 20, SY], { h: 170, droop: 0 }),
      film,
      ...ring([JX, SY - JH / 2], { t0: 6.0, r: 230, tone: 'gold' }),
      ...cast('kabir-peer', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
