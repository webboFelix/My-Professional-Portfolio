import { extendCloudAndNetworkSeed } from "./cheatsheetTaxonomy.js";
import { additionalCybersecurityDomains } from "./cheatsheetSecurityDomains.js";

const linux = {
  slug: "linux",
  title: "Linux Administration & Security",
  description: "Practical host inventory, service hardening, firewall review, and log verification for Linux systems.",
  overview: "Linux hosts power servers, containers, and security tooling. Reliable administration starts with a known baseline, narrowly scoped privileges, and observable changes. These guides use read-oriented checks and clearly identify commands that alter system state.",
  icon: "linux",
  objectives: ["Inventory a Linux host", "Review SSH and firewall posture", "Find service and authentication events"],
  prerequisites: ["A Linux shell", "sudo only for commands explicitly marked privileged", "An approved host or isolated VM"],
  technologies: ["Ubuntu", "Debian", "RHEL", "systemd", "OpenSSH", "nftables", "UFW"],
  resources: [
    { title: "Ubuntu Server documentation", url: "https://ubuntu.com/server/docs" },
    { title: "OpenSSH manual pages", url: "https://man.openbsd.org/sshd_config" },
  ],
  tags: ["linux", "ubuntu", "debian", "rhel", "hardening"],
  sections: [
    {
      slug: "host-inventory",
      title: "Host inventory and baseline",
      summary: "Collect OS, identity, network-listener, mount, and failed-service facts before making changes.",
      kind: "command",
      platform: "Linux: Ubuntu, Debian, RHEL, Fedora",
      difficulty: "Beginner",
      tags: ["inventory", "systemd", "network"],
      markdown: `## Overview
Build a repeatable, read-only host baseline before patching or changing configuration. Compare the output with the approved inventory and change record; redact hostnames and addresses before sharing it outside the operations team.

## Prerequisites
- A shell account on the host. Commands that reveal owning processes may require sudo.
- Use an authorized system; do not copy private keys, environment files, or secret-bearing process arguments into reports.

## Installation
These commands use standard tools shipped by common systemd-based distributions. On minimal images, install packages only through the organization-approved package repository.

## Commands
~~~bash
id
cat /etc/os-release
uname -r
ip -brief address
ip route
ss -tulpn
systemctl --failed
findmnt --real
~~~

The listener listing can reveal process names; run it with sudo only when required and keep output restricted. Do not treat an open port alone as proof of a vulnerability.

## Procedure and verification
1. Record the host asset ID, collection time in UTC, and change/ticket reference.
2. Compare OS release, kernel, addresses, mounts, and listeners with the approved baseline.
3. Confirm failed units have an owner and documented disposition; verify each unexpected listener with its service owner.

## Troubleshooting
- If systemctl is unavailable, the host may use a container or non-systemd init; inspect its documented service manager instead.
- If ss omits process names, repeat only with approved elevated access.

## Best practices
Prefer package-manager inventory and signed repositories. Keep collection read-only and store results with least privilege.

## Related resources
- [Linux man-pages](https://man7.org/linux/man-pages/)
- [systemd documentation](https://systemd.io/)
`,
    },
    {
      slug: "ssh-hardening",
      title: "OpenSSH server hardening",
      summary: "Review effective sshd settings, validate configuration, and apply changes without losing recovery access.",
      kind: "configuration",
      platform: "Linux: systemd and OpenSSH",
      difficulty: "Intermediate",
      tags: ["ssh", "configuration", "remote-access"],
      markdown: `## Overview
SSH is an administrative boundary. Restrict who can connect, prefer managed public-key or hardware-backed authentication, and keep an out-of-band recovery path. Exact directives and defaults vary by OpenSSH release.

## Prerequisites
- A maintenance window and an existing console or out-of-band recovery path.
- An administrator account with sudo. Do not edit the server using a session that is your only recovery path.

## Configuration
The main file is commonly /etc/ssh/sshd_config; drop-in files under /etc/ssh/sshd_config.d may override it. Example policy fragment:

~~~text
PermitRootLogin no
PubkeyAuthentication yes
PasswordAuthentication no
AllowGroups ssh-admins
MaxAuthTries 4
~~~

Apply password-authentication changes only after confirming every required administrator has a tested key and the access policy permits it. Do not place private keys in the server configuration.

## Commands
~~~bash
sudo sshd -t
sudo sshd -T | grep -E 'permitrootlogin|passwordauthentication|pubkeyauthentication|allowgroups'
~~~

The first command validates syntax; the second prints effective values. Run these on the target host.

## Procedure and verification
1. Save a permission-restricted backup of the current configuration.
2. Make one reviewed change at a time; validate with sshd -t before reload.
3. Keep the current session open, start a second test session from an approved workstation, then verify authentication and audit logs.
4. Reload the service using the distribution's documented unit name only after the second session succeeds.

## Troubleshooting and rollback
If validation fails, do not reload. Restore the backup from the console, validate again, and record the reason. A reload that interrupts access requires console recovery.

## Best practices
Use centralized identity where available, constrain administrative source networks, rotate keys through the approved lifecycle, and monitor authentication failures.

## Related resources
- [OpenSSH sshd_config manual](https://man.openbsd.org/sshd_config)
- [Ubuntu OpenSSH server guide](https://documentation.ubuntu.com/server/how-to/security/openssh-server/)
`,
    },
    {
      slug: "firewall-and-logs",
      title: "Host firewall and security logs",
      summary: "Inspect active firewall policy and investigate authentication or service events without changing rules.",
      kind: "procedure",
      platform: "Linux: UFW, nftables, systemd",
      difficulty: "Intermediate",
      tags: ["firewall", "nftables", "logs", "incident-response"],
      markdown: `## Overview
Host firewalls reduce unnecessary reachability; logs establish what the system observed. First inspect the active ruleset and service logs. This guide deliberately avoids applying firewall changes remotely because a mistaken rule can lock out administrators.

## Prerequisites
- Read access to system logs; sudo may be required.
- A documented management path and approved change window before changing policy.

## Configuration locations
- UFW: /etc/ufw/ and /etc/default/ufw.
- nftables: commonly /etc/nftables.conf and distribution-specific include directories.
- Authentication logs vary: journal, /var/log/auth.log, or /var/log/secure.

## Commands
~~~bash
sudo ufw status verbose
sudo nft list ruleset
sudo journalctl -p warning -b --no-pager
sudo journalctl -u ssh.service --since "2 hours ago" --no-pager
~~~

On distributions whose SSH unit is named sshd, substitute that unit. Treat firewall output and logs as operationally sensitive.

## Procedure and verification
1. Capture the effective ruleset and identify the default inbound policy.
2. Map each allowed service to an owner, purpose, and approved source range.
3. Correlate service events with the change timeline; preserve timestamps and host time-zone context.
4. Re-check the active ruleset after any approved change and verify required management access from a second session.

## Troubleshooting
- An empty UFW listing can mean UFW is inactive; it does not prove that nftables or an upstream firewall is absent.
- Missing journal entries may reflect retention or forwarding policy; check the central logging service.

## Best practices
Keep rules source-specific, document an emergency rollback, forward logs to a protected collector, and alert on unexpected policy changes.

## Related resources
- [nftables project wiki](https://wiki.nftables.org/)
- [UFW manual](https://manpages.ubuntu.com/manpages/noble/en/man8/ufw.8.html)
`,
    },
  ],
};

