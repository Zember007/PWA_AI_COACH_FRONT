import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Camera, Droplets, Loader2, Plus, Sparkles } from "lucide-react";
import { api } from "../api";
import { Button, Card, cn, CustomSelect, ErrorState, LoadingState } from "../components/ui";
import type { FoodItem, FoodLogEntry, WaterLogEntry } from "../types";

type FoodMode = "catalog" | "custom" | "photo";

const inputClass = "rounded-2xl border border-ink/10 bg-paper px-4 py-3 outline-none transition focus:border-sage-500 focus:ring-2 focus:ring-sage-500/20";

export function DiaryPage() {
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [foodLog, setFoodLog] = useState<FoodLogEntry[]>([]);
  const [waterLog, setWaterLog] = useState<WaterLogEntry[]>([]);
  const [foodId, setFoodId] = useState("");
  const [grams, setGrams] = useState(160);
  const [mode, setMode] = useState<FoodMode>("catalog");
  const [customFood, setCustomFood] = useState({ name: "", grams: 250, calories: 420, protein: 20, fat: 14, carbs: 48 });
  const [waterMl, setWaterMl] = useState(250);
  const [waterContainer, setWaterContainer] = useState("стакан");
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoStatus, setPhotoStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [foods, food, water] = await Promise.all([api.foodItems(), api.foodLog(), api.waterLog()]);
      setFoodItems(foods.foodItems);
      setFoodId((current) => current || foods.foodItems[0]?.id || "");
      setFoodLog(food.foodLog);
      setWaterLog(water.waterLog);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addCatalogFood = async () => {
    if (!foodId || saving) return;
    setSaving(true);
    try {
      await api.addFood(foodId, grams);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const addCustomFood = async () => {
    if (!customFood.name.trim() || saving) return;
    setSaving(true);
    try {
      await api.addCustomFood({
        name: customFood.name.trim(),
        grams: customFood.grams,
        calories: customFood.calories,
        protein: customFood.protein,
        fat: customFood.fat,
        carbs: customFood.carbs
      });
      setCustomFood((current) => ({ ...current, name: "" }));
      await load();
    } finally {
      setSaving(false);
    }
  };

  const addWater = async (ml = waterMl, container = waterContainer) => {
    if (saving) return;
    setSaving(true);
    try {
      await api.addWater(ml, container.trim() || undefined);
      setWaterMl(ml);
      setWaterContainer(container);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const uploadFoodPhoto = async (file: File) => {
    setUploadingPhoto(true);
    setPhotoStatus("Отправляю фото на анализ");
    try {
      setPhotoStatus("AI оценивает блюдо");
      const response = await api.uploadFoodPhoto(file);
      const added = response.foodLog?.length || 0;
      setPhotoStatus(added ? `Добавлено позиций: ${added}` : "Нужно проверить фото вручную");
      await load();
      window.setTimeout(() => setPhotoStatus(""), 3200);
    } catch (err) {
      setPhotoStatus(err instanceof Error ? err.message : "Не удалось обработать фото");
    } finally {
      setUploadingPhoto(false);
      if (photoInput.current) photoInput.current.value = "";
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={load} />;

  const selected = foodItems.find((item) => item.id === foodId) || foodItems[0];
  const waterTotal = waterLog.reduce((sum, entry) => sum + entry.ml, 0);
  const caloriesTotal = foodLog.reduce((sum, entry) => sum + entry.calories, 0);
  const proteinTotal = foodLog.reduce((sum, entry) => sum + entry.protein, 0);
  const estimate = selected ? {
    calories: Math.round(selected.caloriesPer100g * grams / 100),
    protein: Math.round(selected.proteinPer100g * grams / 100)
  } : null;

  return (
    <div className="grid min-w-0 gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.15fr)_360px]">
      <Card className="min-w-0">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Дневник питания</h1>
            <p className="mt-2 max-w-[62ch] text-[13px] leading-relaxed text-muted sm:text-sm">
              Добавляйте продукты из каталога, свои блюда или фото тарелки. Фото анализируется отдельно от чата: AI оценивает порцию и записывает результат в дневник.
            </p>
          </div>
          <div className="shrink-0 self-stretch rounded-3xl bg-paper px-3 py-3 text-right sm:self-auto sm:px-4">
            <div className="text-xl font-semibold tabular-nums sm:text-2xl">{caloriesTotal}</div>
            <div className="mt-1 text-[11px] tabular-nums text-muted sm:text-xs">ккал сегодня</div>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Способ добавления еды"
          className="-mx-1 mt-5 flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-[22px] bg-paper p-2 scrollbar-soft pb-3 [-webkit-overflow-scrolling:touch] sm:mx-0 sm:mt-6 sm:snap-none sm:grid sm:grid-cols-3 sm:gap-2 sm:overflow-visible sm:p-1 sm:pb-1"
        >
          <ModeButton active={mode === "catalog"} onClick={() => setMode("catalog")}>
            Каталог
          </ModeButton>
          <ModeButton active={mode === "custom"} onClick={() => setMode("custom")}>
            Свой
          </ModeButton>
          <ModeButton active={mode === "photo"} onClick={() => setMode("photo")}>
            Фото AI
          </ModeButton>
        </div>

        {mode === "catalog" && (
          <div className="mt-5 grid gap-4">
            <CustomSelect
              label="Продукт"
              value={foodId}
              onChange={setFoodId}
              options={foodItems.map((food) => ({
                value: food.id,
                label: food.name,
                description: `${food.category}, ${food.caloriesPer100g} ккал на 100 г`
              }))}
            />
            <NumberField label="Граммовка" value={grams} min={10} max={5000} onChange={setGrams} />
            {estimate && <SummaryStrip items={[`${estimate.calories} ккал`, `${estimate.protein} г белка`, `${grams} г`]} />}
            <Button onClick={addCatalogFood} disabled={!foodId || saving}>
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}Добавить еду
            </Button>
          </div>
        )}

        {mode === "custom" && (
          <div className="mt-5 grid gap-4">
            <label className="grid gap-2 text-sm font-medium">Название
              <input className={inputClass} value={customFood.name} placeholder="Например, паста с курицей" onChange={(event) => setCustomFood((current) => ({ ...current, name: event.target.value }))} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <NumberField label="Граммы" value={customFood.grams} min={1} max={5000} onChange={(value) => setCustomFood((current) => ({ ...current, grams: value }))} />
              <NumberField label="Ккал в порции" value={customFood.calories} min={0} max={8000} onChange={(value) => setCustomFood((current) => ({ ...current, calories: value }))} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <NumberField label="Белки, г" value={customFood.protein} min={0} max={500} onChange={(value) => setCustomFood((current) => ({ ...current, protein: value }))} />
              <NumberField label="Жиры, г" value={customFood.fat} min={0} max={500} onChange={(value) => setCustomFood((current) => ({ ...current, fat: value }))} />
              <NumberField label="Углеводы, г" value={customFood.carbs} min={0} max={1000} onChange={(value) => setCustomFood((current) => ({ ...current, carbs: value }))} />
            </div>
            <Button onClick={addCustomFood} disabled={!customFood.name.trim() || saving}>
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}Добавить свой продукт
            </Button>
          </div>
        )}

        {mode === "photo" && (
          <div className="mt-5 rounded-[22px] border border-ink/10 bg-paper p-4 sm:rounded-3xl sm:p-5">
            <input ref={photoInput} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => event.target.files?.[0] && uploadFoodPhoto(event.target.files[0])} />
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold sm:text-xl">AI по фото тарелки</h2>
                <p className="mt-2 text-[13px] leading-relaxed text-muted sm:text-sm">Лучше снимать сверху при нормальном свете. Оценка будет примерной, ее можно уточнить следующим ручным добавлением.</p>
              </div>
              <Button onClick={() => photoInput.current?.click()} disabled={uploadingPhoto} className="h-11 w-full shrink-0 px-4 text-sm sm:h-auto sm:w-auto sm:justify-center">
                {uploadingPhoto ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}Сфотографировать
              </Button>
            </div>
            {photoStatus && <div className="mt-4 rounded-2xl bg-cream px-4 py-3 text-sm font-medium text-sage-700">{photoStatus}</div>}
          </div>
        )}
      </Card>

      <Card className="min-w-0">
        <div className="flex min-w-0 items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{waterTotal} мл</h2>
            <p className="mt-1 text-sm text-muted">Вода сегодня</p>
          </div>
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sage-50 text-sage-700 sm:h-12 sm:w-12"><Droplets size={21} /></div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:mt-6 sm:gap-3">
          <Button onClick={() => addWater(200, "кружка")} variant="ghost" className="min-h-[44px] justify-center whitespace-normal px-2 text-[11px] font-semibold leading-tight text-ink sm:px-3 sm:text-sm">
            Кружка 200 мл
          </Button>
          <Button onClick={() => addWater(250, "стакан")} variant="ghost" className="min-h-[44px] justify-center whitespace-normal px-2 text-[11px] font-semibold leading-tight text-ink sm:px-3 sm:text-sm">
            Стакан 250 мл
          </Button>
          <Button onClick={() => addWater(500, "бутылка")} variant="ghost" className="min-h-[44px] justify-center whitespace-normal px-2 text-[11px] font-semibold leading-tight text-ink sm:px-3 sm:text-sm">
            Бутылка 500 мл
          </Button>
          <Button onClick={() => addWater(750, "большая бутылка")} variant="ghost" className="min-h-[44px] justify-center whitespace-normal px-2 text-[11px] font-semibold leading-tight text-ink sm:px-3 sm:text-sm">
            750 мл
          </Button>
        </div>
        <div className="mt-5 grid gap-3">
          <NumberField label="Свой объем, мл" value={waterMl} min={1} max={5000} onChange={setWaterMl} />
          <label className="grid gap-2 text-sm font-medium">Что выпили
            <input className={inputClass} value={waterContainer} placeholder="стакан, бутылка, шейкер" onChange={(event) => setWaterContainer(event.target.value)} />
          </label>
          <Button onClick={() => addWater()} disabled={saving}>
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}Добавить воду
          </Button>
        </div>
      </Card>

      <Card className="xl:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">История</h2>
            <p className="mt-1 text-sm text-muted">Белок сегодня: {Math.round(proteinTotal)} г</p>
          </div>
          <SummaryStrip items={[`${foodLog.length} записей еды`, `${waterLog.length} записей воды`]} compact />
        </div>
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2">
          <LogList title="Еда">
            {foodLog.length ? foodLog.map((entry) => (
              <HistoryRow key={entry.id} title={entry.displayName} meta={`${entry.grams} г, ${entry.calories} ккал`} badge={entry.source === "ai_photo" ? "AI фото" : entry.source === "manual" ? "Свой" : undefined} />
            )) : <p className="text-sm text-muted">Пока пусто</p>}
          </LogList>
          <LogList title="Вода">
            {waterLog.length ? waterLog.map((entry) => (
              <HistoryRow key={entry.id} title={entry.container || "вода"} meta={`${new Date(entry.createdAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}: ${entry.ml} мл`} />
            )) : <p className="text-sm text-muted">Пока пусто</p>}
          </LogList>
        </div>
      </Card>
    </div>
  );
}

function ModeButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "flex min-h-11 shrink-0 snap-center items-center justify-center rounded-[18px] px-4 text-[13px] font-semibold transition sm:min-h-11 sm:flex-1 sm:rounded-[20px] sm:px-3 sm:text-sm",
        "min-w-[10.75rem] sm:min-w-0",
        active ? "bg-cream text-ink shadow-soft" : "text-muted hover:text-ink"
      )}
    >
      {children}
    </button>
  );
}

function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <label className="grid gap-2 text-sm font-medium">{label}
      <input className={inputClass} type="number" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function SummaryStrip({ items, compact = false }: { items: string[]; compact?: boolean }) {
  return (
    <div className={cn("flex flex-wrap gap-2 rounded-3xl bg-paper", compact ? "p-1.5" : "p-3")}>
      {items.map((item) => <span key={item} className="rounded-full bg-cream px-3 py-1.5 text-xs font-semibold text-muted">{item}</span>)}
    </div>
  );
}

function LogList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-3xl bg-paper p-4">
      <h3 className="mb-3 font-semibold">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function HistoryRow({ title, meta, badge }: { title: string; meta: string; badge?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-3 py-2 text-sm">
      <div className="min-w-0">
        <div className="truncate font-medium">{title}</div>
        <div className="text-xs text-muted">{meta}</div>
      </div>
      {badge && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sage-50 px-2 py-1 text-xs font-semibold text-sage-700"><Sparkles size={13} />{badge}</span>}
    </div>
  );
}
