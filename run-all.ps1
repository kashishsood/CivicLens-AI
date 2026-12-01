# run-all.ps1
Write-Host "Starting CivicLens AI stack..."
Start-Process powershell -ArgumentList "-ExecutionPolicy Bypass -NoExit -File .\run-backend.ps1"
Start-Process powershell -ArgumentList "-ExecutionPolicy Bypass -NoExit -File .\run-frontend.ps1"
Write-Host "Backend and Frontend started in separate windows." -ForegroundColor Green
