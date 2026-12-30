const topics = [
  {
    discipline: "cloud-computing",
    family: "cloud",
    items: [
      "AWS IAM", "AWS EC2", "AWS S3", "AWS VPC", "AWS CloudTrail",
      "AWS CloudWatch", "AWS KMS", "AWS Security Hub", "Microsoft Azure CLI",
      "Azure Entra ID", "Azure Virtual Machines", "Azure Storage",
      "Azure Networking", "Azure Key Vault", "Azure Defender",
      "Google Cloud CLI", "Google IAM", "Google Compute Engine",
      "Google Cloud Storage", "Google Cloud Logging", "Kubernetes Security",
      "Container Security", "Cloud Identity and Access Management",
      "Cloud Networking", "Cloud Compliance", "Cloud Hardening",
    ],
  },
  {
    discipline: "networking",
    family: "network",
    items: [
      "Networking Fundamentals", "TCP/IP", "Subnetting", "Routing", "Switching",
      "VLAN", "DNS", "DHCP", "ARP", "ICMP", "Network Troubleshooting",
      "Wireshark", "tcpdump", "Netcat", "Socat",
    ],
  },
  {
    discipline: "network-security",
    family: "network",
    items: [
      "Firewalls", "FortiGate", "pfSense", "IDS/IPS", "VPN",
      "Network Monitoring", "Network Hardening", "SNMP", "Network Access Control",
    ],
  },
];

const commandReferences = {
  cloud: {
    platform: "AWS CLI, Azure CLI, Google Cloud CLI, or kubectl",
    commandFor(title) {
      if (/^AWS/.test(title)) return "aws sts get-caller-identity";
      if (/^Azure|^Microsoft Azure/.test(title)) return "az account show --output table";
      if (/^Google/.test(title)) return "gcloud config list --format='value(core.project)'";
      if (/Kubernetes/.test(title)) return "kubectl config current-context";
      return "aws sts get-caller-identity";
    },
    note: "Run the provider-specific identity/context check before reviewing resources. It is read-only and confirms which configured account or context the CLI will use.",
    output: "The active account, principal, project, or cluster context is displayed. The exact fields depend on the provider and CLI version.",
    docs: "https://docs.aws.amazon.com/cli/latest/userguide/",
  },
  network: {
    platform: "Linux shell; use the vendor console for appliance-specific policy",
    commandFor(title) {
      if (/DNS/.test(title)) return "dig example.test A";
      if (/DHCP/.test(title)) return "ip address show";
      if (/ARP/.test(title)) return "ip neigh show";
      if (/ICMP/.test(title)) return "ping -c 3 192.0.2.1";
      if (/Wireshark/.test(title)) return "tshark -r capture.pcap -c 10";
      if (/tcpdump/.test(title)) return "tcpdump -nn -r capture.pcap -c 10";
      if (/VPN/.test(title)) return "ip route";
      if (/SNMP/.test(title)) return "snmpget --version";
      if (/Netcat/.test(title)) return "nc -h";
      if (/Socat/.test(title)) return "socat -V";
      if (/FortiGate|pfSense/.test(title)) return "";
      return "ip -brief address\nip route";
    },
    note: "These examples inspect local interface, route, or offline capture state. They do not scan remote systems or change network policy.",
    output: "The command reports local addresses/routes or a bounded number of packets from the named offline capture. Output is environment-specific.",
    docs: "https://www.rfc-editor.org/",
  },
};

