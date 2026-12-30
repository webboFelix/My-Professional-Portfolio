---
title: "Owned-domain registration review"
slug: "owned-domain-registration-review"
discipline: "osint"
category: "procedure"
description: "Review registration status and organization-controlled contact privacy for domains explicitly owned by the business."
difficulty: "Beginner"
platforms:
  - "ICANN Lookup and WHOIS"
tags:
  - "osint"
  - "owned-domain-registration-review"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Review registration status and organization-controlled contact privacy for domains explicitly owned by the business. This page is part of Defensive OSINT and is intended for authorized defensive administration.

## Prerequisites
- Written scope for organization-owned assets
- A privacy and data-minimization policy
- A protected report location
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Use registrar account MFA, locked transfer controls, renewal alerts, and privacy options consistent with legal and business requirements.

## Basic commands
~~~sh
whois YOUR_REGISTERED_DOMAIN
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
Record registrar, expiration date, authoritative nameservers, and the public source URL in the asset inventory.
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Reconcile results with the approved domain inventory and contact the registrar through a verified support channel for discrepancies.

## Practical example and expected output
Run the basic check against the approved environment. The response may include registrar, dates, and nameservers; fields vary by registry and privacy settings. Redact personal contact details.

## Troubleshooting
Rate limits and privacy proxies can omit fields. A missing result is not proof that the organization does not own the domain.
- If access is denied, request the narrowest approved role rather than using a shared administrator credential.
- If output is missing, verify scope, collection time, and telemetry health before concluding that a control is absent.

## Security best practices
Use least privilege, approved change control, signed updates, protected audit logs, and tested recovery. Keep evidence only as long as policy requires.

## Common mistakes
- Running the command against an unapproved account, host, tenant, or dataset.
- Treating a missing result as proof that a control is absent.
- Copying secrets or unredacted operational data into reports.
- Applying a production change before validating it in a representative environment.

## Official documentation
- [ICANN Lookup](https://lookup.icann.org/)
- [Owned-domain registration review reference](https://www.icann.org/resources/pages/whois-2013-04-15-en)
