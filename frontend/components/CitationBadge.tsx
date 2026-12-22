"use client";

import { Fragment, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useProvenance } from "@/components/research/report/ProvenanceProvider";
import { formatPercent, hostnameOf } from "@/lib/format";
import { claimAround } from "@/lib/provenance";
import type { Citation } from "@/types/research";

interface CitationBadgeProps {
  index: number;
  citation?: Citation;
  /** The sentence this marker supports (shown at the top of the evidence panel). */
  claim?: string;
}

/** Inline [n] marker; hover shows the backing source, metric and confidence. */
export function CitationBadge({ index, citation, claim }: CitationBadgeProps) {
  const provenance = useProvenance();
  const interactive = Boolean(citation && provenance);
  const openEvidence = () => provenance?.open(index, claim ?? null);
  const marker = (
    <sup
      className={`mx-0.5 inline-flex ${interactive ? "cursor-pointer" : "cursor-help"} items-center rounded bg-primary/15 px-1 font-mono text-[10px] font-medium text-primary transition-colors hover:bg-primary/30`}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `Show where citation ${index} comes from` : undefined}
      onClick={interactive ? openEvidence : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openEvidence();
              }
            }
          : undefined
      }
    >
      [{index}]
    </sup>
  );

  if (!citation) return marker;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{marker}</TooltipTrigger>
      <TooltipContent className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="font-medium">{citation.metric}</span>
          <span className="font-mono text-primary">{citation.value}</span>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <ExternalLink className="size-3 shrink-0" />
          <span className="truncate font-mono">{hostnameOf(citation.source_url)}</span>
        </div>
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="uppercase tracking-wider">{citation.source_type}</span>
          <span className="font-mono">conf {formatPercent(citation.confidence)}</span>
        </div>
        {interactive && <p className="text-[11px] text-primary">Click to see where this number came from</p>}
      </TooltipContent>
    </Tooltip>
  );
}

/** Splits text on [n] markers and swaps each for a <CitationBadge/>. */
export function renderWithCitations(text: string, citations: Citation[]): ReactNode[] {
  const byId = new Map<number, Citation>(citations.map((c) => [c.id, c]));
  const parts = text.split(/\[(\d+)\]/g);
  let offset = 0; // position in `text`, to find the sentence each marker belongs to

  return parts.map((part, i) => {
    // Odd indexes are the captured citation numbers.
    if (i % 2 === 1) {
      const n = Number(part);
      const markerStart = offset;
      offset += part.length + 2; // "[" + digits + "]"
      return <CitationBadge key={`c-${i}`} index={n} citation={byId.get(n)} claim={claimAround(text, markerStart)} />;
    }
    offset += part.length;
    return <Fragment key={`t-${i}`}>{part}</Fragment>;
  });
}
