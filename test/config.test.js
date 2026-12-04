import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';

test('defaults apply when the environment is empty', () => {
  assert.deepEqual(loadConfig({}), {
    port: 3000,
    drainMs: 5000,
  });
});

test('an empty value counts as unset', () => {
  assert.equal(loadConfig({ PORT: '' }).port, 3000);
});

test('values are read from the environment', () => {
  const config = loadConfig({
    PORT: '0',
    SHUTDOWN_DELAY_MS: '250',
  });

  assert.deepEqual(config, {
    port: 0,
    drainMs: 250,
  });
});

test('a value that is not a whole number of 0 or more stops startup', () => {
  for (const [name, value] of [
    ['PORT', 'not-a-port'],
    ['PORT', '-1'],
    ['SHUTDOWN_DELAY_MS', '5s'],
    ['SHUTDOWN_DELAY_MS', '1.5'],
  ]) {
    assert.throws(
      () => loadConfig({ [name]: value }),
      new RegExp(`${name} must be a whole number of 0 or more, got "${value}"`),
    );
  }
});
