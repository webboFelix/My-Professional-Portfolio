# SOPS and age Secret Management

## Where secrets live

- Windows: age private key in `.age/production.key` outside Git content.
- Windows administration: encrypted `secrets/production.enc.yaml`.
- Linux server: age private key at `/etc/my-portfolio/age/production.key`.
- Linux runtime: decrypted files under `/var/lib/my-portfolio/runtime-secrets`.
- Docker: file-backed Compose secrets mounted read-only at `/run/secrets`.

Plaintext secrets must never be committed. The `.runtime-secrets/`, `.age/`, `*.key`, `*.pem`, and plaintext `secrets/*.yaml` patterns are excluded by Git.

## Windows setup

Run PowerShell in the repository:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\deployment\scripts\install-admin-tools.ps1
.\deployment\scripts\new-age-key.ps1
```

Copy the public key printed by `new-age-key.ps1`. The private key is in `.age/production.key` and must not be sent to Git or the server.

Create and edit the plaintext template:

```powershell
.\deployment\scripts\create-production-secrets.ps1
notepad .\secrets\production.template.yaml
.\deployment\scripts\encrypt-secrets.ps1 -PublicKey "age1..."
.\deployment\scripts\validate-secrets.ps1
```

Only `production.enc.yaml` may be transferred or committed. Transfer the age private key to the server using an independent protected channel, for example an encrypted SSH workflow or secure console, and store it outside the repository.

## Linux server

Protect the private key:

```bash
sudo install -d -m 700 /etc/my-portfolio/age
sudo install -m 600 /path/to/production.key /etc/my-portfolio/age/production.key
```

Decrypt and deploy:

```bash
cd /opt/my-portfolio
sudo bash deployment/scripts/deploy.sh
```

The deploy script writes only runtime secret files under `/var/lib/my-portfolio/runtime-secrets`, sets directory mode `0700`, and file modes `0600`.

## Rotation

Create a new age key pair, re-encrypt `production.template.yaml` with the new public key, deploy the new encrypted file, and rotate application credentials in Turso, Cloudinary and Resend where applicable. Keep the old private key until every deployed server successfully uses the new key. Remove or revoke the old key after rollback safety expires.

## Docker Compose limitation

Docker Compose file secrets are read-only mounts, not an encrypted secret store. Host permissions and server disk encryption are mandatory. Do not delete source runtime secret files while containers are running.
