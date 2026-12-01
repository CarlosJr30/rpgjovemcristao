[CmdletBinding()]
param(
    [switch]$InstallNodeDependencies
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$expectedBranch = 'codex/rpg2-004-official-travelers'

function Get-CommandVersion([string]$Name, [string[]]$Arguments) {
    $command = Get-Command $Name -ErrorAction SilentlyContinue
    if (-not $command) { return $null }
    try { return (& $command.Source @Arguments 2>$null | Select-Object -First 1).Trim() }
    catch { return $null }
}

Push-Location $repoRoot
try {
    $branch = (& git branch --show-current).Trim()
    if ($LASTEXITCODE -ne 0) { throw 'Git não conseguiu identificar a branch.' }
    if ($branch -ne $expectedBranch) {
        throw "Branch inesperada '$branch'. Faça checkout normal de '$expectedBranch' após proteger alterações locais."
    }

    $gitVersion = Get-CommandVersion 'git' @('--version')
    $nodeVersion = Get-CommandVersion 'node' @('--version')
    $npmVersion = Get-CommandVersion 'npm' @('--version')
    $codeVersion = Get-CommandVersion 'code' @('--version')
    $blenderVersion = Get-CommandVersion 'blender' @('--version')
    $python310 = Get-CommandVersion 'py' @('-3.10', '--version')
    if (-not $python310) { $python310 = Get-CommandVersion 'py' @('-3.11', '--version') }
    $nvidiaSmi = Get-CommandVersion 'nvidia-smi' @('--query-gpu=name,memory.total', '--format=csv,noheader')

    Write-Host "Branch: $branch"
    Write-Host "Git: $(if ($gitVersion) { $gitVersion } else { 'AUSENTE' })"
    Write-Host "Node: $(if ($nodeVersion) { $nodeVersion } else { 'AUSENTE' }) (esperado v24.16.0)"
    Write-Host "npm: $(if ($npmVersion) { $npmVersion } else { 'AUSENTE' }) (esperado 11.13.0)"
    Write-Host "VS Code CLI: $(if ($codeVersion) { $codeVersion } else { 'não encontrado no PATH' })"
    Write-Host "Blender: $(if ($blenderVersion) { $blenderVersion } else { 'não encontrado no PATH' })"
    Write-Host "Python para venv: $(if ($python310) { $python310 } else { 'Python 3.10/3.11 via py launcher não encontrado' })"
    Write-Host "GPU NVIDIA: $(if ($nvidiaSmi) { $nvidiaSmi } else { 'nvidia-smi indisponível; instalar/validar driver NVIDIA' })"

    if ($nodeVersion -ne 'v24.16.0') { Write-Warning 'Instale Node.js 24.16.0 pelo distribuidor oficial antes de usar o projeto.' }
    if ($npmVersion -ne '11.13.0') { Write-Warning 'Ative npm 11.13.0 para corresponder ao packageManager e ao CI.' }

    if ($InstallNodeDependencies -and -not (Test-Path -LiteralPath (Join-Path $repoRoot 'node_modules'))) {
        if ($nodeVersion -ne 'v24.16.0' -or $npmVersion -ne '11.13.0') {
            throw 'Pré-requisitos Node/npm não correspondem às versões exigidas; npm ci não foi executado.'
        }
        & npm ci
        if ($LASTEXITCODE -ne 0) { throw 'npm ci falhou.' }
    } elseif ($InstallNodeDependencies) {
        Write-Host 'node_modules já existe; nenhuma reinstalação executada.'
    }

    $pythonPath = Join-Path $repoRoot 'dev-assets\rpg2-004\.venv\Scripts\python.exe'
    if (-not (Test-Path -LiteralPath $pythonPath)) {
        $pyLauncher = Get-Command 'py' -ErrorAction SilentlyContinue
        if ($pyLauncher) {
            $pythonTag = if ((Get-CommandVersion 'py' @('-3.10', '--version'))) { '3.10' } else { '3.11' }
            $available = Get-CommandVersion 'py' @("-$pythonTag", '--version')
            if ($available) {
                New-Item -ItemType Directory -Force -Path (Split-Path $pythonPath) | Out-Null
                & py "-$pythonTag" -m venv (Join-Path $repoRoot 'dev-assets\rpg2-004\.venv')
                if ($LASTEXITCODE -ne 0) { throw 'Criação do venv isolado falhou.' }
                Write-Host "Venv criado com $available; nenhuma dependência de IA foi instalada."
            } else {
                Write-Warning 'Instale Python 3.10 ou 3.11 com o Python Launcher para preparar o venv isolado.'
            }
        } else {
            Write-Warning 'Python Launcher ausente; nenhum ambiente Python foi criado.'
        }
    } else {
        Write-Host 'Venv isolado já existe; mantido sem reinstalação.'
    }

    Write-Host 'Nenhum Blender, driver, PyTorch, modelo ou token foi instalado/configurado por este script.'
    Write-Host 'Consulte docs/architecture/RPG2-HANDOFF.md antes de instalar o SF3D e seus pesos.'
} finally {
    Pop-Location
}
