// hand-tuned (P-105-03): two drawn soda bottles; the warm cap flies, the cold one only lifts
/**
 * FizzOpener - lesson 03-06-05 opener (motif: push-fizz). Two bottles of the same soda stand on a
 * park path: one in the hot sun, one cold with beads of water on it. Both caps come off. The warm
 * one foams up and over; the cold one only hisses a few bubbles.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, bubbles, cast, foam, hz, kv, ring, sun } from '../shared/OpenerKit.js';

const S = 450, WX = 560, CX = 790, BW = 84, BH = 160, NH = 56;
function bottle(x, cold, cap) {
  return { id: 'bottle-' + x, kind: 'draw', at: [x, S], draw(ctx, { t, tones }) {
    const A = ctx.globalAlpha;
    ctx.fillStyle = tones.warm; ctx.globalAlpha = A * 0.8;
    ctx.fillRect(-BW / 2 + 6, -BH + 20, BW - 12, BH - 26);
    ctx.globalAlpha = A; ctx.strokeStyle = tones.glass; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-12, -BH - NH); ctx.lineTo(-12, -BH - 24); ctx.quadraticCurveTo(-BW / 2, -BH - 8, -BW / 2, -BH + 20);
    ctx.lineTo(-BW / 2, -8); ctx.quadraticCurveTo(-BW / 2, 0, -BW / 2 + 8, 0); ctx.lineTo(BW / 2 - 8, 0);
    ctx.quadraticCurveTo(BW / 2, 0, BW / 2, -8); ctx.lineTo(BW / 2, -BH + 20); ctx.quadraticCurveTo(BW / 2, -BH - 8, 12, -BH - 24);
    ctx.lineTo(12, -BH - NH); ctx.stroke();
    if (cold) {   // beads of cold water
      ctx.fillStyle = tones.water;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse((hz(i, 3) - 0.5) * (BW - 10), -14 - hz(i, 4) * (BH - 40), 3.5, 5, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    // the cap
    const cx = kv(cap.x, t), cy = kv(cap.y, t), r = kv(cap.r, t);
    ctx.save(); ctx.translate(cx, -BH - NH - 6 + cy); ctx.rotate(r);
    ctx.fillStyle = tones.flame; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
    ctx.fillRect(-17, -10, 34, 16); ctx.strokeRect(-17, -10, 34, 16); ctx.restore();
    ctx.globalAlpha = A;
  } };
}

export class FizzOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Two bottles of the same soda stand on a park path, one in the hot sun '
    + 'and one cold, with beads of water on it. The warm bottle\'s cap shoots off and foam gushes over '
    + 'its neck. The cold cap only lifts off and a few bubbles rise. Kabir looks startled. The '
    + 'question appears: Warm bottle, cold bottle: why do they differ?';
  static OPEN = opener({
    backdrop: '../../media/L03-06-05/open-bg.jpg',
    question: 'Warm bottle, cold bottle: why do they differ?',
    duration: 10,
    camera: [[0,672,384,1],[1,690,338,1.35],[6.5,690,338,1.35],[8,672,384,1]],
    night: [[0,0]],
    layers: [
      ...sun([[0, WX - 30, S - 170]], { r: 200, alpha: 0.6 }),
      ...bubbles([WX, S - 10], { t0: 1.9, dur: 3.5, n: 30, w: BW - 24, rise: BH - 20 }),
      ...bubbles([CX, S - 10], { t0: 2.7, dur: 2, n: 5, w: BW - 24, rise: BH - 20 }),
      bottle(WX, false, { x: [[1.9, 0], [2.6, -90]], y: [[1.9, 0], [2.25, -150], [2.7, -40], [2.95, BH + NH - 4]], r: [[1.9, 0], [2.9, -5]] }),
      bottle(CX, true, { x: [[2.6, 0], [3.2, 54]], y: [[2.6, 0], [2.85, -20], [3.2, BH + NH - 4]], r: [[2.6, 0], [3.2, 1.2]] }),
      ...foam([WX, S - BH - NH + 4], { t0: 2.0, grow: 1.0, w: 34, up: 110, spill: 170, n: 40 }),
      ...foam([CX, S - BH - NH + 4], { t0: 2.7, grow: 0.6, w: 22, up: 14, n: 6, fade: 4.2 }),
      ...ring([WX, S - BH - 80], { t0: 2.6, r: 120, tone: 'warm' }),
      ...cast('kabir-startled', 'right', { t: 4.5, h: 0.42 }),
    ],
  });
}
