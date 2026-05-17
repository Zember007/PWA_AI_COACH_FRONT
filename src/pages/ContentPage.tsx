import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, Library } from "lucide-react";
import { api } from "../api";
import { Button, Card, CustomSelect, EmptyState, ErrorState, LoadingState } from "../components/ui";
import type { Navigate } from "../lib/routes";
import type { ContentItem, Product } from "../types";
import { ProductCard } from "./ProductsPage";

export function ContentHub({ navigate }: { navigate: Navigate }) {
  const [category, setCategory] = useState("Все");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems((await api.content({ query })).items);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    const id = window.setTimeout(load, 180);
    return () => window.clearTimeout(id);
  }, [load]);

  if (loading && !items.length) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={load} />;
  const categories = ["Все", "Анализы", "Добавки", "Питание", "Сон", "Безопасность"];
  const visibleItems = items.filter((item) => (item.type === "article" || item.type === "material") && (category === "Все" || item.category === category));

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-sage-700">Материалы</p><h1 className="mt-2 text-4xl font-semibold tracking-tight">Статьи о питании, анализах и добавках</h1></div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input value={query} onChange={(event) => setQuery(event.target.value)} className="rounded-2xl border border-ink/10 bg-cream px-4 py-3 outline-none focus:border-sage-500 sm:w-72" placeholder="Поиск" />
          <CustomSelect className="sm:w-56" value={category} onChange={setCategory} options={categories} />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleItems.map((item) => <ContentCard key={item.id} item={item} navigate={navigate} />)}
      </div>
      {!visibleItems.length && <EmptyState title="Материалы не найдены" text="Попробуйте другой фильтр." />}
    </div>
  );
}

function ContentCard({ item, navigate }: { item: ContentItem; navigate: Navigate }) {
  return (
    <Card>
      <div className="mb-5 flex items-center justify-between"><span className="rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold text-sage-700">{item.category}</span><Library className="text-sage-700" size={18} /></div>
      <h2 className="text-2xl font-semibold tracking-tight">{item.title}</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">{item.summary}</p>
      <div className="mt-4 flex flex-wrap gap-2">{item.tags.slice(0, 3).map((tag) => <span key={tag} className="rounded-full bg-paper px-2 py-1 text-xs text-muted">{tag}</span>)}</div>
      <Button onClick={() => navigate({ name: "content", slug: item.slug })} variant="outline" className="mt-5 w-full">Подробнее</Button>
    </Card>
  );
}

export function ContentDetailPage({ slug, navigate }: { slug: string; navigate: Navigate }) {
  const [item, setItem] = useState<ContentItem | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.contentItem(slug);
      setItem(response.item);
      setRelated(response.relatedProducts);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState />;
  if (error || !item) return <ErrorState error={error} onRetry={load} />;

  return (
    <div className="mx-auto max-w-4xl">
      <button onClick={() => navigate({ name: "content" })} className="mb-4 inline-flex items-center gap-2 rounded-full bg-cream px-3 py-2 text-sm font-semibold"><ChevronLeft size={17} />Материалы</button>
      <Card>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sage-700">{item.category}</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">{item.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">{item.summary}</p>
        <div className="mt-8 max-w-[72ch] whitespace-pre-line text-base leading-8 text-ink">{item.body}</div>
        <div className="mt-6 flex flex-wrap gap-2">{item.tags.map((tag) => <span key={tag} className="rounded-full bg-sage-50 px-3 py-1 text-xs text-sage-700">{tag}</span>)}</div>
        {item.citations.length > 0 && <div className="mt-6 rounded-3xl bg-paper p-4 text-sm text-muted"><b className="text-ink">Источники:</b> {item.citations.join(", ")}</div>}
      </Card>
      {related.length > 0 && <div className="mt-5 grid gap-4 md:grid-cols-2">{related.map((product) => <ProductCard key={product.id} product={product} navigate={navigate} />)}</div>}
    </div>
  );
}

