#!/usr/bin/env bash
set -euo pipefail

APP_DB="/var/www/cocina-detalle/app/server/data/tienda.db"
BACKUP_DIR="/var/backups/cocina-detalle"
KEEP_DAYS=14
STAMP="$(date +%Y%m%d-%H%M%S)"

mkdir -p "$BACKUP_DIR"

if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "$APP_DB" ".backup '${BACKUP_DIR}/tienda-${STAMP}.db'"
else
  node --input-type=module -e "
    import { DatabaseSync } from 'node:sqlite';
    const db = new DatabaseSync('${APP_DB}', { readOnly: true });
    db.exec(\"VACUUM INTO '${BACKUP_DIR}/tienda-${STAMP}.db'\");
    db.close();
  "
fi

gzip -f "${BACKUP_DIR}/tienda-${STAMP}.db"
find "$BACKUP_DIR" -name 'tienda-*.db.gz' -mtime "+${KEEP_DAYS}" -delete
echo "Backup creado: ${BACKUP_DIR}/tienda-${STAMP}.db.gz"
