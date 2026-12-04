# express-healthcheck

A small Express 5 app for testing deploys and uptime monitors. Its health checks can fail, and it reports its region, boot time and the headers a platform's proxy adds.

## Quick start

Needs Node 24 or later.

```sh
npm install
npm start
curl http://localhost:3000/health
```

## Routes

| Route | Returns |
| --- | --- |
| `GET /livez` | Always 200 `{ "status": "ok" }`. No answer means restart the app. |
| `GET /readyz` | 200 `{ "status": "ok" }`, or 503 `{ "status": "shutting_down" }` during a shutdown. |
| `GET /health` | The `/readyz` result plus runtime details. |
| `GET /whoami` | The request as the app received it. |

`/health` looks like this:

```json
{
  "status": "ok",
  "version": "1.0.0",
  "region": "us-west2",
  "startedAt": "2026-12-04T08:50:21.062Z",
  "bootMs": 196,
  "uptimeSeconds": 42,
  "timestamp": "2026-12-04T08:51:03.592Z",
  "node": "v24.20.0",
  "memoryMb": { "rss": 64.1, "heapUsed": 10.7 }
}
```

`bootMs` is the time from process start to accepting connections.

`/whoami` returns `ip`, `socketAddress`, `forwardedFor`, `protocol`, `host`, `httpVersion` and the request headers, with `Authorization`, `Proxy-Authorization` and `Cookie` redacted. Behind a platform, `ip` is the proxy's address until you set `TRUST_PROXY`.

`/health` and `/whoami` have no authentication. That is fine for a test app.

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | 3000 | Port to listen on. `0` picks a free one. |
| `SHUTDOWN_DELAY_MS` | 5000 | Length of the shutdown drain in milliseconds. |
| `TRUST_PROXY` | 0 | Number of proxies in front of the app. Too high a number lets a client fake its address. |
| `REGION` | none | Region shown in `/health`. Falls back to `RAILWAY_REPLICA_REGION`. Render provides no region variable, so set this there. |

The three numbers must be whole numbers of 0 or more. Anything else, such as `SHUTDOWN_DELAY_MS=5s`, stops the app at startup.

## Shutdown

`SIGTERM` starts a drain. `/readyz` fails at once while the app keeps serving for `SHUTDOWN_DELAY_MS`, so the load balancer can route elsewhere. Then the server finishes open requests and exits with code 0. Requests still open 10 seconds later force an exit with code 1.

Ctrl+C skips the drain. A second signal exits at once.

## Deploying

- Point the platform's health check at `/readyz`.
- Set `NODE_ENV=production`. In any other mode, Express's built-in error page prints stack traces.
- To find `TRUST_PROXY`, call `/whoami` and count the addresses in `forwardedFor`.
- A shutdown can take 15 seconds. Check that the platform waits that long after `SIGTERM`, or lower `SHUTDOWN_DELAY_MS`.

## Development

```sh
npm run dev    # restarts on file changes
npm test
```

- A new route gets its own file in `src/routes/`, mounted in `src/routes/index.js`.
- A new setting goes in `loadConfig()` in `src/config.js`.
- A dependency check, such as a database ping, goes in `readiness()` in `src/routes/health.js`.
- Routes throw, and the handler in `src/middleware.js` turns the error into `{ "error": "..." }`. To send your own 4xx message, set `status` and `expose: true` on the error.
- The two signal tests skip on Windows, so only CI covers shutdown.
