import { chartStrings } from '../src/player/publicStudy';
import type { FretPosition } from '../src/engine/types';

const top = 60;
const spacing = 34;
const left = 39;
const right = left + spacing * 5;
const bottom = top + spacing * 5;

// The only inputs are the original CC0 score and its locally generated voicings.
export function diagram(positions: readonly FretPosition[], firstFret: number) {
  const strings = chartStrings(positions);
  const description = strings
    .map(({ string, tuning, fret, pitch }) => {
      const action = fret === null ? 'skip' : fret === 0 ? 'open' : `fret ${fret}, ${pitch}`;
      return `String ${string}, ${tuning}, ${action}`;
    })
    .join('. ');
  const wires = Array.from({ length: 6 }, (_, index) => {
    const y = top + index * spacing;
    const nut = firstFret === 1 && index === 0;
    return `<line x1="${left}" x2="${right}" y1="${y}" y2="${y}" class="${nut ? 'nut' : 'wire'}" />
      ${index < 5 ? `<text x="14" y="${y + spacing / 2 + 5}">${firstFret + index}</text>` : ''}`;
  });
  const columns = strings.map(({ string, fret, tuning, pitch }, index) => {
    const x = left + index * spacing;
    let mark: string;
    if (fret === null) mark = '<text class="mute" y="47">×</text>';
    else if (!fret) mark = '<circle class="open" cy="40" r="7" />';
    else {
      if (fret < firstFret || fret >= firstFret + 5)
        throw new Error('Fret is outside this diagram.');
      const y = top + (fret - firstFret + 0.5) * spacing;
      mark = `<circle class="finger" cy="${y}" r="13"/><text class="pitch" y="${y + 5}">${pitch!.slice(0, -1)}</text>`;
    }
    return `<g transform="translate(${x} 0)" data-string="${string}" data-fret="${fret ?? 'mute'}" data-pitch="${pitch ?? ''}">
      <text y="18">${tuning}</text><line y1="${top}" y2="${bottom}" stroke-width="${1 + (string - 1) * 0.32}"/>
      ${mark}</g>`;
  });
  return `<div class="diagram"><svg viewBox="0 0 238 236" role="img" aria-label="${description}." focusable="false">
      ${wires.join('')}${columns.join('')}
    </svg>
    <b>${strings.map(({ fret }) => `<span>${fret ?? '×'}</span>`).join(' ')}</b></div>`;
}
