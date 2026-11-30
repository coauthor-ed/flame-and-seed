/**
 * TapeEditorKit - lesson VI.4 L03, "The tape editor": the mRNA tape, the code
 * table, the ribosome that reads in threes, the bead characters from IV.5's
 * fold-it grid, and the two models the three scenes of the folder drive.
 *
 * Not a scene: nothing here extends StoryScene or DomSimulation.
 *
 * The numbers are the sim's own, and they are the lesson's:
 *   the message  AUG GCU UAC GGA UAA - 15 letters, 5 codons, 4 beads then a
 *   stop.  That is the message the lesson's own question block uses
 *   (AUG GCU UAC GGA UAA), so deleting the G of the second codon gives the
 *   exact chain in the question: AUG CUU ACG GAU AA - Met, Leu, Thr, Asp, and
 *   two letters left with no codon, so no stop.
 *   the code table is the real standard table: 64 codons, 3 of them stops
 *   (UAA, UAG, UGA), 61 naming the twenty beads.  VI.3 counted 64 words and
 *   44 spares; the 44 are the synonyms plus these 3 stops.  Counting the
 *   549 single-letter changes away from the 61 sense codons, 134 are silent,
 *   so about one in four mutations changes nothing and three in four do not.
 *   a 1-in-4 kind of bead sits inside the fold (IV.5's grid had 9 of 26), and
 *   which of IV.5's three outcomes a missense gets is decided by where that
 *   bead sits and what it became.
 *   Kabir's marked tape is the same message with a marker between codons:
 *   15 letters + 5 markers = 20 slots, a third longer, and 5 in 20 markers
 *   is a quarter of the tape.
 */
import { rr, ellipse, font, mix, alpha, lighten, darken, outBack } from '../shared/StoryKit.js';
import { LETTERS, drawLetter, drawMark } from '../L06-03-01/WordCounterKit.js';
import { drawBeadChar } from '../L04-05-05/FoldItSwapKit.js';

// -- The message and the code ------------------------------------------------------

export const MSG = 'AUGGCUUACGGAUAA';
export const MSG_CODONS = ['AUG', 'GCU', 'UAC', 'GGA', 'UAA'];
export const STOPS = ['UAA', 'UAG', 'UGA'];
/** The letter the lesson's frameshift example removes: the G of codon 2. */
export const DEL_I = 3;

/** The standard code: 64 codons, 61 beads, 3 stops. '*' is a stop. */
export const CODE_TABLE = {
  UUU: 'F', UUC: 'F', UUA: 'L', UUG: 'L', CUU: 'L', CUC: 'L', CUA: 'L', CUG: 'L',
  AUU: 'I', AUC: 'I', AUA: 'I', AUG: 'M', GUU: 'V', GUC: 'V', GUA: 'V', GUG: 'V',
  UCU: 'S', UCC: 'S', UCA: 'S', UCG: 'S', CCU: 'P', CCC: 'P', CCA: 'P', CCG: 'P',
  ACU: 'T', ACC: 'T', ACA: 'T', ACG: 'T', GCU: 'A', GCC: 'A', GCA: 'A', GCG: 'A',
  UAU: 'Y', UAC: 'Y', UAA: '*', UAG: '*', CAU: 'H', CAC: 'H', CAA: 'Q', CAG: 'Q',
  AAU: 'N', AAC: 'N', AAA: 'K', AAG: 'K', GAU: 'D', GAC: 'D', GAA: 'E', GAG: 'E',
  UGU: 'C', UGC: 'C', UGA: '*', UGG: 'W', CGU: 'R', CGC: 'R', CGA: 'R', CGG: 'R',
  AGU: 'S', AGC: 'S', AGA: 'R', AGG: 'R', GGU: 'G', GGC: 'G', GGA: 'G', GGG: 'G',
};

/** The twenty beads: the 1-letter code, its name, and IV.5's bead personality. */
export const AA = {
  A: { name: 'Ala', cls: 'oily' }, R: { name: 'Arg', cls: 'plus' }, N: { name: 'Asn', cls: 'polar' },
  D: { name: 'Asp', cls: 'minus' }, C: { name: 'Cys', cls: 'polar' }, Q: { name: 'Gln', cls: 'polar' },
  E: { name: 'Glu', cls: 'minus' }, G: { name: 'Gly', cls: 'polar' }, H: { name: 'His', cls: 'plus' },
  I: { name: 'Ile', cls: 'oily' }, L: { name: 'Leu', cls: 'oily' }, K: { name: 'Lys', cls: 'plus' },
  M: { name: 'Met', cls: 'oily' }, F: { name: 'Phe', cls: 'polar' }, P: { name: 'Pro', cls: 'polar' },
  S: { name: 'Ser', cls: 'polar' }, T: { name: 'Thr', cls: 'polar' }, W: { name: 'Trp', cls: 'oily' },
  Y: { name: 'Tyr', cls: 'polar' }, V: { name: 'Val', cls: 'oily' },
};
/** IV.5's four bead personalities and the palette slot each one keeps. */
export const CLS_COL = { oily: 's2', polar: 's3', plus: 's6', minus: 's1' };
export const clsCol = (c, id) => c[CLS_COL[id]] || c.s3;
export { drawBeadChar };

