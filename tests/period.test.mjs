import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

const src = fs.readFileSync(new URL('../src/utils/period.ts', import.meta.url), 'utf8');
const js = src.replace('(text: string): boolean', '(text)');
const { isPeriodEnded } = await import(`data:text/javascript,${encodeURIComponent(js)}`);

test('isPeriodEnded', () => {
  assert.equal(isPeriodEnded('28/10–03/11/2024'), true);
  assert.equal(isPeriodEnded('01/01–07/01/2999'), false);
  assert.equal(isPeriodEnded('No files loaded'), false);
});
