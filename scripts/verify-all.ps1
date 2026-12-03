$ErrorActionPreference = "Stop"
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21.0.10"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "=== 1. VERIFY TESSERACT OCR LANGUAGE MODEL ==="
Get-Item "backend\tessdata\eng.traineddata" | Select-Object Name, Length | Format-Table -AutoSize

Write-Host "=== 2. BACKEND MAVEN COMPILE & JUNIT 5 TEST SUITE ==="
& "C:\Program Files\apache-maven-4.0.0-rc-5\bin\mvn.cmd" -f backend\pom.xml compile test

Write-Host "=== 3. FRONTEND DEPENDENCIES & PRODUCTION BUILD ==="
npm --prefix frontend ls --depth=0
npm --prefix frontend run build
