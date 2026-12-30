---
title: "OpenAPI contract review"
slug: "openapi-contract-review"
discipline: "api-security"
category: "command"
description: "Lint an API contract locally and review security schemes, required fields, and response definitions before release."
difficulty: "Beginner"
platforms:
  - "Redocly CLI and OpenAPI"
tags:
  - "api-security"
  - "openapi-contract-review"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Lint an API contract locally and review security schemes, required fields, and response definitions before release. This page is part of API Security and is intended for authorized defensive administration.

## Prerequisites
- An API specification and service owner
- An approved staging endpoint and synthetic accounts
- A test plan that avoids production data
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Declare authentication with reusable security schemes. Require explicit security at the API or operation level, define request and response schemas, and document pagination limits.

## Basic commands
~~~sh
redocly lint openapi.yaml
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
yq '.paths | keys' openapi.yaml
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Compare the contract with gateway routes and server handlers. Require review for newly added unauthenticated operations and deprecated versions.

## Practical example and expected output
Run the basic check against the approved environment. A successful lint reports no contract errors. Review the listed paths against the approved endpoint inventory; a clean lint is not proof of correct runtime authorization.

## Troubleshooting
If the CLI cannot parse the file, validate the YAML syntax first and check the specification version. Do not ignore a missing security declaration without documenting the exception.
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
- [OWASP API Security Top 10](https://owasp.org/API-Security/)
- [OpenAPI contract review reference](https://redocly.com/docs/cli/commands/lint)
