---
title: "Offline packet-capture review"
slug: "pcap-review"
discipline: "networking"
category: "tool"
description: "Inspect a supplied PCAP offline and build a bounded timeline without starting a live capture."
difficulty: "Intermediate"
platforms:
  - "Wireshark and tcpdump"
tags:
  - "wireshark"
  - "tcpdump"
  - "forensics"
  - "open-source"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
Packet captures can contain credentials, personal information, and internal addressing. Work on an approved copy, preserve the original hash, and begin with offline inspection rather than live interception.

## Prerequisites
- A case-approved PCAP file and documented chain of custody.
- Wireshark or tcpdump installed from its official distribution.

## Commands
~~~bash
sha256sum sample.pcap
tcpdump -nn -r sample.pcap
tcpdump -nn -r sample.pcap 'port 53'
~~~

In Wireshark, useful display filters include dns, tcp.flags.reset == 1, and tls.handshake.type == 1. Display filters do not alter the evidence file.

## Procedure and verification
1. Record the source, collection time, timezone, and SHA-256 hash.
2. Open the copy offline and note capture duration, interfaces, and truncation warnings.
3. Filter to the authorized question and preserve the filter text with exported findings.
4. Re-hash the original after analysis and keep any exports access-controlled.

## Troubleshooting
- A truncated capture may omit payloads; do not assume missing packets mean no activity.
- Encrypted TLS payloads remain encrypted without authorized session secrets.

## Best practices
Minimize access, avoid uploading captures to public services, and follow evidence-retention policy.

## Related resources
- [Wireshark display-filter reference](https://www.wireshark.org/docs/dfref/)
- [tcpdump manual](https://www.tcpdump.org/manpages/tcpdump.1.html)
