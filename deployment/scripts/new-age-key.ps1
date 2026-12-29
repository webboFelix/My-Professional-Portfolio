$ErrorActionPreference = "Stop"

$keyDirectory = Join-Path $PSScriptRoot "..\..\.age"
New-Item -ItemType Directory -Force -Path $keyDirectory | Out-Null
$keyDirectory = (Resolve-Path $keyDirectory).Path
$privateKey = Join-Path $keyDirectory "production.key"

if (Test-Path $privateKey) {
    throw "Production key already exists. Back it up and rotate intentionally; refusing to overwrite it."
}

age-keygen -o $privateKey
Write-Host "Private key created outside Git-tracked application content."
Write-Host "Public key:"
Get-Content $privateKey | Where-Object { $_ -match '^# public key:' } | ForEach-Object { $_ -replace '^# public key:\s*', '' }
