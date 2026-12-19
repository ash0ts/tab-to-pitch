import { ArrowRight, Repeat2 } from 'lucide-react';
import type { ScoreDocument } from '../engine/types';
import { useWorkspace } from '../store';

export function PassageLoop({ score }: { score: ScoreDocument }) {
  const { loopStart, loopEnd, looping, setLoop } = useWorkspace();
  const sections = score.sections ?? [];
  const selected =
    looping && sections.find((s) => s.firstBar === loopStart && s.lastBar === loopEnd);
  const bars = score.measures.map(({ index }) => (
    <option key={index} value={index}>
      Bar {index + 1}
    </option>
  ));
  return (
    <div className="phrase-controls">
      {sections.length ? (
        <label className="phrase-section">
          Loop a section
          <select
            value={selected ? selected.firstBar : ''}
            onChange={(event) => {
              const choice = sections.find((s) => String(s.firstBar) === event.target.value);
              if (choice) setLoop(choice.firstBar, choice.lastBar, true);
            }}
          >
            <option disabled value="">
              {looping ? 'Custom range' : 'Choose a section'}
            </option>
            {sections.map(({ name, firstBar, lastBar }) => (
              <option key={firstBar} value={firstBar}>
                {firstBar === lastBar
                  ? `Bar ${firstBar + 1}`
                  : `Bars ${firstBar + 1}–${lastBar + 1}`}{' '}
                · {name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <div className="phrase-title">
          <Repeat2 size={17} />
          <strong>A little at a time</strong>
          <span>Loop your passage</span>
        </div>
      )}
      <div className="phrase-range">
        <label>
          From
          <select
            aria-label="Loop start bar"
            value={loopStart}
            onChange={(e) => {
              const next = Number(e.target.value);
              setLoop(next, Math.max(next, loopEnd), looping);
            }}
          >
            {bars}
          </select>
        </label>
        <ArrowRight size={14} />
        <label>
          To
          <select
            aria-label="Loop end bar"
            value={loopEnd}
            onChange={(e) => {
              const next = Number(e.target.value);
              setLoop(Math.min(next, loopStart), next, looping);
            }}
          >
            {bars}
          </select>
        </label>
        <button
          className={`loop-toggle ${looping ? 'active' : ''}`}
          aria-pressed={looping}
          onClick={() => setLoop(loopStart, loopEnd, !looping)}
        >
          <Repeat2 size={16} />
          {looping ? 'Loop on' : 'Loop off'}
        </button>
      </div>
    </div>
  );
}
