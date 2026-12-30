---
title: "AWS IAM role inventory"
slug: "aws-iam-role-inventory"
discipline: "iam"
category: "command"
description: "List role names and paths in the explicitly selected AWS account using a read-only identity."
difficulty: "Intermediate"
platforms:
  - "AWS CLI"
tags:
  - "iam"
  - "aws-iam-role-inventory"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
List role names and paths in the explicitly selected AWS account using a read-only identity. This page is part of Identity and Access Management and is intended for authorized defensive administration.

## Prerequisites
- An approved identity administrator or auditor role
- A current access matrix and resource owner list
- A secure location for access review evidence
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Use IAM Identity Center or federation, require MFA for privileged human access, and prefer short-lived roles over long-lived access keys.

## Basic commands
~~~sh
aws iam list-roles --query 'Roles[].{Name:RoleName,Path:Path}' --output table
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
aws sts get-caller-identity
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Review trust policies, last-used metadata, owner, and purpose; remove access only through an approved change and verify dependent workloads.

## Practical example and expected output
Run the basic check against the approved environment. The CLI prints roles visible to the selected account. Verify the account identity first and treat role names and trust configuration as sensitive.

## Troubleshooting
Access denied may reflect a deliberately limited auditor role. Do not switch to a shared administrator key to bypass it.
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
- [AWS IAM role inventory reference](https://docs.aws.amazon.com/cli/latest/reference/iam/list-roles.html)
