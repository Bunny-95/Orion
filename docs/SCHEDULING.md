# Scheduled research (run a company automatically, e.g. every day)

Create a schedule on **Workflows -> Scheduled workflows -> New Schedule**: pick a ticker, a workflow type, optionally
your own question, and a time (presets include *Every day 09:00*, *Weekdays 09:00*, *After close 16:30*).

## Demo mode (`npm run dev:mock`)
- Schedules are stored in this browser and fired by `ScheduleRunner` **while the dashboard tab is open**.
- Use the **Every minute (demo)** preset to watch it work: a run appears in *Reports* within about a minute.
- If the tab was closed and several ticks were missed, **one** run fires when you reopen it (never a burst).
- **Run now** (play button) starts a run immediately. The switch pauses a schedule.

## Real mode (backend running)
1. Set the same secret in `api-server/agent_service/.env`: `INTERNAL_API_KEY=<random string>`
   (`python -c "import secrets;print(secrets.token_urlsafe(32))"`).
2. Start the stack. `docker compose up -d` now includes a **scheduler** service that calls
   `POST /internal/schedules/run-due` every 60 seconds. Without docker, run `.\scripts\run-scheduler.ps1`.
3. Schedules are stored by the server (table `workflow_schedules`) and are evaluated in **UTC**.
4. Only **org admins/owners** can create or delete schedules (others get 403, shown in the dialog).

## What the server does each minute
For every active schedule it takes the next cron tick after `last_run_at` (or `created_at`). If that moment has
passed, it starts a normal research run (priority `low`, question = your text or a default) and records
`last_run_at`. If Temporal is down, the schedule is **not** marked as run, so the next minute retries.

## Limits
- The server API can delete a schedule but not pause it (the pause switch is demo-mode only).
- Each scheduled run uses the same paid data/LLM APIs as a manual run; many schedules cost money.
- This feature does not use Layer 1's separate Inngest trigger.
