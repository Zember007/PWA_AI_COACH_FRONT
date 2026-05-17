import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, Pencil, X as XIcon } from "lucide-react";
import { api } from "../../api";
import { Button, Card, CustomSelect, ErrorState, LoadingState, TextField, cn } from "../../components/ui";
import {
  activityOptions,
  emptyProfileForm,
  formToProfile,
  goalOptions,
  type ProfileForm,
  profileToForm,
  sexOptions,
  validateProfileForm,
  wellbeingOptions
} from "../../lib/profile";
import type { LabResult, PersonalPlan, UserProfile } from "../../types";

export function OnboardingPage({ onComplete }: { onComplete: () => void }) {
  const [form, setForm] = useState<ProfileForm>(emptyProfileForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const saveProfile = async () => {
    const validation = validateProfileForm(form);
    setFormError(validation);
    if (validation) return;
    setSaving(true);
    try {
      await api.updateProfile(formToProfile(form));
      onComplete();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Не удалось сохранить профиль");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col">
      <section className="mb-5 rounded-[34px] bg-ink p-6 text-cream shadow-panel">
        <p className="text-sm text-cream/65">Новый профиль</p>
        <h1 className="mt-2 max-w-[17ch] text-4xl font-semibold leading-[1.05] tracking-tight">Сначала соберем ваш контекст</h1>
        <p className="mt-4 max-w-[64ch] text-sm leading-relaxed text-cream/72">
          Эти данные нужны для персональных подсказок в чате, дневнике и рекомендациях. После сохранения откроется коуч.
        </p>
      </section>
      <Card>
        <ProfileFields
          form={form}
          setForm={(value) => setForm((current) => typeof value === "function" ? value(current ?? emptyProfileForm) : value)}
        />
        {formError && <p className="mt-4 rounded-2xl border border-apricot bg-apricot/20 p-3 text-sm">{formError}</p>}
        <Button onClick={saveProfile} disabled={saving} className="mt-5 w-full sm:w-auto">
          {saving && <Loader2 size={17} className="animate-spin" />}
          Сохранить и открыть чат
        </Button>
      </Card>
    </div>
  );
}

export function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [labs, setLabs] = useState<LabResult[]>([]);
  const [plan, setPlan] = useState<PersonalPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [labsOpen, setLabsOpen] = useState(false);
  const savedFormBaselineRef = useRef<string>("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileResponse, labsResponse] = await Promise.all([api.profile(), api.labs()]);
      const nextProfile = profileResponse.profile;
      const nextForm = profileToForm(nextProfile);
      setProfile(nextProfile);
      setForm(nextForm);
      setLabs(labsResponse.labs);
      savedFormBaselineRef.current = JSON.stringify(nextForm);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const labsGrouped = useMemo(() => groupLabsByDay(labs), [labs]);

  if (loading) return <LoadingState />;
  if (error || !form) return <ErrorState error={error} onRetry={load} />;

  const dirtyProfileForm = JSON.stringify(form) !== savedFormBaselineRef.current;

  const dismissProfileEditor = () => {
    if (dirtyProfileForm) {
      if (!window.confirm("Закрыть редактирование без сохранения?")) return;
      if (profile) setForm(profileToForm(profile));
    }
    setFormError("");
    setProfileEditOpen(false);
  };

  const saveProfile = async () => {
    const validation = validateProfileForm(form);
    setFormMessage("");
    setFormError(validation);
    if (validation) return;
    setSaving(true);
    try {
      const response = await api.updateProfile(formToProfile(form));
      setProfile(response.profile);
      const nextForm = profileToForm(response.profile);
      setForm(nextForm);
      savedFormBaselineRef.current = JSON.stringify(nextForm);
      setFormMessage("Профиль сохранен.");
      setProfileEditOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Не удалось сохранить профиль");
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");
    if (newPassword.length < 8) {
      setPasswordError("Новый пароль должен быть не короче 8 символов.");
      return;
    }
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMessage("Пароль обновлен. При следующем входе используйте новый пароль.");
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Не удалось обновить пароль");
    }
  };

  const generatePlan = async () => {
    setPlanLoading(true);
    try {
      setPlan((await api.generatePlan()).plan);
    } finally {
      setPlanLoading(false);
    }
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr] xl:items-start">
      <Card>
        {profile ? (
          <>
            <div className="flex items-start gap-4">
              <div className="grid size-14 shrink-0 place-items-center rounded-[22px] bg-ink text-xl font-semibold text-cream sm:h-16 sm:w-16 sm:rounded-[24px] sm:text-2xl">
                {profile.name.slice(0, 1)}
              </div>
              <div className="min-w-0 flex-1 pt-1">
                <div className="flex items-start justify-between gap-2">
                  <h1 className="text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">{profile.name}</h1>
                  <button
                    type="button"
                    onClick={() =>
                      profileEditOpen
                        ? dismissProfileEditor()
                        : setProfileEditOpen(true)
                    }
                    className="grid size-9 shrink-0 place-items-center rounded-2xl border border-ink/10 bg-paper text-muted transition hover:text-ink focus:outline-none focus:ring-2 focus:ring-sage-500"
                    aria-expanded={profileEditOpen}
                    aria-label={profileEditOpen ? "Закрыть редактирование" : "Редактировать профиль"}
                  >
                    <Pencil size={17} className={cn(profileEditOpen && "hidden")} aria-hidden />
                    <XIcon size={17} className={cn(!profileEditOpen && "hidden")} aria-hidden />
                  </button>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {profile.age} лет, {profile.goal.toLowerCase()}, {profile.activityLevel.toLowerCase()} активность
                </p>
              </div>
            </div>
            <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
              <ContextRow label="Рост" value={`${profile.height} см`} />
              <ContextRow label="Вес" value={`${profile.weight} кг`} />
              <ContextRow label="Самочувствие" value={profile.wellbeing || "не указано"} />
              <ContextRow label="Ограничения" value={profile.dietRestrictions.join(", ") || "нет"} />
              <ContextRow label="Симптомы" value={profile.symptoms.join(", ") || "нет"} />
            </div>
            {formMessage && !profileEditOpen && (
              <p className="mt-4 rounded-2xl bg-sage-50 p-3 text-sm font-semibold text-sage-700">{formMessage}</p>
            )}
          </>
        ) : (
          <div>
            <h1 className="text-3xl font-semibold">Профиль пока пуст</h1>
            <p className="mt-2 text-sm text-muted">Заполните анкету, чтобы коуч мог учитывать ваш контекст.</p>
          </div>
        )}
      </Card>
      {profileEditOpen && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold sm:text-xl">Редактировать профиль</h2>
            <Button type="button" onClick={dismissProfileEditor} variant="ghost" className="text-sm">
              Отмена
            </Button>
          </div>
          <ProfileFields
            form={form}
            showTopSpacing={false}
            setForm={(value) =>
              setForm((current) => (typeof value === "function" ? value(current ?? emptyProfileForm) : value))
            }
          />
          {formError && <p className="mt-4 rounded-2xl border border-apricot bg-apricot/20 p-3 text-sm">{formError}</p>}
          {formMessage && (
            <p className="mt-4 rounded-2xl bg-sage-50 p-3 text-sm font-semibold text-sage-700">{formMessage}</p>
          )}
          <Button onClick={saveProfile} disabled={saving} className="mt-5 w-full sm:w-auto">
            {saving && <Loader2 size={17} className="animate-spin" />}
            Сохранить
          </Button>
        </Card>
      )}
      <div className="space-y-5">
        <Card>
          <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">Персональный план</h2><Button onClick={generatePlan} disabled={planLoading || !profile} variant="ghost">{planLoading && <Loader2 size={17} className="animate-spin" />}Составить</Button></div>
          {plan ? <div className="mt-4 grid gap-4 md:grid-cols-2"><PlanColumn title="Вода" items={plan.water} /><PlanColumn title="Питание" items={plan.nutrition} /><PlanColumn title="Привычки" items={plan.habits} /><PlanColumn title="Добавки" items={plan.supplements} /></div> : <p className="mt-3 text-sm text-muted">Коуч составит план с учетом профиля, дневника и сохраненных анализов.</p>}
        </Card>
        <Card>
          <button
            type="button"
            className="flex w-full cursor-pointer items-center justify-between gap-3 text-left outline-none ring-offset-4 focus-visible:rounded-2xl focus-visible:ring-2 focus-visible:ring-sage-500"
            onClick={() => setLabsOpen((open) => !open)}
            aria-expanded={labsOpen}
          >
            <div className="min-w-0">
              <h2 className="text-lg font-semibold sm:text-xl">Распознанные анализы</h2>
              <p className="mt-0.5 text-sm text-muted">Записей: {labs.length}</p>
            </div>
            <ChevronDown
              aria-hidden
              size={22}
              className={cn("shrink-0 text-muted transition-transform duration-200", labsOpen ? "rotate-180" : "rotate-0")}
            />
          </button>
          {labsOpen &&
            (!labs.length ? (
              <p className="mt-4 text-sm text-muted">Прикрепите фото, PDF или DOC анализов в чате.</p>
            ) : (
              <div className="mt-4 grid gap-5">
                {labsGrouped.map((group) => (
                  <div key={group.key}>
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-sage-700">{group.label}</p>
                    <div className="grid gap-3">
                      {group.items.map((lab) => (
                        <LabCard key={lab.id} lab={lab} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
        </Card>
      </div>
      <Card>
        <h2 className="text-xl font-semibold">Пароль</h2>
        <form onSubmit={changePassword} className="mt-5 grid gap-4">
          <TextField label="Текущий пароль" type="password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" />
          <TextField label="Новый пароль" type="password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" />
          {passwordError && <p className="rounded-2xl border border-apricot bg-apricot/20 p-3 text-sm">{passwordError}</p>}
          {passwordMessage && <p className="rounded-2xl bg-sage-50 p-3 text-sm font-semibold text-sage-700">{passwordMessage}</p>}
          <Button type="submit" disabled={!currentPassword || !newPassword}>Обновить пароль</Button>
        </form>
      </Card>
    </div>
  );
}

function ProfileFields({
  form,
  setForm,
  showTopSpacing = true
}: {
  form: ProfileForm;
  setForm: (value: ProfileForm | ((current: ProfileForm) => ProfileForm)) => void;
  showTopSpacing?: boolean;
}) {
  const setField = (key: keyof ProfileForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className={cn("grid gap-4 sm:grid-cols-2", showTopSpacing ? "mt-5" : "mt-1")}>
      <TextField label="Имя" value={form.name} onChange={(value) => setField("name", value)} autoComplete="name" />
      <TextField label="Возраст" type="number" value={form.age} onChange={(value) => setField("age", value)} />
      <CustomSelect label="Пол" value={form.sex} onChange={(value) => setField("sex", value)} options={sexOptions} placeholder="Выберите пол" />
      <CustomSelect label="Активность" value={form.activityLevel} onChange={(value) => setField("activityLevel", value)} options={activityOptions} placeholder="Выберите активность" />
      <TextField label="Рост, см" type="number" value={form.height} onChange={(value) => setField("height", value)} />
      <TextField label="Вес, кг" type="number" value={form.weight} onChange={(value) => setField("weight", value)} />
      <CustomSelect label="Цель" value={form.goal} onChange={(value) => setField("goal", value)} options={goalOptions} placeholder="Выберите цель" />
      <CustomSelect label="Самочувствие" value={form.wellbeing} onChange={(value) => setField("wellbeing", value)} options={wellbeingOptions} placeholder="Как вы себя чувствуете" />
      <TextField label="Ограниченное питание" value={form.dietRestrictions} onChange={(value) => setField("dietRestrictions", value)} placeholder="Например: без лактозы, мало рыбы" />
      <TextField label="Аллергии" value={form.allergies} onChange={(value) => setField("allergies", value)} placeholder="Через запятую" />
      <TextField label="Текущие добавки" value={form.currentSupplements} onChange={(value) => setField("currentSupplements", value)} placeholder="Через запятую" />
      <label className="grid gap-2 text-sm font-medium sm:col-span-2">
        Симптомы
        <textarea className="min-h-24 rounded-2xl border border-ink/10 bg-paper px-4 py-3 outline-none focus:border-sage-500" value={form.symptoms} onChange={(event) => setField("symptoms", event.target.value)} placeholder="Например: усталость, стресс, сонливость" />
      </label>
      <label className="flex items-start gap-3 rounded-2xl bg-paper p-4 text-sm sm:col-span-2">
        <input className="mt-1" type="checkbox" checked={form.medicalConsent} onChange={(event) => setField("medicalConsent", event.target.checked)} />
        <span>Можно учитывать мои ответы, дневник и анализы для персональных подсказок.</span>
      </label>
    </div>
  );
}

function ContextRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-3 rounded-2xl bg-paper px-3 py-2"><span>{label}</span><b className="text-right text-ink">{value}</b></div>;
}

function PlanColumn({ title, items }: { title: string; items: string[] }) {
  return <div className="rounded-3xl bg-paper p-4"><h3 className="font-semibold">{title}</h3><div className="mt-3 space-y-2">{items.map((item) => <div key={item} className="flex gap-2 text-sm text-muted"><Check className="mt-0.5 shrink-0 text-sage-700" size={16} /><span>{item}</span></div>)}</div></div>;
}

function LabCard({ lab }: { lab: LabResult }) {
  return (
    <div className="rounded-3xl bg-paper p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="text-lg font-semibold">{lab.name}</h3><p className="text-sm text-muted">Референс: {lab.reference} {lab.unit}</p></div>
        <div className="text-right"><div className="text-2xl font-semibold">{lab.value}</div><div className="text-sm text-muted">{lab.unit}</div></div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">{lab.explanation}</p>
    </div>
  );
}

function groupLabsByDay(labs: LabResult[]): { key: string; label: string; items: LabResult[] }[] {
  const buckets = new Map<string, LabResult[]>();
  for (const lab of labs) {
    const key = lab.createdAt ? lab.createdAt.slice(0, 10) : "unknown";
    const list = buckets.get(key);
    if (list) list.push(lab);
    else buckets.set(key, [lab]);
  }

  function labelFor(dayKey: string): string {
    if (dayKey === "unknown") return "Иная дата / без записи времени";
    const [year, month, day] = dayKey.split("-").map(Number);
    if (!year || !month || !day) return dayKey;
    return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("ru-RU", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    });
  }

  const entries = [...buckets.entries()].sort(([a], [b]) =>
    a === "unknown"
      ? 1
      : b === "unknown"
        ? -1
        : b.localeCompare(a)
  );

  return entries.map(([key, items]) => ({
    key,
    label: labelFor(key),
    items
  }));
}
