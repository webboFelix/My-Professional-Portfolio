---
title: "Interfaces, addressing, and routes"
slug: "interfaces-and-routes"
discipline: "networking"
category: "command"
description: "Check local addresses and route selection before investigating remote service failures."
difficulty: "Beginner"
platforms:
  - "Linux and Windows PowerShell"
tags:
  - "ipv4"
  - "ipv6"
  - "routing"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Address and routing checks establish which interface and next hop the host will use. Compare the result with the approved network design; do not infer reachability from an address alone.

## Prerequisites
- Standard shell permissions.
- Know the expected subnet, gateway, and VPN state for the host.

## Commands
~~~bash
ip -brief address
ip route
ip -6 route
~~~

~~~powershell
Get-NetIPConfiguration
Get-NetRoute -AddressFamily IPv4 | Sort-Object RouteMetric
Get-NetRoute -AddressFamily IPv6 | Sort-Object RouteMetric
~~~

## Procedure and verification
1. Confirm the expected interface is up and has the approved address and prefix.
2. Check the most-specific route and its next hop for the destination.
3. Compare route metrics and VPN interfaces with the change record.
4. Verify DNS and application-layer connectivity separately.

## Troubleshooting
- An address in the wrong prefix often indicates DHCP, VLAN, or VPN assignment issues.
- Multiple default routes require checking metrics and policy routing before changing anything.

## Best practices
Record interface and route changes through configuration management. Redact private addresses in public reports.

## Related resources
- [iproute2 documentation](https://docs.kernel.org/networking/)
- [Get-NetRoute reference](https://learn.microsoft.com/powershell/module/nettcpip/get-netroute)
