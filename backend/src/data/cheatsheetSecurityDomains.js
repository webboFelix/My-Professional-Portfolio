const domains = [
  {
    slug: "api-security",
    title: "API Security",
    icon: "braces",
    description: "Design, validate, and monitor APIs with explicit authorization, bounded inputs, and safe error handling.",
    overview: "API security combines contract review, server-side authorization, identity controls, rate limits, and production observability. Test only approved staging services with synthetic records.",
    objectives: ["Review API contracts", "Verify object-level authorization", "Monitor API security controls"],
    prerequisites: ["An API specification and service owner", "An approved staging endpoint and synthetic accounts", "A test plan that avoids production data"],
    technologies: ["OpenAPI", "OAuth 2.0", "OWASP API Security", "curl", "jq"],
    resources: [{ title: "OWASP API Security Top 10", url: "https://owasp.org/API-Security/" }, { title: "OpenAPI Specification", url: "https://spec.openapis.org/oas/latest.html" }],
    items: [
      { slug: "openapi-contract-review", title: "OpenAPI contract review", kind: "command", platform: "Redocly CLI and OpenAPI", difficulty: "Beginner", summary: "Lint an API contract locally and review security schemes, required fields, and response definitions before release.", command: "redocly lint openapi.yaml", intermediate: "yq '.paths | keys' openapi.yaml", configuration: "Declare authentication with reusable security schemes. Require explicit security at the API or operation level, define request and response schemas, and document pagination limits.", expected: "A successful lint reports no contract errors. Review the listed paths against the approved endpoint inventory; a clean lint is not proof of correct runtime authorization.", advanced: "Compare the contract with gateway routes and server handlers. Require review for newly added unauthenticated operations and deprecated versions.", troubleshooting: "If the CLI cannot parse the file, validate the YAML syntax first and check the specification version. Do not ignore a missing security declaration without documenting the exception.", docs: "https://redocly.com/docs/cli/commands/lint" },
      { slug: "object-authorization-review", title: "Object-level authorization review", kind: "procedure", platform: "Approved API staging environment", difficulty: "Advanced", summary: "Verify that each test role can access only its own synthetic resources and that authorization is checked on every operation.", command: "curl --fail-with-body --header 'Authorization: Bearer TEST_TOKEN' https://STAGING_HOST/api/profile", intermediate: "jq -r '.paths | keys[]' openapi.json", configuration: "Use short-lived test tokens from the approved secret store. Create two synthetic users with distinct ownership records and keep the test matrix outside production data.", expected: "The owner receives the expected object. A different test user receives a generic 403 or policy-approved 404, with no fields from the protected record.", advanced: "Exercise list, detail, update, export, and nested-resource routes for both test roles. Confirm authorization occurs server-side and is covered by regression tests.", troubleshooting: "A hidden UI button is not an authorization control. If responses differ in status or timing, review whether the API reveals resource existence.", docs: "https://owasp.org/API-Security/editions/2023/en/0x11-t10/" },
      { slug: "api-traffic-and-rate-limit-review", title: "API traffic and rate-limit review", kind: "configuration", platform: "API gateway and structured logs", difficulty: "Intermediate", summary: "Review gateway limits, request identifiers, and error trends without replaying or generating high-volume traffic.", command: "jq -r 'select(.status >= 400) | [.timestamp,.route,.status,.request_id] | @tsv' api-log.jsonl | head -n 20", intermediate: "jq -s 'group_by(.route)[] | {route:.[0].route, errors:length}' api-log.jsonl", configuration: "Set documented per-client limits at the gateway, cap request and upload sizes, and emit a correlation ID. Keep tokens, cookies, and request bodies out of routine logs.", expected: "The sample output contains bounded error records with timestamps and request IDs. Confirm the log source, timezone, and retention before drawing conclusions.", advanced: "Alert on sustained limit violations and unexpected 5xx increases. Tune thresholds using normal traffic baselines and verify alerts with a controlled staging event.", troubleshooting: "Missing fields may indicate a logging schema change or redaction rule. Confirm that the collector is not silently dropping records.", docs: "https://owasp.org/www-project-api-security/" },
    ],
  },
  {
    slug: "devops",
    title: "DevOps Administration",
    icon: "layers",
    description: "Operate build, deployment, container, and infrastructure workflows with reproducible and auditable changes.",
    overview: "Secure DevOps depends on reproducible builds, reviewed infrastructure changes, traceable artifacts, and recoverable deployments. Keep production credentials in managed secret stores and separate deployment identities by environment.",
    objectives: ["Validate infrastructure changes", "Inventory deployed containers", "Trace release artifacts to source"],
    prerequisites: ["A controlled repository and CI environment", "Least-privilege deployment credentials", "A documented rollback procedure"],
    technologies: ["Git", "Docker", "Terraform", "Kubernetes", "CI/CD"],
    resources: [{ title: "Terraform CLI", url: "https://developer.hashicorp.com/terraform/cli" }, { title: "Docker documentation", url: "https://docs.docker.com/" }],
    items: [
      { slug: "terraform-change-validation", title: "Terraform change validation", kind: "command", platform: "Terraform CLI", difficulty: "Intermediate", summary: "Check formatting and validate a local infrastructure configuration before a reviewed plan is shared.", command: "terraform fmt -check -recursive", intermediate: "terraform validate", configuration: "Pin provider versions, keep state in an access-controlled backend with locking, and separate production and non-production workspaces or state files.", expected: "Formatting exits successfully and validation reports that the configuration is valid. These checks do not apply changes or prove a plan is safe.", advanced: "Generate a plan in CI using a read-only review identity where possible. Require approval for privilege, network exposure, deletion, and state-backend changes.", troubleshooting: "Initialize providers only from approved registries. If validation fails, review the exact provider version and do not bypass plan review.", docs: "https://developer.hashicorp.com/terraform/cli/commands/validate" },
      { slug: "container-runtime-inventory", title: "Container runtime inventory", kind: "tool", platform: "Docker Engine", difficulty: "Beginner", summary: "List locally running containers and compare image references, owners, and published ports with the approved deployment inventory.", command: "docker ps --format 'table {{.Names}}\\t{{.Image}}\\t{{.Ports}}\\t{{.Status}}'", intermediate: "docker image ls --digests", configuration: "Prefer immutable image digests, non-root users, read-only filesystems where supported, and explicit resource limits. Avoid mounting the host Docker socket into application containers.", expected: "The table lists running container names, image references, published ports, and state. An unexpected port requires owner review, not an automatic stop.", advanced: "Compare runtime state to the signed deployment manifest and registry provenance. Review capabilities and mounted paths through the authorized host-management workflow.", troubleshooting: "An empty list may mean the CLI points to a different context or daemon. Verify context before concluding that no workload is running.", docs: "https://docs.docker.com/reference/cli/docker/container/ls/" },
    ],
  },
  {
    slug: "devsecops",
    title: "DevSecOps",
    icon: "github-actions",
    description: "Integrate dependency, secret, configuration, and artifact checks into the software delivery lifecycle.",
    overview: "DevSecOps makes security checks repeatable and actionable in the normal engineering workflow. Prefer local or controlled CI scans, narrow permissions, and documented exception ownership.",
    objectives: ["Review dependency risk", "Scan source changes safely", "Publish software inventory"],
    prerequisites: ["A repository owner and CI maintainer", "Approved scanning tools and registries", "A process for triage and remediation"],
    technologies: ["GitHub Actions", "GitLab CI", "OSV-Scanner", "Gitleaks", "CycloneDX"],
    resources: [{ title: "NIST SSDF", url: "https://csrc.nist.gov/Projects/ssdf" }, { title: "OSV-Scanner", url: "https://google.github.io/osv-scanner/" }],
    items: [
      { slug: "dependency-risk-review", title: "Dependency risk review", kind: "command", platform: "OSV-Scanner and lockfiles", difficulty: "Intermediate", summary: "Check a committed dependency lockfile against known advisories and map findings to maintainers and upgrade paths.", command: "osv-scanner scan --lockfile=package-lock.json", intermediate: "npm audit --omit=dev", configuration: "Commit lockfiles, use supported versions, and define an exception expiration date. Keep registry credentials out of build logs and use an organization-approved package source.", expected: "The scanner reports affected package names and advisory identifiers, or no known findings for the checked lockfile. Results depend on database freshness.", advanced: "Prioritize reachable, exploitable-in-context findings and test upgrades in CI. Record the fixed version and regression-test result.", troubleshooting: "A missing lockfile or unsupported ecosystem needs a tool-version check. Do not treat a clean result as proof that code is free of defects.", docs: "https://google.github.io/osv-scanner/usage/" },
      { slug: "source-and-secret-scan", title: "Source and secret scanning", kind: "tool", platform: "Gitleaks and Git", difficulty: "Intermediate", summary: "Scan a local working tree for accidental credential-like values and investigate findings without copying secret material into reports.", command: "gitleaks detect --source . --no-git --redact", intermediate: "git diff --check", configuration: "Run scanning before merge and protect CI logs. If a real credential is found, revoke and rotate it through its owner; deleting the text from the latest commit is insufficient.", expected: "The tool reports finding counts and redacted locations. Review only the minimum context needed in a restricted environment.", advanced: "Add repository-specific allowlists only for verified test fixtures, document ownership, and periodically re-scan history using an approved workflow.", troubleshooting: "False positives should be suppressed with a narrow, reviewed rule. If the tool scans generated files, configure exclusions without hiding source directories.", docs: "https://github.com/gitleaks/gitleaks" },
    ],
  },
  {
    slug: "database-security",
    title: "Database Security",
    icon: "database",
    description: "Review database identity, transport protection, backup integrity, auditing, and least-privilege access.",
    overview: "Database administration should separate application, reporting, and operator identities. Use read-only checks first, protect connection strings, and rehearse recovery on an isolated copy.",
    objectives: ["Inspect database identity and transport settings", "Review grants and audit coverage", "Validate backups and recovery procedures"],
    prerequisites: ["A database owner and approved read-only account", "A protected secret store for connection settings", "An isolated restore environment"],
    technologies: ["PostgreSQL", "MySQL", "SQLite", "SQL Server", "Database auditing"],
    resources: [{ title: "PostgreSQL documentation", url: "https://www.postgresql.org/docs/current/" }, { title: "CIS Benchmarks", url: "https://www.cisecurity.org/cis-benchmarks" }],
    items: [
      { slug: "postgres-role-review", title: "PostgreSQL role and grant review", kind: "command", platform: "PostgreSQL psql", difficulty: "Intermediate", summary: "List role attributes and database grants using an authorized administrative connection without displaying passwords.", command: "psql -X -c \"SELECT rolname, rolsuper, rolcreatedb, rolcanlogin FROM pg_roles ORDER BY rolname;\"", intermediate: "psql -X -c \"SELECT grantee, table_schema, table_name, privilege_type FROM information_schema.role_table_grants ORDER BY grantee, table_schema, table_name;\"", configuration: "Use separate login roles for application services and human operators. Grant only required schema and table privileges; store connection URIs in a secret manager, not shell history.", expected: "The query returns role names and boolean attributes. Restrict the output because role and schema names can be sensitive operational metadata.", advanced: "Compare grants with the approved access matrix, disable unused logins through the change process, and retain an owner and review date for exceptions.", troubleshooting: "Permission errors can mean the review account lacks catalog visibility. Request an approved reporting role rather than superuser access.", docs: "https://www.postgresql.org/docs/current/role-attributes.html" },
      { slug: "database-transport-and-audit", title: "Database transport and audit review", kind: "configuration", platform: "PostgreSQL and centralized logging", difficulty: "Advanced", summary: "Confirm TLS policy and that administrative and privilege-changing events reach the protected audit pipeline.", command: "psql -X -c \"SHOW ssl;\" -c \"SHOW log_connections;\" -c \"SHOW log_disconnections;\"", intermediate: "psql -X -c \"SELECT name, setting FROM pg_settings WHERE name IN ('ssl','log_connections','log_disconnections','log_statement');\"", configuration: "Require encrypted client connections at the server and client. Choose audit settings with the data owner because logging full statements can capture sensitive values.", expected: "The settings are returned for the connected server. Compare them to the organization's version-specific baseline and collector configuration.", advanced: "Verify delivery, retention, time synchronization, and access separation in the central log platform using a controlled test event.", troubleshooting: "A client showing TLS does not prove all applications enforce it. Check connection policy and supported server version.", docs: "https://www.postgresql.org/docs/current/ssl-tcp.html" },
      { slug: "backup-restore-verification", title: "Database backup and restore verification", kind: "procedure", platform: "PostgreSQL pg_dump and pg_restore", difficulty: "Advanced", summary: "Create a restricted backup and validate restoration into a separate test database before relying on recovery claims.", command: "pg_dump --format=custom --no-owner --file=approved-backup.dump --dbname=approved_service", intermediate: "pg_restore --list approved-backup.dump | head -n 20", configuration: "Configure a protected libpq service entry or approved secret store so credentials are not placed in process arguments. Encrypt backups at rest and in transit, restrict file permissions, define retention, and keep recovery credentials separate from production access.", expected: "pg_dump exits with status zero and creates a non-empty archive. The archive listing shows schema objects; it does not prove a successful restore.", advanced: "Restore to an isolated instance, run integrity and application smoke checks, record elapsed recovery time, and securely remove the temporary copy under policy.", troubleshooting: "A failed dump may reflect privileges or network timeouts. Do not upload backups to public artifact storage or overwrite the only known-good copy.", docs: "https://www.postgresql.org/docs/current/app-pgdump.html" },
    ],
  },
  {
    slug: "scripting-automation",
    title: "Scripting and Automation",
    icon: "workflow",
    description: "Build safe, testable automation with input validation, clear logging, limited permissions, and predictable recovery.",
    overview: "Automation can amplify both correct and incorrect actions. Review scripts before execution, use dry-run modes where available, and separate read-only discovery from state-changing operations.",
    objectives: ["Lint scripts before use", "Validate structured input", "Log automation outcomes safely"],
    prerequisites: ["A source-controlled script repository", "A test fixture and isolated execution environment", "A service account with least privilege"],
    technologies: ["Python", "PowerShell", "Bash", "ShellCheck", "Pester"],
    resources: [{ title: "Python documentation", url: "https://docs.python.org/3/" }, { title: "PSScriptAnalyzer", url: "https://learn.microsoft.com/powershell/utility-modules/psscriptanalyzer/overview" }],
    items: [
      { slug: "python-script-validation", title: "Python script validation", kind: "command", platform: "Python 3", difficulty: "Beginner", summary: "Compile a project’s Python sources to catch syntax errors before running automation against managed systems.", command: "python -m compileall -q src", intermediate: "python -m unittest discover -s tests", configuration: "Pin supported interpreter and dependencies, validate command-line input, and keep secrets outside source files. Use a virtual environment and approved package index.", expected: "Compileall exits zero when sources parse successfully. Unit tests should use fixtures and must not contact production services by default.", advanced: "Add type checks and CI policy gates, then run end-to-end jobs with an ephemeral, least-privilege identity.", troubleshooting: "A module import failure may mean the virtual environment is not selected. Do not install unreviewed packages globally to make a test pass.", docs: "https://docs.python.org/3/library/compileall.html" },
      { slug: "powershell-automation-review", title: "PowerShell automation review", kind: "tool", platform: "PowerShell and PSScriptAnalyzer", difficulty: "Intermediate", summary: "Analyze PowerShell source for common quality and security issues before running it in an administrative context.", command: "Invoke-ScriptAnalyzer -Path .\\scripts -Recurse", intermediate: "Get-Command Invoke-ScriptAnalyzer -ErrorAction Stop | Select-Object Name,Version", configuration: "Use approved modules, signed scripts where required, explicit error handling, and `-WhatIf` support for state-changing functions.", expected: "Analyzer findings include rule identifiers and source locations. Review them in context; do not suppress a rule without documenting why.", advanced: "Test rollback and idempotence in a disposable environment. Limit automation identities to the exact resources and actions required.", troubleshooting: "If the analyzer is unavailable, install it only through the approved PowerShell Gallery or internal repository and verify the module version.", docs: "https://learn.microsoft.com/powershell/utility-modules/psscriptanalyzer/overview" },
    ],
  },
  {
    slug: "soc-blue-team",
    title: "SOC and Blue Team Operations",
    icon: "shield-check",
    description: "Triage alerts, establish timelines, validate telemetry, and improve detection coverage with bounded defensive queries.",
    overview: "Blue-team work prioritizes evidence quality, asset context, and repeatable triage. Preserve source timestamps and avoid collecting more personal or customer data than the investigation needs.",
    objectives: ["Review host events", "Correlate alerts with asset context", "Validate log-source health"],
    prerequisites: ["Approved SIEM access", "A documented alert runbook", "A case identifier and evidence-handling policy"],
    technologies: ["Microsoft Sentinel", "Microsoft Defender", "Sysmon", "journald", "Sigma"],
    resources: [{ title: "MITRE ATT&CK", url: "https://attack.mitre.org/" }, { title: "Microsoft Sentinel documentation", url: "https://learn.microsoft.com/azure/sentinel/" }],
    items: [
      { slug: "linux-event-triage", title: "Linux event triage", kind: "command", platform: "systemd journal", difficulty: "Beginner", summary: "Review recent warning and error events around a case time window while preserving the host and timezone context.", command: "journalctl --since '2026-01-01 10:00:00 UTC' --until '2026-01-01 11:00:00 UTC' -p warning --no-pager", intermediate: "journalctl -u ssh.service --since '1 hour ago' --output short-iso --no-pager", configuration: "Forward security-relevant logs to a protected collector, synchronize host clocks, and define retention based on incident and privacy requirements.", expected: "Journal entries include timestamps, priorities, and messages. Confirm the timezone and log source before building a cross-host timeline.", advanced: "Correlate events with asset ownership, change records, and endpoint telemetry. Document hypotheses separately from observed facts.", troubleshooting: "No output may reflect retention, journal permissions, or a time-window mismatch. Verify ingestion health before concluding that no event occurred.", docs: "https://www.freedesktop.org/software/systemd/man/latest/journalctl.html" },
      { slug: "windows-security-event-review", title: "Windows Security event review", kind: "procedure", platform: "Windows PowerShell Event Log", difficulty: "Intermediate", summary: "Query a bounded time range of security events on an authorized endpoint and preserve event identifiers for triage.", command: "Get-WinEvent -FilterHashtable @{LogName='Security'; StartTime=(Get-Date).AddHours(-1)} -MaxEvents 100 | Select-Object TimeCreated,Id,LevelDisplayName,MachineName", intermediate: "Get-WinEvent -ListLog Security | Select-Object LogName,RecordCount,LastWriteTime", configuration: "Use centralized Windows Event Forwarding or the managed endpoint platform. Apply access controls and retention to avoid unauthorized exposure of account activity.", expected: "The command returns at most 100 records with host and time fields. Event IDs require provider and policy context; do not infer malicious activity from one event.", advanced: "Correlate related events by host, logon session, and UTC-normalized time. Record query scope and case number in the investigation notes.", troubleshooting: "Access denial may require the approved event-reader group. Missing records can result from audit policy or retention settings.", docs: "https://learn.microsoft.com/windows/security/threat-protection/auditing/basic-audit-logon-events" },
    ],
  },
  {
    slug: "digital-forensics",
    title: "Digital Forensics",
    icon: "microscope",
    description: "Preserve, hash, examine, and report authorized digital evidence with documented custody and minimal alteration.",
    overview: "Forensic handling starts with authority, scope, and preservation. Work from verified copies, maintain chain-of-custody records, and do not execute unknown files during static examination.",
    objectives: ["Preserve evidence integrity", "Record file metadata", "Document a reproducible examination"],
    prerequisites: ["Written authority and a case identifier", "A read-only evidence copy or forensic workstation", "A chain-of-custody and retention procedure"],
    technologies: ["Sleuth Kit", "Autopsy", "ExifTool", "SHA-256", "Plaso"],
    resources: [{ title: "NIST Computer Forensics Tool Testing", url: "https://www.nist.gov/itl/ssd/software-quality-group/computer-forensics-tool-testing-program-cftt" }, { title: "The Sleuth Kit", url: "https://www.sleuthkit.org/" }],
    items: [
      { slug: "evidence-hash-and-custody", title: "Evidence hash and custody record", kind: "command", platform: "sha256sum or Get-FileHash", difficulty: "Beginner", summary: "Compute a cryptographic hash of an authorized evidence copy and record who handled it, when, and where it is stored.", command: "sha256sum evidence-copy.img", intermediate: "stat --printf='size=%s bytes modified=%y\\n' evidence-copy.img", configuration: "Mount evidence read-only where supported, use a dedicated case directory with restricted access, and record source, copy method, operator, UTC time, and hash.", expected: "The command prints a 64-hex-character SHA-256 digest and the filename. Recompute the digest after transfer and compare it with the custody record.", advanced: "Keep acquisition and analysis logs separate, preserve originals, and use write blockers for media acquisition when required by procedure.", troubleshooting: "A changed digest requires stopping analysis and documenting the discrepancy. Check that the same file and byte range were hashed.", docs: "https://www.sleuthkit.org/sleuthkit/docs/api-docs/4.12.1/fsha256_8c.html" },
      { slug: "offline-file-metadata-review", title: "Offline file metadata review", kind: "tool", platform: "file and ExifTool", difficulty: "Intermediate", summary: "Inspect metadata on a working copy without opening or executing the file in its native application.", command: "file --brief evidence-copy.bin", intermediate: "exiftool -csv evidence-copy.jpg", configuration: "Use an isolated analysis workstation with autorun disabled and no unnecessary network access. Preserve the source copy and record tool versions.", expected: "The tools report detected type or embedded metadata. Metadata can be absent, forged, or altered and should be treated as an investigative lead only.", advanced: "Compare metadata with filesystem timestamps and independent logs; document parser versions and known limitations.", troubleshooting: "A mismatch between extension and detected type is not proof of maliciousness. Validate against a known-good parser and preserve the original bytes.", docs: "https://exiftool.org/faq.html" },
    ],
  },
  {
    slug: "vulnerability-management",
    title: "Vulnerability Management",
    icon: "shield-alert",
    description: "Inventory assets, prioritize verified exposures, assign remediation owners, and confirm fixes with safe retesting.",
    overview: "Vulnerability management is a risk and lifecycle process, not simply a scanner run. Validate scope, asset identity, exposure, and business impact before assigning remediation.",
    objectives: ["Identify outdated components", "Prioritize remediation by context", "Track fixes through verification"],
    prerequisites: ["An approved asset inventory", "Written scope for any assessment", "A ticketing and exception process"],
    technologies: ["OSV-Scanner", "Trivy", "CISA KEV", "NVD", "CVSS"],
    resources: [{ title: "CISA Known Exploited Vulnerabilities Catalog", url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog" }, { title: "NIST NVD", url: "https://nvd.nist.gov/" }],
    items: [
      { slug: "dependency-vulnerability-identification", title: "Dependency vulnerability identification", kind: "command", platform: "OSV-Scanner", difficulty: "Beginner", summary: "Check a project lockfile for known advisories and route confirmed findings to the dependency owner.", command: "osv-scanner scan --lockfile=package-lock.json", intermediate: "npm ls --depth=0", configuration: "Pin dependencies and preserve lockfiles. Treat advisory results as candidates for triage; consider reachable code paths, deployment exposure, and vendor fixes.", expected: "The tool reports package and advisory identifiers or no known matches in the scanned lockfile. Record scanner version and database date.", advanced: "Prioritize catalog-listed exploited vulnerabilities and externally exposed affected services, then verify the fixed version in a clean build.", troubleshooting: "A clean scan can miss unpinned or vendored dependencies. Inventory generated images and runtime packages separately.", docs: "https://google.github.io/osv-scanner/" },
      { slug: "host-patch-review", title: "Host patch status and remediation", kind: "procedure", platform: "Ubuntu and Debian package tools", difficulty: "Intermediate", summary: "Review available security updates on an approved Linux host and apply them only through the normal change and maintenance process.", command: "apt list --upgradable", intermediate: "apt-cache policy openssl", configuration: "Use signed distribution repositories and staged rollout rings. Confirm backups and service owners before scheduling updates that may restart workloads.", expected: "The package manager lists installed and candidate versions. An empty list means no updates are currently offered by configured repositories, not that the host is risk-free.", advanced: "Validate a representative canary, monitor service health, and compare post-change package inventory with the approved baseline.", troubleshooting: "Stale package indexes can hide updates; refresh metadata only under change policy and check repository reachability.", docs: "https://ubuntu.com/server/docs/package-management" },
    ],
  },
  {
    slug: "cryptography",
    title: "Cryptography Operations",
    icon: "key-round",
    description: "Inventory cryptographic use, verify certificates, manage key lifecycles, and prefer supported algorithms and protocols.",
    overview: "Cryptographic assurance depends on key custody, protocol configuration, renewal, and correct use. Do not paste private keys or secret material into diagnostics or documentation.",
    objectives: ["Inspect certificate validity", "Review supported algorithms", "Plan key rotation and recovery"],
    prerequisites: ["An approved certificate or public-key file", "A documented key owner and rotation policy", "A supported OpenSSL version"],
    technologies: ["OpenSSL", "TLS", "X.509", "HSM", "Key management"],
    resources: [{ title: "OpenSSL documentation", url: "https://docs.openssl.org/" }, { title: "NIST Cryptographic Standards", url: "https://csrc.nist.gov/projects/cryptographic-standards-and-guidelines" }],
    items: [
      { slug: "certificate-validity-review", title: "Certificate validity and identity review", kind: "command", platform: "OpenSSL x509", difficulty: "Beginner", summary: "Check a certificate file's issuer, subject, validity window, and SHA-256 fingerprint without exposing its private key.", command: "openssl x509 -in certificate.pem -noout -subject -issuer -dates -fingerprint -sha256", intermediate: "openssl verify -CAfile trusted-ca.pem certificate.pem", configuration: "Keep private keys in approved protected storage, renew before the operational deadline, and verify hostname and trust chain in the consuming service.", expected: "OpenSSL prints public certificate metadata and a fingerprint. Confirm the subject alternative names and chain using the appropriate application trust store.", advanced: "Monitor expiry across owned services and rehearse renewal with a staging certificate before production changes.", troubleshooting: "A PEM parse error can indicate DER encoding or a wrong file. Never solve a private-key permissions issue by making the key world-readable.", docs: "https://docs.openssl.org/3.0/man1/openssl-x509/" },
      { slug: "algorithm-and-protocol-inventory", title: "Algorithm and protocol inventory", kind: "configuration", platform: "OpenSSL", difficulty: "Intermediate", summary: "Review the local OpenSSL build's supported algorithm names and compare service policy with the organization's cryptographic baseline.", command: "openssl version -a", intermediate: "openssl list -digest-algorithms", configuration: "Use current vendor-supported TLS defaults and disable obsolete protocols through the owning service configuration, after compatibility testing.", expected: "The output reports the OpenSSL build and available digest algorithms. Availability does not imply an algorithm is approved for every use.", advanced: "Map each cryptographic use to data sensitivity, key lifetime, and compliance requirements; track exceptions and migration plans.", troubleshooting: "Different applications may use different TLS libraries or policy files. Verify the actual service rather than relying only on the system CLI.", docs: "https://docs.openssl.org/3.0/man1/openssl-list/" },
    ],
  },
  {
    slug: "iam",
    title: "Identity and Access Management",
    icon: "fingerprint",
    description: "Govern identities, roles, authentication factors, access reviews, and privileged activity across services.",
    overview: "IAM controls who can access which resource, under what conditions, and how the access is reviewed and revoked. Use read-only audit roles for inventory and keep identity exports restricted.",
    objectives: ["Review cloud roles", "Audit privileged access", "Verify lifecycle and MFA policy"],
    prerequisites: ["An approved identity administrator or auditor role", "A current access matrix and resource owner list", "A secure location for access review evidence"],
    technologies: ["AWS IAM", "Microsoft Entra ID", "Google IAM", "MFA", "RBAC"],
    resources: [{ title: "AWS IAM best practices", url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html" }, { title: "Microsoft Entra identity documentation", url: "https://learn.microsoft.com/entra/identity/" }],
    items: [
      { slug: "aws-iam-role-inventory", title: "AWS IAM role inventory", kind: "command", platform: "AWS CLI", difficulty: "Intermediate", summary: "List role names and paths in the explicitly selected AWS account using a read-only identity.", command: "aws iam list-roles --query 'Roles[].{Name:RoleName,Path:Path}' --output table", intermediate: "aws sts get-caller-identity", configuration: "Use IAM Identity Center or federation, require MFA for privileged human access, and prefer short-lived roles over long-lived access keys.", expected: "The CLI prints roles visible to the selected account. Verify the account identity first and treat role names and trust configuration as sensitive.", advanced: "Review trust policies, last-used metadata, owner, and purpose; remove access only through an approved change and verify dependent workloads.", troubleshooting: "Access denied may reflect a deliberately limited auditor role. Do not switch to a shared administrator key to bypass it.", docs: "https://docs.aws.amazon.com/cli/latest/reference/iam/list-roles.html" },
      { slug: "entra-role-assignment-review", title: "Microsoft Entra role assignment review", kind: "procedure", platform: "Microsoft Graph PowerShell", difficulty: "Advanced", summary: "Review directory role assignments and eligible privileged roles using the approved tenant and least-privilege audit permissions.", command: "Get-MgContext | Select-Object TenantId,Account,Scopes", intermediate: "Get-MgDirectoryRole | Select-Object DisplayName,Id", configuration: "Use Privileged Identity Management for eligible roles, time-bound activation, approval, MFA, and audit logging.", expected: "The context command shows the selected tenant and account. Confirm the tenant before retrieving any directory information.", advanced: "Compare active and eligible assignments with named owners, approval records, and periodic review results; preserve only the minimum evidence required.", troubleshooting: "Missing Graph cmdlets indicate a module or scope issue. Request the narrowest approved read permission rather than broader directory access.", docs: "https://learn.microsoft.com/graph/api/directoryrole-list" },
      { slug: "identity-lifecycle-review", title: "Identity lifecycle and MFA review", kind: "configuration", platform: "Identity provider administration", difficulty: "Intermediate", summary: "Check joiner, mover, leaver controls and MFA coverage against a reviewed identity inventory.", command: "Export the identity provider's approved MFA and sign-in coverage report from its administrative console.", intermediate: "Compare the report with HR-approved active-account and contractor-owner records in the restricted review workspace.", configuration: "Require phishing-resistant MFA for privileged access where supported, automate deprovisioning, and define emergency-access accounts with monitored controls.", expected: "The review identifies owned exceptions with an expiry and remediation owner; it should not expose authentication secrets or recovery codes.", advanced: "Test a synthetic lifecycle event in staging and confirm access removal, session revocation, and audit delivery.", troubleshooting: "A stale report may omit recently changed identities. Record export time and reconcile with the authoritative directory.", docs: "https://pages.nist.gov/800-63-4/" },
    ],
  },
  {
    slug: "incident-response",
    title: "Incident Response",
    icon: "siren",
    description: "Prepare, detect, contain, recover, and learn from security incidents with clear authority and evidence handling.",
    overview: "Incident response is a coordinated operational process. Follow the organization's escalation plan, preserve evidence, and do not take disruptive containment actions without the incident lead's approval.",
    objectives: ["Use a repeatable response lifecycle", "Preserve a defensible timeline", "Validate recovery and lessons learned"],
    prerequisites: ["An approved incident plan and on-call contacts", "A case system and evidence-retention policy", "Authority to coordinate response actions"],
    technologies: ["NIST SP 800-61", "SIEM", "EDR", "Evidence handling", "Business continuity"],
    resources: [{ title: "NIST SP 800-61 Rev. 3", url: "https://csrc.nist.gov/pubs/sp/800/61/r3/final" }, { title: "CISA Incident Response", url: "https://www.cisa.gov/topics/cyber-threats-and-advisories/incident-detection-response" }],
    items: [
      { slug: "incident-triage-and-timeline", title: "Incident triage and timeline", kind: "procedure", platform: "Case system and centralized logs", difficulty: "Intermediate", summary: "Establish a UTC-normalized event timeline and distinguish verified observations from working hypotheses.", command: "Record case ID, event source, original timestamp, timezone, collection time in UTC, and the query or export used.", intermediate: "Correlate endpoint, identity, network, and change-management events by asset identifier and request or session ID.", configuration: "Use one incident lead, named technical owners, a secure communications channel, and a decision log for containment approvals.", expected: "The timeline has attributable sources and uncertainty notes. Conflicting clocks or missing fields are explicitly documented.", advanced: "Use confidence levels for hypotheses, preserve raw exports with hashes, and update the business impact and scope as evidence changes.", troubleshooting: "If logs disagree, verify clock synchronization, ingestion delay, and source retention before choosing one timestamp as authoritative.", docs: "https://csrc.nist.gov/pubs/sp/800/61/r3/final" },
      { slug: "recovery-and-post-incident-review", title: "Recovery and post-incident review", kind: "configuration", platform: "Incident command and recovery runbooks", difficulty: "Advanced", summary: "Confirm recovery criteria, service-owner sign-off, monitoring, and follow-up actions after containment.", command: "Compare service health, backup integrity, identity controls, and monitoring status against the approved recovery checklist.", intermediate: "Track each corrective action with an accountable owner, due date, evidence, and residual-risk acceptance where applicable.", configuration: "Restore from known-good backups, rotate affected credentials through their owners, and bring services back in controlled stages.", expected: "Recovery is accepted by the service owner and incident lead with monitoring and rollback available; a green health check alone is insufficient.", advanced: "Conduct a blameless review, identify detection and process gaps, and test the resulting playbook improvements in an exercise.", troubleshooting: "If integrity or ownership is uncertain, keep the service isolated according to the response plan and escalate rather than rushing restoration.", docs: "https://www.cisa.gov/resources-tools/resources/incident-response-plan-basics" },
    ],
  },
  {
    slug: "osint",
    title: "Defensive OSINT",
    icon: "search",
    description: "Use public information to assess an organization's own exposure while respecting privacy, authorization, and source terms.",
    overview: "Defensive open-source intelligence supports asset discovery and exposure reduction. Restrict collection to organization-owned domains and published business information; do not profile private individuals or bypass access controls.",
    objectives: ["Inventory owned public domains", "Review public DNS and certificate records", "Record source and collection time"],
    prerequisites: ["Written scope for organization-owned assets", "A privacy and data-minimization policy", "A protected report location"],
    technologies: ["WHOIS", "DNS", "Certificate Transparency", "Public registries"],
    resources: [{ title: "ICANN Lookup", url: "https://lookup.icann.org/" }, { title: "Certificate Transparency", url: "https://certificate.transparency.dev/" }],
    items: [
      { slug: "owned-domain-registration-review", title: "Owned-domain registration review", kind: "procedure", platform: "ICANN Lookup and WHOIS", difficulty: "Beginner", summary: "Review registration status and organization-controlled contact privacy for domains explicitly owned by the business.", command: "whois YOUR_REGISTERED_DOMAIN", intermediate: "Record registrar, expiration date, authoritative nameservers, and the public source URL in the asset inventory.", configuration: "Use registrar account MFA, locked transfer controls, renewal alerts, and privacy options consistent with legal and business requirements.", expected: "The response may include registrar, dates, and nameservers; fields vary by registry and privacy settings. Redact personal contact details.", advanced: "Reconcile results with the approved domain inventory and contact the registrar through a verified support channel for discrepancies.", troubleshooting: "Rate limits and privacy proxies can omit fields. A missing result is not proof that the organization does not own the domain.", docs: "https://www.icann.org/resources/pages/whois-2013-04-15-en" },
      { slug: "owned-domain-dns-and-certificate-review", title: "Owned-domain DNS and certificate review", kind: "command", platform: "dig and Certificate Transparency", difficulty: "Intermediate", summary: "Inspect public DNS records and certificate-transparency entries for an owned domain, then reconcile discovered names with approved assets.", command: "dig +noall +answer YOUR_APPROVED_DOMAIN A MX TXT", intermediate: "Review certificate entries for YOUR_APPROVED_DOMAIN in a public Certificate Transparency viewer.", configuration: "Document approved DNS providers, record owners, and change controls. Avoid collecting unrelated subdomains or probing discovered hosts.", expected: "dig prints only requested answer records. Public certificate entries show issued names and dates, not whether an endpoint is active or vulnerable.", advanced: "Validate each finding against the internal asset owner and classify accidental exposure for remediation without active testing.", troubleshooting: "Cached DNS, split-horizon records, and provider delays can explain differences. Record resolver and observation time.", docs: "https://www.isc.org/bind/" },
    ],
  },
  {
    slug: "malware-analysis",
    title: "Malware Analysis and Triage",
    icon: "file-search",
    description: "Perform controlled, defensive triage of suspicious files using hashes and static metadata in an isolated environment.",
    overview: "Malware triage must not execute unknown samples on a production workstation. Use an isolated, approved analysis environment, preserve original evidence, and share indicators only through authorized channels.",
    objectives: ["Hash suspicious files", "Collect safe static metadata", "Escalate samples through approved procedures"],
    prerequisites: ["An isolated forensic workstation", "Written incident authority and case ID", "A sample-handling procedure and restricted storage"],
    technologies: ["YARA", "ClamAV", "file", "SHA-256", "Cuckoo Sandbox"],
    resources: [{ title: "CISA Malware Analysis", url: "https://www.cisa.gov/resources-tools/resources/malware-analysis" }, { title: "YARA documentation", url: "https://yara.readthedocs.io/" }],
    items: [
      { slug: "safe-sample-hash-and-metadata", title: "Safe sample hash and metadata", kind: "command", platform: "Isolated Linux analysis workstation", difficulty: "Beginner", summary: "Identify and hash a quarantined sample without opening or executing it, then record the evidence identifier and tool versions.", command: "sha256sum -- suspicious-sample.bin", intermediate: "file --brief suspicious-sample.bin && stat --printf='size=%s bytes\\n' suspicious-sample.bin", configuration: "Keep samples on a non-shared, access-controlled analysis volume. Disable preview handlers and autorun; do not upload samples to public scanning sites without authorization.", expected: "The output gives a digest, detected file type, and size. These are triage attributes, not a verdict that the file is malicious.", advanced: "Compare hashes with approved internal intelligence and retain the original untouched. Document transfer chain and analyst actions.", troubleshooting: "If tools attempt to parse a dangerous format, use a patched isolated VM and a safer metadata parser approved by the response team.", docs: "https://www.cisa.gov/resources-tools/resources/malware-analysis" },
      { slug: "static-indicator-review", title: "Static indicator review", kind: "tool", platform: "YARA on an isolated evidence copy", difficulty: "Intermediate", summary: "Apply an approved, reviewed YARA ruleset to a quarantined copy and interpret matches as leads requiring validation.", command: "yara -r approved-rules.yar evidence-copy/", intermediate: "yara --version", configuration: "Keep rule sources, versions, and hashes with the case record. Do not use unreviewed rules that contain broad patterns likely to create misleading matches.", expected: "A match prints a rule name and file path. A match does not establish behavior, attribution, or impact without corroborating evidence.", advanced: "Review matched strings and rule conditions, correlate with endpoint telemetry, and share only approved indicators with the detection team.", troubleshooting: "No match does not mean a file is safe. Confirm the ruleset version, file coverage, and parser compatibility.", docs: "https://yara.readthedocs.io/en/stable/commandline.html" },
    ],
  },
  {
    slug: "grc",
    title: "Governance, Risk, and Compliance",
    icon: "clipboard-check",
    description: "Maintain accountable policies, control evidence, risk decisions, and audit-ready remediation records.",
    overview: "GRC connects security objectives to business ownership and evidence. Keep control statements testable, evidence minimal, and exceptions approved with an expiration and accountable risk owner.",
    objectives: ["Map controls to evidence", "Maintain a risk register", "Track corrective actions to closure"],
    prerequisites: ["A named control owner and framework scope", "An approved evidence repository", "A risk acceptance and exception process"],
    technologies: ["NIST CSF", "ISO 27001", "CIS Controls", "Risk register", "Audit evidence"],
    resources: [{ title: "NIST Cybersecurity Framework", url: "https://www.nist.gov/cyberframework" }, { title: "CIS Critical Security Controls", url: "https://www.cisecurity.org/controls" }],
    items: [
      { slug: "control-evidence-review", title: "Control evidence review", kind: "procedure", platform: "GRC evidence repository", difficulty: "Beginner", summary: "Map a control to current, attributable evidence and confirm its scope, owner, date, and retention restrictions.", command: "Record control ID, evidence source, collection date, owner, scope, and reviewer in the approved evidence index.", intermediate: "Compare evidence dates and sampled assets with the control's documented frequency and applicability statement.", configuration: "Use access-controlled evidence storage, versioning, and retention labels. Redact secrets and personal information not required to demonstrate the control.", expected: "Each control has a testable statement, evidence reference, owner, review date, and disposition. Evidence should support the control without unnecessary data.", advanced: "Independently sample evidence, document limitations, and link findings to corrective actions with due dates.", troubleshooting: "An old policy document may not show current operation. Request a current operational sample from the control owner.", docs: "https://csrc.nist.gov/projects/cybersecurity-framework" },
      { slug: "risk-and-exception-tracking", title: "Risk and exception tracking", kind: "configuration", platform: "Risk register and change governance", difficulty: "Intermediate", summary: "Record a security exception with its business rationale, affected assets, compensating controls, owner, and expiration.", command: "Review the approved risk register for owner, treatment, due date, residual rating, and acceptance authority.", intermediate: "Reassess expired exceptions and compare remediation status with current asset and threat context.", configuration: "Require a named executive or delegated risk owner, time-bound approval, compensating controls, and periodic revalidation.", expected: "Open risks have an accountable owner and next action. A risk score is not a substitute for documenting assumptions and business impact.", advanced: "Report overdue high-impact items, challenge unsupported acceptances, and verify closure evidence before changing status.", troubleshooting: "If rating scales differ across teams, use the organization's approved method and preserve the original assessment history.", docs: "https://www.nist.gov/cyberframework" },
    ],
  },
  {
    slug: "wireless-security",
    title: "Wireless Security",
    icon: "wifi",
    description: "Administer approved wireless networks, client profiles, encryption policy, and access-point inventory.",
    overview: "Wireless security focuses on authorized infrastructure and client configuration. Use passive status checks and managed controller records; do not disrupt radio services or inspect unrelated users' traffic.",
    objectives: ["Inventory local wireless interfaces", "Review approved encryption policy", "Reconcile access points with the controller"],
    prerequisites: ["Ownership or authorization for the wireless environment", "A managed access-point inventory", "A maintenance path that preserves business connectivity"],
    technologies: ["Wi-Fi", "WPA3", "802.1X", "RADIUS", "Network access control"],
    resources: [{ title: "Wi-Fi Alliance security", url: "https://www.wi-fi.org/discover-wi-fi/security" }, { title: "NIST WLAN security guidance", url: "https://csrc.nist.gov/pubs/sp/800/153/final" }],
    items: [
      { slug: "wireless-client-status", title: "Wireless client status", kind: "command", platform: "NetworkManager nmcli", difficulty: "Beginner", summary: "Check local wireless device and connection state without scanning for or connecting to nearby networks.", command: "nmcli -f DEVICE,TYPE,STATE,CONNECTION device status", intermediate: "iw dev", configuration: "Use managed profiles with approved authentication, disable auto-join for untrusted networks, and store credentials in the operating system's protected key store.", expected: "The output lists local interface state and active connection names. Treat SSIDs as potentially sensitive location information.", advanced: "Compare the active profile with the managed endpoint baseline and investigate unmanaged profiles through the endpoint process.", troubleshooting: "No wireless device can indicate a wired host, disabled radio, or missing driver. Do not install an unapproved driver to force discovery.", docs: "https://networkmanager.dev/docs/api/latest/nmcli.html" },
      { slug: "wireless-access-point-policy", title: "Wireless access-point policy review", kind: "procedure", platform: "Managed wireless controller", difficulty: "Intermediate", summary: "Compare access-point inventory, encryption mode, management access, and firmware state against the approved controller baseline.", command: "Export the controller's read-only AP inventory and policy summary for the approved site.", intermediate: "Reconcile AP serials, locations, firmware versions, SSID policy, and management owners with the asset register.", configuration: "Prefer modern supported encryption and enterprise authentication where applicable. Separate guest access from internal networks and restrict controller administration.", expected: "Every AP maps to an approved location, owner, firmware baseline, and documented SSID policy. Exceptions require a change record.", advanced: "Review controller audit logs and firmware notices, then stage upgrades and validate client connectivity before broad rollout.", troubleshooting: "A missing AP may be offline or newly installed. Verify with the site owner and controller health before marking it unauthorized.", docs: "https://csrc.nist.gov/pubs/sp/800/153/final" },
    ],
  },
  {
    slug: "security-fundamentals",
    title: "Cybersecurity Fundamentals",
    icon: "shield",
    description: "Apply core security principles for asset inventory, least privilege, secure configuration, and resilient operations.",
    overview: "Security fundamentals provide shared practices for reducing exposure: know what exists, assign owners, limit access, patch supported systems, protect data, and verify recovery.",
    objectives: ["Build an accountable asset inventory", "Apply least privilege and secure defaults", "Verify backup and monitoring coverage"],
    prerequisites: ["A defined organization or lab scope", "Asset owners and data classification", "An approved baseline and change process"],
    technologies: ["NIST CSF", "CIS Controls", "Asset inventory", "MFA", "Backups"],
    resources: [{ title: "NIST Cybersecurity Framework", url: "https://www.nist.gov/cyberframework" }, { title: "CIS Critical Security Controls", url: "https://www.cisecurity.org/controls" }],
    items: [
      { slug: "asset-inventory-baseline", title: "Asset inventory baseline", kind: "procedure", platform: "Configuration management database", difficulty: "Beginner", summary: "Create a minimum inventory of owned systems, services, software, business purpose, criticality, and accountable owner.", command: "Compare the approved asset inventory export with the deployment or endpoint-management platform's read-only device list.", intermediate: "Group records by owner, environment, support status, and last-seen time; investigate stale records before removing them.", configuration: "Require owner, environment, lifecycle state, data classification, and review date. Restrict inventory exports because they can expose internal topology.", expected: "Every active critical asset has a named owner and supported lifecycle status. Unknown records are assigned for investigation, not deleted automatically.", advanced: "Reconcile cloud, endpoint, source-control, and procurement sources on a schedule and record provenance for each field.", troubleshooting: "Different systems may use different identifiers. Keep source IDs and avoid merging records solely by hostname.", docs: "https://www.cisecurity.org/controls/inventory-and-control-of-enterprise-assets" },
      { slug: "least-privilege-and-backup-baseline", title: "Least privilege and recovery baseline", kind: "configuration", platform: "Identity, endpoint, and backup management", difficulty: "Intermediate", summary: "Review MFA coverage, privileged account ownership, backup success, and restore-test evidence for in-scope services.", command: "Compare privileged access, MFA, backup job, and restore-test reports with the approved service inventory.", intermediate: "For each gap, record the affected owner, business impact, compensating control, and remediation date.", configuration: "Use separate admin identities, phishing-resistant MFA where available, monitored emergency accounts, encrypted backups, and tested recovery procedures.", expected: "The report identifies measurable exceptions and owners. A successful backup job does not prove that the data can be restored.", advanced: "Perform a scoped restore exercise in an isolated environment and verify application integrity with the service owner.", troubleshooting: "A missing report may be a telemetry gap rather than a control failure. Confirm collection coverage and report generation time.", docs: "https://www.cisecurity.org/controls" },
    ],
  },
];

function renderGuide(domain, item) {
  const commandBlock = `~~~sh\n${item.command}\n~~~`;
  return `## Introduction
${item.summary} This page is part of ${domain.title} and is intended for authorized defensive administration.

## Prerequisites
- ${domain.prerequisites.join("\n- ")}
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
${item.configuration}

## Basic commands
${commandBlock}

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
${item.intermediate}
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
${item.advanced}

## Practical example and expected output
Run the basic check against the approved environment. ${item.expected}

## Troubleshooting
${item.troubleshooting}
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
- [${domain.resources[0].title}](${domain.resources[0].url})
- [${item.title} reference](${item.docs})
`;
}

export const additionalCybersecurityDomains = domains.map((domain, domainOrder) => ({
  ...domain,
  sortOrder: domainOrder + 8,
  published: true,
  tags: [domain.slug, "defensive-security"],
  sections: domain.items.map((item, sectionOrder) => ({
    slug: item.slug,
    title: item.title,
    summary: item.summary,
    kind: item.kind,
    platform: item.platform,
    difficulty: item.difficulty,
    tags: [domain.slug, item.slug, "defensive"],
    markdown: renderGuide(domain, item),
    sortOrder: sectionOrder,
    version: "1.0",
    published: true,
    relatedSlugs: [],
  })),
}));
