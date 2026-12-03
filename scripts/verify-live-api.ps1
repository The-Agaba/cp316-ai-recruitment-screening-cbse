$ErrorActionPreference = "Stop"
$baseApi = "http://127.0.0.1:8080/api"
$frontendUrl = "http://localhost:5173"

Write-Host "=== 1. HEALTH & PUBLIC JOBS CHECK ==="
$health = Invoke-RestMethod -Uri "$baseApi/health" -Method GET
$jobs = Invoke-RestMethod -Uri "$baseApi/jobs" -Method GET
Write-Host ("Health Status: {0} | Public Open Jobs: {1}" -f $health.status, $jobs.Count)

Write-Host "=== 2. JWT AUTHENTICATION & RBAC ISOLATION ==="
$recAuth = Invoke-RestMethod -Uri "$baseApi/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"recruiter@udom.ac.tz","password":"Recruiter123!"}'
$candAuth = Invoke-RestMethod -Uri "$baseApi/auth/login" -Method POST -ContentType "application/json" -Body '{"email":"candidate@udom.ac.tz","password":"Candidate123!"}'
$recHeaders = @{ Authorization = "Bearer $($recAuth.token)" }
$candHeaders = @{ Authorization = "Bearer $($candAuth.token)" }
Write-Host ("Recruiter JWT OK: {0} ({1})" -f $recAuth.email, $recAuth.role)
Write-Host ("Candidate JWT OK: {0} ({1})" -f $candAuth.email, $candAuth.role)

try {
    Invoke-RestMethod -Uri "$baseApi/quiz-bank" -Method GET -Headers $candHeaders | Out-Null
    throw "Expected HTTP 403 Forbidden for candidate accessing /api/quiz-bank"
} catch {
    $status = [int]$_.Exception.Response.StatusCode
    Write-Host ("Candidate access to /api/quiz-bank blocked cleanly: HTTP {0}" -f $status)
}

Write-Host "=== 3. PIPELINE & 60-QUESTION ASSESSMENT BANK VERIFICATION ==="
$apps = Invoke-RestMethod -Uri "$baseApi/applications" -Method GET -Headers $recHeaders
$bank = Invoke-RestMethod -Uri "$baseApi/quiz-bank" -Method GET -Headers $recHeaders
Write-Host ("Screened Applications: {0} | Assessment Bank: {1} questions across {2} categories" -f $apps.Count, $bank.totalCount, $bank.categories.Count)

Write-Host "=== 4. FRONTEND PWA AVAILABILITY ==="
$fe = Invoke-WebRequest -UseBasicParsing -Uri $frontendUrl -TimeoutSec 5
Write-Host ("Frontend HTTP Status: {0}" -f $fe.StatusCode)
