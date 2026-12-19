import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const original = ['× × 0 2 1 1', '3 2 0 0 0 1', '× 3 2 0 0 0', '× 0 2 0 1 0'];
const moved = ['× 5 × 5 6 5', '× × 5 7 6 7', '8 × × 9 8 7', '5 × × 9 8 8'];

for (const width of [320, 760, 1280]) {
  test(`the exported CC0 study works offline without scripts at ${width}px`, async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (request) => requests.push(new URL(request.url()).protocol));
    await page.setViewportSize({ width, height: 900 });
    await page.goto(pathToFileURL(resolve('dist/study/index.html')).href);
    await expect(page.locator('script, audio, iframe')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'One progression, many places',
    );
    const study = page.getByRole('article');
    await expect(study).toHaveCount(1);
    await page.getByRole('radio', { name: 'Original' }).focus();
    for (const [frets, first] of [
      [original, 1],
      [moved, 5],
    ] as const) {
      if (first === 5) await page.keyboard.press('ArrowRight');
      await expect(study.locator('b')).toHaveText([...frets]);
      await expect(study.getByRole('heading')).toHaveText(['Dm7', 'G7', 'Cmaj7', 'Am7']);
      await expect(study.locator('.voices span:first-child strong')).toHaveText(
        first === 1 ? ['F4', 'F4', 'E4', 'E4'] : ['A4', 'B4', 'B4', 'C5'],
      );
      await expect(study.locator('.voices span:last-child strong')).toHaveText([
        'D2',
        'G1',
        'C2',
        'A1',
      ]);
      await expect(study.getByRole('img', { name: /String 6, E2, .*String 1, E4,/ })).toHaveCount(
        4,
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      const plots = await study.locator('.diagram').evaluateAll((charts) =>
        charts.map((chart) => {
          const numbers = chart.querySelectorAll('b span');
          return [...chart.querySelectorAll<SVGGElement>('g[data-string]')].map((group, i) => {
            const string = group.querySelector('line')!.getBoundingClientRect();
            const text = numbers[i]!.getBoundingClientRect();
            const dot = group.querySelector('circle.finger');
            return {
              column: group.dataset.string,
              aligned: Math.abs(string.x - (text.x + text.width / 2)) < 1,
              y: dot?.getAttribute('cy'),
              open: !!group.querySelector('.open'),
              muted: !!group.querySelector('.mute'),
            };
          });
        }),
      );
      plots.forEach((plot, bar) => {
        expect(plot).toHaveLength(6);
        const row = frets[bar]!.split(' ');
        plot.forEach((point, index) => {
          const n = row[index]!;
          expect(point).toEqual({
            column: String(6 - index),
            aligned: true,
            y: n === '×' || n === '0' ? undefined : String(60 + (Number(n) - first + 0.5) * 34),
            open: n === '0',
            muted: n === '×',
          });
        });
      });
    }
    await page.keyboard.press('ArrowLeft');
    await expect(study.locator('b')).toHaveText(original);
    expect(requests).toEqual(['file:']);
  });
}
