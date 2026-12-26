// Mastery context — shared tracker state (kept separate from main.tsx so
// component tests can import pages without booting the app).
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { loadMastery, saveMastery, type MasteryState } from "./mastery";

export interface MasteryCtx {
  state: MasteryState;
  visit: (id: string) => void;
  markLab: (id: string) => void;
  markCorrect: (itemId: string) => void;
  replace: (state: MasteryState) => void;
}

export const MasteryContext = createContext<MasteryCtx | null>(null);

export function useMastery(): MasteryCtx {
  const v = useContext(MasteryContext);
  if (!v) throw new Error("useMastery outside provider");
  return v;
}

export function MasteryProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<MasteryState>(() => loadMastery());
  const persist = useCallback((next: MasteryState) => {
    setState(next);
    saveMastery(next);
  }, []);
  const api = useMemo<MasteryCtx>(() => ({
    state,
    visit: (id) => persist({ ...state, visited: state.visited.includes(id) ? state.visited : [...state.visited, id] }),
    markLab: (id) => persist({ ...state, labCompleted: state.labCompleted.includes(id) ? state.labCompleted : [...state.labCompleted, id] }),
    markCorrect: (itemId) => persist({ ...state, selfCheckCorrect: state.selfCheckCorrect.includes(itemId) ? state.selfCheckCorrect : [...state.selfCheckCorrect, itemId] }),
    replace: (next) => persist(next),
  }), [state, persist]);
  return <MasteryContext.Provider value={api}>{children}</MasteryContext.Provider>;
}
