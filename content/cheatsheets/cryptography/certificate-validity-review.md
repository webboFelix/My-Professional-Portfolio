---
title: "Certificate validity and identity review"
slug: "certificate-validity-review"
discipline: "cryptography"
category: "command"
description: "Check a certificate file's issuer, subject, validity window, and SHA-256 fingerprint without exposing its private key."
difficulty: "Beginner"
platforms:
  - "OpenSSL x509"
tags:
  - "cryptography"
  - "certificate-validity-review"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Check a certificate file's issuer, subject, validity window, and SHA-256 fingerprint without exposing its private key. This page is part of Cryptography Operations and is intended for authorized defensive administration.

## Prerequisites
- An approved certificate or public-key file
- A documented key owner and rotation policy
- A supported OpenSSL version
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Keep private keys in approved protected storage, renew before the operational deadline, and verify hostname and trust chain in the consuming service.

## Basic commands
~~~sh
openssl x509 -in certificate.pem -noout -subject -issuer -dates -fingerprint -sha256
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
openssl verify -CAfile trusted-ca.pem certificate.pem
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Monitor expiry across owned services and rehearse renewal with a staging certificate before production changes.

## Practical example and expected output
Run the basic check against the approved environment. OpenSSL prints public certificate metadata and a fingerprint. Confirm the subject alternative names and chain using the appropriate application trust store.

## Troubleshooting
A PEM parse error can indicate DER encoding or a wrong file. Never solve a private-key permissions issue by making the key world-readable.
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
- [Certificate validity and identity review reference](https://docs.openssl.org/3.0/man1/openssl-x509/)