function slugify(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function renderMarkdown(discipline, title, family) {
  const reference = commandReferences[family];
  const command = reference.commandFor(title);
  const commandBlock = command
    ? `~~~sh\n${command}\n~~~`
    : "This appliance topic has no portable shell command. Review the effective configuration in its supported management interface and follow the vendor’s documented read-only status checks.";

  return `# ${title}

## Introduction
This reference covers **${title}** as part of ${discipline.title}. Use it to review an owned environment, document its baseline, and make changes only through an approved change process.

## Purpose and use cases
Use this guide to confirm scope, identify the responsible service owner, review the current configuration, and record a verifiable state before remediation. A command returning data is not by itself evidence of a security defect.

## Prerequisites
- Written authorization for the account, host, or network being reviewed.
- A least-privilege account and a recorded asset/change identifier.
- A maintenance and rollback plan before any configuration change.

## Installation
Install vendor tools only from the vendor's official distribution channel or an organization-approved package repository. Verify the package signature and version, and do not install a tool on a production host solely to perform an exploratory test.

## Initial configuration
Select the intended account, project, interface, or evidence file explicitly. Keep credentials in the approved secret store; never paste tokens, private keys, customer data, or full production configuration into a report.

## Basic commands
\`\`\`${family === "cloud" ? "sh" : "sh"}
${command || "No portable shell command is applicable."}
\`\`\`

### Parameters and interpretation
${reference.note}

## Intermediate review
Compare the result with an approved inventory or baseline, then record the tool version, collection time in UTC, scope, and reviewer. For packet captures and evidence files, work on an approved copy and preserve the original.

## Advanced defensive administration
Use least privilege, centralized identity, protected audit logs, supported encryption defaults, and change-controlled configuration. Review exceptions with the system owner and track each remediation to closure.

## Practical example and expected output
Run the read-only check above in the approved environment. ${reference.output} Redact identifiers and addresses before sharing results outside the authorized team.

## Troubleshooting
- Confirm the CLI executable and version are supported by the vendor.
- Check that the selected profile, account, interface, or file is the intended one.
- If permissions are insufficient, request the narrowest approved role rather than using a shared administrator credential.
- For appliance-specific output, consult the linked vendor documentation; do not guess commands across firmware versions.

## Security best practices
Prefer read-only roles for inventory, use signed updates, log administrative changes centrally, and test policy changes in a representative isolated environment before production rollout.

## Common mistakes
- Treating a missing result as proof that a control is absent.
- Running a command against an unapproved account or target.
- Capturing more data than necessary or retaining it longer than policy allows.
- Applying a remote firewall or routing change without a tested recovery path.

## Security considerations
This page is documentation only. It does not execute commands. Use testing features only on assets you own or are explicitly authorized to administer; keep network analysis scoped and avoid collecting unrelated user traffic.

## Related commands
Use the provider's documented version, identity, status, or offline-inspection commands for the installed release. Do not copy commands from a different platform or version without checking its official reference.

## Official documentation
- [${discipline.title} official reference](${discipline.resources[0].url})
- [${family === "network" ? "IETF RFC index" : "Cloud CLI user guide"}](${reference.docs})
`;
}

export function extendCloudAndNetworkSeed(seed) {
  const result = seed.map((discipline) => ({ ...discipline, sections: [...discipline.sections] }));

  for (const group of topics) {
    const discipline = result.find((item) => item.slug === group.discipline);
    if (!discipline) throw new Error(`Missing existing discipline: ${group.discipline}`);
    const existingSlugs = new Set(discipline.sections.map((section) => section.slug));
    const technologyNames = new Set(discipline.technologies);
    for (const title of group.items) {
      technologyNames.add(title);
      const slug = slugify(title);
      if (existingSlugs.has(slug)) continue;
      const reference = commandReferences[group.family];
      discipline.sections.push({
        slug,
        title,
        summary: `Defensive administration and configuration review for ${title}.`,
        kind: group.family === "cloud" ? "command" : "procedure",
        platform: reference.platform,
        difficulty: "Intermediate",
        tags: ["defensive-review", group.discipline, slug],
        markdown: renderMarkdown(discipline, title, group.family),
      });
      existingSlugs.add(slug);
    }
    discipline.technologies = [...technologyNames];
  }

  return result.map((discipline) => ({
    ...discipline,
    sections: discipline.sections.map((section, sortOrder) => ({
      ...section,
      sortOrder,
      version: section.version ?? "1.0",
      published: section.published ?? true,
      relatedSlugs: section.relatedSlugs ?? [],
    })),
  }));
}
