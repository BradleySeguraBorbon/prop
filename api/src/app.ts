import cors from 'cors';
import express from 'express';

import { errorHandler, notFound } from './middleware/errors.js';
import { checkoutRouter } from './routes/checkout.js';
import { geocodeRouter } from './routes/geocode.js';
import { healthRouter } from './routes/health.js';
import { searchRouter } from './routes/search.js';
import { webhooksRouter } from './routes/webhooks.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json());

  app.use('/health', healthRouter);
  app.use('/checkout', checkoutRouter);
  app.use('/geocode', geocodeRouter);
  app.use('/search', searchRouter);
  app.use('/webhooks', webhooksRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
