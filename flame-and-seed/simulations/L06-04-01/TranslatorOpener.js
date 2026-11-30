// hand-tuned (P-105-06): the clover-leaf piece, the two-pocket enzyme and the bead hand-over are drawn here
/**
 * TranslatorOpener - lesson 06-04-01 opener (motif: match-keys). A green clover-leaf piece stands on
 * the hall counter, three letter boxes at its foot and an empty hook on top. A warm enzyme with two
 * pockets slides in; a gold bead drops into one pocket. The enzyme meets the clover leaf, the bead
 * moves onto the hook, and the enzyme drifts away.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball, tape } from '../shared/OpenerKit.js';

const SY = 412, LX = 600;                                 // the clover leaf's foot on the counter
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
const HOOK = [LX + 6, SY - 214];

function clover(ctx, tones, a) {
  const A = ctx.globalAlpha; ctx.globalAlpha = A * a;
  const c = [LX, SY - 110];
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(LX, SY - 40); ctx.lineTo(c[0], c[1]); ctx.lineTo(HOOK[0] - 6, HOOK[1] + 14); ctx.stroke();
  ctx.strokeStyle = tones.leaf; ctx.lineWidth = 10; ctx.stroke();
  for (const [dx, dy] of [[-46, -4], [46, -4], [0, 32]]) {
    ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.arc(c[0] + dx, c[1] + dy, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = tones.leaf; ctx.beginPath(); ctx.arc(c[0] + dx, c[1] + dy, 25, 0, Math.PI * 2); ctx.fill();
  }
  // the hook on top
  ctx.strokeStyle = tones.dark; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(HOOK[0] + 8, HOOK[1] + 8, 10, Math.PI, Math.PI * 2.4); ctx.stroke();
  ctx.globalAlpha = A;
  tape(ctx, tones, LX - 36, SY - 18, 'GAA', { cell: 24, h: 26, a });
}

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha;
  clover(ctx, tones, cl((t - 0.3) / 0.4));
  // the enzyme: slides in from the right, then moves next to the clover top, then drifts off
  const come = sm(cl((t - 1.4) / 0.8)), meet = sm(cl((t - 3.2) / 0.6)), go = sm(cl((t - 4.2) / 1.0));
  const ex = lerp(lerp(1060, 800, come), HOOK[0] + 96, meet) + 260 * go;
  const ey = lerp(SY - 150, HOOK[1] + 20, meet) - 40 * go;
  const ea = cl((t - 1.4) / 0.3) * (1 - cl((t - 4.8) / 0.5));
  ctx.globalAlpha = A * ea;
  ctx.fillStyle = tones.dark; ctx.beginPath(); ctx.ellipse(ex, ey + 4, 72, 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = tones.warm; ctx.beginPath(); ctx.ellipse(ex, ey, 68, 48, 0, 0, Math.PI * 2); ctx.fill();
  // two pockets: one on the top (the bead's), one on the left (the leaf's)
  ctx.fillStyle = tones.glass;
  ctx.beginPath(); ctx.arc(ex + 10, ey - 46, 19, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ex - 68, ey + 4, 17, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = A;
  // the bead: falls into the top pocket, then hops onto the hook
  const fall = sm(cl((t - 2.2) / 0.5)), hop = sm(cl((t - 3.8) / 0.5));
  const px = ex + 10, py = ey - 46;
  let bx = lerp(px + 30, px, fall), by = lerp(py - 160, py, fall * fall);
  if (t > 3.8) { bx = lerp(px, HOOK[0] + 8, hop); by = lerp(py, HOOK[1] - 4, hop) - Math.sin(Math.PI * hop) * 40; }
  if (t > 3.8 + 0.5) { bx = HOOK[0] + 8; by = HOOK[1] - 4; }
  ball(ctx, tones, bx, by, 16, 'gold', cl((t - 1.9) / 0.3));
} };

export class TranslatorOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. A green clover-leaf piece stands on the hall counter, three letter '
    + 'boxes at its foot and an empty hook on top. A warm enzyme with two pockets slides in, and a gold '
    + 'bead drops into one pocket. The enzyme moves up to the clover leaf, the bead hops onto its hook, '
    + 'and the enzyme drifts away. Kabir kneels to look. The question appears: What matches a three-letter '
    + 'word to its bead?';
  static OPEN = opener({
    backdrop: '../../media/L04-07-04/open-bg.jpg',
    question: 'What matches a three-letter word to its bead?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 700, 310, 1.25], [6.5, 700, 314, 1.25], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([LX + 10, SY - 140], { t0: 5.8, r: 150, tone: 'gold' }),
      ...cast('kabir-kneel-look', 'left', { t: 4.6, h: 0.42 }),
    ],
  });
}
