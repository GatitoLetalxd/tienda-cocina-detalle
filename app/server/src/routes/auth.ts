import type { FastifyInstance } from 'fastify';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { toPlain } from '../db/connection.js';
import {
  SESSION_COOKIE_NAME,
  createSession,
  deleteSession,
  getSessionAdmin,
  hashPassword,
  purgeExpiredSessions,
  verifyPassword,
} from '../services/auth.js';
import type { AppConfig } from '../types.js';

// Precomputed dummy hash so missing-username logins take the same scrypt time as valid ones
const DUMMY_SCRYPT_HASH = hashPassword('dummy-timing-equalizer-value');

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Ingresa tu usuario.').max(80),
  password: z.string().min(1, 'Ingresa tu contraseña.').max(200),
});

export async function registerAuthRoutes(
  fastify: FastifyInstance,
  db: DatabaseSync,
  config: AppConfig
): Promise<void> {
  const rateLimitConfig = config.disableRateLimit
    ? false
    : {
        max: 5,
        timeWindow: '15 minutes',
        errorResponseBuilder: () => ({
          statusCode: 429,
          error: 'Demasiados intentos de inicio de sesión. Espera unos minutos antes de reintentar.',
        }),
      };

  fastify.post(
    '/api/auth/login',
    {
      config: {
        rateLimit: rateLimitConfig,
      },
    },
    async (request, reply) => {
      const parsed = loginSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: parsed.error.issues[0]?.message ?? 'Datos inválidos.',
        });
      }

      const row = db
        .prepare('SELECT id, username, password_hash FROM admin_users WHERE username = ?')
        .get(parsed.data.username);

      if (!row) {
        verifyPassword(parsed.data.password, DUMMY_SCRYPT_HASH);
        return reply.code(401).send({ error: 'Usuario o contraseña incorrectos.' });
      }

      const user = toPlain<{ id: number; username: string; password_hash: string }>(row);
      if (!verifyPassword(parsed.data.password, user.password_hash)) {
        return reply.code(401).send({ error: 'Usuario o contraseña incorrectos.' });
      }

      purgeExpiredSessions(db);
      const { token, expiresAt } = createSession(db, user.id, config.sessionDays);

      reply.setCookie(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.cookieSecure,
        path: '/',
        expires: expiresAt,
      });

      return { user: { id: user.id, username: user.username } };
    }
  );

  fastify.post('/api/auth/logout', async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE_NAME];
    deleteSession(db, token);
    reply.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.cookieSecure,
      path: '/',
    });
    return { ok: true };
  });

  fastify.get('/api/auth/me', async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE_NAME];
    const admin = getSessionAdmin(db, token);
    if (!admin) {
      return reply.code(401).send({ error: 'Sesión no iniciada.' });
    }
    return { user: admin };
  });
}
