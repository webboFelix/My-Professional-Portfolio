---
title: "Host inventory and baseline"
slug: "host-inventory"
discipline: "linux"
category: "command"
description: "Collect OS, identity, network-listener, mount, and failed-service facts before making changes."
difficulty: "Beginner"
platforms:
  - "Linux: Ubuntu, Debian, RHEL, Fedora"
tags:
  - "inventory"
  - "systemd"
  - "network"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Build a repeatable, read-only host baseline before patching or changing configuration. Compare the output with the approved inventory and change record; redact hostnames and addresses before sharing it outside the operations team.

## Prerequisites
- A shell account on the host. Commands that reveal owning processes may require sudo.
- Use an authorized system; do not copy private keys, environment files, or secret-bearing process arguments into reports.

## Installation
These commands use standard tools shipped by common systemd-based distributions. On minimal images, install packages only through the organization-approved package repository.

## Commands
~~~bash
id
cat /etc/os-release
uname -r
ip -brief address
ip route
ss -tulpn
systemctl --failed
findmnt --real
~~~

The listener listing can reveal process names; run it with sudo only when required and keep output restricted. Do not treat an open port alone as proof of a vulnerability.

## Procedure and verification
1. Record the host asset ID, collection time in UTC, and change/ticket reference.
2. Compare OS release, kernel, addresses, mounts, and listeners with the approved baseline.
3. Confirm failed units have an owner and documented disposition; verify each unexpected listener with its service owner.

## Troubleshooting
- If systemctl is unavailable, the host may use a container or non-systemd init; inspect its documented service manager instead.
- If ss omits process names, repeat only with approved elevated access.

## Best practices
Prefer package-manager inventory and signed repositories. Keep collection read-only and store results with least privilege.

## Related resources
- [Linux man-pages](https://man7.org/linux/man-pages/)
- [systemd documentation](https://systemd.io/)
