---
title: "Windows Security event review"
slug: "windows-security-event-review"
discipline: "soc-blue-team"
category: "procedure"
description: "Query a bounded time range of security events on an authorized endpoint and preserve event identifiers for triage."
difficulty: "Intermediate"
platforms:
  - "Windows PowerShell Event Log"
tags:
  - "soc-blue-team"
  - "windows-security-event-review"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
Query a bounded time range of security events on an authorized endpoint and preserve event identifiers for triage. This page is part of SOC and Blue Team Operations and is intended for authorized defensive administration.

## Prerequisites
- Approved SIEM access
- A documented alert runbook
- A case identifier and evidence-handling policy
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Use centralized Windows Event Forwarding or the managed endpoint platform. Apply access controls and retention to avoid unauthorized exposure of account activity.

## Basic commands
~~~sh
Get-WinEvent -FilterHashtable @{LogName='Security'; StartTime=(Get-Date).AddHours(-1)} -MaxEvents 100 | Select-Object TimeCreated,Id,LevelDisplayName,MachineName
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
Get-WinEvent -ListLog Security | Select-Object LogName,RecordCount,LastWriteTime
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Correlate related events by host, logon session, and UTC-normalized time. Record query scope and case number in the investigation notes.

## Practical example and expected output
Run the basic check against the approved environment. The command returns at most 100 records with host and time fields. Event IDs require provider and policy context; do not infer malicious activity from one event.

## Troubleshooting
Access denial may require the approved event-reader group. Missing records can result from audit policy or retention settings.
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
- [Windows Security event review reference](https://learn.microsoft.com/windows/security/threat-protection/auditing/basic-audit-logon-events)