const windows = {
  slug: "windows",
  title: "Windows Administration & Security",
  description: "PowerShell-first Windows inventory, event review, Defender status, and firewall validation.",
  overview: "Windows security operations combine identity policy, endpoint protection, centralized event collection, and careful PowerShell administration. Use read-only discovery first and separate Windows PowerShell from legacy CMD workflows.",
  icon: "windows",
  objectives: ["Collect a Windows host baseline", "Review security events and Defender status", "Verify effective firewall profiles"],
  prerequisites: ["Windows 10/11 or Windows Server", "PowerShell 5.1 or later", "Administrator rights only where stated"],
  technologies: ["PowerShell", "Windows Event Log", "Microsoft Defender", "Windows Firewall", "Active Directory"],
  resources: [
    { title: "Microsoft Learn: Windows security", url: "https://learn.microsoft.com/windows/security/" },
    { title: "PowerShell documentation", url: "https://learn.microsoft.com/powershell/" },
  ],
  tags: ["windows", "powershell", "defender", "event-logs"],
  sections: [
    {
      slug: "system-baseline",
      title: "System and identity baseline",
      summary: "Capture OS build, logged-on identity, network profile, and local protection state.",
      kind: "command",
      platform: "Windows PowerShell",
      difficulty: "Beginner",
      tags: ["inventory", "powershell", "endpoint"],
      markdown: `## Overview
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
`,
    },
    {
      slug: "event-log-review",
      title: "Windows security event review",
      summary: "Query recent sign-in and audit events with bounded time windows and preserve event metadata.",
      kind: "procedure",
      platform: "Windows PowerShell",
      difficulty: "Intermediate",
      tags: ["event-logs", "audit", "incident-response"],
      markdown: `## Overview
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
`,
    },
    {
      slug: "firewall-and-defender",
      title: "Firewall and Defender verification",
      summary: "Check effective Windows Firewall profiles, active rules, and endpoint protection indicators.",
      kind: "configuration",
      platform: "Windows PowerShell",
      difficulty: "Intermediate",
      tags: ["firewall", "defender", "configuration"],
      markdown: `## Overview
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
`,
    },
  ],
};

