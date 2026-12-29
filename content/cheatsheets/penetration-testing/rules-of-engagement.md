---
title: "Scope and rules of engagement"
slug: "rules-of-engagement"
discipline: "penetration-testing"
category: "procedure"
description: "Document authorized assets, test windows, prohibited actions, contacts, and data handling before testing."
difficulty: "Beginner"
platforms:
  - "Assessment planning"
tags:
  - "scope"
  - "authorization"
  - "safety"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Rules of engagement protect the asset owner and assessment team. A domain name or an employee's verbal request is not sufficient authorization to test a system.

## Prerequisites
- Signed authorization from the asset owner.
- An exact asset list, time window, approved methods, emergency contact, and stop conditions.

## Planning checklist
1. List in-scope hostnames, IP ranges, applications, tenants, and excluded third parties.
2. Define permitted validation methods and explicitly prohibited actions, including destructive testing and real-user credential testing.
3. Agree on rate limits, test accounts, data-retention limits, and incident escalation.
4. Record who can authorize scope changes and who can stop the assessment.

## Verification
Before each activity, match the destination to the signed scope and confirm the test window is active. If ownership, routing, or scope is uncertain, stop and obtain written clarification.

## Troubleshooting
- Cloud/shared-hosting addresses may serve multiple customers; use provider-approved scoping identifiers.
- A production outage or unexpected sensitive-data exposure triggers the documented stop and notify process.

## Best practices
Keep evidence minimal and redacted, use synthetic accounts, preserve timestamps, and report findings through the agreed secure channel.

## Related resources
- [NIST Technical Guide to Information Security Testing](https://csrc.nist.gov/pubs/sp/800/115/final)
- [OWASP Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
