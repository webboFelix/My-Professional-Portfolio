---
title: "Database backup and restore verification"
slug: "backup-restore-verification"
discipline: "database-security"
category: "procedure"
description: "Create a restricted backup and validate restoration into a separate test database before relying on recovery claims."
difficulty: "Advanced"
platforms:
  - "PostgreSQL pg_dump and pg_restore"
tags:
  - "database-security"
  - "backup-restore-verification"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Create a restricted backup and validate restoration into a separate test database before relying on recovery claims. This page is part of Database Security and is intended for authorized defensive administration.

## Prerequisites
- A database owner and approved read-only account
- A protected secret store for connection settings
- An isolated restore environment
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Configure a protected libpq service entry or approved secret store so credentials are not placed in process arguments. Encrypt backups at rest and in transit, restrict file permissions, define retention, and keep recovery credentials separate from production access.

## Basic commands
~~~sh
pg_dump --format=custom --no-owner --file=approved-backup.dump --dbname=approved_service
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
pg_restore --list approved-backup.dump | head -n 20
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Restore to an isolated instance, run integrity and application smoke checks, record elapsed recovery time, and securely remove the temporary copy under policy.

## Practical example and expected output
Run the basic check against the approved environment. pg_dump exits with status zero and creates a non-empty archive. The archive listing shows schema objects; it does not prove a successful restore.

## Troubleshooting
A failed dump may reflect privileges or network timeouts. Do not upload backups to public artifact storage or overwrite the only known-good copy.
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
- [PostgreSQL documentation](https://www.postgresql.org/docs/current/)
- [Database backup and restore verification reference](https://www.postgresql.org/docs/current/app-pgdump.html)
