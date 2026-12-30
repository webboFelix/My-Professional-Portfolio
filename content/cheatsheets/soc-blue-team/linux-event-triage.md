---
title: "Linux event triage"
slug: "linux-event-triage"
discipline: "soc-blue-team"
category: "command"
description: "Review recent warning and error events around a case time window while preserving the host and timezone context."
difficulty: "Beginner"
platforms:
  - "systemd journal"
tags:
  - "soc-blue-team"
  - "linux-event-triage"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Review recent warning and error events around a case time window while preserving the host and timezone context. This page is part of SOC and Blue Team Operations and is intended for authorized defensive administration.

## Prerequisites
- Approved SIEM access
- A documented alert runbook
- A case identifier and evidence-handling policy
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Forward security-relevant logs to a protected collector, synchronize host clocks, and define retention based on incident and privacy requirements.

## Basic commands
~~~sh
journalctl --since '2026-01-01 10:00:00 UTC' --until '2026-01-01 11:00:00 UTC' -p warning --no-pager
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
journalctl -u ssh.service --since '1 hour ago' --output short-iso --no-pager
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Correlate events with asset ownership, change records, and endpoint telemetry. Document hypotheses separately from observed facts.

## Practical example and expected output
Run the basic check against the approved environment. Journal entries include timestamps, priorities, and messages. Confirm the timezone and log source before building a cross-host timeline.

## Troubleshooting
No output may reflect retention, journal permissions, or a time-window mismatch. Verify ingestion health before concluding that no event occurred.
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
- [MITRE ATT&CK](https://attack.mitre.org/)
- [Linux event triage reference](https://www.freedesktop.org/software/systemd/man/latest/journalctl.html)