const networking = {
  slug: "networking",
  title: "Networking Fundamentals",
  description: "Understand interfaces, routes, DNS, TLS, and packet evidence across common operating systems.",
  overview: "Network troubleshooting is most effective when it follows the path from local interface and route to name resolution, transport, and application. Capture only approved traffic and protect packet files because they can contain sensitive data.",
  icon: "router",
  objectives: ["Trace host addressing and routes", "Verify DNS and TLS behavior", "Read an approved packet capture"],
  prerequisites: ["A shell or PowerShell", "Permission to inspect the host or capture", "A supplied sample PCAP for offline analysis"],
  technologies: ["TCP/IP", "IPv4", "IPv6", "DNS", "TLS", "Wireshark", "tcpdump"],
  resources: [
    { title: "RFC 9293: TCP", url: "https://www.rfc-editor.org/rfc/rfc9293" },
    { title: "Wireshark User's Guide", url: "https://www.wireshark.org/docs/wsug_html_chunked/" },
  ],
  tags: ["networking", "tcp-ip", "dns", "tls", "pcap"],
  sections: [
    {
      slug: "interfaces-and-routes",
      title: "Interfaces, addressing, and routes",
      summary: "Check local addresses and route selection before investigating remote service failures.",
      kind: "command",
      platform: "Linux and Windows PowerShell",
      difficulty: "Beginner",
      tags: ["ipv4", "ipv6", "routing"],
      markdown: `## Overview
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
`,
    },
    {
      slug: "dns-and-tls",
      title: "DNS and TLS verification",
      summary: "Separate name-resolution failures from certificate, SNI, and transport issues.",
      kind: "procedure",
      platform: "Linux, macOS, and Windows",
      difficulty: "Intermediate",
      tags: ["dns", "tls", "certificates"],
      markdown: `## Overview
DNS answers, TCP reachability, and TLS validation are distinct checks. Use an organization-approved hostname and resolver; avoid collecting unrelated records or probing third-party infrastructure.

## Prerequisites
- An authorized hostname and expected DNS resolver.
- OpenSSL or the platform's standard DNS client.

## Commands
~~~bash
dig A YOUR_APPROVED_HOST
dig AAAA YOUR_APPROVED_HOST
openssl s_client -connect YOUR_APPROVED_HOST:443 -servername YOUR_APPROVED_HOST -brief </dev/null
~~~

~~~powershell
Resolve-DnsName YOUR_APPROVED_HOST
Test-NetConnection YOUR_APPROVED_HOST -Port 443
~~~

Do not disable certificate validation to make a connection appear healthy. Keep the hostname in the TLS SNI field so the intended certificate is presented.

## Procedure and verification
1. Compare A and AAAA answers with the expected DNS zone and TTL.
2. Confirm the TCP test reaches the intended service endpoint.
3. Inspect certificate subject/SAN, issuer, validity period, and chain errors.
4. Repeat from the approved client network if split-horizon DNS is used.

## Troubleshooting
- A DNS answer can be stale until its TTL expires.
- A certificate mismatch often means incorrect SNI, proxy routing, or deployment configuration.

## Best practices
Use managed DNS, automate certificate renewal, monitor expiry, and protect resolver logs.

## Related resources
- [DNS RFC index](https://www.rfc-editor.org/rfc/rfc1035)
- [OpenSSL s_client documentation](https://docs.openssl.org/3.0/man1/openssl-s_client/)
`,
    },
    {
      slug: "pcap-review",
      title: "Offline packet-capture review",
      summary: "Inspect a supplied PCAP offline and build a bounded timeline without starting a live capture.",
      kind: "tool",
      platform: "Wireshark and tcpdump",
      difficulty: "Intermediate",
      tags: ["wireshark", "tcpdump", "forensics", "open-source"],
      markdown: `## Overview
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
`,
    },
  ],
};

