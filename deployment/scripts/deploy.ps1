param(
    [Parameter(Mandatory = $true)]
    [string]$Server,

    [Parameter(Mandatory = $true)]
    [string]$User,

    [string]$RemotePath = "/opt/my-portfolio"
)

$ErrorActionPreference = "Stop"
$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$archive = Join-Path $env:TEMP "my-portfolio-deploy.zip"

Compress-Archive -Force -Path (
    Join-Path $repositoryRoot "backend",
    Join-Path $repositoryRoot "frontend",
    Join-Path $repositoryRoot "updater",
    Join-Path $repositoryRoot "deployment",
    Join-Path $repositoryRoot "secrets",
    Join-Path $repositoryRoot "docker-compose.yml",
    Join-Path $repositoryRoot ".env.example"
) -DestinationPath $archive

ssh "$User@$Server" "mkdir -p '$RemotePath'"
scp $archive "$User@$Server`:$RemotePath/deploy.zip"
ssh "$User@$Server" "cd '$RemotePath' && unzip -o deploy.zip -d '$RemotePath' && bash deployment/scripts/deploy.sh"
