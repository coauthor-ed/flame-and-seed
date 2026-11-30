// hand-tuned (P-105-04): the two tipping jars and their bowls are drawn here
/**
 * KinksOpener - lesson 04-03-03 opener (motif: stay-or-pour). A jar of ghee and a jar of oil stand
 * on the shelf, each beside a small bowl. Both jars tip over their bowls at the same moment. The
 * oil runs out and fills its bowl; the ghee stays put in its jar.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, kv } from '../shared/OpenerKit.js';

const S = 604, W = 110, H = 150, JARS = [[300, 'lite', false], [640, 'gold', true]];
const tilt = (t) => kv([[1.4, 0], [2.2, 1.25]], t);
const flow = (t) => Math.max(0, Math.min(1, (t - 2.2) / 2.4));
const jars = { id: 'jars', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  for (const [x, tone, runs] of JARS) {
    const bx = x + W / 2 + 125, a = tilt(t), f = runs ? flow(t) : 0;
    // the bowl (it fills with whatever runs out)
    ctx.fillStyle = tones.glass; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx - 60, S - 40); ctx.quadraticCurveTo(bx, S + 18, bx + 60, S - 40); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (f > 0) {
      ctx.fillStyle = tones[tone];
      const y = S - 4 - 30 * f;
      ctx.beginPath(); ctx.moveTo(bx - 56 * Math.sqrt(f), y); ctx.quadraticCurveTo(bx, S + 10, bx + 56 * Math.sqrt(f), y); ctx.closePath(); ctx.fill();
    }
    // the stream from the jar's mouth into the bowl
    if (runs && t > 2.1 && t < 4.9) {
      const mx = x + W / 2 + Math.sin(a) * H - 10, my = S - Math.cos(a) * H;
      ctx.strokeStyle = tones[tone]; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(mx + 14, my + 20, bx - 8, S - 30); ctx.stroke();
    }
    // the jar, tipping about its bottom right corner
    ctx.save(); ctx.translate(x + W / 2, S); ctx.rotate(a); ctx.translate(-W / 2, 0);
    const full = runs ? 0.75 * (1 - 0.85 * f) : 0.75;
    ctx.fillStyle = tones[tone];
    if (runs) ctx.fillRect(-W / 2 + 6, -6 - (H - 18) * full, W - 12, (H - 18) * full);
    else {   // ghee: a solid block with a grainy top that keeps its shape
      ctx.fillRect(-W / 2 + 6, -6 - (H - 18) * full, W - 12, (H - 18) * full);
      ctx.fillStyle = tones.gold; ctx.globalAlpha *= 0.5;
      for (let i = 0; i < 9; i++) ctx.fillRect(-W / 2 + 14 + (i % 3) * 28, -20 - Math.floor(i / 3) * 30, 10, 6);
      ctx.globalAlpha /= 0.5;
    }
    ctx.strokeStyle = tones.glass; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-W / 2, -H); ctx.lineTo(-W / 2, 0); ctx.lineTo(W / 2, 0); ctx.lineTo(W / 2, -H); ctx.stroke();
    ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-W / 2 - 6, -H); ctx.lineTo(W / 2 + 6, -H); ctx.stroke();
    ctx.restore();
  }
} };

export class KinksOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A jar of pale ghee and a jar of gold oil stand on a shelf, each beside '
    + 'a small bowl. Both jars tip over their bowls at the same moment. The oil runs out in a stream and '
    + 'fills its bowl. The ghee does not move from its tipped jar. Kabir looks glum. The question '
    + 'appears: Why is ghee solid but oil pours?';
  static OPEN = opener({
    backdrop: '../../media/L04-03-03/open-bg.jpg',
    question: 'Why is ghee solid but oil pours?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 690, 470, 1.25], [6.5, 690, 476, 1.25], [8, 672, 384, 1]],
    night: [[0, 0.15]],
    layers: [
      jars,
      ...ring([350, S - 90], { t0: 5.4, r: 120, tone: 'lite' }),
      ...cast('kabir-glum', 'right', { t: 5.0, h: 0.43 }),
    ],
  });
}
