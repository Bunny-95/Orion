import { isDue } from "@/lib/cron";
import { WORKFLOW_LABELS } from "@/lib/workflows";
import type { ScheduledWorkflow } from "@/types/research";

/**
 * Schedules that should fire now: enabled, and a cron tick has passed since the last run
 * (or since creation). Several missed ticks still produce ONE run, never a burst.
 */
export function findDueSchedules(schedules: readonly ScheduledWorkflow[], now: Date = new Date()): ScheduledWorkflow[] {
  return schedules.filter((s) => s.enabled && isDue(s.cron, new Date(s.last_run_at ?? s.created_at), now));
}

/** The question sent for a scheduled run (the user's own text, or a sensible default). */
export function scheduledQuery(s: Pick<ScheduledWorkflow, "query" | "ticker" | "workflow_type">): string {
  const custom = s.query?.trim();
  return custom && custom.length > 0 ? custom : `Scheduled ${WORKFLOW_LABELS[s.workflow_type].toLowerCase()} for ${s.ticker}`;
}
