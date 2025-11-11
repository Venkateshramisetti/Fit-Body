# Python Backend (Flask) Quickstart

This service provides the `/chat` HTTP endpoint used by the chatbot, with a `/health` status endpoint.

## One-Command Start (Windows)

1. Open PowerShell in this folder:
   - `cd python_backend`
2. Run the start script (creates venv, installs deps, starts server):
   - `./start.ps1`
   - Optional args: `./start.ps1 -Port 5006 -Model gemma-3-1b-it`

Server starts at `http://localhost:5006` by default.

## Manual Start

```powershell
cd python_backend
python -m venv venv
. ./venv/Scripts/Activate.ps1
pip install -r requirements.txt
$env:PORT='5006'; $env:GENAI_MODEL_NAME='gemma-3-1b-it'; python app.py
```

## Health Check

```powershell
Invoke-RestMethod -Method Get -Uri http://localhost:5006/health | ConvertTo-Json -Depth 5
```

## Send Chat Message

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:5006/chat -Body (ConvertTo-Json @{ message = 'Hello Flask' }) -ContentType 'application/json' | ConvertTo-Json -Depth 5
```

## Notes
- Set `GOOGLE_API_KEY` in your environment or in a `.env` file.
- If the model isn’t ready, the `/chat` endpoint returns a friendly fallback instead of 500.
- Ngrok is disabled by default; enable via `ENABLE_NGROK=true` and provide `NGROK_AUTH_TOKEN` if needed.