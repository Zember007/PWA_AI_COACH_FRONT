import { useEffect, useState } from "react";
import { api, getAccessToken, setAccessToken, type Session } from "./api";
import { Shell } from "./components/Shell";
import { LoadingState } from "./components/ui";
import { AuthScreen } from "./pages/AuthScreen";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    async function boot() {
      try {
        if (getAccessToken()) {
          const me = await api.me();
          setSession({ accessToken: getAccessToken() || "", user: me.user });
          setNeedsOnboarding(!me.profile);
        } else {
          const refreshed = await api.refresh();
          const me = await api.me();
          setSession(refreshed);
          setNeedsOnboarding(!me.profile);
        }
      } catch {
        setAccessToken(null);
      } finally {
        setBooting(false);
      }
    }
    boot();
  }, []);

  const handleSession = async (nextSession: Session, isNewAccount = false) => {
    setSession(nextSession);
    if (isNewAccount) {
      setNeedsOnboarding(true);
      window.history.replaceState({}, "", "/onboarding");
      return;
    }
    const me = await api.me();
    setNeedsOnboarding(!me.profile);
    if (!me.profile) window.history.replaceState({}, "", "/onboarding");
  };

  const logout = async () => {
    await api.logout();
    setSession(null);
    setNeedsOnboarding(false);
    window.history.replaceState({}, "", "/coach");
  };

  if (booting) {
    return <main className="app-noise min-h-[100dvh] p-4 text-ink"><LoadingState label="Проверяем сессию" /></main>;
  }

  return session ? (
    <Shell
      session={session}
      needsOnboarding={needsOnboarding}
      onOnboardingDone={() => setNeedsOnboarding(false)}
      onLogout={logout}
    />
  ) : (
    <AuthScreen onSession={handleSession} />
  );
}
