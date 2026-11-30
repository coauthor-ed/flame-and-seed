// hand-tuned (P-105-04): the ring pairs and their joins are drawn here
/**
 * ThreeSugarsOpener - lesson 04-04-02 opener (motif: join-pairs). Three jars of sugar stand on the
 * counter. Over each jar the same two rings slide together and join: end to end over the first,
 * one ring flipped over the second, one ring turned at a corner over the third.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, vessel, ball, kv } from '../shared/OpenerKit.js';

const S = 520, XS = [520, 720, 920], RY = S - 190, JOIN = [1.5, 3.0, 4.5];
// right ring of each pair: its final turn (radians) and how the bridge sits
const TURN = [0, Math.PI, Math.PI / 3];
function hex(ctx, tones, x, y, r, a, tone, dot) {
  ctx.fillStyle = tones[tone]; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let k = 0; k < 6; k++) { const q = a + k * Math.PI / 3; const px = x + Math.cos(q) * r, py = y + Math.sin(q) * r; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (dot) { ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(x + Math.cos(a - Math.PI / 2) * r * 0.55, y + Math.sin(a - Math.PI / 2) * r * 0.55, 6, 0, Math.PI * 2); ctx.fill(); }
}
const pairs = { id: 'pairs', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  XS.forEach((x, k) => {
    const t0 = JOIN[k] - 0.7;
    const show = Math.max(0, Math.min(1, (t - t0 + 0.3) / 0.3));
    if (show <= 0) return;
    const A = ctx.globalAlpha; ctx.globalAlpha = A * show;
    const gap = kv([[t0, 70], [JOIN[k], 0]], t), turn = kv([[t0, 0], [JOIN[k], TURN[k]]], t);
    const lx = x - 44 - gap, rx = x + 44 + gap, y = RY;
    hex(ctx, tones, lx, y, 34, Math.PI / 6, 'leaf', true);
    hex(ctx, tones, rx, y + (k === 2 ? -14 : 0), 34, Math.PI / 6 + turn, 'warm', true);
    const b = Math.max(0, Math.min(1, (t - JOIN[k]) / 0.25));
    if (b > 0) {   // the bridge: one small bead where they join
      const by = k === 1 ? y - 26 : k === 2 ? y - 14 : y;
      ball(ctx, tones, x, by, 10, 'lite', b);
    }
    ctx.globalAlpha = A;
  });
} };

export class ThreeSugarsOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Three jars of sugar stand on a kitchen counter. Over the first jar a '
    + 'green ring and an orange ring slide together and join end to end. Over the second the same two rings '
    + 'join with the orange one flipped over. Over the third they join with the orange one turned to a '
    + 'corner. Ajji points at them. The question appears: How can the same two rings make three sugars?';
  static OPEN = opener({
    backdrop: '../../media/L04-04-02/open-bg.jpg',
    question: 'How can the same two rings make three sugars?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 384, 1.15], [6.5, 700, 390, 1.15], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...vessel('jar-1', [XS[0], S], { w: 100, h: 130, level: 0.8, tone: 'lite' }),
      ...vessel('jar-2', [XS[1], S], { w: 100, h: 130, level: 0.8, tone: 'warm' }),
      ...vessel('jar-3', [XS[2], S], { w: 100, h: 130, level: 0.8, tone: 'gold' }),
      pairs,
      ...ring([XS[0], RY], { t0: 2.0, r: 90, tone: 'gold' }),
      ...ring([XS[1], RY], { t0: 3.5, r: 90, tone: 'gold' }),
      ...ring([XS[2], RY], { t0: 5.0, r: 90, tone: 'gold' }),
      ...cast('ajji-point-explain', 'left', { t: 5.0, h: 0.43 }),
    ],
  });
}
