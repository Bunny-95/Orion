"use client";

import { useState, type ReactNode } from "react";
import { AlertTriangle, Check, Copy, ExternalLink, X } from "lucide-react";
import { ConfidenceBar } from "@/components/ConfidenceBar";
import { hostnameOf } from "@/lib/format";
import { chainLinks, verificationLabel } from "@/lib/provenance";
import { cn } from "@/lib/utils";
import type { Citation, TraceEntry } from "@/types/research";

const VERDICT_STYLE = {
  verified: "border-success/30 bg-success/10 text-success",
  needs_more_evidence: "border-amber/30 bg-amber/10 text-amber",
  rejected: "border-danger/30 bg-danger/10 text-danger",
} as const;

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="relative pl-9">
      <span className="absolute left-0 top-0 grid size-6 place-items-center rounded-full bg-primary/15 font-mono text-[11px] font-medium text-primary">
        {n}
      </span>
      <h4 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{title}</h4>
      <div className="mt-1.5 space-y-2 text-sm">{children}</div>
    </li>
  );
}

const Muted = ({ children }: { children: ReactNode }) => (
  <p className="text-sm italic text-muted-foreground">{children}</p>
);

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => void copy()}
        aria-label="Copy code"
        className="absolute right-2 top-2 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
      </button>
      <pre className="max-h-56 overflow-auto rounded-lg border border-border bg-surface p-3 pr-9 font-mono text-xs leading-relaxed">
        {code}
      </pre>
    </div>
  );
}

interface ProvenanceChainProps {
  citation: Citation;
  /** The sentence the user clicked in the report, if they came from the text. */
  claim: string | null;
  traces: TraceEntry[];
  /** Sample data notice (demo mode). */
  demo?: boolean;
}

