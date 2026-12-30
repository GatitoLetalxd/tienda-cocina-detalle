import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { toPlain } from '../db/connection.js';

export const SESSION_COOKIE_NAME = 'cd_session';

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) {
    return false;
  }
  const expectedBuf = Buffer.from(hashHex, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, expectedBuf.length);
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function ensureInitialAdmin(db: DatabaseSync, username: string, password: string): void {
  const countRow = toPlain<{ total: number }>(
    db.prepare('SELECT COUNT(*) AS total FROM admin_users').get()
  );
  if (countRow.total === 0) {
    const cleanUser = username.trim() || 'admin';
    const hash = hashPassword(password);
    db.prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)').run(cleanUser, hash);
  }
}

export function createSession(
  db: DatabaseSync,
  adminUserId: number,
  sessionDays: number
): { token: string; expiresAt: Date } {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + sessionDays * 24 * 60 * 60 * 1000);
  db.prepare(
    'INSERT INTO admin_sessions (token_hash, admin_user_id, expires_at) VALUES (?, ?, ?)'
  ).run(tokenHash, adminUserId, expiresAt.toISOString());
  return { token, expiresAt };
}

export function getSessionAdmin(
  db: DatabaseSync,
  token: string | undefined
): { id: number; username: string } | null {
  if (!token || token.length < 16) {
    return null;
  }
  const tokenHash = hashSessionToken(token);
  const row = db
    .prepare(
      `SELECT u.id, u.username, s.expires_at
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.admin_user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash);
  if (!row) {
    return null;
  }
  const session = toPlain<{ id: number; username: string; expires_at: string }>(row);
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return { id: session.id, username: session.username };
}

export function deleteSession(db: DatabaseSync, token: string | undefined): void {
  if (!token) return;
  db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashSessionToken(token));
}

export function purgeExpiredSessions(db: DatabaseSync): void {
  db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(new Date().toISOString());
}
