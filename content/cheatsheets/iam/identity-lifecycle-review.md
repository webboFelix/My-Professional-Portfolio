---
title: "Identity lifecycle and MFA review"
slug: "identity-lifecycle-review"
discipline: "iam"
category: "configuration"
description: "Check joiner, mover, leaver controls and MFA coverage against a reviewed identity inventory."
difficulty: "Intermediate"
platforms:
  - "Identity provider administration"
tags:
  - "iam"
  - "identity-lifecycle-review"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Check joiner, mover, leaver controls and MFA coverage against a reviewed identity inventory. This page is part of Identity and Access Management and is intended for authorized defensive administration.

## Prerequisites
- An approved identity administrator or auditor role
- A current access matrix and resource owner list
- A secure location for access review evidence
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Require phishing-resistant MFA for privileged access where supported, automate deprovisioning, and define emergency-access accounts with monitored controls.

## Basic commands
~~~sh
Export the identity provider's approved MFA and sign-in coverage report from its administrative console.
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
Compare the report with HR-approved active-account and contractor-owner records in the restricted review workspace.
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Test a synthetic lifecycle event in staging and confirm access removal, session revocation, and audit delivery.

## Practical example and expected output
Run the basic check against the approved environment. The review identifies owned exceptions with an expiry and remediation owner; it should not expose authentication secrets or recovery codes.

## Troubleshooting
A stale report may omit recently changed identities. Record export time and reconcile with the authoritative directory.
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
- [Identity lifecycle and MFA review reference](https://pages.nist.gov/800-63-4/)
