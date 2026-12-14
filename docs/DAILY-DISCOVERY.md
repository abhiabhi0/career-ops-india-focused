# Daily job discovery

Run npm install and configure config/profile.yml and portals.yml first.

## Windows (recommended)

From PowerShell in the repository:

```powershell
npm run jobs:daily
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/schedule-daily.ps1 -Time 09:00
Start-ScheduledTask -TaskName CareerOps-India-Daily
Get-ScheduledTaskInfo -TaskName CareerOps-India-Daily
```

The time is Windows local time. The task runs as the current user, without storing a password; expect to be signed in. The computer must be awake or available for a missed start. It does not wake a powered-off machine. To change the time rerun the registration command. To remove it use the same script with -Remove.

Default discovery uses ATS APIs. Add -Search for Serper-backed search (configure SERPER_API_KEY in .env first), -Portals for existing portal collectors, or -OpenJobData for the existing Python collector. Optional collectors require their original dependencies and may have usage costs. For manual runs use npm run jobs:daily -- --search or the corresponding lowercase flags.

## Linux / WSL

Use crontab -e and add (replace paths):

```cron
0 9 * * * cd /absolute/path/to/repo && /absolute/path/to/node scripts/daily-discovery.mjs
```

Cron must be running, and WSL must remain running. Windows Task Scheduler is preferable for Windows hosts.

## Outputs

Open applications/india-review.html. Logs are in data/daily-logs/. A nonzero child exit produces a failed daily run; the existing scanner may report individual source errors in its logs without a nonzero exit. The lock prevents overlapping daily runs. If a process is forcibly killed, remove data/daily-logs/running.lock only after confirming no daily process remains. No applications are submitted.
