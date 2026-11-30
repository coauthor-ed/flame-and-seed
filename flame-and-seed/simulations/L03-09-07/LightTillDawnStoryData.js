/**
 * LightTillDawnStoryData - the twelve Light Till Dawn cutscenes as data (design section 11).
 * Played by LightTillDawnStory.js as short animated films (LightTillDawnFilms.js: one film per cut,
 * the lesson-opener style); fin-in is the ghost replay (LightTillDawnFinale.js).
 *
 * A cutscene: { id, title, clock, lines }.
 * A line: { id, kind: 'cap' | 'say' | 'think', who, text, hold? }. Shown as a subtitle under the
 *   film (speaker name in its own colour), never as a bubble. hold = extra seconds on that line.
 *   Fills: {v} {ma} {job} {heat} {left} {eff} {st} {njob} {nheat}; FILLS holds the design numbers
 *   when there is no record. Pace: max(2.5 s, 0.35 s per word) + hold.
 * Ids are stable (ltd-h1-in-3): a later narration pass keys audio on them.
 */

/** Design section 12 numbers (fallbacks when a learner has no record yet). */
export const FILLS = {
  v: '2.85', ma: '7', job: '80%', heat: '20%', left: '10%', eff: '10', st: '6', njob: '85%', nheat: '15%',
};

const say = (id, who, text, o = {}) => ({ id, kind: 'say', who, text, ...o });
const think = (id, who, text) => ({ id, kind: 'think', who, text });
const cap = (id, text, o = {}) => ({ id, kind: 'cap', who: null, text, ...o });

export const STORY = {
  'h1-in': { id: 'h1-in', title: 'The lights go out', clock: '8 PM', lines: [
    cap('ltd-h1-in-1', '8 PM. A monsoon storm. The power goes.'),
    say('ltd-h1-in-2', 'kabir', 'The power is gone. The inverter is dead too.'),
    say('ltd-h1-in-3', 'ajji', 'Then make your own light. The lab box is on the bench.'),
    say('ltd-h1-in-4', 'kabir', 'With lemons?'),
    say('ltd-h1-in-5', 'ajji', 'Lemons, plates, and your head.'),
  ] },
  'h1-out': { id: 'h1-out', title: 'A small light', clock: '8 PM', lines: [
    say('ltd-h1-out-1', 'kabir', 'Three jars in a row. It glows!'),
    say('ltd-h1-out-2', 'ajji', 'Your room is lit by a lemon. Write it down.'),
    say('ltd-h1-out-3', 'kabir', '{v} volts. One jar was not enough.'),
  ] },
  'h2-in': { id: 'h2-in', title: 'The storm warning', clock: '10 PM', lines: [
    cap('ltd-h2-in-1', 'From the verandah, Ajji’s radio crackles.'),
    say('ltd-h2-in-2', 'ajji', 'The storm warning comes at half past ten. My radio needs feeding.'),
    say('ltd-h2-in-3', 'kabir', 'My lantern can do it!'),
    say('ltd-h2-in-4', 'ajji', 'A lantern whispers. A radio shouts.'),
  ] },
  'h2-out': { id: 'h2-out', title: 'The warning', clock: '10 PM', lines: [
    say('ltd-h2-out-1', 'radio', '...heavy rain till morning...'),
    say('ltd-h2-out-2', 'ajji', 'Heard it all.'),
    say('ltd-h2-out-3', 'kabir', '{ma} milliamps. Bigger plates, more current.'),
  ] },
  'h3-in': { id: 'h3-in', title: 'Kabir has ideas', clock: 'Midnight', lines: [
    think('ltd-h3-in-1', 'kabir', 'Two jars for one job? One jar is simpler!'),
    say('ltd-h3-in-2', 'ajji', 'Kabir...'),
    say('ltd-h3-in-3', 'kabir', 'And a wire straight across is quicker!'),
  ] },
  'h3-out': { id: 'h3-out', title: 'Same zinc, no job', clock: 'Midnight', lines: [
    say('ltd-h3-out-1', 'kabir', 'It got hot and the radio went quiet.'),
    say('ltd-h3-out-2', 'ajji', 'The same zinc went. Nothing came to the radio.'),
    say('ltd-h3-out-3', 'kabir', 'To the job {job}. To heat {heat}.'),
  ] },
  'h4-in': { id: 'h4-in', title: 'Running down', clock: '2 AM', lines: [
    say('ltd-h4-in-1', 'kabir', 'My light is getting weaker.'),
    say('ltd-h4-in-2', 'ajji', 'Everything runs down to the bottom of its hill.'),
    say('ltd-h4-in-3', 'kabir', 'I have catalyst powder. And the stove!'),
  ] },
  'h4-out': { id: 'h4-out', title: 'Till four', clock: '2 AM', lines: [
    say('ltd-h4-out-1', 'kabir', 'It reached four, with {left} of the zinc left.'),
    say('ltd-h4-out-2', 'ajji', 'Hot jars finish fast. Like hot oil.'),
  ] },
  'h5-in': { id: 'h5-in', title: 'Uphill', clock: '4 AM', lines: [
    say('ltd-h5-in-1', 'kabir', 'I pedal, the jars fill up!'),
    say('ltd-h5-in-2', 'ajji', 'Laddoos in, light out. Count both.'),
  ] },
  'h5-out': { id: 'h5-out', title: 'Always less back', clock: '4 AM', lines: [
    say('ltd-h5-out-1', 'kabir', '{eff} laddoos in, only {st} stored.'),
    say('ltd-h5-out-2', 'ajji', 'Uphill always costs more. Ask my knees.'),
  ] },
  'fin-in': { id: 'fin-in', title: 'The night', clock: 'Dawn', replay: true, lines: [
    // the house timeline (LightTillDawnFinale.js FinaleReplay) fills the screen; Space/tap jumps to the freeze
    { id: 'ltd-fin-in-1', kind: 'cap', who: null, text: '', hold: 19 },
    cap('ltd-fin-in-2', 'Your bench, all night.', { hold: 1.5 }),
  ] },
  'fin-out': { id: 'fin-out', title: 'Dawn', clock: '6 AM', lines: [
    cap('ltd-fin-out-1', '6 AM. The rain has stopped. Kabir is asleep under his light.'),
    cap('ltd-fin-out-2', 'Ajji’s diya burned all night, just in case. Mostly heat, a little light.'),
    cap('ltd-fin-out-3', 'Your bench: {njob} to the jobs, {nheat} to heat.'),
    say('ltd-fin-out-4', 'ajji', 'The seed burns its sugar too. Does it keep two halves apart, and send the electrons the long way round?'),
  ] },
};

