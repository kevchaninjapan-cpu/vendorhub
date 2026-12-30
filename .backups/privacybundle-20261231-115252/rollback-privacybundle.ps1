# Undo the VendorHub privacy bundle (code only) using the most recent backup.
# If you ran the database update, also run 20261229_listing_slug_privacy_undo.sql in Supabase.
param([string]$Repo = "C:\Users\kevch\Desktop\ProjectFortuna\vendorhub")
$ErrorActionPreference = "Stop"
$root = Join-Path $Repo ".backups"
$latest = [System.IO.Directory]::GetDirectories($root, "privacybundle-*") | Sort-Object -Descending | Select-Object -First 1
if (-not $latest) { Write-Host "No privacy bundle backup found." -ForegroundColor Red; exit 1 }
$listFile = Join-Path $latest "_new-files.txt"
if ([System.IO.File]::Exists($listFile)) {
  foreach ($rel in [System.IO.File]::ReadAllLines($listFile)) {
    if (-not $rel -or $rel -like "supabase\*") { continue }
    $p = Join-Path $Repo $rel
    if ([System.IO.File]::Exists($p)) { [System.IO.File]::Delete($p); Write-Host "Removed $rel" }
  }
}
foreach ($f in [System.IO.Directory]::GetFiles($latest, "*", [System.IO.SearchOption]::AllDirectories)) {
  $name = [System.IO.Path]::GetFileName($f)
  if ($name -eq "_new-files.txt" -or $name -eq "rollback-privacybundle.ps1") { continue }
  $rel = $f.Substring($latest.Length + 1)
  $dest = Join-Path $Repo $rel
  [void][System.IO.Directory]::CreateDirectory([System.IO.Path]::GetDirectoryName($dest))
  [System.IO.File]::Copy($f, $dest, $true)
  Write-Host "Restored $rel"
}
Write-Host "Rollback done from $([System.IO.Path]::GetFileName($latest))" -ForegroundColor Green
