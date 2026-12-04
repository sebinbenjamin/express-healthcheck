import { Router } from 'express';

const router = Router();

// Security: the credentials are the caller's own, but an echo of them can end
// up in a screenshot or a log.
const REDACTED = ['authorization', 'proxy-authorization', 'cookie'];

// Exists to show what a platform's proxy adds to a request.
router.get('/whoami', (req, res) => {
  const headers = { ...req.headers };
  for (const name of REDACTED) {
    if (name in headers) headers[name] = '[redacted]';
  }

  res.json({
    // Follows TRUST_PROXY, see config.js.
    ip: req.ip,
    // The peer that opened the connection, which is the last proxy if there is one.
    socketAddress: req.socket.remoteAddress,
    forwardedFor: req.get('x-forwarded-for') ?? null,
    protocol: req.protocol,
    host: req.host,
    httpVersion: req.httpVersion,
    headers,
  });
});

export default router;
