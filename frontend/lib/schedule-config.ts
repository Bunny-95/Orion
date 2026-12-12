import { MOCK_MODE } from "@/lib/mock-mode";

/** Demo schedules follow the browser's timezone; the server evaluates cron expressions in UTC. */
export const SCHEDULE_TZ: string | undefined = MOCK_MODE ? undefined : "UTC";
export const SCHEDULE_TZ_LABEL = MOCK_MODE ? "your local timezone" : "UTC (server time)";
