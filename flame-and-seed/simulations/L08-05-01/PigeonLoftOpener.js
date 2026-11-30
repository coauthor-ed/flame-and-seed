// hand-tuned (P-105-08): pigeons with tails of many lengths, a gold bracket picks the longest, their young have longer tails, the bracket leaves
/**
 * PigeonLoftOpener - lesson 08-05-01 opener (motif: choose-parents). On the rooftop eight pigeons stand
 * in a row, tails of every length. A gold bracket, the breeder's choice, picks the three with the
 * longest tails; the rest fly off. The three gather, and young ones appear among them with even longer
 * tails. Then the bracket fades away: no one is choosing now.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring } from '../shared/OpenerKit.js';

const SY = 600, XS = Array.from({ length: 8 }, (_, i) => 400 + i * 80), TAIL = [10, 26, 14, 36, 20, 42, 12, 32];
const PICK = [3, 5, 7], HOME = [540, 700, 860], YOUNG = [[620, 52], [780, 56], [940, 54]];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;

function bird(ctx, tones, x, y, tail, s = 1, a = 1) {   // a round pigeon standing on (x, y), facing right
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(-14 - tail, -30 - tail * 0.25); ctx.lineTo(-14 - tail, -8 + tail * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(-6, 0); ctx.moveTo(6, -8); ctx.lineTo(6, 0); ctx.stroke();
  ctx.fillStyle = tones.lite; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(0, -24, 24, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(20, -42, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.moveTo(30, -44); ctx.lineTo(38, -41); ctx.lineTo(30, -38); ctx.fill();
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(23, -44, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.2) / 0.5)), pick = sm(cl((t - 2.0) / 0.4));
  const gone = sm(cl((t - 2.5) / 0.7)), gather = sm(cl((t - 2.8) / 0.8));
  XS.forEach((x, i) => {
    const k = PICK.indexOf(i);
    if (k < 0) { bird(ctx, tones, x - 60 * gone, SY - 200 * gone * gone, TAIL[i], 1.6, seen * (1 - gone)); return; }
    const bx = lerp(x, HOME[k], gather);
    if (pick > 0) {   // the breeder's gold bracket round each chosen bird
      const fade = 1 - sm(cl((t - 4.8) / 0.8));
      ctx.globalAlpha = A * pick * fade; ctx.strokeStyle = tones.gold; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(bx - 100, SY - 112); ctx.lineTo(bx - 100, SY - 130); ctx.lineTo(bx + 70, SY - 130); ctx.lineTo(bx + 70, SY - 112); ctx.stroke();
      ctx.globalAlpha = A;
    }
    bird(ctx, tones, bx, SY, TAIL[i], 1.6, seen);
  });
  YOUNG.forEach(([x, tail], i) => bird(ctx, tones, x, SY, tail, 1.2, sm(cl((t - 3.6 - i * 0.2) / 0.4))));
  ctx.globalAlpha = A;
} };

export class PigeonLoftOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On the rooftop eight pigeons stand in a row, with tails of every '
    + 'length. Gold brackets, the breeder\'s choice, mark the three with the longest tails, and the rest '
    + 'fly off. The three gather, and young ones appear among them with even longer tails. Then the gold '
    + 'brackets fade away. Ajji points. The question appears: What chooses in the wild when no breeder does?';
  static OPEN = opener({
    backdrop: '../../media/L08-05-01/open-bg.jpg',
    question: 'What chooses in the wild when no breeder does?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 448, 1.25], [6.5, 700, 448, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([720, SY - 50], { t0: 5.8, r: 230, tone: 'gold' }),
      ...cast('ajji-point-explain', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
