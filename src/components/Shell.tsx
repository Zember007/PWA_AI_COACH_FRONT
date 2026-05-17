import { useCallback, useEffect, useMemo, useState } from "react";
import { HeartPulse, Loader2, LogOut, PanelLeft, PlusCircle } from "lucide-react";
import type { Session } from "../api";
import {
  type AppRoute,
  type Navigate,
  navItems,
  parseRoute,
  routePath
} from "../lib/routes";
import { CoachToolbarProvider, useCoachToolbarState } from "./CoachToolbarContext";
import { cn } from "./ui";
import { CoachPage } from "../pages/CoachPage";
import { DashboardPage } from "../pages/DashboardPage";
import { DiaryPage } from "../pages/DiaryPage";
import { ProductsPage, ProductDetailPage } from "../pages/ProductsPage";
import { ContentDetailPage, ContentHub } from "../pages/ContentPage";
import { OnboardingPage, ProfilePage } from "../pages/profile/ProfilePage";

export function Shell(props: {
  session: Session;
  needsOnboarding: boolean;
  onOnboardingDone: () => void;
  onLogout: () => void;
}) {
  return (
    <CoachToolbarProvider>
      <ShellInner {...props} />
    </CoachToolbarProvider>
  );
}

function ShellInner({
  session,
  needsOnboarding,
  onOnboardingDone,
  onLogout
}: {
  session: Session;
  needsOnboarding: boolean;
  onOnboardingDone: () => void;
  onLogout: () => void;
}) {
  const [route, setRoute] = useState<AppRoute>(() => parseRoute());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navigate = useCallback<Navigate>((next, replace = false) => {
    const path = routePath(next);
    if (replace) window.history.replaceState({}, "", path);
    else window.history.pushState({}, "", path);
    setRoute(next);
  }, []);

  useEffect(() => {
    if (needsOnboarding) {
      navigate({ name: "onboarding" }, true);
      return;
    }
    if (window.location.pathname === "/" || window.location.pathname === "/onboarding") navigate({ name: "coach" }, true);
  }, [navigate, needsOnboarding]);

  useEffect(() => {
    const onPop = () => setRoute(parseRoute());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [mobileNavOpen]);

  const title = useMemo(() => {
    if (route.name === "onboarding") return "Анкета";
    return navItems.find((item) => item.name === route.name)?.label || "Коуч";
  }, [route.name]);

  const handleOnboardingDone = () => {
    onOnboardingDone();
    navigate({ name: "coach" }, true);
  };

  const closeAndNavigate = useCallback<Navigate>((next, replace = false) => {
    navigate(next, replace);
    setMobileNavOpen(false);
  }, [navigate]);

  const openMobileNav = () => setMobileNavOpen(true);

  const coachMobileFill = !needsOnboarding && route.name === "coach";
  const coachToolbar = useCoachToolbarState();

  return (
    <div
      className={cn(
        "app-noise flex flex-col text-ink",
        coachMobileFill ? "h-[100dvh] max-h-[100dvh] min-h-0 overflow-hidden" : "min-h-[100dvh]"
      )}
    >
      <div
        className={cn(
          "mx-auto flex w-full min-h-0 flex-1 max-w-[1480px] gap-5 px-4 py-4 sm:px-6 lg:px-8",
          coachMobileFill && "overflow-hidden max-lg:pb-3 max-lg:pt-2"
        )}
      >
        <aside className="sticky top-4 hidden h-[calc(100dvh-32px)] w-72 shrink-0 flex-col rounded-[34px] border border-ink/10 bg-cream/82 p-4 shadow-soft lg:flex">
          <AppNavRail
            variant="desktop"
            session={session}
            route={route}
            needsOnboarding={needsOnboarding}
            onNavigate={navigate}
            onLogout={onLogout}
          />
        </aside>

        <main
          className={cn(
            "safe-bottom flex min-w-0 flex-1 flex-col",
            coachMobileFill
              ? "max-lg:!pb-4 max-lg:min-h-0 max-lg:flex-1 lg:min-h-0 lg:overflow-hidden"
              : "min-h-[calc(100dvh-32px)] lg:min-h-[calc(100dvh-32px)]"
          )}
        >
          {!needsOnboarding && (
            <header className={cn("sticky top-0 z-30 -mx-1 flex shrink-0 items-center gap-3 rounded-2xl border border-ink/10 bg-cream/78 px-2 py-2.5 backdrop-blur-md supports-[backdrop-filter]:bg-cream/65 lg:hidden", coachMobileFill ? "mb-2 border-ink/12 bg-cream shadow-soft supports-[backdrop-filter]:bg-cream" : "mb-3")}>
              <button
                type="button"
                onClick={openMobileNav}
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-[18px] border border-ink/10 bg-paper shadow-soft transition",
                  "focus:outline-none focus:ring-2 focus:ring-sage-500"
                )}
                aria-expanded={mobileNavOpen}
                aria-haspopup="dialog"
                aria-label="Открыть меню навигации"
              >
                <PanelLeft size={22} strokeWidth={2} className="text-ink" />
              </button>
              <div className="min-w-0 flex-1">
                {route.name === "coach" ? (
                  <p className="truncate text-[13px] font-semibold text-ink">Health Coach</p>
                ) : (
                  <>
                    <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-sage-700">
                      Health Coach
                    </p>
                    <h1 className="truncate text-[17px] font-semibold leading-tight">{title}</h1>
                  </>
                )}
              </div>
              {coachMobileFill && coachToolbar ? (
                <button
                  type="button"
                  onClick={() => void coachToolbar.onNewChat()}
                  disabled={coachToolbar.newChatDisabled}
                  className="grid size-11 shrink-0 place-items-center rounded-[18px] border border-ink/10 bg-paper text-ink shadow-soft transition hover:border-sage-500/35 focus:outline-none focus:ring-2 focus:ring-sage-500 disabled:cursor-not-allowed disabled:opacity-45"
                  aria-busy={coachToolbar.newChatLoading}
                  aria-label="Новый чат"
                >
                  {coachToolbar.newChatLoading ? (
                    <Loader2 size={20} strokeWidth={2} className="animate-spin text-sage-700" />
                  ) : (
                    <PlusCircle size={20} strokeWidth={2} className="text-ink" />
                  )}
                </button>
              ) : (
                <HeartPulse className="shrink-0 text-sage-700" size={22} aria-hidden strokeWidth={2} />
              )}
            </header>
          )}

          {needsOnboarding && (
            <header className="mb-4 lg:hidden">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sage-700">Health Coach</p>
              <h1 className="text-xl font-semibold">{title}</h1>
            </header>
          )}

          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col",
              coachMobileFill && "max-lg:min-h-0 max-lg:overflow-hidden max-lg:flex-1 lg:min-h-0 lg:overflow-hidden"
            )}
          >
            {route.name === "onboarding" && <OnboardingPage onComplete={handleOnboardingDone} />}
            {!needsOnboarding && route.name === "coach" && <CoachPage navigate={navigate} />}
            {!needsOnboarding && route.name === "dashboard" && <DashboardPage navigate={navigate} />}
            {!needsOnboarding && route.name === "diary" && <DiaryPage />}
            {!needsOnboarding &&
              route.name === "products" &&
              (route.id ? (
                <ProductDetailPage id={route.id} navigate={navigate} />
              ) : (
                <ProductsPage navigate={navigate} />
              ))}
            {!needsOnboarding &&
              route.name === "content" &&
              (route.slug ? (
                <ContentDetailPage slug={route.slug} navigate={navigate} />
              ) : (
                <ContentHub navigate={navigate} />
              ))}
            {!needsOnboarding && route.name === "profile" && <ProfilePage />}
          </div>
        </main>
      </div>

      {!needsOnboarding && mobileNavOpen && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-ink/60 lg:hidden"
            aria-label="Закрыть меню"
            onClick={() => setMobileNavOpen(false)}
          />
          <div
            className="fixed bottom-4 left-3 top-[max(12px,calc(env(safe-area-inset-top)+8px))] z-50 flex h-auto w-[min(320px,calc(100vw-24px))] min-h-0 flex-col rounded-[28px] border border-ink/20 bg-cream p-5 shadow-panel lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-nav-title"
          >
            <AppNavRail
              variant="drawer"
              session={session}
              route={route}
              needsOnboarding={needsOnboarding}
              onNavigate={closeAndNavigate}
              onLogout={() => {
                setMobileNavOpen(false);
                onLogout();
              }}
              titleId="mobile-nav-title"
            />
          </div>
        </>
      )}
    </div>
  );
}

