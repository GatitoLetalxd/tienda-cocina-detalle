import path from 'node:path';
import fs from 'node:fs';
import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { openDatabase } from './db/connection.js';
import { ensureInitialAdmin, purgeExpiredSessions } from './services/auth.js';
import { registerPublicRoutes } from './routes/public.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerAdminRoutes } from './routes/admin.js';
import type { AppConfig } from './types.js';

export async function buildServer(config: AppConfig): Promise<FastifyInstance> {
  const uploadsDir = path.resolve(config.uploadsDir);
  fs.mkdirSync(uploadsDir, { recursive: true });

  const resolvedConfig: AppConfig = {
    ...config,
    uploadsDir,
  };

  const db = openDatabase(config.dbPath);
  ensureInitialAdmin(db, config.adminUsername, config.adminPassword);
  purgeExpiredSessions(db);

  const fastify = Fastify({
    logger: config.logger ?? false,
    bodyLimit: 2 * 1024 * 1024,
    trustProxy: true,
  });

  fastify.decorate('db', db);

  fastify.addHook('onClose', async () => {
    try {
      db.close();
    } catch {
      // Ignore already closed DB
    }
  });

  // CORS + same-origin CSRF check for mutating requests when Origin header is present
  const allowedOrigins = new Set(
    config.corsOrigin
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  const mutatingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  fastify.addHook('onRequest', async (request, reply) => {
    const origin = request.headers.origin;
    if (origin) {
      let sameHost = false;
      try {
        sameHost = new URL(origin).host === request.headers.host;
      } catch {
        sameHost = false;
      }
      const isAllowed = allowedOrigins.has(origin) || sameHost;
      if (isAllowed && allowedOrigins.has(origin)) {
        reply.header('Access-Control-Allow-Origin', origin);
        reply.header('Access-Control-Allow-Credentials', 'true');
        reply.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
        reply.header('Access-Control-Allow-Headers', 'Content-Type');
      }
      if (request.method === 'OPTIONS') {
        return reply.code(isAllowed ? 204 : 403).send();
      }
      if (mutatingMethods.has(request.method) && !isAllowed) {
        return reply.code(403).send({ error: 'Solicitud rechazada por seguridad.' });
      }
    }
  });

  await fastify.register(cookie);
  await fastify.register(rateLimit, {
    global: false,
  });
  await fastify.register(multipart, {
    limits: {
      fileSize: config.maxUploadBytes,
      files: 12,
      fields: 10,
    },
  });

  // Serves /uploads in local development (in production Nginx serves /uploads directly)
  await fastify.register(fastifyStatic, {
    root: uploadsDir,
    prefix: '/uploads/',
    decorateReply: false,
    immutable: true,
    maxAge: 365 * 24 * 60 * 60 * 1000,
  });

  await registerPublicRoutes(fastify, db);
  await registerAuthRoutes(fastify, db, resolvedConfig);
  await registerAdminRoutes(fastify, db, resolvedConfig);

  fastify.setErrorHandler((err: Error & { statusCode?: number; code?: string }, _request, reply) => {
    if (err.code === 'FST_REQ_FILE_TOO_LARGE') {
      return reply.code(413).send({
        error: `La imagen supera el límite máximo permitido (${Math.round(config.maxUploadBytes / 1024 / 1024)} MB).`,
      });
    }
    if (err.statusCode && err.statusCode < 500) {
      return reply.code(err.statusCode).send({ error: err.message });
    }
    fastify.log.error(err);
    return reply.code(500).send({ error: 'Ocurrió un problema inesperado. Intenta de nuevo en unos segundos.' });
  });

  return fastify;
}
