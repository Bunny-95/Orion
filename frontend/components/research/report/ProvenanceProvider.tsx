"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { ProvenanceDrawer, type ProvenanceSelection } from "@/components/research/report/ProvenanceDrawer";
import type { ResearchReport } from "@/types/research";

interface ProvenanceApi {
  /** Open the evidence panel for citation `id`; `claim` is the sentence it supports, if known. */
  open: (id: number, claim?: string | null) => void;
}

const ProvenanceContext = createContext<ProvenanceApi | null>(null);

/** null outside a report, so shared pieces (citation badges) simply stay non-interactive there. */
export function useProvenance(): ProvenanceApi | null {
  return useContext(ProvenanceContext);
}

export function ProvenanceProvider({ report, children }: { report: ResearchReport; children: ReactNode }) {
  const [selection, setSelection] = useState<ProvenanceSelection | null>(null);
  const open = useCallback((id: number, claim: string | null = null) => setSelection({ id, claim }), []);
  const api = useMemo(() => ({ open }), [open]);

  return (
    <ProvenanceContext.Provider value={api}>
      {children}
      <ProvenanceDrawer report={report} selection={selection} onSelect={setSelection} onClose={() => setSelection(null)} />
    </ProvenanceContext.Provider>
  );
}
