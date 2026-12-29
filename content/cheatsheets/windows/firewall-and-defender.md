---
title: "Firewall and Defender verification"
slug: "firewall-and-defender"
discipline: "windows"
category: "configuration"
description: "Check effective Windows Firewall profiles, active rules, and endpoint protection indicators."
difficulty: "Intermediate"
platforms:
  - "Windows PowerShell"
tags:
  - "firewall"
  - "defender"
  - "configuration"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Verify the effective endpoint policy rather than relying on a local UI toggle. Group Policy, MDM, and endpoint security platforms may centrally control these settings.

## Prerequisites
- Read-only PowerShell session.
- Administrator rights only for policy changes; this guide's commands inspect state.

## Commands
~~~powershell
Get-NetFirewallProfile |
  Select-Object Name, Enabled, DefaultInboundAction, DefaultOutboundAction, LogFileName
Get-NetFirewallRule -PolicyStore ActiveStore |
  Where-Object Enabled -eq 'True' |
  Select-Object DisplayName, Profile, Direction, Action
Get-MpComputerStatus |
  Select-Object AntivirusEnabled, RealTimeProtectionEnabled, BehaviorMonitorEnabled
~~~

## Procedure and verification
1. Confirm Domain, Private, and Public profiles have the expected effective state.
2. Review enabled allow rules for business owner, source scope, and change record.
3. Compare Defender state and policy source with the endpoint-management console.
4. Validate approved changes on a test device before broad rollout.

## Troubleshooting
- The active rule store combines local and policy-delivered rules; inspect policy source before editing.
- Security products may suppress local controls to avoid conflict with centrally managed protection.

## Best practices
Prefer centrally managed baselines, narrowly scoped rules, tamper protection, and alerting for protection changes. Keep rollback and recovery access available.

## Related resources
- [Windows Firewall with Advanced Security](https://learn.microsoft.com/windows/security/operating-system-security/network-security/windows-firewall/)
- [Microsoft Defender Antivirus PowerShell](https://learn.microsoft.com/powershell/module/defender/)
