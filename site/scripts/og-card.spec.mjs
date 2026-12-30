import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderCard } from './og-card.mjs';

const dimensions = (png) => ({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) });

const job = { title: 'Release notes', description: 'What changed.', path: '/changelog/' };

test('a card renders as a 1200x630 PNG', async () => {
  const png = await renderCard(job);

  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.deepEqual(dimensions(png), { width: 1200, height: 630 });
});

test('the title and description are drawn into the image', async () => {
  const base = await renderCard(job);

  assert.notDeepEqual(await renderCard({ ...job, title: 'Something else' }), base);
  assert.notDeepEqual(await renderCard({ ...job, description: undefined }), base);
});

test('long titles still render at full size', async () => {
  for (const length of [41, 81]) {
    const png = await renderCard({ ...job, title: 'word '.repeat(20).slice(0, length) });

    assert.deepEqual(dimensions(png), { width: 1200, height: 630 });
  }
});