const networkSecurity = {
  slug: "network-security",
  title: "Network Security",
  description: "Review segmentation, firewall policy, secure remote access, and verification workflows.",
  overview: "Network security reduces blast radius through explicit trust boundaries, narrow policy, and observable enforcement. Make changes through change control and validate them from both allowed and denied test paths.",
  icon: "network",
  objectives: ["Review segmentation and VLAN boundaries", "Validate firewall policy safely", "Assess remote-access VPN configuration"],
  prerequisites: ["Approved network diagrams and policy", "Read-only access to managed devices", "A tested rollback path for changes"],
  technologies: ["Cisco IOS", "MikroTik RouterOS", "FortiGate", "pfSense", "OPNsense", "WireGuard", "OpenVPN"],
  resources: [
    { title: "NIST SP 800-207: Zero Trust Architecture", url: "https://csrc.nist.gov/pubs/sp/800/207/final" },
    { title: "CISA network segmentation guidance", url: "https://www.cisa.gov/resources-tools/resources/secure-cloud-business-applications-scba" },
  ],
  tags: ["firewalls", "segmentation", "vpn", "zero-trust"],
  sections: [
    {
      slug: "segmentation-review",
      title: "VLAN and segmentation review",
      summary: "Compare configured VLANs and trunks with the approved segmentation matrix.",
      kind: "procedure",
      platform: "Cisco IOS and managed switches",
      difficulty: "Intermediate",
      tags: ["vlan", "cisco", "network-access-control"],
      markdown: `## Overview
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
`,
    },
    {
      slug: "firewall-policy-review",
      title: "Firewall policy review and validation",
      summary: "Reduce stale and overly broad rules using owner, purpose, source, destination, and expiry evidence.",
      kind: "configuration",
      platform: "FortiGate, pfSense, OPNsense, Linux",
      difficulty: "Advanced",
      tags: ["firewall", "acl", "change-control"],
      markdown: `## Overview
A firewall review is an authorization exercise: every rule should have an owner, business purpose, narrow source and destination, service, and review date. Do not paste an example rule into production without platform-specific review.

## Prerequisites
- Read-only configuration export and approved traffic-flow matrix.
- Change ticket, backup, and console access before any policy change.

## Configuration review checklist
- Confirm default-deny behavior at the zone boundary.
- Identify any-any rules, expired exceptions, shadowed rules, and unused objects.
- Check rule order, NAT interaction, logging, and IPv4/IPv6 parity.
- Verify management access is isolated from user and guest networks.

## Safe validation
Use the platform's candidate configuration or syntax-check mode before commit. For Linux nftables, validate a prepared file without applying it:

~~~bash
sudo nft --check --file ./reviewed-ruleset.nft
~~~

The check confirms syntax, not that the policy is correct or harmless. Applying rules is intentionally omitted from this public reference.

## Procedure and verification
1. Map each rule to a signed approval and service owner.
2. Review hit counters over a representative period; preserve the export securely.
3. Propose a narrowly scoped change and evaluate both permitted and denied paths.
4. Apply only through the device's documented change process; verify logs and rollback readiness.

## Best practices
Use short-lived exceptions, centralized policy review, configuration backups, and change-detection alerts.

## Related resources
- [nftables manual](https://netfilter.org/projects/nftables/manpage.html)
- [pfSense documentation](https://docs.netgate.com/pfsense/en/latest/)
`,
    },
    {
      slug: "remote-access-vpn",
      title: "Remote-access VPN security review",
      summary: "Check identity, cryptographic profile, routing scope, device posture, and disconnect behavior.",
      kind: "configuration",
      platform: "WireGuard and OpenVPN",
      difficulty: "Intermediate",
      tags: ["vpn", "wireguard", "openvpn", "identity"],
      markdown: `## Overview
Remote access should authenticate a named user and managed device, apply least-privilege routes, and provide auditable session lifecycle. VPN encryption does not replace endpoint security or application authorization.

## Prerequisites
- Approved VPN service and configuration owner.
- Read-only access to client and server policy; never share private keys or exported user profiles.

## Configuration review
For WireGuard, verify each peer has a unique key and narrowly scoped AllowedIPs. Store PrivateKey in an OS-protected secret location; do not include it in documentation, source control, or support tickets. For OpenVPN, review the server's current TLS profile and certificate lifecycle against its official version documentation.

## Commands
~~~bash
wg show
openvpn --version
~~~

These commands report local status or version; they do not establish that the policy is correct.

## Procedure and verification
1. Confirm MFA and device posture requirements are enforced by the identity gateway.
2. Compare assigned routes and DNS settings with the user's role.
3. Verify disconnect revokes access and that session events reach the central log service.
4. Test split-tunnel and full-tunnel behavior only on approved test endpoints.

## Troubleshooting
- A connected tunnel with no application access may reflect route, DNS, or authorization policy.
- Stale peer configuration should be revoked through the managed control plane, not by sharing keys.

## Best practices
Rotate credentials on schedule and incident, use per-user identities, restrict administrative access, and retain only necessary session logs.

## Related resources
- [WireGuard quick start](https://www.wireguard.com/quickstart/)
- [OpenVPN documentation](https://openvpn.net/community-resources/)
`,
    },
  ],
};

