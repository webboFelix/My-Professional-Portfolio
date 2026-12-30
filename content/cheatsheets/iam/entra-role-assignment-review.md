---
title: "Microsoft Entra role assignment review"
slug: "entra-role-assignment-review"
discipline: "iam"
category: "procedure"
description: "Review directory role assignments and eligible privileged roles using the approved tenant and least-privilege audit permissions."
difficulty: "Advanced"
platforms:
  - "Microsoft Graph PowerShell"
tags:
  - "iam"
  - "entra-role-assignment-review"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Review directory role assignments and eligible privileged roles using the approved tenant and least-privilege audit permissions. This page is part of Identity and Access Management and is intended for authorized defensive administration.

## Prerequisites
- An approved identity administrator or auditor role
- A current access matrix and resource owner list
- A secure location for access review evidence
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Use Privileged Identity Management for eligible roles, time-bound activation, approval, MFA, and audit logging.

## Basic commands
~~~sh
Get-MgContext | Select-Object TenantId,Account,Scopes
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
Get-MgDirectoryRole | Select-Object DisplayName,Id
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Compare active and eligible assignments with named owners, approval records, and periodic review results; preserve only the minimum evidence required.

## Practical example and expected output
Run the basic check against the approved environment. The context command shows the selected tenant and account. Confirm the tenant before retrieving any directory information.

## Troubleshooting
Missing Graph cmdlets indicate a module or scope issue. Request the narrowest approved read permission rather than broader directory access.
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
- [AWS IAM best practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)
- [Microsoft Entra role assignment review reference](https://learn.microsoft.com/graph/api/directoryrole-list)
