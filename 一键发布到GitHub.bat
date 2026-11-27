@echo off
chcp 65001 >nul
cd /d "%~dp0"
title CL-智图笔记 MindGraph Lab — 一键发布到 GitHub Pages

echo ==========================================================
echo   CL-智图笔记 MindGraph Lab · 一键推送到 GitHub 仓库
echo ==========================================================
echo.

git remote get-url origin >nul 2>&1
if errorlevel 1 (
  git remote add origin https://github.com/chaliang250-ops/mindgraph-lab.git
) else (
  git remote set-url origin https://github.com/chaliang250-ops/mindgraph-lab.git
)

echo 当前远程仓库地址：
git remote -v
echo.
echo 正在推送 main 分支到 GitHub...
git push -u origin main

if errorlevel 1 (
  echo.
  echo [提示] 如果上方提示 "Repository not found"，说明 GitHub 上还未创建同名仓库。
  echo 请按以下 2 步操作：
  echo   1. 在浏览器打开：https://github.com/new?name=mindgraph-lab^&visibility=public
  echo      直接点击右下角绿色按钮 "Create repository"
  echo   2. 创建完成后，重新双击本脚本即可自动推送并触发网页部署！
  echo.
  choice /c YN /m "是否现在在浏览器打开新建仓库页面?"
  if errorlevel 2 goto :end
  start "" "https://github.com/new?name=mindgraph-lab&visibility=public"
  goto :end
)

echo.
echo ==========================================================
echo   推送成功！接下来最后一步开启网页托管：
echo   1. 打开仓库 Pages 设置页：
echo      https://github.com/chaliang250-ops/mindgraph-lab/settings/pages
echo   2. 在 "Build and deployment -> Source" 中选择 "GitHub Actions"
echo   3. 等待约 1 分钟后即可通过以下公网链接访问：
echo      https://chaliang250-ops.github.io/mindgraph-lab/
echo ==========================================================
echo.
choice /c YN /m "是否立即打开 GitHub Pages 设置页面?"
if errorlevel 2 goto :end
start "" "https://github.com/chaliang250-ops/mindgraph-lab/settings/pages"

:end
pause
