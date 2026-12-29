# Undo the VendorHub location fix using the most recent backup
param([string]$Repo = "C:\Users\kevch\Desktop\ProjectFortuna\vendorhub")
$ErrorActionPreference = "Stop"
$latest = Get-ChildItem -LiteralPath (Join-Path $Repo ".backups") -Directory |
  Where-Object { $_.Name -like "locationfix-*" } | Sort-Object Name -Descending | Select-Object -First 1
if (-not $latest) { Write-Host "No location fix backup found." -ForegroundColor Red; exit 1 }
$listFile = Join-Path $latest.FullName "_new-files.txt"
if (Test-Path -LiteralPath $listFile) {
  Get-Content -LiteralPath $listFile | Where-Object { $_ } | ForEach-Object {
    $p = Join-Path $Repo $_
    if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Force; Write-Host "Removed $_" }
  }
}
Get-ChildItem -LiteralPath $latest.FullName -Recurse -File |
  Where-Object { $_.Name -ne "_new-files.txt" -and $_.Name -ne "rollback-locationfix.ps1" } | ForEach-Object {
  $rel = $_.FullName.Substring($latest.FullName.Length + 1)
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $Repo $rel) -Force
  Write-Host "Restored $rel"
}
Write-Host "Rollback done from $($latest.Name)" -ForegroundColor Green
