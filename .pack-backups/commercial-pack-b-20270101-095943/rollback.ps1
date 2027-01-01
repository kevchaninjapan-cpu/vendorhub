$ErrorActionPreference = 'Stop'
$project = Split-Path (Split-Path $PSScriptRoot)
$files = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'manifest.json') -Raw | ConvertFrom-Json
foreach ($f in $files) {
 $dest = Join-Path $project $f; $save = Join-Path $PSScriptRoot ('files\' + $f)
 if (Test-Path -LiteralPath $save) { Copy-Item -LiteralPath $save -Destination $dest -Force } elseif (Test-Path -LiteralPath $dest) { Remove-Item -LiteralPath $dest -Force }
}
Write-Host 'Commercial B rolled back.'
