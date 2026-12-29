---
title: "Firewall policy review and validation"
slug: "firewall-policy-review"
discipline: "network-security"
category: "configuration"
description: "Reduce stale and overly broad rules using owner, purpose, source, destination, and expiry evidence."
difficulty: "Advanced"
platforms:
  - "FortiGate, pfSense, OPNsense, Linux"
tags:
  - "firewall"
  - "acl"
  - "change-control"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
A firewall review is an authorization exercise: every rule should have an owner, business purpose, narrow source and destination, service, and review date. Do not paste an example rule into production without platform-specific review.

## Prerequisites
- Read-only configuration export and approved traffic-flow matrix.
- Change ticket, backup, and console access before any policy change.

## Configuration review checklist
- Confirm default-deny behavior at the zone boundary.
- Identify any-any rules, expired exceptions, shadowed rules, and unused objects.
- Check rule order, NAT interaction, logging, and IPv4/IPv6 parity.
- Verify management access is isolated from user and guest networks.

## Safe validation
Use the platform's candidate configuration or syntax-check mode before commit. For Linux nftables, validate a prepared file without applying it:

~~~bash
sudo nft --check --file ./reviewed-ruleset.nft
~~~

The check confirms syntax, not that the policy is correct or harmless. Applying rules is intentionally omitted from this public reference.

## Procedure and verification
1. Map each rule to a signed approval and service owner.
2. Review hit counters over a representative period; preserve the export securely.
3. Propose a narrowly scoped change and evaluate both permitted and denied paths.
4. Apply only through the device's documented change process; verify logs and rollback readiness.

## Best practices
Use short-lived exceptions, centralized policy review, configuration backups, and change-detection alerts.

## Related resources
- [nftables manual](https://netfilter.org/projects/nftables/manpage.html)
- [pfSense documentation](https://docs.netgate.com/pfsense/en/latest/)
