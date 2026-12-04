import { STATUS_CODES } from 'node:http';

// Every response is live data, so a proxy must pass each request through.
export function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}

export function notFound(req, res) {
  res.status(404).json({ error: 'Not Found' });
}

export function errorHandler(err, req, res, next) {
  // The response has already started, so let Express close the connection.
  if (res.headersSent) return next(err);

  // Libraries put anything in `status`, such as an upstream 200 or a string.
  // Trust only 400 to 599.
  const claimed = err.status ?? err.statusCode;
  const status =
    Number.isInteger(claimed) && claimed >= 400 && claimed <= 599 ? claimed : 500;
  if (status >= 500) console.error(err);

  // Security: a 4xx message reaches the client only if the error sets
  // `expose: true`, the http-errors convention. A 5xx message never does.
  const showMessage = status < 500 && err.expose === true;
  res.status(status).json({
    error: showMessage ? err.message : (STATUS_CODES[status] ?? 'Error'),
  });
}
