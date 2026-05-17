import { FormEvent, useState } from "react";
import { HeartPulse, Loader2 } from "lucide-react";
import { api, type Session } from "../api";
import { Button } from "../components/ui";

export function AuthScreen({
  onSession
}: {
  onSession: (session: Session, needsOnboarding?: boolean) => void | Promise<void>;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const session = mode === "login" ? await api.login(email, password) : await api.register(email, password);
      await onSession(session, mode === "register");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось войти");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="app-noise grid min-h-[100dvh] place-items-center px-4 py-8 text-ink">
      <div className="grid w-full max-w-5xl gap-5 lg:grid-cols-[1fr_0.82fr]">
        <section className="rounded-[36px] bg-ink p-6 text-cream shadow-panel sm:p-8">
          <div className="mb-10 inline-flex items-center gap-2 rounded-full bg-cream/10 px-3 py-2 text-sm">
            <HeartPulse size={18} />
            Health Coach
          </div>
          <h1 className="max-w-[11ch] text-5xl font-semibold leading-[1] tracking-tight sm:text-6xl">Коуч для здоровья</h1>
          <p className="mt-5 max-w-[46ch] leading-relaxed text-cream/72">
            Задавайте вопросы о питании, воде, добавках и анализах. Коуч помогает разобраться спокойно и без лишнего давления.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {["Питание", "Анализы", "Добавки"].map((item) => (
              <div key={item} className="rounded-3xl border border-cream/10 bg-cream/8 p-4 font-semibold">{item}</div>
            ))}
          </div>
        </section>
        <form onSubmit={submit} className="rounded-[36px] border border-ink/10 bg-cream/88 p-6 shadow-panel sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sage-700">{mode === "login" ? "Вход" : "Регистрация"}</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Открыть приложение</h2>
          <div className="mt-6 grid gap-4">
            <label className="grid gap-2 text-sm font-medium">
              Email
              <input className="rounded-2xl border border-ink/10 bg-paper px-4 py-3 outline-none focus:border-sage-500" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Пароль
              <input className="rounded-2xl border border-ink/10 bg-paper px-4 py-3 outline-none focus:border-sage-500" autoComplete={mode === "login" ? "current-password" : "new-password"} type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
          </div>
          {error && <div className="mt-4 rounded-2xl border border-apricot bg-apricot/20 p-3 text-sm text-ink">{error}</div>}
          <Button type="submit" disabled={loading} className="mt-6 w-full">
            {loading && <Loader2 size={17} className="animate-spin" />}
            {mode === "login" ? "Войти" : "Создать аккаунт"}
          </Button>
          <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")} className="mt-4 w-full rounded-2xl px-3 py-2 text-sm font-semibold text-sage-700 focus:outline-none focus:ring-2 focus:ring-sage-500">
            {mode === "login" ? "Нужен новый аккаунт" : "Уже есть аккаунт"}
          </button>
        </form>
      </div>
    </main>
  );
}
