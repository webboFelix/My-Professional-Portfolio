---
title: "Session, cookie, and CSRF review"
slug: "session-and-csrf-review"
discipline: "web-security"
category: "procedure"
description: "Assess cookie flags, session lifecycle, CSRF defenses, and origin validation using test accounts."
difficulty: "Intermediate"
platforms:
  - "Browser and application test environment"
tags:
  - "sessions"
  - "cookies"
  - "csrf"
  - "authentication"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Session controls should bind authentication to a protected, unpredictable credential and revoke it on logout, expiry, or account recovery. CSRF protections must match the application's cookie and request model.

## Prerequisites
- A staging deployment, written scope, and two test accounts with different roles.
- Browser developer tools; use only synthetic data.

## Review procedure
1. Inspect Set-Cookie for Secure, HttpOnly, SameSite, Path, expiry, and unnecessary Domain attributes.
2. Verify login rotates the session and logout invalidates it server-side.
3. Check expiry, password-change revocation, and disabled-account behavior.
4. For state-changing requests, verify same-origin checks or CSRF tokens and confirm cross-origin requests fail.
5. Test role boundaries with the two accounts; do not use real user sessions.

## Verification
Confirm tests produce generic authentication failures, no credential in URLs or browser storage, and no-cache behavior for private responses.

## Troubleshooting
- SameSite does not replace server-side authorization or origin validation.
- A cookie disappearing in the browser does not prove its server-side session was revoked.

## Best practices
Keep tokens out of JavaScript when possible, enforce authorization on every API request, and audit events without recording secrets.

## Related resources
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
