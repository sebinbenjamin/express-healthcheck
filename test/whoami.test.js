import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { listen } from './helpers.js';

const forwarded = {
  'X-Forwarded-For': '203.0.113.7',
  'X-Forwarded-Proto': 'https',
};

test('GET /whoami echoes the request as the app received it', async (t) => {
  const baseUrl = await listen(t, createApp());
  const res = await fetch(`${baseUrl}/whoami`, {
    headers: { 'X-Probe': 'hello' },
  });
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.protocol, 'http');
  assert.equal(body.host, new URL(baseUrl).host);
  assert.equal(body.httpVersion, '1.1');
  assert.equal(body.forwardedFor, null);
  assert.equal(body.headers['x-probe'], 'hello');
  assert.match(body.socketAddress, /127\.0\.0\.1|::1/);
});

test('without TRUST_PROXY, forwarded headers are shown but not believed', async (t) => {
  const baseUrl = await listen(t, createApp());
  const body = await (await fetch(`${baseUrl}/whoami`, { headers: forwarded })).json();

  assert.equal(body.forwardedFor, '203.0.113.7');
  assert.equal(body.ip, body.socketAddress);
  assert.equal(body.protocol, 'http');
});

test('with TRUST_PROXY, ip and protocol come from the proxy headers', async (t) => {
  const baseUrl = await listen(t, createApp({ trustProxy: 1 }));
  const body = await (await fetch(`${baseUrl}/whoami`, { headers: forwarded })).json();

  assert.equal(body.ip, '203.0.113.7');
  assert.notEqual(body.ip, body.socketAddress);
  assert.equal(body.protocol, 'https');
});

test('GET /whoami redacts credentials', async (t) => {
  const baseUrl = await listen(t, createApp());
  const res = await fetch(`${baseUrl}/whoami`, {
    headers: {
      Authorization: 'Bearer secret-token',
      'Proxy-Authorization': 'Basic c2VjcmV0',
      Cookie: 'session=secret-cookie',
    },
  });
  const text = await res.text();
  const { headers } = JSON.parse(text);

  assert.equal(headers.authorization, '[redacted]');
  assert.equal(headers['proxy-authorization'], '[redacted]');
  assert.equal(headers.cookie, '[redacted]');
  assert.doesNotMatch(text, /secret/);
});
