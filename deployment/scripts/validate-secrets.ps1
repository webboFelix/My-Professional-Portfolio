$ErrorActionPreference = "Stop"

$encrypted = Join-Path $PSScriptRoot "..\..\secrets\production.enc.yaml"
if (-not (Test-Path $encrypted)) {
    throw "Missing secrets/production.enc.yaml."
}

$firstLine = Get-Content $encrypted -TotalCount 1
if ($firstLine -notmatch 'ENC\[|sops:') {
    throw "Encrypted secrets file does not appear to be SOPS output."
}

Write-Host "Encrypted SOPS file structure is present."
