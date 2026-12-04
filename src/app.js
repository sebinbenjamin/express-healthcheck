import express from 'express';
import helmet from 'helmet';
import { errorHandler, noStore, notFound } from './middleware.js';
import routes from './routes/index.js';

// Must not listen: tests run the app on a free port.
export function createApp() {
  const app = express();

  // Runtime state, see server.js.
  app.locals.shuttingDown = false;

  // Order matters. Headers go first so 404s and errors carry them, and Express
  // requires the error handler last.
  app.use(helmet());
  app.use(noStore);

  app.use(routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
