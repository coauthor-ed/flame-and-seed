/**
 * AdventureKit - reusable point-and-click detective room engine (hotspots,
 * hit-testing, tap-to-walk bounds, inventory bar with select/toggle/combine/
 * consume/add, use-on rule runner, dialogue runner, hover/tap labels, plain
 * keyboard/tap controls).
 *
 * Pure logic + canvas draw helpers: no DOM access at module load, no hex
 * literals (StoryKit palette `c` tokens only). Reusable by any flagship game.
 */
import { alpha, mix, darken, lighten, font, rr } from './StoryKit.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function wrapLines(ctx, text, maxW) {
  const words = String(text || '').split(' ');
  const out = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (ctx.measureText(next).width > maxW && cur) {
      out.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * Pure point-and-click room state machine.
 * Coordinates are in world units (e.g. KH: x right, y down).
 */
export class AdventureRoom {
  constructor(cfg = {}) {
    this.width = cfg.width ?? 11.5;
    this.height = cfg.height ?? 5.4;
    this.walkBounds = {
      xMin: cfg.walkBounds?.xMin ?? 0.9,
      xMax: cfg.walkBounds?.xMax ?? (this.width - 0.9),
      floorY: cfg.walkBounds?.floorY ?? (this.height - 0.75),
    };
    this.hotspots = Array.isArray(cfg.hotspots) ? cfg.hotspots : [];
    this.items = cfg.items || {};
    this.useRules = Array.isArray(cfg.useRules) ? cfg.useRules : [];
    this.dialogues = cfg.dialogues || {};
    this.walkSpeed = cfg.walkSpeed ?? 3.4;
    this.arriveDist = cfg.arriveDist ?? 1.1;
    this.reset(cfg.presetState || {});
  }

  reset(presetState = {}) {
    this.kabirX = clamp(
      presetState.kabirX ?? (this.walkBounds.xMin + 1.1),
      this.walkBounds.xMin,
      this.walkBounds.xMax
    );
    this.kabirY = presetState.kabirY ?? this.walkBounds.floorY;
    this.facing = presetState.facing === -1 ? -1 : 1;
    this.targetX = this.kabirX;
    this.inventory = Array.isArray(presetState.inventory) ? [...presetState.inventory] : [];
    this.selectedItem = presetState.selectedItem ?? null;
    this.flags = { ...(presetState.flags || {}) };
    this.activeDialogue = null;
    this.pendingAction = null;
    this.lastScienceLine = '';
    this.hoverId = null;
    return this;
  }

  isHotspotVisible(h) {
    if (!h) return false;
    if (typeof h.visibleWhen === 'function') return !!h.visibleWhen(this.flags, this.inventory);
    if (typeof h.visible === 'function') return !!h.visible(this.flags, this.inventory);
    if (h.visible === false) return false;
    return true;
  }

  visibleHotspots() {
    return this.hotspots.filter((h) => this.isHotspotVisible(h));
  }

  getHotspot(id) {
    return this.hotspots.find((h) => h.id === id) || null;
  }

  hitHotspot(wx, wy) {
    const vis = this.visibleHotspots();
    // Reverse order so later (topmost) hotspots take precedence; higher explicit z wins first.
    const ordered = vis
      .map((h, idx) => ({ h, idx, z: h.z ?? 0 }))
      .sort((a, b) => (b.z - a.z) || (b.idx - a.idx));
    for (const entry of ordered) {
      const h = entry.h;
      const pad = h.pad ?? 0;
      if (
        wx >= h.x - pad &&
        wx <= h.x + h.w + pad &&
        wy >= h.y - pad &&
        wy <= h.y + h.h + pad
      ) {
        return h;
      }
    }
    return null;
  }

  nearestHotspot(maxDist = 1.4) {
    let best = null;
    let bestD = maxDist;
    for (const h of this.visibleHotspots()) {
      const cx = h.walkX ?? (h.x + h.w / 2);
      const d = Math.abs(cx - this.kabirX);
      if (d <= bestD) {
        bestD = d;
        best = h;
      }
    }
    return best;
  }

  hasItem(id) {
    return this.inventory.includes(id);
  }

  addItem(id) {
    if (!id) return false;
    const def = this.items[id];
    if (!def?.stackable && this.inventory.includes(id)) return false;
    this.inventory.push(id);
    return true;
  }

  removeItem(id) {
    const idx = this.inventory.indexOf(id);
    if (idx < 0) return false;
    this.inventory.splice(idx, 1);
    if (this.selectedItem === id) this.selectedItem = null;
    return true;
  }

  consumeItem(id) {
    return this.removeItem(id);
  }

  _findCombineRule(a, b) {
    for (const r of this.useRules) {
      if (!r || !r.combine) continue;
      const direct = r.item === a && r.target === b;
      const swapped = r.ordered !== true && r.item === b && r.target === a;
      if (!direct && !swapped) continue;
      if (typeof r.when === 'function' && !r.when(this.flags, this.inventory, a, b)) continue;
      return r;
    }
    return null;
  }

  _findUseRule(itemId, targetId) {
    for (const r of this.useRules) {
      if (!r || r.combine) continue;
      const itemMatch =
        (itemId == null && (r.item == null || r.item === 'none')) ||
        (itemId != null && (
          r.item === itemId ||
          (Array.isArray(r.items) && r.items.includes(itemId)) ||
          r.item === '*'
        ));
      if (!itemMatch) continue;
      const targetMatch =
        r.target === targetId ||
        (Array.isArray(r.targets) && r.targets.includes(targetId));
      if (!targetMatch) continue;
      if (typeof r.when === 'function' && !r.when(this.flags, this.inventory, itemId, targetId)) continue;
      return r;
    }
    return null;
  }

  _applyOutcome(rule, itemId, targetId) {
    const dynamic = typeof rule.run === 'function'
      ? (rule.run({ flags: this.flags, inventory: this.inventory, item: itemId, target: targetId, room: this }) || {})
      : {};
    const flagsDelta = { ...(rule.flagsDelta || {}), ...(dynamic.flagsDelta || {}) };
    const removeItems = [...(rule.removeItems || []), ...(dynamic.removeItems || [])];
    const addItems = [...(rule.addItems || []), ...(dynamic.addItems || [])];
    if (rule.resultItem && !addItems.includes(rule.resultItem)) addItems.push(rule.resultItem);
    if (dynamic.resultItem && !addItems.includes(dynamic.resultItem)) addItems.push(dynamic.resultItem);
    if (rule.consumeItem && itemId && !removeItems.includes(itemId)) removeItems.push(itemId);

    for (const [k, v] of Object.entries(flagsDelta)) this.flags[k] = v;
    for (const id of removeItems) this.removeItem(id);
    for (const id of addItems) this.addItem(id);

    const clearSel = dynamic.clearSelected ?? rule.clearSelected ?? (itemId != null);
    if (clearSel) this.selectedItem = null;

    const scienceLine = dynamic.scienceLine ?? rule.scienceLine ?? '';
    if (scienceLine) this.lastScienceLine = scienceLine;
    const triggerEvent = dynamic.triggerEvent ?? rule.triggerEvent ?? null;
    const dialogueId = dynamic.dialogueId ?? rule.dialogueId ?? null;
    if (dialogueId) this.openDialogue(dialogueId);

    return {
      ok: true,
      scienceLine,
      flagsDelta,
      removeItems,
      addItems,
      triggerEvent,
      dialogueId,
      resultItem: dynamic.resultItem ?? rule.resultItem ?? null,
    };
  }

  selectItem(itemId) {
    if (itemId == null) {
      this.selectedItem = null;
      return { selected: null, combined: false, resultItem: null, scienceLine: '' };
    }
    if (!this.inventory.includes(itemId)) {
      return { selected: this.selectedItem, combined: false, resultItem: null, scienceLine: '' };
    }
    if (this.selectedItem === itemId) {
      this.selectedItem = null;
      return { selected: null, combined: false, resultItem: null, scienceLine: '' };
    }
    if (this.selectedItem != null) {
      const rule = this._findCombineRule(this.selectedItem, itemId);
      if (rule) {
        const a = this.selectedItem;
        const b = itemId;
        const removeItems = rule.removeItems || [a, b];
        const out = this._applyOutcome({ ...rule, removeItems }, a, b);
        if (rule.selectResult && out.resultItem) this.selectedItem = out.resultItem;
        return {
          combined: true,
          ok: true,
          selected: this.selectedItem,
          resultItem: out.resultItem,
          scienceLine: out.scienceLine,
          flagsDelta: out.flagsDelta,
          removeItems: out.removeItems,
          addItems: out.addItems,
          triggerEvent: out.triggerEvent,
        };
      }
    }
    this.selectedItem = itemId;
    return { selected: itemId, combined: false, resultItem: null, scienceLine: '' };
  }

  useSelectedOn(hotspotId, overrideItemId) {
    const itemId = overrideItemId !== undefined ? overrideItemId : this.selectedItem;
    const hs = this.getHotspot(hotspotId);
    if (!hs || !this.isHotspotVisible(hs)) {
      return {
        ok: false,
        scienceLine: '',
        flagsDelta: {},
        removeItems: [],
        addItems: [],
        triggerEvent: null,
      };
    }
    const rule = this._findUseRule(itemId, hotspotId);
    if (rule) return this._applyOutcome(rule, itemId, hotspotId);

    // Holding an item that has no use here, at a pickup spot: put the held item
    // back in the pocket and pick the thing up, never a silent no-op (P-139 R6).
    if (itemId != null && hs.pickup && this.selectedItem === itemId) {
      this.selectedItem = null;
      return this.useSelectedOn(hotspotId, null);
    }

    // Direct pickup shorthand on hotspot definition when no item is selected.
    if (itemId == null && hs.pickup) {
      const pk = typeof hs.pickup === 'string' ? { addItems: [hs.pickup] } : hs.pickup;
      const flagsDelta = { ...(pk.flagsDelta || {}) };
      if (pk.flag) flagsDelta[pk.flag] = true;
      return this._applyOutcome({
        flagsDelta,
        addItems: pk.addItems || (pk.item ? [pk.item] : []),
        scienceLine: pk.scienceLine || hs.label || '',
        triggerEvent: pk.triggerEvent || null,
        dialogueId: pk.dialogueId || null,
      }, null, hotspotId);
    }

    // Fallback: clicking a hotspot with dialogue opens it cleanly.
    if (itemId == null && this.dialogues[hotspotId]) {
      this.openDialogue(hotspotId);
      return {
        ok: true,
        scienceLine: hs.label || '',
        flagsDelta: {},
        removeItems: [],
        addItems: [],
        triggerEvent: null,
        dialogueId: hotspotId,
      };
    }

    const fallback = itemId
      ? 'That does not work here. Try another tool or place.'
      : (hs.label || '');
    if (fallback) this.lastScienceLine = fallback;
    return {
      ok: false,
      scienceLine: fallback,
      flagsDelta: {},
      removeItems: [],
      addItems: [],
      triggerEvent: null,
    };
  }

  tapWorld(wx, wy) {
    const hs = this.hitHotspot(wx, wy);
    if (this.activeDialogue) {
      // A tap on a hotspot closes the dialogue and acts at once (one tap, not two).
      if (!hs) {
        const next = this.advanceDialogue();
        return { kind: 'dialogue', hotspot: null, item: null, line: next };
      }
      this.closeDialogue();
    }
    if (hs) {
      const walkX = clamp(hs.walkX ?? (hs.x + hs.w / 2), this.walkBounds.xMin, this.walkBounds.xMax);
      const item = this.selectedItem;
      const kind = item ? 'use' : 'hotspot';
      this.targetX = walkX;
      this.pendingAction = { kind, hotspotId: hs.id, hotspot: hs, item };
      if (Math.abs(walkX - this.kabirX) > 0.05) {
        this.facing = walkX >= this.kabirX ? 1 : -1;
      }
      return { kind, hotspot: hs, item };
    }
    if (wx >= 0 && wx <= this.width && wy >= 0 && wy <= this.height) {
      const tx = clamp(wx, this.walkBounds.xMin, this.walkBounds.xMax);
      this.targetX = tx;
      this.pendingAction = null;
      if (Math.abs(tx - this.kabirX) > 0.05) {
        this.facing = tx >= this.kabirX ? 1 : -1;
      }
      return { kind: 'walk', hotspot: null, item: this.selectedItem };
    }
    return { kind: 'none', hotspot: null, item: null };
  }

  interactNear(hotspotId = null) {
    if (this.activeDialogue) {
      return { kind: 'dialogue', line: this.advanceDialogue() };
    }
    const hs = hotspotId ? this.getHotspot(hotspotId) : this.nearestHotspot();
    if (!hs || !this.isHotspotVisible(hs)) return { kind: 'none', result: null };
    const result = this.useSelectedOn(hs.id);
    return { kind: this.selectedItem ? 'use' : 'hotspot', hotspot: hs, result };
  }

  step(dt, keyDir = 0) {
    if (this.activeDialogue) {
      return { moved: false, arrivedAction: null };
    }
    const d = Math.max(0, dt || 0);
    if (keyDir) {
      const dir = keyDir > 0 ? 1 : -1;
      this.pendingAction = null;
      this.facing = dir;
      const prev = this.kabirX;
      this.kabirX = clamp(this.kabirX + dir * this.walkSpeed * d, this.walkBounds.xMin, this.walkBounds.xMax);
      this.targetX = this.kabirX;
      return { moved: Math.abs(this.kabirX - prev) > 1e-4, arrivedAction: null };
    }

    if (this.pendingAction) {
      const dx = this.targetX - this.kabirX;
      if (Math.abs(dx) <= this.arriveDist) {
        const act = this.pendingAction;
        this.pendingAction = null;
        this.targetX = this.kabirX;
        if (Math.abs(dx) > 0.05) this.facing = dx >= 0 ? 1 : -1;
        const result = this.useSelectedOn(act.hotspotId, act.item);
        return { moved: false, arrivedAction: { ...act, result } };
      }
      const dir = dx > 0 ? 1 : -1;
      this.facing = dir;
      const stepX = Math.min(Math.abs(dx), this.walkSpeed * d);
      this.kabirX = clamp(this.kabirX + dir * stepX, this.walkBounds.xMin, this.walkBounds.xMax);
      if (Math.abs(this.targetX - this.kabirX) <= this.arriveDist) {
        const act = this.pendingAction;
        this.pendingAction = null;
        this.targetX = this.kabirX;
        const result = this.useSelectedOn(act.hotspotId, act.item);
        return { moved: stepX > 1e-4, arrivedAction: { ...act, result } };
      }
      return { moved: stepX > 1e-4, arrivedAction: null };
    }

    const dx = this.targetX - this.kabirX;
    if (Math.abs(dx) > 0.04) {
      const dir = dx > 0 ? 1 : -1;
      this.facing = dir;
      const stepX = Math.min(Math.abs(dx), this.walkSpeed * d);
      this.kabirX = clamp(this.kabirX + dir * stepX, this.walkBounds.xMin, this.walkBounds.xMax);
      return { moved: stepX > 1e-4, arrivedAction: null };
    }
    return { moved: false, arrivedAction: null };
  }

  openDialogue(id, customLines = null) {
    const raw = customLines || this.dialogues[id];
    const lines = typeof raw === 'function' ? raw(this.flags, this.inventory) : raw;
    if (!Array.isArray(lines) || !lines.length) return null;
    this.activeDialogue = { id, lines: [...lines], index: 0 };
    return this.activeDialogue.lines[0];
  }

  currentDialogue() {
    if (!this.activeDialogue) return null;
    return this.activeDialogue.lines[this.activeDialogue.index] || null;
  }

  advanceDialogue() {
    if (!this.activeDialogue) return null;
    this.activeDialogue.index += 1;
    if (this.activeDialogue.index >= this.activeDialogue.lines.length) {
      this.activeDialogue = null;
      return null;
    }
    return this.activeDialogue.lines[this.activeDialogue.index];
  }

  closeDialogue() {
    this.activeDialogue = null;
  }

  getSnapshot() {
    return {
      kabirX: this.kabirX,
      kabirY: this.kabirY,
      facing: this.facing,
      targetX: this.targetX,
      inventory: [...this.inventory],
      selectedItem: this.selectedItem,
      flags: { ...this.flags },
    };
  }

  setSnapshot(s = {}) {
    if (typeof s.kabirX === 'number') this.kabirX = clamp(s.kabirX, this.walkBounds.xMin, this.walkBounds.xMax);
    if (typeof s.kabirY === 'number') this.kabirY = s.kabirY;
    if (s.facing === 1 || s.facing === -1) this.facing = s.facing;
    this.targetX = typeof s.targetX === 'number' ? clamp(s.targetX, this.walkBounds.xMin, this.walkBounds.xMax) : this.kabirX;
    if (Array.isArray(s.inventory)) this.inventory = [...s.inventory];
    this.selectedItem = s.selectedItem ?? null;
    if (s.flags && typeof s.flags === 'object') this.flags = { ...s.flags };
    this.pendingAction = null;
    this.activeDialogue = null;
  }
}

function overlapArea(a, b) {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox > 0 && oy > 0 ? ox * oy : 0;
}

/**
 * Pick a spot for the hover label: above its hotspot when that is clear, else
 * lifted above the other hotspots it would cover, else below, left or right.
 * Each candidate is scored by how much it covers other hotspots, signs and
 * labels (opts.avoid) and the HUD band (opts.yMin); the first clear one wins.
 */
function placeLabel(lh, bw, bh, avoid, opts) {
  const { x, y, w, hPx } = lh;
  const SW = opts.W || 0;
  const SH = opts.H || 0;
  const yMin = opts.yMin != null ? opts.yMin : 0;
  const cx = x + w / 2;
  const clampX = (bx) => (SW ? clamp(bx, 10, Math.max(10, SW - bw - 10)) : bx);
  const cands = [];
  const above = y - bh - 10;
  cands.push({ bx: clampX(cx - bw / 2), by: above });
  // Lift above every hotspot the plain spot would cover.
  let top = above;
  for (let i = 0; i < 3; i++) {
    const box = { x: clampX(cx - bw / 2), y: top, w: bw, h: bh };
    let hit = null;
    for (const r of avoid) if (overlapArea(box, r) > 0 && (!hit || r.y < hit.y)) hit = r;
    if (!hit) break;
    top = hit.y - bh - 6;
    cands.push({ bx: box.x, by: top });
  }
  cands.push({ bx: clampX(cx - bw / 2), by: y + hPx + 8 });
  cands.push({ bx: clampX(x - bw - 10), by: y + hPx / 2 - bh / 2 });
  cands.push({ bx: clampX(x + w + 10), by: y + hPx / 2 - bh / 2 });
  let best = cands[0];
  let bestS = Infinity;
  cands.forEach((cd, i) => {
    const box = { x: cd.bx, y: cd.by, w: bw, h: bh };
    let s = 0;
    for (const r of avoid) s += overlapArea(box, r);
    if (box.y < yMin) s += (yMin - box.y) * bw * 4;
    if (SH && box.y + bh > SH - 6) s += (box.y + bh - SH + 6) * bw * 4;
    // Never cover its own hotspot; prefer the earlier (closer) candidates.
    s += overlapArea(box, { x, y, w, h: hPx }) * 2 + i * 40;
    if (s < bestS) {
      bestS = s;
      best = cd;
    }
  });
  return best;
}

/**
 * Draw subtle glowing rings on interactive hotspots and a 1-line science label
 * chip for the hovered or nearby hotspot.
 */
export function drawHotspotHints(ctx, c, hotspots, worldToScreen, hoverId, selectedItem, opts = {}) {
  if (!ctx || !Array.isArray(hotspots)) return;
  const t = opts.t || 0;
  const pulse = opts.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.5);
  let labelHotspot = null;
  const rects = [];

  ctx.save();
  for (const h of hotspots) {
    const p0 = worldToScreen(h.x, h.y);
    const p1 = worldToScreen(h.x + h.w, h.y + h.h);
    const x = Math.min(p0.x, p1.x);
    const y = Math.min(p0.y, p1.y);
    const w = Math.abs(p1.x - p0.x);
    const hPx = Math.abs(p1.y - p0.y);
    const hot = h.id === hoverId || h.id === opts.nearId;
    if (hot) labelHotspot = { h, x, y, w, hPx };
    else rects.push({ x: x - 4, y: y - 4, w: w + 8, h: hPx + 8 });

    if (opts.layer === 'label') continue; // rings already drawn under the hero
    const ringCol = hot ? (selectedItem ? c.warning : c.accent) : c.accent;
    ctx.strokeStyle = alpha(ringCol, hot ? 0.85 : 0.22 + 0.16 * pulse);
    ctx.lineWidth = hot ? 2.5 : 1.5;
    if (!hot) ctx.setLineDash([5, 5]);
    rr(ctx, x - 3, y - 3, w + 6, hPx + 6, 10);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // opts.layer: 'rings' draws only the rings (under the hero), 'label' only the label (on top).
  if (opts.layer !== 'rings' && labelHotspot && labelHotspot.h.label) {
    const { h, x, y, w } = labelHotspot;
    const prefix = selectedItem && opts.selectedLabel ? ('Use ' + opts.selectedLabel + ' -> ') : '';
    const text = prefix + h.label;
    const size = opts.size || 13;
    ctx.font = font(c, 800, size, true);
    const maxW = opts.maxW || 300;
    const lines = wrapLines(ctx, text, maxW - 22);
    const tw = Math.min(maxW - 22, Math.max(...lines.map((l) => ctx.measureText(l).width)));
    const lh = size + 4;
    const bw = tw + 22;
    const bh = lines.length * lh + 10;
    const { bx, by } = placeLabel(labelHotspot, bw, bh, rects.concat(opts.avoid || []), opts);

    rr(ctx, bx, by + 3, bw, bh, 10);
    ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.72);
    ctx.fill();
    rr(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = alpha(c.bgSurface, 0.88);
    ctx.fill();
    ctx.strokeStyle = selectedItem ? c.warning : c.accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, i) => {
      ctx.fillText(line, bx + bw / 2, by + 5 + lh / 2 + i * lh);
    });
  }
  ctx.restore();
}

