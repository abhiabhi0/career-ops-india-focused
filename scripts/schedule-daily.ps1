param([ValidatePattern('^([01][0-9]|2[0-3]):[0-5][0-9]$')][string]$Time='09:00',[switch]$Search,[switch]$Portals,[switch]$OpenJobData,[switch]$Remove)
$ErrorActionPreference='Stop'
$name='CareerOps-India-Daily'
if($Remove){Unregister-ScheduledTask -TaskName $name -Confirm:$false;return}
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$node=(Get-Command node.exe -ErrorAction Stop).Source
$script=Join-Path $root 'scripts\daily-discovery.mjs'
$arguments='"'+$script+'"'
if($Search){$arguments+=' --search'}
if($Portals){$arguments+=' --portals'}
if($OpenJobData){$arguments+=' --openjobdata'}
$action=New-ScheduledTaskAction -Execute $node -Argument $arguments -WorkingDirectory $root
$trigger=New-ScheduledTaskTrigger -Daily -At ([datetime]::Today.Add([timespan]::Parse($Time)))
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 4)
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -User ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -Force
Write-Host "Scheduled daily at $Time (Windows local time). Run Start-ScheduledTask -TaskName $name to test."
