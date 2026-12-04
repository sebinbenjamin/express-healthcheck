import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const serverPath = fileURLToPath(new URL('../src/server.js', import.meta.url));

// Windows cannot deliver SIGTERM to a child; it kills the process outright.
const noSignals = process.platform === 'win32';
// Backstop, so a stuck child fails its test instead of hanging the run.
const timeout = 20_000;

async function waitFor(check, what, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const result = await check();
    if (result) return result;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}`);
    await delay(25);
  }
}

// Rejects with the child's stderr if it exits before listening.
async function startServer(t, env = {}) {
  const child = spawn(process.execPath, [serverPath], {
    env: { ...process.env, PORT: '0', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(() => child.kill('SIGKILL'));
  const exited = once(child, 'exit');

  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (chunk) => (stdout += chunk));
  child.stderr.on('data', (chunk) => (stderr += chunk));

  const baseUrl = await waitFor(() => {
    const url = stdout.match(/http:\/\/localhost:\d+/)?.[0];
    if (url) return url;
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(`server exited before listening:\n${stderr}`);
    }
  }, 'the server to start');

  return { child, baseUrl, exited };
}

async function waitForNotReady(baseUrl) {
  return waitFor(async () => {
    const res = await fetch(`${baseUrl}/readyz`);
    const body = await res.json();
    return res.status === 503 ? body : null;
  }, '/readyz to return 503');
}

test('a bad setting stops the server before it listens', { timeout }, async (t) => {
  await assert.rejects(
    startServer(t, { SHUTDOWN_DELAY_MS: '5s' }),
    /server exited before listening:[\s\S]*SHUTDOWN_DELAY_MS must be a whole number of 0 or more, got "5s"/,
  );
});

test('a running server reports its region and boot time', { timeout }, async (t) => {
  const { baseUrl } = await startServer(t, { REGION: 'test-region' });
  const body = await (await fetch(`${baseUrl}/health`)).json();

  assert.equal(body.region, 'test-region');
  assert.ok(Number.isInteger(body.bootMs) && body.bootMs > 0, `bootMs ${body.bootMs}`);
  const bootedAt = Date.parse(body.startedAt) + body.bootMs;
  assert.ok(bootedAt <= Date.parse(body.timestamp), 'boot ends before the request');
});

test(
  'SIGTERM fails readiness, then exits cleanly',
  { skip: noSignals, timeout },
  async (t) => {
    const { child, baseUrl, exited } = await startServer(t, {
      SHUTDOWN_DELAY_MS: '2000',
    });
    assert.equal((await fetch(`${baseUrl}/readyz`)).status, 200);

    child.kill('SIGTERM');

    assert.deepEqual(await waitForNotReady(baseUrl), { status: 'shutting_down' });
    assert.equal((await fetch(`${baseUrl}/livez`)).status, 200);

    const [code] = await exited;
    assert.equal(code, 0);
  },
);

test(
  'a second signal exits at once',
  { skip: noSignals, timeout },
  async (t) => {
    // The drain outlasts the test timeout, so only the second signal can end it.
    const { child, baseUrl, exited } = await startServer(t, {
      SHUTDOWN_DELAY_MS: '60000',
    });

    child.kill('SIGTERM');
    await waitForNotReady(baseUrl);
    child.kill('SIGTERM');

    const [code] = await exited;
    assert.equal(code, 1);
  },
);
