import 'dotenv/config';
import { buildServer } from './app.js';
import type { AppConfig } from './types.js';

const config: AppConfig = {
  port: Number(process.env.PORT || 3001),
  host: process.env.HOST || '127.0.0.1',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  dbPath: process.env.DB_PATH || './data/tienda.db',
  uploadsDir: process.env.UPLOADS_DIR || './uploads',
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'cambiar-esta-clave-segura',
  sessionDays: Number(process.env.SESSION_DAYS || 7),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 12) * 1024 * 1024,
  logger: true,
};

const server = await buildServer(config);

if (
  process.env.NODE_ENV === 'production' &&
  (config.adminPassword === 'cambiar-esta-clave-segura' ||
    config.adminPassword === 'CHANGE_THIS_STRONG_PASSWORD')
) {
  server.log.warn(
    'ADMIN_PASSWORD sigue usando el valor de ejemplo. Cámbiala en .env o desde /admin.'
  );
}

const shutdown = async (signal: string) => {
  server.log.info(`Cerrando servidor (${signal})...`);
  try {
    await server.close();
  } finally {
    process.exit(0);
  }
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

await server.listen({ port: config.port, host: config.host });
