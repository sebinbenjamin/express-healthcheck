import { Router } from 'express';
import pkg from '../../package.json' with { type: 'json' };

const router = Router();

const startedAt = new Date(performance.timeOrigin).toISOString();
const toMb = (bytes) => Math.round((bytes / 1024 / 1024) * 10) / 10;

// Dependency checks, such as a database ping, go here.
function readiness({ shuttingDown }) {
  return shuttingDown
    ? { code: 503, status: 'shutting_down' }
    : { code: 200, status: 'ok' };
}

// A failure tells the platform to restart the app, so this checks nothing
// external. A database ping here would restart every instance in an outage.
router.get('/livez', (req, res) => {
  res.json({ status: 'ok' });
});

// A failure tells the load balancer to route elsewhere. The app keeps running.
router.get('/readyz', (req, res) => {
  const { code, status } = readiness(req.app.locals);
  res.status(code).json({ status });
});

// For people and dashboards. The status code follows readiness().
router.get('/health', (req, res) => {
  const { region, bootMs } = req.app.locals;
  const { code, status } = readiness(req.app.locals);
  const { rss, heapUsed } = process.memoryUsage();

  res.status(code).json({
    status,
    version: pkg.version,
    region,
    startedAt,
    bootMs,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    node: process.version,
    memoryMb: { rss: toMb(rss), heapUsed: toMb(heapUsed) },
  });
});

export default router;