/** The three letters at position i, or '' when the tape has run out. */
export function codonAt(text, i) {
  const s = i + 3 <= text.length ? text.slice(i, i + 3) : '';
  return s;
}

/**
 * What the ribosome makes of a tape: one bead per codon, then the stop.
 * A trailing one- or two-letter group is reported as 'left over', which is
 * what runs off the end when a frame shifts.
 */
export function readChain(text) {
  const out = [];
  for (let i = 0; i < text.length; i += 3) {
    const codon = text.slice(i, i + 3);
    if (codon.length < 3) {
      if (codon.length) {
        out.push({ i, codon, code: '-', name: 'left over', cls: 'none', stop: false, partial: true });
      }
      break;
    }
    const code = CODE_TABLE[codon] || '?';
    const a = code === '*' ? null : AA[code];
    out.push({
      i, codon, code, name: a ? a.name : 'stop', cls: a ? a.cls : 'stop', stop: !a, partial: false,
    });
    if (!a) break;                     // the chain is released here: no bead after it is made
  }
  return out;
}

/** The beads only: a chain without its stop and without any left-over letters. */
export function beadsOf(chain) { return chain.filter((x) => !x.stop && !x.partial); }

// -- What a change is ----------------------------------------------------------------

/** The kinds of change, the chip that names each, and the four the Win needs. */
export const KINDS = {
  silent: { id: 'silent', chip: 'silent', col: 'good', tag: 'same bead', sub: 'most third letters' },
  missense: { id: 'missense', chip: 'missense', col: 's4', tag: 'one bead swapped', sub: 'depends where it sits' },
  nonsense: { id: 'nonsense', chip: 'nonsense', col: 'bad', tag: 'the chain ends early', sub: 'a stop appeared' },
  frameshift: { id: 'frameshift', chip: 'frameshift', col: 'warning', tag: 'all after it wrong', sub: 'one letter in or out' },
  inframe: { id: 'inframe', chip: 'frame kept', col: 's1', tag: 'one bead out', sub: 'a whole codon out' },
  nostop: { id: 'nostop', chip: 'no stop', col: 's6', tag: 'the chain runs on', sub: 'the stop was lost' },
  mixed: { id: 'mixed', chip: 'changed', col: 's5', tag: 'the chain changed', sub: '' },
  none: { id: 'none', chip: 'as made', col: 'labelMuted', tag: 'the tape is unchanged', sub: '' },
};
export const RECORD_KINDS = ['silent', 'missense', 'nonsense', 'frameshift'];

/** Which kind of change turned base into work. */
export function classify(base, work) {
  if (base === work) return 'none';
  // A letter in or out that is not a whole number of codons: the frame moves
  // and every bead after it is read wrong. Three letters keep the frame, but
  // what that frame now reads has to be looked at, not assumed: three letters
  // that line up with the codons drop one bead and nothing else, and three
  // that do not rebuild the codons they land in.
  if (base.length !== work.length && Math.abs(base.length - work.length) % 3) return 'frameshift';
  const a = readChain(base), b = readChain(work);
  const sa = a.find((x) => x.stop), sb = b.find((x) => x.stop);
  if (sb && sb.i + 3 < work.length) return 'nonsense';    // a stop turned up with tape left after it
  if (!sb && sa) return 'nostop';                        // the stop was one of the letters that went
  if (base.length === work.length) {
    let diff = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i].code !== b[i].code) diff++;
    if (!diff) return 'silent';
    return diff === 1 ? 'missense' : 'mixed';
  }
  const ab = beadsOf(a), bb = beadsOf(b);
  return bb.length === ab.length - 1 && oneBeadGone(ab, bb) ? 'inframe' : 'mixed';
}

/** True when b is a with exactly one bead taken out of it, the rest in order. */
function oneBeadGone(a, b) {
  let i = 0, skipped = 0;
  for (const x of a) {
    if (i < b.length && b[i].code === x.code) i++;
    else if (skipped++) return false;
  }
  return i === b.length;
}

/** One bead in four sits inside the fold, as in IV.5's grid. */
export function foldSite(i, n) { return (n >= 3 && i === 1) ? 'inside' : 'surface'; }

/**
 * IV.5's rule, unchanged: a buried bead that becomes a charge cannot be
 * buried, so the fold breaks; a surface bead that becomes oily grows a sticky
 * patch; anything else leaves the fold alone.
 */
