import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export type CoachToolbarState = {
  onNewChat: () => void | Promise<void>;
  newChatDisabled: boolean;
  newChatLoading: boolean;
};

type CtxValue = {
  toolbar: CoachToolbarState | null;
  setCoachToolbar: (next: CoachToolbarState | null) => void;
};

const CoachToolbarContext = createContext<CtxValue | null>(null);

export function CoachToolbarProvider({ children }: { children: ReactNode }) {
  const [toolbar, setToolbar] = useState<CoachToolbarState | null>(null);
  const setCoachToolbar = useCallback((next: CoachToolbarState | null) => {
    setToolbar(next);
  }, []);
  const value = useMemo(() => ({ toolbar, setCoachToolbar }), [toolbar, setCoachToolbar]);
  return <CoachToolbarContext.Provider value={value}>{children}</CoachToolbarContext.Provider>;
}

/** Returns null outside provider — safe for optional registration from CoachPage. */
export function useCoachToolbarSetter() {
  return useContext(CoachToolbarContext)?.setCoachToolbar ?? null;
}

export function useCoachToolbarState() {
  return useContext(CoachToolbarContext)?.toolbar ?? null;
}
