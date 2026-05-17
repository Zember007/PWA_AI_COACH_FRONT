import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Bot,
  ChevronDown,
  Loader2,
  MessageCircle,
  Plus,
  PlusCircle,
  Send,
  X
} from "lucide-react";
import { api } from "../api";
import { Button, Card, cn, Disclaimer, ErrorState, LoadingState } from "../components/ui";
import { useCoachToolbarSetter } from "../components/CoachToolbarContext";
import type { Navigate } from "../lib/routes";
import type { ChatMessage, Product } from "../types";

type ChatViewMessage = ChatMessage & { streaming?: boolean };

function helloMessage(): ChatViewMessage {
  return {
    id: "hello",
    role: "assistant",
    createdAt: new Date().toISOString(),
    text: "Привет. Можно спросить про питание, воду, добавки или прикрепить анализы прямо сюда."
  };
}

export function CoachPage({ navigate }: { navigate: Navigate }) {
  const [conversationId, setConversationId] = useState("");
  const [messages, setMessages] = useState<ChatViewMessage[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [creatingChat, setCreatingChat] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [answerStatus, setAnswerStatus] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");
  const [error, setError] = useState<unknown>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const setCoachToolbar = useCoachToolbarSetter();

  const syncComposerHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    const maxPx = Math.min(window.innerHeight * 0.5, 288);
    textarea.style.height = `${Math.min(textarea.scrollHeight, maxPx)}px`;
  }, []);

  useLayoutEffect(() => {
    syncComposerHeight();
  }, [text, syncComposerHeight]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [chat, productResponse] = await Promise.all([api.chat(), api.products()]);
      setConversationId(chat.conversation.id);
      setMessages(chat.messages.length ? chat.messages : [helloMessage()]);
      setProducts(productResponse.products);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const scrollToEnd = () => {
      const el = scrollRef.current;
      if (!el) return;
      requestAnimationFrame(() => {
        el.scrollTo({ top: el.scrollHeight, behavior: "auto" });
      });
    };
    scrollToEnd();
    const raf = window.requestAnimationFrame(scrollToEnd);
    const timer = window.setTimeout(scrollToEnd, 180);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [messages, sending, uploading, answerStatus, loading, conversationId]);

  useEffect(() => {
    const onResize = () => syncComposerHeight();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [syncComposerHeight]);

  const createNewChat = useCallback(async () => {
    if (sending || uploading || creatingChat) return;
    setCreatingChat(true);
    setError(null);
    try {
      const response = await api.createConversation();
      setConversationId(response.conversation.id);
      setMessages([helloMessage()]);
      setText("");
      setSelectedFile(null);
      setUploadStatus("");
      if (fileInput.current) fileInput.current.value = "";
    } catch (err) {
      setError(err);
    } finally {
      setCreatingChat(false);
    }
  }, [sending, uploading, creatingChat]);

  useLayoutEffect(() => {
    if (!setCoachToolbar) return undefined;
    setCoachToolbar({
      onNewChat: () => void createNewChat(),
      newChatDisabled: sending || uploading || creatingChat,
      newChatLoading: creatingChat
    });
    return () => setCoachToolbar(null);
  }, [setCoachToolbar, createNewChat, sending, uploading, creatingChat]);

  const send = async (value = text) => {
    const trimmed = value.trim();
    if ((!trimmed && !selectedFile) || sending || uploading) return;
    if (selectedFile) {
      await uploadSelectedFile(selectedFile, trimmed || "Проверь мои анализы");
      return;
    }
    setSending(true);
    setAnswerStatus("Готовлю ответ");
    const streamId = crypto.randomUUID();
    const optimistic: ChatMessage = { id: crypto.randomUUID(), role: "user", text: trimmed, createdAt: new Date().toISOString() };
    const streamingMessage: ChatViewMessage = { id: streamId, role: "assistant", text: "", createdAt: new Date().toISOString(), citations: [], recommendedProductIds: [], streaming: true };
    setMessages((current) => [...current, optimistic, streamingMessage]);
    setText("");
    try {
      const response = await api.sendChatStream(trimmed, conversationId || undefined, {
        onStatus: setAnswerStatus,
        onDelta: (chunk) => {
          setMessages((current) => current.map((message) => message.id === streamId ? { ...message, text: `${message.text}${chunk}` } : message));
        },
        onCitation: (citation) => {
          setMessages((current) => current.map((message) => {
            if (message.id !== streamId) return message;
            const citations = message.citations || [];
            return citations.some((item) => item.title === citation.title && item.sourceId === citation.sourceId)
              ? message
              : { ...message, citations: [...citations, citation] };
          }));
        },
        onRecommendation: (productId) => {
          setMessages((current) => current.map((message) => {
            if (message.id !== streamId) return message;
            const ids = message.recommendedProductIds || [];
            return ids.includes(productId) ? message : { ...message, recommendedProductIds: [...ids, productId] };
          }));
        }
      });
      setConversationId(response.conversationId);
      setMessages((current) => current.map((message) => message.id === streamId ? response.message : message));
    } catch (err) {
      setMessages((current) => current.map((message) => message.id === streamId ? { ...message, text: err instanceof Error ? err.message : "Не удалось отправить сообщение", streaming: false } : message));
    } finally {
      setSending(false);
      setAnswerStatus("");
    }
  };

  const uploadSelectedFile = async (file: File, message: string) => {
    let activeConversationId = conversationId;
    if (!activeConversationId) {
      const created = await api.createConversation();
      activeConversationId = created.conversation.id;
      setConversationId(activeConversationId);
    }
    setUploading(true);
    setUploadStatus("Загружаю файл");
    const pendingId = crypto.randomUUID();
    setMessages((current) => [...current, { id: pendingId, role: "user", text: `${message}\n\nПрикреплен файл: ${file.name}`, createdAt: new Date().toISOString() }]);
    setSelectedFile(null);
    setText("");
    try {
      setUploadStatus("Читаю показатели");
      const response = await api.uploadChatFile(activeConversationId, file, message);
      setMessages((current) => [
        ...current.map((item) => (item.id === pendingId && response.userMessage ? response.userMessage : item)),
        response.message
      ]);
      setUploadStatus(response.status === "recognized" ? "Анализы добавлены" : "Показатели нужно проверить");
      window.setTimeout(() => setUploadStatus(""), 2400);
    } catch (err) {
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: err instanceof Error ? err.message : "Не удалось распознать файл", createdAt: new Date().toISOString() }]);
      setUploadStatus("");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const chooseFile = (file: File) => {
    setSelectedFile(file);
    setUploadStatus("Файл прикреплен");
  };

  if (loading) return <LoadingState label="Открываем чат" />;
  if (error) return <ErrorState error={error} onRetry={load} />;

  const productById = new Map(products.map((product) => [product.id, product]));
  const quick = ["Посмотри мои анализы", "Что съесть вечером?", "Как добрать белок?", "Какие добавки подходят?"];
  const showThinkingBadge = !text.trim() && (sending || uploading);
  const thinkingLabel =
    uploading && uploadStatus.trim() ? uploadStatus : uploading ? "Обработка файла…" : answerStatus || "Думаю…";
  const canSendNow = !(sending || uploading) && (Boolean(text.trim()) || Boolean(selectedFile));

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-2 overflow-hidden max-lg:h-full max-lg:min-h-0 xl:grid xl:grid-cols-[minmax(0,1fr)_340px] xl:grid-rows-[minmax(0,1fr)] xl:gap-5 xl:pl-6 xl:items-stretch xl:min-h-0 2xl:pl-10">
      <Card
        className="flex min-h-0 flex-1 flex-col overflow-hidden max-lg:min-h-0 max-lg:flex-1 xl:h-full xl:min-h-0 xl:max-h-full"
        padding="none"
      >
        <div className="hidden shrink-0 border-b border-ink/10 bg-cream/92 p-5 lg:block">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ink text-cream">
                <Bot size={23} strokeWidth={2} className="text-cream" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-semibold">Коуч</h1>
                <p className="mt-0.5 truncate text-sm text-muted">Питание, анализы и добавки в одном диалоге.</p>
              </div>
            </div>
            <Button
              onClick={() => void createNewChat()}
              disabled={creatingChat || sending || uploading}
              variant="outline"
              className="inline-flex shrink-0 items-center justify-center gap-2 px-3"
              ariaLabel="Новый чат"
            >
              {creatingChat ? <Loader2 size={18} className="animate-spin" /> : <PlusCircle size={18} strokeWidth={2} />}
              <span className="hidden sm:inline">Новый чат</span>
            </Button>
          </div>
        </div>
        <div ref={scrollRef} className="scrollbar-soft min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 sm:space-y-4 sm:p-5">
          {messages.map((message) => (
            <div key={message.id} className={cn("max-w-[94%] rounded-[26px] p-4 text-sm leading-relaxed whitespace-pre-line", message.role === "user" ? "ml-auto bg-ink text-cream" : "bg-paper text-ink")}>
              {message.text}
              {message.streaming && !message.text && <span className="text-muted">{answerStatus || "Готовлю ответ"}</span>}
              {message.recommendedProductIds?.length ? (
                <div className="mt-3 grid gap-2">
                  {message.recommendedProductIds.map((id) => {
                    const product = productById.get(id);
                    return (
                      <button key={id} onClick={() => navigate({ name: "products", id })} className="rounded-2xl bg-sage-50 px-3 py-3 text-left text-xs text-sage-700 transition hover:bg-sage-100">
                        <span className="block font-semibold">{product?.name || "Подходящий продукт"}</span>
                        {product?.description && <span className="mt-1 block text-muted">{product.description}</span>}
                        <span className="mt-2 inline-flex rounded-full bg-paper px-2.5 py-1 text-[11px] font-semibold text-ink">Открыть продукт и купить</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
              {message.citations?.length ? (
                <div className="mt-3 rounded-2xl bg-cream/70 p-3 text-xs text-muted">
                  <div className="font-semibold text-ink">Источники</div>
                  <div className="mt-1 grid gap-1">{message.citations.map((item) => <span key={`${item.title}-${item.sourceId || ""}`}>{item.title}</span>)}</div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
        <div className="shrink-0 space-y-2 border-t border-ink/8 bg-cream/90 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:bg-cream/94 lg:p-4">
          <div className="flex flex-wrap gap-1.5 pb-0.5 lg:pb-1">
            {quick.map((item) => (
              <button
                key={item}
                onClick={() => setText(item)}
                className="shrink-0 rounded-full border border-ink/10 bg-paper px-2.5 py-2 text-[11px] font-medium text-muted transition hover:border-sage-500/40 hover:text-ink sm:px-3 sm:text-xs"
              >
                {item}
              </button>
            ))}
          </div>
          {selectedFile && (
            <div className="flex items-center justify-between gap-3 rounded-full border border-ink/10 bg-paper/90 px-3 py-2 text-sm">
              <span className="min-w-0 truncate text-muted">{selectedFile.name}</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setUploadStatus("");
                  if (fileInput.current) fileInput.current.value = "";
                }}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-ink/6 hover:text-ink"
                aria-label="Убрать файл"
              >
                <X size={18} strokeWidth={2} />
              </button>
            </div>
          )}
          <div className="flex min-h-[52px] items-center gap-2 rounded-[22px] border border-neutral-900/12 bg-white px-3 py-2 shadow-[0_1px_4px_rgba(0,0,0,.06)] sm:gap-2.5 sm:rounded-3xl sm:px-3.5 sm:py-2">
            <input ref={fileInput} className="hidden" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.txt" onChange={(event) => event.target.files?.[0] && chooseFile(event.target.files[0])} />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              className="grid size-11 shrink-0 touch-manipulation place-items-center rounded-full text-ink outline-none ring-offset-2 transition hover:bg-neutral-950/[0.06] disabled:opacity-45 focus-visible:ring-2 focus-visible:ring-sage-500 focus-visible:ring-offset-white"
              aria-label="Прикрепить файл или анализы"
            >
              {uploading ? <Loader2 size={20} strokeWidth={2} className="animate-spin text-muted" /> : <Plus size={20} strokeWidth={2} className="text-ink" />}
            </button>
            <div className="relative min-h-[44px] min-w-0 flex-1 py-0.5">
              <textarea
                ref={textareaRef}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    send();
                  }
                }}
                rows={1}
                aria-label="Сообщение коучу"
                placeholder={
                  showThinkingBadge
                    ? " "
                    : selectedFile
                      ? "Добавьте текст или отправьте файл"
                      : "Спросите о питании или прикрепите анализы"
                }
                className={cn(
                  "box-border min-h-[44px] w-full resize-none overflow-y-auto bg-transparent py-2 text-[15px] leading-snug outline-none placeholder:text-neutral-950/40 sm:py-2.5 sm:text-[15px]",
                  showThinkingBadge
                    ? "text-transparent caret-transparent placeholder:text-transparent"
                    : "text-ink caret-ink"
                )}
                style={{ fontSize: "max(15px,1rem)" }}
              />
              {showThinkingBadge && (
                <div className="pointer-events-none absolute inset-x-0 inset-y-1 flex items-center gap-1 text-muted sm:inset-y-1.5">
                  <span className="min-w-0 truncate text-[14px] font-medium tracking-tight text-neutral-950/45">
                    {thinkingLabel}
                  </span>
                  <ChevronDown className="size-[18px] shrink-0 text-neutral-950/38" aria-hidden strokeWidth={2} />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => send()}
              disabled={!canSendNow}
              className={cn(
                "grid size-11 shrink-0 touch-manipulation place-items-center rounded-full outline-none ring-offset-2 transition focus-visible:ring-2 focus-visible:ring-sage-600 focus-visible:ring-offset-white focus-visible:ring-offset-2",
                canSendNow
                  ? "bg-sage-700 text-white shadow-[0_1px_2px_rgba(0,0,0,.12)] hover:bg-sage-800"
                  : "cursor-not-allowed border border-neutral-900/20 bg-neutral-200/95 text-neutral-600 shadow-[inset_0_1px_0_rgba(255,255,255,.65)]"
              )}
              aria-label="Отправить"
            >
              <Send size={18} strokeWidth={2} className={cn(canSendNow ? "text-white" : "text-neutral-600")} aria-hidden />
            </button>
          </div>
        </div>
      </Card>
      <div className="hidden min-h-0 space-y-4 overflow-y-auto xl:block xl:max-h-full">
        <Disclaimer />
        <Card>
          <h2 className="text-lg font-semibold">Что можно отправить</h2>
          <div className="mt-3 grid gap-2 text-sm text-muted">
            <p>Фото анализов: JPG, PNG, WEBP.</p>
            <p>Документы: PDF, DOC, DOCX, TXT.</p>
            <p>Коуч прочитает показатели и покажет, что стоит обсудить со специалистом.</p>
            {uploadStatus && <p className="font-semibold text-sage-700">{uploadStatus}</p>}
          </div>
          <Button onClick={() => navigate({ name: "profile" })} variant="ghost" className="mt-4"><MessageCircle size={17} strokeWidth={2} />Профиль здоровья</Button>
        </Card>
      </div>
    </div>
  );
}
