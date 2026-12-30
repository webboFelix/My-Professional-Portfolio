---
title: "Dependency risk review"
slug: "dependency-risk-review"
discipline: "devsecops"
category: "command"
description: "Check a committed dependency lockfile against known advisories and map findings to maintainers and upgrade paths."
difficulty: "Intermediate"
platforms:
  - "OSV-Scanner and lockfiles"
tags:
  - "devsecops"
  - "dependency-risk-review"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Check a committed dependency lockfile against known advisories and map findings to maintainers and upgrade paths. This page is part of DevSecOps and is intended for authorized defensive administration.

## Prerequisites
- A repository owner and CI maintainer
- Approved scanning tools and registries
- A process for triage and remediation
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Commit lockfiles, use supported versions, and define an exception expiration date. Keep registry credentials out of build logs and use an organization-approved package source.

## Basic commands
~~~sh
osv-scanner scan --lockfile=package-lock.json
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
npm audit --omit=dev
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Prioritize reachable, exploitable-in-context findings and test upgrades in CI. Record the fixed version and regression-test result.

## Practical example and expected output
Run the basic check against the approved environment. The scanner reports affected package names and advisory identifiers, or no known findings for the checked lockfile. Results depend on database freshness.

## Troubleshooting
A missing lockfile or unsupported ecosystem needs a tool-version check. Do not treat a clean result as proof that code is free of defects.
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
- [Dependency risk review reference](https://google.github.io/osv-scanner/usage/)
