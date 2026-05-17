import type {
  ChatMessage,
  ChatConversation,
  ContentItem,
  DailySummary,
  FoodLogEntry,
  FoodItem,
  LabResult,
  PersonalPlan,
  Product,
  Recommendation,
  UserProfile,
  WaterLogEntry
} from "./types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4100";
const TOKEN_KEY = "ai-coach-access-token";

export type Session = {
  accessToken: string;
  user: { id: string; email: string };
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(options.headers);
  const token = getAccessToken();
  if (options.body !== undefined && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include"
  });

  if (response.status === 401 && retry && path !== "/auth/refresh") {
    try {
      const refreshed = await request<Session>("/auth/refresh", { method: "POST" }, false);
      setAccessToken(refreshed.accessToken);
      return request<T>(path, options, false);
    } catch {
      setAccessToken(null);
    }
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new ApiError(response.status, data?.error?.message || "Ошибка запроса");
  }
  return data as T;
}

function authHeaders(options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  const token = getAccessToken();
  if (options.body !== undefined && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

async function streamChat(
  message: string,
  conversationId: string | undefined,
  handlers: {
    onStatus?: (label: string) => void;
    onDelta?: (text: string) => void;
    onCitation?: (citation: NonNullable<ChatMessage["citations"]>[number]) => void;
    onRecommendation?: (productId: string) => void;
  },
  retry = true
): Promise<{ conversationId: string; message: ChatMessage }> {
  const body = JSON.stringify({ message, conversationId });
  const response = await fetch(`${API_URL}/chat/stream`, {
    method: "POST",
    body,
    headers: authHeaders({ body }),
    credentials: "include"
  });

  if (response.status === 401 && retry) {
    try {
      const refreshed = await request<Session>("/auth/refresh", { method: "POST" }, false);
      setAccessToken(refreshed.accessToken);
      return streamChat(message, conversationId, handlers, false);
    } catch {
      setAccessToken(null);
    }
  }

  if (!response.ok || !response.body) {
    const text = await response.text();
    const data = text ? JSON.parse(text) : null;
    throw new ApiError(response.status, data?.error?.message || "Коуч временно недоступен");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let donePayload: { conversationId: string; message: ChatMessage } | null = null;

  const handleBlock = (block: string) => {
    const event = block.match(/^event:\s*(.+)$/m)?.[1]?.trim() || "message";
    const dataText = block.match(/^data:\s*(.+)$/m)?.[1];
    const data = dataText ? JSON.parse(dataText) : {};
    if (event === "status") handlers.onStatus?.(data.label || "Готовлю ответ");
    if (event === "delta") handlers.onDelta?.(data.text || "");
    if (event === "citation") handlers.onCitation?.(data);
    if (event === "recommendation" && data.productId) handlers.onRecommendation?.(data.productId);
    if (event === "error") throw new ApiError(500, data.message || "Не удалось подготовить ответ");
    if (event === "done") donePayload = data;
  };

  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() || "";
    for (const block of blocks) {
      if (block.trim()) handleBlock(block);
    }
    if (done) break;
  }
  if (buffer.trim()) handleBlock(buffer);
  if (!donePayload) throw new ApiError(500, "Ответ прервался. Попробуйте еще раз.");
  return donePayload as { conversationId: string; message: ChatMessage };
}

export const api = {
  async register(email: string, password: string) {
    const session = await request<Session>("/auth/register", { method: "POST", body: JSON.stringify({ email, password }) });
    setAccessToken(session.accessToken);
    return session;
  },
  async login(email: string, password: string) {
    const session = await request<Session>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    setAccessToken(session.accessToken);
    return session;
  },
  async refresh() {
    const session = await request<Session>("/auth/refresh", { method: "POST" }, false);
    setAccessToken(session.accessToken);
    return session;
  },
  async logout() {
    await request("/auth/logout", { method: "POST" }).catch(() => undefined);
    setAccessToken(null);
  },
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ ok: true }>("/auth/change-password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) }),
  me: () => request<{ user: { id: string; email: string }; profile: UserProfile | null }>("/me"),
  profile: () => request<{ profile: UserProfile | null }>("/profile"),
  updateProfile: (profile: Partial<UserProfile>) => request<{ profile: UserProfile }>("/profile", { method: "PATCH", body: JSON.stringify(profile) }),
  dailySummary: () => request<{ summary: DailySummary; insight: string; recommendations: Recommendation[] }>("/daily-summary"),
  foodItems: () => request<{ foodItems: FoodItem[] }>("/food-items"),
  foodLog: () => request<{ foodLog: FoodLogEntry[] }>("/food-log"),
  addFood: (foodId: string, grams: number) => request<{ entry: FoodLogEntry }>("/food-log", { method: "POST", body: JSON.stringify({ foodId, grams }) }),
  addCustomFood: (food: { name: string; grams: number; calories: number; protein?: number; fat?: number; carbs?: number; notes?: string }) =>
    request<{ entry: FoodLogEntry }>("/food-log", { method: "POST", body: JSON.stringify({ ...food, source: "manual" }) }),
  waterLog: () => request<{ waterLog: WaterLogEntry[] }>("/water-log"),
  addWater: (ml: number, container?: string) => request<{ entry: WaterLogEntry }>("/water-log", { method: "POST", body: JSON.stringify({ ml, container }) }),
  products: (params?: { query?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params?.query) qs.set("query", params.query);
    if (params?.category) qs.set("category", params.category);
    return request<{ products: Product[] }>(`/products${qs.size ? `?${qs}` : ""}`);
  },
  product: (id: string) => request<{ product: Product }>(`/products/${id}`),
  content: (params?: { type?: string; query?: string }) => {
    const qs = new URLSearchParams();
    if (params?.type) qs.set("type", params.type);
    if (params?.query) qs.set("query", params.query);
    return request<{ items: ContentItem[] }>(`/content${qs.size ? `?${qs}` : ""}`);
  },
  contentItem: (slug: string) => request<{ item: ContentItem; relatedProducts: Product[] }>(`/content/${slug}`),
  chat: (conversationId?: string) => {
    const qs = new URLSearchParams();
    if (conversationId) qs.set("conversationId", conversationId);
    return request<{ conversation: ChatConversation; messages: ChatMessage[] }>(`/chat${qs.size ? `?${qs}` : ""}`);
  },
  createConversation: () => request<{ conversation: ChatConversation; messages: ChatMessage[] }>("/chat/conversations", { method: "POST" }),
  sendChat: (message: string, conversationId?: string) =>
    request<{ conversationId: string; message: ChatMessage }>("/chat", { method: "POST", body: JSON.stringify({ message, conversationId }) }),
  sendChatStream: streamChat,
  uploadFoodPhoto: (file: File) => {
    const body = new FormData();
    body.append("file", file);
    return request<{
      status: "recognized" | "needs_review" | "failed";
      upload: unknown;
      foodLog: FoodLogEntry[];
      citations?: ChatMessage["citations"];
      vectorStore?: {
        status: "skipped" | "completed" | "in_progress" | "cancelled" | "failed";
        error?: string;
      };
    }>("/food-photo", { method: "POST", body });
  },
  uploadChatFile: (conversationId: string, file: File, message?: string, intent?: "labs" | "food") => {
    const body = new FormData();
    if (message?.trim()) body.append("message", message.trim());
    if (intent) body.append("intent", intent);
    body.append("file", file);
    return request<{
      status: "recognized" | "needs_review" | "failed";
      upload: unknown;
      userMessage?: ChatMessage;
      message: ChatMessage;
      labs: LabResult[];
      foodLog?: FoodLogEntry[];
      citations?: ChatMessage["citations"];
      vectorStore?: {
        openaiFileId?: string;
        vectorStoreFileId?: string;
        status: "skipped" | "completed" | "in_progress" | "cancelled" | "failed";
        error?: string;
      };
    }>(`/chat/${conversationId}/files`, { method: "POST", body });
  },
  labs: () => request<{ labs: LabResult[] }>("/lab-results"),
  generatePlan: () => request<{ plan: PersonalPlan }>("/plan/generate", { method: "POST", body: JSON.stringify({ period: "week" }) }),
  createOrderInterest: (productId: string) => request<{ order: { id: string; status: string; total: number } }>("/orders/interest", { method: "POST", body: JSON.stringify({ productId }) })
};
