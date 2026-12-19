import { mkdirSync, writeFileSync } from 'node:fs';
import { formatPitch } from '../src/engine/exploration';
import { STANDARD_TUNING } from '../src/engine/theory';
import { publicStudy } from '../src/player/publicStudy';
import { diagram } from './study-diagram';

const first = 5;
const last = first + 4;
const bars = publicStudy(first, last);
function chart(shape: 'original' | 'moved') {
  return bars
    .map((bar, index) => {
      const top = Math.max(...bar[shape].map((n) => STANDARD_TUNING[n.string - 1]! + n.fret));
      const omitted = shape === 'moved' ? bar.omissions : [];
      return `<section aria-labelledby="${shape}-${index}">
        <header><h2 id="${shape}-${index}">${bar.chord}</h2><span>Bar 0${index + 1}</span></header>
        ${diagram(bar[shape], shape === 'original' ? 1 : first)}
        <p class="voices"><span>Top <strong>${formatPitch(top, true)}</strong></span>
          <span>Bass <strong>${bar.bass}</strong></span></p>
        ${omitted.length ? `<p>Omitted degrees ${omitted.join(', ')}</p>` : ''}
      </section>`;
    })
    .join('');
}
mkdirSync('dist/study', { recursive: true });
writeFileSync(
  'dist/study/index.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TabToPitch · One progression, many places</title>
<style>
:root{--ink:#243b34;--green:#174b40;--line:#ccd2c5;--paper:#fffef9;--lime:#d5e7a7}
*{box-sizing:border-box}
body{margin:0;background:#f3f3ec;color:var(--ink);font:1rem/1.5 system-ui,sans-serif}
main{width:min(93%,71rem);margin:clamp(1rem,2.5vw,2rem) auto}
header,.meta,.guide,footer{display:flex;align-items:center;justify-content:space-between;gap:.5rem 1.5rem;flex-wrap:wrap}
.meta{padding-bottom:1rem;border-bottom:1px solid var(--green);font-weight:700}
.meta span,header span,footer{font:600 .8rem/1.5 ui-monospace,monospace;letter-spacing:.04em}
h1,h2{font:normal clamp(2.2rem,5vw,4rem)/1.1 Georgia,serif;letter-spacing:-.035em;color:var(--green);margin:1.4rem 0 .6rem}
p{margin:0}h2{font-size:2.35rem;margin:0}
fieldset{padding:0;margin:1.05rem 0 1rem;border:0;min-width:0}
legend{margin:0 0 .5rem;padding:0;font-weight:600}
label{display:inline-flex;align-items:center;padding:.6rem .95rem .6rem 2.15rem;min-height:44px;border:1px solid var(--green);border-radius:2rem;font-weight:600;cursor:pointer}
input{width:1rem;height:1rem;margin:0 -1.75rem 0 .75rem;position:relative;vertical-align:middle;accent-color:var(--green)}
input:checked+label{background:var(--lime)}
input:focus-visible+label{outline:3px solid #995321;outline-offset:3px}
article{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;margin-top:.8rem;background:var(--line);border:1px solid var(--line);border-top:4px solid var(--green)}
#original:checked~.moved,#moved:checked~.original{display:none}
section{background:var(--paper);padding:clamp(.75rem,1.4vw,1.25rem)}
header{gap:.25rem}header span{color:#526d60;text-transform:uppercase}
.diagram{max-width:16rem;margin:.85rem auto 0}
svg{display:block;width:100%;margin:0 auto .4rem;font:600 14px ui-monospace,monospace;text-anchor:middle;fill:var(--ink)}
line{stroke:#64766b}.wire{stroke:#9ca99e;stroke-width:1.5}.nut{stroke:var(--green);stroke-width:5}
.mute{font-size:24px;font-weight:500}.open{fill:none;stroke:var(--green);stroke-width:2.5}
.finger{fill:var(--green)}.pitch{fill:white;font-size:15px}
/* Center the six fallback numbers beneath the corresponding string wires. */
b{display:grid;grid-template-columns:repeat(6,1fr);margin:0 calc(100% * 12 / 238) 0 calc(100% * 22 / 238);text-align:center;font:600 1.12rem/1.7 ui-monospace,monospace}
section p{padding-top:.6rem;margin-top:.6rem;border-top:1px solid var(--line);text-align:center}
.voices{display:flex;justify-content:space-around;gap:.25rem}
.guide{font-size:.94rem;justify-content:flex-start;gap:.35rem 1.15rem;margin-top:.55rem}
.guide span{white-space:nowrap}.guide strong{margin-right:.25rem}
footer{margin-top:1.6rem;border-top:1px solid var(--line);padding-top:.85rem;color:#496157}
@media(max-width:59rem){article{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:29rem){article{grid-template-columns:1fr}main{width:91%}label{font-size:.94rem;padding-right:.75rem}}
@media print{body,section{background:white}main{margin:0;width:100%}article{grid-template-columns:repeat(4,1fr)}section{break-inside:avoid}svg{print-color-adjust:exact}}
</style>
<main>
<div class="meta">TabToPitch <span>C MAJOR · 4/4 · 84 BPM</span></div>
<h1>One progression, many places</h1>
<p>Play one chord per bar. Follow the highest note as you switch positions. The bass line stays the same.</p>
<fieldset><legend>Guitar position</legend>
<input id="original" type="radio" name="shape" checked><label for="original">Original</label>
<input id="moved" type="radio" name="shape"><label for="moved">Frets ${first}–${last}</label>
<div class="guide"><span>Read from low E to high E.</span><span><strong>●</strong> Fretted note</span><span><strong>○</strong> Play open (0)</span><span><strong>×</strong> Skip string</span></div>
<article class="original" aria-label="Original guitar shapes">${chart('original')}</article>
<article class="moved" aria-label="Guitar shapes on frets ${first} to ${last}">${chart('moved')}</article>
</fieldset>

<footer><span>TabToPitch · Original study · CC0 1.0</span><span>Standard tuning</span></footer>
</main></html>`,
);
