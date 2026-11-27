import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const releaseDir = path.join(rootDir, 'release');
const portableDir = path.join(releaseDir, '智图笔记_本地一键启动包');

if (!fs.existsSync(distDir) || !fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('Error: dist/index.html not found. Run "npm run build" first.');
  process.exit(1);
}

fs.rmSync(portableDir, { recursive: true, force: true });
fs.mkdirSync(portableDir, { recursive: true });
fs.cpSync(distDir, path.join(portableDir, 'dist'), { recursive: true });

// 1. Pure-ASCII PowerShell zero-dependency static server
const serverPs1 = `param(
    [int]$Port = 0,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$distRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'dist'))
if (-not (Test-Path $distRoot)) {
    Write-Host "ERROR: dist directory not found at $distRoot" -ForegroundColor Red
    exit 1
}

function Test-PortFree([int]$p) {
    $listener = $null
    try {
        $listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p)
        $listener.Start()
        return $true
    } catch {
        return $false
    } finally {
        if ($listener) {
            try { $listener.Stop() } catch {}
        }
    }
}

$selectedPort = $Port
if ($selectedPort -le 0) {
    foreach ($candidate in 4173..4199) {
        if (Test-PortFree $candidate) {
            $selectedPort = $candidate
            break
        }
    }
}

if ($selectedPort -le 0) {
    Write-Host "ERROR: No free port found in range 4173..4199." -ForegroundColor Red
    exit 1
}

$prefix = "http://localhost:$selectedPort/"
$http = New-Object System.Net.HttpListener
$http.Prefixes.Add($prefix)
$http.Start()

$mimeMap = @{
    '.html' = 'text/html; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.mjs'  = 'application/javascript; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.svg'  = 'image/svg+xml'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.ico'  = 'image/x-icon'
    '.json' = 'application/json; charset=utf-8'
    '.txt'  = 'text/plain; charset=utf-8'
}

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  MindGraph Lab is running locally!" -ForegroundColor Green
Write-Host "  URL : $prefix" -ForegroundColor Yellow
Write-Host "  Keep this window open while using the app." -ForegroundColor Gray
Write-Host "  Press Ctrl+C or close this window to stop." -ForegroundColor Gray
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

if (-not $NoBrowser) {
    Start-Process $prefix
}

try {
    while ($http.IsListening) {
        $ctx = $http.GetContext()
        $req = $ctx.Request
        $res = $ctx.Response

        try {
            $rawPath = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath)
            if ($rawPath -eq '/' -or [string]::IsNullOrWhiteSpace($rawPath)) {
                $relPath = 'index.html'
            } else {
                $relPath = $rawPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
            }

            $fullPath = [System.IO.Path]::GetFullPath((Join-Path $distRoot $relPath))
            if (-not $fullPath.StartsWith($distRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
                $res.StatusCode = 403
                $res.Close()
                continue
            }

            if ((Test-Path $fullPath) -and (Get-Item $fullPath).PSIsContainer) {
                $fullPath = Join-Path $fullPath 'index.html'
            }

            if (-not (Test-Path $fullPath -PathType Leaf)) {
                # SPA fallback for clean paths without file extension
                if ([string]::IsNullOrEmpty([System.IO.Path]::GetExtension($fullPath))) {
                    $fullPath = Join-Path $distRoot 'index.html'
                } else {
                    $res.StatusCode = 404
                    $bytes404 = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
                    $res.OutputStream.Write($bytes404, 0, $bytes404.Length)
                    $res.Close()
                    continue
                }
            }

            $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
            $contentType = if ($mimeMap.ContainsKey($ext)) { $mimeMap[$ext] } else { 'application/octet-stream' }
            $bytes = [System.IO.File]::ReadAllBytes($fullPath)
            $res.StatusCode = 200
            $res.ContentType = $contentType
            $res.ContentLength64 = $bytes.Length
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
            $res.Close()
        } catch {
            try {
                $res.StatusCode = 500
                $res.Close()
            } catch {}
        }
    }
} finally {
    if ($http.IsListening) {
        $http.Stop()
    }
    $http.Close()
}
`;
fs.writeFileSync(path.join(portableDir, 'server.ps1'), serverPs1, 'utf8');

// 2. Double-click Windows batch launcher (CRLF + UTF-8)
const batContent = [
  '@echo off',
  'chcp 65001 >nul',
  'title CL-智图笔记 MindGraph Lab 本地一键启动器',
  'echo 正在启动《CL-智图笔记 MindGraph Lab》本地服务，请稍候...',
  'powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"',
  'if errorlevel 1 (',
  '  echo.',
  '  echo 启动遇到问题，请查看上方提示信息，或尝试直接双击“智图笔记_离线单文件版.html”。',
  '  pause',
  ')',
  '',
].join('\r\n');
fs.writeFileSync(path.join(portableDir, '双击启动_智图笔记.bat'), batContent, 'utf8');

// 3. Single-file offline HTML bundle
let singleHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
singleHtml = singleHtml.replace(
  /<link\s+rel="stylesheet"[^>]*href="(\.\/assets\/[^"]+\.css)"[^>]*>/gi,
  (_match, relHref) => {
    const cssPath = path.join(distDir, relHref.replace(/^\.\//, ''));
    const cssCode = fs.readFileSync(cssPath, 'utf8');
    return `<style>\n${cssCode}\n</style>`;
  },
);
singleHtml = singleHtml.replace(
  /<script\s+type="module"[^>]*src="(\.\/assets\/[^"]+\.js)"[^>]*><\/script>/gi,
  (_match, relSrc) => {
    const jsPath = path.join(distDir, relSrc.replace(/^\.\//, ''));
    const jsCode = fs.readFileSync(jsPath, 'utf8').replace(/<\/script>/gi, '<\\/script>');
    return `<script type="module">\n${jsCode}\n</script>`;
  },
);
fs.writeFileSync(path.join(portableDir, '智图笔记_离线单文件版.html'), singleHtml, 'utf8');

// 4. Usage instructions (UTF-8 with BOM for Notepad)
const readmeTxt = `\uFEFF《CL-智图笔记 MindGraph Lab》本地一键启动包 使用说明
======================================================

【方式一：推荐】双击运行本地服务（完整功能与最佳兼容性）
1. 直接双击本目录下的「双击启动_智图笔记.bat」。
2. 系统将自动使用 Windows 自带的 PowerShell 启动本地轻量服务（无需安装 Node.js 或 Python），并自动打开默认浏览器访问页面。
3. 使用期间请保持弹出的黑色终端窗口处于打开状态；使用完毕后直接关闭窗口或按 Ctrl+C 即可。

【方式二：零窗口单文件版】直接打开离线 HTML
- 也可以直接双击「智图笔记_离线单文件版.html」用 Chrome / Edge 浏览器打开（所有界面与预置课程、本地智能引擎均已内联在单个 HTML 文件中）。

【提示】
- 所有学习进度、课程图谱、错题记录与自定义 API Key 均保存在本地浏览器中。
- 如需换电脑继续使用，可在网页顶部「项目概览」中点击「导出备份 JSON」。
`;
fs.writeFileSync(path.join(portableDir, '使用说明.txt'), readmeTxt, 'utf8');

console.log('Portable package built at:', portableDir);
