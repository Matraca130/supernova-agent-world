@echo off
title Supernova Agent Server

echo [%date% %time%] Starting Supernova Agent Server... >> "%~dp0server.log"

:: Start MCP Server
start /B "MCP-Server" cmd /c "cd /d "%~dp0" && node mcp-server.js --http 3000 >> server.log 2>&1"

:: Wait for server to be ready
timeout /t 3 /nobreak >nul

:: Start Cloudflare Tunnel
start /B "CF-Tunnel" cmd /c ""%LOCALAPPDATA%\Microsoft\WinGet\Packages\Cloudflare.cloudflared_Microsoft.Winget.Source_8wekyb3d8bbwe\cloudflared.exe" tunnel run supernova-agents >> tunnel.log 2>&1"

echo [%date% %time%] Both services started. >> "%~dp0server.log"
