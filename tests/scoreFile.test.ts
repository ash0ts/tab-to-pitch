import * as alphaTab from '@coderline/alphatab';
import { describe, expect, it } from 'vitest';
import { adaptScore, hashSource, parseScoreBytes } from '../src/engine/adapter';
import { scoreFileError, scoreSizeError } from '../src/player/scoreFile';
import { measurePlaybackRange } from '../src/player/timeline';

describe('local Guitar Pro import', () => {
  it('bounds the file before parsing, including saved bytes', () => {
    const limit = 20 * 1024 * 1024;
    for (const suffix of ['gp', 'GP3', 'gp4', 'gp5', 'gPx'])
      expect(scoreFileError({ name: `demo.${suffix}`, size: limit })).toBeNull();
    expect(scoreFileError({ name: 'demo.gp.zip', size: 5 })).toMatch(/Guitar Pro/);
    expect(scoreSizeError(0)).toMatch(/empty/);
    expect(scoreSizeError(limit + 1)).toMatch(/20 MiB/);
  });

  it('keeps simultaneous voices, Drop D tuning and the written section boundaries through GP7', async () => {
    // Original two-voice exercise, CC0-1.0. The first bar is an unmarked lead-in.
    const score = alphaTab.importer.ScoreLoader.loadAlphaTex(String.raw`\tempo 90
      \track "Guitar" \instrument 25 \tuning E4 B3 G3 D3 A2 D2
      . 0.6.1 | \section "Theme" 2.6.1 | \section "Theme" 3.6.1 | 4.6.1
      \voice 0.1.1 | 2.1.1 | 3.1.1 | 4.1.1`);
    const bytes = new alphaTab.exporter.Gp7Exporter().export(score, new alphaTab.Settings());
    const doc = adaptScore(parseScoreBytes(bytes), await hashSource(bytes));
    expect(doc.sections).toEqual([
      { name: 'Theme', firstBar: 1, lastBar: 1 },
      { name: 'Theme', firstBar: 2, lastBar: 3 },
    ]);
    const track = doc.tracks[0]!;
    expect(track.tuningMidi).toEqual([64, 59, 55, 50, 45, 38]);
    expect(track.notes).toHaveLength(8);
    expect(
      track.notes
        .slice(4, 6)
        .map((n) => [
          n.voiceIndex,
          n.onsetTicks,
          n.durationTicks,
          n.soundingMidi,
          n.position?.string,
        ]),
    ).toEqual([
      [0, 7680, 3840, 41, 6],
      [1, 7680, 3840, 67, 1],
    ]);
    expect(measurePlaybackRange(doc, 2, 3)).toEqual({ startTick: 7680, endTick: 15360 });
    expect(doc.measures[2]).toMatchObject({ tempoBpm: 90, meter: [4, 4] });
    expect(adaptScore(parseScoreBytes(bytes), await hashSource(bytes))).toEqual(doc);
  });

  it('sustains the remaining drum when a two-note chord narrows in GP7', () => {
    // Original CC0 rhythm. The hi-hat stops and only the snare continues.
    const score = alphaTab.importer.ScoreLoader.loadAlphaTex(String.raw`\track "Kit"
      \instrument percussion \articulation defaults \staff {score}
      . :8 (42 38) :8 38{t} :2 r :4 r`);
    const bytes = new alphaTab.exporter.Gp7Exporter().export(score, new alphaTab.Settings());
    const track = adaptScore(parseScoreBytes(bytes), 'kit').tracks[0]!;
    expect(track.notes.map((n) => n.durationTicks)).toEqual([480, 960, 480]);
    expect(track.notes[2]!.effects.tieOriginId).toBe(track.notes[1]!.id);
    expect(track.notes.every((n) => !n.eligible)).toBe(true);
  });

  it('uses the rehearsal marker when the section text is blank and ignores empty markers', () => {
    const score = alphaTab.importer.ScoreLoader.loadAlphaTex('. 0.6.1 | 1.6.1');
    score.masterBars[0]!.section = Object.assign(new alphaTab.model.Section(), {
      text: '  ',
      marker: ' A ',
    });
    score.masterBars[1]!.section = Object.assign(new alphaTab.model.Section(), {
      text: '  ',
      marker: ' ',
    });
    expect(adaptScore(score, 'study').sections).toEqual([{ name: 'A', firstBar: 0, lastBar: 1 }]);
  });
});
