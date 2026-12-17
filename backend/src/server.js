import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import apiRoutes from './routes/api.js';
import v2Routes from './routes/v2.js';
import integrationsRoutes from './routes/integrations.js';
import { pool } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { workspacePersistenceMiddleware, initializeWorkspacePersistence } from './services/workspacePersistence.js';

const app = express();
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);
}
const PORT = process.env.PORT || 5000;
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: (req) => req.path.startsWith('/v2/station-auth'),
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    const error = new Error('Origin is not allowed by CORS.');
    error.status = 403;
    return callback(error);
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api/v2/station-auth', authLimiter);
app.use('/api', apiLimiter);
app.use('/api', workspacePersistenceMiddleware);
app.use('/api', apiRoutes);
app.use('/api/v2', v2Routes);
app.use('/api/integrations', integrationsRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

let server;
let shuttingDown = false;

async function shutdown(reason, error) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (error) console.error(`[FuelGuard] ${reason}:`, error);
  else console.log(`[FuelGuard] ${reason}; shutting down.`);
  const forceExit = setTimeout(() => process.exit(1), 10000);
  forceExit.unref();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (pool) await pool.end();
  clearTimeout(forceExit);
  if (error) process.exitCode = 1;
}

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
process.once('uncaughtException', (error) => shutdown('Uncaught exception', error));
process.once('unhandledRejection', (error) => shutdown('Unhandled rejection', error));

initializeWorkspacePersistence()
  .then(() => {
    server = app.listen(PORT, () => {
      server.on('error', (error) => shutdown('Server listen error', error));
      console.log(`FuelGuard backend listening on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('[FuelGuard] Unable to initialize durable workspace storage:', error);
    process.exitCode = 1;
  });
