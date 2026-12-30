---
title: "Risk and exception tracking"
slug: "risk-and-exception-tracking"
discipline: "grc"
category: "configuration"
description: "Record a security exception with its business rationale, affected assets, compensating controls, owner, and expiration."
difficulty: "Intermediate"
platforms:
  - "Risk register and change governance"
tags:
  - "grc"
  - "risk-and-exception-tracking"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Record a security exception with its business rationale, affected assets, compensating controls, owner, and expiration. This page is part of Governance, Risk, and Compliance and is intended for authorized defensive administration.

## Prerequisites
- A named control owner and framework scope
- An approved evidence repository
- A risk acceptance and exception process
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Require a named executive or delegated risk owner, time-bound approval, compensating controls, and periodic revalidation.

## Basic commands
~~~sh
Review the approved risk register for owner, treatment, due date, residual rating, and acceptance authority.
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
Reassess expired exceptions and compare remediation status with current asset and threat context.
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Report overdue high-impact items, challenge unsupported acceptances, and verify closure evidence before changing status.

## Practical example and expected output
Run the basic check against the approved environment. Open risks have an accountable owner and next action. A risk score is not a substitute for documenting assumptions and business impact.

## Troubleshooting
If rating scales differ across teams, use the organization's approved method and preserve the original assessment history.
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
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)
- [Risk and exception tracking reference](https://www.nist.gov/cyberframework)
