"use client";

import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createSchedule, deleteSchedule, fetchSchedules, type NewScheduleInput } from "@/lib/api";
import { MOCK_MODE } from "@/lib/mock-mode";
import { useSchedulesStore } from "@/store/schedules";
import type { ScheduledWorkflow } from "@/types/research";

export interface SchedulesApi {
  schedules: ScheduledWorkflow[];
  isLoading: boolean;
  /** Last load error, if any. */
  error: string | null;
  /** The demo store can pause a schedule; the server API can only delete one. */
  canPause: boolean;
  create: (input: NewScheduleInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
  setEnabled: (id: string, enabled: boolean) => void;
}

/** Demo mode: schedules live in this browser and are fired by <ScheduleRunner/>. */
function useLocalSchedules(): SchedulesApi {
  const schedules = useSchedulesStore((s) => s.schedules);
  const add = useSchedulesStore((s) => s.addSchedule);
  const toggle = useSchedulesStore((s) => s.toggleSchedule);
  const removeLocal = useSchedulesStore((s) => s.removeSchedule);
  return {
    schedules,
    isLoading: false,
    error: null,
    canPause: true,
    create: useCallback(async (input) => add(input), [add]),
    remove: useCallback(async (id) => removeLocal(id), [removeLocal]),
    setEnabled: toggle,
  };
}

/** Real mode: the server stores schedules and a scheduler calls POST /internal/schedules/run-due. */
function useServerSchedules(): SchedulesApi {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["schedules"], queryFn: fetchSchedules, refetchInterval: 60_000 });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["schedules"] });
  const createMutation = useMutation({ mutationFn: createSchedule, onSuccess: refresh });
  const removeMutation = useMutation({ mutationFn: deleteSchedule, onSuccess: refresh });
  return {
    schedules: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : null,
    canPause: false,
    create: async (input) => {
      await createMutation.mutateAsync(input);
    },
    remove: async (id) => {
      await removeMutation.mutateAsync(id);
    },
    setEnabled: () => undefined,
  };
}

/** MOCK_MODE is fixed at build time, so exactly one of these is ever used. */
export const useSchedules: () => SchedulesApi = MOCK_MODE ? useLocalSchedules : useServerSchedules;
