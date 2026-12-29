---
title: "Azure CLI account and role inventory"
slug: "azure-cli-inventory"
discipline: "cloud-computing"
category: "tool"
description: "Verify the signed-in tenant and subscription before reviewing Azure resources and RBAC assignments."
difficulty: "Beginner"
platforms:
  - "Azure CLI"
tags:
  - "azure"
  - "entra-id"
  - "rbac"
  - "cli"
  - "open-source"
version: "1.0.0"
status: published
updated_at: "2026-12-29"
---
## Overview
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
