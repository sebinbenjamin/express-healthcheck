import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { listen } from './helpers.js';

test('GET /livez returns 200 with no detail', async (t) => {
  const baseUrl = await listen(t, createApp());
  const res = await fetch(`${baseUrl}/livez`);

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('GET /readyz returns 200 while the app takes traffic', async (t) => {
  const baseUrl = await listen(t, createApp());
  const res = await fetch(`${baseUrl}/readyz`);

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('GET /health returns status and runtime details', async (t) => {
  const before = Date.now();
  const baseUrl = await listen(t, createApp({ region: 'test-region' }));
  const res = await fetch(`${baseUrl}/health`);
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(typeof body.version, 'string');
  assert.equal(body.region, 'test-region');
  assert.equal(typeof body.uptimeSeconds, 'number');
  assert.ok(!Number.isNaN(Date.parse(body.timestamp)));
  assert.equal(typeof body.memoryMb.rss, 'number');
  assert.ok(Date.parse(body.startedAt) <= before, 'startedAt is the process start');
  // server.js sets bootMs, see server.test.js.
  assert.equal(body.bootMs, null);
});

test('region is null when the platform does not provide one', async (t) => {
  const baseUrl = await listen(t, createApp());
  const body = await (await fetch(`${baseUrl}/health`)).json();

  assert.equal(body.region, null);
});

test('readiness fails with 503 during shutdown, liveness stays 200', async (t) => {
  const app = createApp();
  const baseUrl = await listen(t, app);
  app.locals.shuttingDown = true;

  const [ready, health, live] = await Promise.all(
    ['/readyz', '/health', '/livez'].map((path) => fetch(baseUrl + path)),
  );

  assert.equal(ready.status, 503);
  assert.deepEqual(await ready.json(), { status: 'shutting_down' });
  assert.equal(health.status, 503);
  assert.equal((await health.json()).status, 'shutting_down');
  assert.equal(live.status, 200);
});

test('every response is uncacheable and hides the framework', async (t) => {
  const baseUrl = await listen(t, createApp());

  for (const path of ['/', '/livez', '/readyz', '/health', '/whoami', '/nope']) {
    const res = await fetch(baseUrl + path);
    assert.equal(res.headers.get('cache-control'), 'no-store', path);
    assert.equal(res.headers.get('x-powered-by'), null, path);
  }
});

test('unknown route returns JSON 404', async (t) => {
  const baseUrl = await listen(t, createApp());
  const res = await fetch(`${baseUrl}/nope`);

  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: 'Not Found' });
});
