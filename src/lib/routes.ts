import {
  Apple,
  Bot,
  HeartPulse,
  Home,
  Library,
  ShoppingBag,
  User
} from "lucide-react";

export type AppRoute =
  | { name: "coach" }
  | { name: "dashboard" }
  | { name: "diary" }
  | { name: "products"; id?: string }
  | { name: "content"; slug?: string }
  | { name: "profile" }
  | { name: "onboarding" };

export type Navigate = (route: AppRoute, replace?: boolean) => void;

export const navItems = [
  { path: "/coach", name: "coach", label: "Коуч", icon: Bot },
  { path: "/dashboard", name: "dashboard", label: "Главная", icon: Home },
  { path: "/diary", name: "diary", label: "Дневник", icon: Apple },
  { path: "/products", name: "products", label: "Продукты", icon: ShoppingBag },
  { path: "/content", name: "content", label: "Материалы", icon: Library },
  { path: "/profile", name: "profile", label: "Профиль", icon: User }
] as const;

export const appBrand = { label: "Health Coach", icon: HeartPulse };

export const money = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0
});

export function parseRoute(pathname = window.location.pathname): AppRoute {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] === "dashboard") return { name: "dashboard" };
  if (parts[0] === "diary") return { name: "diary" };
  if (parts[0] === "products") return { name: "products", id: parts[1] };
  if (parts[0] === "content") return { name: "content", slug: parts[1] };
  if (parts[0] === "profile") return { name: "profile" };
  if (parts[0] === "onboarding") return { name: "onboarding" };
  return { name: "coach" };
}

export function routePath(route: AppRoute) {
  if (route.name === "products" && route.id) return `/products/${route.id}`;
  if (route.name === "content" && route.slug) return `/content/${route.slug}`;
  return `/${route.name}`;
}

