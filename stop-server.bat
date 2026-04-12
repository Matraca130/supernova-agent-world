@echo off
echo Stopping Supernova Agent Server...
taskkill /F /IM node.exe /FI "WINDOWTITLE eq MCP-Server" >nul 2>&1
taskkill /F /IM cloudflared.exe >nul 2>&1
echo Done.
