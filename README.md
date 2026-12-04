# express-healthcheck

A small Express 5 app for testing deploys and uptime monitors. Its health checks can fail, so a load balancer has something to act on.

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

`/health` looks like this:

```json
{
  "status": "ok",
  "version": "1.0.0",
  "uptimeSeconds": 42,
  "timestamp": "2026-12-04T08:51:03.592Z",
  "node": "v24.20.0",
  "memoryMb": { "rss": 64.1, "heapUsed": 10.7 }
}
```

`/health` has no authentication. That is fine for a test app.

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | 3000 | Port to listen on. `0` picks a free one. |
| `SHUTDOWN_DELAY_MS` | 5000 | Length of the shutdown drain in milliseconds. |

Both must be whole numbers of 0 or more. Anything else, such as `SHUTDOWN_DELAY_MS=5s`, stops the app at startup.

## Shutdown

`SIGTERM` starts a drain. `/readyz` fails at once while the app keeps serving for `SHUTDOWN_DELAY_MS`, so the load balancer can route elsewhere. Then the server finishes open requests and exits with code 0. Requests still open 10 seconds later force an exit with code 1.

Ctrl+C skips the drain. A second signal exits at once.

## Deploying

- Point the platform's health check at `/readyz`.
- Set `NODE_ENV=production`. In any other mode, Express's built-in error page prints stack traces.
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