export function foldVerdict(kind, changedIdx, toCls, n) {
  if (kind === 'none' || kind === 'silent') return { fold: 'made', chip: 'as made', col: 'labelMuted' };
  if (kind === 'nonsense' || kind === 'nostop') return { fold: 'none', chip: 'no protein', col: 'bad' };
  if (kind === 'frameshift' || kind === 'mixed') return { fold: 'broken', chip: 'the fold breaks', col: 'bad' };
  if (kind === 'inframe') return { fold: 'intact', chip: 'shorter chain', col: 's1' };
  if (foldSite(changedIdx, n) === 'inside') {
    if (toCls === 'plus' || toCls === 'minus') return { fold: 'broken', chip: 'the fold breaks', col: 'bad' };
    return { fold: 'intact', chip: 'the fold holds', col: 'good' };
  }
  if (toCls === 'oily') return { fold: 'intact', chip: 'a sticky patch', col: 'warning' };
  return { fold: 'intact', chip: 'nothing happens', col: 'good' };
}

// -- The editor model ----------------------------------------------------------------

const CODON_S = 0.5;
const FOLD_S = 0.9;

/**
 * The tape editor: edit one letter at a time, run the ribosome over the
 * result, then refold the chain it made. phase is idle | reading | done |
 * folding | folded; step() returns 'read' or 'folded' on the frame a phase ends.
 */
export class TapeEditor {
  constructor() { this.reset(); }

  reset() {
    this.work = MSG;
    this.sel = -1;
    this.phase = 'idle';
    this.read = 0;
    this.readT = 0;
    this.foldK = 0;
    this.kind = 'none';
    this.changed = -1;
    this.afterCls = null;
    this.fold = foldVerdict('none', -1, null, 0);
    this.found = {};
    this.log = [];
    this.landedAt = -1;
    this.foldedAt = -1;
  }

  /** Put the tape back as it was, keeping the record of what the learner has
   *  already found: the Win is played across many edits, not one. */
  resetTape() {
    this.work = MSG;
    this.sel = -1;
    this.phase = 'idle';
    this.read = 0;
    this.readT = 0;
    this.foldK = 0;
    this.kind = 'none';
    this.changed = -1;
    this.afterCls = null;
    this.fold = foldVerdict('none', -1, null, 0);
    this.landedAt = -1;
    this.foldedAt = -1;
  }

  get letters() { return this.work.split(''); }
  get chain() { return readChain(this.work); }
  get baseChain() { return readChain(MSG); }
  get edited() { return this.work !== MSG; }
  get codonCount() { return Math.ceil(this.work.length / 3); }
  /** Codons read so far, for the ribosome's cursor. */
  get cursor() {
    if (this.phase === 'done' || this.phase === 'folding' || this.phase === 'folded') return this.codonCount - 1;
    if (this.phase !== 'reading') return -1;
    return Math.max(0, Math.min(this.codonCount - 1, Math.floor(this.readT / CODON_S)));
  }
  /** The bead that changed, or -1. */
  get movedBead() { return this.changed; }

  _touch() {
    this.phase = 'idle';
    this.read = 0;
    this.readT = 0;
    this.foldK = 0;
    this.kind = 'none';
    this.changed = -1;
    this.afterCls = null;
    this.fold = foldVerdict('none', -1, null, 0);
    this.landedAt = -1;
    this.foldedAt = -1;
  }

  setLetter(i, ch) {
    if (i < 0 || i >= this.work.length) return false;
    const s = this.letters;
    if (s[i] === ch) return false;
    s[i] = ch;
    this.work = s.join('');
    this._touch();
    return true;
  }

  delAt(i) {
    if (i < 0 || i >= this.work.length || this.work.length <= 3) return false;
    const s = this.letters;
    s.splice(i, 1);
    this.work = s.join('');
    this._touch();
    return true;
  }

  insAt(i, ch) {
    if (i < 0 || i > this.work.length) return false;
    const s = this.letters;
    s.splice(i, 0, ch);
    this.work = s.join('');
    this._touch();
    return true;
  }

  /** The next letter in A, U, G, C: what the Change letter button writes. */
  nextLetter(i) {
    const k = LETTERS.indexOf(this.letters[i]);
    return LETTERS[(k + 1) % 4];
  }

  run() {
    if (this.phase === 'reading' || this.phase === 'folding') return false;
    this.phase = 'reading';
    this.readT = 0;
    this.read = 1;
    return true;
  }

  refold() {
    if (this.phase !== 'done' && this.phase !== 'folded') return false;
    if (this.phase === 'done') { this.phase = 'folding'; this.foldK = 0; return true; }
    return false;
  }

