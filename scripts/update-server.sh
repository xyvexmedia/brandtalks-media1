#!/usr/bin/env bash
# Brandtalks CRM — update the live server from an uploaded release tarball.
# Usage (on the server):  sudo bash update-server.sh /root/crm-release.tar.gz [/var/www/crm]
# Keeps .env and the SQLite database, backs everything up first, then
# installs, migrates, builds and restarts. Does NOT connect the server to GitHub.
set -euo pipefail

TARBALL="${1:?Give the path to crm-release.tar.gz}"
APP_DIR="${2:-/var/www/crm}"
STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="/var/backups/brandtalks-crm/$STAMP"
NEW_DIR="${APP_DIR}.new-$STAMP"

[ -d "$APP_DIR" ] || { echo "App folder $APP_DIR not found"; exit 1; }
[ -f "$APP_DIR/.env" ] || { echo "No .env in $APP_DIR — stopping"; exit 1; }

echo "==> 1/7 Backup to $BACKUP_DIR"
mkdir -p "$BACKUP_DIR"
tar --exclude=node_modules --exclude=.next -czf "$BACKUP_DIR/app.tar.gz" -C "$(dirname "$APP_DIR")" "$(basename "$APP_DIR")"

# Locate the SQLite file from DATABASE_URL (file:./x.db is relative to prisma/)
DB_URL="$(grep -E '^DATABASE_URL=' "$APP_DIR/.env" | head -1 | cut -d= -f2- | tr -d '"'"'")"
DB_PATH="${DB_URL#file:}"
case "$DB_PATH" in
  /*) DB_ABS="$DB_PATH"; DB_INSIDE=0 ;;
  *)  DB_ABS="$APP_DIR/prisma/${DB_PATH#./}"; DB_INSIDE=1 ;;
esac
if [ -f "$DB_ABS" ]; then
  if command -v sqlite3 >/dev/null; then sqlite3 "$DB_ABS" ".backup '$BACKUP_DIR/crm.db'"; else cp "$DB_ABS" "$BACKUP_DIR/crm.db"; fi
  echo "    database backed up from $DB_ABS"
else
  echo "    WARNING: database file $DB_ABS not found (continuing)"
fi

echo "==> 2/7 Unpack new code into $NEW_DIR"
mkdir -p "$NEW_DIR"
tar -xzf "$TARBALL" -C "$NEW_DIR"
# GitHub archive downloads wrap everything in one top-level folder: unwrap it
if [ ! -f "$NEW_DIR/package.json" ] && [ "$(ls -A "$NEW_DIR" | wc -l)" = 1 ]; then
  INNER="$NEW_DIR/$(ls -A "$NEW_DIR")"
  shopt -s dotglob; mv "$INNER"/* "$NEW_DIR"/; shopt -u dotglob; rmdir "$INNER"
fi
[ -f "$NEW_DIR/package.json" ] || { echo "package.json not found in tarball — stopping"; exit 1; }
cp "$APP_DIR/.env" "$NEW_DIR/.env"
[ -f "$APP_DIR/ecosystem.config.js" ] && [ ! -f "$NEW_DIR/ecosystem.config.js" ] && cp "$APP_DIR/ecosystem.config.js" "$NEW_DIR/"
[ -d "$APP_DIR/public/uploads" ] && cp -a "$APP_DIR/public/uploads" "$NEW_DIR/public/" || true
if [ "$DB_INSIDE" = 1 ] && [ -f "$DB_ABS" ]; then
  mkdir -p "$(dirname "$NEW_DIR/prisma/${DB_PATH#./}")"
  cp -a "$DB_ABS"* "$(dirname "$NEW_DIR/prisma/${DB_PATH#./}")/"
fi

echo "==> 3/7 npm ci"
cd "$NEW_DIR"
npm ci --no-audit --no-fund

echo "==> 4/7 Database migrations"
npx prisma generate
if ! npx prisma migrate deploy; then
  echo "    migrate deploy failed — falling back to safe 'db push' (no data-loss flag)"
  npx prisma db push --skip-generate
fi

echo "==> 5/7 Build"
npm run build

echo "==> 6/7 Swap folders (old copy kept at ${APP_DIR}.old-$STAMP)"
mv "$APP_DIR" "${APP_DIR}.old-$STAMP"
mv "$NEW_DIR" "$APP_DIR"
OWNER="$(stat -c %U "${APP_DIR}.old-$STAMP")"
chown -R "$OWNER":"$OWNER" "$APP_DIR" 2>/dev/null || true

echo "==> 7/7 Restart"
cd "$APP_DIR"
if command -v pm2 >/dev/null && pm2 jlist 2>/dev/null | grep -q '"name"'; then
  pm2 restart all --update-env && pm2 save
elif systemctl list-units --type=service | grep -qE 'crm'; then
  systemctl restart "$(systemctl list-units --type=service --no-legend | grep -oE '[a-z0-9-]*crm[a-z0-9-]*\.service' | head -1)"
else
  echo "    Could not find pm2 or a systemd service — restart the app manually."
fi

echo
echo "DONE. Backup: $BACKUP_DIR   Old code: ${APP_DIR}.old-$STAMP"
echo "Rollback: mv $APP_DIR ${APP_DIR}.broken && mv ${APP_DIR}.old-$STAMP $APP_DIR && cp $BACKUP_DIR/crm.db $DB_ABS && pm2 restart all"
