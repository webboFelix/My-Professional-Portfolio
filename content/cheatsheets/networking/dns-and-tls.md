---
title: "DNS and TLS verification"
slug: "dns-and-tls"
discipline: "networking"
category: "procedure"
description: "Separate name-resolution failures from certificate, SNI, and transport issues."
difficulty: "Intermediate"
platforms:
  - "Linux, macOS, and Windows"
tags:
  - "dns"
  - "tls"
  - "certificates"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
DNS answers, TCP reachability, and TLS validation are distinct checks. Use an organization-approved hostname and resolver; avoid collecting unrelated records or probing third-party infrastructure.

## Prerequisites
- An authorized hostname and expected DNS resolver.
- OpenSSL or the platform's standard DNS client.

## Commands
~~~bash
dig A YOUR_APPROVED_HOST
dig AAAA YOUR_APPROVED_HOST
openssl s_client -connect YOUR_APPROVED_HOST:443 -servername YOUR_APPROVED_HOST -brief </dev/null
~~~

~~~powershell
Resolve-DnsName YOUR_APPROVED_HOST
Test-NetConnection YOUR_APPROVED_HOST -Port 443
~~~

Do not disable certificate validation to make a connection appear healthy. Keep the hostname in the TLS SNI field so the intended certificate is presented.

## Procedure and verification
1. Compare A and AAAA answers with the expected DNS zone and TTL.
2. Confirm the TCP test reaches the intended service endpoint.
3. Inspect certificate subject/SAN, issuer, validity period, and chain errors.
4. Repeat from the approved client network if split-horizon DNS is used.

## Troubleshooting
- A DNS answer can be stale until its TTL expires.
- A certificate mismatch often means incorrect SNI, proxy routing, or deployment configuration.

## Best practices
Use managed DNS, automate certificate renewal, monitor expiry, and protect resolver logs.

## Related resources
- [DNS RFC index](https://www.rfc-editor.org/rfc/rfc1035)
- [OpenSSL s_client documentation](https://docs.openssl.org/3.0/man1/openssl-s_client/)
