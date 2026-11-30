// hand-tuned (P-105-03): the matchbox, the match (unlit, struck, carried) and the burner are drawn here
/**
 * MatchBondOpener - lesson 03-04-03 opener (motif: strike). The gas burner will not light by
 * itself. A match is struck and held to it, and only then does the big flame come.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, heat, kv, ring } from '../shared/OpenerKit.js';

const S = 500, BX = 700, MB = 400;
const burner = { id: 'burner', kind: 'draw', at: [BX, S], draw(ctx, { tones }) {
  ctx.fillStyle = tones.dark;
  ctx.beginPath(); ctx.ellipse(0, -6, 110, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.glass; ctx.beginPath(); ctx.ellipse(0, -14, 62, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.ellipse(0, -15, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
} };
const match = { id: 'match', kind: 'draw', front: true, at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  // the box, its dark strike strip facing us
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 3;
  ctx.fillRect(MB - 70, S - 46, 140, 46); ctx.strokeRect(MB - 70, S - 46, 140, 46);
  ctx.fillStyle = tones.seed; ctx.fillRect(MB - 62, S - 36, 124, 16);
  // the match: lies on the box, strikes along the strip, then is carried to the burner
  const x = kv([[1.0, MB - 30], [1.4, MB - 60], [1.7, MB + 70, 'in'], [2.2, MB + 90], [2.9, BX - 70]], t);
  const y = kv([[1.0, S - 56], [1.4, S - 30], [1.7, S - 30], [2.2, S - 110], [2.9, S - 50]], t);
  const rot = kv([[1.0, 0], [1.4, -0.2], [2.2, -0.7], [2.9, -0.35]], t);
  const gone = kv([[3.4, 1], [3.9, 0]], t);
  if (gone <= 0) { ctx.globalAlpha = A; return; }
  ctx.globalAlpha = A * gone;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = tones.warm; ctx.strokeStyle = tones.dark; ctx.lineWidth = 2;
  ctx.fillRect(-60, -4, 120, 8); ctx.strokeRect(-60, -4, 120, 8);
  ctx.fillStyle = tones.flame; ctx.beginPath(); ctx.ellipse(62, 0, 10, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const lit = kv([[1.6, 0], [1.75, 1]], t);
  if (lit > 0) {
    const f = 1 + 0.12 * Math.sin(t * 23);
    ctx.rotate(-rot);
    ctx.fillStyle = tones.flame; ctx.globalAlpha = A * gone * lit;
    ctx.beginPath(); ctx.moveTo(62 * Math.cos(rot) - 12, 62 * Math.sin(rot)); ctx.quadraticCurveTo(62 * Math.cos(rot) - 10, 62 * Math.sin(rot) - 30 * f, 62 * Math.cos(rot), 62 * Math.sin(rot) - 46 * f);
    ctx.quadraticCurveTo(62 * Math.cos(rot) + 12, 62 * Math.sin(rot) - 30 * f, 62 * Math.cos(rot) + 12, 62 * Math.sin(rot)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = tones.gold; ctx.beginPath(); ctx.ellipse(62 * Math.cos(rot), 62 * Math.sin(rot) - 12, 6, 13 * f, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = A;
} };

export class MatchBondOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. On a kitchen counter at dusk stand a gas burner, cold, and a matchbox with '
    + 'a match on it. The match is struck along the box and catches. It is carried to the burner, '
    + 'and only then does a ring of big flames light. The match goes out. Kabir kneels to look. '
    + 'The question appears: Why must breaking a bond cost something?';
  static OPEN = opener({
    backdrop: '../../media/L03-04-03/open-bg.jpg',
    question: 'Why must breaking a bond cost something?',
    duration: 10,
    camera: [[0,672,384,1],[1,600,388,1.35],[6.5,600,388,1.35],[8,672,384,1]],
    night: [[0,0.2]],
    layers: [
      burner,
      ...heat([BX, S - 16], { w: 110, t0: 2.95, h: 62, n: 9 }),
      match,
      { id: 'spark', kind: 'glow', front: true, at: [MB + 70, S - 40], r: 120, tone: 'gold', alpha: [[1.55, 0], [1.7, 1], [2.1, 0]] },
      ...ring([BX, S - 40], { t0: 3.1, r: 120, tone: 'flame' }),
      ...cast('kabir-kneel-look', 'right', { t: 4.5, h: 0.38 }),
    ],
  });
}
