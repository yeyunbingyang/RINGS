$projectRoot = Split-Path -Parent $PSScriptRoot

function Test-ProjectEnvironment {
    $node = Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $node) {
        Write-Host '[检查] 需要在 PATH 中提供 Node.js 24 或更新版本。'
        return 1
    }
    $version = & $node.Source --version
    if ($LASTEXITCODE -ne 0 -or $version -notmatch '^v([0-9]+)\.' -or [int]$Matches[1] -lt 24) {
        Write-Host "[检查] Node.js 版本检查失败：$version，需要 24 或更新版本。"
        return 1
    }
    foreach ($file in @(
        'script/serve.mjs',
        'script/prepare-workspace.mjs',
        'script/preview.config.mjs',
        'script/workspace-store.mjs',
        'script/attachment-store.mjs',
        'pnpm-lock.yaml',
        'apps/client/workspace/index.html',
        'apps/client/workspace/gantt.html'
    )) {
        if (-not (Test-Path -LiteralPath (Join-Path $projectRoot $file) -PathType Leaf)) {
            Write-Host "[检查] 缺少随插件交付的文件：$file"
            return 1
        }
    }
    & $node.Source (Join-Path $PSScriptRoot 'prepare-workspace.mjs') --check | Out-Host
    $buildCode = $LASTEXITCODE
    if ($buildCode -eq 10) {
        Write-Host '[检查] React 工作台需要准备或重新构建。'
        return 10
    }
    if ($buildCode -ne 0) { return $buildCode }
    Write-Host "[检查] Node.js $version 与 React 工作台已就绪。"
    return 0
}

function Install-ProjectEnvironment {
    Push-Location -LiteralPath $projectRoot
    try {
        $pnpm = Get-Command pnpm.cmd, pnpm.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        $npm = Get-Command npm.cmd -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($pnpm) {
            & $pnpm.Source install --frozen-lockfile | Out-Host
        } elseif ($npm) {
            & $npm.Source exec --yes --package=pnpm@10.30.0 -- pnpm install --frozen-lockfile | Out-Host
        } else {
            throw '需要在 PATH 中提供 pnpm 或 Node.js 随附的 npm，以安装 React 工作台依赖。'
        }
        if ($LASTEXITCODE -ne 0) { throw "安装 RINGS 依赖失败，退出码 $LASTEXITCODE。" }

        & node.exe (Join-Path $PSScriptRoot 'prepare-workspace.mjs') | Out-Host
        if ($LASTEXITCODE -ne 0) { throw "构建 React 工作台失败，退出码 $LASTEXITCODE。" }
    } finally {
        Pop-Location
    }
}

function Start-ProjectApplication {
    param([string]$HostAddress, [int]$Port)

    & node.exe (Join-Path $PSScriptRoot 'serve.mjs') $HostAddress $Port | Out-Host
    return $LASTEXITCODE
}