/** The evidence chain for one cited value: claim -> source -> raw evidence -> calculation -> verification. */
export function ProvenanceChain({ citation: c, claim, traces, demo }: ProvenanceChainProps) {
  const links = chainLinks(c);
  const recorded = links.filter((l) => l.recorded).length;
  const verdictStyle = c.verdict ? VERDICT_STYLE[c.verdict] : "border-border bg-muted text-muted-foreground";
  let n = 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg bg-surface px-3 py-2 text-xs" aria-label="Evidence recorded">
        <span className="font-medium text-muted-foreground">
          {recorded} of {links.length} links recorded
        </span>
        {links.map((l) => (
          <span key={l.key} className={cn("inline-flex items-center gap-1", l.recorded ? "text-foreground" : "text-muted-foreground/60")}>
            {l.recorded ? <Check className="size-3 text-success" /> : <X className="size-3" />}
            {l.label}
          </span>
        ))}
      </div>

      <ol className="relative space-y-6 before:absolute before:bottom-3 before:left-3 before:top-3 before:w-px before:bg-border">
        <Step n={++n} title="Claim in the report">
          {claim ? (
            <blockquote className="border-l-2 border-primary/40 pl-3 text-foreground">
              “{claim}”{" "}
              <span className="rounded bg-primary/15 px-1 font-mono text-[10px] text-primary">[{c.id}]</span>
            </blockquote>
          ) : (
            <p className="text-foreground/90">
              Cited in the report as <span className="font-mono text-primary">[{c.id}]</span> for{" "}
              <span className="font-medium">{c.metric}</span>.
            </p>
          )}
        </Step>

        <Step n={++n} title="Source">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              {c.source_type}
            </span>
            {c.source_url ? (
              <a
                href={c.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1.5 truncate font-mono text-xs text-primary hover:underline"
                title={c.source_url}
              >
                <span className="truncate">{hostnameOf(c.source_url)}</span>
                <ExternalLink className="size-3 shrink-0" />
              </a>
            ) : (
              <span className="text-xs italic text-muted-foreground">No source URL recorded</span>
            )}
          </div>
          {(c.source_location || c.period) && (
            <p className="text-xs text-muted-foreground">
              {[c.source_location, c.period && `period ${c.period}`].filter(Boolean).join(" · ")}
            </p>
          )}
        </Step>

        <Step n={++n} title="Raw evidence">
          {c.raw_snippet ? (
            <>
              <blockquote className="rounded-lg border border-border bg-surface p-3 font-mono text-xs leading-relaxed text-foreground/90">
                {c.raw_snippet}
              </blockquote>
              <p className="text-[11px] text-muted-foreground">Text the value was read from, kept word for word.</p>
            </>
          ) : (
            <Muted>No raw text was stored for this value.</Muted>
          )}
        </Step>

        <Step n={++n} title="Calculation">
          {c.calculation ? (
            <>
              {c.calculation.description && <p className="text-foreground/90">{c.calculation.description}</p>}
              {c.calculation.inputs.length > 0 && (
                <ul className="list-inside list-disc text-xs text-muted-foreground">
                  {c.calculation.inputs.map((input) => (
                    <li key={input}>{input}</li>
                  ))}
                </ul>
              )}
              {c.calculation.code && <CodeBlock code={c.calculation.code} />}
              {c.calculation.output && (
                <p className="font-mono text-sm">
                  <span className="text-muted-foreground">→ </span>
                  <span className="font-semibold text-primary">{c.calculation.output}</span>
                </p>
              )}
              <p className="text-[11px] text-muted-foreground">Computed by code in an isolated sandbox, not estimated by the model.</p>
            </>
          ) : (
            <Muted>No calculation recorded for this value.</Muted>
          )}
        </Step>

        <Step n={++n} title="Verification">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("rounded-full border px-2 py-0.5 text-xs font-medium", verdictStyle)}>
              {verificationLabel(c)}
            </span>
            {c.verified_by && <span className="text-xs text-muted-foreground">by {c.verified_by}</span>}
          </div>
          <div className="max-w-[260px]">
            <ConfidenceBar value={c.confidence} />
          </div>
          {c.checks && c.checks.length > 0 && (
            <ul className="space-y-1">
              {c.checks.map((check) => (
                <li key={check.name} className="flex items-center gap-2 text-xs">
                  {check.passed ? <Check className="size-3.5 text-success" /> : <X className="size-3.5 text-danger" />}
                  <span className={check.passed ? "text-foreground/90" : "text-danger"}>{check.name.replace(/_/g, " ")}</span>
                </li>
              ))}
            </ul>
          )}
          {c.conflict && (
            <div className="rounded-lg border border-amber/30 bg-amber/10 p-3 text-xs">
              <p className="mb-1.5 flex items-center gap-1.5 font-medium text-amber">
                <AlertTriangle className="size-3.5" /> Another source disagrees
              </p>
              <p className="text-foreground/90">
                <span className="font-mono">{c.conflict.other_value}</span> from{" "}
                <span className="font-mono">{c.conflict.other_source}</span>
              </p>
              {c.conflict.resolution && <p className="mt-1 text-muted-foreground">Resolution: {c.conflict.resolution}</p>}
            </div>
          )}
        </Step>

        {traces.length > 0 && (
          <Step n={++n} title="Tool calls behind this evidence">
            <ul className="space-y-1.5">
              {traces.map((t) => (
                <li key={t.id} className="rounded-lg border border-border bg-surface px-3 py-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-primary">{t.tool}</span>
                    <span className="font-mono text-muted-foreground">{t.duration_ms} ms</span>
                  </div>
                  <p className="mt-0.5 text-muted-foreground">
                    {t.agent} · {t.output_summary}
                  </p>
                </li>
              ))}
            </ul>
          </Step>
        )}
      </ol>

      {demo && (
        <p className="rounded-lg bg-muted px-3 py-2 text-[11px] text-muted-foreground">
          Demo mode: this evidence is sample data to show how a real run is traced.
        </p>
      )}
    </div>
  );
}
