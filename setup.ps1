# setup.ps1
Write-Host "Setting up CivicLens AI..."

# 1. Check Python
$python_exe = "python"
try {
    $py_ver = &$python_exe --version 2>&1
    Write-Host "Found $($py_ver)"
} catch {
    Write-Host "Error: Python 3.11 or 3.12 is required but not found in PATH." -ForegroundColor Red
    exit 1
}

# 2. Check Node
try {
    $node_ver = &node --version 2>&1
    Write-Host "Found Node.js $node_ver"
} catch {
    Write-Host "Error: Node.js is required but not found in PATH." -ForegroundColor Red
    exit 1
}

# 3. Setup Backend venv
Write-Host "Setting up Python virtual environment in backend/.venv..."
cd backend
&$python_exe -m venv .venv
$venv_python = ".\.venv\Scripts\python.exe"
$venv_pip = ".\.venv\Scripts\pip.exe"

Write-Host "Upgrading pip..."
&$venv_python -m pip install --upgrade pip

Write-Host "Installing requirements..."
&$venv_pip install -r requirements.txt

# 4. Migrate Database
Write-Host "Running database migrations..."
if (-not (Test-Path "..\civiclens.db")) {
    $env:DATABASE_URL = "sqlite:///../civiclens.db"
    &$venv_python -c "from app.db import init_db; init_db()"
}

# 5. Seed Database
Write-Host "Seeding database with demo data..."
$env:DATABASE_URL = "sqlite:///../civiclens.db"
$env:DEMO_MODE = "true"
&$venv_python -m app.seed
cd ..

# 6. Setup Frontend
Write-Host "Installing frontend dependencies..."
cd frontend
npm install
cd ..

# 7. Environment File
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env from .env.example."
}

Write-Host "Setup complete! You can now run run-all.ps1" -ForegroundColor Green
