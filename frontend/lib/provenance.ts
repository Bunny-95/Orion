import type { Citation, EvidenceVerdict, TraceEntry } from "@/types/research";

/** Sentence ranges [start, end) of `text`. A sentence ends at . ! ? followed by whitespace (so "12.4%" stays whole). */
function sentenceRanges(text: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const isEnd = (ch === "." || ch === "!" || ch === "?") && (i + 1 === text.length || /\s/.test(text[i + 1]));
    if (isEnd) {
      ranges.push([start, i + 1]);
      start = i + 1;
    }
  }
  if (start < text.length) ranges.push([start, text.length]);
  return ranges;
}

/** Remove [n] markers and tidy the gaps they leave ("revenue [1]." -> "revenue."). */
const clean = (s: string) =>
  s
    .replace(/\[\d+\]/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();

/**
 * The sentence a [n] marker supports, without any citation markers.
 * `markerStart` is the index of the "[" in `text`. If the marker sits at the very start of a sentence
 * (e.g. "... revenue. [1] Next ..."), it belongs to the previous sentence.
 */
export function claimAround(text: string, markerStart: number): string {
  const ranges = sentenceRanges(text);
  let idx = ranges.findIndex(([s, e]) => markerStart >= s && markerStart < e);
  if (idx === -1) idx = ranges.length - 1;
  if (idx === -1) return "";
  const [s] = ranges[idx];
  if (idx > 0 && clean(text.slice(s, markerStart)) === "") idx -= 1;
  const [from, to] = ranges[idx];
  return clean(text.slice(from, to));
}

/** Trace-log entries (tool calls) that the citation points to. */
export function traceFor(citation: Citation, trace: readonly TraceEntry[]): TraceEntry[] {
  const ids = new Set(citation.trace_ids ?? []);
  return ids.size === 0 ? [] : trace.filter((t) => ids.has(t.id));
}

export interface ChainLink {
  key: "source" | "evidence" | "calculation" | "verification";
  label: string;
  recorded: boolean;
}

/** Which links of the claim -> source -> evidence -> calculation -> verification chain were actually recorded. */
export function chainLinks(c: Citation): ChainLink[] {
  return [
    { key: "source", label: "Source", recorded: c.source_url.trim().length > 0 },
    { key: "evidence", label: "Raw evidence", recorded: Boolean(c.raw_snippet?.trim()) },
    { key: "calculation", label: "Calculation", recorded: Boolean(c.calculation) },
    { key: "verification", label: "Verification", recorded: Boolean(c.verdict) || c.confidence !== null },
  ];
}

export const VERDICT_LABEL: Record<EvidenceVerdict, string> = {
  verified: "Verified",
  needs_more_evidence: "Needs more evidence",
  rejected: "Rejected",
};

/** Plain-language verification status; never claims more than was recorded. */
export function verificationLabel(c: Citation): string {
  if (c.verdict) return VERDICT_LABEL[c.verdict];
  if (c.confidence !== null) return "Confidence score only — no independent check recorded";
  return "No verification recorded";
}

/** Previous / next citation ids in report order (null at the ends). */
export function neighbours(citations: readonly Citation[], id: number): { prev: number | null; next: number | null } {
  const i = citations.findIndex((c) => c.id === id);
  if (i === -1) return { prev: null, next: null };
  return { prev: i > 0 ? citations[i - 1].id : null, next: i < citations.length - 1 ? citations[i + 1].id : null };
}
