---
title: "Terraform change validation"
slug: "terraform-change-validation"
discipline: "devops"
category: "command"
description: "Check formatting and validate a local infrastructure configuration before a reviewed plan is shared."
difficulty: "Intermediate"
platforms:
  - "Terraform CLI"
tags:
  - "devops"
  - "terraform-change-validation"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Check formatting and validate a local infrastructure configuration before a reviewed plan is shared. This page is part of DevOps Administration and is intended for authorized defensive administration.

## Prerequisites
- A controlled repository and CI environment
- Least-privilege deployment credentials
- A documented rollback procedure
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Pin provider versions, keep state in an access-controlled backend with locking, and separate production and non-production workspaces or state files.

## Basic commands
~~~sh
terraform fmt -check -recursive
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
terraform validate
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Generate a plan in CI using a read-only review identity where possible. Require approval for privilege, network exposure, deletion, and state-backend changes.

## Practical example and expected output
Run the basic check against the approved environment. Formatting exits successfully and validation reports that the configuration is valid. These checks do not apply changes or prove a plan is safe.

## Troubleshooting
Initialize providers only from approved registries. If validation fails, review the exact provider version and do not bypass plan review.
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
- [Terraform CLI](https://developer.hashicorp.com/terraform/cli)
- [Terraform change validation reference](https://developer.hashicorp.com/terraform/cli/commands/validate)