const cloudComputing = {
  slug: "cloud-computing",
  title: "Cloud & Cloud Security",
  description: "Use AWS, Azure, and Google Cloud CLIs for identity-aware, read-only inventory and verification.",
  overview: "Cloud platforms expose services through identities, APIs, and policy layers. Keep profiles separated, prefer short-lived federation, and verify which account and project a command targets before querying resources.",
  icon: "cloud",
  objectives: ["Confirm active cloud identity and scope", "Use named CLI profiles", "Review inventory without exposing credentials"],
  prerequisites: ["Organization-approved read-only role", "Official CLI installation", "A known account, subscription, or project identifier"],
  technologies: ["AWS", "Microsoft Azure", "Google Cloud", "AWS CLI", "Azure CLI", "gcloud"],
  resources: [
    { title: "AWS CLI User Guide", url: "https://docs.aws.amazon.com/cli/latest/userguide/" },
    { title: "Azure CLI documentation", url: "https://learn.microsoft.com/cli/azure/" },
    { title: "Google Cloud CLI documentation", url: "https://cloud.google.com/sdk/docs" },
  ],
  tags: ["cloud", "aws", "azure", "gcp", "cli"],
  sections: [
    {
      slug: "aws-cli-identity",
      title: "AWS CLI profiles and identity",
      summary: "Install the supported AWS CLI, select a named profile, and verify caller identity before work.",
      kind: "tool",
      platform: "AWS CLI v2",
      difficulty: "Beginner",
      tags: ["aws", "aws-cli", "iam", "sts", "open-source"],
      markdown: `## Overview
Named profiles reduce accidental cross-account changes. Prefer IAM Identity Center or another organization-approved short-lived federation flow over long-lived access keys.

## Prerequisites
- AWS CLI v2 from the official installer.
- A named profile provisioned through the organization's identity process.
- Read-only role permission for the intended account.

## Installation and configuration
Install from the [official AWS CLI v2 guide](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html). Configure federation using the organization's instructions; never paste credentials into chat or commit credentials files.

## Commands
~~~bash
aws --version
aws configure list --profile audit-readonly
aws sts get-caller-identity --profile audit-readonly
~~~

The final command should show the expected account and assumed role. Treat the returned account identifier as internal information.

## Procedure and verification
1. Confirm the profile and active region.
2. Verify account and principal with STS before every review workflow.
3. Stop if the returned account or role is unexpected.

## Troubleshooting
- Expired SSO sessions require the approved SSO login flow.
- A missing profile usually indicates an incorrect local configuration path or profile name.

## Best practices
Use separate profiles for environments, short-lived sessions, least-privilege roles, and redacted terminal logs.

## Related resources
- [AWS CLI configuration](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html)
- [AWS IAM Identity Center](https://docs.aws.amazon.com/singlesignon/latest/userguide/what-is.html)
`,
    },
    {
      slug: "azure-cli-inventory",
      title: "Azure CLI account and role inventory",
      summary: "Verify the signed-in tenant and subscription before reviewing Azure resources and RBAC assignments.",
      kind: "tool",
      platform: "Azure CLI",
      difficulty: "Beginner",
      tags: ["azure", "entra-id", "rbac", "cli", "open-source"],
      markdown: `## Overview
Azure CLI context includes a tenant and subscription. Confirm both before querying or changing resources. This guide uses inventory commands only.

## Prerequisites
- Azure CLI installed from Microsoft documentation.
- An organization-approved read-only role and expected tenant/subscription IDs.

## Commands
~~~bash
az version
az account show --output table
az account list --query "[].{Name:name,Subscription:id,State:state,Tenant:tenantId}" --output table
az role assignment list --assignee YOUR_USER_OBJECT_ID --all --query "[].{Role:roleDefinitionName,Scope:scope}" --output table
~~~

Review role scope carefully; a role at management-group scope can affect many subscriptions. Do not export access tokens.

## Procedure and verification
1. Confirm the active tenant and subscription against the ticket.
2. Review role assignments for the approved user or managed identity.
3. Compare scope and role with the least-privilege matrix.
4. Verify findings in the Azure portal or Resource Graph using the same identity.

## Troubleshooting
- An empty role result may reflect missing directory permissions or an incorrect object ID.
- A disabled subscription is not an indication that the tenant is correct.

## Best practices
Prefer PIM-eligible roles and managed identities, remove standing privilege, and monitor role changes with Azure Activity Logs.

## Related resources
- [Azure CLI reference](https://learn.microsoft.com/cli/azure/reference-index)
- [Azure RBAC overview](https://learn.microsoft.com/azure/role-based-access-control/overview)
`,
    },
    {
      slug: "gcloud-project-context",
      title: "Google Cloud CLI project context",
      summary: "Verify gcloud account, configuration, and project before reading IAM policy.",
      kind: "tool",
      platform: "Google Cloud CLI",
      difficulty: "Beginner",
      tags: ["gcp", "gcloud", "iam", "audit"],
      markdown: `## Overview
The active gcloud account and project determine which resources are queried. Check both explicitly and use a read-only organization role.

## Prerequisites
- Google Cloud CLI installed from the official SDK documentation.
- A federated or organization-managed account with approved read-only access.

## Commands
~~~bash
gcloud version
gcloud auth list
gcloud config list --format='text(core.account,core.project,compute.region)'
gcloud projects get-iam-policy YOUR_PROJECT_ID --format=json
~~~

IAM policy output can expose internal principals and project structure. Store it only in approved locations and redact before sharing.

## Procedure and verification
1. Confirm the active account and project with the request owner.
2. Inspect inherited organization and folder policy as well as project bindings.
3. Compare principals and roles with approved workload owners.
4. Record collection time and CLI version for reproducibility.

## Troubleshooting
- Permission denied may indicate the wrong account or missing policy viewer role.
- A project ID typo can query an unintended project; verify it before proceeding.

## Best practices
Use workforce identity federation, short-lived credentials, separate configurations, and Cloud Audit Logs for access review.

## Related resources
- [Install the Google Cloud CLI](https://cloud.google.com/sdk/docs/install)
- [Google Cloud IAM overview](https://cloud.google.com/iam/docs/overview)
`,
    },
  ],
};

