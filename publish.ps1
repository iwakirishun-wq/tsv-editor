[CmdletBinding()]
param([switch]$VerifyOnly)

# GitHub Pages だけに公開する（GAS版は 2026-12-26 で終了。gas/ は記録として残し、更新しない）

$ErrorActionPreference = 'Stop'
$repo = $PSScriptRoot
$stage = 'preflight'
Push-Location $repo
try {
    $source = Join-Path $repo 'index.html'
    $branch = (& git branch --show-current).Trim()
    if ($LASTEXITCODE -ne 0 -or $branch -ne 'main') { throw 'Publish from main only.' }
    & git diff --quiet HEAD -- index.html sw.js manifest.json icon.svg vendor publish.ps1
    if ($LASTEXITCODE -ne 0) { throw 'Commit the release files before publishing.' }
    $commit = (& git rev-parse HEAD).Trim()
    $remote = (& git remote get-url origin).Trim()
    if ($LASTEXITCODE -ne 0 -or $remote -notmatch 'github\.com[:/]iwakirishun-wq/tsv-editor(?:\.git)?$') { throw 'Unexpected GitHub origin; stopping.' }
    $pagesJson = & gh api repos/iwakirishun-wq/tsv-editor/pages
    if ($LASTEXITCODE -ne 0) { throw 'Cannot read GitHub Pages configuration.' }
    $pages = $pagesJson | ConvertFrom-Json
    if ($pages.source.branch -ne 'main') { throw 'GitHub Pages must publish main.' }

    if (-not $VerifyOnly) {
        $stage = 'GitHub push'
        & git push origin main
        if ($LASTEXITCODE -ne 0) { throw 'GitHub push failed.' }
    }

    $stage = 'GitHub main verification'
    $remoteMain = & git ls-remote origin refs/heads/main
    if ($LASTEXITCODE -ne 0 -or ($remoteMain -split '\s+')[0] -ne $commit) { throw 'GitHub main does not match the local release commit.' }
    $stage = 'GitHub Pages verification'
    $expected = [IO.File]::ReadAllText($source).Replace("`r`n", "`n")
    $pagesMatch = $false
    for ($attempt = 0; $attempt -lt 24; $attempt++) {
        try {
            $url = $pages.html_url.TrimEnd('/') + '/index.html?release=' + $commit + '&attempt=' + $attempt
            $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 30
            $actual = if ($response.Content -is [byte[]]) { [Text.Encoding]::UTF8.GetString($response.Content) } else { [string]$response.Content }
            if ($actual.Replace("`r`n", "`n") -ceq $expected) { $pagesMatch = $true; break }
        } catch { Write-Host 'Pages response not ready; retrying.' }
        Start-Sleep -Seconds 10
    }
    if (-not $pagesMatch) { throw 'Pages still differs from the local release. Publication is NOT verified.' }
    foreach ($asset in @('manifest.json', 'sw.js', 'icon.svg')) {
        $assetUrl = $pages.html_url.TrimEnd('/') + '/' + $asset + '?release=' + $commit
        $assetResponse = Invoke-WebRequest -Uri $assetUrl -UseBasicParsing -TimeoutSec 30
        $assetText = if ($assetResponse.Content -is [byte[]]) { [Text.Encoding]::UTF8.GetString($assetResponse.Content) } else { [string]$assetResponse.Content }
        if ($assetText.Replace("`r`n", "`n") -cne [IO.File]::ReadAllText((Join-Path $repo $asset)).Replace("`r`n", "`n")) {
            throw ('Pages asset differs from the release: ' + $asset)
        }
    }

    Write-Host 'VERIFIED: GitHub Pages contains the local release.' -ForegroundColor Green
} catch {
    Write-Error ('Publication stopped at ' + $stage + ': ' + $_.Exception.Message) -ErrorAction Continue
    exit 1
} finally {
    Pop-Location
}
