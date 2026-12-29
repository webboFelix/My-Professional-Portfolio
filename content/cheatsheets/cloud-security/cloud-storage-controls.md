---
title: "Cloud storage exposure and encryption checks"
slug: "cloud-storage-controls"
discipline: "cloud-security"
category: "configuration"
description: "Read back object-storage public-access blocks, encryption state, and lifecycle controls."
difficulty: "Intermediate"
platforms:
  - "AWS S3, Azure Storage, Google Cloud Storage"
tags:
  - "s3"
  - "storage"
  - "encryption"
  - "data-protection"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Object-storage exposure can result from account policy, bucket/container policy, access points, or identity grants. Verify the effective control layers instead of relying on a single console indicator.

## Prerequisites
- Read-only role scoped to the named storage resource.
- A data owner and classification for the objects in scope.

## Commands
~~~bash
aws s3api get-public-access-block --bucket YOUR_BUCKET --profile audit-readonly
aws s3api get-bucket-encryption --bucket YOUR_BUCKET --profile audit-readonly
az storage account show --name YOUR_STORAGE_ACCOUNT --resource-group YOUR_RESOURCE_GROUP --query "{httpsOnly:enableHttpsTrafficOnly,minTls:minimumTlsVersion,publicBlob:allowBlobPublicAccess}" --output json
gcloud storage buckets describe gs://YOUR_BUCKET --format="yaml(iamConfiguration,versioning,retentionPolicy)"
~~~

Missing configuration responses should be investigated as gaps, not automatically treated as proof of public exposure. Check provider policy inheritance and resource policy separately.

## Procedure and verification
1. Confirm the bucket/container belongs to the intended account and data owner.
2. Review public access settings, resource policies, identity grants, encryption, key ownership, and retention.
3. Verify transport security and access logs are enabled.
4. Document any remediation proposal and test it in a non-production environment.

## Troubleshooting
- Permission errors can indicate an insufficient auditor role.
- A provider-managed encryption default does not establish key rotation or access separation.

## Best practices
Block public access at organization and account levels where compatible, use least-privilege policies, encrypt sensitive data with managed keys, and test recovery.

## Related resources
- [Amazon S3 security best practices](https://docs.aws.amazon.com/AmazonS3/latest/userguide/security-best-practices.html)
- [Azure Storage security recommendations](https://learn.microsoft.com/azure/storage/common/security-recommendations)
