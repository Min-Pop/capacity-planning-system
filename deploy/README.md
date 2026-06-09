# Production Deployment

Expected server layout:

```text
/opt/capacity-planning/
  project/    # Git checkout
  backups/
  deploy.log
```

Initial setup:

```bash
sudo useradd -m -s /bin/bash deploy
sudo mkdir -p /opt/capacity-planning
sudo chown -R deploy:deploy /opt/capacity-planning

sudo -u deploy git clone <repository-url> /opt/capacity-planning/project
sudo -u deploy cp /opt/capacity-planning/project/deploy/.env.production.example \
  /opt/capacity-planning/project/.env
sudo -u deploy chmod 600 /opt/capacity-planning/project/.env
```

Set a strong `JWT_SECRET` in `.env`, then install the service:

```bash
sudo cp /opt/capacity-planning/project/deploy/capacity-planning.service \
  /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable capacity-planning
```

Deploy:

```bash
cd /opt/capacity-planning/project
chmod +x deploy/*.sh
./deploy/deploy.sh
./deploy/verify.sh
```

Rollback:

```bash
./deploy/deploy.sh --rollback
```

Monitoring cron example:

```cron
*/5 * * * * /opt/capacity-planning/project/deploy/monitor.sh >> /opt/capacity-planning/monitor.log 2>&1
```
