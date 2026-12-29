---
title: "Remote-access VPN security review"
slug: "remote-access-vpn"
discipline: "network-security"
category: "configuration"
description: "Check identity, cryptographic profile, routing scope, device posture, and disconnect behavior."
difficulty: "Intermediate"
platforms:
  - "WireGuard and OpenVPN"
tags:
  - "vpn"
  - "wireguard"
  - "openvpn"
  - "identity"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Remote access should authenticate a named user and managed device, apply least-privilege routes, and provide auditable session lifecycle. VPN encryption does not replace endpoint security or application authorization.

## Prerequisites
- Approved VPN service and configuration owner.
- Read-only access to client and server policy; never share private keys or exported user profiles.

## Configuration review
For WireGuard, verify each peer has a unique key and narrowly scoped AllowedIPs. Store PrivateKey in an OS-protected secret location; do not include it in documentation, source control, or support tickets. For OpenVPN, review the server's current TLS profile and certificate lifecycle against its official version documentation.

## Commands
~~~bash
wg show
openvpn --version
~~~

These commands report local status or version; they do not establish that the policy is correct.

## Procedure and verification
1. Confirm MFA and device posture requirements are enforced by the identity gateway.
2. Compare assigned routes and DNS settings with the user's role.
3. Verify disconnect revokes access and that session events reach the central log service.
4. Test split-tunnel and full-tunnel behavior only on approved test endpoints.

## Troubleshooting
- A connected tunnel with no application access may reflect route, DNS, or authorization policy.
- Stale peer configuration should be revoked through the managed control plane, not by sharing keys.

## Best practices
Rotate credentials on schedule and incident, use per-user identities, restrict administrative access, and retain only necessary session logs.

## Related resources
- [WireGuard quick start](https://www.wireguard.com/quickstart/)
- [OpenVPN documentation](https://openvpn.net/community-resources/)
