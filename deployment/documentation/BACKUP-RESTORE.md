# Backup and Restore

## Backup scope

The backup procedure covers:

- `portfolio-data` Docker volume.
- Compose and Caddy configuration.
- Encrypted SOPS production secrets.

Turso and Cloudinary are external services. Back up or export data according to their providers' retention and export tools.

Run server backup:

```bash
sudo bash /opt/my-portfolio/deployment/scripts/backup.sh
```

Backups are created under `/var/backups/my-portfolio` with `0600` permissions.

The script does not copy decrypted runtime secrets or the age private key.

## Restore backend data

Stop containers that use the volume, then restore:

```bash
cd /opt/my-portfolio
docker compose stop api frontend updater caddy
bash deployment/scripts/restore.sh /var/backups/my-portfolio/backend-data-TIMESTAMP.tgz
docker compose up -d
```

This replaces existing files in `portfolio-data` and does not remove Docker volumes.

## Restore configuration

Restore the encrypted SOPS file and `.env` from protected backups, restore the age private key from its separate secure backup, and rerun:

```bash
sudo bash deployment/scripts/deploy.sh
```

Never restore a plaintext secret archive to `/opt/my-portfolio` or to a Docker build context.
