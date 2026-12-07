# KaoBuddy 服务固化启动脚本（幂等）
# 8000 端口已被占用则不重复启动；否则用 cmd /c start 脱离会话拉起 uvicorn。
$ErrorActionPreference = 'Stop'
$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 8000

function Test-Port($p) {
    try {
        $c = New-Object System.Net.Sockets.TcpClient
        $iar = $c.BeginConnect('127.0.0.1', $p, $null, $null)
        $ok = $iar.AsyncWaitHandle.WaitOne(800, $false)
        if ($ok) { $c.EndConnect($iar) }
        $c.Close()
        return $ok
    } catch { return $false }
}

if (Test-Port $port) {
    Write-Output "port $port already in use, skip start."
    exit 0
}

$python = Join-Path $projectDir '.venv\Scripts\python.exe'
if (-not (Test-Path $python)) {
    Write-Error "Python venv not found: $python"
    exit 1
}

$log = Join-Path $projectDir 'server.log'
$errLog = Join-Path $projectDir 'server.err.log'

# 用 cmd /c 启动，输出重定向到文件；窗口隐藏；不等待返回
$cmdLine = 'cd /d "' + $projectDir + '" && "' + $python + '" -m uvicorn backend.app.main:app --host 127.0.0.1 --port ' + $port + ' > "' + $log + '" 2> "' + $errLog + '"'
$wshell = New-Object -ComObject WScript.Shell
$wshell.Run('cmd /c ' + $cmdLine, 0, $false) | Out-Null

Start-Sleep -Seconds 5
if (Test-Port $port) {
    Write-Output "KaoBuddy started on http://127.0.0.1:$port"
} else {
    Write-Error "start failed, see $errLog"
    exit 1
}