/** Menu order and short chip labels. */
export const STORY_ORDER = ['h1-in', 'h1-out', 'h2-in', 'h2-out', 'h3-in', 'h3-out', 'h4-in', 'h4-out', 'h5-in', 'h5-out', 'fin-in', 'fin-out'];
export const STORY_CHIP = {
  'h1-in': '8 PM in', 'h1-out': '8 PM out', 'h2-in': '10 PM in', 'h2-out': '10 PM out',
  'h3-in': 'Midnight in', 'h3-out': 'Midnight out', 'h4-in': '2 AM in', 'h4-out': '2 AM out',
  'h5-in': '4 AM in', 'h5-out': '4 AM out', 'fin-in': 'Dawn in', 'fin-out': 'Dawn out',
};
/** The in / out cut of hour n (1..5; 6 = the finale). */
export function cutFor(n, side) { return (n >= 6 ? 'fin' : 'h' + n) + '-' + side; }

/** Fill {key} from the run, else the design numbers. */
export function fillLine(text, fills = {}) {
  if (!text) return text;
  return text.replace(/\{(v|ma|job|heat|left|eff|st|njob|nheat)\}/g, (m, k) => {
    const v = fills[k];
    return String(v != null && v !== '' ? v : FILLS[k]);
  });
}

/** A fill as a number (percent strings to 0..1 when pct), else the design number. */
export function fillNum(key, fills = {}, pct = false) {
  const raw = fills[key] != null && fills[key] !== '' ? fills[key] : FILLS[key];
  let v = parseFloat(String(raw));
  if (!isFinite(v)) v = parseFloat(FILLS[key]);
  return pct ? Math.max(0, Math.min(1, v / 100)) : v;
}

/** Seconds a line stays up (design section 11 pace). */
export function lineDur(line, fills = {}) {
  const words = line.text ? fillLine(line.text, fills).trim().split(/\s+/).filter(Boolean).length : 0;
  return Math.max(2.5, 0.35 * words) + (line.hold || 0);
}
