// hand-tuned (P-105-06): the chain, the glowing stretch, the copied page and its flight are drawn here
/**
 * MasterBookOpener - lesson 06-02-01 opener (motif: copy-page). A heavy open book lies on the library
 * desk, chained to a ring at the desk's edge. One short stretch of its letters glows; the same letters
 * appear one by one on a thin page beside it. The page lifts and floats away; the book stays chained.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, prop, ring, tape } from '../shared/OpenerKit.js';

const SY = 520, BKX = 600;
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const WORD = 'AUGGCU', SRC = [BKX - 66, SY - 108];      // the stretch on the book's left page
const PG0 = [830, SY - 70], PG1 = [1000, 300];

const chain = { id: 'chain', kind: 'draw', at: [0, 0], draw(ctx, { tones }) {
  // links from a ring bolt on the desk to the book's spine
  const A = ctx.globalAlpha;
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(400, SY - 6, 12, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const x = 418 + i * 18, y = SY - 8 - Math.sin((i / 8) * Math.PI) * 10 - i * 3;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.15);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(0, 0, 11, i % 2 ? 4 : 7, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = tones.glass; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = A;
} };

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  const glow = cl((t - 0.9) / 0.4) * (1 - 0.6 * sm(cl((t - 3.2) / 0.6)));
  tape(ctx, tones, SRC[0], SRC[1], WORD, { cell: 22, h: 22, each: () => ({ glow }) });
  // the page: written letter by letter, then lifted out
  const fly = sm(cl((t - 3.0) / 1.4));
  const px = lerp(PG0[0], PG1[0], fly), py = lerp(PG0[1], PG1[1], fly) - Math.sin(Math.PI * fly) * 60;
  const rot = lerp(-0.05, 0.08, fly) + Math.sin(t * 1.7) * 0.03 * fly;
  const pa = cl((t - 0.6) / 0.4);
  ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.globalAlpha = A * pa;
  ctx.fillStyle = tones.dark; ctx.globalAlpha = A * pa * 0.25; ctx.fillRect(-78, -48, 160, 104);
  ctx.globalAlpha = A * pa; ctx.fillStyle = tones.lite; ctx.fillRect(-80, -52, 160, 104);
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 3; ctx.strokeRect(-80, -52, 160, 104);
  ctx.restore();
  ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
  tape(ctx, tones, -66, 0, WORD, { cell: 22, h: 22, a: pa, each: (i) => ({ a: cl((t - 1.2 - i * 0.25) / 0.25) }) });
  ctx.restore();
  ctx.globalAlpha = A;
} };

export class MasterBookOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A heavy open book lies on the library desk, chained to a ring at '
    + 'the desk. A short stretch of its letters glows, and the same letters appear one by one on a thin '
    + 'page beside it. The page lifts off and floats away. The book stays chained to the desk. Ajji '
    + 'watches. The question appears: What molecule is the page you copy out?';
  static OPEN = opener({
    backdrop: '../../media/L06-02-01/open-bg.jpg',
    question: 'What molecule is the page you copy out?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 420, 1.25], [6.5, 700, 424, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      ...prop('prop-notebook-open', [BKX, SY + 4], { h: 150 }),
      chain,
      film,
      ...ring(PG1, { t0: 5.8, r: 130, tone: 'gold' }),
      ...cast('ajji-stand-watch', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