  /** A short label for the run: the codon that changed, or the letters moved. */
  example() {
    const a = this.baseChain, b = this.chain;
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i].codon !== b[i].codon) return `${a[i].codon}\u2192${b[i].codon}`;
    }
    if (this.work.length !== MSG.length) return `${MSG.length}\u2192${this.work.length}`;
    return 'one letter';
  }

  /** The numbers of the run, as a log line: the two chain lengths, and how
   *  many beads ended up different when the lengths match. */
  summary() {
    const a = beadsOf(this.baseChain), b = beadsOf(this.chain);
    const nb = a.length, na = b.length;
    if (!this.edited) return `${nb} beads, as made`;
    let diff = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i].code !== b[i].code) diff++;
    const head = `${nb} \u2192 ${na} bead${na === 1 ? '' : 's'}`;
    return nb === na && diff ? `${head} \u00b7 ${diff} changed` : head;
  }

  _land() {
    const a = this.baseChain, b = this.chain;
    this.kind = classify(MSG, this.work);
    this.changed = -1;
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i].code !== b[i].code) { this.changed = i; break; }
    }
    this.afterCls = this.changed >= 0 ? b[this.changed].cls : null;
    this.fold = foldVerdict(this.kind, this.changed, this.afterCls, beadsOf(b).length);
    if (RECORD_KINDS.includes(this.kind) || this.kind === 'inframe') {
      if (!this.found[this.kind]) this.found[this.kind] = this.example();
    }
    this.log.push({ kind: this.kind, text: this.summary() });
  }

  step(d) {
    let ev = '';
    if (this.phase === 'reading') {
      this.readT += d;
      const n = this.codonCount;
      this.read = Math.min(n, Math.floor(this.readT / CODON_S) + 1);
      if (this.readT >= n * CODON_S + 0.3) {
        this.phase = 'done';
        this._land();
        ev = 'read';
      }
    } else if (this.phase === 'folding') {
      this.foldK = Math.min(1, this.foldK + d / FOLD_S);
      if (this.foldK >= 1) { this.phase = 'folded'; ev = 'folded'; }
    }
    return ev;
  }

  busy() { return this.phase === 'reading' || this.phase === 'folding'; }
  get foundCount() { return RECORD_KINDS.filter((k) => this.found[k]).length; }
}

// -- Kabir's marked tape --------------------------------------------------------------

/** The same message with a marker between codons: 15 letters + 5 markers. */
export const MARKED_TAPE = 'AUG|GCU|UAC|GGA|UAA|';

/**
 * Read a tape, group by group, with the letter index each group starts at so
 * the scene can put the ribosome on it. With markers the ribosome takes three
 * letters, then jumps to the next marker: a two-letter group pairs with nothing
 * and is skipped, and an over-long group is swallowed whole (a lost marker).
 * Without markers it reads in threes and never notices a missing letter.
 */
export function readTape(slots) {
  const marked = slots.includes('|');
  const beads = [];
  const out = [];
  const parts = marked ? slots.split('|') : [];
  let li = 0;
  const group = (letters) => {
    if (letters.length < 3) {
      out.push({ i: out.length, start: li, letters, taken: 0, swallowed: 0, skipped: true,
        code: '-', name: marked ? 'pairs with nothing' : 'left over', cls: 'none', stop: false });
      li += letters.length;
      return false;
    }
    const take = letters.slice(0, 3).join('');
    const code = CODE_TABLE[take] || '?';
    const a = code === '*' ? null : AA[code];
    out.push({ i: out.length, start: li, letters, taken: 3, swallowed: letters.length - 3, skipped: false,
      code, name: a ? a.name : 'stop', cls: a ? a.cls : 'stop', stop: !a });
    if (a) beads.push(a);
    li += letters.length;
    return !a;                        // a stop ends the reading
  };
  if (marked) {
    for (const part of parts) {
      const letters = part.split('');
      if (!letters.length) continue;
      if (group(letters)) break;
    }
  } else {
    for (let i = 0; i < slots.length; i += 3) {
      if (group(slots.slice(i, i + 3).split(''))) break;
    }
  }
  return { groups: out, beads, marked };
}

/** The what-if model: one tape, read with or without markers, edited two ways. */
export class MarkedTape {
  constructor() { this.reset(); }

  reset() {
    this.marked = true;
    this.slots = MARKED_TAPE;
    this.edit = 'none';
    this.phase = 'idle';
    this.read = 0;
    this.readT = 0;
    this.result = null;
  }

  get letters() { return this.slots.split('').filter((ch) => ch !== '|'); }
  /** A marker after letter i? */
  marks() {
    const m = [];
    let k = -1;
    for (const ch of this.slots) {
      if (ch === '|') m[k] = true;
      else k++;
    }
    return m;
  }
  get length() { return this.letters.length; }
  get slots_n() { return this.slots.length; }

  _read() { this.result = readTape(this.slots); this.phase = 'reading'; this.readT = 0; this.read = 1; }

