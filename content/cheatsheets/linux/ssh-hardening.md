---
title: "OpenSSH server hardening"
slug: "ssh-hardening"
discipline: "linux"
category: "configuration"
description: "Review effective sshd settings, validate configuration, and apply changes without losing recovery access."
difficulty: "Intermediate"
platforms:
  - "Linux: systemd and OpenSSH"
tags:
  - "ssh"
  - "configuration"
  - "remote-access"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
SSH is an administrative boundary. Restrict who can connect, prefer managed public-key or hardware-backed authentication, and keep an out-of-band recovery path. Exact directives and defaults vary by OpenSSH release.

## Prerequisites
- A maintenance window and an existing console or out-of-band recovery path.
- An administrator account with sudo. Do not edit the server using a session that is your only recovery path.

## Configuration
The main file is commonly /etc/ssh/sshd_config; drop-in files under /etc/ssh/sshd_config.d may override it. Example policy fragment:

~~~text
PermitRootLogin no
PubkeyAuthentication yes
PasswordAuthentication no
AllowGroups ssh-admins
MaxAuthTries 4
~~~

Apply password-authentication changes only after confirming every required administrator has a tested key and the access policy permits it. Do not place private keys in the server configuration.

## Commands
~~~bash
sudo sshd -t
sudo sshd -T | grep -E 'permitrootlogin|passwordauthentication|pubkeyauthentication|allowgroups'
~~~

The first command validates syntax; the second prints effective values. Run these on the target host.

## Procedure and verification
1. Save a permission-restricted backup of the current configuration.
2. Make one reviewed change at a time; validate with sshd -t before reload.
3. Keep the current session open, start a second test session from an approved workstation, then verify authentication and audit logs.
4. Reload the service using the distribution's documented unit name only after the second session succeeds.

## Troubleshooting and rollback
If validation fails, do not reload. Restore the backup from the console, validate again, and record the reason. A reload that interrupts access requires console recovery.

## Best practices
Use centralized identity where available, constrain administrative source networks, rotate keys through the approved lifecycle, and monitor authentication failures.

## Related resources
- [OpenSSH sshd_config manual](https://man.openbsd.org/sshd_config)
- [Ubuntu OpenSSH server guide](https://documentation.ubuntu.com/server/how-to/security/openssh-server/)
