import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { apiLimiter, errorHandler, notFound } from './middleware/common.js';
import predictionRoutes from './routes/prediction.routes.js';
import systemRoutes from './routes/system.routes.js';

/** Builds the Express application (no network side effects - used by server.js and tests). */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        // allow same-origin / server-to-server requests (no Origin header) and configured origins
        if (!origin || env.clientOrigins.includes(origin)) return cb(null, true);
        return cb(null, false);
      },
      methods: ['GET', 'POST', 'DELETE'],
      allowedHeaders: ['Content-Type'],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: '20kb' }));
  if (env.nodeEnv !== 'test') app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

  app.get('/', (_req, res) => res.json({ success: true, data: { name: 'MedIntel API', docs: '/api/health' } }));

  app.use('/api', apiLimiter);
  app.use('/api', systemRoutes);
  app.use('/api/predictions', predictionRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
