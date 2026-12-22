# Provenance viewer ("where did this number come from?")

In a finished report, click a `[1]` citation marker, a key-figure tile (Price, P/E, FCF yield, Revenue growth),
or **View** in the Citations tab. A side panel shows the evidence chain for that number:

1. **Claim**: the sentence in the report the citation supports.
2. **Source**: type, link, location in the document, period.
3. **Raw evidence**: the exact text/table row the value was read from.
4. **Calculation**: the code (run in the sandbox), its inputs and output.
5. **Verification**: verdict, confidence, the individual checks, and any disagreement from another source.
6. **Tool calls**: the trace-log entries that produced the evidence.

A line at the top says how many links of the chain were actually recorded, and each missing link says so
("No calculation recorded for this value"). The panel never invents evidence.

## Where the data comes from
`Citation` (types/research.ts) has optional evidence fields. Real runs fill what the backend stores today
(`source_url`, `source_type`, `metric_name`, `value`, `period`, `confidence`, `raw_snippet`). The richer fields
(`calculation`, `verdict`, `checks`, `conflict`, `trace_ids`, `source_location`, `verified_by`) appear as soon as the
agents record them; demo mode ships complete sample evidence (`lib/mock/data.ts`).

## Files
- `lib/provenance.ts`: claim extraction, chain coverage, labels (pure functions).
- `components/research/report/ProvenanceProvider.tsx`, `ProvenanceDrawer.tsx`, `ProvenanceChain.tsx`.
- Changed: `CitationBadge`, `MetricCard`, `CitationsTable`, `ReportViewer`, `lib/normalize.ts`, `types/research.ts`.
