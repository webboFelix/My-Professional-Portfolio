---
title: "Database transport and audit review"
slug: "database-transport-and-audit"
discipline: "database-security"
category: "configuration"
description: "Confirm TLS policy and that administrative and privilege-changing events reach the protected audit pipeline."
difficulty: "Advanced"
platforms:
  - "PostgreSQL and centralized logging"
tags:
  - "database-security"
  - "database-transport-and-audit"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Confirm TLS policy and that administrative and privilege-changing events reach the protected audit pipeline. This page is part of Database Security and is intended for authorized defensive administration.

## Prerequisites
- A database owner and approved read-only account
- A protected secret store for connection settings
- An isolated restore environment
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Require encrypted client connections at the server and client. Choose audit settings with the data owner because logging full statements can capture sensitive values.

## Basic commands
~~~sh
psql -X -c "SHOW ssl;" -c "SHOW log_connections;" -c "SHOW log_disconnections;"
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
psql -X -c "SELECT name, setting FROM pg_settings WHERE name IN ('ssl','log_connections','log_disconnections','log_statement');"
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Verify delivery, retention, time synchronization, and access separation in the central log platform using a controlled test event.

## Practical example and expected output
Run the basic check against the approved environment. The settings are returned for the connected server. Compare them to the organization's version-specific baseline and collector configuration.

## Troubleshooting
A client showing TLS does not prove all applications enforce it. Check connection policy and supported server version.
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
- [Database transport and audit review reference](https://www.postgresql.org/docs/current/ssl-tcp.html)
