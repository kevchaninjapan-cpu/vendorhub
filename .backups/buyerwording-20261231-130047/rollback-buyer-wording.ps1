# Undo the VendorHub buyer wording update using the most recent backup
param([string]$Repo = "C:\Users\kevch\Desktop\ProjectFortuna\vendorhub")
$ErrorActionPreference = "Stop"
$Repo = $Repo.TrimEnd('\')
$latest = [System.IO.Directory]::GetDirectories((Join-Path $Repo ".backups"), "buyerwording-*") | Sort-Object -Descending | Select-Object -First 1
if (-not $latest) { Write-Host "No buyer wording backup found." -ForegroundColor Red; exit 1 }
foreach ($f in [System.IO.Directory]::GetFiles($latest, "*", [System.IO.SearchOption]::AllDirectories)) {
  if ([System.IO.Path]::GetFileName($f) -eq "rollback-buyer-wording.ps1") { continue }
  $rel = $f.Substring($latest.Length + 1)
  $dest = Join-Path $Repo $rel
  [void][System.IO.Directory]::CreateDirectory([System.IO.Path]::GetDirectoryName($dest))
  [System.IO.File]::Copy($f, $dest, $true)
  Write-Host "Restored $rel"
}
Write-Host "Rollback done from $([System.IO.Path]::GetFileName($latest))" -ForegroundColor Green
