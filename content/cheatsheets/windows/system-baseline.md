---
title: "System and identity baseline"
slug: "system-baseline"
discipline: "windows"
category: "command"
description: "Capture OS build, logged-on identity, network profile, and local protection state."
difficulty: "Beginner"
platforms:
  - "Windows PowerShell"
tags:
  - "inventory"
  - "powershell"
  - "endpoint"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Create an approved baseline before troubleshooting or changing a Windows host. PowerShell cmdlets return structured objects, which are easier to filter than parsing formatted console output.

## Prerequisites
- Windows PowerShell 5.1 or PowerShell 7.
- Standard user rights for most inventory commands.

## Commands
~~~powershell
Get-ComputerInfo | Select-Object CsName, WindowsProductName, WindowsVersion, OsBuildNumber
Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, LastBootUpTime
whoami.exe /all
Get-NetIPConfiguration
Get-MpComputerStatus | Select-Object AntivirusEnabled, RealTimeProtectionEnabled, AntivirusSignatureLastUpdated
~~~

The Defender cmdlet can be unavailable when the platform is not installed or management policy blocks local queries. Do not paste account SIDs or network details into public tickets.

## Procedure and verification
1. Record the asset identifier and UTC collection time.
2. Compare OS build and protection state with the organization's supported baseline.
3. Confirm the host is enrolled in its intended device-management and endpoint-monitoring services.

## Troubleshooting
- If a cmdlet is unavailable, check the Windows edition, PowerShell version, and module availability.
- A blank or stale signature timestamp should be checked against the endpoint-management console.

## Best practices
Use signed scripts, approved remoting, and least privilege. Avoid exporting the full output when only a few fields are needed.

## Related resources
- [Get-ComputerInfo reference](https://learn.microsoft.com/powershell/module/microsoft.powershell.management/get-computerinfo)
- [Microsoft Defender Antivirus](https://learn.microsoft.com/defender-endpoint/microsoft-defender-antivirus-windows)