const cloudSecurity = {
  slug: "cloud-security",
  title: "Cloud Security",
  description: "Review cloud identity, storage protection, key management, logging, and workload controls.",
  overview: "Cloud security is shared between the provider and customer. Validate the effective account boundary, identity policy, data exposure controls, audit coverage, and recovery design for each workload.",
  icon: "cloud-cog",
  objectives: ["Review cloud identity and least privilege", "Verify storage and encryption controls", "Check audit-log coverage and alerting"],
  prerequisites: ["Approved read-only cloud role", "Named account and resource scope", "Provider documentation for the deployed service version"],
  technologies: ["AWS IAM", "S3", "CloudTrail", "Azure Entra ID", "Key Vault", "Google Cloud IAM", "Cloud Audit Logs"],
  resources: [
    { title: "AWS Well-Architected Security Pillar", url: "https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/welcome.html" },
    { title: "Azure security benchmark", url: "https://learn.microsoft.com/security/benchmark/azure/" },
    { title: "Google Cloud security foundations", url: "https://cloud.google.com/architecture/framework/security" },
  ],
  tags: ["cloud-security", "iam", "encryption", "logging"],
  sections: [
    {
      slug: "cloud-identity-review",
      title: "Cloud identity and least-privilege review",
      summary: "Trace human and workload identities, trust boundaries, privilege duration, and stale access.",
      kind: "procedure",
      platform: "AWS, Azure, Google Cloud",
      difficulty: "Advanced",
      tags: ["iam", "federation", "least-privilege"],
      markdown: `## Overview
Identity is the primary cloud control plane. Review human, service, and federated identities separately; a role name alone does not establish effective permissions.

## Prerequisites
- Approved read-only auditor role and resource scope.
- Current identity inventory and role-owner list.

## Review procedure
1. Enumerate human principals, workload identities, service principals, and federation trust relationships.
2. Identify permanent credentials, unused identities, wildcard actions/resources, and cross-account trust.
3. Check privilege duration, MFA or device controls, role-assumption conditions, and break-glass custody.
4. Compare effective permissions with documented ownership and remove privilege only through approved change control.

## Verification commands
~~~bash
aws iam get-account-authorization-details --filter User Role --profile audit-readonly
az role assignment list --all --query "[].{Role:roleDefinitionName,Scope:scope}" --output table
gcloud projects get-iam-policy YOUR_PROJECT_ID --format=json
~~~

Provider permissions and response sizes vary. Never save raw identity exports in a public repository.

## Troubleshooting
- Incomplete results often mean the auditor lacks organization-level visibility.
- Inherited roles may be invisible when inspecting only a single resource.

## Best practices
Use federation and workload identity, eliminate standing admin access, scope resources narrowly, and alert on trust-policy changes.

## Related resources
- [AWS IAM best practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)
- [Google Cloud IAM best practices](https://cloud.google.com/iam/docs/using-iam-securely)
`,
    },
    {
      slug: "cloud-storage-controls",
      title: "Cloud storage exposure and encryption checks",
      summary: "Read back object-storage public-access blocks, encryption state, and lifecycle controls.",
      kind: "configuration",
      platform: "AWS S3, Azure Storage, Google Cloud Storage",
      difficulty: "Intermediate",
      tags: ["s3", "storage", "encryption", "data-protection"],
      markdown: `## Overview
Object-storage exposure can result from account policy, bucket/container policy, access points, or identity grants. Verify the effective control layers instead of relying on a single console indicator.

## Prerequisites
- Read-only role scoped to the named storage resource.
- A data owner and classification for the objects in scope.

## Commands
~~~bash
aws s3api get-public-access-block --bucket YOUR_BUCKET --profile audit-readonly
aws s3api get-bucket-encryption --bucket YOUR_BUCKET --profile audit-readonly
az storage account show --name YOUR_STORAGE_ACCOUNT --resource-group YOUR_RESOURCE_GROUP --query "{httpsOnly:enableHttpsTrafficOnly,minTls:minimumTlsVersion,publicBlob:allowBlobPublicAccess}" --output json
gcloud storage buckets describe gs://YOUR_BUCKET --format="yaml(iamConfiguration,versioning,retentionPolicy)"
~~~

Missing configuration responses should be investigated as gaps, not automatically treated as proof of public exposure. Check provider policy inheritance and resource policy separately.

## Procedure and verification
1. Confirm the bucket/container belongs to the intended account and data owner.
2. Review public access settings, resource policies, identity grants, encryption, key ownership, and retention.
3. Verify transport security and access logs are enabled.
4. Document any remediation proposal and test it in a non-production environment.

## Troubleshooting
- Permission errors can indicate an insufficient auditor role.
- A provider-managed encryption default does not establish key rotation or access separation.

## Best practices
Block public access at organization and account levels where compatible, use least-privilege policies, encrypt sensitive data with managed keys, and test recovery.

## Related resources
- [Amazon S3 security best practices](https://docs.aws.amazon.com/AmazonS3/latest/userguide/security-best-practices.html)
- [Azure Storage security recommendations](https://learn.microsoft.com/azure/storage/common/security-recommendations)
`,
    },
    {
      slug: "cloud-audit-and-detection",
      title: "Cloud audit logging and detection",
      summary: "Confirm organization-wide audit coverage, retention, protected delivery, and alert ownership.",
      kind: "procedure",
      platform: "AWS CloudTrail, Azure Activity Log, Google Cloud Audit Logs",
      difficulty: "Advanced",
      tags: ["cloudtrail", "sentinel", "audit-logs", "detection"],
      markdown: `## Overview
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
`,
    },
  ],
};