function AppNavRail({
  variant = "desktop",
  session,
  route,
  needsOnboarding,
  onNavigate,
  onLogout,
  titleId
}: {
  variant?: "desktop" | "drawer";
  session: Session;
  route: AppRoute;
  needsOnboarding: boolean;
  onNavigate: Navigate;
  onLogout: () => void;
  titleId?: string;
}) {
  const draw = variant === "drawer";
  return (
    <>
      <div className={cn("flex items-center gap-3", draw ? "mb-5 rounded-2xl border border-ink/10 bg-paper px-3 py-3" : "mb-8 px-2")}>
        <div className={cn("grid size-11 place-items-center shrink-0 rounded-2xl bg-ink text-cream shadow-soft", draw && "shadow-[0_1px_0_rgba(0,0,0,0.08)]")}>
          <HeartPulse size={22} aria-hidden strokeWidth={2} />
        </div>
        <div id={titleId} className="min-w-0">
          <div className={cn("truncate font-semibold leading-tight", draw && "text-[15px] text-ink")}>Health Coach</div>
          <div className={cn("max-w-[18ch] truncate text-xs", draw ? "text-ink/60" : "text-muted")}>{session.user.email}</div>
        </div>
      </div>
      <nav className="flex min-h-0 flex-1 flex-col gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = route.name === item.name;
          return (
            <button
              key={item.path}
              disabled={needsOnboarding}
              type="button"
              onClick={() => onNavigate({ name: item.name } as AppRoute)}
              className={cn(
                "flex shrink-0 items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm transition focus:outline-none focus:ring-2 focus:ring-sage-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45",
                draw &&
                  (active
                    ? "border-ink/12 bg-ink font-semibold text-cream shadow-sm"
                    : "border-ink/10 bg-paper font-semibold text-ink shadow-sm hover:border-sage-500/35 hover:bg-cream"),
                !draw && (active ? "bg-ink font-semibold text-cream" : "font-semibold text-muted hover:bg-paper hover:text-ink")
              )}
            >
              <Icon size={20} strokeWidth={2} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <button
        type="button"
        onClick={onLogout}
        className={cn(
          "mt-auto flex shrink-0 items-center gap-2 rounded-2xl px-3 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-sage-500",
          draw ? "border border-ink/10 bg-paper text-ink hover:bg-cream" : "bg-paper text-muted hover:text-ink"
        )}
      >
        <LogOut size={18} strokeWidth={2} />
        Выйти
      </button>
    </>
  );
}
