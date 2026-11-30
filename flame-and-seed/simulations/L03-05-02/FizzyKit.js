/**
 * FizzyKit - the props of Kabir's warm-fizz world (lesson III.5's what-if), plus
 * the still pond the explain scene uses for its fish: a glass bottle that either
 * fizzes or lies flat, a pond with one fish in it, a pan on a burner, and the
 * fish character itself. Not a scene: no class here extends StoryScene.
 *
 * The world is switched by one flag, `warm`, exactly the way the dial in
 * SolubilityDialScene-gas-like-solid names it: with warm on, warmth holds more
 * gas, so everything in the pictures runs the other way round from the real
 * world. Every scene draws the real answer beside the dial's answer and marks
 * which one the evidence supports.
 */
import { rr, stadium, ellipse, alpha, mix, darken, lighten, drawFlame } from '../shared/StoryKit.js';

/**
 * A fish, drawn from primitives. mood 'calm' swims; 'gasping' hangs at the
 * surface with an x eye, a wide mouth and fast gills. col is the theme colour.
 */
export function drawFish(ctx, c, x, y, s, col, mood, t) {
  const gasping = mood === 'gasping';
  const wag = Math.sin(t * (gasping ? 9 : 3)) * (gasping ? 0.34 : 0.16);
  ctx.save();
  ctx.translate(x, y);
  if (gasping) ctx.rotate(-0.42);
  ctx.scale(s, s);
  // Tail, then the body over it, so the joint stays hidden.
  ctx.save();
  ctx.translate(-15, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-13, -10);
  ctx.lineTo(-9, 0);
  ctx.lineTo(-13, 10);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.restore();
  ellipse(ctx, 0, 5, 19, 13);
  ctx.fillStyle = darken(col, 0.38);
  ctx.fill();
  ellipse(ctx, 0, 0, 19, 13);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-3, -10);
  ctx.lineTo(3, -20);
  ctx.lineTo(10, -9);
  ctx.closePath();
  ctx.fillStyle = darken(col, 0.18);
  ctx.fill();
  ellipse(ctx, -5, -5, 8, 3.2, -0.35);
  ctx.fillStyle = lighten(col, 0.55);
  ctx.fill();
  // Gill, and the mouth: the whole difference between the two moods.
  ctx.beginPath();
  ctx.moveTo(1, -9);
  ctx.quadraticCurveTo(-3, 0, 1, 9);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(col, 0.5);
  ctx.stroke();
  if (gasping) {
    for (let i = 0; i < 2; i += 1) {
      const k = (t * 2.4 + i * 0.5) % 1;
      ctx.beginPath();
      ctx.arc(4 + k * 5, 0, 3 + k * 4, -1.1, 1.1);
      ctx.lineWidth = 2;
      ctx.strokeStyle = alpha(darken(col, 0.4), 1 - k);
      ctx.stroke();
    }
  }
  const ex = 9, ey = -3, er = 4.6;
  if (gasping) {
    ctx.beginPath();
    ctx.moveTo(ex - er, ey - er); ctx.lineTo(ex + er, ey + er);
    ctx.moveTo(ex + er, ey - er); ctx.lineTo(ex - er, ey + er);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = c.bgDeep;
    ctx.stroke();
  } else {
    ellipse(ctx, ex, ey, er, er);
    ctx.fillStyle = lighten(col, 0.85);
    ctx.fill();
    ellipse(ctx, ex + 1.2, ey + 0.6, er * 0.52, er * 0.6);
    ctx.fillStyle = darken(col, 0.85);
    ctx.fill();
  }
  if (gasping) {
    ellipse(ctx, 16, 3, 3.4, 4.6);
    ctx.fillStyle = darken(col, 0.8);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(15, 2, 3.4, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(col, 0.55);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A still pond in a card, seen from the side: warm water on the left, cold on
 * the right, and the fish wherever it would rather be. o:
 * { x, y, w, h, warm (bool: the warm end is the left one), crowd ('warm'|'cold'|'even'),
 *   gasping (bool), t }
 */
export function drawPond(ctx, c, o) {
  const { x, y, w, h, t } = o;
  const floor = y + h - 8;
  rr(ctx, x + 2, y + 3, w - 4, h, 12);
  ctx.fillStyle = darken(c.bgSurface, 0.4);
  ctx.fill();
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.5);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 9);
  ctx.clip();
  const wy = y + 26;
  // Three flat bands - warm end, middle, cold end - rather than a gradient, so
  // the two halves read as two different pieces of water.
  ctx.fillStyle = mix(c.water, c.bgSurface, 0.2);
  ctx.fillRect(x + 5, wy, w - 10, floor - wy);
  ctx.fillStyle = mix(c.warning, c.bgSurface, 0.3);
  ctx.fillRect(x + 5, wy, w * 0.4, floor - wy);
  ctx.fillStyle = mix(c.s1, c.bgDeep, 0.3);
  ctx.fillRect(x + w * 0.6, wy, w * 0.4 - 5, floor - wy);
  // A domed bed, so it reads as a pond and not as two painted rectangles.
  ctx.beginPath();
  ctx.moveTo(x + 5, floor);
  ctx.quadraticCurveTo(x + w * 0.5, floor - 17, x + w - 5, floor);
  ctx.lineTo(x + w - 5, y + h);
  ctx.lineTo(x + 5, y + h);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.45);
  ctx.fill();
  // The still surface, which is the whole of the point.
  ctx.beginPath();
  ctx.moveTo(x + 5, wy);
  for (let i = 0; i <= 10; i += 1) {
    const px = x + 5 + ((w - 10) * i) / 10;
    ctx.lineTo(px, wy + Math.sin(t * 1.8 + i * 0.8) * 1.6);
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 5, wy + 7);
  for (let i = 0; i <= 10; i += 1) {
    const px = x + 5 + ((w - 10) * i) / 10;
    ctx.lineTo(px, wy + 7 + Math.sin(t * 1.3 + i * 1.1) * 1.2);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = alpha(lighten(c.glass, 0.35), 0.6);
  ctx.stroke();
  // Reeds at the warm end and a lily pad at the cold one, so it is a pond.
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    const rx = x + 12 + i * 9;
    ctx.beginPath();
    ctx.moveTo(rx, floor - 2);
    ctx.quadraticCurveTo(rx + 5 + Math.sin(t * 1.4 + i) * 2, floor - 26, rx + 2 + Math.sin(t * 1.4 + i) * 3, floor - 46);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = mix(c.mold, c.bgSurface, 0.28);
    ctx.stroke();
  }
  ellipse(ctx, x + w - 40, wy + 12, 15, 6, -0.12);
  ctx.fillStyle = mix(c.mold, c.bgSurface, 0.1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w - 30, wy + 12);
  ctx.lineTo(x + w - 40, wy + 10);
  ctx.lineTo(x + w - 40, wy + 14);
  ctx.closePath();
  ctx.fillStyle = mix(c.bgSurface, c.mold, 0.4);
  ctx.fill();
  // Two pebbles on the bed.
  for (let i = 0; i < 2; i += 1) {
    ellipse(ctx, x + w * 0.32 + i * w * 0.3, floor - 1, 9 - i * 2, 4 - i);
    ctx.fillStyle = mix(c.stroke, c.bgSurface, 0.35);
    ctx.fill();
  }
  ctx.restore();
  rr(ctx, x, y, w, h, 12);
  ctx.lineWidth = 4;
  ctx.strokeStyle = mix(c.stroke, c.bgSurface, 0.3);
  ctx.stroke();
}

