import {
  Check,
  ChevronDown,
  Loader2,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "../types";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function Card({
  children,
  className = "",
  padding = "default"
}: {
  children: ReactNode;
  className?: string;
  padding?: "default" | "none" | "compact";
}) {
  return (
    <section
      className={cn(
        "rounded-[28px] border border-ink/10 bg-cream/82 shadow-soft",
        padding === "default" && "p-5",
        padding === "compact" && "p-4",
        className
      )}
    >
      {children}
    </section>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  type = "button",
  disabled,
  className = "",
  ariaLabel
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "outline";
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-sage-500 focus:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-ink text-cream shadow-soft hover:bg-sage-700",
        variant === "outline" && "border border-ink/12 bg-cream text-ink hover:border-sage-500/40",
        variant === "ghost" && "bg-sage-50 text-ink hover:bg-sage-100",
        className
      )}
    >
      {children}
    </button>
  );
}

export function LoadingState({ label = "Загружаем данные" }: { label?: string }) {
  return (
    <Card className="grid min-h-48 place-items-center text-center">
      <div>
        <Loader2 className="mx-auto animate-spin text-sage-700" />
        <p className="mt-3 text-sm text-muted">{label}</p>
      </div>
    </Card>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : "Не удалось загрузить данные";
  return (
    <Card className="border-apricot/60">
      <h2 className="text-xl font-semibold">Что-то не загрузилось</h2>
      <p className="mt-2 text-sm text-muted">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" className="mt-4">
          Повторить
        </Button>
      )}
    </Card>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <Card className="text-center">
      <Sparkles className="mx-auto text-sage-700" />
      <h2 className="mt-3 text-xl font-semibold">{title}</h2>
      <p className="mt-2 text-sm text-muted">{text}</p>
    </Card>
  );
}

export function Disclaimer() {
  return (
    <div className="flex gap-3 rounded-3xl border border-sage-500/15 bg-sage-50 p-4 text-sm text-muted">
      <ShieldCheck className="mt-0.5 shrink-0 text-sage-700" size={18} />
      <p>Приложение не ставит диагнозы. Рекомендации по анализам, питанию и добавкам носят информационный характер и не заменяют консультацию врача.</p>
    </div>
  );
}

export function ProductVisual({ product }: { product: Product }) {
  return (
    <div className="relative h-28 overflow-hidden rounded-[24px] bg-[var(--surface-page)]">
      <div className="absolute left-5 top-5 h-20 w-12 rounded-[18px] border border-cream/70 bg-cream/55 shadow-soft" />
      <div className="absolute left-[38px] top-2 h-5 w-5 rounded-full bg-cream/80" />
      <div className="absolute bottom-4 right-4 rounded-full bg-cream/70 px-3 py-1 text-xs font-semibold text-ink">{product.category}</div>
    </div>
  );
}

export type SelectOption = { value: string; label: string; description?: string };

export function CustomSelect({
  label,
  value,
  onChange,
  options,
  placeholder = "Выберите",
  className = ""
}: {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<string | SelectOption>;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const normalized = useMemo<SelectOption[]>(
    () => options.map((option) => (typeof option === "string" ? { value: option, label: option } : option)),
    [options]
  );
  const selected = normalized.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative grid gap-2 text-sm font-medium", className)}>
      {label && <span>{label}</span>}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-paper px-4 py-3 text-left outline-none transition focus:border-sage-500 focus:ring-2 focus:ring-sage-500/20",
          !selected && "text-muted"
        )}
      >
        <span className="min-w-0 truncate">{selected?.label || placeholder}</span>
        <ChevronDown size={18} className={cn("shrink-0 text-muted transition", open && "rotate-180")} />
      </button>
      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-2 max-h-72 overflow-y-auto rounded-3xl border border-ink/10 bg-cream p-2 shadow-panel"
        >
          {normalized.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition hover:bg-sage-50 focus:bg-sage-50 focus:outline-none",
                  active ? "bg-sage-50 text-ink" : "text-muted"
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{option.label}</span>
                  {option.description && <span className="mt-0.5 block text-xs text-muted">{option.description}</span>}
                </span>
                {active && <Check size={16} className="shrink-0 text-sage-700" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  placeholder,
  className = ""
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={cn("grid gap-2 text-sm font-medium", className)}>
      {label}
      <input
        className="rounded-2xl border border-ink/10 bg-paper px-4 py-3 outline-none focus:border-sage-500"
        type={type}
        value={value}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

