// hand-tuned (P-105-03): the two giver atoms and their beads are drawn here; the bowl is raised onto the ledge
/**
 * TakerOpener - lesson 03-03-04 opener (motif: take-bowl). Two atoms on a terrace wall each hold
 * gold beads (electrons). One by one the beads leave them and slide into a bowl that keeps them.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, bowl, cast, ring, zip } from '../shared/OpenerKit.js';

const S = 640, BY = 572;
// giver atoms: [x, bead count, the times their beads leave]
const GIVERS = [[430, [1.5, 3.5]], [930, [2.5]]];
const givers = { id: 'givers', kind: 'draw', at: [0, S], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  for (const [x, leave] of GIVERS) {
    const r = 46;
    ctx.fillStyle = tones.dark; ctx.globalAlpha = A * 0.25; ctx.beginPath(); ctx.ellipse(x, 0, r, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = A; ctx.fillStyle = tones.water; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, -r, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // its beads ride a ring around it until they leave
    ctx.strokeStyle = tones.lite; ctx.globalAlpha = A * 0.6; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, -r, r + 22, 16, -0.2, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = A;
    leave.forEach((tl, k) => {
      if (t >= tl) return;
      const a = t * 1.6 + k * Math.PI;
      ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * (r + 22), -r + Math.sin(a) * 16, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
  }
  // the kept beads sit in the bowl
  const kept = [1.5, 2.5, 3.5].filter((tl) => t >= tl + 0.8).length;
  for (let k = 0; k < kept; k++) {
    ctx.fillStyle = tones.gold; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(650 + k * 22, BY - S - 4 + (k === 1 ? -6 : 0), 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = A;
} };

export class TakerOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a terrace wall two blue atoms carry gold beads that circle them, with an '
    + 'empty bowl between them. One by one the beads leave the atoms and slide into the bowl, '
    + 'which keeps all three. Kabir points at the bowl. The question appears: What do we call the '
    + 'one that takes?';
  static OPEN = opener({
    backdrop: '../../media/L03-03-04/open-bg.jpg',
    question: 'What do we call the one that takes?',
    duration: 10,
    camera: [[0,672,384,1],[1,700,484,1.35],[6.5,700,484,1.35],[8,672,384,1]],
    night: [[0,0.2]],
    layers: [
      ...bowl([672, BY], { w: 300, deep: 70, tone: 'lite' }),
      givers,
      ...zip('a', [496, 590], [650, 566], { t0: 1.5, dur: 0.8, tone: 'gold' }),
      ...zip('b', [870, 580], [690, 566], { t0: 2.5, dur: 0.8, tone: 'gold' }),
      ...zip('c', [400, 600], [672, 566], { t0: 3.5, dur: 0.8, tone: 'gold' }),
      ...ring([672, 560], { t0: 4.4, r: 120, tone: 'gold' }),
      ...cast('kabir-point', 'left', { t: 4.5, h: 0.4 }),
    ],
  });
}
