---
title: "VLAN and segmentation review"
slug: "segmentation-review"
discipline: "network-security"
category: "procedure"
description: "Compare configured VLANs and trunks with the approved segmentation matrix."
difficulty: "Intermediate"
platforms:
  - "Cisco IOS and managed switches"
tags:
  - "vlan"
  - "cisco"
  - "network-access-control"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Segmentation limits unnecessary east-west access. A VLAN is not a security boundary by itself; verify the routed ACL or firewall policy that controls traffic between zones.

## Prerequisites
- Approved VLAN-to-zone matrix and device inventory.
- Read-only operator role on the switch and firewall.

## Commands
~~~text
show vlan brief
show interfaces trunk
show access-lists
show ip route
~~~

These are inspection commands for Cisco IOS-style systems; exact command availability depends on platform and release. On RouterOS, use the device's documented read-only print commands for bridge VLAN and firewall rule state.

## Procedure and verification
1. Compare access-port assignments with the asset inventory.
2. Confirm only approved VLANs traverse each trunk.
3. Trace inter-VLAN flows through the routed policy enforcement point.
4. Test intended allow and deny paths using approved test hosts and logged change windows.

## Troubleshooting
- Native VLAN mismatches and stale port descriptions commonly obscure the actual boundary.
- A trunk that carries a VLAN does not prove clients can reach it; inspect routing and policy.

## Best practices
Use explicit allowed VLAN lists, disable unused ports through change control, document ownership, and alert on configuration drift.

## Related resources
- [Cisco VLAN configuration guide](https://www.cisco.com/c/en/us/support/docs/lan-switching/vlans/)
- [NIST Zero Trust Architecture](https://csrc.nist.gov/pubs/sp/800/207/final)
