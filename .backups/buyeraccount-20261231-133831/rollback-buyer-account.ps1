# Undo the VendorHub buyer account and offer guidance update using the most recent backup
param([string]$Repo = "C:\Users\kevch\Desktop\ProjectFortuna\vendorhub")
$ErrorActionPreference = "Stop"
$Repo = $Repo.TrimEnd('\')
$latest = [System.IO.Directory]::GetDirectories((Join-Path $Repo ".backups"), "buyeraccount-*") | Sort-Object -Descending | Select-Object -First 1
if (-not $latest) { Write-Host "No buyer account backup found." -ForegroundColor Red; exit 1 }
$listFile = Join-Path $latest "_new-files.txt"
if ([System.IO.File]::Exists($listFile)) {
  foreach ($rel in [System.IO.File]::ReadAllLines($listFile)) {
    if (-not $rel) { continue }
    $p = Join-Path $Repo $rel
    if ([System.IO.File]::Exists($p)) { [System.IO.File]::Delete($p); Write-Host "Removed $rel" }
  }
}
foreach ($f in [System.IO.Directory]::GetFiles($latest, "*", [System.IO.SearchOption]::AllDirectories)) {
  $name = [System.IO.Path]::GetFileName($f)
  if ($name -eq "_new-files.txt" -or $name -eq "rollback-buyer-account.ps1") { continue }
  $rel = $f.Substring($latest.Length + 1)
  $dest = Join-Path $Repo $rel
  [void][System.IO.Directory]::CreateDirectory([System.IO.Path]::GetDirectoryName($dest))
  [System.IO.File]::Copy($f, $dest, $true)
  Write-Host "Restored $rel"
}
foreach ($dir in @("src\app\(authenticated)\account\viewings", "src\app\(site)\buying\making-an-offer", "src\components\viewings")) {
  $d = Join-Path $Repo $dir
  if ([System.IO.Directory]::Exists($d) -and [System.IO.Directory]::GetFileSystemEntries($d).Length -eq 0) { [System.IO.Directory]::Delete($d) }
}
Write-Host "Rollback done from $([System.IO.Path]::GetFileName($latest))" -ForegroundColor Green
