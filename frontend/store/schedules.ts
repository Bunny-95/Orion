import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ScheduledWorkflow, WorkflowType } from "@/types/research";

/**
 * Demo-mode schedules (no backend): kept in localStorage and fired by <ScheduleRunner/> while the
 * dashboard is open. With a real backend the server owns schedules (see hooks/useSchedules.ts).
 */
interface SchedulesState {
  schedules: ScheduledWorkflow[];
  addSchedule: (input: { ticker: string; workflow_type: WorkflowType; cron: string; query?: string }) => void;
  toggleSchedule: (id: string, enabled: boolean) => void;
  removeSchedule: (id: string) => void;
  markRan: (id: string, iso: string) => void;
}

function makeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `sch_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export const useSchedulesStore = create<SchedulesState>()(
  persist(
    (set) => ({
      schedules: [],
      addSchedule: (input) =>
        set((state) => ({
          schedules: [
            ...state.schedules,
            {
              id: makeId(),
              ticker: input.ticker,
              workflow_type: input.workflow_type,
              cron: input.cron,
              query: input.query?.trim() || null,
              enabled: true,
              created_at: new Date().toISOString(),
              last_run_at: null,
            },
          ],
        })),
      toggleSchedule: (id, enabled) =>
        set((state) => ({
          schedules: state.schedules.map((s) => (s.id === id ? { ...s, enabled } : s)),
        })),
      removeSchedule: (id) =>
        set((state) => ({ schedules: state.schedules.filter((s) => s.id !== id) })),
      markRan: (id, iso) =>
        set((state) => ({
          schedules: state.schedules.map((s) => (s.id === id ? { ...s, last_run_at: iso } : s)),
        })),
    }),
    { name: "mra.schedules" },
  ),
);
