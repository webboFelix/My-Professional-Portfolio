---
title: "API authorization and input validation"
slug: "api-authorization-review"
discipline: "web-security"
category: "procedure"
description: "Test object-level authorization, schema validation, rate limits, and error handling with synthetic records."
difficulty: "Advanced"
platforms:
  - "REST and GraphQL APIs"
tags:
  - "api"
  - "authorization"
  - "validation"
  - "owasp-api"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
An authenticated API request still needs object-level authorization. Validate every read and write against the caller's role and resource ownership, then reject malformed or unexpected fields.

## Prerequisites
- Written authorization for the staging API.
- Synthetic data, test accounts with different access levels, and a request log.

## Test procedure
1. Build an endpoint inventory from the API specification and observed application routes.
2. For each object ID, verify the owner can access it and another test account cannot.
3. Submit missing, wrong-type, oversized, and unexpected fields; expect a bounded 4xx response.
4. Verify rate limits, pagination bounds, and safe generic server errors.
5. Confirm tests do not alter production data and capture only redacted evidence.

## Safe request example
~~~bash
curl --fail-with-body --header "Authorization: Bearer YOUR_TEST_TOKEN"   https://YOUR_APPROVED_STAGING_HOST/api/profile
~~~

Use a short-lived synthetic token; avoid shell history and never place real credentials in examples.

## Verification and remediation
Repeat the same authorized test after the fix and retain the response status, test account role, and build identifier.

## Best practices
Enforce authorization server-side, use allow-listed schemas, avoid mass assignment, and inventory deprecated API versions.

## Related resources
- [OWASP API Security Top 10](https://owasp.org/API-Security/)
- [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
