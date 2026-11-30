/**
 * LedgerScene (preset: note-boiled) - the same notebook page as LedgerScene-note,
 * but the pen starts in the **Boiled seed** column. See LedgerScene-note-live.js
 * for why the column is a preset rather than an argument.
 *
 * Used by blk-l04-05-04-s07, whose slide reads "Ajji writes under Boiled seed:
 * every protein unfolded; every cutter and machine tangled; same atoms; no
 * shapes", then adds the other two columns as prose of its own.
 *
 * DomSimulation: a ruled page, CSS-drawn ink, via shared/LedgerKit.js
 * (LedgerSceneNote extends DomSimulation).
 */
import { LedgerSceneNote } from './LedgerScene-note.js';

/** One step per beat, all steps alike - the same shape the parent uses, and for
 *  the same reason: onBeatChange pins the column, so the list a beat walks is
 *  identical whatever the slide's beat count is. */
const steps = (n) => Array.from({ length: n }, () => [{ idx: 0, dwellMs: null }]);

export class LedgerSceneNoteBoiled extends LedgerSceneNote {
  /**
   * A DECLARATION, not something the runtime reads. DomSimulation extends
   * SimulationBase (not SimScene) and its step chain is BEAT_STEP_MAP only -
   * `BEAT_MAPS` is consumed solely by SimScene.js and GeoScene.js, the canvas
   * bases. So on this engine nothing here executes; it states, for a reader and
   * for check-scene's beat check, that this preset's step list is one step per
   * beat with every step the same, for every beat count a slide may mount it at.
   * The one attaching slide today (blk-l04-05-04-s07) uses 7 beats; 1-8 is
   * declared so a future slide with another count needs no edit here.
   */
  static BEAT_MAPS = {
    1: steps(1), 2: steps(2), 3: steps(3), 4: steps(4),
    5: steps(5), 6: steps(6), 7: steps(7), 8: steps(8),
  };

  static ARIA_LABEL =
    'Ajji\'s notebook, open at the page with its three columns: Flame, Live seed, Boiled seed. Her pen is in ' +
    'the Boiled seed column, writing a line. What she writes is on the slide.';

  onBeatChange(beatIndex) {
    super.onBeatChange(2);
  }
}