  /**
   * read defaults to true; enter(stage) passes false so a beat never runs by
   * itself. An edit already made is carried across the dial, so the learner can
   * read the SAME deletion in both worlds; a lost marker only exists in the
   * marked one, so it is dropped when the tape goes back to no markers.
   */
  setMarked(on, read = true) {
    this.marked = !!on;
    if (this.edit === 'marker' && !on) this.edit = 'none';
    this.slots = this._slotsFor();
    this.result = null;
    this.phase = 'idle';
    this.read = 0;
    this.readT = 0;
    if (read) this._read();
  }

  _slotsFor() {
    if (this.edit === 'del') return this.marked ? MARKED_TAPE.replace('GCU', 'CU') : MSG.slice(0, DEL_I) + MSG.slice(DEL_I + 1);
    if (this.edit === 'marker' && this.marked) {
      const a = MARKED_TAPE.indexOf('|');
      const b = MARKED_TAPE.indexOf('|', a + 1);
      return MARKED_TAPE.slice(0, b) + MARKED_TAPE.slice(b + 1);
    }
    return this.marked ? MARKED_TAPE : MSG;
  }

  /** The one deletion both worlds are asked about: the G of the second codon. */
  deleteOne() {
    this.edit = 'del';
    this.slots = this._slotsFor();
    this._read();
  }

  /** A marker lost: the reader takes three letters and swallows the rest. */
  loseMarker() {
    if (!this.marked) return false;
    this.edit = 'marker';
    this.slots = this._slotsFor();
    this._read();
    return true;
  }

  step(d) {
    if (this.phase !== 'reading') return '';
    this.readT += d;
    const n = this.result ? Math.max(1, this.result.groups.length) : 1;
    this.read = Math.min(n, Math.floor(this.readT / 0.45) + 1);
    if (this.readT >= n * 0.45 + 0.3) { this.phase = 'done'; return 'read'; }
    return '';
  }

  busy() { return this.phase === 'reading'; }
  /**
   * What the reading did: beads made, groups skipped, letters swallowed, and
   * whether the frame broke. With markers a skipped pair loses one bead and
   * leaves the rest right; without them the same deletion makes every bead
   * after it wrong; a lost marker swallows the next codon's letters.
   */
  tally() {
    const r = this.result;
    if (!r) return { beads: 0, skipped: 0, swallowed: 0, scrambled: false };
    const skipped = r.groups.filter((g) => g.skipped).length;
    const swallowed = r.groups.reduce((a, g) => a + g.swallowed, 0);
    const asMade = readChain(MSG);
    let scrambled = swallowed > 0;
    if (!this.marked && this.edit !== 'none') {
      scrambled = r.groups.length !== asMade.length
        || r.groups.some((g, i) => !g.stop && g.code !== asMade[i]?.code);
    }
    return { beads: r.beads.length, skipped, swallowed, scrambled };
  }
}

// -- Drawing: the tape ----------------------------------------------------------------

/**
 * The mRNA as a strip. o: { x, y, letters, pitch, w, h, sel, marks, size, tone }
 * tone[i] colours the little mark under a letter: '' none, 'edit' the letter the
 * learner changed, 'gone' a letter that is not there, 'new' one just inserted,
 * 'wrong' a letter read in the wrong frame.
 */
