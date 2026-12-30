---
title: "Asset inventory baseline"
slug: "asset-inventory-baseline"
discipline: "security-fundamentals"
category: "procedure"
description: "Create a minimum inventory of owned systems, services, software, business purpose, criticality, and accountable owner."
difficulty: "Beginner"
platforms:
  - "Configuration management database"
tags:
  - "security-fundamentals"
  - "asset-inventory-baseline"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Create a minimum inventory of owned systems, services, software, business purpose, criticality, and accountable owner. This page is part of Cybersecurity Fundamentals and is intended for authorized defensive administration.

## Prerequisites
- A defined organization or lab scope
- Asset owners and data classification
- An approved baseline and change process
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Require owner, environment, lifecycle state, data classification, and review date. Restrict inventory exports because they can expose internal topology.

## Basic commands
~~~sh
Compare the approved asset inventory export with the deployment or endpoint-management platform's read-only device list.
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
Group records by owner, environment, support status, and last-seen time; investigate stale records before removing them.
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Reconcile cloud, endpoint, source-control, and procurement sources on a schedule and record provenance for each field.

## Practical example and expected output
Run the basic check against the approved environment. Every active critical asset has a named owner and supported lifecycle status. Unknown records are assigned for investigation, not deleted automatically.

## Troubleshooting
Different systems may use different identifiers. Keep source IDs and avoid merging records solely by hostname.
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
- [Asset inventory baseline reference](https://www.cisecurity.org/controls/inventory-and-control-of-enterprise-assets)
