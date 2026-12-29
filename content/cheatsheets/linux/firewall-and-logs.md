---
title: "Host firewall and security logs"
slug: "firewall-and-logs"
discipline: "linux"
category: "procedure"
description: "Inspect active firewall policy and investigate authentication or service events without changing rules."
difficulty: "Intermediate"
platforms:
  - "Linux: UFW, nftables, systemd"
tags:
  - "firewall"
  - "nftables"
  - "logs"
  - "incident-response"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Host firewalls reduce unnecessary reachability; logs establish what the system observed. First inspect the active ruleset and service logs. This guide deliberately avoids applying firewall changes remotely because a mistaken rule can lock out administrators.

## Prerequisites
- Read access to system logs; sudo may be required.
- A documented management path and approved change window before changing policy.

## Configuration locations
- UFW: /etc/ufw/ and /etc/default/ufw.
- nftables: commonly /etc/nftables.conf and distribution-specific include directories.
- Authentication logs vary: journal, /var/log/auth.log, or /var/log/secure.

## Commands
~~~bash
sudo ufw status verbose
sudo nft list ruleset
sudo journalctl -p warning -b --no-pager
sudo journalctl -u ssh.service --since "2 hours ago" --no-pager
~~~

On distributions whose SSH unit is named sshd, substitute that unit. Treat firewall output and logs as operationally sensitive.

## Procedure and verification
1. Capture the effective ruleset and identify the default inbound policy.
2. Map each allowed service to an owner, purpose, and approved source range.
3. Correlate service events with the change timeline; preserve timestamps and host time-zone context.
4. Re-check the active ruleset after any approved change and verify required management access from a second session.

## Troubleshooting
- An empty UFW listing can mean UFW is inactive; it does not prove that nftables or an upstream firewall is absent.
- Missing journal entries may reflect retention or forwarding policy; check the central logging service.

## Best practices
Keep rules source-specific, document an emergency rollback, forward logs to a protected collector, and alert on unexpected policy changes.

## Related resources
- [nftables project wiki](https://wiki.nftables.org/)
- [UFW manual](https://manpages.ubuntu.com/manpages/noble/en/man8/ufw.8.html)
