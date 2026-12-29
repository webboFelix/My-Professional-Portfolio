---
title: "AWS CLI profiles and identity"
slug: "aws-cli-identity"
discipline: "cloud-computing"
category: "tool"
description: "Install the supported AWS CLI, select a named profile, and verify caller identity before work."
difficulty: "Beginner"
platforms:
  - "AWS CLI v2"
tags:
  - "aws"
  - "aws-cli"
  - "iam"
  - "sts"
  - "open-source"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Named profiles reduce accidental cross-account changes. Prefer IAM Identity Center or another organization-approved short-lived federation flow over long-lived access keys.

## Prerequisites
- AWS CLI v2 from the official installer.
- A named profile provisioned through the organization's identity process.
- Read-only role permission for the intended account.

## Installation and configuration
Install from the [official AWS CLI v2 guide](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html). Configure federation using the organization's instructions; never paste credentials into chat or commit credentials files.

## Commands
~~~bash
aws --version
aws configure list --profile audit-readonly
aws sts get-caller-identity --profile audit-readonly
~~~

The final command should show the expected account and assumed role. Treat the returned account identifier as internal information.

## Procedure and verification
1. Confirm the profile and active region.
2. Verify account and principal with STS before every review workflow.
3. Stop if the returned account or role is unexpected.

## Troubleshooting
- Expired SSO sessions require the approved SSO login flow.
- A missing profile usually indicates an incorrect local configuration path or profile name.

## Best practices
Use separate profiles for environments, short-lived sessions, least-privilege roles, and redacted terminal logs.

## Related resources
- [AWS CLI configuration](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html)
- [AWS IAM Identity Center](https://docs.aws.amazon.com/singlesignon/latest/userguide/what-is.html)
