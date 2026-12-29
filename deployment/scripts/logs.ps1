param(
    [Parameter(Mandatory = $true)]
    [string]$Server,

    [Parameter(Mandatory = $true)]
    [string]$User,

    [ValidateSet("api", "frontend", "updater", "caddy", "all")]
    [string]$Service = "all",

    [string]$RemotePath = "/opt/my-portfolio"
)

$ErrorActionPreference = "Stop"
$command = if ($Service -eq "all") {
    "docker compose logs --tail=200"
} else {
    "docker compose logs --tail=200 $Service"
}
ssh "$User@$Server" "cd '$RemotePath' && $command"
