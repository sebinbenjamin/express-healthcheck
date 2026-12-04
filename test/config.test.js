import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';

test('defaults apply when the environment is empty', () => {
  assert.deepEqual(loadConfig({}), {
    port: 3000,
    drainMs: 5000,
    trustProxy: 0,
    region: null,
  });
});

test('an empty value counts as unset', () => {
  assert.equal(loadConfig({ PORT: '' }).port, 3000);
  assert.equal(loadConfig({ REGION: '' }).region, null);
});

test('values are read from the environment', () => {
  const config = loadConfig({
    PORT: '0',
    SHUTDOWN_DELAY_MS: '250',
    TRUST_PROXY: '2',
    REGION: 'frankfurt',
  });

  assert.deepEqual(config, {
    port: 0,
    drainMs: 250,
    trustProxy: 2,
    region: 'frankfurt',
  });
});

test('region falls back to the one Railway provides', () => {
  assert.equal(loadConfig({ RAILWAY_REPLICA_REGION: 'us-west2' }).region, 'us-west2');
  assert.equal(
    loadConfig({ REGION: 'mine', RAILWAY_REPLICA_REGION: 'us-west2' }).region,
    'mine',
  );
});

test('a value that is not a whole number of 0 or more stops startup', () => {
  for (const [name, value] of [
    ['PORT', 'not-a-port'],
    ['PORT', '-1'],
    ['SHUTDOWN_DELAY_MS', '5s'],
    ['SHUTDOWN_DELAY_MS', '1.5'],
    ['TRUST_PROXY', 'true'],
  ]) {
    assert.throws(
      () => loadConfig({ [name]: value }),
      new RegExp(`${name} must be a whole number of 0 or more, got "${value}"`),
    );
  }
});
