---
title: "Cloud audit logging and detection"
slug: "cloud-audit-and-detection"
discipline: "cloud-security"
category: "procedure"
description: "Confirm organization-wide audit coverage, retention, protected delivery, and alert ownership."
difficulty: "Advanced"
platforms:
  - "AWS CloudTrail, Azure Activity Log, Google Cloud Audit Logs"
tags:
  - "cloudtrail"
  - "sentinel"
  - "audit-logs"
  - "detection"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Cloud audit logs support incident response only when coverage, integrity, retention, and alert ownership are understood. Verify control-plane and data-plane events relevant to the workload.

## Prerequisites
- Read-only access to organization logging configuration and destination storage.
- An approved retention and incident-response policy.

## Commands
~~~bash
aws cloudtrail describe-trails --include-shadow-trails --profile audit-readonly
aws cloudtrail get-trail-status --name YOUR_TRAIL_ARN --profile audit-readonly
az monitor activity-log list --offset 1h --max-events 20 --output table
gcloud logging sinks list --project=YOUR_PROJECT_ID
~~~

## Procedure and verification
1. Confirm trails or sinks cover all required accounts, regions, projects, and subscriptions.
2. Verify delivery health, retention, access separation, and integrity protection.
3. Check representative events arrive in the SIEM with source, timestamp, principal, and resource fields intact.
4. Review alert rules, runbooks, owners, and false-positive handling.

## Troubleshooting
- A healthy trail can still omit data events or regions; inspect selectors and organization settings.
- Delayed ingestion can arise from provider delivery latency or collector errors.

## Best practices
Centralize logs into a separately controlled account/project, restrict deletion, monitor configuration changes, and exercise an incident query regularly.

## Related resources
- [AWS CloudTrail security best practices](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/best-practices-security.html)
- [Google Cloud Audit Logs](https://cloud.google.com/logging/docs/audit)
