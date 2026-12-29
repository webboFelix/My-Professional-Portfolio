param(
    [Parameter(Mandatory = $true)]
    [string]$Server,

    [Parameter(Mandatory = $true)]
    [string]$User,

    [string]$RemotePath = "/opt/my-portfolio"
)

$ErrorActionPreference = "Stop"
ssh "$User@$Server" "cd '$RemotePath' && docker compose ps && docker ps --format '{{.Names}} {{.Ports}} {{.Status}}'"
