// hand-tuned (P-105-09): a ring of six stations; a gold bead laps it, one station cracks, the beads pile up behind the crack and the stations past it go grey
/**
 * BreakLoopOpener - lesson 09-01-02 opener (motif: break-loop). Above the verandah ledge a ring of
 * six green stations, joined by a track. A gold bead runs round it, and each station swells as the
 * bead passes. One station cracks. The bead stops at the crack, two more beads arrive and pile up
 * behind it, and the stations past the crack, which get nothing now, fade to grey.
 */
import { ColdOpenScene } from '../shared/ColdOpenScene.js';
import { opener, cast, ring, ball } from '../shared/OpenerKit.js';

const SY = 644, CX = 672, CY = SY - 190, R = 130, N = 6, STEP = Math.PI * 2 / N;
const A0 = -Math.PI / 2 + STEP;            // station 0 (the one that cracks), upper right
const ANG = Array.from({ length: N }, (_, i) => A0 + i * STEP);
const CRACK = 2.4, W = 3.2;                // crack time; bead speed (rad/s)
const STOP = A0 + Math.PI * 2 - 0.3;       // where a bead halts, just short of the cracked station
// beads: [start time, start angle (unwrapped, below STOP), queue place]
const BEADS = [[0.8, A0 + 0.25, 0], [3.0, A0 + 3 * STEP, 1], [3.4, A0 + 4 * STEP, 2]];
const cl = (v) => Math.max(0, Math.min(1, v));
const sm = (u) => u * u * (3 - 2 * u);
const pt = (a, r = R) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r];

function beadAngle([s, a0, q], t) { return Math.min(a0 + W * Math.max(0, t - s), STOP - q * 0.26); }

const film = { id: 'film', kind: 'draw', at: [0, 0], draw(ctx, { t, tones }) {
  const A = ctx.globalAlpha, seen = sm(cl((t - 0.3) / 0.5)), cr = sm(cl((t - CRACK) / 0.35));
  if (seen <= 0) return;
  // the track: arcs between stations; the arc leaving the cracked station breaks
  ctx.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const a = ANG[i] + 0.2, b = ANG[i] + STEP - 0.2, broken = i === 0;
    ctx.globalAlpha = A * seen * (broken ? 1 - cr * 0.85 : 1);
    ctx.strokeStyle = tones.dark; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(CX, CY, R, a + (broken ? cr * 0.25 : 0), b); ctx.stroke();
    ctx.strokeStyle = tones.lite; ctx.lineWidth = 6; ctx.stroke();
  }
  // stations: swell as a bead passes; past the crack they starve to grey
  for (let i = 0; i < N; i++) {
    const [x, y] = pt(ANG[i]);
    let near = 0;
    for (const b of BEADS) {
      if (t < b[0]) continue;
      const d = Math.abs(((beadAngle(b, t) - ANG[i]) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      near = Math.max(near, cl(1 - d / 0.35));
    }
    const pop = sm(cl((t - 0.3 - i * 0.07) / 0.4));
    if (i === 0) {
      const r = 26 * pop;
      ctx.globalAlpha = A * seen;
      ball(ctx, tones, x, y, r, cr > 0.5 ? 'flame' : 'leaf');
      if (cr > 0) {
        ctx.globalAlpha = A * cr; ctx.strokeStyle = tones.dark; ctx.lineWidth = 4; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(x - 6, y - r - 4); ctx.lineTo(x + 5, y - 8); ctx.lineTo(x - 5, y + 2);
        ctx.lineTo(x + 6, y + 10); ctx.lineTo(x - 2, y + r + 4); ctx.stroke();
      }
    } else {
      const starve = i >= 1 && i <= 3 ? sm(cl((t - 3.4 - (i - 1) * 0.5) / 0.7)) : 0;
      ctx.globalAlpha = A * seen;
      ball(ctx, tones, x, y, 24 * pop * (1 + 0.22 * near), starve > 0.5 ? 'glass' : 'leaf');
    }
  }
  // the beads
  BEADS.forEach((b, k) => {
    const g = sm(cl((t - b[0]) / 0.3));
    if (g <= 0) return;
    const [x, y] = pt(beadAngle(b, t), R);
    ctx.globalAlpha = A;
    ball(ctx, tones, x, y, 13 * g, 'gold');
    if (k === 0 && t > 0.8 && t < 3.2) {
      const [tx, ty] = pt(beadAngle(b, t) - 0.3, R);
      ctx.globalAlpha = A * 0.35; ball(ctx, tones, tx, ty, 8, 'gold');
    }
  });
  ctx.globalAlpha = A;
} };

export class BreakLoopOpener extends ColdOpenScene {
  static CONTINUOUS = false;
  static BASE = import.meta.url;
  static ARIA_LABEL = 'Opening film. Above the verandah ledge a ring of six green stations stands, '
    + 'joined by a track, with one gold bead running round it. One station cracks. The bead stops at '
    + 'the crack, two more beads pile up behind it, and the stations past the crack fade to grey. '
    + 'Kabir cups his hands. The question appears: What happens when one part of the loop breaks?';
  static OPEN = opener({
    backdrop: '../../media/L09-01-02/open-bg.jpg',
    question: 'What happens when one part of the loop breaks?',
    duration: 10,
    camera: [[0, 672, 384, 1], [1, 672, 440, 1.3], [6.5, 672, 444, 1.3], [8, 672, 384, 1]],
    night: [[0, 0]],
    layers: [
      film,
      ...ring([CX, CY], { t0: 5.8, r: 200, tone: 'flame' }),
      ...cast('kabir-hands-cupped', 'left', { t: 4.8, h: 0.43 }),
    ],
  });
}