const webSecurity = {
  slug: "web-security",
  title: "Web Application Security",
  description: "Review transport, headers, session controls, authorization, and API validation with safe test cases.",
  overview: "Web security is a lifecycle of design review, safe testing, and remediation validation. Use a staging deployment and test accounts; never submit payloads or automated scans to systems without explicit authorization.",
  icon: "globe",
  objectives: ["Verify browser security headers", "Review cookie and session policy", "Assess API authorization and input validation"],
  prerequisites: ["A staging application or authorized test scope", "Test accounts with distinct roles", "A documented rollback and data-handling plan"],
  technologies: ["HTTP", "TLS", "CSP", "CORS", "CSRF", "OAuth 2.0", "OpenID Connect", "OWASP ASVS"],
  resources: [
    { title: "OWASP ASVS", url: "https://owasp.org/www-project-application-security-verification-standard/" },
    { title: "OWASP Cheat Sheet Series", url: "https://cheatsheetseries.owasp.org/" },
  ],
  tags: ["web", "owasp", "http", "sessions", "api"],
  sections: [
    {
      slug: "security-headers",
      title: "HTTP security-header verification",
      summary: "Inspect response headers on an owned or approved staging host and compare them with application behavior.",
      kind: "command",
      platform: "curl and browser developer tools",
      difficulty: "Beginner",
      tags: ["headers", "csp", "hsts", "https"],
      markdown: `## Overview
Security headers express browser-side protections. Their values must match the application's resources and deployment topology; copying a strict policy without testing can break legitimate features.

## Prerequisites
- A hostname owned by your organization or explicitly included in the test scope.
- A staging environment where policy changes can be tested.

## Commands
~~~bash
curl --silent --show-error --head https://YOUR_APPROVED_HOST
~~~

Review Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy, and frame protections. A HEAD response may differ from a page response; verify a representative route in browser developer tools.

## Procedure and verification
1. Confirm HTTPS redirect and certificate validity.
2. Record current headers and identify the layer that sets each value.
3. Test a proposed CSP in report-only mode where supported, then evaluate reports.
4. Confirm scripts, styles, APIs, embeds, and authentication flows continue to work after an approved rollout.

## Troubleshooting
- Duplicate headers can arise from both proxy and application configuration.
- HSTS should not be enabled with long duration until all required subdomains are ready for HTTPS.

## Best practices
Use nonce/hash-based script policies where practical, avoid unsafe-inline, and monitor policy violations without collecting sensitive data.

## Related resources
- [OWASP Secure Headers Project](https://owasp.org/www-project-secure-headers/)
- [MDN HTTP headers](https://developer.mozilla.org/docs/Web/HTTP/Headers)
`,
    },
    {
      slug: "session-and-csrf-review",
      title: "Session, cookie, and CSRF review",
      summary: "Assess cookie flags, session lifecycle, CSRF defenses, and origin validation using test accounts.",
      kind: "procedure",
      platform: "Browser and application test environment",
      difficulty: "Intermediate",
      tags: ["sessions", "cookies", "csrf", "authentication"],
      markdown: `## Overview
Session controls should bind authentication to a protected, unpredictable credential and revoke it on logout, expiry, or account recovery. CSRF protections must match the application's cookie and request model.

## Prerequisites
- A staging deployment, written scope, and two test accounts with different roles.
- Browser developer tools; use only synthetic data.

## Review procedure
1. Inspect Set-Cookie for Secure, HttpOnly, SameSite, Path, expiry, and unnecessary Domain attributes.
2. Verify login rotates the session and logout invalidates it server-side.
3. Check expiry, password-change revocation, and disabled-account behavior.
4. For state-changing requests, verify same-origin checks or CSRF tokens and confirm cross-origin requests fail.
5. Test role boundaries with the two accounts; do not use real user sessions.

## Verification
Confirm tests produce generic authentication failures, no credential in URLs or browser storage, and no-cache behavior for private responses.

## Troubleshooting
- SameSite does not replace server-side authorization or origin validation.
- A cookie disappearing in the browser does not prove its server-side session was revoked.

## Best practices
Keep tokens out of JavaScript when possible, enforce authorization on every API request, and audit events without recording secrets.

## Related resources
- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
`,
    },
    {
      slug: "api-authorization-review",
      title: "API authorization and input validation",
      summary: "Test object-level authorization, schema validation, rate limits, and error handling with synthetic records.",
      kind: "procedure",
      platform: "REST and GraphQL APIs",
      difficulty: "Advanced",
      tags: ["api", "authorization", "validation", "owasp-api"],
      markdown: `## Overview
An authenticated API request still needs object-level authorization. Validate every read and write against the caller's role and resource ownership, then reject malformed or unexpected fields.

## Prerequisites
- Written authorization for the staging API.
- Synthetic data, test accounts with different access levels, and a request log.

## Test procedure
1. Build an endpoint inventory from the API specification and observed application routes.
2. For each object ID, verify the owner can access it and another test account cannot.
3. Submit missing, wrong-type, oversized, and unexpected fields; expect a bounded 4xx response.
4. Verify rate limits, pagination bounds, and safe generic server errors.
5. Confirm tests do not alter production data and capture only redacted evidence.

## Safe request example
~~~bash
curl --fail-with-body --header "Authorization: Bearer YOUR_TEST_TOKEN" \
  https://YOUR_APPROVED_STAGING_HOST/api/profile
~~~

Use a short-lived synthetic token; avoid shell history and never place real credentials in examples.

## Verification and remediation
Repeat the same authorized test after the fix and retain the response status, test account role, and build identifier.

## Best practices
Enforce authorization server-side, use allow-listed schemas, avoid mass assignment, and inventory deprecated API versions.

## Related resources
- [OWASP API Security Top 10](https://owasp.org/API-Security/)
- [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
`,
    },
  ],
};

