---
title: "Source and secret scanning"
slug: "source-and-secret-scan"
discipline: "devsecops"
category: "tool"
description: "Scan a local working tree for accidental credential-like values and investigate findings without copying secret material into reports."
difficulty: "Intermediate"
platforms:
  - "Gitleaks and Git"
tags:
  - "devsecops"
  - "source-and-secret-scan"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Scan a local working tree for accidental credential-like values and investigate findings without copying secret material into reports. This page is part of DevSecOps and is intended for authorized defensive administration.

## Prerequisites
- A repository owner and CI maintainer
- Approved scanning tools and registries
- A process for triage and remediation
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Run scanning before merge and protect CI logs. If a real credential is found, revoke and rotate it through its owner; deleting the text from the latest commit is insufficient.

## Basic commands
~~~sh
gitleaks detect --source . --no-git --redact
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
git diff --check
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Add repository-specific allowlists only for verified test fixtures, document ownership, and periodically re-scan history using an approved workflow.

## Practical example and expected output
Run the basic check against the approved environment. The tool reports finding counts and redacted locations. Review only the minimum context needed in a restricted environment.

## Troubleshooting
False positives should be suppressed with a narrow, reviewed rule. If the tool scans generated files, configure exclusions without hiding source directories.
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
- [NIST SSDF](https://csrc.nist.gov/Projects/ssdf)
- [Source and secret scanning reference](https://github.com/gitleaks/gitleaks)
