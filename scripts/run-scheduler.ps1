<#
 Fires due schedules when you run the API WITHOUT docker compose.
 Calls POST /internal/schedules/run-due once a minute (the agent service decides which schedules are due).

 Usage (PowerShell, from the repo root):
   $env:INTERNAL_API_KEY = "<same value as INTERNAL_API_KEY in api-server/agent_service/.env>"
   .\scripts\run-scheduler.ps1
   .\scripts\run-scheduler.ps1 -BaseUrl http://localhost:8000 -IntervalSeconds 30
#>
param(
  [string]$BaseUrl = "http://localhost:8000",
  [int]$IntervalSeconds = 60
)

if (-not $env:INTERNAL_API_KEY) {
  Write-Error "Set `$env:INTERNAL_API_KEY first (same value as in api-server/agent_service/.env)."
  exit 1
}

Write-Host "Scheduler started: POST $BaseUrl/internal/schedules/run-due every $IntervalSeconds s. Press Ctrl+C to stop."
while ($true) {
  try {
    $result = Invoke-RestMethod -Method Post -Uri "$BaseUrl/internal/schedules/run-due" -Headers @{ "X-Internal-Key" = $env:INTERNAL_API_KEY }
    $stamp = Get-Date -Format "HH:mm:ss"
    Write-Host "[$stamp] fired: $($result.fired.Count)  errors: $($result.errors.Count)"
    foreach ($e in $result.errors) { Write-Warning "$($e.schedule_id): $($e.error)" }
  } catch {
    Write-Warning "run-due failed: $($_.Exception.Message)"
  }
  Start-Sleep -Seconds $IntervalSeconds
}
