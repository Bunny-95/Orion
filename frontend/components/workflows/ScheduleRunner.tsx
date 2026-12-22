"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { submitResearch } from "@/lib/api";
import { MOCK_MODE } from "@/lib/mock-mode";
import { findDueSchedules, scheduledQuery } from "@/lib/schedule-runner";
import { useSchedulesStore } from "@/store/schedules";

const CHECK_EVERY_MS = 15_000;

/**
 * Demo mode only: fires due schedules while the dashboard is open (there is no server to do it).
 * Real deployments run schedules on the server, so this renders nothing and does nothing there.
 */
export function ScheduleRunner() {
  const queryClient = useQueryClient();
  const busy = useRef(false);

  useEffect(() => {
    if (!MOCK_MODE) return;

    const tick = async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        const { schedules, markRan } = useSchedulesStore.getState();
        const due = findDueSchedules(schedules);
        for (const s of due) {
          markRan(s.id, new Date().toISOString()); // mark first so a slow request cannot fire twice
          try {
            await submitResearch({
              ticker: s.ticker,
              query: scheduledQuery(s),
              workflow_type: s.workflow_type,
              priority: "standard",
            });
          } catch {
            /* the run will be missing from Reports; the next due tick tries again */
          }
        }
        if (due.length > 0) void queryClient.invalidateQueries({ queryKey: ["research-history"] });
      } finally {
        busy.current = false;
      }
    };

    void tick();
    const id = window.setInterval(() => void tick(), CHECK_EVERY_MS);
    return () => window.clearInterval(id);
  }, [queryClient]);

  return null;
}
