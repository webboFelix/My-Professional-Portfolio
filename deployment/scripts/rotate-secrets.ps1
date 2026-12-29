$ErrorActionPreference = "Stop"

Write-Host "Secret rotation checklist:"
Write-Host "1. Generate or confirm a new age public key."
Write-Host "2. Update secrets/production.template.yaml with rotated credentials."
Write-Host "3. Encrypt and validate with encrypt-secrets.ps1."
Write-Host "4. Deploy production.enc.yaml."
Write-Host "5. Verify health checks and certificate-admin login."
Write-Host "6. Revoke old Turso, Cloudinary, Resend and administrator credentials."