/**
 * A glass soft-drink bottle, standing on bx, by. fizz 0..1 is how hard it is
 * working: 0 lies flat, 1 streams out of the neck.
 */
export function drawBottle(ctx, c, bx, by, bw, bh, fizz, t) {
  const hw = bw / 2, nw = bw * 0.15, ny = by - bh;
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(bx - hw, by - bh * 0.6);
    ctx.lineTo(bx - nw, ny + 6);
    ctx.lineTo(bx - nw, ny - 8);
    ctx.lineTo(bx + nw, ny - 8);
    ctx.lineTo(bx + nw, ny + 6);
    ctx.lineTo(bx + hw, by - bh * 0.6);
    ctx.lineTo(bx + hw, by - 10);
    ctx.quadraticCurveTo(bx + hw, by, bx + hw - 10, by);
    ctx.lineTo(bx - hw + 10, by);
    ctx.quadraticCurveTo(bx - hw, by, bx - hw, by - 10);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(0, 4);
  body();
  ctx.fillStyle = darken(c.glass, 0.5);
  ctx.fill();
  ctx.restore();
  body();
  ctx.fillStyle = mix(c.glass, c.bgSurface, 0.3);
  ctx.fill();
  // The drink, and the fizz inside it.
  ctx.save();
  body();
  ctx.clip();
  const top = by - bh * 0.6;
  rr(ctx, bx - hw, top, bw, by - top, 6);
  ctx.fillStyle = mix(c.bgSurface, fizz > 0.5 ? c.s6 : c.s5, 0.55);
  ctx.fill();
  const n = Math.round(fizz * 9);
  for (let i = 0; i < n; i += 1) {
    const u = ((t * (0.5 + fizz) + i / 9) % 1);
    const px = bx - hw + 6 + ((i * 37) % (bw - 12));
    const py = by - 8 - u * (by - top - 6);
    ellipse(ctx, px + Math.sin(t * 5 + i) * 2, py, 2.6 + (i % 3), 3 + (i % 3));
    ctx.fillStyle = alpha(lighten(c.glass, 0.75), 0.9 * Math.sin(u * Math.PI));
    ctx.fill();
  }
  ctx.restore();
  // Glass over the top, then the cap.
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(c.glass, 0.9);
  ctx.beginPath();
  ctx.moveTo(bx - hw + 8, by - bh * 0.5);
  ctx.lineTo(bx - hw + 8, by - 14);
  ctx.lineWidth = 4;
  ctx.strokeStyle = alpha(lighten(c.glass, 0.5), 0.55);
  ctx.stroke();
  body();
  ctx.lineWidth = 3;
  ctx.strokeStyle = alpha(c.glass, 0.95);
  ctx.stroke();
  stadium(ctx, bx - nw - 3, ny - 16, nw * 2 + 6, 11);
  ctx.fillStyle = darken(c.s6, 0.4);
  ctx.fill();
  stadium(ctx, bx - nw - 3, ny - 19, nw * 2 + 6, 11);
  ctx.fillStyle = c.s6;
  ctx.fill();
  if (fizz > 0.4) {
    const n = Math.round((fizz - 0.4) * 16);
    for (let i = 0; i < n; i += 1) {
      const u = ((t * 1.5 + i / n) % 1);
      const px = bx - nw + (i - n / 2) * 4.5 + Math.sin(t * 6 + i) * 2;
      const py = ny - 8 - u * 16;
      ctx.beginPath();
      ctx.arc(px, py, 2.4 + (i % 2), 0, Math.PI * 2);
      ctx.fillStyle = alpha(lighten(c.glass, 0.8), 0.9 * Math.sin(u * Math.PI));
      ctx.fill();
    }
  }
}

