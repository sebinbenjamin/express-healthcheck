import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { errorHandler } from '../src/middleware.js';
import { listen } from './helpers.js';

test('error handler maps thrown errors to safe JSON responses', async (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  const secret = 'secret database detail';
  // [error properties, expected status, expected body, logged?]
  // The rules are in errorHandler, see src/middleware.js.
  const cases = [
    [{}, 500, 'Internal Server Error', true],
    [{ status: 400, expose: true }, 400, secret, false],
    [{ statusCode: 422, expose: true }, 422, secret, false],
    [{ status: 401 }, 401, 'Unauthorized', false],
    [{ status: 503, expose: true }, 503, 'Service Unavailable', true],
    [{ status: 200 }, 500, 'Internal Server Error', true],
    [{ status: 0 }, 500, 'Internal Server Error', true],
    [{ status: 'error' }, 500, 'Internal Server Error', true],
    [{ status: 404.5 }, 500, 'Internal Server Error', true],
  ];

  const failing = express();
  cases.forEach(([props], i) => {
    failing.get(`/case/${i}`, () => {
      throw Object.assign(new Error(secret), props);
    });
  });
  failing.use(errorHandler);
  const baseUrl = await listen(t, failing);

  for (const [i, [props, status, error, shouldLog]] of cases.entries()) {
    logged.mock.resetCalls();
    const res = await fetch(`${baseUrl}/case/${i}`);
    const label = JSON.stringify(props);

    assert.equal(res.status, status, label);
    assert.deepEqual(await res.json(), { error }, label);
    assert.equal(logged.mock.callCount(), shouldLog ? 1 : 0, label);
  }
});

test('error handler defers to Express once the response has started', () => {
  const err = new Error('late failure');
  const passed = [];
  const res = {
    headersSent: true,
    status() {
      throw new Error('must not write to a started response');
    },
  };

  errorHandler(err, {}, res, (e) => passed.push(e));

  assert.deepEqual(passed, [err]);
});
