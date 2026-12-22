"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { ProvenanceChain } from "@/components/research/report/ProvenanceChain";
import { Button } from "@/components/ui/button";
import { MOCK_MODE } from "@/lib/mock-mode";
import { neighbours, traceFor } from "@/lib/provenance";
import type { ResearchReport } from "@/types/research";

export interface ProvenanceSelection {
  id: number;
  /** Sentence the user clicked, when they came from the report text. */
  claim: string | null;
}

interface ProvenanceDrawerProps {
  report: ResearchReport;
  selection: ProvenanceSelection | null;
  onSelect: (selection: ProvenanceSelection) => void;
  onClose: () => void;
}

/** Right-hand panel showing where one cited number came from. */
export function ProvenanceDrawer({ report, selection, onSelect, onClose }: ProvenanceDrawerProps) {
  const citation = selection ? (report.citations.find((c) => c.id === selection.id) ?? null) : null;
  const { prev, next } = citation ? neighbours(report.citations, citation.id) : { prev: null, next: null };
  const position = citation ? report.citations.findIndex((c) => c.id === citation.id) + 1 : 0;

  return (
    <DialogPrimitive.Root open={citation !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="prov-panel fixed right-0 top-0 z-50 flex h-full w-full max-w-[480px] flex-col border-l border-border bg-card shadow-2xl focus:outline-none"
          style={{ animation: "prov-slide-in 0.22s ease-out" }}
        >
          {citation && selection && (
            <>
              <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Where this number came from
                  </p>
                  <DialogPrimitive.Title className="mt-1 truncate font-heading text-lg font-semibold">
                    {citation.metric}
                  </DialogPrimitive.Title>
                  <p className="mt-0.5 flex items-baseline gap-2">
                    <span className="font-mono text-2xl font-semibold text-primary">{citation.value}</span>
                    <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[11px] text-primary">
                      [{citation.id}]
                    </span>
                  </p>
                </div>
                <DialogPrimitive.Close
                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  aria-label="Close"
                >
                  <X className="size-4" />
                </DialogPrimitive.Close>
              </header>

              <div className="flex-1 overflow-y-auto px-5 py-5">
                <ProvenanceChain
                  citation={citation}
                  claim={selection.claim}
                  traces={traceFor(citation, report.trace_log)}
                  demo={MOCK_MODE}
                />
              </div>

              <footer className="flex items-center justify-between border-t border-border px-5 py-3">
                <Button variant="ghost" size="sm" disabled={prev === null} onClick={() => prev !== null && onSelect({ id: prev, claim: null })}>
                  <ChevronLeft /> Previous
                </Button>
                <span className="font-mono text-xs text-muted-foreground">
                  {position} of {report.citations.length}
                </span>
                <Button variant="ghost" size="sm" disabled={next === null} onClick={() => next !== null && onSelect({ id: next, claim: null })}>
                  Next <ChevronRight />
                </Button>
              </footer>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