export function drawTape(ctx, c, o) {
  const pitch = o.pitch ?? 36, w = o.w ?? 31, h = o.h ?? 30;
  const x = o.x, y = o.y, n = o.letters.length;
  rr(ctx, x - 10, y - 9, (n - 1) * pitch + w + 20, h + 32, 11);
  ctx.fillStyle = mix(c.raised, c.bgDeep, 0.25);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < n; i++) {
    const lx = x + i * pitch;
    drawLetter(ctx, c, lx, y, w, h, o.letters[i], { size: o.size ?? 18 });
    const tone = (o.tone || [])[i];
    if (tone === 'skip') {
      ctx.save();
      rr(ctx, lx - 2, y - 2, w + 4, h + 4, 8);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.restore();
    } else if (tone === 'edit' || tone === 'new') {
      ctx.beginPath();
      ctx.arc(lx + w / 2, y + h + 8, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = tone === 'new' ? c.good : c.warning;
      ctx.fill();
    } else if (tone === 'wrong') {
      ctx.beginPath();
      ctx.arc(lx + w / 2, y + h + 8, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = c.bad;
      ctx.fill();
    }
    if (o.marks && o.marks[i]) {
      const mx = lx + w + (pitch - w) / 2;
      ctx.beginPath();
      ctx.arc(mx, y + h / 2, 5, 0, Math.PI * 2);
      ctx.fillStyle = c.warning;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(mx, y + h / 2, 2, 0, Math.PI * 2);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
    }
    if (i === o.sel) {
      ctx.beginPath();
      ctx.arc(lx + w / 2, y + h / 2, w * 0.72, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  return { pitch, w, h, y };
}

/** The bracket under each group of n letters, coloured by what it read. */
export function drawBrackets(ctx, c, o) {
  const pitch = o.pitch, w = o.w, n = o.n || 3, bad = o.bad || {};
  ctx.strokeStyle = alpha(c.accent, 0.9);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let g = 0; g * n < o.letters.length; g++) {
    const x0 = o.x + g * n * pitch - 3;
    const x1 = x0 + n * pitch - 3;
    const yb = o.y + o.h + 21;
    ctx.strokeStyle = alpha(bad[g] ? c.bad : c.accent, 0.95);
    ctx.beginPath();
    ctx.moveTo(x0, yb);
    ctx.lineTo(x0, yb - 5);
    ctx.lineTo(x1 - 4, yb - 5);
    ctx.arc(x1 - 4, yb, 4, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x0, yb);
    ctx.stroke();
  }
}

// -- Drawing: the ribosome ---------------------------------------------------------------

/**
 * The machine from yesterday: two subunits, three slots, and the codon it is on.
 * o: { x, y, w, h, codon, slot, bead, chainLen, t, face }
 */
export function drawRibosome(ctx, c, o) {
  const w = o.w ?? 176, h = o.h ?? 84;
  const x = o.x, y = o.y;
  const top = y - h / 2;
  const big = mix(c.s5, c.bgSurface, 0.18);
  const small = mix(c.s1, c.bgSurface, 0.3);
  // the large subunit: the joining part
  rr(ctx, x - w / 2 + 8, top + 5, w - 16, 40, 16);
  ctx.fillStyle = darken(big, 0.35);
  ctx.fill();
  rr(ctx, x - w / 2 + 8, top, w - 16, 40, 16);
  ctx.fillStyle = big;
  ctx.fill();
  rr(ctx, x - w / 2 + 16, top + 4, w - 60, 9, 4.5);
  ctx.fillStyle = alpha(lighten(big, 0.5), 0.8);
  ctx.fill();
  // the small subunit: the checker, three slots
  const sy = top + 34;
  rr(ctx, x - w / 2 + 4, sy + 5, w - 8, h - 40, 14);
  ctx.fillStyle = darken(small, 0.35);
  ctx.fill();
  rr(ctx, x - w / 2 + 4, sy, w - 8, h - 40, 14);
  ctx.fillStyle = small;
  ctx.fill();
  const slotY = sy + 8;
  for (let s = -1; s <= 1; s++) {
    const sx = x + s * 58 - 24;
    rr(ctx, sx, slotY, 48, 26, 8);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.4);
    ctx.fill();
    rr(ctx, sx + 2, slotY + 2, 44, 22, 7);
    ctx.fillStyle = mix(c.bgSurface, c.labelMuted, 0.12);
    ctx.fill();
  }
  // the codon in the right-hand slot, the one being checked
  if (o.codon) {
    for (let k = 0; k < 3; k++) {
      drawLetter(ctx, c, x + 58 - 21 + k * 15, slotY + 3, 13, 20, o.codon[k], { size: 14, gloss: false });
    }
  }
  // the bead on the hook of the middle tRNA
  if (o.bead) drawBeadChar(ctx, c, x, slotY + 12, 10, { t: o.t ?? 0, col: clsCol(c, o.bead), face: true });
  // a small face on the large subunit
  const blink = Math.sin((o.t ?? 0) * 1.4) > 0.97 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ellipse(ctx, x + s * 15 - 5, top + 22, 5, 5 * blink);
    ctx.fillStyle = c.label;
    ctx.fill();
    ellipse(ctx, x + s * 15 - 3.4, top + 22.5, 2.6, 2.6 * blink);
    ctx.fillStyle = darken(big, 0.7);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, top + 28, 6, o.face ? 0.1 * Math.PI : 0.15 * Math.PI, o.face ? 0.9 * Math.PI : 0.85 * Math.PI);
  ctx.strokeStyle = darken(big, 0.65);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// -- Drawing: chains and folds -----------------------------------------------------------

/**
 * A row of beads with their names. o: { x, y, pitch, r, chain, show, dim, ring,
 * stopCol, names }
 */
export function drawChainRow(ctx, c, o) {
  const pitch = o.pitch ?? 44, r = o.r ?? 14;
  const chain = o.chain || [];
  const n = Math.min(chain.length, o.show ?? chain.length);
  for (let i = 0; i < n; i++) {
    const b = chain[i];
    const bx = o.x + i * pitch, by = o.y;
    if (b.partial) {
      // what is left when the frame runs off the end: an empty dashed slot
      rr(ctx, bx + 1, by - 15, r * 2, 30, 8);
      ctx.save();
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.restore();
      ellipse(ctx, bx + r, by, 4, 4);
      ctx.fillStyle = c.warning;
      ctx.fill();
      continue;
    }
    if (b.stop) {
      rr(ctx, bx - 2, by - 5, 26, 10, 5);
      ctx.fillStyle = darken(c.bad, 0.3);
      ctx.fill();
      rr(ctx, bx - 2, by - 8, 26, 10, 5);
      ctx.fillStyle = c.bad;
      ctx.fill();
      rr(ctx, bx + 2, by - 13, 4, 18, 2);
      ctx.fillStyle = c.bad;
      ctx.fill();
      if (o.names !== false) {
        ctx.fillStyle = c.labelMuted;
        ctx.font = font(c, 800, 14);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('stop', bx + 11, by + 20);
      }
      continue;
    }
    const col = clsCol(c, b.cls);
    const body = o.dim ? mix(col, c.bgSurface, 0.42) : col;
    drawBeadChar(ctx, c, bx, by, r, {
      t: o.t ?? 0, ph: i * 1.3, col: body, face: true,
      charge: b.cls === 'plus' ? 1 : b.cls === 'minus' ? -1 : 0,
    });
    if (o.ring === i) {
      ctx.beginPath();
      ctx.arc(bx, by, r + 6, 0, Math.PI * 2);
      ctx.strokeStyle = c.warning;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (o.names !== false) {
      ctx.fillStyle = o.dim ? c.labelMuted : c.label;
      ctx.font = font(c, 800, 14);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.name, bx, by + r + 11);
    }
  }
}

/** Where bead i sits in the folded clump, relative to the clump's centre. */
export function foldPos(i, n) {
  if (n < 3) return { x: (i - (n - 1) / 2) * 26, y: 0, inside: false };
  if (i === 1) return { x: 0, y: 2, inside: true };
  const others = n - 1;
  const k = i === 0 ? 0 : i - 1;
  const a = -Math.PI / 2 + (k * 2 * Math.PI) / others;
  return { x: Math.cos(a) * 32, y: Math.sin(a) * 24, inside: false };
}

/** Where bead i drifts while the fold is still open: a wide flat snake. */
export function loosePos(i, n) {
  const span = n > 1 ? 72 : 0;
  return { x: -span / 2 + (span * i) / Math.max(1, n - 1), y: 9 * Math.sin(i * 0.9) };
}

/** The little molecule the pocket fits, drawn from five discs. */
function pocketMol(ctx, c, x, y, r, t) {
  const wob = Math.sin(t * 2) * 0.6;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    ctx.beginPath();
    ctx.arc(px, py + 1.6, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(c.broth, 0.3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = c.broth;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y + wob, r * 0.9, 0, Math.PI * 2);
  ctx.strokeStyle = alpha(c.broth, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
}

/**
 * The fold-it grid from IV.5, small: the chain's beads packed into a clump with
 * the one inside bead drawn sunk behind the rest, and the pocket beside it.
 * o: { x, y, chain, k (0 open .. 1 folded), from (open positions), verdict, t, patch }
 */
export function drawMiniFold(ctx, c, o) {
  const chain = (o.chain || []).filter((b) => !b.stop);
  const n = chain.length;
  const k = o.k ?? 1;
  const verdict = o.verdict || { fold: 'made' };
  for (let i = n - 1; i >= 0; i--) {
    const b = chain[i];
    const fp = foldPos(i, n);
    const open = (o.from && o.from[i]) || { x: fp.x, y: fp.y };
    const e = outBack(k);
    const col = clsCol(c, b.cls);
    const broken = verdict.fold === 'broken';
    const body = broken ? mix(col, c.bgSurface, 0.35) : col;
    drawBeadChar(ctx, c, o.x + open.x + (fp.x - open.x) * e, o.y + open.y + (fp.y - open.y) * e,
      (fp.inside ? 10 : 13) * (0.8 + 0.2 * e), {
        t: o.t ?? 0, ph: i * 1.1, col: body, face: true, sunken: fp.inside,
        charge: b.cls === 'plus' ? 1 : b.cls === 'minus' ? -1 : 0,
      });
  }
  if (k > 0.6) {
    const px = o.x + 46, py = o.y - 4;
    ellipse(ctx, px, py, 13, 11);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.5);
    ctx.fill();
    pocketMol(ctx, c, px, py, 5.4, o.t ?? 0);
    if (verdict.fold === 'intact') drawMark(ctx, c, px + 15, py - 8, true, 7);
    if (verdict.fold === 'broken') drawMark(ctx, c, px + 15, py - 8, false, 7);
  }
  if (verdict.fold === 'intact' && o.patch >= 0 && k > 0.6) {
    const fp = foldPos(o.patch, n);
    ctx.beginPath();
    ctx.arc(o.x + fp.x + 17, o.y + fp.y - 4, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = c.s2;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(o.x + fp.x + 15, o.y + fp.y - 6, 2, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.s2, 0.55);
    ctx.fill();
  }
}

// -- The four kinds, as data (the DOM scene's cards) -------------------------------------

/** The four letters on their own theme tokens, as VI.3 drew them. */
export const LETTER_TOKEN = { A: 'var(--sim-series-1)', U: 'var(--sim-series-2)', G: 'var(--sim-series-3)', C: 'var(--sim-series-5)' };
/** The four bead personalities on their own theme tokens, as IV.5 drew them. */
export const BEAD_TOKEN = { oily: 'var(--sim-series-2)', polar: 'var(--sim-series-3)', plus: 'var(--sim-series-6)', minus: 'var(--sim-series-1)' };

/** Mini tape: before on the left, after on the right, with an arrow between. */
export function tapeSvg(before, after, o = {}) {
  const cell = o.cell ?? 19, gap = 3, h = 23;
  const w = (before.length + after.length) * (cell + gap) + 24;
  const tile = (ch, x) => {
    const col = LETTER_TOKEN[ch] || 'var(--sim-label-muted)';
    return `<g><rect class="te-tile" x="${x}" y="1" width="${cell}" height="${h}" rx="5" style="fill:${col}"/>`
      + `<text class="te-letter" x="${x + cell / 2}" y="${h / 2 + 1}">${ch}</text></g>`;
  };
  let s = `<svg class="te-tape" width="${w}" height="${h + 2}" viewBox="0 0 ${w} ${h + 2}" aria-hidden="true">`;
  before.split('').forEach((ch, k) => { s += tile(ch, k * (cell + gap)); });
  s += `<path class="te-arrow" d="M${before.length * (cell + gap) + 2} ${h / 2} h 10 m -4 -4 l 4 4 l -4 4" />`;
  after.split('').forEach((ch, k) => { s += tile(ch, before.length * (cell + gap) + 24 + k * (cell + gap)); });
  return `${s}</svg>`;
}

/** Mini chain: the chain as made on top, the chain after the change below.
 *  Each bead carries its one-letter code, because the mini chain is coloured by
 *  bead class, not identity: without the letter the frameshift card's two rows
 *  come out the same two colours and the change the card exists to show is
 *  invisible. */
export function chainSvg(before, after) {
  const r = 10, step = 25, x0 = 80;
  const w = x0 + Math.max(before.length, after.length) * step + 6;
  const row = (list, y, dim) => list.map((b, k) => {
    const x = x0 + k * step;
    if (b === 'stop') {
      return `<g><rect class="te-stop" x="${x}" y="${y - 3}" width="${r * 2}" height="6" rx="3"/>`
        + `<rect class="te-stop" x="${x + 4}" y="${y - 9}" width="4" height="18" rx="2"/></g>`;
    }
    const cls = AA[b] ? AA[b].cls : 'none';
    return `<g class="te-bead${dim ? ' te-bead--dim' : ''}" style="fill:${BEAD_TOKEN[cls] || 'var(--sim-label-muted)'}">`
      + `<circle cx="${x + r}" cy="${y}" r="${r}"/>`
      + `<circle class="te-eye" cx="${x + r - 3}" cy="${y - 5}" r="1.7"/>`
      + `<circle class="te-eye" cx="${x + r + 3}" cy="${y - 5}" r="1.7"/>`
      + `<text class="te-aa" x="${x + r}" y="${y + 3.5}">${b}</text></g>`;
  }).join('');
  const label = (txt, y) => `<text class="te-row-label" x="4" y="${y + 5}">${txt}</text>`;
  return `<svg class="te-chain" width="${w}" height="${r * 4 + 6}" viewBox="0 0 ${w} ${r * 4 + 6}" aria-hidden="true">`
    + label('as made', r + 2) + label('after', r * 3)
    + row(before, r + 2, true) + row(after, r * 3, false) + '</svg>';
}

/** The four cards the explain slide needs, each with its own worked example. */
export const KIND_CARDS = [
  {
    id: 'silent', col: 'var(--sim-good)', tape: ['GCU', 'GCC'],
    beads: [['A'], ['A']], tag: 'same bead', sub: 'most third letters',
  },
  {
    id: 'missense', col: 'var(--sim-series-4)', tape: ['GCU', 'CAU'],
    beads: [['A'], ['H']], tag: 'one bead swapped', sub: 'depends where it sits',
  },
  {
    id: 'nonsense', col: 'var(--sim-bad)', tape: ['UAC', 'UAA'],
    beads: [['Y'], ['stop']], tag: 'the chain ends early', sub: 'UAA is one stop',
  },
  {
    id: 'frameshift', col: 'var(--sim-warning)', tape: ['GCUUAC', 'CUUACG'],
    beads: [['A', 'Y'], ['L', 'T']], tag: 'all after it wrong', sub: 'one letter out',
  },
];
