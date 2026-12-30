---
title: "Container runtime inventory"
slug: "container-runtime-inventory"
discipline: "devops"
category: "tool"
description: "List locally running containers and compare image references, owners, and published ports with the approved deployment inventory."
difficulty: "Beginner"
platforms:
  - "Docker Engine"
tags:
  - "devops"
  - "container-runtime-inventory"
  - "defensive"
version: "1.0.0"
status: published
updated_at: "2026-12-30"
---
## Introduction
List locally running containers and compare image references, owners, and published ports with the approved deployment inventory. This page is part of DevOps Administration and is intended for authorized defensive administration.

## Prerequisites
- A controlled repository and CI environment
- Least-privilege deployment credentials
- A documented rollback procedure
- Confirm the selected host, account, repository, or evidence source before running commands.

## Installation
Install the named vendor tool from its official source or an organization-approved package repository. Verify its version and signature where supported; do not install tools on production systems solely for exploratory testing.

## Configuration
Prefer immutable image digests, non-root users, read-only filesystems where supported, and explicit resource limits. Avoid mounting the host Docker socket into application containers.

## Basic commands
~~~sh
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}\t{{.Status}}'
~~~

### Parameters and interpretation
The command is scoped to the local file, approved account, or managed service named in this guide. Review its output in the context of the documented baseline; a command result alone is not proof of a security defect.

## Intermediate commands
~~~sh
docker image ls --digests
~~~

Record the tool version, collection time in UTC, asset identifier, and case or change reference. Redact secrets, tokens, personal data, and internal identifiers before sharing evidence.

## Advanced defensive administration
Compare runtime state to the signed deployment manifest and registry provenance. Review capabilities and mounted paths through the authorized host-management workflow.

## Practical example and expected output
Run the basic check against the approved environment. The table lists running container names, image references, published ports, and state. An unexpected port requires owner review, not an automatic stop.

## Troubleshooting
An empty list may mean the CLI points to a different context or daemon. Verify context before concluding that no workload is running.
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
- [Terraform CLI](https://developer.hashicorp.com/terraform/cli)
- [Container runtime inventory reference](https://docs.docker.com/reference/cli/docker/container/ls/)
