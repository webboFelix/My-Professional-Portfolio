---
title: "Windows security event review"
slug: "event-log-review"
discipline: "windows"
category: "procedure"
description: "Query recent sign-in and audit events with bounded time windows and preserve event metadata."
difficulty: "Intermediate"
platforms:
  - "Windows PowerShell"
tags:
  - "event-logs"
  - "audit"
  - "incident-response"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Windows Event Log provides host-level evidence for authentication, policy, and service activity. Event IDs are contextual signals, not standalone proof of compromise. Correlate them with endpoint and identity-provider records.

## Prerequisites
- Read access to the Security log; elevated access may be required.
- A defined time range and a case or change identifier.

## Commands
~~~powershell
$start = (Get-Date).AddHours(-2)
Get-WinEvent -FilterHashtable @{
  LogName = 'Security'
  Id = 4624, 4625
  StartTime = $start
} -MaxEvents 200 |
  Select-Object TimeCreated, Id, ProviderName, MachineName, Message
~~~

4624 records a successful logon and 4625 a failed logon. Review logon type, account, source, and surrounding events; do not infer malicious activity from one event alone.

## Procedure and verification
1. Confirm audit policy and log retention are enabled for the required event categories.
2. Query the narrowest useful time window and preserve the original event record.
3. Normalize timestamps to UTC before correlating across hosts.
4. Verify any suspected gap against central log ingestion and endpoint health.

## Troubleshooting
- No matches can mean the time window is wrong, auditing is disabled, or events have rolled over.
- Access denied indicates insufficient log permissions; request approved access instead of weakening policy.

## Best practices
Forward security events to a protected SIEM, restrict who can clear logs, and retain evidence according to policy.

## Related resources
- [Windows security auditing](https://learn.microsoft.com/windows/security/threat-protection/auditing/basic-audit-logon-events)
- [Get-WinEvent reference](https://learn.microsoft.com/powershell/module/microsoft.powershell.diagnostics/get-winevent)
