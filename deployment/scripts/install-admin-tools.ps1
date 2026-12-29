$ErrorActionPreference = "Stop"

Write-Host "Checking SOPS and age..."
foreach ($tool in @("sops", "age-keygen")) {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        Write-Host "Installing $tool..."
        winget install --exact --id $(if ($tool -eq "sops") { "Mozilla.SOPS" } else { "FiloSottile.Age" })
    } else {
        Write-Host "$tool is available."
    }
}
