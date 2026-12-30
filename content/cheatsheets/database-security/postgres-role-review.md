---
title: "PostgreSQL role and grant review"
slug: "postgres-role-review"
discipline: "database-security"
category: "command"
description: "List role attributes and database grants using an authorized administrative connection without displaying passwords."
difficulty: "Intermediate"
platforms:
  - "PostgreSQL psql"
tags:
  - "database-security"
  - "postgres-role-review"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
List role attributes and database grants using an authorized administrative connection without displaying passwords. This page is part of Database Security and is intended for authorized defensive administration.

## Prerequisites
- A database owner and approved read-only account
- A protected secret store for connection settings
- An isolated restore environment
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Use separate login roles for application services and human operators. Grant only required schema and table privileges; store connection URIs in a secret manager, not shell history.

## Basic commands
~~~sh
psql -X -c "SELECT rolname, rolsuper, rolcreatedb, rolcanlogin FROM pg_roles ORDER BY rolname;"
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
psql -X -c "SELECT grantee, table_schema, table_name, privilege_type FROM information_schema.role_table_grants ORDER BY grantee, table_schema, table_name;"
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Compare grants with the approved access matrix, disable unused logins through the change process, and retain an owner and review date for exceptions.

## Practical example and expected output
Run the basic check against the approved environment. The query returns role names and boolean attributes. Restrict the output because role and schema names can be sensitive operational metadata.

## Troubleshooting
Permission errors can mean the review account lacks catalog visibility. Request an approved reporting role rather than superuser access.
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
- [PostgreSQL role and grant review reference](https://www.postgresql.org/docs/current/role-attributes.html)