const penetrationTesting = {
  slug: "penetration-testing",
  title: "Authorized Security Assessment",
  description: "Plan scoped assessments, perform bounded local inventory, and report actionable evidence safely.",
  overview: "A professional assessment begins with written authorization, a precise scope, safety limits, and an evidence-handling plan. This starter guide focuses on methodology and defensive validation; it does not provide exploitation or credential-attack instructions.",
  icon: "bug",
  objectives: ["Define rules of engagement", "Run a bounded local inventory check", "Write reproducible, remediation-focused findings"],
  prerequisites: ["Signed authorization and rules of engagement", "Named contacts and stop conditions", "Isolated lab or explicitly approved staging target"],
  technologies: ["Nmap", "OWASP ASVS", "CVSS", "Evidence handling", "Remediation validation"],
  resources: [
    { title: "NIST SP 800-115", url: "https://csrc.nist.gov/pubs/sp/800/115/final" },
    { title: "OWASP Web Security Testing Guide", url: "https://owasp.org/www-project-web-security-testing-guide/" },
  ],
  tags: ["assessment", "authorized-testing", "scope", "reporting"],
  sections: [
    {
      slug: "rules-of-engagement",
      title: "Scope and rules of engagement",
      summary: "Document authorized assets, test windows, prohibited actions, contacts, and data handling before testing.",
      kind: "procedure",
      platform: "Assessment planning",
      difficulty: "Beginner",
      tags: ["scope", "authorization", "safety"],
      markdown: `## Overview
Rules of engagement protect the asset owner and assessment team. A domain name or an employee's verbal request is not sufficient authorization to test a system.

## Prerequisites
- Signed authorization from the asset owner.
- An exact asset list, time window, approved methods, emergency contact, and stop conditions.

## Planning checklist
1. List in-scope hostnames, IP ranges, applications, tenants, and excluded third parties.
2. Define permitted validation methods and explicitly prohibited actions, including destructive testing and real-user credential testing.
3. Agree on rate limits, test accounts, data-retention limits, and incident escalation.
4. Record who can authorize scope changes and who can stop the assessment.

## Verification
Before each activity, match the destination to the signed scope and confirm the test window is active. If ownership, routing, or scope is uncertain, stop and obtain written clarification.

## Troubleshooting
- Cloud/shared-hosting addresses may serve multiple customers; use provider-approved scoping identifiers.
- A production outage or unexpected sensitive-data exposure triggers the documented stop and notify process.

## Best practices
Keep evidence minimal and redacted, use synthetic accounts, preserve timestamps, and report findings through the agreed secure channel.

## Related resources
- [NIST Technical Guide to Information Security Testing](https://csrc.nist.gov/pubs/sp/800/115/final)
- [OWASP Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
`,
    },
    {
      slug: "nmap-local-inventory",
      title: "Nmap: bounded local service inventory",
      summary: "Use Nmap only against loopback or an explicitly approved lab host and interpret results conservatively.",
      kind: "tool",
      platform: "Nmap on Linux, macOS, or Windows",
      difficulty: "Intermediate",
      tags: ["nmap", "inventory", "network-scanning", "lab", "open-source"],
      markdown: `## Overview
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
`,
    },
    {
      slug: "assessment-reporting",
      title: "Evidence, findings, and remediation validation",
      summary: "Write reproducible, risk-ranked findings with minimal evidence and a clear retest procedure.",
      kind: "procedure",
      platform: "Assessment workflow",
      difficulty: "Intermediate",
      tags: ["reporting", "evidence", "remediation"],
      markdown: `## Overview
A useful finding explains a verified condition, its impact, and a practical remediation. Avoid sensational language and do not include secrets, personal data, or unnecessary exploit details.

## Prerequisites
- Assessment authorization and severity methodology agreed with the owner.
- A protected evidence store with access and retention controls.

## Finding structure
- Title and affected asset identifier.
- Summary and evidence limited to what is needed to reproduce the observation.
- Preconditions, business impact, and likelihood rationale.
- Remediation recommendation and owner.
- Retest steps and status.

## Procedure
1. Confirm the observation is reproducible and within scope.
2. Capture minimal redacted evidence with UTC time and tool/version context.
3. Map severity to the agreed framework; explain assumptions.
4. Peer-review evidence and remediation before delivery.
5. Retest the original condition after the change and record the result.

## Verification
Hash retained evidence when required by the engagement:

~~~bash
sha256sum evidence-redacted.txt
~~~

The hash supports integrity checking; it does not establish evidence authenticity by itself.

## Best practices
Store findings in the approved report system, restrict access, delete working copies under the retention policy, and notify owners of critical issues through the agreed escalation path.

## Related resources
- [NIST SP 800-115](https://csrc.nist.gov/pubs/sp/800/115/final)
- [FIRST CVSS](https://www.first.org/cvss/)
`,
    },
  ],
};

const baseCheatsheetSeed = [
  linux,
  windows,
  networking,
  networkSecurity,
  cloudComputing,
  cloudSecurity,
  webSecurity,
  penetrationTesting,
].map((discipline, sortOrder) => ({
  ...discipline,
  sortOrder,
  published: true,
  sections: discipline.sections.map((section, sectionOrder) => ({
    ...section,
    sortOrder: sectionOrder,
    version: "1.0",
    published: true,
    relatedSlugs: [],
  })),
}));

export const initialCheatsheetSeed = [
  ...extendCloudAndNetworkSeed(baseCheatsheetSeed),
  ...additionalCybersecurityDomains,
];
