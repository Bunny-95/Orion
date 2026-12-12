"use client";

import { useEffect, useState } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Loader2, Play, Trash2 } from "lucide-react";
import { NewScheduleDialog } from "@/components/workflows/NewScheduleDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSchedules } from "@/hooks/useSchedules";
import { submitResearch } from "@/lib/api";
import { describeCron, nextRunDate } from "@/lib/cron";
import { MOCK_MODE } from "@/lib/mock-mode";
import { SCHEDULE_TZ, SCHEDULE_TZ_LABEL } from "@/lib/schedule-config";
import { scheduledQuery } from "@/lib/schedule-runner";
import { WORKFLOW_LABELS } from "@/lib/workflows";
import type { ScheduledWorkflow } from "@/types/research";

type RunState = "running" | "started" | "error";

export function SchedulesSection() {
  const { schedules, isLoading, error, canPause, remove, setEnabled } = useSchedules();
  const queryClient = useQueryClient();
  const [runState, setRunState] = useState<Record<string, RunState>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  // Demo schedules live in localStorage — render them only after hydration.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const rows = mounted ? schedules : [];

  const flash = (id: string, state: RunState) => {
    setRunState((r) => ({ ...r, [id]: state }));
    if (state !== "running") {
      window.setTimeout(() => {
        setRunState((r) => {
          const next = { ...r };
          delete next[id];
          return next;
        });
      }, 3000);
    }
  };

  const runNow = async (s: ScheduledWorkflow) => {
    flash(s.id, "running");
    try {
      await submitResearch({
        ticker: s.ticker,
        query: scheduledQuery(s),
        workflow_type: s.workflow_type,
        priority: "standard",
      });
      void queryClient.invalidateQueries({ queryKey: ["research-history"] });
      flash(s.id, "started");
    } catch {
      flash(s.id, "error");
    }
  };

  const onRemove = async (s: ScheduledWorkflow) => {
    setActionError(null);
    try {
      await remove(s.id);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not delete the schedule.");
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle>Scheduled workflows</CardTitle>
          <CardDescription>
            {MOCK_MODE
              ? "Recurring runs, fired while this tab is open (demo mode)."
              : `Recurring runs, started by the server. Times use ${SCHEDULE_TZ_LABEL}.`}
          </CardDescription>
        </div>
        <NewScheduleDialog />
      </CardHeader>
      <CardContent className="px-2 pb-3">
        {(error || actionError) && <p className="px-3 pb-2 text-sm text-danger">{actionError ?? error}</p>}
        {isLoading ? (
          <p className="px-3 py-10 text-center text-sm text-muted-foreground">Loading schedules…</p>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-3 py-10 text-center">
            <CalendarClock className="size-8 text-muted-foreground/60" />
            <p className="text-sm text-muted-foreground">
              No schedules yet. Create one to run a workflow automatically.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Ticker</TableHead>
                <TableHead>Workflow</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Last run</TableHead>
                <TableHead>Next run</TableHead>
                <TableHead className="text-center">Enabled</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => {
                const next = s.enabled ? nextRunDate(s.cron, { tz: SCHEDULE_TZ }) : null;
                const state = runState[s.id];
                return (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-sm font-semibold text-primary">
                      {s.ticker}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {WORKFLOW_LABELS[s.workflow_type]}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{describeCron(s.cron)}</div>
                      <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                        {s.cron}
                      </code>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {s.last_run_at ? formatDistanceToNow(new Date(s.last_run_at), { addSuffix: true }) : "Never"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                      {next ? format(next, "EEE, MMM d · HH:mm") : s.enabled ? "—" : "Paused"}
                    </TableCell>
                    <TableCell className="text-center">
                      {canPause ? (
                        <Switch
                          checked={s.enabled}
                          onCheckedChange={(checked) => setEnabled(s.id, checked)}
                          aria-label={`${s.enabled ? "Disable" : "Enable"} ${s.ticker} schedule`}
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">Active</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => void runNow(s)}
                          disabled={state === "running"}
                          aria-label={`Run ${s.ticker} now`}
                          title={
                            state === "started"
                              ? "Run started — see Reports"
                              : state === "error"
                                ? "Could not start the run"
                                : "Run now"
                          }
                          className={
                            state === "error"
                              ? "text-danger"
                              : state === "started"
                                ? "text-success"
                                : "text-muted-foreground hover:text-primary"
                          }
                        >
                          {state === "running" ? <Loader2 className="animate-spin" /> : <Play />}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => void onRemove(s)}
                          aria-label={`Delete ${s.ticker} schedule`}
                          className="text-muted-foreground hover:text-danger"
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