/**
 * Draw the frosted glass inventory tray and return clickable hit boxes:
 * [{ id, x, y, w, h }].
 */
export function drawInventoryTray(ctx, c, rect, items, selectedId, opts = {}) {
  const boxes = [];
  if (!ctx || !rect) return boxes;
  const { x, y, w, h } = rect;
  const list = Array.isArray(items) ? items : [];
  const defs = opts.defs || {};

  ctx.save();
  rr(ctx, x, y + 3, w, h, 14);
  ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.5);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = alpha(c.bgSurface, 0.82);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.9);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (!list.length) {
    ctx.fillStyle = c.labelMuted;
    ctx.font = font(c, 700, opts.textPx ?? 13, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.emptyText || 'Pocket: tap items in the room to pick up', x + w / 2, y + h / 2 + 1);
    ctx.restore();
    return boxes;
  }

  const pad = 6;
  const gap = 6;
  const count = list.length;
  const maxSlotW = 148;
  const slotW = Math.min(maxSlotW, Math.max(46, (w - pad * 2 - gap * (count - 1)) / count));
  const totalW = count * slotW + gap * (count - 1);
  const startX = x + Math.max(pad, (w - totalW) / 2);
  const slotH = h - pad * 2;

  for (let i = 0; i < count; i++) {
    const id = list[i];
    const def = defs[id] || { label: id };
    const sx = startX + i * (slotW + gap);
    const sy = y + pad;
    const isSel = id === selectedId;

    rr(ctx, sx, sy, slotW, slotH, 10);
    ctx.fillStyle = isSel ? mix(c.raised, c.warning, 0.34) : alpha(c.raised, 0.85);
    ctx.fill();
    ctx.strokeStyle = isSel ? c.warning : alpha(c.stroke, 0.8);
    ctx.lineWidth = isSel ? 2.5 : 1.2;
    ctx.stroke();

    // Key number badge (1-6) on desktop when space allows.
    if (opts.showKeys && i < 6 && slotW >= 58) {
      ctx.fillStyle = alpha(c.labelMuted, 0.8);
      ctx.font = font(c, 800, opts.keyPx ?? 10, true);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(i + 1), sx + 5, sy + 3);
    }

    if (typeof opts.drawIcon === 'function') {
      opts.drawIcon(ctx, c, id, sx + 18, sy + slotH / 2, Math.min(slotH * 0.68, 22));
    } else {
      ctx.beginPath();
      ctx.arc(sx + 16, sy + slotH / 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = isSel ? c.warning : c.accent;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + 14, sy + slotH / 2 - 2, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = lighten(isSel ? c.warning : c.accent, 0.5);
      ctx.fill();
    }

    const label = def.short || def.label || id;
    const tx = sx + 30;
    const avail = Math.max(20, slotW - 34);
    let fs = slotH >= 40 ? 12 : 11;
    ctx.font = font(c, 800, fs, true);
    while (fs > 9 && ctx.measureText(label).width > avail) {
      fs -= 1;
      ctx.font = font(c, 800, fs, true);
    }
    let shown = label;
    while (shown.length > 3 && ctx.measureText(shown).width > avail) {
      shown = shown.slice(0, -2) + '.';
    }
    ctx.fillStyle = isSel ? c.label : c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(shown, tx, sy + slotH / 2 + 1);

    boxes.push({ id, x: sx, y: sy, w: slotW, h: slotH });
  }
  ctx.restore();
  return boxes;
}

/** Hit-test an inventory tray box list. */
export function hitTray(boxes, sx, sy) {
  if (!Array.isArray(boxes)) return null;
  for (const b of boxes) {
    if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) return b.id;
  }
  return null;
}
