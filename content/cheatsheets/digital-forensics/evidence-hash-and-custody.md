---
title: "Evidence hash and custody record"
slug: "evidence-hash-and-custody"
discipline: "digital-forensics"
category: "command"
description: "Compute a cryptographic hash of an authorized evidence copy and record who handled it, when, and where it is stored."
difficulty: "Beginner"
platforms:
  - "sha256sum or Get-FileHash"
tags:
  - "digital-forensics"
  - "evidence-hash-and-custody"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Compute a cryptographic hash of an authorized evidence copy and record who handled it, when, and where it is stored. This page is part of Digital Forensics and is intended for authorized defensive administration.

## Prerequisites
- Written authority and a case identifier
- A read-only evidence copy or forensic workstation
- A chain-of-custody and retention procedure
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Mount evidence read-only where supported, use a dedicated case directory with restricted access, and record source, copy method, operator, UTC time, and hash.

## Basic commands
~~~sh
sha256sum evidence-copy.img
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
stat --printf='size=%s bytes modified=%y\n' evidence-copy.img
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Keep acquisition and analysis logs separate, preserve originals, and use write blockers for media acquisition when required by procedure.

## Practical example and expected output
Run the basic check against the approved environment. The command prints a 64-hex-character SHA-256 digest and the filename. Recompute the digest after transfer and compare it with the custody record.

## Troubleshooting
A changed digest requires stopping analysis and documenting the discrepancy. Check that the same file and byte range were hashed.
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
- [NIST Computer Forensics Tool Testing](https://www.nist.gov/itl/ssd/software-quality-group/computer-forensics-tool-testing-program-cftt)
- [Evidence hash and custody record reference](https://www.sleuthkit.org/sleuthkit/docs/api-docs/4.12.1/fsha256_8c.html)
