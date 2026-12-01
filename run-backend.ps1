# run-backend.ps1
$env:DATABASE_URL = "sqlite:///../civiclens.db"
$env:DEMO_MODE = "true"

Write-Host "Starting FastAPI Backend..."
cd backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
