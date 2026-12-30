---
title: "Algorithm and protocol inventory"
slug: "algorithm-and-protocol-inventory"
discipline: "cryptography"
category: "configuration"
description: "Review the local OpenSSL build's supported algorithm names and compare service policy with the organization's cryptographic baseline."
difficulty: "Intermediate"
platforms:
  - "OpenSSL"
tags:
  - "cryptography"
  - "algorithm-and-protocol-inventory"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Review the local OpenSSL build's supported algorithm names and compare service policy with the organization's cryptographic baseline. This page is part of Cryptography Operations and is intended for authorized defensive administration.

## Prerequisites
- An approved certificate or public-key file
- A documented key owner and rotation policy
- A supported OpenSSL version
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Use current vendor-supported TLS defaults and disable obsolete protocols through the owning service configuration, after compatibility testing.

## Basic commands
~~~sh
openssl version -a
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
openssl list -digest-algorithms
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Map each cryptographic use to data sensitivity, key lifetime, and compliance requirements; track exceptions and migration plans.

## Practical example and expected output
Run the basic check against the approved environment. The output reports the OpenSSL build and available digest algorithms. Availability does not imply an algorithm is approved for every use.

## Troubleshooting
Different applications may use different TLS libraries or policy files. Verify the actual service rather than relying only on the system CLI.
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
- [OpenSSL documentation](https://docs.openssl.org/)
- [Algorithm and protocol inventory reference](https://docs.openssl.org/3.0/man1/openssl-list/)
