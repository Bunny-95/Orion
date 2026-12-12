import { parseExpression } from "cron-parser";

export interface CronPreset {
  label: string;
  cron: string;
}

export const CRON_PRESETS: readonly CronPreset[] = [
  { label: "Every day 09:00", cron: "0 9 * * *" },
  { label: "Every day 16:30", cron: "30 16 * * *" },
  { label: "Weekdays 09:00", cron: "0 9 * * 1-5" },
  { label: "After close 16:30", cron: "30 16 * * 1-5" },
  { label: "Daily 06:00", cron: "0 6 * * *" },
  { label: "Hourly", cron: "0 * * * *" },
];

/** Shown only in demo mode so a schedule can be seen firing within a minute. */
export const DEMO_CRON_PRESET: CronPreset = { label: "Every minute (demo)", cron: "* * * * *" };

export interface CronOptions {
  /** IANA timezone to evaluate in; defaults to the browser's local timezone. */
  tz?: string;
  /** Compute the next fire strictly after this moment; defaults to now. */
  from?: Date;
  /** Require exactly 5 fields (what the server's cron library accepts). */
  fiveFieldsOnly?: boolean;
}

/** Next fire time, or null if the expression is invalid. */
export function nextRunDate(cron: string, options: CronOptions = {}): Date | null {
  const trimmed = cron.trim();
  const fields = trimmed.split(/\s+/);
  if (options.fiveFieldsOnly ? fields.length !== 5 : fields.length < 5 || fields.length > 6) return null;
  try {
    return parseExpression(trimmed, { currentDate: options.from, tz: options.tz }).next().toDate();
  } catch {
    return null;
  }
}

export function isValidCron(cron: string, options: CronOptions = {}): boolean {
  return nextRunDate(cron, options) !== null;
}

/** True when a cron tick has passed between `since` and `now` (so the schedule should fire). */
export function isDue(cron: string, since: Date, now: Date, options: Omit<CronOptions, "from"> = {}): boolean {
  const next = nextRunDate(cron, { ...options, from: since });
  return next !== null && next.getTime() <= now.getTime();
}

/** Plain-English summary for the common cases; falls back to the raw expression. */
export function describeCron(cron: string): string {
  const trimmed = cron.trim();
  const f = trimmed.split(/\s+/);
  if (f.length === 5) {
    const [min, hour, dom, mon, dow] = f;
    if (trimmed === "* * * * *") return "Every minute";
    if (min === "0" && hour === "*" && dom === "*" && mon === "*" && dow === "*") return "Every hour";
    if (/^\d+$/.test(min) && /^\d+$/.test(hour) && dom === "*" && mon === "*") {
      const at = `${hour.padStart(2, "0")}:${min.padStart(2, "0")}`;
      if (dow === "*") return `Every day at ${at}`;
      if (dow === "1-5") return `Weekdays at ${at}`;
    }
  }
  return trimmed;
}
