---
title: "Evidence, findings, and remediation validation"
slug: "assessment-reporting"
discipline: "penetration-testing"
category: "procedure"
description: "Write reproducible, risk-ranked findings with minimal evidence and a clear retest procedure."
difficulty: "Intermediate"
platforms:
  - "Assessment workflow"
tags:
  - "reporting"
  - "evidence"
  - "remediation"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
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
