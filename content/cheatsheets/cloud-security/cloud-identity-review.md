---
title: "Cloud identity and least-privilege review"
slug: "cloud-identity-review"
discipline: "cloud-security"
category: "procedure"
description: "Trace human and workload identities, trust boundaries, privilege duration, and stale access."
difficulty: "Advanced"
platforms:
  - "AWS, Azure, Google Cloud"
tags:
  - "iam"
  - "federation"
  - "least-privilege"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Identity is the primary cloud control plane. Review human, service, and federated identities separately; a role name alone does not establish effective permissions.

## Prerequisites
- Approved read-only auditor role and resource scope.
- Current identity inventory and role-owner list.

## Review procedure
1. Enumerate human principals, workload identities, service principals, and federation trust relationships.
2. Identify permanent credentials, unused identities, wildcard actions/resources, and cross-account trust.
3. Check privilege duration, MFA or device controls, role-assumption conditions, and break-glass custody.
4. Compare effective permissions with documented ownership and remove privilege only through approved change control.

## Verification commands
~~~bash
aws iam get-account-authorization-details --filter User Role --profile audit-readonly
az role assignment list --all --query "[].{Role:roleDefinitionName,Scope:scope}" --output table
gcloud projects get-iam-policy YOUR_PROJECT_ID --format=json
~~~

Provider permissions and response sizes vary. Never save raw identity exports in a public repository.

## Troubleshooting
- Incomplete results often mean the auditor lacks organization-level visibility.
- Inherited roles may be invisible when inspecting only a single resource.

## Best practices
Use federation and workload identity, eliminate standing admin access, scope resources narrowly, and alert on trust-policy changes.

## Related resources
- [AWS IAM best practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)
- [Google Cloud IAM best practices](https://cloud.google.com/iam/docs/using-iam-securely)
