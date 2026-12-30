---
title: "Owned-domain DNS and certificate review"
slug: "owned-domain-dns-and-certificate-review"
discipline: "osint"
category: "command"
description: "Inspect public DNS records and certificate-transparency entries for an owned domain, then reconcile discovered names with approved assets."
difficulty: "Intermediate"
platforms:
  - "dig and Certificate Transparency"
tags:
  - "osint"
  - "owned-domain-dns-and-certificate-review"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Inspect public DNS records and certificate-transparency entries for an owned domain, then reconcile discovered names with approved assets. This page is part of Defensive OSINT and is intended for authorized defensive administration.

## Prerequisites
- Written scope for organization-owned assets
- A privacy and data-minimization policy
- A protected report location
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Document approved DNS providers, record owners, and change controls. Avoid collecting unrelated subdomains or probing discovered hosts.

## Basic commands
~~~sh
dig +noall +answer YOUR_APPROVED_DOMAIN A MX TXT
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
Review certificate entries for YOUR_APPROVED_DOMAIN in a public Certificate Transparency viewer.
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Validate each finding against the internal asset owner and classify accidental exposure for remediation without active testing.

## Practical example and expected output
Run the basic check against the approved environment. dig prints only requested answer records. Public certificate entries show issued names and dates, not whether an endpoint is active or vulnerable.

## Troubleshooting
Cached DNS, split-horizon records, and provider delays can explain differences. Record resolver and observation time.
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
- [Owned-domain DNS and certificate review reference](https://www.isc.org/bind/)
