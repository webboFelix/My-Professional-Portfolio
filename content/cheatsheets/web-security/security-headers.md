---
title: "HTTP security-header verification"
slug: "security-headers"
discipline: "web-security"
category: "command"
description: "Inspect response headers on an owned or approved staging host and compare them with application behavior."
difficulty: "Beginner"
platforms:
  - "curl and browser developer tools"
tags:
  - "headers"
  - "csp"
  - "hsts"
  - "https"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Security headers express browser-side protections. Their values must match the application's resources and deployment topology; copying a strict policy without testing can break legitimate features.

## Prerequisites
- A hostname owned by your organization or explicitly included in the test scope.
- A staging environment where policy changes can be tested.

## Commands
~~~bash
curl --silent --show-error --head https://YOUR_APPROVED_HOST
~~~

Review Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy, and frame protections. A HEAD response may differ from a page response; verify a representative route in browser developer tools.

## Procedure and verification
1. Confirm HTTPS redirect and certificate validity.
2. Record current headers and identify the layer that sets each value.
3. Test a proposed CSP in report-only mode where supported, then evaluate reports.
4. Confirm scripts, styles, APIs, embeds, and authentication flows continue to work after an approved rollout.

## Troubleshooting
- Duplicate headers can arise from both proxy and application configuration.
- HSTS should not be enabled with long duration until all required subdomains are ready for HTTPS.

## Best practices
Use nonce/hash-based script policies where practical, avoid unsafe-inline, and monitor policy violations without collecting sensitive data.

## Related resources
- [OWASP Secure Headers Project](https://owasp.org/www-project-secure-headers/)
- [MDN HTTP headers](https://developer.mozilla.org/docs/Web/HTTP/Headers)
