import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Apple,
  CalendarDays,
  Droplets,
  Home,
  MessageCircle,
  Sparkles,
  Waves
} from "lucide-react";
import { api } from "../api";
import { Button, Card, ErrorState, LoadingState, ProductVisual, cn } from "../components/ui";
import type { Navigate } from "../lib/routes";
import type { DailySummary, Recommendation } from "../types";

export function DashboardPage({ navigate }: { navigate: Navigate }) {
  const [data, setData] = useState<{ summary: DailySummary; insight: string; recommendations: Recommendation[] } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.dailySummary());
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState error={error} onRetry={load} />;

  return (
    <div className="grid max-lg:gap-3 lg:grid-cols-[1.1fr_0.9fr] lg:gap-5">
      <section className="rounded-[26px] bg-ink p-4 text-cream shadow-panel sm:rounded-[32px] sm:p-5 lg:rounded-[36px] lg:p-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-cream/58 sm:text-xs lg:text-sm lg:normal-case lg:font-normal lg:tracking-normal lg:text-cream/65">
          Главная сводка
        </p>
        <h1 className="mt-1 max-w-[16ch] text-2xl font-semibold leading-[1.06] tracking-tight sm:mt-1.5 sm:max-w-[18ch] sm:text-[1.7rem] md:text-3xl lg:max-w-[14ch] lg:mt-2 lg:text-4xl lg:leading-none">
          День собирается из маленьких решений
        </h1>
        <div className="mt-4 grid gap-2 grid-cols-3 lg:mt-8 lg:gap-3">
          <Metric compact value={`${data.summary.caloriesEaten}`} label="ккал" />
          <Metric compact value={`${data.summary.protein}/${data.summary.proteinGoal}`} label="белок, г" />
          <Metric compact value={`${Math.round((data.summary.water / data.summary.waterGoal) * 100)}%`} label="вода" />
        </div>
      </section>
      <Card className="max-lg:border-ink/14 max-lg:px-4 max-lg:py-4">
        <div className="flex items-start justify-between gap-2 sm:items-center">
          <h2 className="text-[17px] font-semibold leading-snug sm:text-xl lg:text-2xl">Инсайт дня</h2>
          <Sparkles className="shrink-0 text-sage-700" aria-hidden strokeWidth={2} size={20} />
        </div>
        <p className="mt-2 max-lg:text-[13px] max-lg:leading-snug lg:mt-4 lg:text-base lg:leading-relaxed text-muted">
          {data.insight}
        </p>
        <div className="mt-3 flex flex-wrap gap-2 lg:mt-5">
          <Button onClick={() => navigate({ name: "coach" })} variant="ghost" className="max-lg:h-10 max-lg:px-3 max-lg:text-xs">
            <MessageCircle strokeWidth={2} size={17} />
            В чат
          </Button>
          <Button onClick={() => navigate({ name: "diary" })} variant="outline" className="max-lg:h-10 max-lg:px-3 max-lg:text-xs">
            <Apple strokeWidth={2} size={17} />
            Дневник
          </Button>
        </div>
      </Card>
      <div className="grid max-lg:gap-2 sm:grid-cols-2 lg:col-span-2 lg:gap-4 xl:grid-cols-4">
        <InfoMetric compact icon={Droplets} label="Вода" value={`${data.summary.water} мл`} sub={`цель ${data.summary.waterGoal} мл`} />
        <InfoMetric compact icon={Activity} label="Шаги" value={data.summary.steps.toLocaleString("ru-RU")} sub="активность сегодня" />
        <InfoMetric compact icon={Waves} label="Энергия" value={`${data.summary.energy}/100`} sub={data.summary.mood} />
        <InfoMetric compact icon={CalendarDays} label="Сон" value={`${data.summary.sleepHours} ч`} sub="мягкая цель 7.5 ч" />
      </div>
      <Card className="mt-2 max-lg:px-4 max-lg:py-4 lg:col-span-2 lg:mt-0">
        <h2 className="text-lg font-semibold lg:text-xl">Можно изучить</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {data.recommendations.map((rec) => <RecommendationCard key={rec.product.id} rec={rec} navigate={navigate} />)}
        </div>
      </Card>
    </div>
  );
}

function Metric({ value, label, tone, compact }: { value: string; label: string; tone?: "lime"; compact?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl lg:rounded-3xl",
        tone === "lime" ? "bg-limeleaf/90 text-ink" : "bg-cream/9",
        compact ? "p-3 sm:p-[0.9rem]" : "p-4"
      )}
    >
      <div className={cn("tabular-nums font-semibold tracking-tight", compact ? "text-xl sm:text-2xl lg:text-3xl" : "text-3xl")}>
        {value}
      </div>
      <div className={cn("opacity-70", compact ? "text-[11px] sm:text-xs" : "text-sm")}>{label}</div>
    </div>
  );
}

function InfoMetric({
  icon: Icon,
  label,
  value,
  sub,
  compact
}: {
  icon: typeof Home;
  label: string;
  value: string;
  sub: string;
  compact?: boolean;
}) {
  return (
    <Card className={cn(compact && "shadow-soft max-lg:px-4 max-lg:pb-4 max-lg:pt-3")}>
      <div className={cn("flex items-center justify-between text-muted", compact ? "mb-2 lg:mb-5" : "mb-5")}>
        <span className={cn(compact ? "text-[11px] lg:text-sm" : "text-sm")}>{label}</span>
        <Icon className="shrink-0 text-sage-700" size={compact ? 17 : 18} strokeWidth={2} />
      </div>
      <div className={cn("font-semibold tracking-tight text-ink tabular-nums", compact ? "text-xl leading-none lg:text-3xl lg:leading-tight" : "text-3xl")}>
        {value}
      </div>
      <div className={cn("text-muted", compact ? "mt-0.5 text-[10px] lg:mt-1 lg:text-xs" : "mt-1 text-xs")}>{sub}</div>
    </Card>
  );
}

function RecommendationCard({ rec, navigate }: { rec: Recommendation; navigate: Navigate }) {
  return (
    <div className="rounded-[26px] border border-ink/10 bg-paper p-4">
      <ProductVisual product={rec.product} />
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{rec.product.name}</h3>
          <p className="mt-1 text-sm text-muted">{rec.product.description}</p>
        </div>
        <div className="rounded-full bg-sage-100 px-2 py-1 text-xs font-semibold text-sage-700">{rec.confidence}%</div>
      </div>
      <p className="mt-3 rounded-2xl bg-sage-50 p-3 text-xs leading-relaxed text-muted">{rec.reason}</p>
      <Button onClick={() => navigate({ name: "products", id: rec.product.id })} variant="outline" className="mt-4 w-full">Подробнее</Button>
    </div>
  );
}