/**
 * A pan of water on a burner. o: { cx, baseY, w, h, out (bool: air is coming
 * out, as it really does), t }
 */
export function drawPan(ctx, c, o) {
  const { cx, baseY, w, h, t } = o;
  // The burner and its flame, under the pan.
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(c.waste, 0.55);
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.4, baseY + 30);
  ctx.lineTo(cx + w * 0.4, baseY + 30);
  ctx.moveTo(cx - w * 0.28, baseY + 30);
  ctx.lineTo(cx - w * 0.32, baseY + 44);
  ctx.moveTo(cx + w * 0.28, baseY + 30);
  ctx.lineTo(cx + w * 0.32, baseY + 44);
  ctx.stroke();
  drawFlame(ctx, c, cx - 20, baseY + 26, 0.55, t);
  drawFlame(ctx, c, cx + 20, baseY + 26, 0.55, t + 1.3);
  drawFlame(ctx, c, cx, baseY + 24, 0.85, t);
  // The pan: a shallow bowl seen from the side.
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY - h);
  ctx.lineTo(cx + w / 2, baseY - h);
  ctx.lineTo(cx + w * 0.38, baseY);
  ctx.quadraticCurveTo(cx, baseY + 8, cx - w * 0.38, baseY);
  ctx.closePath();
  ctx.fillStyle = darken(c.waste, 0.5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY - h - 4);
  ctx.lineTo(cx + w / 2, baseY - h - 4);
  ctx.lineTo(cx + w * 0.38, baseY - 4);
  ctx.quadraticCurveTo(cx, baseY + 4, cx - w * 0.38, baseY - 4);
  ctx.closePath();
  ctx.fillStyle = mix(c.waste, c.bgSurface, 0.18);
  ctx.fill();
  // The water in it.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.46, baseY - h);
  ctx.lineTo(cx + w * 0.46, baseY - h);
  ctx.lineTo(cx + w * 0.36, baseY - 5);
  ctx.quadraticCurveTo(cx, baseY + 2, cx - w * 0.36, baseY - 5);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = mix(c.bgSurface, c.water, 0.52);
  ctx.fillRect(cx - w / 2, baseY - h, w, h);
  for (let i = 0; i < 5; i += 1) {
    const u = (t * 0.8 + i / 5) % 1;
    const px = cx - w * 0.36 + ((i * 41) % (w * 0.7));
    const py = baseY - 5 - u * (h - 8);
    ellipse(ctx, px + Math.sin(t * 5 + i) * 2, py, 3 + (i % 2), 3.4 + (i % 2));
    ctx.fillStyle = alpha(lighten(c.glass, 0.75), 0.85 * Math.sin(u * Math.PI));
    ctx.fill();
  }
  ctx.restore();
  // The handle, so it reads as a pan and not a bowl.
  ctx.beginPath();
  ctx.moveTo(cx + w / 2 - 2, baseY - h + 2);
  ctx.lineTo(cx + w / 2 + 26, baseY - h - 10);
  ctx.lineWidth = 6;
  ctx.strokeStyle = darken(c.waste, 0.35);
  ctx.stroke();
}

/** Where the gas goes next, as a dotted run of arrows. o: { x0, y0, x1, y1, n, up, col, t } */
export function drawGasRun(ctx, c, o) {
  const { x0, y0, x1, y1, n = 5, up = true, col, t } = o;
  for (let i = 0; i < n; i += 1) {
    const u = ((t * 0.7 + i / n) % 1);
    const x = x0 + (x1 - x0) * u;
    const y = y0 + (y1 - y0) * u;
    const d = up ? 1 : -1;
    ctx.globalAlpha = 0.3 + 0.7 * Math.sin(u * Math.PI);
    ctx.beginPath();
    ctx.moveTo(x, y - 7 * d);
    ctx.lineTo(x + 5, y + 2 * d);
    ctx.lineTo(x + 2, y + 2 * d);
    ctx.lineTo(x + 2, y + 8 * d);
    ctx.lineTo(x - 2, y + 8 * d);
    ctx.lineTo(x - 2, y + 2 * d);
    ctx.lineTo(x - 5, y + 2 * d);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
