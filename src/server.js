import { createApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig();
const app = createApp(config);

const server = app.listen(config.port, (err) => {
  if (err) throw err;
  // performance.now() counts from process start, so this is the boot time.
  app.locals.bootMs = Math.round(performance.now());
  console.log(
    `Listening on http://localhost:${server.address().port} after ${app.locals.bootMs}ms`,
  );
});

// Order matters. Readiness fails first and the listener closes only after the
// drain, so the load balancer stops routing before connections are refused.
function shutdown(signal, delayMs) {
  // A second signal means "stop waiting".
  if (app.locals.shuttingDown) {
    console.log(`${signal} received again, exiting now`);
    process.exit(1);
  }
  console.log(`${signal} received, shutting down`);
  app.locals.shuttingDown = true;

  setTimeout(() => {
    server.close((err) => process.exit(err ? 1 : 0));
    // Open requests get 10 seconds, then the process exits anyway.
    setTimeout(() => process.exit(1), 10_000).unref();
  }, delayMs);
}

process.on('SIGTERM', () => shutdown('SIGTERM', config.drainMs));
// Ctrl+C in a terminal has no load balancer to wait for.
process.on('SIGINT', () => shutdown('SIGINT', 0));
