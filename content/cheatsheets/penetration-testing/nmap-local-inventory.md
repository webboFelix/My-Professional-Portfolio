---
title: "Nmap: bounded local service inventory"
slug: "nmap-local-inventory"
discipline: "penetration-testing"
category: "tool"
description: "Use Nmap only against loopback or an explicitly approved lab host and interpret results conservatively."
difficulty: "Intermediate"
platforms:
  - "Nmap on Linux, macOS, or Windows"
tags:
  - "nmap"
  - "inventory"
  - "network-scanning"
  - "lab"
  - "open-source"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Nmap can inventory TCP services. This example targets loopback only; scanning any other host requires explicit written authorization and a defined rate and port scope.

## Prerequisites
- Nmap from the official download source.
- A local test service or isolated lab. Do not substitute a public or third-party address.

## Installation
Use the [official Nmap download page](https://nmap.org/download.html) for the operating system and verify the package using the publisher's documented process.

## Command
~~~bash
nmap -sV -p 1-1024 127.0.0.1
~~~

- sV requests service-version identification from selected ports.
- p 1-1024 limits the port range.
- 127.0.0.1 keeps the example on the local host.

## Output interpretation
Open means a service accepted the probe; closed means reachable but not listening; filtered means a response was blocked or absent. Version banners can be incomplete or misleading and are not proof of vulnerability.

## Verification and troubleshooting
Compare findings with the local service manager and expected application configuration. If permissions or host firewall behavior changes results, do not disable protections; use an approved lab setup.

## Best practices
Use an allow-listed target file, conservative timing, approved scan windows, and stop immediately when traffic reaches an out-of-scope address.

## Related resources
- [Nmap Reference Guide](https://nmap.org/book/man.html)
- [Nmap service/version detection](https://nmap.org/book/man-version-detection.html)
