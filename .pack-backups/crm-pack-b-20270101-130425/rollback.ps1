$ErrorActionPreference='Stop'
Set-Location "$env:USERPROFILE\Desktop\ProjectFortuna\vendorhub"
foreach($m in (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'manifest.json') -Raw|ConvertFrom-Json)){if($m.existed){Copy-Item -LiteralPath (Join-Path $PSScriptRoot $m.path) -Destination $m.path -Force}else{if(Test-Path -LiteralPath $m.path){Remove-Item -LiteralPath $m.path -Force}}}
