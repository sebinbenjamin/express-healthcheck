import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The budget and its exceptions are in AGENTS.md, section "Comments".
const MAX_LINES = 3;
const root = fileURLToPath(new URL('..', import.meta.url));

const isComment = (line) => /^\s*(\/\/|\/\*|\*)/.test(line);

// Returns the 1-based line where each over-long comment block starts.
function longBlocks(text) {
  const starts = [];
  let run = 0;
  text.split('\n').forEach((line, i) => {
    run = isComment(line) ? run + 1 : 0;
    if (run === MAX_LINES + 1) starts.push(i + 1 - MAX_LINES);
  });
  return starts;
}

test('the check flags a block over the limit and passes one at the limit', () => {
  const atLimit = ['// a', '// b', '// c', 'code();'].join('\n');
  const over = ['code();', '// a', '// b', '// c', '// d', 'code();'].join('\n');

  assert.deepEqual(longBlocks(atLimit), []);
  assert.deepEqual(longBlocks(over), [2]);
});

test(`no comment block in src or test is longer than ${MAX_LINES} lines`, () => {
  const found = [];
  for (const dir of ['src', 'test']) {
    for (const name of readdirSync(join(root, dir), { recursive: true })) {
      if (!name.endsWith('.js')) continue;
      const file = `${dir}/${name.replaceAll('\\', '/')}`;
      for (const line of longBlocks(readFileSync(join(root, file), 'utf8'))) {
        found.push(`${file}:${line}`);
      }
    }
  }

  assert.deepEqual(found, []);
});
