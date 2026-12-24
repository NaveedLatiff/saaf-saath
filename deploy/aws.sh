#!/usr/bin/env bash
# Sets up Saaf Saath on a new Ubuntu 24.04 server, or updates it. Safe to run again.
#   bash deploy/aws.sh                    opens on the IP, http only
#   bash deploy/aws.sh saaf.example.com   opens on a domain, with https
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD
SITE=${1:-}
[ -z "$SITE" ] && [ -f .site ] && SITE=$(cat .site)
[ -n "$SITE" ] && echo "$SITE" > .site

# Small servers have 1 GB of memory: give the build some room
if [ ! -f /swapfile ]; then
  sudo fallocate -l 1G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab > /dev/null
fi

sudo apt-get update -qq
sudo apt-get install -y -qq curl ca-certificates caddy
if ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=13)?0:1)' 2> /dev/null; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y -qq nodejs
fi

# The secret is made here and stays here
if [ ! -f .env ]; then
  (umask 077; printf 'PORT=4000\nSECRET=%s\nDEMO=on\nTRUST_PROXY=1\nDATA_DIR=%s/data\n' "$(openssl rand -hex 32)" "$ROOT" > .env)
fi

npm ci --include=dev
npm run build
npm run seed

sudo tee /etc/systemd/system/saaf-saath.service > /dev/null <<UNIT
[Unit]
Description=Saaf Saath
After=network.target

[Service]
User=$USER
WorkingDirectory=$ROOT
Environment=NODE_ENV=production
ExecStart=$(command -v node) --disable-warning=ExperimentalWarning --env-file=$ROOT/.env server/src/index.js
Restart=always

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable saaf-saath
sudo systemctl restart saaf-saath

printf '%s {\n\treverse_proxy 127.0.0.1:4000\n}\n' "${SITE:-:80}" | sudo tee /etc/caddy/Caddyfile > /dev/null
sudo systemctl enable caddy
sudo systemctl restart caddy

for i in $(seq 1 20); do
  if curl -fs localhost:4000/api/health > /dev/null; then echo "READY: the website is running"; exit 0; fi
  sleep 1
done
echo "NOT READY. The last lines of the server:"; sudo journalctl -u saaf-saath -n 30 --no-pager; exit 1
