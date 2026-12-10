# Brandtalks Media CRM — Ubuntu 24.04 VPS Deployment Guide

## 1. Server Hardening (SSH, UFW, Fail2ban)

Run as `root` initially, then switch to a non-root deploy user (`crmapp`).

### Create a non-root user & configure SSH keys
```bash
adduser --disabled-password --gecos "" crmapp
usermod -aG sudo crmapp
mkdir -p /home/crmapp/.ssh
cp ~/.ssh/authorized_keys /home/crmapp/.ssh/
chown -R crmapp:crmapp /home/crmapp/.ssh
chmod 700 /home/crmapp/.ssh
chmod 600 /home/crmapp/.ssh/authorized_keys
```

### Disable root login & password authentication in SSH
Edit `/etc/ssh/sshd_config`:
```text
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
```
Restart SSH:
```bash
systemctl restart ssh
```

### Configure UFW Firewall
Allow only SSH (22), HTTP (80), and HTTPS (443). Port 3000 must NOT be exposed publicly:
```bash
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
ufw status
```

### Install Fail2ban
```bash
apt update && apt install -y fail2ban
systemctl enable --now fail2ban
```

---

## 2. Install Node.js 22 LTS, SQLite, Nginx & Certbot

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs sqlite3 nginx certbot python3-certbot-nginx
```

---

## 3. Database & Application Setup (as `crmapp`)

Store the SQLite database **outside** the project directory so deployments never overwrite it:
```bash
sudo mkdir -p /var/lib/brandtalks-crm /var/backups/brandtalks-crm
sudo chown -R crmapp:crmapp /var/lib/brandtalks-crm /var/backups/brandtalks-crm
sudo chmod 750 /var/lib/brandtalks-crm /var/backups/brandtalks-crm
```

Clone the repository into `/opt/brandtalks-crm`:
```bash
sudo mkdir -p /opt/brandtalks-crm
sudo chown crmapp:crmapp /opt/brandtalks-crm
git clone <YOUR_REPO_URL> /opt/brandtalks-crm
cd /opt/brandtalks-crm
```

Create `/opt/brandtalks-crm/.env` (chmod `600`, never commit to git):
```env
DATABASE_URL="file:/var/lib/brandtalks-crm/crm.db"
NODE_ENV="production"
```

Install dependencies, apply migrations, and build:
```bash
npm ci
npx prisma migrate deploy
npm run build
```

---

## 4. Seed the First Admin Account

Do **not** leave `ADMIN_PASSWORD` in `.env` permanently. Pass it inline once during seeding:
```bash
ADMIN_EMAIL="admin@brandtalksmedia.com" \
ADMIN_PASSWORD="ReplaceWithStrongPassword123!" \
ADMIN_NAME="Admin" \
npx prisma db seed
```

---

## 5. Run with `systemd` Bound to `127.0.0.1:3000`

Create `/etc/systemd/system/brandtalks-crm.service`:
```ini
[Unit]
Description=Brandtalks Media CRM (Next.js)
After=network.target

[Service]
Type=simple
User=crmapp
Group=crmapp
WorkingDirectory=/opt/brandtalks-crm
EnvironmentFile=/opt/brandtalks-crm/.env
Environment=HOSTNAME=127.0.0.1
Environment=PORT=3000
ExecStart=/usr/bin/npm start
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

Enable and start the service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now brandtalks-crm
sudo systemctl status brandtalks-crm
```

Verify it is bound to `127.0.0.1:3000` only:
```bash
ss -tlnp | grep 3000
```

---

## 6. Nginx Reverse Proxy + Let's Encrypt HTTPS

Create `/etc/nginx/sites-available/brandtalks-crm`:
```nginx
server {
    listen 80;
    server_name crm.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site and obtain a TLS certificate (Certbot automatically configures HTTP → HTTPS redirect):
```bash
sudo ln -s /etc/nginx/sites-available/brandtalks-crm /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d crm.yourdomain.com --redirect
```

---

## 7. Daily SQLite Backup (14-Day Retention)

Create `/usr/local/bin/backup-brandtalks-crm.sh`:
```bash
#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/var/backups/brandtalks-crm"
DB_PATH="/var/lib/brandtalks-crm/crm.db"
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")

sqlite3 "$DB_PATH" ".backup '${BACKUP_DIR}/crm_${TIMESTAMP}.db'"
gzip -f "${BACKUP_DIR}/crm_${TIMESTAMP}.db"

# Keep 14 days of backups
find "$BACKUP_DIR" -name "crm_*.db.gz" -type f -mtime +14 -delete
```

Make executable and add a daily cron job for `crmapp` (`crontab -u crmapp -e`):
```bash
sudo chmod +x /usr/local/bin/backup-brandtalks-crm.sh
```
Cron entry (runs daily at 02:30 UTC):
```cron
30 2 * * * /usr/local/bin/backup-brandtalks-crm.sh
```
