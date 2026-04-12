$action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument '/c "C:\Users\petri\CHAT AGENT\supernova-agent-world\start-server.bat"'
$trigger = New-ScheduledTaskTrigger -AtLogOn
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERNAME" -RunLevel Highest

Register-ScheduledTask -TaskName "SupernovaAgentServer" -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force

Write-Host "Tarea registrada exitosamente!" -ForegroundColor Green
