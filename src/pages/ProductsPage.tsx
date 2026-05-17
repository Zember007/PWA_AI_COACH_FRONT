import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, MessageCircle, Search, ShoppingBag } from "lucide-react";
import { api } from "../api";
import { Button, Card, CustomSelect, EmptyState, ErrorState, LoadingState, ProductVisual } from "../components/ui";
import { money, type Navigate } from "../lib/routes";
import type { Product } from "../types";

export function ProductsPage({ navigate }: { navigate: Navigate }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Все");
  const [products, setProducts] = useState<Product[]>([]);
  const [allCategories, setAllCategories] = useState<string[]>(["Все"]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [filteredResponse, allResponse] = await Promise.all([
        api.products({ query, category }),
        api.products()
      ]);
      setProducts(filteredResponse.products);
      setAllCategories(["Все", ...Array.from(new Set(allResponse.products.map((product) => product.category)))]);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [query, category]);

  useEffect(() => {
    const id = window.setTimeout(load, 180);
    return () => window.clearTimeout(id);
  }, [load]);

  if (loading && !products.length) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={load} />;

  return (
    <div>
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-sage-700">Каталог</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">Продукты без давления</h1>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full rounded-2xl border border-ink/10 bg-cream py-3 pl-10 pr-4 outline-none focus:border-sage-500 sm:w-72" placeholder="Поиск" />
          </label>
          <CustomSelect className="sm:w-56" value={category} onChange={setCategory} options={allCategories} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {products.map((product) => <ProductCard key={product.id} product={product} navigate={navigate} />)}
      </div>
      {!products.length && <EmptyState title="Ничего не найдено" text="Попробуйте другой запрос или категорию." />}
    </div>
  );
}

export function ProductCard({ product, navigate }: { product: Product; navigate: Navigate }) {
  return (
    <Card>
      <ProductVisual product={product} />
      <div className="mt-4 flex items-start justify-between gap-3">
        <div><h2 className="font-semibold">{product.name}</h2><p className="mt-1 text-sm text-muted">{product.description}</p></div>
        <span className="shrink-0 rounded-full bg-paper px-2 py-1 text-xs font-semibold">{product.rating}</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">{product.tags.slice(0, 3).map((tag) => <span key={tag} className="rounded-full bg-sage-50 px-2 py-1 text-xs text-sage-700">{tag}</span>)}</div>
      <div className="mt-4 flex items-center justify-between gap-3"><b>{money.format(product.price)}</b><Button onClick={() => navigate({ name: "products", id: product.id })} variant="outline">Подробнее</Button></div>
    </Card>
  );
}

export function ProductDetailPage({ id, navigate }: { id: string; navigate: Navigate }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [order, setOrder] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProduct((await api.product(id)).product);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState />;
  if (error || !product) return <ErrorState error={error} onRetry={load} />;

  return (
    <div className="mx-auto max-w-4xl">
      <button onClick={() => navigate({ name: "products" })} className="mb-4 inline-flex items-center gap-2 rounded-full bg-cream px-3 py-2 text-sm font-semibold"><ChevronLeft size={17} />Каталог</button>
      <Card>
        <ProductVisual product={product} />
        <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div><p className="text-sm font-semibold text-sage-700">{product.category}</p><h1 className="mt-1 text-4xl font-semibold tracking-tight">{product.name}</h1><p className="mt-3 max-w-[62ch] text-muted">{product.description}</p></div>
          <div className="rounded-3xl bg-paper p-4 text-right"><div className="text-2xl font-semibold">{money.format(product.price)}</div><div className="text-sm text-muted">рейтинг {product.rating}</div></div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <DetailList title="Состав" items={product.composition} />
          <DetailList title="Кому подходит" items={product.goodFor} />
          <DetailList title="Кому не подходит" items={product.notFor} />
          <DetailList title="Противопоказания" items={product.contraindications} />
        </div>
        <div className="mt-5 rounded-3xl bg-sage-50 p-4 text-sm leading-relaxed text-muted"><b className="text-ink">Почему рекомендовано:</b> {product.whyRecommended}</div>
        {order && <div className="mt-5 rounded-3xl border border-sage-500/30 bg-sage-50 p-4 text-sm font-semibold text-sage-700">{order}</div>}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => navigate({ name: "coach" })} variant="ghost"><MessageCircle size={17} />Обсудить с коучем</Button>
          <Button onClick={async () => { await api.createOrderInterest(product.id); setOrder("В полной версии здесь откроется корзина."); }}><ShoppingBag size={17} />Купить</Button>
        </div>
      </Card>
    </div>
  );
}

function DetailList({ title, items }: { title: string; items: string[] }) {
  return <div className="rounded-3xl bg-paper p-4"><h3 className="font-semibold">{title}</h3><div className="mt-3 flex flex-wrap gap-2">{items.map((item) => <span key={item} className="rounded-full bg-cream px-3 py-1 text-xs text-muted">{item}</span>)}</div></div>;
}

