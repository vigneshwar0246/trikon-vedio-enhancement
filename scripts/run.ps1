param(
    [string]$HostAddress = "127.0.0.1",
    [int]$Port = 8000
)

$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$Python = Join-Path $ProjectRoot ".venv\Scripts\python.exe"
if (-not (Test-Path -LiteralPath $Python)) {
    throw "Project virtual environment not found at $Python. Create it and install backend requirements first."
}

& $Python -m uvicorn app.main:app --app-dir (Join-Path $ProjectRoot "backend") --host $HostAddress --port $Port --reload
exit $LASTEXITCODE
