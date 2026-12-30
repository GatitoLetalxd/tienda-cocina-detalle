import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import type { StoreSettingsMap } from '../types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_SETTINGS: StoreSettingsMap = {
  store_name: 'Cocina & Detalle',
  store_tagline: 'Tazas, vasos, chops y asaderas para tu cocina. Delivery en Puerto Maldonado y envíos a todo el Perú.',
  whatsapp_primary: '51970467744',
  whatsapp_secondary: '51983126035',
  location_label: 'Puerto Maldonado, Madre de Dios · Envíos a todo el Perú',
  delivery_pm_note: 'Entregamos por delivery en Puerto Maldonado el mismo día o al día siguiente, previa coordinación por WhatsApp.',
  shipping_province_note: 'Enviamos a provincias por Shalom, Olva Courier, Marvisur o la agencia que prefieras.',
  pickup_note: 'También puedes recoger tu pedido en un punto acordado en Puerto Maldonado.',
  show_wholesale_prices: '0',
};

export function toPlain<T>(row: unknown): T {
  return Object.assign({}, row) as T;
}

export function toPlainList<T>(rows: unknown[]): T[] {
  return rows.map((row) => Object.assign({}, row) as T);
}

export function runTransaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors if connection already closed the transaction
    }
    throw err;
  }
}

export function openDatabase(dbPath: string): DatabaseSync {
  const resolved = path.resolve(dbPath);
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
  }

  const db = new DatabaseSync(dbPath === ':memory:' ? ':memory:' : resolved);

  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA cache_size = -8000;');

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  const insertSetting = db.prepare(
    `INSERT OR IGNORE INTO store_settings (key, value) VALUES (?, ?)`
  );
  runTransaction(db, () => {
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      insertSetting.run(key, value);
    }
  });

  return db;
}

export function getSettingsMap(db: DatabaseSync): StoreSettingsMap {
  const rows = toPlainList<{ key: string; value: string }>(
    db.prepare('SELECT key, value FROM store_settings').all()
  );
  const map: StoreSettingsMap = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
