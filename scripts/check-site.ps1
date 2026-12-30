# VendorHub - site checks (needs the dev server running: npm run dev)
# 1. Every link on the home page opens a real page.
# 2. Every listing link on /buy opens.
# 3. The home page has the sticky phone bar.
param([string]$Base = "http://localhost:3000")
$ErrorActionPreference = "Stop"

function Get-Status([string]$url) {
  try { return [int](Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 90).StatusCode }
  catch {
    if ($_.Exception.Response) { return [int]$_.Exception.Response.StatusCode }
    return 0
  }
}
function Get-Links([string]$html, [string]$pattern) {
  [regex]::Matches($html, $pattern) | ForEach-Object { $_.Groups[1].Value.Replace("&amp;", "&") } | Sort-Object -Unique
}

try { $front = (Invoke-WebRequest -Uri "$Base/" -UseBasicParsing -TimeoutSec 90).Content }
catch { Write-Host "Can't reach $Base. Start the site with npm run dev, then run this again." -ForegroundColor Red; exit 1 }

$fails = 0
Write-Host "Home page links" -ForegroundColor Cyan
$links = Get-Links $front 'href="(/[^"#]*)' | Where-Object { $_ -and $_ -notmatch '^/_next/' }
foreach ($l in $links) {
  $code = Get-Status ($Base + $l)
  if ($code -eq 200) { Write-Host "PASS $l" } else { Write-Host "FAIL $l ($code)" -ForegroundColor Red; $fails++ }
}

Write-Host ""
Write-Host "Listing links on /buy" -ForegroundColor Cyan
$buy = (Invoke-WebRequest -Uri "$Base/buy" -UseBasicParsing -TimeoutSec 90).Content
$listingLinks = Get-Links $buy 'href="(/listings/[^"#]+)'
if (-not $listingLinks) { Write-Host "No listing links found on /buy (fine if nothing is live)." -ForegroundColor Yellow }
foreach ($l in $listingLinks) {
  $code = Get-Status ($Base + $l)
  if ($code -eq 200) { Write-Host "PASS $l" } else { Write-Host "FAIL $l ($code)" -ForegroundColor Red; $fails++ }
}

Write-Host ""
if ($front.Contains("Free valuation") -and $front.Contains("Start my sale")) { Write-Host "PASS sticky phone bar is on the home page" }
else { Write-Host "FAIL sticky phone bar not found on the home page" -ForegroundColor Red; $fails++ }

Write-Host ""
if ($fails -eq 0) { Write-Host "All checks passed." -ForegroundColor Green } else { Write-Host "$fails check(s) failed. Paste this to Copilot." -ForegroundColor Yellow }
