import { importer } from '@coderline/alphatab';
import { formatPitch } from '../engine/exploration';
import {
  generateProgressionVariations,
  parseChordSymbol,
  type HarmonySpan,
} from '../engine/harmony';
import type { FretPosition } from '../engine/types';
import { STANDARD_TUNING } from '../engine/theory';
import { progressionStudy } from './demo';

/** Engine string 1 is the high E. Guitar charts start at the low E. */
export function chartStrings(shape: readonly FretPosition[]) {
  if (
    new Set(shape.map((n) => n.string)).size !== shape.length ||
    shape.some(
      ({ string, fret }) =>
        !Number.isInteger(string) ||
        !STANDARD_TUNING[string - 1] ||
        !Number.isInteger(fret) ||
        fret < 0,
    )
  ) {
    throw new Error('Each string needs one valid playing position or a mute.');
  }
  return [6, 5, 4, 3, 2, 1].map((string) => {
    const open = STANDARD_TUNING[string - 1]!;
    const fret = shape.find((note) => note.string === string)?.fret ?? null;
    return {
      string,
      fret,
      tuning: formatPitch(open, true),
      pitch: fret === null ? null : formatPitch(open + fret, true),
    };
  });
}

function checkedPosition(position: FretPosition, midi: number) {
  if (STANDARD_TUNING[position.string - 1]! + position.fret !== midi)
    throw new Error('The chart position does not produce the source pitch.');
  return position;
}

/** Only the authored four-bar lesson can be exported. No user score or player session. */
export function publicStudy(minFret = 5, maxFret = 9) {
  const { symbols, alphaTex } = progressionStudy();
  const score = importer.ScoreLoader.loadAlphaTex(alphaTex);
  const guitar = score.tracks[0]!.staves[0]!;
  const bass = score.tracks[1]!.staves[0]!;
  if (
    guitar.tuning.length !== STANDARD_TUNING.length ||
    guitar.tuning.some((pitch, i) => pitch !== STANDARD_TUNING[i])
  ) {
    throw new Error('The study requires a standard-tuned six-string guitar.');
  }
  const spans: HarmonySpan[] = symbols.map((symbol, index) => {
    const beat = guitar.bars[index]!.voices[0]!.beats[0]!;
    const startTick = score.masterBars[index]!.start;
    return {
      id: String(index),
      startTick,
      endTick: startTick + beat.playbackDuration,
      sourceNoteIds: beat.notes.map((note) => String(note.id)),
      chord: parseChordSymbol(symbol),
      confirmation: 'confirmed',
      source: 'manual',
    };
  });
  const path = generateProgressionVariations(spans, STANDARD_TUNING, 0, {
    minFret,
    maxFret,
    voiceCount: 4,
    maxPaths: 1,
    bass: 'preserve',
    omitFifth: false,
  }).variations[0];
  if (!path || path.events.length !== spans.length)
    throw new Error('No complete path in this region');
  return path.events.map(({ voicing, startTick, endTick }, i) => {
    const original = guitar.bars[i]!.voices[0]!.beats[0]!;
    const low = bass.bars[i]!.voices[0]!.beats[0]!;
    if (
      startTick !== spans[i]!.startTick ||
      endTick !== spans[i]!.endTick ||
      voicing.chord.symbol !== symbols[i] ||
      low.playbackDuration !== endTick - startTick ||
      low.notes[0]!.realValue % 12 !== voicing.chord.rootPitchClass
    )
      throw new Error('Variation changed the study');
    return {
      chord: voicing.chord.symbol,
      startTick,
      endTick,
      bass: formatPitch(low.notes[0]!.realValue, true),
      // alphaTab numbers the strings in the opposite direction to our engine.
      original: original.notes.map((n) =>
        checkedPosition(
          {
            string: guitar.tuning.length - n.string + 1,
            fret: n.fret,
          },
          n.realValue,
        ),
      ),
      moved: voicing.notes.map((n) => checkedPosition(n.position, n.midi)),
      omissions: voicing.omittedDegrees,
    };
  });
}
