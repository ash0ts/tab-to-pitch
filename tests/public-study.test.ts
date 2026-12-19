import { expect, test } from 'vitest';
import { importer } from '@coderline/alphatab';
import { diagram } from '../scripts/study-diagram';
import { formatPitch } from '../src/engine/exploration';
import { progressionStudy } from '../src/player/demo';
import { chartStrings, publicStudy } from '../src/player/publicStudy';
import { STANDARD_TUNING } from '../src/engine/theory';

test('four bars keep their chord tones, bass and rhythm through the position change', () => {
  const bars = publicStudy();
  expect(bars).toEqual(publicStudy());
  expect(bars.map((bar) => bar.chord)).toEqual(['Dm7', 'G7', 'Cmaj7', 'Am7']);
  expect(bars.map((bar) => bar.bass)).toEqual(['D2', 'G1', 'C2', 'A1']);
  const pitches = (shape: (typeof bars)[number]['original']) =>
    new Set(shape.map((n) => (STANDARD_TUNING[n.string - 1]! + n.fret) % 12));
  for (const [index, bar] of bars.entries()) {
    expect([bar.startTick, bar.endTick]).toEqual([3840 * index, 3840 * (index + 1)]);
    expect(bar.omissions).toEqual([]);
    expect(pitches(bar.moved)).toEqual(pitches(bar.original));
    expect(bar.moved.every((n) => n.fret >= 5 && n.fret <= 9)).toBe(true);
  }
  expect(() => publicStudy(24, 24)).toThrow(/No complete path/);
});

test('every column follows the real pitch on the low E through high E strings', () => {
  const bars = publicStudy();
  const source = importer.ScoreLoader.loadAlphaTex(progressionStudy().alphaTex).tracks[0]!
    .staves[0]!;
  const examples = [
    ['× × 0 2 1 1', '× 5 × 5 6 5', 'D3 A3 C4 F4', 'D3 C4 F4 A4'],
    ['3 2 0 0 0 1', '× × 5 7 6 7', 'G2 B2 D3 G3 B3 F4', 'G3 D4 F4 B4'],
    ['× 3 2 0 0 0', '8 × × 9 8 7', 'C3 E3 G3 B3 E4', 'C3 E4 G4 B4'],
    ['× 0 2 0 1 0', '5 × × 9 8 8', 'A2 E3 G3 C4 E4', 'A2 E4 G4 C5'],
  ];
  bars.forEach((bar, i) => {
    const [original, moved, originalPitches, movedPitches] = examples[i]!;
    const strings = chartStrings(bar.original);
    expect(strings.map((s) => s.tuning)).toEqual(['E2', 'A2', 'D3', 'G3', 'B3', 'E4']);
    // alphaTab string 1 is the leftmost column. It must sound exactly as imported.
    for (const note of source.bars[i]!.voices[0]!.beats[0]!.notes) {
      expect(strings[note.string - 1]).toMatchObject({
        fret: note.fret,
        pitch: formatPitch(note.realValue, true),
      });
    }
    for (const [notes, frets, pitches] of [
      [strings, original, originalPitches],
      [chartStrings(bar.moved), moved, movedPitches],
    ] as const) {
      expect(notes.map((s) => s.fret ?? '×').join(' ')).toEqual(frets);
      expect(
        notes
          .map((s) => s.pitch)
          .filter(Boolean)
          .join(' '),
      ).toEqual(pitches);
    }
  });
});

test('rejects impossible diagrams instead of silently dropping a note', () => {
  const note = { string: 1, fret: 5 };
  expect(() => chartStrings([note, note])).toThrow(/valid playing position/);
  expect(() => chartStrings([{ ...note, string: 7 }])).toThrow(/valid playing position/);
  expect(() => chartStrings([{ ...note, fret: -1 }])).toThrow(/valid playing position/);
  expect(() => diagram([note], 6)).toThrow(/outside this diagram/);
});
